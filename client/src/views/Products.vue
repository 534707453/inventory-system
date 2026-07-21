<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">产品信息</h2>
      <el-button type="primary" @click="openDialog">
        <el-icon><Plus /></el-icon>
        新增产品
      </el-button>
    </div>

    <div class="panel">
      <div class="search-bar">
        <el-input
          v-model="keyword"
          placeholder="搜索产品编码、名称"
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
          </template>
        </el-table-column>
        <el-table-column prop="category_name" label="分类" width="110">
          <template #default="{ row }">
            <el-tag v-if="row.category_name" size="small" type="info">{{ row.category_name }}</el-tag>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="unit_name" label="单位" width="90" align="center" />
        <el-table-column prop="price" label="单价" width="100" align="right">
          <template #default="{ row }">
            <span class="price-text">¥{{ Number(row.price).toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="min_stock" label="最低库存" width="90" align="center" />
        <el-table-column prop="description" label="备注" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.description">{{ row.description }}</span>
            <span v-else class="empty-text">-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="editProduct(row)">编辑</el-button>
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

    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="620px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" label-position="right">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="编码" prop="code">
              <el-input v-model="form.code" placeholder="请输入产品编码" maxlength="50" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入产品名称" maxlength="100" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="分类">
              <el-select v-model="form.category_id" placeholder="请选择分类" clearable style="width: 100%;">
                <el-option v-for="cat in categoryList" :key="cat.id" :label="cat.name" :value="cat.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位">
              <el-select v-model="form.unit_id" placeholder="请选择单位" clearable style="width: 100%;" filterable>
                <el-option v-for="u in unitList" :key="u.id" :label="u.name" :value="u.id" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="单价">
              <el-input-number v-model="form.price" :min="0" :step="0.01" :precision="2" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="最低库存">
              <el-input-number v-model="form.min_stock" :min="0" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入描述信息" maxlength="500" show-word-limit />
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
import { Plus, Search } from '@element-plus/icons-vue'
import { getProducts, createProduct, updateProduct, deleteProduct } from '../api'
import { getCategoryList } from '../api'
import { getUnits } from '../api'

const tableData = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('新增产品')
const formRef = ref()
const editingId = ref(null)
const keyword = ref('')
const category_id = ref('')
const loading = ref(false)
const submitLoading = ref(false)

const categoryList = ref([])
const unitList = ref([])

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

const form = ref({
  code: '',
  name: '',
  category_id: '',
  unit_id: '',
  price: 0,
  min_stock: 0,
  description: ''
})

const rules = {
  code: [{ required: true, message: '请输入产品编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入产品名称', trigger: 'blur' }]
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getProducts({
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      keyword: keyword.value,
      category_id: category_id.value
    })
    if (res.code === 200) {
      tableData.value = res.data
      pagination.value = res.pagination
    }
  } finally {
    loading.value = false
  }
}

const loadOptions = async () => {
  const [catRes, unitRes] = await Promise.all([
    getCategoryList(),
    getUnits({ pageSize: 100 })
  ])
  if (catRes.code === 200) categoryList.value = catRes.data
  if (unitRes.code === 200) unitList.value = unitRes.data
}

const openDialog = () => {
  editingId.value = null
  dialogTitle.value = '新增产品'
  form.value = { code: '', name: '', category_id: '', unit_id: '', price: 0, min_stock: 0, description: '' }
  formRef.value?.resetFields()
  dialogVisible.value = true
}

const editProduct = (row) => {
  editingId.value = row.id
  dialogTitle.value = '编辑产品'
  form.value = { ...row }
  dialogVisible.value = true
}

const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该产品吗？删除后无法恢复。', '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
    confirmButtonClass: 'el-button--danger'
  }).then(async () => {
    const res = await deleteProduct(row.id)
    if (res.code === 200) {
      ElMessage.success(res.message)
      loadData()
    } else {
      ElMessage.error(res.message)
    }
  }).catch(() => {})
}

const handleSubmit = async () => {
  await formRef.value.validate()
  submitLoading.value = true
  try {
    let res
    if (editingId.value) {
      res = await updateProduct(editingId.value, form.value)
    } else {
      res = await createProduct(form.value)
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
  loadOptions()
})
</script>

<style scoped>
.page-container {
  padding: 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0;
}

.panel {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.custom-table {
  border-radius: 8px;
  overflow: hidden;
}

.code-tag {
  display: inline-block;
  padding: 2px 8px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1));
  color: #667eea;
  border-radius: 4px;
  font-size: 12px;
  font-family: 'Courier New', monospace;
  font-weight: 500;
}

.name-text {
  font-weight: 500;
  color: #333;
}

.price-text {
  font-weight: 600;
  color: #f56c6c;
}

.empty-text {
  color: #c0c4cc;
}

.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

:deep(.el-table th) {
  background: #fafafa;
  color: #606266;
  font-weight: 600;
}

:deep(.el-table tr:hover > td) {
  background: #f5f7fa;
}
</style>
