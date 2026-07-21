const express = require('express');
const db = require('../utils/db-utils');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const rows = await db.all('SELECT * FROM categories ORDER BY parent_id, id');
    
    const tree = [];
    const map = {};
    
    rows.forEach(item => {
      map[item.id] = { ...item, children: [] };
    });
    
    rows.forEach(item => {
      if (item.parent_id === 0) {
        tree.push(map[item.id]);
      } else if (map[item.parent_id]) {
        map[item.parent_id].children.push(map[item.id]);
      }
    });
    
    res.json({ code: 200, data: tree });
  } catch (err) {
    console.error('获取分类列表失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/list', authenticateToken, async (req, res) => {
  try {
    const rows = await db.all('SELECT * FROM categories ORDER BY id');
    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error('获取分类列表失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, parent_id, description } = req.body;
    
    const safeParentId = (parent_id === '' || parent_id === undefined || parent_id === null) ? 0 : parseInt(parent_id);
    
    const info = await db.run('INSERT INTO categories (name, parent_id, description) VALUES (?, ?, ?)', [name, safeParentId, description]);
    
    res.json({ code: 200, message: '创建成功', data: { id: info.lastInsertRowid } });
  } catch (err) {
    console.error('创建分类失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, parent_id, description } = req.body;
    
    const safeParentId = (parent_id === '' || parent_id === undefined || parent_id === null) ? 0 : parseInt(parent_id);
    
    await db.run('UPDATE categories SET name = ?, parent_id = ?, description = ? WHERE id = ?', [name, safeParentId, description, req.params.id]);
    
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error('更新分类失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const childCount = await db.get('SELECT COUNT(*) as count FROM categories WHERE parent_id = ?', [req.params.id]);
    if (childCount?.count > 0) {
      return res.status(400).json({ code: 400, message: '存在子分类，无法删除' });
    }
    
    const materialCount = await db.get('SELECT COUNT(*) as count FROM products WHERE category_id = ?', [req.params.id]);
    if (materialCount?.count > 0) {
      return res.status(400).json({ code: 400, message: '存在关联产品，无法删除' });
    }
    
    await db.run('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error('删除分类失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
