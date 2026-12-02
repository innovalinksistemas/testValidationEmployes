import { ref } from 'vue'

/** Envuelve una función async exponiendo loading / error reactivos. */
export function useAsync(fn) {
  const loading = ref(false)
  const error = ref('')

  async function run(...args) {
    loading.value = true
    error.value = ''
    try {
      return await fn(...args)
    } catch (e) {
      error.value = e?.message || 'Ocurrió un error inesperado'
      throw e
    } finally {
      loading.value = false
    }
  }

  return { run, loading, error }
}
