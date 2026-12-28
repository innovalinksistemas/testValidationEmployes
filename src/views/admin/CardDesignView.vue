<script setup>
import { computed, onMounted, ref } from 'vue'
import CardBack from '../../components/CardBack.vue'
import EmployeeQrCard from '../../components/EmployeeQrCard.vue'
import { DEFAULT_DESIGN, PRESETS, useCardDesign } from '../../composables/useCardDesign'
import { useAsync } from '../../composables/useAsync'
import { listEmployees } from '../../services/employeeService'
import { imageFileToDataUrlFit } from '../../utils/image'

const { design, ensureLoaded, save } = useCardDesign()
const draft = ref({ ...DEFAULT_DESIGN })
const employees = ref([])
const sampleId = ref('')
const notice = ref('')
const uploadError = ref('')

const SAMPLE = {
  id: '00112345678',
  nombre: 'Nombre Apellido',
  puesto: 'Puesto del colaborador',
  departamento: 'Departamento',
  qrToken: 'ejemplo-de-token-qr',
}
const sample = computed(() => employees.value.find((e) => e.id === sampleId.value) || SAMPLE)

const { run: load, loading, error: loadError } = useAsync(async () => {
  await ensureLoaded(true)
  draft.value = { ...design.value }
  employees.value = await listEmployees()
  sampleId.value = employees.value[0]?.id || ''
})
const { run: doSave, loading: saving, error: saveError } = useAsync(save)

onMounted(() => load().catch(() => {}))

const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(design.value))

function applyPreset(p) {
  draft.value = { ...draft.value, ...p.values }
}

async function onSave() {
  notice.value = ''
  try {
    await doSave(draft.value)
    notice.value = 'Diseño guardado. Se aplicará a todas las credenciales.'
  } catch {
    /* saveError */
  }
}

function discard() {
  draft.value = { ...design.value }
  notice.value = ''
}

function resetDefaults() {
  draft.value = { ...DEFAULT_DESIGN }
  notice.value = 'Valores predeterminados cargados. Presione "Guardar diseño" para aplicarlos.'
}

async function onImage(e, field) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  uploadError.value = ''
  try {
    draft.value[field] =
      field === 'logo'
        ? await imageFileToDataUrlFit(file, 400, 'image/png')
        : field === 'backQrImage'
          ? await imageFileToDataUrlFit(file, 800, 'image/png') // sin compresión, para que el QR quede nítido
          : await imageFileToDataUrlFit(file, 1000, 'image/jpeg', 0.8)
    if (field === 'bgImage') draft.value.bgType = 'image'
  } catch (err) {
    uploadError.value = err.message
  }
}

function printTest() {
  window.print()
}

function presetPreview(p) {
  const v = { ...DEFAULT_DESIGN, ...p.values }
  return v.bgType === 'gradient' ? `linear-gradient(${v.bgAngle}deg, ${v.bgColor}, ${v.bgColor2})` : v.bgColor
}

