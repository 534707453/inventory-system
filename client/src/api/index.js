import request from './request'

// 认证
export const login = (data) => request.post('/auth/login', data)
export const register = (data) => request.post('/auth/register', data)
export const getProfile = () => request.get('/auth/profile')
export const updateProfile = (data) => request.put('/auth/profile', data)
export const getUsers = () => request.get('/auth/users')
export const deleteUser = (id) => request.delete(`/auth/users/${id}`)

// 产品分类
export const getCategories = () => request.get('/categories')
export const getCategoryList = () => request.get('/categories/list')
export const createCategory = (data) => request.post('/categories', data)
export const updateCategory = (id, data) => request.put(`/categories/${id}`, data)
export const deleteCategory = (id) => request.delete(`/categories/${id}`)

// 产品单位
export const getUnits = (params) => request.get('/units', { params })
export const createUnit = (data) => request.post('/units', data)
export const updateUnit = (id, data) => request.put(`/units/${id}`, data)
export const deleteUnit = (id) => request.delete(`/units/${id}`)

// 供应商
export const getSuppliers = (params) => request.get('/suppliers', { params })
export const getSupplier = (id) => request.get(`/suppliers/${id}`)
export const createSupplier = (data) => request.post('/suppliers', data)
export const updateSupplier = (id, data) => request.put(`/suppliers/${id}`, data)
export const deleteSupplier = (id) => request.delete(`/suppliers/${id}`)

// 客户
export const getCustomers = (params) => request.get('/customers', { params })
export const createCustomer = (data) => request.post('/customers', data)
export const updateCustomer = (id, data) => request.put(`/customers/${id}`, data)
export const deleteCustomer = (id) => request.delete(`/customers/${id}`)

// 仓库
export const getWarehouses = (params) => request.get('/warehouses', { params })
export const createWarehouse = (data) => request.post('/warehouses', data)
export const updateWarehouse = (id, data) => request.put(`/warehouses/${id}`, data)
export const deleteWarehouse = (id) => request.delete(`/warehouses/${id}`)

// 产品管理
export const getProducts = (params) => request.get('/products', { params })
export const getProduct = (id) => request.get(`/products/${id}`)
export const createProduct = (data) => request.post('/products', data)
export const updateProduct = (id, data) => request.put(`/products/${id}`, data)
export const deleteProduct = (id) => request.delete(`/products/${id}`)

// 库存查询
export const getStock = (params) => request.get('/stock', { params })
export const getStockAlert = (params) => request.get('/stock/alert', { params })

// 出入库（统一接口，通过type区分）
export const getInventoryIn = (params) => request.get('/inventory/in', { params })
export const createInventoryIn = (data) => request.post('/inventory/in', data)
export const deleteInventoryIn = (id) => request.delete(`/inventory/in/${id}`)

export const getInventoryOut = (params) => request.get('/inventory/out', { params })
export const createInventoryOut = (data) => request.post('/inventory/out', data)
export const deleteInventoryOut = (id) => request.delete(`/inventory/out/${id}`)

export const getInventoryRecords = (params) => request.get('/inventory/records', { params })

// 采购管理
export const getPurchaseOrders = (params) => request.get('/purchase/orders', { params })
export const createPurchaseOrder = (data) => request.post('/purchase/orders', data)
export const deletePurchaseOrder = (id) => request.delete(`/purchase/orders/${id}`)
export const inboundPurchaseOrder = (id, data) => request.post(`/purchase/orders/${id}/inbound`, data)
export const purchaseReturn = (data) => request.post('/purchase/return', data)

// 销售管理
export const getSalesOrders = (params) => request.get('/sales/orders', { params })
export const createSalesOrder = (data) => request.post('/sales/orders', data)
export const deleteSalesOrder = (id) => request.delete(`/sales/orders/${id}`)
export const outboundSalesOrder = (id, data) => request.post(`/sales/orders/${id}/outbound`, data)
export const salesReturn = (data) => request.post('/sales/return', data)

// 库存调拨
export const stockTransfer = (data) => request.post('/stock/transfer', data)
export const getStockTransfer = (params) => request.get('/stock/transfer', { params })

// 库存盘点
export const createStockCheck = (data) => request.post('/stock/check', data)
export const getStockChecks = (params) => request.get('/stock/check', { params })
export const getStockCheck = (id) => request.get(`/stock/check/${id}`)
export const confirmStockCheck = (id, data) => request.post(`/stock/check/${id}/confirm`, data)
export const saveStockCheckDetails = (id, data) => request.post(`/stock/check/${id}/save-details`, data)

// 统计报表
export const getReportSummary = (params) => request.get('/reports/summary', { params })
export const getReportStockByCategory = (params) => request.get('/reports/stock-by-category', { params })
export const getReportInOutTrend = (params) => request.get('/reports/in-out-trend', { params })
