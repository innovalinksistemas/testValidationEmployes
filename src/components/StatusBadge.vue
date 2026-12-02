<script setup>
defineProps({ estado: { type: String, required: true } })
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium"
    :class="estado === 'activo' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'"
  >
    <span class="w-1.5 h-1.5 rounded-full" :class="estado === 'activo' ? 'bg-emerald-500' : 'bg-red-500'" />
    {{ estado === 'activo' ? 'Activo' : 'Inactivo' }}
  </span>
</template>
