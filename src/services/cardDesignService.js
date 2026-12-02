import { loadDb, saveDb } from './localDb'

// Diseño de la credencial (uno solo para toda la empresa).
// Por ahora se guarda en el navegador (localDb.js).

export async function getCardDesign() {
  return loadDb().cardDesign || {}
}

export async function saveCardDesign(design) {
  const db = loadDb()
  db.cardDesign = JSON.parse(JSON.stringify(design))
  saveDb(db)
  return db.cardDesign
}
