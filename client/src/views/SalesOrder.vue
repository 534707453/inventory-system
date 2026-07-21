<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">销售订单</h2>
      <el-button type="primary" @click="openDialog">
        <el-icon><Plus /></el-icon>
        新建订单
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-input
          v-model="keyword"
          placeholder="搜索订单号、产品名称"
          clearable
          style="width: 240px;"
          @keyup.enter="loadData"
          @clear="loadData"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select v-model="status" placeholder="订单状态" clearable style="width: 140px;" @change="loadData">
          <el-option label="待出库" :value="0" />
          <el-option label="已出库" :value="1" />
          <el-option label="已取消" :value="2" />
        </el-select>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 280px;"
        />
        <el-button type="primary" plain @click="loadData">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <el-table :data="tableData" class="custom-table" stripe v-loading="loading">
        <el-table-column prop="id" label="订单号" width="100" align="center">
          <template #default="{ row }">
            <span class="id-tag">SO{{ row.id.toString().padStart(6, '0') }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="customer_name" label="客户" width="140" />
        <el-table-column prop="product_name" label="产品" min-width="160">
          <template #default="{ row }">
            <span>{{ row.product_name }}</span>
            <div v-if="row.product_description" class="product-desc">{{ row.product_description }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="100" align="right" />
        <el-table-column prop="price" label="单价" width="100" align="right">
          <template #default="{ row }">¥{{ (row.price || 0).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column label="金额" width="120" align="right">
          <template #default="{ row }">¥{{ ((row.price || 0) * (row.quantity || 0)).toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">
              {{ statusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="160" />
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 0" type="text" size="small" @click="handleOutbound(row)">出库</el-button>
            <el-button type="text" size="small" style="color: #f56c6c;" @click="handleDelete(row)">删除</el-button>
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

    <el-dialog title="新建销售订单" v-model="dialogVisible" width="600px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" label-position="right">
        <el-form-item label="客户" prop="customer_id">
          <el-select v-model="form.customer_id" placeholder="请选择客户" filterable style="width: 100%;">
            <el-option v-for="c in customerList" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="选择产品" prop="product_id">
          <el-select v-model="form.product_id" placeholder="请选择产品" filterable style="width: 100%;" @change="onProductChange">
            <el-option v-for="p in productList" :key="p.id" :label="p.name" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="数量" prop="quantity">
              <el-input-number v-model="form.quantity" :min="1" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单价">
              <el-input-number v-model="form.price" :min="0" :step="0.01" :precision="2" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注信息" maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确认创建</el-button>
      </template>
    </el-dialog>

    <el-dialog title="订单出库" v-model="outboundVisible" width="500px" :close-on-click-modal="false">
      <el-form ref="outboundFormRef" :model="outboundForm" :rules="outboundRules" label-width="100px" label-position="right">
        <el-form-item label="仓库" prop="warehouse_id">
          <el-select v-model="outboundForm.warehouse_id" placeholder="请选择仓库" filterable style="width: 100%;">
            <el-option v-for="w in warehouseList" :key="w.id" :label="w.name" :value="w.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="outboundForm.remark" type="textarea" :rows="2" placeholder="请输入备注信息" maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="outboundVisible = false">取消</el-button>
        <el-button type="primary" @click="handleOutboundSubmit" :loading="outboundLoading">确认出库</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import { getSalesOrders, createSalesOrder, deleteSalesOrder, outboundSalesOrder } from '../api'
import { getProducts } from '../api'
import { getCustomers } from '../api'
import { getWarehouses } from '../api'

const tableData = ref([])
const dialogVisible = ref(false)
const outboundVisible = ref(false)
const formRef = ref()
const outboundFormRef = ref()
const keyword = ref('')
const status = ref('')
const dateRange = ref([])
const loading = ref(false)
const submitLoading = ref(false)
const outboundLoading = ref(false)
const currentOrderId = ref(null)

const productList = ref([])
const customerList = ref([])
const warehouseList = ref([])

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = ref({
  customer_id: '',
  product_id: '',
  quantity: 1,
  price: 0,
  remark: ''
})

const outboundForm = ref({
  warehouse_id: '',
  remark: ''
})

const rules = {
  customer_id: [{ required: true, message: '请选择客户', trigger: 'change' }],
  product_id: [{ required: true, message: '请选择产品', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入数量', trigger: 'blur' }]
}

const outboundRules = {
  warehouse_id: [{ required: true, message: '请选择仓库', trigger: 'change' }]
}

const statusType = (s) => {
  if (s === 0) return 'warning'
  if (s === 1) return 'success'
  return 'info'
}

const statusText = (s) => {
  if (s === 0) return '待出库'
  if (s === 1) return '已出库'
  return '已取消'
}

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value
    }
    if (status.value !== '') params.status = status.value
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    const res = await getSalesOrders(params)
    if (res.code === 200) {
      tableData.value = res.data
      pagination.value = res.pagination
    }
  } finally {
    loading.value = false
  }
}

const loadOptions = async () => {
  const [prodRes, custRes, whRes] = await Promise.all([
    getProducts({ pageSize: 100 }),
    getCustomers({ pageSize: 100 }),
    getWarehouses({ pageSize: 100 })
  ])
  if (prodRes.code === 200) productList.value = prodRes.data
  if (custRes.code === 200) customerList.value = custRes.data
  if (whRes.code === 200) warehouseList.value = whRes.data
}

const onProductChange = (id) => {
  const product = productList.value.find(p => p.id === id)
  if (product) {
    form.value.price = product.price || 0
  }
}

const openDialog = () => {
  form.value = { customer_id: '', product_id: '', quantity: 1, price: 0, remark: '' }
  dialogVisible.value = true
  formRef.value?.resetFields()
  loadOptions()
}

const handleSubmit = async () => {
  await formRef.value.validate()
  submitLoading.value = true
  try {
    const res = await createSalesOrder(form.value)
    if (res.code === 200) {
      ElMessage.success(res.message)
      dialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  } finally {
    submitLoading.value = false
  }
}

const handleOutbound = (row) => {
  currentOrderId.value = row.id
  outboundForm.value = { warehouse_id: '', remark: '' }
  outboundFormRef.value?.resetFields()
  loadOptions()
  outboundVisible.value = true
}

const handleOutboundSubmit = async () => {
  try {
    await outboundFormRef.value.validate()
  } catch {
    return
  }
  outboundLoading.value = true
  try {
    const res = await outboundSalesOrder(currentOrderId.value, outboundForm.value)
    if (res.code === 200) {
      ElMessage.success(res.message)
      outboundVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  } catch (e) {
    ElMessage.error('出库失败')
  } finally {
    outboundLoading.value = false
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该订单吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await deleteSalesOrder(row.id)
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
.search-bar { display: flex; gap: 12px; margin-bottom: 16px; }
.custom-table { border-radius: 8px; overflow: hidden; }
.id-tag { color: #67c23a; font-family: 'Courier New', monospace; font-size: 12px; font-weight: 600; }
.product-desc { font-size: 12px; color: #909399; margin-top: 2px; }
.empty-text { color: #c0c4cc; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }
</style>
