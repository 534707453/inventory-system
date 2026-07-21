<template>
  <el-container class="layout-container">
    <el-aside :width="isCollapse ? '64px' : '220px'" class="aside">
      <div class="logo-area">
        <div class="logo-icon">
          <el-icon><Box /></el-icon>
        </div>
        <transition name="fade">
          <span class="logo-text" v-show="!isCollapse">联炫进销存系统</span>
        </transition>
      </div>
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        :collapse-transition="false"
        unique-opened
        class="menu"
        router
      >
        <el-menu-item index="/dashboard">
          <el-icon><Odometer /></el-icon>
          <template #title>工作台</template>
        </el-menu-item>
        <el-sub-menu index="purchase">
          <template #title>
            <el-icon><ShoppingCart /></el-icon>
            <span>采购管理</span>
          </template>
          <el-menu-item index="/purchase-order">
            <el-icon><Document /></el-icon>
            <span>采购订单</span>
          </el-menu-item>
          <el-menu-item index="/purchase-in">
            <el-icon><Download /></el-icon>
            <span>采购入库</span>
          </el-menu-item>
          <el-menu-item index="/purchase-return">
            <el-icon><RefreshLeft /></el-icon>
            <span>采购退货</span>
          </el-menu-item>
          <el-menu-item index="/suppliers">
            <el-icon><OfficeBuilding /></el-icon>
            <span>供应商信息</span>
          </el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="sales">
          <template #title>
            <el-icon><TrendCharts /></el-icon>
            <span>销售管理</span>
          </template>
          <el-menu-item index="/sales-order">
            <el-icon><Ticket /></el-icon>
            <span>销售订单</span>
          </el-menu-item>
          <el-menu-item index="/sales-out">
            <el-icon><Upload /></el-icon>
            <span>销售出库</span>
          </el-menu-item>
          <el-menu-item index="/sales-return">
            <el-icon><RefreshRight /></el-icon>
            <span>销售退货</span>
          </el-menu-item>
          <el-menu-item index="/customers">
            <el-icon><User /></el-icon>
            <span>客户信息</span>
          </el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="inventory">
          <template #title>
            <el-icon><Grid /></el-icon>
            <span>库存管理</span>
          </template>
          <el-menu-item index="/warehouse">
            <el-icon><House /></el-icon>
            <span>仓库信息</span>
          </el-menu-item>
          <el-menu-item index="/stock">
            <el-icon><DataAnalysis /></el-icon>
            <span>产品库存</span>
          </el-menu-item>
          <el-menu-item index="/stock-detail">
            <el-icon><List /></el-icon>
            <span>出入库明细</span>
          </el-menu-item>
          <el-menu-item index="/other-in">
            <el-icon><Plus /></el-icon>
            <span>其它入库</span>
          </el-menu-item>
          <el-menu-item index="/other-out">
            <el-icon><Minus /></el-icon>
            <span>其它出库</span>
          </el-menu-item>
          <el-menu-item index="/stock-transfer">
            <el-icon><ArrowRight /></el-icon>
            <span>库存调拨</span>
          </el-menu-item>
          <el-menu-item index="/stock-check">
            <el-icon><Finished /></el-icon>
            <span>库存盘点</span>
          </el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="product">
          <template #title>
            <el-icon><Goods /></el-icon>
            <span>产品管理</span>
          </template>
          <el-menu-item index="/products">
            <el-icon><Box /></el-icon>
            <span>产品信息</span>
          </el-menu-item>
          <el-menu-item index="/categories">
            <el-icon><Collection /></el-icon>
            <span>产品分类</span>
          </el-menu-item>
          <el-menu-item index="/units">
            <el-icon><Coin /></el-icon>
            <span>产品单位</span>
          </el-menu-item>
        </el-sub-menu>
        <el-menu-item index="/reports">
          <el-icon><PieChart /></el-icon>
          <template #title>统计报表</template>
        </el-menu-item>
        <el-menu-item v-if="user.role === 1" index="/users">
          <el-icon><UserFilled /></el-icon>
          <template #title>用户管理</template>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-button text @click="isCollapse = !isCollapse" class="collapse-btn">
            <el-icon :size="20"><Expand v-if="isCollapse" /><Fold v-else /></el-icon>
          </el-button>
          <el-breadcrumb separator="/">
            <el-breadcrumb-item>{{ currentTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-badge :value="alertCount" :hidden="alertCount === 0" class="badge">
            <el-button text @click="goToStock">
              <el-icon :size="20"><Bell /></el-icon>
            </el-button>
          </el-badge>
          <el-dropdown @command="handleCommand">
            <div class="user-info">
              <el-avatar :size="32" class="avatar">
                {{ user.name ? user.name.charAt(0) : 'U' }}
              </el-avatar>
              <span class="username">{{ user.name }}</span>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人设置</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-main class="main">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Box, Odometer, ShoppingCart, Document, Download, RefreshLeft, OfficeBuilding,
  TrendCharts, Ticket, Upload, RefreshRight, User, Grid, House, DataAnalysis,
  List, Plus, Minus, ArrowRight, Finished, Goods, Collection, Coin, PieChart,
  UserFilled, Bell, Expand, Fold, ArrowDown
} from '@element-plus/icons-vue'
import { getProfile, getStockAlert } from '../api'

const router = useRouter()
const route = useRoute()

const user = ref(JSON.parse(localStorage.getItem('user') || '{}'))
const isCollapse = ref(false)
const alertCount = ref(0)

const menuTitles = {
  '/dashboard': '工作台',
  '/purchase-order': '采购订单',
  '/purchase-in': '采购入库',
  '/purchase-return': '采购退货',
  '/suppliers': '供应商信息',
  '/sales-order': '销售订单',
  '/sales-out': '销售出库',
  '/sales-return': '销售退货',
  '/customers': '客户信息',
  '/warehouse': '仓库信息',
  '/stock': '产品库存',
  '/stock-detail': '出入库明细',
  '/other-in': '其它入库',
  '/other-out': '其它出库',
  '/stock-transfer': '库存调拨',
  '/stock-check': '库存盘点',
  '/materials': '产品信息',
  '/categories': '产品分类',
  '/units': '产品单位',
  '/reports': '统计报表',
  '/users': '用户管理'
}

const activeMenu = computed(() => route.path)
const currentTitle = computed(() => menuTitles[route.path] || '工作台')

const goToStock = () => {
  router.push('/stock')
}

const handleCommand = (command) => {
  if (command === 'logout') {
    ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }).then(() => {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      ElMessage.success('退出成功')
      router.push('/login')
    }).catch(() => {})
  } else if (command === 'profile') {
    ElMessage.info('个人设置功能开发中')
  }
}

