<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { generateQrDataUrl } from '../utils/qr'
import { formatCedula } from '../utils/cedula'
import { photoOf } from '../config'
import { CARD_FONTS, useCardDesign } from '../composables/useCardDesign'

const props = defineProps({
  employee: { type: Object, required: true },
  /** Diseño a usar; si no se pasa, se usa el diseño guardado de la empresa. */
  design: { type: Object, default: null },
})

const shared = useCardDesign()
onMounted(() => {
  if (!props.design) shared.ensureLoaded().catch(() => {})
})
const d = computed(() => props.design || shared.design.value)

const qrUrl = ref('')
watch(
  () => props.employee.qrToken,
  async (token) => {
    qrUrl.value = token ? await generateQrDataUrl(token, 400) : ''
  },
  { immediate: true },
)
defineExpose({ qrUrl })

function hexToRgba(hex, alpha) {
  const h = String(hex || '#000000').replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

const cardStyle = computed(() => {
  const x = d.value
  let background = x.bgColor
  if (x.bgType === 'gradient') {
    background = `linear-gradient(${x.bgAngle}deg, ${x.bgColor}, ${x.bgColor2})`
  } else if (x.bgType === 'image' && x.bgImage) {
    const o = hexToRgba(x.bgColor, (x.bgOverlay ?? 0) / 100)
    background = `linear-gradient(${o}, ${o}), url("${x.bgImage}") center / cover no-repeat`
  }
  return { background, color: x.textColor, fontFamily: CARD_FONTS[x.font] || CARD_FONTS.sans }
})

const bandStyle = computed(() => ({
  background: d.value.headerBand ? d.value.headerBg : 'transparent',
  color: d.value.headerText,
}))

const photoStyle = computed(() => ({
  borderColor: d.value.accentColor,
  borderRadius: { circle: '50%', rounded: '2em', square: '0.4em' }[d.value.photoShape] || '2em',
}))

// 1em = 1mm. En horizontal el QR está centrado, así que el margen sube solo la mitad;
// el tope evita que se salga de la tarjeta.
const qrStyle = computed(() => {
  const mm = d.value.qrOffset || 0
  return { marginBottom: `${d.value.orientation === 'horizontal' ? Math.min(mm * 2, 16) : mm}em` }
})
</script>

<template>
  <div class="id-card" :class="d.orientation === 'horizontal' ? 'is-h' : 'is-v'" :style="cardStyle">
    <header v-if="d.showHeader" class="id-header" :style="bandStyle">
      <img v-if="d.logo" :src="d.logo" class="id-logo" alt="Logo" />
      <div class="id-header-text">
        <div class="id-company">{{ d.companyName }}</div>
        <div v-if="d.subtitle" class="id-subtitle">{{ d.subtitle }}</div>
      </div>
    </header>

    <div class="id-body">
      <img v-if="d.showPhoto" :src="photoOf(employee)" class="id-photo" :style="photoStyle" alt="Fotografía del empleado" />
      <div class="id-info" :class="{ 'no-photo': !d.showPhoto }">
        <div class="id-name">{{ employee.nombre }}</div>
        <div v-if="d.showCargo && employee.puesto" class="id-cargo" :style="{ color: d.accentColor }">
          {{ employee.puesto }}
        </div>
        <div v-if="d.showDepartamento && employee.departamento" class="id-small">{{ employee.departamento }}</div>
        <div v-if="d.showCedula && employee.id" class="id-small">Cédula: {{ formatCedula(employee.id) }}</div>
      </div>
      <div class="id-qr" :style="qrStyle">
        <img v-if="qrUrl" :src="qrUrl" alt="Código QR" />
      </div>
    </div>

    <footer v-if="d.showFooter && d.footerText" class="id-footer" :style="bandStyle">{{ d.footerText }}</footer>
  </div>
</template>

<style scoped>
/*
 * Tamaño real de credencial CR80: 54 x 85.6 mm.
 * Todas las medidas están en "em": en pantalla 1em = 6px (vista previa) y al imprimir 1em = 1mm.
 * Solo los textos cambian su propio font-size, para no acumular escalas.
 */
.id-card {
  font-size: 6px;
  position: relative;
  overflow: hidden;
  border-radius: 3em;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.18);
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.id-card * {
  box-sizing: border-box;
}
.is-v {
  width: 54em;
  height: 85.6em;
}
.is-h {
  width: 85.6em;
  height: 54em;
}

.id-header {
  display: flex;
  align-items: center;
  gap: 2em;
  padding: 2em 3em;
  min-height: 10em;
}
.is-v .id-header {
  justify-content: center;
  text-align: center;
}
.id-logo {
  height: 6em;
  max-width: 16em;
  object-fit: contain;
  flex-shrink: 0;
}
.id-company {
  font-size: 3em;
  font-weight: 700;
  line-height: 1.1;
}
.id-subtitle {
  font-size: 1.9em;
  opacity: 0.85;
  margin-top: 0.2em;
}

.id-body {
  flex: 1;
  min-height: 0;
  display: flex;
  padding: 2.5em 3em;
  gap: 1.5em;
}
.is-v .id-body {
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.is-h .id-body {
  flex-direction: row;
  align-items: center;
  gap: 3em;
}

.id-photo {
  width: 20em;
  height: 20em;
  object-fit: cover;
  border: 0.7em solid;
  background: #fff;
  flex-shrink: 0;
}
.id-info {
  min-width: 0;
}
/* Sin foto, el texto se centra en el espacio libre sobre el QR */
.is-v .id-info.no-photo {
  margin-top: auto;
}
.is-h .id-info {
  flex: 1;
}
.id-name {
  font-size: 3.6em;
  font-weight: 700;
  line-height: 1.15;
}
.id-cargo {
  font-size: 2.6em;
  font-weight: 600;
  margin-top: 0.3em;
}
.id-small {
  font-size: 2.1em;
  opacity: 0.85;
  margin-top: 0.3em;
}

.id-qr {
  background: #fff;
  padding: 1em;
  border-radius: 1.5em;
  flex-shrink: 0;
}
.is-v .id-qr {
  margin-top: auto;
}
.id-qr img {
  display: block;
  width: 18em;
  height: 18em;
}

.is-h .id-photo {
  width: 17em;
  height: 17em;
}
.is-h .id-qr img {
  width: 16em;
  height: 16em;
}
.is-h .id-name {
  font-size: 3.4em;
}

.id-footer {
  font-size: 1.8em;
  text-align: center;
  padding: 0.9em 1.5em;
  line-height: 1.2;
}

@media print {
  .id-card {
    font-size: 1mm;
    box-shadow: none;
    margin-inline: auto;
    break-inside: avoid;
  }
}
</style>
