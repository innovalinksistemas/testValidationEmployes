<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import CardBack from '../../components/CardBack.vue'
import EmployeeQrCard from '../../components/EmployeeQrCard.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import {
  cedulaExists,
  createEmployee,
  getEmployee,
  regenerateQr,
  setEmployeeStatus,
  updateEmployee,
} from '../../services/employeeService'
import { useAsync } from '../../composables/useAsync'
import { downloadDataUrl } from '../../utils/qr'
import { formatCedula, normalizeCedula } from '../../utils/cedula'
import { imageFileToDataUrl } from '../../utils/image'
import { config } from '../../config'

const props = defineProps({ id: { type: String, default: null } })
const router = useRouter()

const isNew = computed(() => !props.id)
const employee = ref(null)
const form = reactive({
  numeroEmpleado: '',
  nombre: '',
  cedula: '',
  codigoContrato: '',
  nac: '',
  departamento: '',
  categoria: '',
  puesto: '',
  foto: '',
})
const photoError = ref('')

async function onPhotoSelected(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  photoError.value = ''
  try {
    form.foto = await imageFileToDataUrl(file, config.photoMaxSize)
  } catch (err) {
    photoError.value = err.message
  }
}
const fieldErrors = reactive({})
const notice = ref('')
const confirmRegen = ref(false)
const card = ref(null)

const { run: load, loading, error: loadError } = useAsync(async () => {
  employee.value = await getEmployee(props.id)
  Object.keys(form).forEach((k) => (form[k] = employee.value[k] ?? ''))
  form.cedula = formatCedula(employee.value.id)
})
const { run: save, loading: saving, error: saveError } = useAsync(async () => {
  if (isNew.value) return createEmployee(form)
  return updateEmployee(props.id, form)
})
const { run: act, loading: acting, error: actError } = useAsync((fn) => fn())

onMounted(() => {
  if (!isNew.value) load().catch(() => {})
})

async function validate() {
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
  if (!form.nombre.trim()) fieldErrors.nombre = 'El nombre es obligatorio'
  if (!form.puesto.trim()) fieldErrors.puesto = 'El puesto es obligatorio'
  if (isNew.value) {
    const ced = normalizeCedula(form.cedula)
    if (!ced) fieldErrors.cedula = 'La cédula es obligatoria'
    else if (!/^\d{6,15}$/.test(ced)) fieldErrors.cedula = 'La cédula debe contener solo números (6 a 15 dígitos)'
    else if (await cedulaExists(ced)) fieldErrors.cedula = 'Ya existe un empleado con esta cédula'
  }
  return Object.keys(fieldErrors).length === 0
}

async function onSubmit() {
  notice.value = ''
  try {
    if (!(await act(validate))) return
    const saved = await save()
    if (isNew.value) {
      router.replace({ path: `/admin/empleados/${saved.id}`, query: { creado: '1' } })
    } else {
      employee.value = saved
      notice.value = 'Cambios guardados'
    }
  } catch {
    /* mostrado vía actError / saveError */
  }
}

async function toggleStatus() {
  const next = !employee.value.activo
  employee.value = await act(() => setEmployeeStatus(employee.value.id, next)).catch(() => employee.value)
}

async function doRegenerate() {
  notice.value = ''
  confirmRegen.value = false
  try {
    employee.value = await act(() => regenerateQr(employee.value.id))
  } catch {
    return // mostrado vía actError
  }
  notice.value = 'Se generó un nuevo QR. El anterior ya no es válido.'
}

function printCard() {
  window.print()
}

function downloadPng() {
  const url = card.value?.qrUrl
  if (url) downloadDataUrl(url, `QR-${employee.value.id}.png`)
}

const created = computed(() => router.currentRoute.value.query.creado === '1')
const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500'
</script>

