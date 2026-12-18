# Station Monitor

Aplikacja webowa do zbierania trzech zmiennych procesowych ze stanowisk produkcyjnych w czasie rzeczywistym. Każda stacja widzi i może zmienić aktualne wartości, a zmiana natychmiast trafia na wszystkie ekrany oraz na dashboard z historią i wykresami.

**Demo:** https://station-monitor.onrender.com

| Strona | Adres |
|---|---|
| Strona startowa z instrukcją | `/` |
| Ekran stacji | `/stacja/:nr` (np. `/stacja/3`, numery 1–999) |
| Dashboard | `/dashboard` |

![Dashboard i ekrany stacji](docs/screenshot.png)

> Najszybszy test: otwórz dwie stacje i dashboard w oknach obok siebie, a potem zmień wartość na jednej ze stacji. Na dashboardzie możesz też włączyć **symulację maszyn**, która przez 3 minuty sama zgłasza zmiany.

## Spis treści

- [Funkcje](#funkcje)
- [Stos technologiczny](#stos-technologiczny)
- [Uruchomienie lokalne](#uruchomienie-lokalne)
- [Architektura](#architektura)
- [Decyzje techniczne](#decyzje-techniczne)
- [Model danych](#model-danych)
- [API i zdarzenia](#api-i-zdarzenia)
- [Testy](#testy)
- [Wdrożenie](#wdrożenie)
- [Ograniczenia i dalszy rozwój](#ograniczenia-i-dalszy-rozwój)
- [Jak poznawałem Socket.IO](#jak-poznawałem-socketio)

## Funkcje

**Ekran stacji** (`/stacja/:nr`)
- aktualne wartości trzech zmiennych (temperatura, ciśnienie, wydajność) z jednostkami i dozwolonym zakresem,
- edycja jako szkic: przyciski −/+ lub wpisanie wartości, zapis dopiero po „Zatwierdź”,
- potwierdzenie zapisu lub czytelny komunikat błędu (np. wartość poza zakresem),
- podświetlenie kafla i powiadomienie, gdy wartość zmieni inna stacja,
- wskaźnik połączenia; bez połączenia edycja jest zablokowana, a po powrocie stan uzupełnia się sam.

**Dashboard** (`/dashboard`)
- aktualne wartości z paskiem pozycji w dozwolonym zakresie,
- wykresy schodkowe historii każdej zmiennej, aktualizowane na żywo,
- lista stacji online i offline z czasem ostatniej aktywności,
- tabela historii zmian (czas, stacja, zmienna, stara i nowa wartość, różnica) z filtrami,
- tryb demo: symulacja maszyn w przeglądarce, wyłączana flagą przy buildzie.

**Symulator maszyn (CLI)**: wirtualne stacje łączące się tym samym protokołem co przeglądarka.

## Stos technologiczny

| Warstwa | Technologie |
|---|---|
| Backend | Node.js, Express 5, Socket.IO 4, TypeScript |
| Baza danych | PostgreSQL 17, Prisma ORM 7 |
| Frontend | Vue 3, Vite, Pinia, Vue Router, Nuxt UI 4 (Tailwind CSS 4), ECharts 6 |
| Wspólny kontrakt | Zod 4 (walidacja), typy zdarzeń Socket.IO |
| Testy | Vitest, prawdziwy PostgreSQL w Dockerze |
| Infrastruktura | pnpm workspaces, Docker Compose, Render, Neon |

## Uruchomienie lokalne

**Wymagania:** Node.js w wersji z pliku `.node-version`, pnpm, Docker.

```bash
pnpm install
cp .env.example .env            # PowerShell: Copy-Item .env.example .env
pnpm db:up                      # PostgreSQL w Dockerze (port 5434)
pnpm --filter @station-monitor/server db:deploy   # migracje
pnpm db:generate                # klient Prismy
pnpm db:seed                    # trzy zmienne startowe
pnpm dev                        # serwer :3000 + front :5173
```

Aplikacja w trybie deweloperskim: http://localhost:5173 (Vite przekazuje `/api` i `/socket.io` do serwera).

**Wersja produkcyjna lokalnie** (jeden proces, front serwowany przez Express):

```bash
pnpm build
pnpm start                      # http://localhost:3000
```

**Symulator maszyn:**

```bash
pnpm simulate                                                     # 3 maszyny, stacje 101–103
pnpm --filter @station-monitor/server simulate --stations 5 --interval 1500
pnpm --filter @station-monitor/server simulate --url https://ADRES-APLIKACJI.onrender.com
```

### Zmienne środowiskowe

| Zmienna | Domyślnie | Opis |
|---|---|---|
| `DATABASE_URL` | – (wymagana) | adres PostgreSQL; serwer nie wystartuje bez niej |
| `PORT` | `3000` | port serwera |
| `HOST` | `0.0.0.0` | interfejs nasłuchu (za reverse proxy: `127.0.0.1`) |
| `NODE_ENV` | `development` | `production` na serwerze |
| `VITE_DEMO_MODE` | włączony | `false` przy buildzie frontu ukrywa funkcje demo |
| `TEST_DATABASE_URL` | lokalna baza `station_monitor_test` | baza dla testów integracyjnych |

## Architektura

Jedna usługa Node.js obsługuje REST API, komunikację Socket.IO i zbudowany front. Kod jest podzielony na trzy paczki w monorepo:

```
apps/server       Express + Socket.IO + Prisma
apps/web          Vue 3 (SPA)
packages/shared   wspólny kontrakt: schematy Zod, typy DTO i zdarzeń, funkcje liczbowe
```

```mermaid
flowchart LR
  subgraph Klienci
    ST["Ekran stacji"]
    DB_UI["Dashboard"]
    SIM["Symulator maszyn"]
  end

  subgraph Serwer["Serwer Node.js"]
    REST["Express: REST /api i pliki frontu"]
    WS["Socket.IO: handshake, pokoje"]
    SVC["Serwisy: walidacja, transakcje"]
  end

  PG[("PostgreSQL")]

  ST <-->|WebSocket| WS
  DB_UI <-->|WebSocket| WS
  SIM <-->|WebSocket| WS
  ST -->|HTTP| REST
  DB_UI -->|HTTP| REST
  REST --> SVC
  WS --> SVC
  SVC --> PG
```

### Przepływ jednej zmiany

```mermaid
sequenceDiagram
  participant A as Stacja 1
  participant S as Serwer
  participant P as PostgreSQL
  participant B as Pozostali klienci

  A->>S: variable:update { key, value }
  S->>S: walidacja (Zod, zakres min/max)
  S->>P: BEGIN, SELECT ... FOR UPDATE
  S->>P: UPDATE variables, INSERT variable_changes
  S->>P: COMMIT
  S-->>A: variable:changed
  S-->>B: variable:changed
  S-->>A: ack { ok: true }
```

Ekrany aktualizują wartości **wyłącznie ze zdarzenia `variable:changed`**, także u nadawcy. Potwierdzenie (`ack`) służy tylko do informacji zwrotnej: „zapisano” albo komunikat błędu.

### Warstwy serwera

```
modules/<obszar>/
  *.routes.ts       HTTP: parsowanie zapytania, odpowiedź
  *.service.ts      logika biznesowa, niezależna od transportu
  *.repository.ts   zapytania do bazy (Prisma)
realtime/           Socket.IO: handshake, pokoje, cienkie handlery wywołujące serwisy
```

Ten sam serwis obsługuje zmianę bez względu na to, czy przyszła z przeglądarki, symulatora czy testu.

## Decyzje techniczne

| Decyzja | Uzasadnienie |
|---|---|
| **Vue 3 + Vite zamiast Nuxt** | backendem ma być Express, a Nuxt dodałby drugi serwer (Nitro). Aplikacja to panel czasu rzeczywistego w sieci firmowej, więc SSR i SEO nic nie wnoszą: dane i tak przychodzą na żywo przez socket |
| **Jedna usługa: API + Socket.IO + front** | adres `/stacja/:nr` działa wprost z serwera, jak w treści zadania; brak CORS, jedno wdrożenie. Typowy układ aplikacji wewnętrznej za reverse proxy. Front można w razie potrzeby wydzielić na CDN |
| **Socket.IO zamiast czystego WebSocket** | pokoje (stacje, dashboardy), automatyczne wznawianie połączenia, potwierdzenia (`ack`) i typowane zdarzenia |
| **Socket.IO zamiast MQTT** | MQTT to standard dla maszyn i czujników (broker, gwarancje dostarczenia), ale przeglądarka i serwer Express rozmawiają naturalniej przez Socket.IO. W fabryce połączyłbym oba: maszyny → broker MQTT → backend → Socket.IO → ekrany |
| **Odczyty przez REST, zapisy i powiadomienia przez socket** | REST łatwo stronicować, filtrować i testować; socket wypycha zmiany do wszystkich |
| **Serwer jedynym źródłem prawdy** | ekran nie zmienia wartości przed potwierdzeniem; wszystkie ekrany aktualizują się tym samym zdarzeniem, więc ich stan się nie rozjeżdża |
| **Transakcja + `SELECT ... FOR UPDATE`** | nowa wartość i wpis w historii zapisują się razem albo wcale. Blokada wiersza sprawia, że gdy dwie stacje zmieniają tę samą zmienną jednocześnie, druga widzi wynik pierwszej, a historia pozostaje spójnym łańcuchem |
| **Stara i nowa wartość w historii** | pełny ślad audytowy: kto, kiedy, co i z jakiej wartości zmienił |
| **Wspólna paczka `shared` (Zod)** | te same schematy walidują dane w przeglądarce i na serwerze; zmiana kontraktu zdarzeń daje błąd kompilacji po obu stronach |
| **Stan po każdym (ponownym) połączeniu** | po chwilowej utracie sieci ekran sam pobiera aktualny stan; przy nakładaniu się danych wygrywa wersja z nowszym `updatedAt` |
| **Edycja jako szkic na ekranie stacji** | pięć kliknięć „+” to jeden wpis w historii, a nie pięć; szkic nie znika, gdy inna stacja zmieni wartość w trakcie edycji |
| **Wykres schodkowy** | ustawiona wartość obowiązuje do następnej zmiany; zwykła linia sugerowałaby płynne przejście, którego nie było |
| **Stronicowanie historii kursorem** (`?before=id`) | nowe wpisy pojawiają się na początku listy, więc numer strony (`?page=2`) przesuwałby się i dawał duplikaty lub braki |
| **Prisma 7 zamiast 8** | w czasie pisania wersja 8 była kandydatem do wydania i zmieniała model pracy; w projekcie z terminem użyłem stabilnej wersji |
| **Symulacja demo w przeglądarce, za flagą** | kończy się po 3 minutach lub po zamknięciu karty, więc nie da się jej zostawić włączonej; build z `VITE_DEMO_MODE=false` w ogóle jej nie zawiera |
| **`/api/ping` i `/api/health` osobno** | `ping` nie dotyka bazy (health check platformy, monitor dostępności), `health` sprawdza połączenie z bazą i zwraca `503`, gdy baza nie działa |

## Model danych

| Tabela | Zawartość |
|---|---|
| `variables` | aktualny stan: klucz, nazwa, jednostka, zakres `min`/`max`, krok, wartość, czas i stacja ostatniej zmiany |
| `stations` | stacje rejestrowane automatycznie przy pierwszym połączeniu; czas ostatniej aktywności |
| `variable_changes` | historia: zmienna, stara wartość, nowa wartość, stacja, czas (UTC) |

Czas zapisywany jest w UTC (`timestamptz`), a interfejs pokazuje czas lokalny. Indeksy `(variable_key, id)` i `(station_id, id)` odpowiadają zapytaniom dashboardu.

## API i zdarzenia

### REST

| Metoda i ścieżka | Opis |
|---|---|
| `GET /api/ping` | sprawdzenie, czy proces działa (bez bazy) |
| `GET /api/health` | stan aplikacji i bazy (`200` lub `503`) |
| `GET /api/variables` | aktualne wartości wszystkich zmiennych |
| `GET /api/stations` | znane stacje z czasem ostatniej aktywności |
| `GET /api/history` | historia zmian, od najnowszych: `variable`, `station`, `limit` (1–500, domyślnie 100), `before` (kursor) |

Nieprawidłowe parametry zwracają `400` z opisem błędu. Odpowiedź historii zawiera `nextCursor` do pobrania kolejnej strony.

### Socket.IO

Klient przedstawia się przy połączeniu (`auth`): `{ role: "station", stationId: 3 }` albo `{ role: "dashboard" }`. Niepoprawne dane są odrzucane, zanim połączenie zostanie przyjęte.

| Zdarzenie | Kierunek | Treść |
|---|---|---|
| `variable:update` | stacja → serwer, z potwierdzeniem | `{ key, value }` → `{ ok: true, data }` lub `{ ok: false, error: { code, message } }` |
| `variable:changed` | serwer → wszyscy | aktualny stan zmiennej i wpis historii |
| `stations:presence` | serwer → dashboardy | numery stacji online |

Kody błędów: `VALIDATION_ERROR`, `NOT_FOUND`, `FORBIDDEN` (dashboard nie może zmieniać wartości), `INTERNAL_ERROR`.

## Testy

```bash
pnpm test
```

| Zakres | Co sprawdza |
|---|---|
| jednostkowe (`shared`) | zaokrąglanie bez szumu zmiennoprzecinkowego, właściwości algorytmu symulacji |
| serwis zmian (PostgreSQL) | zapis wartości i historii, brak zapisu przy tej samej wartości, odrzucenie wartości spoza zakresu i nieznanej zmiennej |
| współbieżność | dwie stacje zmieniają tę samą zmienną jednocześnie, a historia pozostaje spójnym łańcuchem (stara wartość drugiej zmiany równa się nowej wartości pierwszej). Bez blokady `FOR UPDATE` obie transakcje czytałyby tę samą starą wartość i test by tego nie przepuścił |
| realtime | prawdziwy serwer i klienci Socket.IO: rozgłoszenie zmiany, błędy walidacji, blokada zapisu dla dashboardu, odrzucenie niepoprawnego handshake'u, obecność stacji |

Testy integracyjne działają na osobnej bazie `station_monitor_test`, tworzonej i migrowanej automatycznie. Funkcja czyszcząca bazę odmawia działania na bazie, której nazwa nie wskazuje na testową.

## Wdrożenie

| Element | Rozwiązanie |
|---|---|
| Aplikacja | Render (Frankfurt), build `pnpm install --frozen-lockfile && pnpm build`, start `NODE_ENV=production pnpm start:prod` |
| Migracje | `prisma migrate deploy` przy każdym starcie, stosuje tylko gotowe, wersjonowane migracje |
| Baza | Neon PostgreSQL (Frankfurt, ten sam region co aplikacja), połączenie z `sslmode=verify-full` |
| Health check | `/api/ping`, który nie budzi bazy przy każdym sprawdzeniu |
| Monitoring | zewnętrzny monitor dostępności co 5 minut z powiadomieniem e-mail |
| Cache | pliki z hashem w nazwie cache'owane na rok, `index.html` zawsze świeży; kompresja gzip |

Darmowy plan Rendera usypia usługę po 15 minutach bez ruchu. Monitor utrzymuje ją aktywną, ale jeśli pierwsze otwarcie trwa dłużej, usługa właśnie się wybudza (do około minuty).

## Ograniczenia i dalszy rozwój

Świadome uproszczenia wynikające z treści zadania i co zrobiłbym w wersji produkcyjnej:

- **Uwierzytelnianie stacji.** Stacja jest rozpoznawana po numerze w adresie, zgodnie z treścią zadania. W firmie każde stanowisko miałoby własny token albo konto powiązane z Active Directory, a uprawnienia do zmian byłyby przypisane do ról.
- **Skalowanie.** Przy kilku instancjach serwera Socket.IO potrzebuje adaptera (np. Redis), żeby zdarzenia trafiały do klientów podłączonych do różnych instancji.
- **Prawdziwe maszyny.** Most MQTT: maszyny lub sterowniki publikują do brokera, a backend przekazuje dane dalej tym samym serwisem.
- **Historia.** Eksport do CSV, filtrowanie po stronie serwera dla dużych zbiorów danych, polityka retencji.
- **Bezpieczeństwo HTTP.** Nagłówki bezpieczeństwa (CSP), limity liczby zapytań.
- **CI.** Testy i sprawdzanie typów przy każdym pushu (GitHub Actions z kontenerem PostgreSQL).

## Jak poznawałem Socket.IO

Socket.IO miałem już wcześniej w rękach, ale raczej na poziomie prostych przykładów: połączyć się, wysłać zdarzenie, odebrać je po drugiej stronie. Przy tym zadaniu musiałem wejść w niego głębiej, bo tutaj nie chodzi tylko o wysłanie wiadomości, ale o to, żeby wszystkie ekrany zawsze pokazywały to samo.

Zanim zabrałem się za front, napisałem mały skrypt z trzema klientami w Node (dashboard i dwie stacje). Dzięki temu najpierw sprawdziłem samą komunikację, bez przeglądarki, i w terminalu od razu widziałem, kto co dostaje.

Rzeczy, które wyszły w praniu:

- **Potwierdzenie (ack) i rozgłoszenie to dwie różne rzeczy.** Stacja, która zapisuje zmianę, dostaje i potwierdzenie, i to samo zdarzenie co wszyscy. Ostatecznie wszystkie ekrany aktualizują się tylko ze zdarzenia `variable:changed`, a potwierdzenie służy wyłącznie do pokazania „zapisano” albo błędu. Dzięki jednej drodze aktualizacji stan ekranów się nie rozjeżdża.
- **Kolejność zdarzeń jest gwarantowana tylko w ramach jednego połączenia.** W logach testowego skryptu było widać, że jedna stacja dostaje zmianę wcześniej niż druga. Nie można zakładać, że wszyscy dostaną wszystko w tej samej chwili.
- **Zdarzenia z czasu braku połączenia przepadają.** Socket.IO sam łączy się ponownie, ale nie dośle tego, co działo się w międzyczasie. Dlatego po każdym połączeniu (także ponownym) ekran pobiera aktualny stan przez REST, a jeśli dane się nałożą, wygrywa wersja z nowszym `updatedAt`.
- **Handshake to dobre miejsce na walidację.** Numer stacji sprawdzam już przy nawiązywaniu połączenia (`io.use`), więc klient z błędnym numerem w ogóle się nie połączy.
- **Pokoje** pozwoliły wysyłać listę stacji online tylko do dashboardów, a nie do wszystkich.

Na koniec napisałem testy z prawdziwym serwerem Socket.IO na losowym porcie i prawdziwymi klientami. Nauczyłem się przy tym, że nasłuchiwanie zdarzenia trzeba ustawić przed wykonaniem akcji, bo inaczej zdarzenie może przyjść wcześniej i test zawiśnie.

Gdybym rozwijał projekt dalej, porównałbym moje podejście do odzyskiwania stanu z wbudowanym w Socket.IO mechanizmem connection state recovery.

## Struktura repozytorium

```
station-monitor/
├── apps/
│   ├── server/
│   │   ├── prisma/            schemat, migracje, seed
│   │   ├── scripts/           symulator maszyn
│   │   ├── src/
│   │   │   ├── config/        walidacja zmiennych środowiskowych
│   │   │   ├── db/            klient Prismy
│   │   │   ├── modules/       health, variables, history, stations
│   │   │   ├── realtime/      Socket.IO
│   │   │   ├── app.ts         Express (API + front)
│   │   │   └── server.ts      start, zamykanie
│   │   └── test/              testy integracyjne
│   └── web/
│       └── src/
│           ├── pages/         strona startowa, stacja, dashboard, 404
│           ├── components/    kafle, wykresy, tabela historii, lista stacji
│           ├── composables/   połączenie Socket.IO, symulacja demo
│           ├── stores/        Pinia: zmienne, historia, stacje
│           └── lib/           API, socket, formatowanie, konfiguracja
├── packages/shared/           kontrakt: schematy, typy, funkcje liczbowe
├── docker-compose.yml
└── .node-version
```