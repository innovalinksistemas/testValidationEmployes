<script setup>
import { useRoute } from 'vue-router'
import { session, signOut } from '../services/authService'

const route = useRoute()
const links = [
  { to: '/', label: 'Escáner', match: (p) => p === '/' },
  { to: '/admin/empleados', label: 'Empleados', match: (p) => p.startsWith('/admin/empleados') },
  { to: '/admin/tarjeta', label: 'Diseño de tarjeta', match: (p) => p.startsWith('/admin/tarjeta') },
]
</script>

<template>
  <header class="bg-slate-900 text-white">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
      <RouterLink to="/" class="font-semibold tracking-tight flex items-center gap-2">
        <span class="inline-block w-7 h-7 rounded bg-emerald-500 text-slate-900 text-center leading-7 font-bold">✓</span>
        <span class="hidden md:inline">Validación de Empleados</span>
      </RouterLink>
      <nav class="flex gap-1">
        <RouterLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="px-3 py-1.5 rounded-md text-sm whitespace-nowrap"
          :class="l.match(route.path) ? 'bg-slate-700 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'"
        >
          {{ l.label }}
        </RouterLink>
        <button
          v-if="session"
          type="button"
          class="px-3 py-1.5 rounded-md text-sm whitespace-nowrap text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
          @click="signOut"
        >
          Salir
        </button>
      </nav>
    </div>
  </header>
</template>
