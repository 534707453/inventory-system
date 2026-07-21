<template>
  <div class="page-container">
    <div class="page-header">
      <h2 class="page-title">分类管理</h2>
      <el-button type="primary" @click="openDialog">
        <el-icon><Plus /></el-icon>
        新增分类
      </el-button>
    </div>

    <div class="panel">
      <el-tree
        :data="treeData"
        :props="defaultProps"
        node-key="id"
        default-expand-all
        :expand-on-click-node="false"
        class="custom-tree"
      >
        <template #default="{ node, data }">
          <div class="tree-node">
            <div class="node-left">
              <span class="node-label">{{ data.name }}</span>
              <span v-if="data.description" class="node-desc">{{ data.description }}</span>
            </div>
            <div class="node-actions">
              <el-button type="primary" link size="small" @click="editCategory(data)">
                <el-icon><Edit /></el-icon>
                编辑
              </el-button>
              <el-button type="danger" link size="small" @click="confirmDelete(data)">
                <el-icon><Delete /></el-icon>
                删除
              </el-button>
            </div>
          </div>
        </template>
      </el-tree>
    </div>

    <el-dialog :title="dialogTitle" v-model="dialogVisible" width="480px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" label-position="right">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="上级分类">
          <el-tree-select
            v-model="form.parent_id"
            :data="treeData"
            :props="{ label: 'name', value: 'id', children: 'children' }"
            placeholder="无（作为顶级分类）"
            clearable
            check-strictly
            style="width: 100%;"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入备注信息" maxlength="200" show-word-limit />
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
import { Plus, Edit, Delete } from '@element-plus/icons-vue'
import { getCategories, createCategory, updateCategory, deleteCategory } from '../api'

const treeData = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('新增分类')
const formRef = ref()
const editingId = ref(null)
const submitLoading = ref(false)

const form = ref({
  name: '',
  parent_id: null,
  description: ''
})

const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
}

const defaultProps = {
  children: 'children',
  label: 'name'
}

const loadData = async () => {
  const res = await getCategories()
  if (res.code === 200) {
    treeData.value = res.data
  }
}

const openDialog = () => {
  editingId.value = null
  dialogTitle.value = '新增分类'
  form.value = { name: '', parent_id: null, description: '' }
  formRef.value?.resetFields()
  dialogVisible.value = true
}

const editCategory = (data) => {
  editingId.value = data.id
  dialogTitle.value = '编辑分类'
  form.value = {
    name: data.name,
    parent_id: data.parent_id || null,
    description: data.description || ''
  }
  dialogVisible.value = true
}

const handleDelete = async (data) => {
  const res = await deleteCategory(data.id)
  if (res.code === 200) {
    ElMessage.success(res.message)
    loadData()
  } else {
    ElMessage.error(res.message)
  }
}

const confirmDelete = (data) => {
  ElMessageBox.confirm('确定要删除该分类吗？删除后无法恢复。', '删除确认', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'warning',
    confirmButtonClass: 'el-button--danger'
  }).then(() => {
    handleDelete(data)
  }).catch(() => {})
}

const handleSubmit = async () => {
  await formRef.value.validate()
  submitLoading.value = true
  try {
    const data = { ...form.value }
    if (data.parent_id === null) data.parent_id = 0
    
    let res
    if (editingId.value) {
      res = await updateCategory(editingId.value, data)
    } else {
      res = await createCategory(data)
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

onMounted(() => {
  loadData()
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

.custom-tree {
  background: transparent;
}

.tree-node {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 6px 0;
}

.node-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.node-label {
  font-size: 14px;
  color: #333;
}

.node-desc {
  font-size: 12px;
  color: #999;
}

.node-actions {
  opacity: 0;
  transition: opacity 0.2s;
}

:deep(.el-tree-node__content:hover) .node-actions {
  opacity: 1;
}

:deep(.el-tree-node__content) {
  height: auto;
  padding: 4px 0;
}
</style>
