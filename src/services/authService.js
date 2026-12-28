import { ref } from 'vue'
import { getSupabase, query } from './supabase'

/** Sesión actual (reactiva); null si nadie ha iniciado sesión. */
export const session = ref(null)

let initPromise = null

/** Recupera la sesión guardada y se mantiene al tanto de los cambios. */
export function initAuth() {
  initPromise ??= (async () => {
    const { auth } = getSupabase()
    const { data } = await auth.getSession()
    session.value = data.session
    auth.onAuthStateChange((_event, s) => (session.value = s))
  })()
  return initPromise
}

export async function signIn(email, password) {
  await initAuth()
  const supabase = getSupabase()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code === 'invalid_credentials') throw new Error('Correo o contraseña incorrectos')
    if (error.code === 'email_not_confirmed') throw new Error('Debe confirmar su correo antes de iniciar sesión')
    throw new Error(`No se pudo iniciar sesión: ${error.message}`)
  }
  // Sin este aviso, RLS mostraría el listado vacío a quien no es administrador
  let isAdmin = false
  try {
    isAdmin = await query(supabase.rpc('es_admin'))
  } finally {
    if (!isAdmin) await signOut()
  }
  if (!isAdmin) throw new Error('Su usuario no tiene acceso a la administración')
}

export async function signOut() {
  // 'local': cierra solo la sesión de este navegador
  await getSupabase().auth.signOut({ scope: 'local' })
  session.value = null
}
