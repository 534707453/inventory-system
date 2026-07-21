<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">出入库明细</h2>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-select v-model="type" placeholder="出入库类型" clearable style="width: 120px;" @change="loadData">
          <el-option label="全部" value="" />
          <el-option label="入库" value="in" />
          <el-option label="出库" value="out" />
        </el-select>
        <el-select v-model="biz_type" placeholder="业务类型" clearable style="width: 140px;" @change="loadData">
          <el-option label="全部业务" value="" />
          <el-option label="采购入库" value="purchase_in" />
          <el-option label="销售出库" value="sales_out" />
          <el-option label="其它入库" value="other_in" />
          <el-option label="其它出库" value="other_out" />
          <el-option label="销售退货" value="sales_return" />
          <el-option label="采购退货" value="purchase_return" />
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
        <el-table-column prop="order_no" label="单据号" width="140">
          <template #default="{ row }">
            <span class="order-tag">{{ row.order_no }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="biz_type" label="类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="getBizTypeTag(row.biz_type)" size="small" effect="light">
              {{ getBizTypeLabel(row.biz_type) }}
            </el-tag>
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
            <span :class="row.type === 'in' ? 'in-qty' : 'out-qty'">
              {{ row.type === 'in' ? '+' : '-' }}{{ row.quantity }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="warehouse_name" label="仓库" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.warehouse_name" size="small" effect="plain">{{ row.warehouse_name }}</el-tag>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="partner_name" label="往来方" width="130">
          <template #default="{ row }">
            <span v-if="row.partner_name">{{ row.partner_name }}</span>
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
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { getInventoryRecords } from '../api'

const tableData = ref([])
const keyword = ref('')
const type = ref('')
const biz_type = ref('')
const dateRange = ref([])
const loading = ref(false)

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const bizTypeMap = {
  purchase_in: { label: '采购入库', tag: 'primary' },
  sales_out: { label: '销售出库', tag: 'success' },
  other_in: { label: '其它入库', tag: 'warning' },
  other_out: { label: '其它出库', tag: 'danger' },
  sales_return: { label: '销售退货', tag: 'info' },
  purchase_return: { label: '采购退货', tag: 'info' }
}

const getBizTypeLabel = (bizType) => {
  return bizTypeMap[bizType]?.label || bizType || '-'
}

const getBizTypeTag = (bizType) => {
  return bizTypeMap[bizType]?.tag || 'info'
}

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value
    }
    if (type.value) params.type = type.value
    if (biz_type.value) params.biz_type = biz_type.value
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    const res = await getInventoryRecords(params)
    if (res.code === 200) {
      tableData.value = res.data
      pagination.value = res.pagination
    }
  } finally {
    loading.value = false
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
.out-qty { color: #f56c6c; font-weight: 600; }
.empty-text { color: #c0c4cc; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }
</style>
