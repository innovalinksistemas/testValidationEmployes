import { ref } from 'vue'
import { getCardDesign, saveCardDesign } from '../services/cardDesignService'

export const CARD_FONTS = {
  sans: 'ui-sans-serif, system-ui, "Segoe UI", Roboto, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  rounded: '"Trebuchet MS", "Segoe UI", sans-serif',
}

export const DEFAULT_DESIGN = {
  orientation: 'vertical', // 'vertical' | 'horizontal'
  // Encabezado
  showHeader: true,
  companyName: 'Mi Empresa',
  subtitle: 'Credencial de colaborador',
  logo: '', // dataURL
  headerBand: true,
  headerBg: '#0f172a',
  headerText: '#ffffff',
  // Fondo
  bgType: 'solid', // 'solid' | 'gradient' | 'image'
  bgColor: '#ffffff',
  bgColor2: '#e2e8f0',
  bgAngle: 160,
  bgImage: '', // dataURL
  bgOverlay: 40, // % de color de fondo sobre la imagen
  // Texto
  textColor: '#0f172a',
  accentColor: '#059669',
  font: 'sans', // 'sans' | 'serif' | 'rounded'
  // Foto
  showPhoto: false,
  photoShape: 'rounded', // 'rounded' | 'circle' | 'square'
  // QR
  qrOffset: 6, // mm que se sube el QR respecto a su posición base
  // Campos visibles
  showCargo: true,
  showDepartamento: false,
  showCedula: false,
  showFooter: true,
  footerText: 'Presente este código QR para validar su estado',
  // Reverso (igual para todos los empleados)
  showBack: false,
  backBgColor: '#ffffff',
  backBgImage: '', // dataURL
  backQrImage: '', // dataURL
  backQrSize: 30, // mm
  backQrOffset: 0, // mm hacia arriba desde el centro
  backText: '',
  backTextColor: '#0f172a',
}

/** Plantillas: solo cambian colores/fondo, no el nombre, logo ni campos. */
export const PRESETS = [
  {
    name: 'Clásico',
    values: { headerBand: true, headerBg: '#0f172a', headerText: '#ffffff', bgType: 'solid', bgColor: '#ffffff', textColor: '#0f172a', accentColor: '#059669' },
  },
  {
    name: 'Corporativo',
    values: { headerBand: true, headerBg: '#1e3a8a', headerText: '#ffffff', bgType: 'gradient', bgColor: '#eff6ff', bgColor2: '#bfdbfe', bgAngle: 180, textColor: '#1e293b', accentColor: '#1d4ed8' },
  },
  {
    name: 'Nocturno',
    values: { headerBand: false, headerBg: '#0f172a', headerText: '#ffffff', bgType: 'gradient', bgColor: '#0f172a', bgColor2: '#334155', bgAngle: 160, textColor: '#f8fafc', accentColor: '#34d399' },
  },
  {
    name: 'Cálido',
    values: { headerBand: true, headerBg: '#9a3412', headerText: '#ffffff', bgType: 'gradient', bgColor: '#fff7ed', bgColor2: '#fed7aa', bgAngle: 180, textColor: '#431407', accentColor: '#ea580c' },
  },
  {
    name: 'Minimal',
    values: { headerBand: false, headerBg: '#ffffff', headerText: '#111827', bgType: 'solid', bgColor: '#ffffff', textColor: '#111827', accentColor: '#6b7280' },
  },
]

// Estado compartido por toda la app (se carga una vez)
const design = ref({ ...DEFAULT_DESIGN })
let loadPromise = null

export function useCardDesign() {
  function ensureLoaded(force = false) {
    if (!loadPromise || force) {
      loadPromise = getCardDesign()
        .then((d) => (design.value = { ...DEFAULT_DESIGN, ...d }))
        .catch((e) => {
          loadPromise = null
          throw e
        })
    }
    return loadPromise
  }

  async function save(newDesign) {
    const saved = await saveCardDesign({ ...DEFAULT_DESIGN, ...newDesign })
    design.value = { ...DEFAULT_DESIGN, ...saved }
    return design.value
  }

  return { design, ensureLoaded, save }
}
