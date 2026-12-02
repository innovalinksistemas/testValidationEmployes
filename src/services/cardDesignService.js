import { http, HttpError } from './http'

// Diseño de la credencial (uno solo para toda la empresa).
// En json-server es un recurso singular: GET/PUT /cardDesign

export async function getCardDesign() {
  try {
    return await http('/cardDesign')
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return {}
    throw e
  }
}

export async function saveCardDesign(design) {
  return http('/cardDesign', { method: 'PUT', body: design })
}
