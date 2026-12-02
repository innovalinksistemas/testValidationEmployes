// "Base de datos" local en el navegador (localStorage), sin API ni json-server.
// La primera vez se carga con los datos de ejemplo; después cada navegador guarda
// sus propios cambios. Al migrar al backend real, los servicios vuelven a usar http.js.

const STORAGE_KEY = 'validacion-empleados:db'

const SEED = {
  cardDesign: {},
  employees: [
    {
      id: '00112345678',
      nombre: 'Ana Pérez',
      cargo: 'Cajera',
      departamento: 'Ventas',
      email: 'ana.perez@demo.com',
      estado: 'activo',
      fechaIngreso: '2026-01-10',
      fechaBaja: null,
      qrToken: '84e86085-c450-45d9-b779-978f92a9ad3e',
    },
    {
      id: '00276543210',
      nombre: 'Carlos Gómez',
      cargo: 'Supervisor de seguridad',
      departamento: 'Operaciones',
      email: 'carlos.gomez@demo.com',
      estado: 'activo',
      fechaIngreso: '2025-08-03',
      fechaBaja: null,
      qrToken: '9f775911-20fb-444a-87a9-5e7e3c2b9753',
    },
    {
      id: '00311122234',
      nombre: 'María Rodríguez',
      cargo: 'Repartidora',
      departamento: 'Logística',
      email: 'maria.rodriguez@demo.com',
      estado: 'inactivo',
      fechaIngreso: '2024-11-20',
      fechaBaja: '2026-10-15',
      qrToken: '75b15f86-95d5-44ca-9971-664b3b989923',
    },
    {
      id: '00455566678',
      nombre: 'Luis Fernández',
      cargo: 'Técnico de mantenimiento',
      departamento: 'Mantenimiento',
      email: 'luis.fernandez@demo.com',
      estado: 'activo',
      fechaIngreso: '2026-03-01',
      fechaBaja: null,
      qrToken: '4e804ec9-4742-453f-9070-8bc7a8472e81',
    },
  ],
}

const clone = (v) => JSON.parse(JSON.stringify(v))

export function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // Datos corruptos o localStorage no disponible: se reinicia con el ejemplo
  }
  return clone(SEED)
}

export function saveDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    throw new Error('No se pudieron guardar los datos: el almacenamiento del navegador está lleno (revise el tamaño de las fotos).')
  }
}

/** Vuelve a los datos de ejemplo (útil para pruebas). */
export function resetDb() {
  localStorage.removeItem(STORAGE_KEY)
}
