import { getSupabase, query } from './supabase'
import { normalizeCedula } from '../utils/cedula'
import { config, photoOf } from '../config'

// Empleados en la tabla "empleados" de Supabase (ver supabase/schema.sql).
// El ID del empleado es su cédula (normalizada: solo dígitos/letras).

// Campo en la app -> columna en la tabla
const COLUMNS = {
  id: 'cedula',
  numeroEmpleado: 'numero_empleado',
  nombre: 'nombre',
  codigoContrato: 'codigo_contrato',
  activo: 'activo',
  nac: 'nac',
  departamento: 'departamento',
  categoria: 'categoria',
  puesto: 'puesto',
  foto: 'foto',
  qrToken: 'qr_token',
}
const SELECT = Object.entries(COLUMNS)
  .map(([field, column]) => `${field}:${column}`)
  .join(',')

// Supabase devuelve como máximo 1000 filas por consulta
const PAGE_SIZE = 1000

const table = () => getSupabase().from('empleados')

const toRow = (data) => Object.fromEntries(Object.entries(data).map(([field, v]) => [COLUMNS[field], v]))

function required(employee) {
  if (!employee) throw new Error('Empleado no encontrado')
  return employee
}

async function patch(cedula, changes) {
  return required(
    await query(table().update(toRow(changes)).eq('cedula', normalizeCedula(cedula)).select(SELECT).maybeSingle()),
  )
}

export async function listEmployees() {
  const all = []
  let page
  do {
    page = await query(table().select(SELECT).order('cedula').range(all.length, all.length + PAGE_SIZE - 1))
    all.push(...page)
  } while (page.length === PAGE_SIZE)
  return all.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

export async function getEmployee(cedula) {
  return required(await query(table().select(SELECT).eq('cedula', normalizeCedula(cedula)).maybeSingle()))
}

export async function cedulaExists(cedula) {
  return (await query(table().select('cedula').eq('cedula', normalizeCedula(cedula)).maybeSingle())) !== null
}

/** El estado inicial y el token del QR los asigna la base de datos. */
export async function createEmployee(data) {
  const employee = { id: normalizeCedula(data.cedula), ...clean(data) }
  return query(table().insert(toRow(employee)).select(SELECT).single())
}

/** La cédula (ID) no se modifica; solo los demás datos. */
export async function updateEmployee(cedula, data) {
  return patch(cedula, clean(data))
}

export async function setEmployeeStatus(cedula, activo) {
  return patch(cedula, { activo })
}

/** Genera un nuevo token: el QR anterior deja de ser válido. */
export async function regenerateQr(cedula) {
  return required(
    await query(
      getSupabase().rpc('regenerar_qr', { p_cedula: normalizeCedula(cedula) }).select(SELECT).maybeSingle(),
    ),
  )
}

/**
 * Valida el contenido leído de un QR (token) o una cédula escrita a mano.
 * Es público: usa la función validar_credencial, que solo devuelve el puesto y la foto
 * de empleados activos, y ningún dato si está inactivo o no existe.
 */
export async function validateCredential(raw) {
  const { result, puesto, foto } = await query(
    getSupabase().rpc('validar_credencial', { valor: String(raw || '').trim() }),
  )
  if (result !== 'activo') return { result, employee: null }
  return { result, employee: config.showPhotoOnScan ? { puesto, foto: photoOf({ foto }) } : { puesto } }
}

function clean(data) {
  const fields = [
    'numeroEmpleado', 'nombre', 'codigoContrato', 'nac', 'departamento', 'categoria', 'puesto', 'foto',
  ]
  return Object.fromEntries(
    fields.filter((f) => data[f] !== undefined).map((f) => [f, String(data[f] ?? '').trim()]),
  )
}
