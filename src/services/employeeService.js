import { http, HttpError } from './http'
import { normalizeCedula } from '../utils/cedula'
import { config, photoOf } from '../config'

// NOTA DE MIGRACIÓN: la generación del token QR y las fechas viven aquí solo porque
// json-server no tiene lógica. En el backend real esto debe hacerse del lado del servidor.
// El ID del empleado es su cédula (normalizada: solo dígitos/letras).

const today = () => new Date().toISOString().slice(0, 10)

function newToken() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  // Respaldo para contextos no seguros (HTTP sin localhost)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

const path = (cedula) => `/employees/${encodeURIComponent(normalizeCedula(cedula))}`

export async function listEmployees() {
  return http('/employees?_sort=nombre&_order=asc')
}

export async function getEmployee(cedula) {
  return http(path(cedula))
}

async function findByCedula(cedula) {
  try {
    return await http(path(cedula))
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return null
    throw e
  }
}

export async function cedulaExists(cedula) {
  return (await findByCedula(cedula)) !== null
}

export async function createEmployee(data) {
  const employee = {
    id: normalizeCedula(data.cedula),
    ...clean(data),
    estado: 'activo',
    fechaIngreso: data.fechaIngreso || today(),
    fechaBaja: null,
    qrToken: newToken(),
  }
  return http('/employees', { method: 'POST', body: employee })
}

/** La cédula (ID) no se modifica; solo los demás datos. */
export async function updateEmployee(cedula, data) {
  return http(path(cedula), { method: 'PATCH', body: clean(data) })
}

export async function setEmployeeStatus(cedula, estado) {
  const body = estado === 'activo' ? { estado, fechaBaja: null } : { estado: 'inactivo', fechaBaja: today() }
  return http(path(cedula), { method: 'PATCH', body })
}

/** Genera un nuevo token: el QR anterior deja de ser válido. */
export async function regenerateQr(cedula) {
  return http(path(cedula), { method: 'PATCH', body: { qrToken: newToken() } })
}

/**
 * Valida el contenido leído de un QR (token) o una cédula escrita a mano.
 * - Activo: devuelve solo el puesto (cargo) y, si está habilitado, la fotografía.
 * - Inactivo o no encontrado: no devuelve ningún dato del empleado.
 * En el backend real esto sería un endpoint tipo GET /validate/:token.
 */
export async function validateCredential(raw) {
  const value = String(raw || '').trim()
  if (!value) return { result: 'invalido', employee: null }

  const looksLikeCedula = /^[\d\s-]{6,20}$/.test(value)
  const emp = looksLikeCedula
    ? await findByCedula(value)
    : (await http(`/employees?qrToken=${encodeURIComponent(value)}`))[0]

  if (!emp) return { result: 'invalido', employee: null }
  if (emp.estado !== 'activo') return { result: 'inactivo', employee: null }
  return {
    result: 'activo',
    employee: config.showPhotoOnScan ? { cargo: emp.cargo, foto: photoOf(emp) } : { cargo: emp.cargo },
  }
}

function clean(data) {
  const fields = ['nombre', 'cargo', 'departamento', 'email', 'fechaIngreso', 'foto']
  return Object.fromEntries(
    fields.filter((f) => data[f] !== undefined).map((f) => [f, String(data[f] ?? '').trim()]),
  )
}
