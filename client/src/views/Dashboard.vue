<template>
  <div class="dashboard">
    <div class="page-header">
      <div class="greeting">
        <h2>你好，{{ user.name }} 👋</h2>
        <p>今天是 {{ today }}，欢迎回到联炫进销存系统</p>
      </div>
    </div>

    <el-row :gutter="20" class="stat-row">
      <el-col :span="6" v-for="(stat, index) in statCards" :key="index">
        <div class="stat-card" :class="'card-' + index">
          <div class="stat-left">
            <span class="stat-label">{{ stat.label }}</span>
            <span class="stat-value">{{ stat.value }}</span>
            <span class="stat-desc">{{ stat.desc }}</span>
          </div>
          <div class="stat-icon">
            <el-icon><component :is="stat.icon" /></el-icon>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="chart-row">
      <el-col :span="14">
        <div class="panel">
          <div class="panel-header">
            <h3>出入库趋势</h3>
            <el-radio-group v-model="chartType" size="small" @change="renderChart">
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
            <h3>库存预警</h3>
            <el-badge :value="alertList.length" :hidden="alertList.length === 0" class="alert-badge">
              <el-button type="primary" link size="small" @click="$router.push('/stock')">查看全部</el-button>
            </el-badge>
          </div>
          <div class="panel-body">
            <div v-if="alertList.length > 0" class="alert-list">
              <div v-for="item in alertList.slice(0, 5)" :key="item.id" class="alert-item">
                <div class="alert-icon warn">
                  <el-icon><Warning /></el-icon>
                </div>
                <div class="alert-content">
                  <span class="alert-name">{{ item.name }}</span>
                  <span class="alert-code">{{ item.code }}</span>
                </div>
                <div class="alert-num">
                  <span class="current">{{ item.quantity }}</span>
                  <span class="divider">/</span>
                  <span class="min">{{ item.min_stock }}</span>
                </div>
              </div>
            </div>
            <div v-else class="empty-state">
              <el-icon :size="48"><CircleCheck /></el-icon>
              <p>库存充足，暂无预警</p>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="bottom-row">
      <el-col :span="12">
        <div class="panel">
          <div class="panel-header">
            <h3>最近入库</h3>
            <el-button type="primary" link size="small" @click="$router.push('/purchase-in')">更多</el-button>
          </div>
          <div class="panel-body">
            <el-table :data="recentIn" size="small" :show-header="false">
              <el-table-column prop="code" width="100" />
              <el-table-column prop="name" />
              <el-table-column prop="quantity" width="80" align="right">
                <template #default="{ row }">
                  <span class="in-text">+{{ row.quantity }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="created_at" width="100" align="right">
                <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="panel">
          <div class="panel-header">
            <h3>最近出库</h3>
            <el-button type="primary" link size="small" @click="$router.push('/sales-out')">更多</el-button>
          </div>
          <div class="panel-body">
            <el-table :data="recentOut" size="small" :show-header="false">
              <el-table-column prop="code" width="100" />
              <el-table-column prop="name" />
              <el-table-column prop="quantity" width="80" align="right">
                <template #default="{ row }">
                  <span class="out-text">-{{ row.quantity }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="created_at" width="100" align="right">
                <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import {
  Goods, OfficeBuilding, ShoppingCart, Wallet,
  Warning, CircleCheck
} from '@element-plus/icons-vue'
import {
  getReportSummary, getStockAlert, getReportStockByCategory, getReportInOutTrend
} from '../api'
import { getInventoryIn, getInventoryOut } from '../api'

const user = ref(JSON.parse(localStorage.getItem('user') || '{}'))
const chartRef = ref(null)
const chartType = ref('inout')
let chart = null

const summary = ref({
  product_count: 0,
  stock_quantity: 0,
  stock_value: 0,
  today_in: 0,
  today_out: 0,
  alert_count: 0
})

const alertList = ref([])
const categoryData = ref([])
const inoutData = ref([])
const recentIn = ref([])
const recentOut = ref([])

const today = computed(() => {
  const d = new Date()
  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'
})

const statCards = computed(() => [
  { label: '产品种类', value: summary.value.product_count, desc: '种产品', icon: Goods },
  { label: '今日入库', value: summary.value.today_in, desc: '件商品', icon: ShoppingCart },
  { label: '今日出库', value: summary.value.today_out, desc: '件商品', icon: Wallet },
  { label: '库存预警', value: summary.value.alert_count, desc: '项预警', icon: Warning }
])

const formatDate = (date) => {
  if (!date) return ''
  return date.substring(5, 10)
}

const loadData = async () => {
  try {
    const [summaryRes, alertRes, categoryRes, trendRes, inRes, outRes] = await Promise.all([
      getReportSummary(),
      getStockAlert(),
      getReportStockByCategory(),
      getReportInOutTrend(),
      getInventoryIn({ pageSize: 5 }),
      getInventoryOut({ pageSize: 5 })
    ])
    
    if (summaryRes.code === 200) summary.value = summaryRes.data
    if (alertRes.code === 200) alertList.value = alertRes.data.list || alertRes.data
    if (categoryRes.code === 200) categoryData.value = categoryRes.data
    if (trendRes.code === 200) inoutData.value = trendRes.data
    if (inRes.code === 200) recentIn.value = inRes.data.list || inRes.data
    if (outRes.code === 200) recentOut.value = outRes.data.list || outRes.data
    
    renderChart()
  } catch (e) {
    console.error(e)
  }
}

const renderChart = async () => {
  await nextTick()
  if (!chartRef.value) return
  
  if (!chart) {
    chart = echarts.init(chartRef.value)
  } else {
    chart.resize()
  }
  
  let option = {}
  
  if (chartType.value === 'inout') {
    const dates = inoutData.value.map(i => i.date)
    const inData = inoutData.value.map(i => Number(i.in_qty) || 0)
    const outData = inoutData.value.map(i => Number(i.out_qty) || 0)
    
    option = {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#eee',
        textStyle: { color: '#333' }
      },
      legend: {
        data: ['入库', '出库'],
        right: 0,
        top: 0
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
        boundaryGap: false,
        data: dates,
        axisLine: { lineStyle: { color: '#eee' } },
        axisLabel: { color: '#999', fontSize: 12 }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#f5f5f5' } },
        axisLabel: { color: '#999', fontSize: 12 }
      },
      series: [
        {
          name: '入库',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          data: inData,
          lineStyle: { color: '#67c23a', width: 3 },
          itemStyle: { color: '#67c23a' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
              { offset: 1, color: 'rgba(103, 194, 58, 0.02)' }
            ])
          }
        },
        {
          name: '出库',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          data: outData,
          lineStyle: { color: '#f56c6c', width: 3 },
          itemStyle: { color: '#f56c6c' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(245, 108, 108, 0.3)' },
              { offset: 1, color: 'rgba(245, 108, 108, 0.02)' }
            ])
          }
        }
      ]
    }
  } else {
    const colors = ['#667eea', '#764ba2', '#f56c6c', '#67c23a', '#e6a23c', '#409eff', '#909399', '#00b894']
    option = {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#eee',
        textStyle: { color: '#333' }
      },
      legend: {
        orient: 'vertical',
        right: '5%',
        top: 'center',
        itemWidth: 12,
        itemHeight: 12,
        textStyle: { color: '#666', fontSize: 12 }
      },
      series: [{
        type: 'pie',
        radius: ['50%', '75%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 8,
          borderColor: '#fff',
          borderWidth: 3
        },
        label: { show: false },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        data: categoryData.value.map((item, index) => ({
          name: item.category_name || '未分类',
          value: Number(item.total_quantity) || 0,
          itemStyle: { color: colors[index % colors.length] }
        }))
      }]
    }
  }
  
  chart.setOption(option, true)
}