const loadAlertCount = async () => {
  try {
    const res = await getStockAlert()
    if (res.code === 200) {
      alertCount.value = res.data.length
    }
  } catch (e) {}
}

onMounted(async () => {
  try {
    const res = await getProfile()
    if (res.code === 200) {
      user.value = res.data
      localStorage.setItem('user', JSON.stringify(res.data))
    }
  } catch (e) {}
  loadAlertCount()
})
</script>

<style scoped>
.layout-container {
  height: 100vh;
}

.aside {
  background: #001529;
  transition: width 0.3s;
  overflow: hidden;
}

.logo-area {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  gap: 12px;
}

.logo-icon {
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 20px;
  flex-shrink: 0;
}

.logo-text {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
}

.menu {
  border-right: none;
  background: transparent;
}

.menu :deep(.el-menu) {
  background: transparent;
}

.menu :deep(.el-menu-item),
.menu :deep(.el-sub-menu__title) {
  color: rgba(255, 255, 255, 0.65);
  height: 48px;
  line-height: 48px;
  margin: 4px 8px;
  border-radius: 6px;
}

.menu :deep(.el-menu-item:hover),
.menu :deep(.el-sub-menu__title:hover) {
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
}

.menu :deep(.el-menu-item.is-active) {
  background: linear-gradient(90deg, rgba(102, 126, 234, 0.2), rgba(118, 75, 162, 0.1));
  color: #fff;
}

.menu :deep(.el-menu-item.is-active::before) {
  content: '';
  position: absolute;
  left: -8px;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 20px;
  background: linear-gradient(180deg, #667eea, #764ba2);
  border-radius: 0 3px 3px 0;
}

.menu :deep(.el-icon) {
  font-size: 18px;
}

.menu :deep(.el-sub-menu .el-menu-item) {
  min-width: auto;
  padding-left: 52px !important;
  font-size: 14px;
}

.header {
  height: 60px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.04);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.collapse-btn {
  padding: 6px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.badge {
  cursor: pointer;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;
}

.user-info:hover {
  background: #f5f7fa;
}

.avatar {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-weight: 500;
}

.username {
  font-size: 14px;
  color: #333;
}

.main {
  background: #f5f7fa;
  padding: 20px;
  overflow-y: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-transform-enter-active,
.fade-transform-leave-active {
  transition: all 0.3s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
</style>
