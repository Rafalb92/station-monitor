import type { ErrorPayload } from "@station-monitor/shared";

// Server messages are technical English; operators get Polish messages by error code.
const MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: "Wartość jest poza dozwolonym zakresem.",
  NOT_FOUND: "Ta zmienna nie istnieje.",
  FORBIDDEN: "To stanowisko nie może zmieniać wartości.",
  OFFLINE: "Brak połączenia z serwerem.",
  TIMEOUT: "Serwer nie odpowiedział na czas. Spróbuj ponownie.",
  INTERNAL_ERROR: "Błąd serwera. Spróbuj ponownie.",
};

export function describeError(error: ErrorPayload): string {
  return MESSAGES[error.code] ?? error.message;
}
