<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">仓库信息</h2>
      <el-button type="primary" @click="openDialog">
        <el-icon><Plus /></el-icon>
        新增仓库
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-input
          v-model="keyword"
          placeholder="搜索仓库名称"
          clearable
          style="width: 240px;"
          @keyup.enter="loadData"
          @clear="loadData"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" plain @click="loadData">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <el-table :data="tableData" class="custom-table" stripe v-loading="loading">
        <el-table-column prop="id" label="ID" width="60" align="center" />
        <el-table-column prop="name" label="仓库名称" min-width="160">
          <template #default="{ row }">
            <div class="name-cell">
              <div class="name-avatar">{{ row.name.charAt(0) }}</div>
              <span class="name-text">{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="code" label="仓库编码" width="100">
          <template #default="{ row }">
            <span class="code-tag">{{ row.code }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="location" label="位置" min-width="150" show-overflow-tooltip />
        <el-table-column prop="description" label="描述" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.description">{{ row.description }}</span>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'warning'" size="small">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="160" />
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button type="text" size="small" @click="editWarehouse(row)">编辑</el-button>
            <el-button type="text" size="small" @click="confirmDelete(row)">删除</el-button>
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

    <el-dialog :title="isEdit ? '编辑仓库' : '新增仓库'" v-model="dialogVisible" width="500px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" label-position="right">
        <el-form-item label="仓库名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入仓库名称" maxlength="100" />
        </el-form-item>
        <el-form-item label="仓库编码" prop="code">
          <el-input v-model="form.code" placeholder="请输入仓库编码" maxlength="20" />
        </el-form-item>
        <el-form-item label="位置">
          <el-input v-model="form.location" placeholder="请输入仓库位置" maxlength="100" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="请输入仓库描述" maxlength="200" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search } from '@element-plus/icons-vue'
import { getWarehouses, createWarehouse, updateWarehouse, deleteWarehouse } from '../api'

const tableData = ref([])
const dialogVisible = ref(false)
const formRef = ref()
const keyword = ref('')
const loading = ref(false)
const submitLoading = ref(false)
const isEdit = ref(false)

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = ref({
  id: '',
  name: '',
  code: '',
  location: '',
  description: '',
  status: 1
})

const rules = {
  name: [{ required: true, message: '请输入仓库名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入仓库编码', trigger: 'blur' }]
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getWarehouses({
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value
    })
    if (res.code === 200) {
      tableData.value = res.data
      pagination.value = res.pagination
    }
  } finally {
    loading.value = false
  }
}

const openDialog = () => {
  isEdit.value = false
  form.value = { id: '', name: '', code: '', location: '', description: '', status: 1 }
  formRef.value?.resetFields()
  dialogVisible.value = true
}

const editWarehouse = (row) => {
  isEdit.value = true
  form.value = { ...row }
  formRef.value?.resetFields()
  dialogVisible.value = true
}

const confirmDelete = (row) => {
  ElMessageBox.confirm(`确定要删除仓库「${row.name}」吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await deleteWarehouse(row.id)
      if (res.code === 200) {
        ElMessage.success(res.message)
        loadData()
      } else {
        ElMessage.error(res.message)
      }
    } catch (e) {
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}

const handleSubmit = async () => {
  await formRef.value.validate()
  submitLoading.value = true
  try {
    let res
    if (isEdit.value) {
      res = await updateWarehouse(form.value.id, form.value)
    } else {
      res = await createWarehouse(form.value)
    }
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
.name-cell { display: flex; align-items: center; gap: 10px; }
.name-avatar { width: 32px; height: 32px; background: linear-gradient(135deg, #409eff, #667eea); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 14px; font-weight: 500; }
.name-text { font-size: 14px; }
.code-tag { display: inline-block; padding: 2px 8px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1)); color: #667eea; border-radius: 4px; font-size: 12px; font-family: 'Courier New', monospace; font-weight: 500; }
.empty-text { color: #c0c4cc; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }
</style>
