import { HttpError } from './http'
import { loadDb, saveDb } from './localDb'
import { normalizeCedula } from '../utils/cedula'
import { config, photoOf } from '../config'

// NOTA DE MIGRACIÓN: por ahora los datos viven en el navegador (localDb.js).
// La generación del token QR y las fechas deben pasar al backend real cuando exista.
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

const clone = (v) => (v ? JSON.parse(JSON.stringify(v)) : v)

function notFound() {
  return new HttpError(404, 'Empleado no encontrado')
}

/** Aplica cambios a un empleado existente y guarda. */
function patch(cedula, changes) {
  const db = loadDb()
  const emp = db.employees.find((e) => e.id === normalizeCedula(cedula))
  if (!emp) throw notFound()
  Object.assign(emp, changes)
  saveDb(db)
  return clone(emp)
}

export async function listEmployees() {
  return loadDb().employees.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

export async function getEmployee(cedula) {
  const emp = await findByCedula(cedula)
  if (!emp) throw notFound()
  return emp
}

async function findByCedula(cedula) {
  const id = normalizeCedula(cedula)
  return loadDb().employees.find((e) => e.id === id) || null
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
  const db = loadDb()
  if (db.employees.some((e) => e.id === employee.id)) {
    throw new HttpError(409, 'Ya existe un empleado con esta cédula')
  }
  db.employees.push(employee)
  saveDb(db)
  return clone(employee)
}

/** La cédula (ID) no se modifica; solo los demás datos. */
export async function updateEmployee(cedula, data) {
  return patch(cedula, clean(data))
}

export async function setEmployeeStatus(cedula, estado) {
  const body = estado === 'activo' ? { estado, fechaBaja: null } : { estado: 'inactivo', fechaBaja: today() }
  return patch(cedula, body)
}

/** Genera un nuevo token: el QR anterior deja de ser válido. */
export async function regenerateQr(cedula) {
  return patch(cedula, { qrToken: newToken() })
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
    : loadDb().employees.find((e) => e.qrToken === value)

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
