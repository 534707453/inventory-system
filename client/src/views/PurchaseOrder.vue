<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">采购订单</h2>
      <el-button type="primary" @click="openAddDialog">
        <el-icon><Plus /></el-icon>
        新建订单
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-input
          v-model="searchForm.keyword"
          placeholder="搜索订单号、产品名称"
          clearable
          style="width: 240px;"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select v-model="searchForm.status" placeholder="订单状态" clearable style="width: 140px;" @change="handleSearch">
          <el-option label="待入库" :value="0" />
          <el-option label="已入库" :value="1" />
          <el-option label="已取消" :value="2" />
        </el-select>
        <el-date-picker
          v-model="searchForm.dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 280px;"
        />
        <el-button type="primary" plain @click="handleSearch">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>

      <el-table :data="tableData" class="custom-table" stripe v-loading="loading">
        <el-table-column prop="id" label="订单号" width="120" align="center">
          <template #default="{ row }">
            <span class="id-tag">PO{{ row.id.toString().padStart(6, '0') }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="supplier_name" label="供应商" width="140" show-overflow-tooltip />
        <el-table-column prop="product_name" label="产品" min-width="160">
          <template #default="{ row }">
            <span>{{ row.product_name }}</span>
            <div v-if="row.product_description" class="product-desc">{{ row.product_description }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="100" align="right" />
        <el-table-column prop="price" label="单价" width="110" align="right">
          <template #default="{ row }">¥{{ Number(row.price).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column label="金额" width="120" align="right">
          <template #default="{ row }">¥{{ (Number(row.price) * Number(row.quantity)).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="160" />
        <el-table-column label="操作" width="160" align="center" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 0" type="primary" link size="small" @click="openInboundDialog(row)">入库</el-button>
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pagination.pageSize"
          :current-page="pagination.page"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <el-dialog title="新建采购订单" v-model="addDialogVisible" width="600px" :close-on-click-modal="false">
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="100px" label-position="right">
        <el-form-item label="供应商" prop="supplier_id">
          <el-select v-model="addForm.supplier_id" placeholder="请选择供应商" filterable style="width: 100%;">
            <el-option v-for="item in supplierList" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="选择产品" prop="product_id">
          <el-select v-model="addForm.product_id" placeholder="请选择产品" filterable style="width: 100%;" @change="onProductChange">
            <el-option v-for="item in productList" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="数量" prop="quantity">
              <el-input-number v-model="addForm.quantity" :min="1" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单价" prop="price">
              <el-input-number v-model="addForm.price" :min="0" :step="0.01" :precision="2" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="addForm.remark" type="textarea" :rows="2" placeholder="请输入备注信息" maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleAddSubmit" :loading="submitLoading">确认创建</el-button>
      </template>
    </el-dialog>

    <el-dialog title="采购入库" v-model="inboundDialogVisible" width="500px" :close-on-click-modal="false">
      <el-form ref="inboundFormRef" :model="inboundForm" :rules="inboundRules" label-width="100px" label-position="right">
        <el-form-item label="订单号">
          <el-tag type="primary">PO{{ currentOrder?.id?.toString().padStart(6, '0') }}</el-tag>
        </el-form-item>
        <el-form-item label="产品">
          <span>{{ currentOrder?.product_name }}</span>
        </el-form-item>
        <el-form-item label="入库数量">
          <span>{{ currentOrder?.quantity }}</span>
        </el-form-item>
        <el-form-item label="仓库" prop="warehouse_id">
          <el-select v-model="inboundForm.warehouse_id" placeholder="请选择仓库" filterable style="width: 100%;">
            <el-option v-for="item in warehouseList" :key="item.id" :label="item.name" :value="item.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="inboundForm.remark" type="textarea" :rows="2" placeholder="请输入备注信息" maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="inboundDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleInboundSubmit" :loading="inboundLoading">确认入库</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import {
  getPurchaseOrders,
  createPurchaseOrder,
  deletePurchaseOrder,
  inboundPurchaseOrder
} from '../api'
import { getProducts } from '../api'
import { getSuppliers } from '../api'
import { getWarehouses } from '../api'

const tableData = ref([])
const loading = ref(false)
const submitLoading = ref(false)
const inboundLoading = ref(false)

const addDialogVisible = ref(false)
const inboundDialogVisible = ref(false)
const addFormRef = ref()
const inboundFormRef = ref()
const currentOrder = ref(null)

const productList = ref([])
const supplierList = ref([])
const warehouseList = ref([])

const searchForm = reactive({
  keyword: '',
  status: '',
  dateRange: []
})

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const addForm = reactive({
  supplier_id: '',
  product_id: '',
  quantity: 1,
  price: 0,
  remark: ''
})

const inboundForm = reactive({
  warehouse_id: '',
  remark: ''
})

const addRules = {
  supplier_id: [{ required: true, message: '请选择供应商', trigger: 'change' }],
  product_id: [{ required: true, message: '请选择产品', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入数量', trigger: 'blur' }]
}

const inboundRules = {
  warehouse_id: [{ required: true, message: '请选择仓库', trigger: 'change' }]
}

const getStatusType = (status) => {
  const map = { 0: 'warning', 1: 'success', 2: 'info' }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = { 0: '待入库', 1: '已入库', 2: '已取消' }
  return map[status] || '未知'
}

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: searchForm.keyword
    }
    if (searchForm.status !== '') params.status = searchForm.status
    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      params.start_date = searchForm.dateRange[0]
      params.end_date = searchForm.dateRange[1]
    }
    const res = await getPurchaseOrders(params)
    if (res.code === 200) {
      tableData.value = res.data
      pagination.value = res.pagination
    }
  } finally {
    loading.value = false
  }
}

