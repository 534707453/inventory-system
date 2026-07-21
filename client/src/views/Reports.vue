<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">统计报表</h2>
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        style="width: 300px;"
        @change="loadData"
      />
    </div>

    <el-row :gutter="16" class="stat-row">
      <el-col :span="6" v-for="(stat, index) in statCards" :key="index">
        <div class="stat-card" :class="'card-' + index">
          <div class="stat-left">
            <span class="stat-label">{{ stat.label }}</span>
            <span class="stat-value">{{ stat.value }}</span>
            <span class="stat-desc">{{ stat.desc }}</span>
          </div>
          <div class="stat-icon">
            <el-icon :size="28"><component :is="stat.icon" /></el-icon>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="chart-row">
      <el-col :span="14">
        <div class="panel">
          <div class="panel-header">
            <h3 class="panel-title">出入库趋势</h3>
            <el-radio-group v-model="chartType" size="small" @change="renderCharts">
              <el-radio-button value="inout">出入库</el-radio-button>
              <el-radio-button value="category">分类占比</el-radio-button>
            </el-radio-group>
          </div>
          <div class="panel-body">
            <div ref="chartRef" class="chart-box"></div>
          </div>
        </div>
      </el-col>
      <el-col :span="10">
        <div class="panel">
          <div class="panel-header">
            <h3 class="panel-title">库存概览</h3>
          </div>
          <div class="panel-body">
            <div class="overview-list">
              <div class="overview-item">
                <div class="overview-icon in">
                  <el-icon><TrendCharts /></el-icon>
                </div>
                <div class="overview-info">
                  <span class="overview-label">{{ inOutLabel }}入库</span>
                  <span class="overview-value in-value">+{{ summary.today_in || 0 }}</span>
                </div>
              </div>
              <div class="overview-item">
                <div class="overview-icon out">
                  <el-icon><TrendCharts /></el-icon>
                </div>
                <div class="overview-info">
                  <span class="overview-label">{{ inOutLabel }}出库</span>
                  <span class="overview-value out-value">-{{ summary.today_out || 0 }}</span>
                </div>
              </div>
              <div class="overview-item">
                <div class="overview-icon stock">
                  <el-icon><Box /></el-icon>
                </div>
                <div class="overview-info">
                  <span class="overview-label">库存总量</span>
                  <span class="overview-value">{{ summary.stock_quantity || 0 }}</span>
                </div>
              </div>
              <div class="overview-item">
                <div class="overview-icon value">
                  <el-icon><Money /></el-icon>
                </div>
                <div class="overview-info">
                  <span class="overview-label">库存总值</span>
                  <span class="overview-value value-text">¥{{ (summary.stock_value || 0).toFixed(2) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <div class="panel">
      <div class="panel-header">
        <h3 class="panel-title">产品库存价值排行</h3>
        <el-tag type="info" effect="plain">Top {{ stockList.length }}</el-tag>
      </div>
      <div class="panel-body">
        <el-table :data="stockList" class="custom-table" stripe v-loading="loading">
          <el-table-column type="index" label="排名" width="70" align="center">
            <template #default="{ $index }">
              <span :class="'rank-' + ($index + 1)">{{ $index + 1 }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="code" label="产品编码" width="130">
            <template #default="{ row }">
              <span class="code-tag">{{ row.code }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="name" label="产品名称" min-width="160">
            <template #default="{ row }">
              <span>{{ row.name }}</span>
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
          <el-table-column prop="quantity" label="库存数量" width="100" align="right" />
          <el-table-column prop="price" label="单价" width="100" align="right">
            <template #default="{ row }">¥{{ row.price.toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="value" label="库存价值" width="130" align="right">
            <template #default="{ row }">
              <span class="value-text">¥{{ (row.quantity * row.price).toFixed(2) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="占比" width="120">
            <template #default="{ row }">
              <div class="progress-wrapper">
                <el-progress
                  :percentage="getValuePercentage(row.quantity * row.price)"
                  :show-text="false"
                  :stroke-width="8"
                  :color="getProgressColor(row.quantity * row.price)"
                />
                <span class="progress-text">{{ getValuePercentage(row.quantity * row.price) }}%</span>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick, watch, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { Box, Money, TrendCharts, Goods, Wallet, ShoppingCart, Warning } from '@element-plus/icons-vue'
import { getReportSummary, getReportStockByCategory, getReportInOutTrend, getStock } from '../api'

const summary = ref({
  product_count: 0,
  stock_quantity: 0,
  stock_value: 0,
  today_in: 0,
  today_out: 0,
  alert_count: 0
})

const trendData = ref([])
const categoryData = ref([])
const stockList = ref([])
const dateRange = ref([])
const chartType = ref('inout')
const loading = ref(false)

const chartRef = ref(null)
let chartInstance = null

const inOutLabel = computed(() => {
  if (dateRange.value && dateRange.value.length === 2) {
    return '期间'
  }
  return '今日'
})

const statCards = computed(() => [
  {
    label: '产品种类',
    value: summary.value.product_count,
    desc: '种产品',
    icon: Goods
  },
  {
    label: inOutLabel.value + '入库',
    value: summary.value.today_in,
    desc: '件商品',
    icon: ShoppingCart
  },
  {
    label: inOutLabel.value + '出库',
    value: summary.value.today_out,
    desc: '件商品',
    icon: Box
  },
  {
    label: '库存预警',
    value: summary.value.alert_count,
    desc: '项预警',
    icon: Warning
  }
])

const maxValue = computed(() => {
  if (stockList.value.length === 0) return 1
  return Math.max(...stockList.value.map(m => (m.quantity || 0) * (m.price || 0)))
})

const getValuePercentage = (value) => {
  if (maxValue.value === 0) return 0
  return Math.round((value / maxValue.value) * 100)
}

const getProgressColor = (value) => {
  const pct = getValuePercentage(value)
  if (pct >= 80) return '#f56c6c'
  if (pct >= 50) return '#e6a23c'
  if (pct >= 20) return '#409eff'
  return '#67c23a'
}

const loadData = async () => {
  loading.value = true
  try {
    const summaryParams = {}
    const trendParams = {}
    if (dateRange.value && dateRange.value.length === 2) {
      summaryParams.start_date = dateRange.value[0]
      summaryParams.end_date = dateRange.value[1]
      trendParams.start_date = dateRange.value[0]
      trendParams.end_date = dateRange.value[1]
    } else {
      trendParams.days = 7
    }
    const [summaryRes, trendRes, categoryRes, stockRes] = await Promise.all([
      getReportSummary(summaryParams),
      getReportInOutTrend(trendParams),
      getReportStockByCategory(),
      getStock({ pageSize: 100 })
    ])

    if (summaryRes.code === 200) summary.value = summaryRes.data
    if (trendRes.code === 200) trendData.value = trendRes.data
    if (categoryRes.code === 200) categoryData.value = categoryRes.data
    if (stockRes.code === 200) {
      const list = stockRes.data.list || stockRes.data
      stockList.value = list
        .map(item => ({
          ...item,
          value: (item.quantity || 0) * (item.price || 0)
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10)
    }

    await nextTick()
    renderCharts()
  } finally {
    loading.value = false
  }
}

const renderCharts = async () => {
  await nextTick()
  if (!chartRef.value) return

  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  } else {
    chartInstance.resize()
  }

  let option = {}

  if (chartType.value === 'inout') {
    option = {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#e4e7ed',
        borderWidth: 1,
        textStyle: {
          color: '#303133'
        }
      },
      legend: {
        data: ['入库', '出库'],
        top: 0,
        right: 0
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: trendData.value.map(item => item.date),
        axisLine: {
          lineStyle: { color: '#e4e7ed' }
        },
        axisLabel: {
          color: '#909399'
        }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: {
          lineStyle: { color: '#f0f2f5', type: 'dashed' }
        },
        axisLabel: {
          color: '#909399'
        }
      },
      series: [
        {
          name: '入库',
          type: 'bar',
          data: trendData.value.map(item => Number(item.in_qty) || 0),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#67c23a' },
              { offset: 1, color: '#85ce61' }
            ]),
            borderRadius: [4, 4, 0, 0]
          },
          barWidth: 16
        },
        {
          name: '出库',
          type: 'bar',
          data: trendData.value.map(item => Number(item.out_qty) || 0),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#f56c6c' },
              { offset: 1, color: '#f78989' }
            ]),
            borderRadius: [4, 4, 0, 0]
          },
          barWidth: 16
        }
      ]
    }
  } else {
    option = {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#e4e7ed',
        borderWidth: 1,
        textStyle: {
          color: '#303133'
        }
      },
      legend: {
        orient: 'vertical',
        right: 10,
        top: 'center',
        itemWidth: 12,
        itemHeight: 12,
        textStyle: {
          color: '#606266'
        }
      },
      series: [{
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 8,
          borderColor: '#fff',
          borderWidth: 3
        },
        label: {
          show: false,
          position: 'center'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        labelLine: {
          show: false
        },
        data: categoryData.value.map((item, index) => ({
          name: item.category_name || '未分类',
          value: Number(item.total_quantity) || 0,
          itemStyle: {
            color: ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4'][index % 8]
          }
        }))
      }]
    }
  }

  chartInstance.setOption(option, true)
}

