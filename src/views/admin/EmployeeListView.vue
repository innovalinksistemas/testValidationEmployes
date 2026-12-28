<script setup>
import { computed, onMounted, ref } from 'vue'
import StatusBadge from '../../components/StatusBadge.vue'
import { listEmployees, setEmployeeStatus } from '../../services/employeeService'
import { useAsync } from '../../composables/useAsync'
import { formatCedula, normalizeCedula } from '../../utils/cedula'
import { photoOf } from '../../config'

const employees = ref([])
const search = ref('')
const statusFilter = ref('todos')
const confirmingId = ref(null)

const { run: load, loading, error } = useAsync(async () => {
  employees.value = await listEmployees()
})
const { run: changeStatus, loading: saving, error: saveError } = useAsync(setEmployeeStatus)

onMounted(load)

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return employees.value.filter((e) => {
    if (statusFilter.value !== 'todos' && e.activo !== (statusFilter.value === 'activo')) return false
    if (!q) return true
    const qCedula = normalizeCedula(q)
    if (qCedula && e.id.includes(qCedula)) return true
    return [e.numeroEmpleado, e.nombre, e.codigoContrato, e.departamento, e.categoria, e.puesto].some((v) => String(v || '').toLowerCase().includes(q))
  })
})

const counts = computed(() => ({
  total: employees.value.length,
  activos: employees.value.filter((e) => e.activo).length,
  inactivos: employees.value.filter((e) => !e.activo).length,
}))

async function toggle(emp) {
  try {
    const updated = await changeStatus(emp.id, !emp.activo)
    Object.assign(emp, updated)
    confirmingId.value = null
  } catch {
    /* mostrado vía saveError */
  }
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-4 mb-5">
      <div>
        <h1 class="text-2xl font-bold">Empleados</h1>
        <p class="text-sm text-slate-600">
          {{ counts.total }} registrados · {{ counts.activos }} activos · {{ counts.inactivos }} inactivos
        </p>
      </div>
      <RouterLink
        to="/admin/empleados/nuevo"
        class="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700"
      >
        + Registrar empleado
      </RouterLink>
    </div>

    <div class="flex flex-wrap gap-3 mb-4">
      <input
        v-model="search"
        type="search"
        placeholder="Buscar por nombre, número, cédula, puesto…"
        class="flex-1 min-w-60 rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />
      <select
        v-model="statusFilter"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
      >
        <option value="todos">Todos</option>
        <option value="activo">Activos</option>
        <option value="inactivo">Inactivos</option>
      </select>
    </div>

    <p v-if="error || saveError" class="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{{ error || saveError }}</p>

    <div class="bg-white rounded-xl shadow-sm overflow-x-auto">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 text-left text-slate-600">
          <tr>
            <th class="px-4 py-3 font-medium">No.</th>
            <th class="px-4 py-3 font-medium">Cédula</th>
            <th class="px-4 py-3 font-medium">Nombre</th>
            <th class="px-4 py-3 font-medium hidden lg:table-cell">Puesto / Depto.</th>
            <th class="px-4 py-3 font-medium hidden lg:table-cell">Categoría / Contrato</th>
            <th class="px-4 py-3 font-medium">Estado</th>
            <th class="px-4 py-3 font-medium text-right">Acciones</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-if="loading">
            <td colspan="7" class="px-4 py-8 text-center text-slate-500">Cargando…</td>
          </tr>
          <tr v-else-if="!filtered.length">
            <td colspan="7" class="px-4 py-8 text-center text-slate-500">No hay empleados que coincidan.</td>
          </tr>
          <template v-else>
          <tr v-for="emp in filtered" :key="emp.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 font-mono text-xs whitespace-nowrap">{{ emp.numeroEmpleado || '—' }}</td>
            <td class="px-4 py-3 font-mono text-xs whitespace-nowrap">{{ formatCedula(emp.id) }}</td>
            <td class="px-4 py-3 font-medium">
              <div class="flex items-center gap-2">
                <img :src="photoOf(emp)" alt="" class="w-8 h-8 rounded-full object-cover bg-slate-200 shrink-0" />
                {{ emp.nombre }}
              </div>
            </td>
            <td class="px-4 py-3 hidden lg:table-cell">
              <div>{{ emp.puesto }}</div>
              <div class="text-xs text-slate-500">{{ emp.departamento }}</div>
            </td>
            <td class="px-4 py-3 hidden lg:table-cell">
              <div>{{ emp.categoria }}</div>
              <div class="text-xs text-slate-500">{{ emp.codigoContrato }}</div>
            </td>
            <td class="px-4 py-3">
              <StatusBadge :activo="emp.activo" />
            </td>
            <td class="px-4 py-3">
              <div class="flex justify-end gap-2 whitespace-nowrap">
                <template v-if="confirmingId === emp.id">
                  <span class="self-center text-xs text-slate-600">
                    ¿{{ emp.activo ? 'Dar de baja' : 'Reactivar' }}?
                  </span>
                  <button
                    :disabled="saving"
                    class="px-2.5 py-1 rounded-md text-white text-xs font-medium disabled:opacity-50"
                    :class="emp.activo ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'"
                    @click="toggle(emp)"
                  >
                    Sí
                  </button>
                  <button class="px-2.5 py-1 rounded-md border text-xs hover:bg-slate-100" @click="confirmingId = null">
                    No
                  </button>
                </template>
                <template v-else>
                  <RouterLink
                    :to="`/admin/empleados/${emp.id}`"
                    class="px-2.5 py-1 rounded-md border border-slate-300 text-xs hover:bg-slate-100"
                  >
                    Editar / QR
                  </RouterLink>
                  <button
                    class="px-2.5 py-1 rounded-md text-xs font-medium border"
                    :class="emp.activo
                      ? 'border-red-300 text-red-700 hover:bg-red-50'
                      : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'"
                    @click="confirmingId = emp.id"
                  >
                    {{ emp.activo ? 'Dar de baja' : 'Reactivar' }}
                  </button>
                </template>
              </div>
            </td>
          </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
