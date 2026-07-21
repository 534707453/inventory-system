<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">产品库存</h2>
      <el-button type="warning" plain @click="showAlert = true">
        <el-icon><Warning /></el-icon>
        库存预警
        <el-badge :value="alertCount" :hidden="alertCount === 0" class="alert-badge" />
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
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
          v-model="category_id"
          placeholder="选择分类"
          clearable
          style="width: 160px;"
          @change="loadData"
        >
          <el-option label="全部分类" value="" />
          <el-option v-for="cat in categoryList" :key="cat.id" :label="cat.name" :value="cat.id" />
        </el-select>
        <el-button type="primary" plain @click="loadData">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <el-table :data="tableData" class="custom-table" stripe v-loading="loading">
        <el-table-column prop="code" label="产品编码" width="130">
          <template #default="{ row }">
            <span class="code-tag">{{ row.code }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="产品名称" min-width="180">
          <template #default="{ row }">
            <span class="name-text">{{ row.name }}</span>
            <div v-if="row.product_description" class="product-desc">{{ row.product_description }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="category_name" label="分类" width="110">
          <template #default="{ row }">
            <el-tag v-if="row.category_name" size="small" type="info" effect="plain">{{ row.category_name }}</el-tag>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="unit" label="单位" width="70" align="center" />
        <el-table-column prop="warehouse_name" label="仓库" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.warehouse_name" size="small" effect="plain">{{ row.warehouse_name }}</el-tag>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="库存数量" width="110" align="right">
          <template #default="{ row }">
            <span :class="{ 'low-stock': isLowStock(row) }">{{ row.quantity }}</span>
          </template>
        </el-table-column>
        <el-table-column label="库存金额" width="120" align="right">
          <template #default="{ row }">
            <span class="total-value">¥{{ ((row.quantity || 0) * (row.price || 0)).toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="min_stock" label="最低库存" width="90" align="center" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag v-if="isLowStock(row)" size="small" type="danger" effect="light">库存不足</el-tag>
            <el-tag v-else size="small" type="success" effect="light">正常</el-tag>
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

    <el-dialog title="库存预警" v-model="showAlert" width="640px">
      <div v-if="alertList.length > 0" class="alert-list">
        <div v-for="item in alertList" :key="item.id" class="alert-card">
          <div class="alert-icon">
            <el-icon><Warning /></el-icon>
          </div>
          <div class="alert-info">
            <span class="alert-name">{{ item.name }}</span>
            <span class="alert-code">{{ item.code }}</span>
          </div>
          <div class="alert-stock">
            <div class="stock-row">
              <span class="label">当前库存</span>
              <span class="value low">{{ item.quantity }} {{ item.unit }}</span>
            </div>
            <div class="stock-row">
              <span class="label">最低库存</span>
              <span class="value">{{ item.min_stock }} {{ item.unit }}</span>
            </div>
          </div>
          <div class="alert-value">
            <span class="label">库存金额</span>
            <span class="value">¥{{ ((item.quantity || 0) * (item.price || 0)).toFixed(2) }}</span>
          </div>
        </div>
      </div>
      <div v-else class="empty-alert">
        <el-icon :size="48"><CircleCheck /></el-icon>
        <p>库存充足，暂无预警产品</p>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Search, Warning, CircleCheck } from '@element-plus/icons-vue'
import { getStock, getStockAlert } from '../api'
import { getCategoryList, getWarehouses } from '../api'

const tableData = ref([])
const alertList = ref([])
const showAlert = ref(false)
const keyword = ref('')
const category_id = ref('')
const warehouse_id = ref('')
const categoryList = ref([])
const warehouseList = ref([])
const loading = ref(false)
const alertCount = ref(0)

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const isLowStock = (row) => {
  return row.min_stock > 0 && row.quantity < row.min_stock
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getStock({
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value,
      category_id: category_id.value,
      warehouse_id: warehouse_id.value
    })
    if (res.code === 200) {
      tableData.value = res.data
      pagination.value = res.pagination
    }
  } finally {
    loading.value = false
  }
}

const loadAlert = async () => {
  const res = await getStockAlert()
  if (res.code === 200) {
    alertList.value = res.data
    alertCount.value = res.data.length
  }
}

const loadOptions = async () => {
  const [catRes, whRes] = await Promise.all([
    getCategoryList(),
    getWarehouses({ pageSize: 100 })
  ])
  if (catRes.code === 200) categoryList.value = catRes.data
  if (whRes.code === 200) warehouseList.value = whRes.data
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

onMounted(async () => {
  loadData()
  loadAlert()
  loadOptions()
})
</script>

<style scoped>
.page-container { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.page-title { font-size: 18px; font-weight: 600; color: #1a1a2e; margin: 0; }
.alert-badge { margin-left: 4px; }
.panel { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04); }
.search-bar { display: flex; gap: 12px; margin-bottom: 16px; }
.custom-table { border-radius: 8px; overflow: hidden; }
.code-tag { display: inline-block; padding: 2px 8px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1)); color: #667eea; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; font-weight: 500; }
.name-text { font-weight: 500; color: #333; }
.product-desc { font-size: 12px; color: #909399; margin-top: 2px; }
.low-stock { color: #f56c6c; font-weight: 600; }
.total-value { font-weight: 600; color: #e6a23c; }
.empty-text { color: #c0c4cc; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }

.alert-list { display: flex; flex-direction: column; gap: 12px; max-height: 400px; overflow-y: auto; }
.alert-card { display: flex; align-items: center; gap: 16px; padding: 16px; background: #fef0f0; border: 1px solid #fde2e2; border-radius: 10px; }
.alert-icon { width: 44px; height: 44px; border-radius: 10px; background: #f56c6c; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
.alert-info { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.alert-name { font-size: 15px; font-weight: 600; color: #303133; }
.alert-code { font-size: 12px; color: #909399; font-family: 'Courier New', monospace; }
.alert-stock { display: flex; flex-direction: column; gap: 6px; padding: 0 12px; border-left: 1px solid #fde2e2; }
.stock-row { display: flex; justify-content: space-between; gap: 20px; font-size: 13px; }
.stock-row .label { color: #909399; }
.stock-row .value { font-weight: 600; color: #303133; }
.stock-row .value.low { color: #f56c6c; }
.alert-value { text-align: right; padding-left: 12px; border-left: 1px solid #fde2e2; }
.alert-value .label { display: block; font-size: 12px; color: #909399; margin-bottom: 4px; }
.alert-value .value { font-size: 16px; font-weight: 600; color: #e6a23c; }
.empty-alert { display: flex; flex-direction: column; align-items: center; padding: 40px 0; gap: 12px; color: #67c23a; }
.empty-alert p { margin: 0; color: #909399; font-size: 14px; }
</style>