const input = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'
const label = 'block text-xs font-medium text-slate-600 mb-1'
const color = 'h-9 w-full rounded-lg border border-slate-300 bg-white p-1 cursor-pointer'
const section = 'bg-white rounded-xl shadow-sm p-4 space-y-3'
const btn = 'px-3 py-1.5 rounded-lg border border-slate-300 text-sm hover:bg-slate-100 cursor-pointer'
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-4 mb-5 print:hidden">
      <div>
        <RouterLink to="/admin/empleados" class="text-sm text-slate-500 hover:text-slate-800">← Empleados</RouterLink>
        <h1 class="text-2xl font-bold mt-1">Diseño de la credencial</h1>
        <p class="text-sm text-slate-600">El diseño se aplica a las credenciales de todos los empleados.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button :class="btn" @click="resetDefaults">Restablecer</button>
        <button v-if="dirty" :class="btn" @click="discard">Descartar cambios</button>
        <button
          :disabled="saving || !dirty"
          class="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:opacity-50"
          @click="onSave"
        >
          {{ saving ? 'Guardando…' : 'Guardar diseño' }}
        </button>
      </div>
    </div>

    <p v-if="loading" class="text-slate-500">Cargando…</p>
    <p v-else-if="loadError" class="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{{ loadError }}</p>

    <div v-else class="grid lg:grid-cols-[minmax(0,1fr)_auto] gap-6 items-start">
      <!-- Controles -->
      <div class="space-y-4 print:hidden">
        <div v-if="notice" class="p-3 rounded-lg bg-sky-50 text-sky-800 text-sm">{{ notice }}</div>
        <div v-if="saveError || uploadError" class="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
          {{ saveError || uploadError }}
        </div>

        <section :class="section">
          <h2 class="font-semibold">Plantillas</h2>
          <div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
            <button
              v-for="p in PRESETS"
              :key="p.name"
              class="rounded-lg border border-slate-200 overflow-hidden text-xs hover:ring-2 hover:ring-emerald-500"
              @click="applyPreset(p)"
            >
              <div class="h-4" :style="{ background: p.values.headerBand ? p.values.headerBg : 'transparent' }" />
              <div class="h-10 flex items-center justify-center" :style="{ background: presetPreview(p) }">
                <span class="w-4 h-4 rounded-full" :style="{ background: p.values.accentColor }" />
              </div>
              <div class="py-1 bg-white">{{ p.name }}</div>
            </button>
          </div>
        </section>

        <section :class="section">
          <h2 class="font-semibold">General</h2>
          <div class="grid sm:grid-cols-2 gap-3">
            <div>
              <span :class="label">Orientación</span>
              <div class="flex gap-2">
                <button
                  v-for="o in [{ v: 'vertical', t: 'Vertical' }, { v: 'horizontal', t: 'Horizontal' }]"
                  :key="o.v"
                  class="flex-1 px-3 py-2 rounded-lg border text-sm"
                  :class="draft.orientation === o.v ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-300 hover:bg-slate-100'"
                  @click="draft.orientation = o.v"
                >
                  {{ o.t }}
                </button>
              </div>
            </div>
            <div>
              <label :class="label" for="font">Tipografía</label>
              <select id="font" v-model="draft.font" :class="input">
                <option value="sans">Moderna (sans)</option>
                <option value="serif">Clásica (serif)</option>
                <option value="rounded">Amigable</option>
              </select>
            </div>
          </div>
        </section>

        <section :class="section">
          <h2 class="font-semibold">Encabezado</h2>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.showHeader" type="checkbox" class="accent-emerald-600" />
            Mostrar el encabezado (empresa, subtítulo y logo)
          </label>
          <div v-if="draft.showHeader" class="grid sm:grid-cols-2 gap-3">
            <div>
              <label :class="label" for="company">Nombre de la empresa</label>
              <input id="company" v-model="draft.companyName" :class="input" />
            </div>
            <div>
              <label :class="label" for="subtitle">Subtítulo</label>
              <input id="subtitle" v-model="draft.subtitle" :class="input" />
            </div>
          </div>
          <div v-if="draft.showHeader" class="flex items-center gap-3">
            <div class="w-20 h-12 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
              <img v-if="draft.logo" :src="draft.logo" alt="Logo" class="max-w-full max-h-full object-contain" />
              <span v-else class="text-[10px] text-slate-400">Sin logo</span>
            </div>
            <label :class="btn">
              {{ draft.logo ? 'Cambiar logo' : 'Subir logo' }}
              <input type="file" accept="image/*" class="hidden" @change="onImage($event, 'logo')" />
            </label>
            <button v-if="draft.logo" :class="btn" @click="draft.logo = ''">Quitar</button>
          </div>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.headerBand" type="checkbox" class="accent-emerald-600" />
            Franja de color en encabezado y pie
          </label>
          <div class="grid grid-cols-2 gap-3">
            <div v-if="draft.headerBand">
              <label :class="label" for="headerBg">Color de la franja</label>
              <input id="headerBg" v-model="draft.headerBg" type="color" :class="color" />
            </div>
            <div>
              <label :class="label" for="headerText">Texto del encabezado y pie</label>
              <input id="headerText" v-model="draft.headerText" type="color" :class="color" />
            </div>
          </div>
        </section>

        <section :class="section">
          <h2 class="font-semibold">Fondo</h2>
          <div class="flex gap-2">
            <button
              v-for="o in [{ v: 'solid', t: 'Color sólido' }, { v: 'gradient', t: 'Degradado' }, { v: 'image', t: 'Imagen' }]"
              :key="o.v"
              class="flex-1 px-3 py-2 rounded-lg border text-sm"
              :class="draft.bgType === o.v ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-300 hover:bg-slate-100'"
              @click="draft.bgType = o.v"
            >
              {{ o.t }}
            </button>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label :class="label" for="bgColor">{{ draft.bgType === 'image' ? 'Color de capa' : draft.bgType === 'gradient' ? 'Color inicial' : 'Color' }}</label>
              <input id="bgColor" v-model="draft.bgColor" type="color" :class="color" />
            </div>
            <template v-if="draft.bgType === 'gradient'">
              <div>
                <label :class="label" for="bgColor2">Color final</label>
                <input id="bgColor2" v-model="draft.bgColor2" type="color" :class="color" />
              </div>
              <div>
                <label :class="label" for="bgAngle">Dirección ({{ draft.bgAngle }}°)</label>
                <input id="bgAngle" v-model.number="draft.bgAngle" type="range" min="0" max="360" step="5" class="w-full accent-emerald-600" />
              </div>
            </template>
            <div v-if="draft.bgType === 'image'" class="sm:col-span-2">
              <label :class="label" for="bgOverlay">Intensidad de la capa ({{ draft.bgOverlay }}%)</label>
              <input id="bgOverlay" v-model.number="draft.bgOverlay" type="range" min="0" max="90" step="5" class="w-full accent-emerald-600" />
            </div>
          </div>
          <div v-if="draft.bgType === 'image'" class="flex items-center gap-3">
            <div class="w-20 h-12 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
              <img v-if="draft.bgImage" :src="draft.bgImage" alt="Fondo" class="w-full h-full object-cover" />
            </div>
            <label :class="btn">
              {{ draft.bgImage ? 'Cambiar imagen' : 'Subir imagen de fondo' }}
              <input type="file" accept="image/*" class="hidden" @change="onImage($event, 'bgImage')" />
            </label>
            <button v-if="draft.bgImage" :class="btn" @click="draft.bgImage = ''">Quitar</button>
          </div>
          <p v-if="draft.bgType === 'image'" class="text-xs text-slate-500">
            La capa de color sobre la imagen ayuda a que el texto se lea bien.
          </p>
        </section>

        <section :class="section">
          <h2 class="font-semibold">Texto, foto y QR</h2>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.showPhoto" type="checkbox" class="accent-emerald-600" />
            Mostrar la foto del empleado
          </label>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label :class="label" for="textColor">Color del texto</label>
              <input id="textColor" v-model="draft.textColor" type="color" :class="color" />
            </div>
            <div>
              <label :class="label" for="accent">Color de acento</label>
              <input id="accent" v-model="draft.accentColor" type="color" :class="color" />
            </div>
            <div v-if="draft.showPhoto" class="col-span-2 sm:col-span-1">
              <label :class="label" for="shape">Forma de la foto</label>
              <select id="shape" v-model="draft.photoShape" :class="input">
                <option value="rounded">Redondeada</option>
                <option value="circle">Circular</option>
                <option value="square">Cuadrada</option>
              </select>
            </div>
            <div class="col-span-2 sm:col-span-3">
              <label :class="label" for="qrOffset">Subir el QR ({{ draft.qrOffset }} mm)</label>
              <input
                id="qrOffset"
                v-model.number="draft.qrOffset"
                type="range"
                min="0"
                :max="draft.orientation === 'horizontal' ? 8 : 35"
                class="w-full accent-emerald-600"
              />
            </div>
          </div>
        </section>

        <section :class="section">
          <h2 class="font-semibold">Campos visibles</h2>
          <div class="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <label class="flex items-center gap-2"><input v-model="draft.showCargo" type="checkbox" class="accent-emerald-600" /> Puesto</label>
            <label class="flex items-center gap-2"><input v-model="draft.showDepartamento" type="checkbox" class="accent-emerald-600" /> Departamento</label>
            <label class="flex items-center gap-2"><input v-model="draft.showCedula" type="checkbox" class="accent-emerald-600" /> Cédula</label>
            <label class="flex items-center gap-2"><input v-model="draft.showFooter" type="checkbox" class="accent-emerald-600" /> Pie de página</label>
          </div>
          <div v-if="draft.showFooter">
            <label :class="label" for="footer">Texto del pie</label>
            <input id="footer" v-model="draft.footerText" maxlength="80" :class="input" />
          </div>
          <p class="text-xs text-slate-500">El nombre y el código QR siempre se muestran.</p>
        </section>

        <section :class="section">
          <h2 class="font-semibold">Reverso</h2>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.showBack" type="checkbox" class="accent-emerald-600" />
            Incluir el reverso de la tarjeta
          </label>
          <template v-if="draft.showBack">
            <p class="text-xs text-slate-500">El reverso es igual para todos los empleados.</p>
            <div class="flex items-center gap-3">
              <div class="w-20 h-20 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
                <img v-if="draft.backQrImage" :src="draft.backQrImage" alt="QR del reverso" class="max-w-full max-h-full object-contain" />
                <span v-else class="text-[10px] text-slate-400">Sin QR</span>
              </div>
              <label :class="btn">
                {{ draft.backQrImage ? 'Cambiar QR' : 'Subir imagen del QR' }}
                <input type="file" accept="image/*" class="hidden" @change="onImage($event, 'backQrImage')" />
              </label>
              <button v-if="draft.backQrImage" :class="btn" @click="draft.backQrImage = ''">Quitar</button>
            </div>
            <div v-if="draft.backQrImage" class="grid grid-cols-2 gap-3">
              <div>
                <label :class="label" for="backQrSize">Tamaño del QR ({{ draft.backQrSize }} mm)</label>
                <input id="backQrSize" v-model.number="draft.backQrSize" type="range" min="15" max="45" class="w-full accent-emerald-600" />
              </div>
              <div>
                <label :class="label" for="backQrOffset">Subir o bajar ({{ draft.backQrOffset }} mm)</label>
                <input id="backQrOffset" v-model.number="draft.backQrOffset" type="range" min="-25" max="25" class="w-full accent-emerald-600" />
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div class="w-20 h-12 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
                <img v-if="draft.backBgImage" :src="draft.backBgImage" alt="Fondo del reverso" class="w-full h-full object-cover" />
              </div>
              <label :class="btn">
                {{ draft.backBgImage ? 'Cambiar fondo' : 'Subir imagen de fondo' }}
                <input type="file" accept="image/*" class="hidden" @change="onImage($event, 'backBgImage')" />
              </label>
              <button v-if="draft.backBgImage" :class="btn" @click="draft.backBgImage = ''">Quitar</button>
            </div>
            <div>
              <label :class="label" for="backText">Texto bajo el QR (opcional)</label>
              <textarea id="backText" v-model="draft.backText" rows="2" maxlength="200" :class="input" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div v-if="!draft.backBgImage">
                <label :class="label" for="backBgColor">Color de fondo</label>
                <input id="backBgColor" v-model="draft.backBgColor" type="color" :class="color" />
              </div>
              <div>
                <label :class="label" for="backTextColor">Color del texto</label>
                <input id="backTextColor" v-model="draft.backTextColor" type="color" :class="color" />
              </div>
            </div>
          </template>
        </section>
      </div>

      <!-- Vista previa -->
      <div class="lg:sticky lg:top-6 flex flex-col items-center gap-3 print:block">
        <div class="print:hidden w-full">
          <label :class="label" for="sample">Vista previa con</label>
          <select id="sample" v-model="sampleId" :class="input">
            <option value="">Empleado de ejemplo</option>
            <option v-for="e in employees" :key="e.id" :value="e.id">{{ e.nombre }}</option>
          </select>
        </div>
        <div class="flex flex-col items-center gap-4 print:block" :class="draft.orientation === 'vertical' && 'xl:flex-row'">
          <EmployeeQrCard :employee="sample" :design="draft" />
          <CardBack :design="draft" />
        </div>
        <p class="text-xs text-slate-500 print:hidden">Tamaño real al imprimir: 54 × 85.6 mm (tamaño tarjeta)</p>
        <button :class="btn" class="print:hidden" @click="printTest">Imprimir prueba</button>
      </div>
    </div>
  </div>
</template>
