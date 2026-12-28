<script setup>
import { computed } from 'vue'

const props = defineProps({
  result: { type: String, required: true }, // 'activo' | 'inactivo' | 'invalido'
  employee: { type: Object, default: null },
  checkedAt: { type: Date, required: true },
})
defineEmits(['again'])

const view = computed(() => {
  switch (props.result) {
    case 'activo':
      return { bg: 'bg-emerald-600', icon: '✓', title: 'EMPLEADO ACTIVO', subtitle: 'Credencial válida' }
    case 'inactivo':
      return { bg: 'bg-red-600', icon: '✕', title: 'EMPLEADO INACTIVO', subtitle: '' }
    default:
      return { bg: 'bg-slate-600', icon: '?', title: 'QR NO VÁLIDO', subtitle: 'No se encontró ningún empleado con este código' }
  }
})
</script>

<template>
  <div :class="view.bg" class="rounded-2xl text-white shadow-lg overflow-hidden">
    <div class="p-8 text-center">
      <div class="mx-auto w-24 h-24 rounded-full bg-white/20 flex items-center justify-center text-6xl font-bold">
        {{ view.icon }}
      </div>
      <h2 class="mt-5 text-2xl sm:text-3xl font-extrabold tracking-wide">{{ view.title }}</h2>
      <p v-if="view.subtitle" class="mt-1 text-white/80">{{ view.subtitle }}</p>
    </div>

    <!-- Solo se muestran datos cuando el empleado está activo -->
    <div v-if="result === 'activo' && employee" class="bg-white/10 px-6 py-5 text-center">
      <img
        v-if="employee.foto"
        :src="employee.foto"
        alt="Fotografía del empleado"
        class="mx-auto mb-4 w-48 h-48 sm:w-56 sm:h-56 rounded-2xl object-cover border-4 border-white shadow-lg bg-white"
      />
      <p v-if="employee.foto" class="text-xs text-white/80 mb-3">Verifique que la foto coincida con la persona</p>
      <div class="text-white/70 text-xs uppercase">Puesto</div>
      <div class="text-xl font-semibold">{{ employee.puesto || '—' }}</div>
    </div>

    <div class="px-6 py-4 flex items-center justify-between gap-4 bg-black/10">
      <span class="text-xs text-white/70">Verificado: {{ checkedAt.toLocaleString() }}</span>
      <button
        class="px-4 py-2 rounded-lg bg-white text-slate-900 font-semibold hover:bg-slate-100"
        @click="$emit('again')"
      >
        Escanear otro
      </button>
    </div>
  </div>
</template>
