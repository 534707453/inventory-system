<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">库存盘点</h2>
      <el-button type="primary" @click="openCheckDialog">
        <el-icon><Plus /></el-icon>
        创建盘点单
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-select
          v-model="statusFilter"
          placeholder="盘点状态"
          clearable
          style="width: 140px;"
          @change="loadData"
        >
          <el-option label="全部状态" value="" />
          <el-option label="进行中" :value="0" />
          <el-option label="已完成" :value="1" />
        </el-select>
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
          @change="loadData"
        />
        <el-button type="primary" plain @click="loadData">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <el-table :data="checkList" class="custom-table" stripe v-loading="loading">
        <el-table-column prop="id" label="盘点单号" width="110">
          <template #default="{ row }">
            <span class="id-tag">#{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="warehouse_name" label="仓库" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.warehouse_name" size="small" effect="plain">{{ row.warehouse_name }}</el-tag>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="check_date" label="盘点日期" width="120" />
        <el-table-column prop="operator_name" label="操作人" width="100">
          <template #default="{ row }">
            <div class="operator-cell">
              <div class="operator-avatar">{{ row.operator_name?.charAt(0) || '-' }}</div>
              <span class="operator-name">{{ row.operator_name || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'warning'" effect="light" size="small">
              {{ row.status === 1 ? '已完成' : '进行中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.remark">{{ row.remark }}</span>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="170" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="viewCheck(row)">查看详情</el-button>
            <el-button v-if="row.status === 0" type="primary" link size="small" @click="editCheck(row)">编辑明细</el-button>
            <el-button v-if="row.status === 0" type="success" link size="small" @click="completeCheck(row)">完成盘点</el-button>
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

    <el-dialog title="创建盘点单" v-model="checkDialogVisible" width="480px" :close-on-click-modal="false">
      <el-form ref="checkFormRef" :model="checkForm" :rules="checkRules" label-width="100px" label-position="right">
        <el-form-item label="盘点仓库" prop="warehouse_id">
          <el-select v-model="checkForm.warehouse_id" placeholder="请选择仓库" filterable style="width: 100%;">
            <el-option v-for="wh in warehouseList" :key="wh.id" :label="wh.name" :value="wh.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="盘点日期" prop="check_date">
          <el-date-picker v-model="checkForm.check_date" type="date" placeholder="请选择盘点日期" value-format="YYYY-MM-DD" style="width: 100%;" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="checkForm.remark" type="textarea" :rows="3" placeholder="请输入备注信息" maxlength="200" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="checkDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleCreateCheck" :loading="submitLoading">创建</el-button>
      </template>
    </el-dialog>

    <el-dialog :title="detailDialogTitle" v-model="detailDialogVisible" width="900px" :close-on-click-modal="false">
      <div v-if="currentCheck" class="detail-container">
        <div class="check-info-card">
          <div class="info-item">
            <span class="info-label">盘点单号</span>
            <span class="info-value id-tag">#{{ currentCheck.id }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">仓库</span>
            <span class="info-value">{{ currentCheck.warehouse_name || '-' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">盘点日期</span>
            <span class="info-value">{{ currentCheck.check_date }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">操作人</span>
            <span class="info-value">{{ currentCheck.operator_name }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">状态</span>
            <el-tag :type="currentCheck.status === 1 ? 'success' : 'warning'" effect="light" size="small">
              {{ currentCheck.status === 1 ? '已完成' : '进行中' }}
            </el-tag>
          </div>
        </div>

        <div v-if="currentCheck.status === 0" class="detail-tip">
          <el-icon><InfoFilled /></el-icon>
          <span>请核对并录入实际库存数量，系统将根据差异自动调整库存。</span>
        </div>

        <el-table :data="checkDetails" class="custom-table detail-table" border stripe>
          <el-table-column prop="code" label="产品编码" width="120">
            <template #default="{ row }">
              <span class="code-tag">{{ row.code }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="产品名称" min-width="140">
            <template #default="{ row }">
              <span>{{ row.name }}</span>
              <div v-if="row.product_description" class="product-desc">{{ row.product_description }}</div>
            </template>
          </el-table-column>
          <el-table-column prop="unit" label="单位" width="70" align="center" />
          <el-table-column prop="system_quantity" label="系统库存" width="110" align="right">
            <template #default="{ row }">
              <span class="sys-qty">{{ row.system_quantity }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="actual_quantity" label="实际库存" width="130" align="center">
            <template #default="{ row }">
              <el-input-number
                v-if="currentCheck.status === 0"
                v-model="row.actual_quantity"
                :min="0"
                :controls="false"
                style="width: 100%;"
                @change="calcDiff(row)"
              />
              <span v-else>{{ row.actual_quantity }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="difference" label="差异" width="90" align="right">
            <template #default="{ row }">
              <span :class="getDiffClass(row.difference)">{{ formatDiff(row.difference) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="remark" label="备注" min-width="120">
            <template #default="{ row }">
              <el-input v-if="currentCheck.status === 0" v-model="row.remark" placeholder="差异原因" size="small" />
              <span v-else-if="row.remark">{{ row.remark }}</span>
              <span v-else class="empty-text">-</span>
            </template>
          </el-table-column>
        </el-table>

        <div v-if="checkDetails.length > 0 && currentCheck.status === 0" class="diff-summary">
          <div class="summary-item surplus">
            <span class="summary-label">盘盈数量</span>
            <span class="summary-value">+{{ diffStats.surplus }}</span>
          </div>
          <div class="summary-item shortage">
            <span class="summary-label">盘亏数量</span>
            <span class="summary-value">-{{ diffStats.shortage }}</span>
          </div>
          <div class="summary-item normal">
            <span class="summary-label">账实相符</span>
            <span class="summary-value">{{ diffStats.normal }} 项</span>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
        <el-button v-if="currentCheck?.status === 0" type="primary" @click="handleSaveDetails" :loading="submitLoading">暂存</el-button>
        <el-button v-if="currentCheck?.status === 0" type="success" @click="handleConfirmCheck" :loading="confirmLoading">完成盘点</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, InfoFilled } from '@element-plus/icons-vue'
import { createStockCheck, getStockChecks, getStockCheck, confirmStockCheck, saveStockCheckDetails } from '../api'
import { getStock, getWarehouses } from '../api'

const checkList = ref([])
const checkDialogVisible = ref(false)
const detailDialogVisible = ref(false)
const detailDialogTitle = ref('盘点详情')
const checkFormRef = ref()
const currentCheckId = ref(null)
const currentCheck = ref(null)
const checkDetails = ref([])
const loading = ref(false)
const submitLoading = ref(false)
const confirmLoading = ref(false)
const statusFilter = ref('')
const warehouse_id = ref('')
const dateRange = ref([])
const warehouseList = ref([])

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const checkForm = ref({
  warehouse_id: '',
  check_date: '',
  remark: ''
})

const checkRules = {
  warehouse_id: [{ required: true, message: '请选择仓库', trigger: 'change' }],
  check_date: [{ required: true, message: '请选择盘点日期', trigger: 'blur' }]
}

const diffStats = computed(() => {
  let surplus = 0
  let shortage = 0
  let normal = 0
  checkDetails.value.forEach(row => {
    const diff = (row.actual_quantity || 0) - (row.system_quantity || 0)
    if (diff > 0) surplus += diff
    else if (diff < 0) shortage += Math.abs(diff)
    else normal++
  })
  return { surplus, shortage, normal }
})

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      pageSize: pagination.value.pageSize
    }
    if (statusFilter.value !== '' && statusFilter.value !== null) {
      params.status = statusFilter.value
    }
    if (warehouse_id.value) {
      params.warehouse_id = warehouse_id.value
    }
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    const res = await getStockChecks(params)
    if (res.code === 200) {
      checkList.value = res.data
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

const openCheckDialog = () => {
  checkForm.value = { warehouse_id: '', check_date: '', remark: '' }
  checkDialogVisible.value = true
  checkFormRef.value?.resetFields()
}

const handleCreateCheck = async () => {
  try {
    await checkFormRef.value.validate()
  } catch {
    return
  }
  submitLoading.value = true
  try {
    const res = await createStockCheck(checkForm.value)
    if (res.code === 200) {
      ElMessage.success(res.message)
      checkDialogVisible.value = false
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

const viewCheck = async (row) => {
  detailDialogTitle.value = '盘点详情'
  await loadCheckDetail(row.id)
  detailDialogVisible.value = true
}

const editCheck = async (row) => {
  detailDialogTitle.value = '编辑盘点明细'
  try {
    await loadCheckDetail(row.id)
    if (checkDetails.value.length === 0) {
      await initCheckDetails(row.id)
    }
    detailDialogVisible.value = true
  } catch (e) {
    ElMessage.error('加载盘点明细失败')
  }
}

const loadCheckDetail = async (id) => {
  currentCheckId.value = id
  const res = await getStockCheck(id)
  if (res.code === 200) {
    currentCheck.value = res.data.check
    checkDetails.value = (res.data.details || []).map(d => ({
      ...d,
      unit: d.unit_name,
      system_quantity: Number(d.system_quantity) || 0,
      actual_quantity: Number(d.actual_quantity) || 0,
      difference: Number(d.difference) || 0
    }))
  }
}

const initCheckDetails = async (id) => {
  const warehouse_id = currentCheck.value?.warehouse_id
  const stockRes = await getStock({ warehouse_id, pageSize: 1000 })
  if (stockRes.code === 200) {
    const list = stockRes.data.list || stockRes.data
    checkDetails.value = list.map(prod => ({
      product_id: prod.product_id,
      code: prod.code,
      name: prod.name,
      unit: prod.unit,
      system_quantity: Number(prod.quantity) || 0,
      actual_quantity: Number(prod.quantity) || 0,
      difference: 0,
      remark: ''
    }))
  }
}

const calcDiff = (row) => {
  row.difference = (row.actual_quantity || 0) - (row.system_quantity || 0)
}

const getDiffClass = (diff) => {
  if (diff > 0) return 'diff-positive'
  if (diff < 0) return 'diff-negative'
  return 'diff-zero'
}

const formatDiff = (diff) => {
  if (diff > 0) return `+${diff}`
  return diff
}

const handleSaveDetails = async () => {
  checkDetails.value.forEach(row => {
    row.difference = (row.actual_quantity || 0) - (row.system_quantity || 0)
  })
  submitLoading.value = true
  try {
    const res = await saveStockCheckDetails(currentCheckId.value, { details: checkDetails.value })
    if (res.code === 200) {
      ElMessage.success(res.message)
    } else {
      ElMessage.error(res.message)
    }
  } finally {
    submitLoading.value = false
  }
}

const handleConfirmCheck = async () => {
  await ElMessageBox.confirm('确定要完成此次盘点吗？完成后将根据差异自动更新库存，且不可再修改。', '完成确认', {
    confirmButtonText: '确定完成',
    cancelButtonText: '取消',
    type: 'warning',
    confirmButtonClass: 'el-button--success'
  })
  confirmLoading.value = true
  try {
    // 先保存盘点明细到数据库，再执行完成确认
    checkDetails.value.forEach(row => {
      row.difference = (row.actual_quantity || 0) - (row.system_quantity || 0)
    })
    const saveRes = await saveStockCheckDetails(currentCheckId.value, { details: checkDetails.value })
    if (saveRes.code !== 200) {
      ElMessage.error(saveRes.message || '保存盘点明细失败')
      return
    }
    const res = await confirmStockCheck(currentCheckId.value)
    if (res.code === 200) {
      ElMessage.success(res.message)
      detailDialogVisible.value = false
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  } catch {
  } finally {
    confirmLoading.value = false
  }
}

const completeCheck = (row) => {
  ElMessageBox.confirm('确定要完成此次盘点吗？完成后将根据差异自动更新库存，且不可再修改。', '完成确认', {
    confirmButtonText: '确定完成',
    cancelButtonText: '取消',
    type: 'warning',
    confirmButtonClass: 'el-button--success'
  }).then(async () => {
    const res = await confirmStockCheck(row.id)
    if (res.code === 200) {
      ElMessage.success(res.message)
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  }).catch(() => {})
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
.id-tag { display: inline-block; padding: 2px 8px; background: #f0f2f5; color: #606266; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; font-weight: 500; }
.code-tag { display: inline-block; padding: 2px 8px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1)); color: #667eea; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; font-weight: 500; }
.product-desc { font-size: 12px; color: #909399; margin-top: 2px; }
.empty-text { color: #c0c4cc; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }

.operator-cell { display: flex; align-items: center; gap: 8px; }
.operator-avatar { width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, #667eea, #764ba2); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 500; }
.operator-name { font-size: 13px; color: #303133; }

.detail-container { display: flex; flex-direction: column; gap: 16px; }
.check-info-card { display: flex; gap: 32px; padding: 16px 20px; background: linear-gradient(135deg, #f8f9ff, #f0f4ff); border-radius: 10px; border: 1px solid #e8edff; flex-wrap: wrap; }
.info-item { display: flex; flex-direction: column; gap: 6px; }
.info-label { font-size: 12px; color: #909399; }
.info-value { font-size: 14px; font-weight: 600; color: #303133; }

.detail-tip { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: #ecf5ff; border-radius: 8px; color: #409eff; font-size: 13px; }
.detail-tip .el-icon { font-size: 16px; }

.detail-table { margin-top: 0; }
.sys-qty { color: #909399; }
.diff-positive { color: #67c23a; font-weight: 600; }
.diff-negative { color: #f56c6c; font-weight: 600; }
.diff-zero { color: #909399; }

.diff-summary { display: flex; gap: 16px; padding: 16px; background: #fafafa; border-radius: 8px; margin-top: 4px; }
.summary-item { flex: 1; text-align: center; padding: 12px; border-radius: 8px; background: #fff; }
.summary-label { display: block; font-size: 12px; color: #909399; margin-bottom: 6px; }
.summary-value { font-size: 20px; font-weight: 700; }
.summary-item.surplus .summary-value { color: #67c23a; }
.summary-item.shortage .summary-value { color: #f56c6c; }
.summary-item.normal .summary-value { color: #409eff; }
</style>
