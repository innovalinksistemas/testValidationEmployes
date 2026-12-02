<script setup>
import { ref } from 'vue'
import { QrcodeStream } from 'vue-qrcode-reader'
import ScanResult from '../components/ScanResult.vue'
import { validateCredential } from '../services/employeeService'
import { useAsync } from '../composables/useAsync'

const outcome = ref(null) // { result, employee, checkedAt }
const cameraError = ref('')
const cameraReady = ref(false)
const manualCode = ref('')
const { run: validate, loading, error } = useAsync(validateCredential)

async function check(value) {
  if (loading.value) return
  try {
    const res = await validate(value)
    outcome.value = { ...res, checkedAt: new Date() }
    if (navigator.vibrate) navigator.vibrate(res.result === 'activo' ? 80 : [80, 60, 80])
  } catch {
    /* el error se muestra desde useAsync */
  }
}

function onDetect(codes) {
  const value = codes?.[0]?.rawValue
  if (value) check(value)
}

function onManualSubmit() {
  if (manualCode.value.trim()) check(manualCode.value)
}

function reset() {
  outcome.value = null
  manualCode.value = ''
  error.value = ''
}

const cameraErrors = {
  NotAllowedError: 'Permiso de cámara denegado. Habilítelo en la configuración del navegador.',
  NotFoundError: 'No se encontró ninguna cámara en este dispositivo.',
  NotSupportedError: 'La página debe abrirse con HTTPS para usar la cámara.',
  InsecureContextError: 'La página debe abrirse con HTTPS para usar la cámara.',
  NotReadableError: 'La cámara está siendo usada por otra aplicación.',
  OverconstrainedError: 'No se encontró una cámara compatible.',
  StreamApiNotSupportedError: 'Este navegador no soporta acceso a la cámara.',
}

function onCameraError(err) {
  cameraError.value = cameraErrors[err?.name] || `No se pudo iniciar la cámara (${err?.message || err})`
}
</script>

<template>
  <div class="max-w-xl mx-auto">
    <div class="mb-4">
      <h1 class="text-2xl font-bold">Validar colaborador</h1>
      <p class="text-slate-600 text-sm">Apunte la cámara al código QR de la credencial del colaborador.</p>
    </div>

    <ScanResult
      v-if="outcome"
      :result="outcome.result"
      :employee="outcome.employee"
      :checked-at="outcome.checkedAt"
      @again="reset"
    />

    <template v-else>
      <div class="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-900 shadow-lg">
        <QrcodeStream
          v-if="!cameraError"
          :constraints="{ facingMode: 'environment' }"
          :paused="loading"
          @detect="onDetect"
          @error="onCameraError"
          @camera-on="cameraReady = true"
        >
          <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div class="w-2/3 aspect-square border-4 border-emerald-400/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
          </div>
          <div v-if="!cameraReady" class="absolute inset-0 flex items-center justify-center text-slate-300 text-sm">
            Iniciando cámara…
          </div>
          <div v-if="loading" class="absolute inset-0 flex items-center justify-center bg-black/50 text-white font-medium">
            Validando…
          </div>
        </QrcodeStream>
        <div v-else class="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-200">
          <div class="text-4xl mb-3">📷</div>
          <p>{{ cameraError }}</p>
          <p class="text-slate-400 text-sm mt-2">Puede ingresar el código manualmente abajo.</p>
        </div>
      </div>

      <p v-if="error" class="mt-3 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{{ error }}</p>

      <form class="mt-5 bg-white rounded-xl p-4 shadow-sm" @submit.prevent="onManualSubmit">
        <label class="block text-sm font-medium text-slate-700 mb-1" for="manual">Validación manual</label>
        <div class="flex gap-2">
          <input
            id="manual"
            v-model="manualCode"
            type="text"
            placeholder="Cédula (001-1234567-8) o token del QR"
            class="flex-1 rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            :disabled="loading || !manualCode.trim()"
            class="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            Validar
          </button>
        </div>
      </form>
    </template>
  </div>
</template>
