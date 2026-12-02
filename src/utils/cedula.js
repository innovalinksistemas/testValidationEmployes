/** Deja solo dígitos/letras: "001-1234567-8" -> "00112345678". Se usa como ID. */
export function normalizeCedula(value) {
  return String(value || '').replace(/[^0-9a-z]/gi, '').toUpperCase()
}

/** Formato de visualización 000-0000000-0 cuando tiene 11 dígitos; si no, tal cual. */
export function formatCedula(value) {
  const v = normalizeCedula(value)
  return /^\d{11}$/.test(v) ? `${v.slice(0, 3)}-${v.slice(3, 10)}-${v.slice(10)}` : v
}
