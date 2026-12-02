<script setup>
import AppNav from './components/AppNav.vue'
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <AppNav class="print:hidden" />
    <main class="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6">
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>
