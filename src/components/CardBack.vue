<script setup>
import { computed, onMounted } from 'vue'
import { CARD_FONTS, useCardDesign } from '../composables/useCardDesign'

// Reverso de la credencial: es igual para todos los empleados.
const props = defineProps({
  /** Diseño a usar; si no se pasa, se usa el diseño guardado de la empresa. */
  design: { type: Object, default: null },
})

const shared = useCardDesign()
onMounted(() => {
  if (!props.design) shared.ensureLoaded().catch(() => {})
})
const d = computed(() => props.design || shared.design.value)

const cardStyle = computed(() => {
  const x = d.value
  return {
    background: x.backBgImage ? `url("${x.backBgImage}") center / cover no-repeat` : x.backBgColor,
    color: x.backTextColor,
    fontFamily: CARD_FONTS[x.font] || CARD_FONTS.sans,
  }
})
// 1em = 1mm (ver EmployeeQrCard.vue)
const contentStyle = computed(() => ({ transform: `translateY(${-d.value.backQrOffset}em)` }))
const qrStyle = computed(() => ({ width: `${d.value.backQrSize}em`, height: `${d.value.backQrSize}em` }))
</script>

<template>
  <div v-if="d.showBack" class="back-card" :class="{ 'is-h': d.orientation === 'horizontal' }" :style="cardStyle">
    <div class="back-content" :style="contentStyle">
      <img v-if="d.backQrImage" :src="d.backQrImage" class="back-qr" :style="qrStyle" alt="Código QR del reverso" />
      <p v-if="d.backText" class="back-text">{{ d.backText }}</p>
    </div>
  </div>
</template>

<style scoped>
.back-card {
  font-size: 6px;
  width: 54em;
  height: 85.6em;
  overflow: hidden;
  border-radius: 3em;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.18);
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.back-card.is-h {
  width: 85.6em;
  height: 54em;
}
.back-content {
  height: 100%;
  padding: 3em;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2em;
}
/* El margen blanco ayuda a que el QR se lea sobre cualquier fondo */
.back-qr {
  box-sizing: content-box;
  object-fit: contain;
  flex-shrink: 0;
  background: #fff;
  padding: 1em;
  border-radius: 1.5em;
}
.back-text {
  font-size: 2.6em;
  line-height: 1.25;
  text-align: center;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

@media print {
  .back-card {
    font-size: 1mm;
    box-shadow: none;
    /* Página aparte y centrada, para que coincida con el frente al imprimir a doble cara */
    break-before: page;
    break-inside: avoid;
    margin-inline: auto;
  }
}
</style>