watch([trendData, categoryData, chartType], () => {
  renderCharts()
}, { deep: true })

const handleResize = () => {
  if (chartInstance) chartInstance.resize()
}

onMounted(() => {
  loadData()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (chartInstance) {
    chartInstance.dispose()
    chartInstance = null
  }
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.page-container { padding: 0; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.page-title { font-size: 18px; font-weight: 600; color: #1a1a2e; margin: 0; }

.panel { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04); }
.panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.panel-title { font-size: 15px; font-weight: 600; color: #303133; margin: 0; }
.panel-body { min-height: 300px; }

.stat-row { margin-bottom: 16px; }
.stat-card { display: flex; justify-content: space-between; align-items: center; padding: 20px; background: #fff; border-radius: 12px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04); position: relative; overflow: hidden; }
.stat-card::before { content: ''; position: absolute; top: 0; left: 0; width: 4px; height: 100%; }
.card-0::before { background: linear-gradient(180deg, #667eea, #764ba2); }
.card-1::before { background: linear-gradient(180deg, #f093fb, #f5576c); }
.card-2::before { background: linear-gradient(180deg, #4facfe, #00f2fe); }
.card-3::before { background: linear-gradient(180deg, #43e97b, #38f9d7); }
.stat-left { display: flex; flex-direction: column; gap: 6px; }
.stat-label { font-size: 13px; color: #909399; }
.stat-value { font-size: 26px; font-weight: 700; color: #303133; line-height: 1.2; }
.stat-desc { font-size: 12px; color: #c0c4cc; }
.stat-icon { width: 52px; height: 52px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.card-0 .stat-icon { background: linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(118, 75, 162, 0.15)); color: #667eea; }
.card-1 .stat-icon { background: linear-gradient(135deg, rgba(240, 147, 251, 0.15), rgba(245, 87, 108, 0.15)); color: #f5576c; }
.card-2 .stat-icon { background: linear-gradient(135deg, rgba(79, 172, 254, 0.15), rgba(0, 242, 254, 0.15)); color: #4facfe; }
.card-3 .stat-icon { background: linear-gradient(135deg, rgba(67, 233, 123, 0.15), rgba(56, 249, 215, 0.15)); color: #43e97b; }

.chart-row { margin-bottom: 16px; }
.chart-box { width: 100%; height: 320px; }

.overview-list { display: flex; flex-direction: column; gap: 16px; padding: 8px 0; }
.overview-item { display: flex; align-items: center; gap: 14px; padding: 12px 16px; background: #fafafa; border-radius: 10px; }
.overview-icon { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; }
.overview-icon.in { background: rgba(103, 194, 58, 0.1); color: #67c23a; }
.overview-icon.out { background: rgba(245, 108, 108, 0.1); color: #f56c6c; }
.overview-icon.stock { background: rgba(64, 158, 255, 0.1); color: #409eff; }
.overview-icon.value { background: rgba(230, 162, 60, 0.1); color: #e6a23c; }
.overview-info { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.overview-label { font-size: 12px; color: #909399; }
.overview-value { font-size: 18px; font-weight: 700; color: #303133; }
.in-value { color: #67c23a; }
.out-value { color: #f56c6c; }
.value-text { color: #e6a23c; }

.custom-table { border-radius: 8px; overflow: hidden; }
.code-tag { display: inline-block; padding: 2px 8px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1)); color: #667eea; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; font-weight: 500; }
.product-desc { font-size: 12px; color: #909399; margin-top: 2px; }
.empty-text { color: #c0c4cc; }
.value-text { font-weight: 600; color: #e6a23c; }

.rank-1, .rank-2, .rank-3 { display: inline-block; width: 24px; height: 24px; line-height: 24px; text-align: center; border-radius: 50%; font-size: 12px; font-weight: 700; color: #fff; }
.rank-1 { background: linear-gradient(135deg, #ffd700, #ffb800); }
.rank-2 { background: linear-gradient(135deg, #c0c4cc, #909399); }
.rank-3 { background: linear-gradient(135deg, #e6a23c, #d48806); }

.progress-wrapper { display: flex; align-items: center; gap: 8px; }
.progress-wrapper :deep(.el-progress) { flex: 1; min-width: 60px; }
.progress-text { font-size: 12px; color: #909399; min-width: 32px; text-align: right; }

:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }
</style>
