import { createRouter, createWebHistory } from 'vue-router'
import ScannerView from '../views/ScannerView.vue'

const routes = [
  { path: '/', name: 'scanner', component: ScannerView },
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

export default createRouter({
  history: createWebHistory(),
  routes,
})
