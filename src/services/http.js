// Cliente HTTP mínimo. Al migrar al backend real basta con definir VITE_API_URL
// (y, si aplica, agregar aquí el header de autenticación).
const BASE_URL = import.meta.env.VITE_API_URL || '/api'

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export async function http(path, { method = 'GET', body, headers } = {}) {
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new HttpError(0, 'No se pudo conectar con el servidor. ¿Está corriendo la API?')
  }
  if (!res.ok) {
    throw new HttpError(res.status, `Error ${res.status} al llamar ${method} ${path}`)
  }
  if (res.status === 204) return null
  return res.json()
}
