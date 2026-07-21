<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">其它入库</h2>
      <el-button type="primary" @click="openDialog">
        <el-icon><Plus /></el-icon>
        新增入库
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
          v-model="warehouse_id"
          placeholder="选择仓库"
          clearable
          style="width: 160px;"
          @change="loadData"
        >
          <el-option label="全部仓库" value="" />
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
        <el-table-column prop="order_no" label="入库单号" width="140">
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
            <span class="in-qty">+{{ row.quantity }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="warehouse_name" label="仓库" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.warehouse_name" size="small" effect="plain">{{ row.warehouse_name }}</el-tag>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" min-width="120">
          <template #default="{ row }">
            <el-tag v-if="row.reason" size="small" type="warning" effect="plain">{{ getReasonLabel(row.reason) }}</el-tag>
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
        <el-table-column label="操作" width="80" align="center">
          <template #default="{ row }">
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

    <el-dialog title="新增其它入库" v-model="dialogVisible" width="600px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" label-position="right">
        <el-form-item label="选择产品" prop="product_id">
          <el-select
            v-model="form.product_id"
            placeholder="请选择产品"
            filterable
            style="width: 100%;"
          >
            <el-option
              v-for="prod in productList"
              :key="prod.id"
              :label="`${prod.code} - ${prod.name}`"
              :value="prod.id"
            />
          </el-select>
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="入库仓库" prop="warehouse_id">
              <el-select v-model="form.warehouse_id" placeholder="请选择仓库" filterable style="width: 100%;">
                <el-option v-for="wh in warehouseList" :key="wh.id" :label="wh.name" :value="wh.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="入库数量" prop="quantity">
              <el-input-number v-model="form.quantity" :min="1" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="入库原因" prop="reason">
          <el-select v-model="form.reason" placeholder="请选择原因" style="width: 100%;">
            <el-option label="盘盈" value="inventory_profit" />
            <el-option label="赠送" value="gift" />
            <el-option label="借入" value="borrow_in" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注信息" maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确认入库</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import { getInventoryIn, createInventoryIn, deleteInventoryIn } from '../api'
import { getProducts, getWarehouses } from '../api'

const tableData = ref([])
const dialogVisible = ref(false)
const formRef = ref()
const keyword = ref('')
const warehouse_id = ref('')
const dateRange = ref([])
const loading = ref(false)
const submitLoading = ref(false)

const productList = ref([])
const warehouseList = ref([])

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = ref({
  product_id: '',
  warehouse_id: '',
  quantity: 1,
  reason: '',
  remark: ''
})

const rules = {
  product_id: [{ required: true, message: '请选择产品', trigger: 'change' }],
  warehouse_id: [{ required: true, message: '请选择仓库', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入入库数量', trigger: 'blur' }],
  reason: [{ required: true, message: '请选择入库原因', trigger: 'change' }]
}

const reasonMap = {
  inventory_profit: '盘盈',
  gift: '赠送',
  borrow_in: '借入',
  other: '其他'
}

const getReasonLabel = (reason) => {
  return reasonMap[reason] || reason
}

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      type: 'other',
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value
    }
    if (warehouse_id.value) params.warehouse_id = warehouse_id.value
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    const res = await getInventoryIn(params)
    if (res.code === 200) {
      tableData.value = res.data
      pagination.value = res.pagination
    }
  } finally {
    loading.value = false
  }
}

const loadOptions = async () => {
  const [prodRes, whRes] = await Promise.all([
    getProducts({ pageSize: 100 }),
    getWarehouses({ pageSize: 100 })
  ])
  if (prodRes.code === 200) productList.value = prodRes.data
  if (whRes.code === 200) warehouseList.value = whRes.data
}

const openDialog = () => {
  form.value = { product_id: '', warehouse_id: '', quantity: 1, reason: '', remark: '' }
  formRef.value?.resetFields()
  loadOptions()
  dialogVisible.value = true
}

const handleSubmit = async () => {
  await formRef.value.validate()
  submitLoading.value = true
  try {
    const res = await createInventoryIn({
      type: 'other',
      ...form.value
    })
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

const handleSizeChange = (size) => {
  pagination.value.pageSize = size
  pagination.value.page = 1
  loadData()
}

const handleCurrentChange = (page) => {
  pagination.value.page = page
  loadData()
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除这条入库记录吗？删除后库存将回滚。', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    const res = await deleteInventoryIn(row.id)
    if (res.code === 200) {
      ElMessage.success(res.message)
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  } catch (e) {
    if (e !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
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
.in-qty { color: #67c23a; font-weight: 600; }
.empty-text { color: #c0c4cc; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }
</style>
