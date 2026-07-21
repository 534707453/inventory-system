<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">客户信息</h2>
      <el-button type="primary" @click="openDialog">
        <el-icon><Plus /></el-icon>
        新增客户
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-input
          v-model="keyword"
          placeholder="搜索客户名称、联系人"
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
        <el-table-column prop="name" label="客户名称" min-width="160">
          <template #default="{ row }">
            <div class="name-cell">
              <div class="name-avatar">{{ row.name.charAt(0) }}</div>
              <span class="name-text">{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="contact" label="联系人" width="100" />
        <el-table-column prop="phone" label="联系电话" width="130" />
        <el-table-column prop="email" label="邮箱" width="180">
          <template #default="{ row }">
            <span v-if="row.email" class="email-text">{{ row.email }}</span>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="address" label="地址" min-width="200" show-overflow-tooltip />
        <el-table-column prop="created_at" label="创建时间" width="160" />
        <el-table-column label="操作" width="160">
          <template #default="{ row }">
            <el-button type="text" size="small" @click="editCustomer(row)">编辑</el-button>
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

    <el-dialog :title="isEdit ? '编辑客户' : '新增客户'" v-model="dialogVisible" width="500px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" label-position="right">
        <el-form-item label="客户名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入客户名称" maxlength="100" />
        </el-form-item>
        <el-form-item label="联系人">
          <el-input v-model="form.contact" placeholder="请输入联系人" maxlength="50" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入联系电话" maxlength="20" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" placeholder="请输入邮箱" maxlength="100" />
        </el-form-item>
        <el-form-item label="地址">
          <el-input v-model="form.address" type="textarea" :rows="2" placeholder="请输入地址" maxlength="200" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" maxlength="200" />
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
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../api'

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
  contact: '',
  phone: '',
  email: '',
  address: '',
  remark: ''
})

const rules = {
  name: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }]
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getCustomers({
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
  form.value = { id: '', name: '', contact: '', phone: '', email: '', address: '', remark: '' }
  formRef.value?.resetFields()
  dialogVisible.value = true
}

const editCustomer = (row) => {
  isEdit.value = true
  form.value = { ...row }
  formRef.value?.resetFields()
  dialogVisible.value = true
}

const confirmDelete = (row) => {
  ElMessageBox.confirm(`确定要删除客户「${row.name}」吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      const res = await deleteCustomer(row.id)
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
      res = await updateCustomer(form.value.id, form.value)
    } else {
      res = await createCustomer(form.value)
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
.name-avatar { width: 32px; height: 32px; background: linear-gradient(135deg, #667eea, #764ba2); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 14px; font-weight: 500; }
.name-text { font-size: 14px; }
.email-text { color: #667eea; }
.empty-text { color: #c0c4cc; }
.pagination-wrapper { margin-top: 16px; display: flex; justify-content: flex-end; }
:deep(.el-table th) { background: #fafafa; color: #606266; font-weight: 600; }
:deep(.el-table tr:hover > td) { background: #f5f7fa; }
</style>
