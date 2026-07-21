<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">库存调拨</h2>
      <el-button type="primary" @click="openDialog">
        <el-icon><ArrowRight /></el-icon>
        新增调拨
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-input
          v-model="keyword"
          placeholder="搜索产品编码、名称"
          clearable
          style="width: 240px;"
          @keyup.enter="loadData"
          @clear="loadData"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select
          v-model="from_warehouse"
          placeholder="调出仓库"
          clearable
          style="width: 140px;"
          @change="loadData"
        >
          <el-option v-for="wh in warehouseList" :key="wh.id" :label="wh.name" :value="wh.id" />
        </el-select>
        <el-select
          v-model="to_warehouse"
          placeholder="调入仓库"
          clearable
          style="width: 140px;"
          @change="loadData"
        >
          <el-option v-for="wh in warehouseList" :key="wh.id" :label="wh.name" :value="wh.id" />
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
        <el-table-column prop="order_no" label="调拨单号" width="140">
          <template #default="{ row }">
            <span class="order-tag">{{ row.order_no }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="product_name" label="产品" min-width="180">
          <template #default="{ row }">
            <div class="product-cell">
              <span class="code-tag">{{ row.product_code }}</span>
              <span class="product-name">{{ row.product_name }}</span>
            </div>
            <div v-if="row.product_description" class="product-desc">{{ row.product_description }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="100" align="right">
          <template #default="{ row }">
            <span class="transfer-qty">{{ row.quantity }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="from_warehouse_name" label="调出仓库" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.from_warehouse_name" size="small" type="danger" effect="plain">{{ row.from_warehouse_name }}</el-tag>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="to_warehouse_name" label="调入仓库" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.to_warehouse_name" size="small" type="success" effect="plain">{{ row.to_warehouse_name }}</el-tag>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="operator_name" label="操作员" width="90" />
        <el-table-column prop="created_at" label="时间" width="160" />
        <el-table-column prop="remark" label="备注" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.remark">{{ row.remark }}</span>
            <span v-else class="empty-text">-</span>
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

    <el-dialog title="新增库存调拨" v-model="dialogVisible" width="600px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" label-position="right">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="调出仓库" prop="from_warehouse_id">
              <el-select v-model="form.from_warehouse_id" placeholder="请选择调出仓库" filterable style="width: 100%;" @change="loadProductStock">
                <el-option v-for="wh in warehouseList" :key="wh.id" :label="wh.name" :value="wh.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="调入仓库" prop="to_warehouse_id">
              <el-select v-model="form.to_warehouse_id" placeholder="请选择调入仓库" filterable style="width: 100%;">
                <el-option v-for="wh in warehouseList" :key="wh.id" :label="wh.name" :value="wh.id" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="选择产品" prop="product_id">
          <el-select
            v-model="form.product_id"
            placeholder="请选择产品"
            filterable
            style="width: 100%;"
            @change="onProductChange"
          >
            <el-option
              v-for="prod in productList"
              :key="prod.id"
              :label="`${prod.code} - ${prod.name} (库存: ${prod.quantity})`"
              :value="prod.id"
            />
          </el-select>
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="当前库存">
              <el-tag :type="currentStock > 0 ? 'success' : 'danger'" effect="plain">{{ currentStock }} {{ selectedUnit }}</el-tag>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="调拨数量" prop="quantity">
              <el-input-number v-model="form.quantity" :min="1" :max="currentStock || undefined" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注信息" maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确认调拨</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowRight, Search } from '@element-plus/icons-vue'
import { stockTransfer, getStockTransfer } from '../api'
import { getStock, getWarehouses } from '../api'

const tableData = ref([])
const dialogVisible = ref(false)
const formRef = ref()
const keyword = ref('')
const from_warehouse = ref('')
const to_warehouse = ref('')
const dateRange = ref([])
const loading = ref(false)
const submitLoading = ref(false)

const productList = ref([])
const warehouseList = ref([])
const currentStock = ref(0)
const selectedUnit = ref('')

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = ref({
  from_warehouse_id: '',
  to_warehouse_id: '',
  product_id: '',
  quantity: 1,
  remark: ''
})

const rules = {
  from_warehouse_id: [{ required: true, message: '请选择调出仓库', trigger: 'change' }],
  to_warehouse_id: [{ required: true, message: '请选择调入仓库', trigger: 'change' }],
  product_id: [{ required: true, message: '请选择产品', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入调拨数量', trigger: 'blur' }]
}

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value
    }
    if (from_warehouse.value) params.from_warehouse_id = from_warehouse.value
    if (to_warehouse.value) params.to_warehouse_id = to_warehouse.value
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    const res = await getStockTransfer(params)
    if (res.code === 200) {
      tableData.value = res.data
      pagination.value = res.pagination
    }
  } finally {
    loading.value = false
  }
}

const loadOptions = async () => {
  const whRes = await getWarehouses({ pageSize: 100 })
  if (whRes.code === 200) warehouseList.value = whRes.data
}

const loadProductStock = async () => {
  if (!form.value.from_warehouse_id) {
    productList.value = []
    return
  }
  const stockRes = await getStock({
    warehouse_id: form.value.from_warehouse_id,
    pageSize: 100
  })
  if (stockRes.code === 200) {
    const list = stockRes.data.list || stockRes.data
    productList.value = list.filter(m => m.quantity > 0).map(m => ({
      id: m.product_id,
      code: m.code,
      name: m.name,
      quantity: m.quantity,
      unit_name: m.unit_name
    }))
  }
}

const onProductChange = (id) => {
  const product = productList.value.find(m => m.id === id)
  if (product) {
    currentStock.value = product.quantity || 0
    selectedUnit.value = product.unit_name || ''
    form.value.quantity = Math.min(1, currentStock.value)
  }
}

const openDialog = () => {
  form.value = { from_warehouse_id: '', to_warehouse_id: '', product_id: '', quantity: 1, remark: '' }
  currentStock.value = 0
  selectedUnit.value = ''
  productList.value = []
  dialogVisible.value = true
  formRef.value?.resetFields()
  loadOptions()
}

const handleSubmit = async () => {
  if (form.value.from_warehouse_id === form.value.to_warehouse_id) {
    ElMessage.error('调出仓库和调入仓库不能相同')
    return
  }
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  submitLoading.value = true
  try {
    const res = await stockTransfer(form.value)
    if (res.code === 200) {
      ElMessage.success(res.message)
      dialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  } catch (e) {
    ElMessage.error('调拨失败')
  } finally {
    submitLoading.value = false
  }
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
  loadOptions()
})
</script>

<style scoped>
.page-container { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.page-title { font-size: 18px; font-weight: 600; color: #1a1a2e; margin: 0; }
.panel { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04); }
.search-bar { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.custom-table { border-radius: 8px; overflow: hidden; }
.order-tag { color: #667eea; font-family: 'Courier New', monospace; font-size: 12px; font-weight: 500; }
.code-tag { display: inline-block; padding: 2px 8px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1)); color: #667eea; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; font-weight: 500; margin-right: 8px; }
.product-cell { display: flex; align-items: center; }
.product-name { font-weight: 500; color: #333; }
.product-desc { font-size: 12px; color: #909399; margin-top: 2px; }
.transfer-qty { color: #409eff; font-weight: 600; }
.empty-text { color: #c0c4cc; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }
</style>