watch([inoutData, categoryData, chartType], () => {
  renderChart()
}, { deep: true })

onMounted(() => {
  loadData()
  window.addEventListener('resize', () => chart && chart.resize())
})

onUnmounted(() => {
  if (chart) {
    chart.dispose()
    chart = null
  }
  window.removeEventListener('resize', () => chart && chart.resize())
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

.page-header {
  margin-bottom: 20px;
}

.greeting h2 {
  margin: 0 0 4px 0;
  font-size: 22px;
  font-weight: 600;
  color: #1a1a2e;
}

.greeting p {
  margin: 0;
  font-size: 13px;
  color: #909399;
}

.stat-row {
  margin-bottom: 20px;
}

.stat-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  transition: transform 0.3s, box-shadow 0.3s;
}

.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.1);
}

.stat-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-size: 13px;
  color: #909399;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #1a1a2e;
  line-height: 1.2;
}

.stat-desc {
  font-size: 12px;
  color: #c0c4cc;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
}

.card-0 .stat-icon {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(102, 126, 234, 0.05));
  color: #667eea;
}

.card-1 .stat-icon {
  background: linear-gradient(135deg, rgba(118, 75, 162, 0.15), rgba(118, 75, 162, 0.05));
  color: #764ba2;
}

.card-2 .stat-icon {
  background: linear-gradient(135deg, rgba(103, 194, 58, 0.15), rgba(103, 194, 58, 0.05));
  color: #67c23a;
}

.card-3 .stat-icon {
  background: linear-gradient(135deg, rgba(245, 108, 108, 0.15), rgba(245, 108, 108, 0.05));
  color: #f56c6c;
}

.chart-row {
  margin-bottom: 20px;
}

.panel {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  overflow: hidden;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #f5f7fa;
}

.panel-header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #1a1a2e;
}

.panel-body {
  padding: 16px 20px;
}

.chart-box {
  height: 300px;
  width: 100%;
}

.alert-badge {
  margin-right: 8px;
}

.alert-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.alert-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: #fafafa;
  border-radius: 8px;
}

.alert-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.alert-icon.warn {
  background: rgba(245, 108, 108, 0.1);
  color: #f56c6c;
}

.alert-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
}

.alert-name {
  font-size: 14px;
  color: #333;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.alert-code {
  font-size: 12px;
  color: #999;
}

.alert-num {
  text-align: right;
  font-size: 13px;
}

.alert-num .current {
  color: #f56c6c;
  font-weight: 600;
}

.alert-num .divider {
  color: #ddd;
  margin: 0 4px;
}

.alert-num .min {
  color: #999;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 0;
  color: #67c23a;
  gap: 10px;
}

.empty-state p {
  margin: 0;
  font-size: 14px;
  color: #999;
}

.bottom-row {
  margin-bottom: 0;
}

.in-text {
  color: #67c23a;
  font-weight: 500;
}

.out-text {
  color: #f56c6c;
  font-weight: 500;
}
</style>