<template>
  <div>
    <div class="mb-5 print:hidden">
      <RouterLink to="/admin/empleados" class="text-sm text-slate-500 hover:text-slate-800">← Volver al listado</RouterLink>
      <h1 class="text-2xl font-bold mt-1">
        {{ isNew ? 'Registrar empleado' : employee ? employee.nombre : 'Empleado' }}
      </h1>
      <div v-if="employee" class="flex items-center gap-2 mt-1 text-sm text-slate-600">
        <span class="font-mono">Cédula {{ formatCedula(employee.id) }}</span>
        <StatusBadge :activo="employee.activo" />
      </div>
    </div>

    <p v-if="loading" class="text-slate-500">Cargando…</p>
    <p v-else-if="loadError" class="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
      No se pudo cargar el empleado. {{ loadError }}
    </p>

    <div v-else class="grid lg:grid-cols-[1fr_auto] gap-6 items-start">
      <!-- Formulario -->
      <form class="bg-white rounded-xl shadow-sm p-5 space-y-4 print:hidden" novalidate @submit.prevent="onSubmit">
        <div v-if="created" class="p-3 rounded-lg bg-emerald-50 text-emerald-800 text-sm">
          Empleado registrado. Ya puede imprimir o descargar su credencial QR.
        </div>
        <div v-if="notice" class="p-3 rounded-lg bg-sky-50 text-sky-800 text-sm">{{ notice }}</div>
        <div v-if="saveError || actError" class="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
          {{ saveError || actError }}
        </div>

        <div class="flex items-center gap-4">
          <img
            :src="form.foto || config.referencePhoto"
            alt="Fotografía del empleado"
            class="w-24 h-24 rounded-xl object-cover border border-slate-200 bg-slate-100"
          />
          <div class="space-y-2">
            <div class="text-sm font-medium">Fotografía</div>
            <div class="flex flex-wrap gap-2">
              <label class="px-3 py-1.5 rounded-lg border border-slate-300 text-sm cursor-pointer hover:bg-slate-100">
                {{ form.foto ? 'Cambiar foto' : 'Subir foto' }}
                <input type="file" accept="image/*" class="hidden" @change="onPhotoSelected" />
              </label>
              <button
                v-if="form.foto"
                type="button"
                class="px-3 py-1.5 rounded-lg border border-slate-300 text-sm hover:bg-slate-100"
                @click="form.foto = ''"
              >
                Quitar
              </button>
            </div>
            <p v-if="photoError" class="text-xs text-red-600">{{ photoError }}</p>
            <p v-else-if="!form.foto" class="text-xs text-slate-500">Sin foto: se usará la imagen de referencia.</p>
          </div>
        </div>

        <div class="grid sm:grid-cols-2 gap-4">
          <div class="sm:col-span-2">
            <label class="block text-sm font-medium mb-1" for="nombre">Nombre completo *</label>
            <input id="nombre" v-model="form.nombre" :class="inputClass" />
            <p v-if="fieldErrors.nombre" class="text-xs text-red-600 mt-1">{{ fieldErrors.nombre }}</p>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1" for="cedula">Cédula (ID) *</label>
            <input
              id="cedula"
              v-model="form.cedula"
              :disabled="!isNew"
              inputmode="numeric"
              placeholder="001-1234567-8"
              :class="[inputClass, !isNew && 'bg-slate-100 text-slate-500 cursor-not-allowed']"
            />
            <p v-if="fieldErrors.cedula" class="text-xs text-red-600 mt-1">{{ fieldErrors.cedula }}</p>
            <p v-else-if="!isNew" class="text-xs text-slate-500 mt-1">La cédula es el ID y no se puede modificar.</p>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1" for="numeroEmpleado">No. de empleado</label>
            <input id="numeroEmpleado" v-model="form.numeroEmpleado" :class="inputClass" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1" for="codigoContrato">Código de contrato</label>
            <input id="codigoContrato" v-model="form.codigoContrato" :class="inputClass" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1" for="nac">Nacionalidad</label>
            <input id="nac" v-model="form.nac" :class="inputClass" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1" for="departamento">Departamento</label>
            <input id="departamento" v-model="form.departamento" :class="inputClass" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1" for="categoria">Categoría</label>
            <input id="categoria" v-model="form.categoria" :class="inputClass" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1" for="puesto">Puesto *</label>
            <input id="puesto" v-model="form.puesto" :class="inputClass" />
            <p v-if="fieldErrors.puesto" class="text-xs text-red-600 mt-1">{{ fieldErrors.puesto }}</p>
          </div>
        </div>

        <div class="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
          <button
            type="submit"
            :disabled="saving"
            class="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            {{ saving ? 'Guardando…' : isNew ? 'Registrar y generar QR' : 'Guardar cambios' }}
          </button>
          <button
            v-if="employee"
            type="button"
            :disabled="acting"
            class="px-4 py-2 rounded-lg border font-medium disabled:opacity-50"
            :class="employee.activo
              ? 'border-red-300 text-red-700 hover:bg-red-50'
              : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'"
            @click="toggleStatus"
          >
            {{ employee.activo ? 'Dar de baja' : 'Reactivar' }}
          </button>
        </div>
      </form>

      <!-- Credencial QR -->
      <section v-if="employee" class="flex flex-col items-center gap-3 print:block">
        <EmployeeQrCard ref="card" :employee="employee" />
        <CardBack />
        <div class="flex gap-2 print:hidden">
          <button class="px-3 py-2 rounded-lg bg-slate-900 text-white text-sm hover:bg-slate-700" @click="printCard">
            Imprimir
          </button>
          <button class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm hover:bg-slate-100" @click="downloadPng">
            Descargar QR (PNG)
          </button>
        </div>
        <RouterLink to="/admin/tarjeta" class="print:hidden text-xs text-emerald-700 underline hover:text-emerald-900">
          Personalizar diseño de la tarjeta
        </RouterLink>
        <div class="print:hidden text-center">
          <button
            v-if="!confirmRegen"
            class="text-xs text-slate-500 underline hover:text-slate-800"
            @click="confirmRegen = true"
          >
            Regenerar QR
          </button>
          <div v-else class="text-xs text-slate-600 flex items-center gap-2">
            ¿Invalidar el QR actual?
            <button :disabled="acting" class="px-2 py-0.5 rounded bg-red-600 text-white" @click="doRegenerate">Sí</button>
            <button class="px-2 py-0.5 rounded border" @click="confirmRegen = false">No</button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
