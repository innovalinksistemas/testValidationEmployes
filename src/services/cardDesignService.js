import { getSupabase, query } from './supabase'

// Diseño de la credencial (uno solo para toda la empresa): fila única de "configuracion".

export async function getCardDesign() {
  const row = await query(getSupabase().from('configuracion').select('diseno_tarjeta').eq('id', 1).maybeSingle())
  return row?.diseno_tarjeta || {}
}

export async function saveCardDesign(design) {
  const row = await query(
    getSupabase().from('configuracion').upsert({ id: 1, diseno_tarjeta: design }).select('diseno_tarjeta').single(),
  )
  return row.diseno_tarjeta
}