const loadOptions = async () => {
  const [prodRes, supRes, whRes] = await Promise.all([
    getProducts({ pageSize: 100 }),
    getSuppliers({ pageSize: 100 }),
    getWarehouses({ pageSize: 100 })
  ])
  if (prodRes.code === 200) productList.value = prodRes.data
  if (supRes.code === 200) supplierList.value = supRes.data
  if (whRes.code === 200) warehouseList.value = whRes.data
}

const onProductChange = (id) => {
  const product = productList.value.find(m => m.id === id)
  if (product) {
    addForm.price = product.price || 0
  }
}

const handleSearch = () => {
  pagination.value.page = 1
  loadData()
}

const handleReset = () => {
  searchForm.keyword = ''
  searchForm.status = ''
  searchForm.dateRange = []
  handleSearch()
}

const openAddDialog = () => {
  addForm.supplier_id = ''
  addForm.product_id = ''
  addForm.quantity = 1
  addForm.price = 0
  addForm.remark = ''
  addDialogVisible.value = true
  addFormRef.value?.resetFields()
  loadOptions()
}

const handleAddSubmit = async () => {
  try {
    await addFormRef.value.validate()
  } catch {
    return
  }
  submitLoading.value = true
  try {
    const res = await createPurchaseOrder(addForm)
    if (res.code === 200) {
      ElMessage.success(res.message)
      addDialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  } catch (e) {
    ElMessage.error('创建失败')
  } finally {
    submitLoading.value = false
  }
}

const openInboundDialog = (row) => {
  currentOrder.value = row
  inboundForm.warehouse_id = ''
  inboundForm.remark = ''
  inboundFormRef.value?.resetFields()
  loadOptions()
  inboundDialogVisible.value = true
}

const handleInboundSubmit = async () => {
  try {
    await inboundFormRef.value.validate()
  } catch {
    return
  }
  inboundLoading.value = true
  try {
    const res = await inboundPurchaseOrder(currentOrder.value.id, inboundForm)
    if (res.code === 200) {
      ElMessage.success(res.message)
      inboundDialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  } catch (e) {
    ElMessage.error('入库失败')
  } finally {
    inboundLoading.value = false
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该订单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await deletePurchaseOrder(row.id)
      if (res.code === 200) {
        ElMessage.success(res.message)
        loadData()
      } else {
        ElMessage.error(res.message)
      }
    } catch (e) {
      ElMessage.error('删除失败')
    }
  })
}

const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  pagination.value.page = 1
  loadData()
}

const handleCurrentChange = (page) => {
  pagination.value.page = page
  loadData()
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.page-container { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.page-title { font-size: 18px; font-weight: 600; color: #1a1a2e; margin: 0; }
.panel { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04); }
.search-bar { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.custom-table { border-radius: 8px; overflow: hidden; }
.id-tag { color: #667eea; font-family: 'Courier New', monospace; font-size: 12px; font-weight: 600; }
.product-desc { font-size: 12px; color: #909399; margin-top: 2px; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }
</style>
