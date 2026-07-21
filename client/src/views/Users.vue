<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">用户管理</h2>
      <el-button type="primary" @click="openDialog">
        <el-icon><Plus /></el-icon>
        新增用户
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-input
          v-model="keyword"
          placeholder="搜索用户名、姓名"
          clearable
          style="width: 260px;"
          @keyup.enter="loadData"
          @clear="loadData"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-select
          v-model="roleFilter"
          placeholder="用户角色"
          clearable
          style="width: 140px;"
          @change="loadData"
        >
          <el-option label="全部角色" value="" />
          <el-option label="管理员" :value="1" />
          <el-option label="普通用户" :value="0" />
        </el-select>
        <el-button type="primary" plain @click="loadData">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <el-table :data="tableData" class="custom-table" stripe v-loading="loading">
        <el-table-column prop="id" label="ID" width="70" align="center">
          <template #default="{ row }">
            <span class="id-tag">#{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column label="用户信息" min-width="200">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="40" class="user-avatar" :style="getAvatarBg(row.name)">
                {{ row.name?.charAt(0) || row.username?.charAt(0) || 'U' }}
              </el-avatar>
              <div class="user-info">
                <span class="user-name">{{ row.name }}</span>
                <span class="user-username">@{{ row.username }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="角色" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="row.role === 1 ? 'primary' : 'info'" effect="light" size="small">
              <el-icon style="margin-right: 2px;">
                <component :is="row.role === 1 ? Star : UserFilled" />
              </el-icon>
              {{ row.role === 1 ? '管理员' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="editUser(row)">编辑</el-button>
            <el-button
              v-if="row.id !== currentUser.id"
              type="danger"
              link
              size="small"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          background
          layout="total, prev, pager, next"
          :total="pagination.total"
          :page-size="pagination.pageSize"
          :current-page="pagination.page"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="480px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" label-position="right">
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="form.username"
            :disabled="!!editingId"
            placeholder="请输入用户名"
            maxlength="20"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" maxlength="20" show-word-limit />
        </el-form-item>
        <el-form-item label="密码" :prop="editingId ? '' : 'password'">
          <el-input
            v-model="form.password"
            type="password"
            :placeholder="editingId ? '不修改请留空' : '请输入密码'"
            show-password
            maxlength="20"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="角色">
          <el-radio-group v-model="form.role">
            <el-radio :value="0">
              <el-icon><UserFilled /></el-icon>
              普通用户
            </el-radio>
            <el-radio :value="1">
              <el-icon><Crown /></el-icon>
              管理员
            </el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Star, UserFilled } from '@element-plus/icons-vue'
import { getUsers, register, deleteUser } from '../api'

const tableData = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('新增用户')
const formRef = ref()
const editingId = ref(null)
const keyword = ref('')
const roleFilter = ref('')
const loading = ref(false)
const submitLoading = ref(false)
const currentUser = ref(JSON.parse(localStorage.getItem('user') || '{}'))

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = ref({
  username: '',
  name: '',
  password: '',
  role: 0
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const avatarColors = [
  'linear-gradient(135deg, #667eea, #764ba2)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
  'linear-gradient(135deg, #30cfd0, #330867)',
  'linear-gradient(135deg, #a8edea, #fed6e3)',
  'linear-gradient(135deg, #ff9a9e, #fecfef)'
]

const getAvatarBg = (name) => {
  if (!name) return avatarColors[0]
  const index = name.charCodeAt(0) % avatarColors.length
  return { background: avatarColors[index] }
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getUsers({
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value,
      role: roleFilter.value !== '' ? roleFilter.value : undefined
    })
    if (res.code === 200) {
      tableData.value = res.data || res
      pagination.value.total = res.pagination?.total || (res.data || res).length
    }
  } finally {
    loading.value = false
  }
}

const openDialog = () => {
  editingId.value = null
  dialogTitle.value = '新增用户'
  form.value = { username: '', name: '', password: '', role: 0 }
  formRef.value?.resetFields()
  dialogVisible.value = true
}

const editUser = (row) => {
  editingId.value = row.id
  dialogTitle.value = '编辑用户'
  form.value = { username: row.username, name: row.name, password: '', role: row.role }
  dialogVisible.value = true
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除用户 "${row.name}" 吗？删除后无法恢复。`, '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
    confirmButtonClass: 'el-button--danger'
  }).then(async () => {
    const res = await deleteUser(row.id)
    if (res.code === 200) {
      ElMessage.success(res.message)
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  }).catch(() => {})
}

const handleSubmit = async () => {
  if (!editingId.value) {
    await formRef.value.validate()
  }

  const data = { ...form.value }
  if (editingId.value && !data.password) {
    delete data.password
  }

  submitLoading.value = true
  try {
    const res = await register(data)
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
.id-tag { display: inline-block; padding: 2px 8px; background: #f0f2f5; color: #909399; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; font-weight: 500; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }

.user-cell { display: flex; align-items: center; gap: 12px; }
.user-avatar { color: #fff; font-weight: 600; font-size: 16px; border: none; }
.user-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.user-name { font-size: 14px; font-weight: 600; color: #303133; }
.user-username { font-size: 12px; color: #909399; }

:deep(.el-tag .el-icon) { vertical-align: -2px; }
</style>
