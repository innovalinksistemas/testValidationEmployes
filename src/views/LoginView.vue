<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { signIn } from '../services/authService'
import { useAsync } from '../composables/useAsync'

const route = useRoute()
const router = useRouter()
const email = ref('')
const password = ref('')
const { run: login, loading, error } = useAsync(signIn)

async function onSubmit() {
  try {
    await login(email.value.trim(), password.value)
  } catch {
    return // el error se muestra desde useAsync
  }
  const target = String(route.query.redirect || '')
  router.replace(target.startsWith('/admin') ? target : '/admin/empleados')
}

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500'
</script>

<template>
  <form class="max-w-sm mx-auto mt-8 bg-white rounded-xl shadow-sm p-5 space-y-4" @submit.prevent="onSubmit">
    <div>
      <h1 class="text-2xl font-bold">Iniciar sesión</h1>
      <p class="text-sm text-slate-600">Acceso a la administración de empleados.</p>
    </div>
    <p v-if="error" role="alert" class="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{{ error }}</p>
    <div>
      <label class="block text-sm font-medium text-slate-700 mb-1" for="email">Correo</label>
      <input id="email" v-model="email" type="email" autocomplete="username" required :class="inputClass" />
    </div>
    <div>
      <label class="block text-sm font-medium text-slate-700 mb-1" for="password">Contraseña</label>
      <input
        id="password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
        :class="inputClass"
      />
    </div>
    <button
      type="submit"
      :disabled="loading"
      class="w-full px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:opacity-50"
    >
      {{ loading ? 'Ingresando…' : 'Ingresar' }}
    </button>
  </form>
</template>
