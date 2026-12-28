<script setup>
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppNav from './components/AppNav.vue'
import { session } from './services/authService'

const route = useRoute()
const router = useRouter()

// Sesión cerrada o vencida mientras se está en /admin
watch(session, (s) => {
  if (!s && route.path.startsWith('/admin')) router.replace({ name: 'login', query: { redirect: route.fullPath } })
})
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <AppNav class="print:hidden" />
    <main class="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6 print:p-0">
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>
