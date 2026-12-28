import { createRouter, createWebHistory } from 'vue-router'
import ScannerView from '../views/ScannerView.vue'
import { initAuth, session } from '../services/authService'

const routes = [
  { path: '/', name: 'scanner', component: ScannerView },
  { path: '/login', name: 'login', component: () => import('../views/LoginView.vue') },
  { path: '/admin', redirect: '/admin/empleados' },
  {
    path: '/admin/empleados',
    name: 'employees',
    component: () => import('../views/admin/EmployeeListView.vue'),
  },
  {
    path: '/admin/empleados/nuevo',
    name: 'employee-new',
    component: () => import('../views/admin/EmployeeFormView.vue'),
  },
  {
    path: '/admin/empleados/:id',
    name: 'employee-edit',
    component: () => import('../views/admin/EmployeeFormView.vue'),
    props: true,
  },
  {
    path: '/admin/tarjeta',
    name: 'card-design',
    component: () => import('../views/admin/CardDesignView.vue'),
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// /admin requiere sesión. Esto solo decide qué pantalla mostrar: los datos los protege
// la base de datos (políticas RLS en supabase/schema.sql).
router.beforeEach(async (to) => {
  if (!to.path.startsWith('/admin')) return
  await initAuth().catch(() => {}) // si falta configuración, el login muestra el motivo
  if (!session.value) return { name: 'login', query: { redirect: to.fullPath } }
})

export default router
