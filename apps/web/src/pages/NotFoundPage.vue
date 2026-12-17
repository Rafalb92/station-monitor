<template>
  <main class="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
    <p class="text-6xl font-bold text-primary">404</p>
    <h1 class="text-2xl font-semibold text-highlighted">Nie ma takiej strony</h1>
    <UButton :to="{ name: 'home' }" icon="i-lucide-arrow-left" variant="soft">
      Wróć na stronę startową
    </UButton>
  </main>
</template>