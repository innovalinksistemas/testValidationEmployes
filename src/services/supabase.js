import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

let client = null

/** Cliente único de Supabase. Se crea al primer uso para poder avisar si falta la configuración. */
export function getSupabase() {
  if (!url || !key) {
    throw new Error('Falta configurar Supabase: defina VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en el archivo .env.')
  }
  client ??= createClient(url, key)
  return client
}

/** Ejecuta una consulta y devuelve sus datos, o lanza un Error con mensaje para el usuario. */
export async function query(request) {
  const { data, error, status } = await request
  if (!error) return data
  console.error('Supabase:', error)
  throw new Error(messageFor(error, status))
}

function messageFor(error, status) {
  if (!status) return 'No se pudo conectar con el servidor. Revise su conexión a internet.'
  if (error.code === '23505' && error.message.includes('numero_empleado')) {
    return 'Ya existe un empleado con este número'
  }
  if (error.code === '23505') return 'Ya existe un empleado con esta cédula'
  if (status === 401) return 'Su sesión expiró. Inicie sesión de nuevo.'
  if (status === 403 || error.code === '42501') return 'No tiene permiso para realizar esta acción.'
  return `Error del servidor: ${error.message}`
}
