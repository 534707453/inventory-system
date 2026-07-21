import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue')
  },
  {
    path: '/',
    name: 'Layout',
    component: () => import('../views/Layout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'Dashboard', component: () => import('../views/Dashboard.vue') },
      { path: 'purchase-order', name: 'PurchaseOrder', component: () => import('../views/PurchaseOrder.vue') },
      { path: 'purchase-in', name: 'PurchaseIn', component: () => import('../views/PurchaseIn.vue') },
      { path: 'purchase-return', name: 'PurchaseReturn', component: () => import('../views/PurchaseReturn.vue') },
      { path: 'suppliers', name: 'Suppliers', component: () => import('../views/Suppliers.vue') },
      { path: 'sales-order', name: 'SalesOrder', component: () => import('../views/SalesOrder.vue') },
      { path: 'sales-out', name: 'SalesOut', component: () => import('../views/SalesOut.vue') },
      { path: 'sales-return', name: 'SalesReturn', component: () => import('../views/SalesReturn.vue') },
      { path: 'customers', name: 'Customers', component: () => import('../views/Customers.vue') },
      { path: 'warehouse', name: 'Warehouse', component: () => import('../views/Warehouse.vue') },
      { path: 'stock', name: 'Stock', component: () => import('../views/Stock.vue') },
      { path: 'stock-detail', name: 'StockDetail', component: () => import('../views/StockDetail.vue') },
      { path: 'other-in', name: 'OtherIn', component: () => import('../views/OtherIn.vue') },
      { path: 'other-out', name: 'OtherOut', component: () => import('../views/OtherOut.vue') },
      { path: 'stock-transfer', name: 'StockTransfer', component: () => import('../views/StockTransfer.vue') },
      { path: 'stock-check', name: 'StockCheck', component: () => import('../views/StockCheck.vue') },
      { path: 'materials', name: 'Materials', component: () => import('../views/Products.vue') },
      { path: 'products', name: 'Products', component: () => import('../views/Products.vue') },
      { path: 'categories', name: 'Categories', component: () => import('../views/Categories.vue') },
      { path: 'units', name: 'Units', component: () => import('../views/Units.vue') },
      { path: 'reports', name: 'Reports', component: () => import('../views/Reports.vue') },
      { path: 'users', name: 'Users', component: () => import('../views/Users.vue') }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  if (to.path !== '/login' && !token) {
    next('/login')
  } else {
    next()
  }
})

export default router
