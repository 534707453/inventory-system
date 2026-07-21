const express = require('express');
const db = require('../utils/db-utils');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '' } = req.query;
    
    const safePage = (page === '' || page === undefined || page === null) ? 1 : parseInt(page);
    const safePageSize = (pageSize === '' || pageSize === undefined || pageSize === null) ? 10 : parseInt(pageSize);
    const offset = (safePage - 1) * safePageSize;
    
    const params = [`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, safePageSize, offset];
    
    const rows = await db.all(`
      SELECT * FROM suppliers 
      WHERE name LIKE ? OR contact LIKE ? OR phone LIKE ?
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `, params);
    
    const row = await db.get(`
      SELECT COUNT(*) as total FROM suppliers 
      WHERE name LIKE ? OR contact LIKE ? OR phone LIKE ?
    `, params.slice(0, 3));
    
    res.json({ 
      code: 200, 
      data: rows, 
      pagination: { total: row?.total || 0, page: safePage, pageSize: safePageSize } 
    });
  } catch (err) {
    console.error('获取供应商列表失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const row = await db.get('SELECT * FROM suppliers WHERE id = ?', [req.params.id]);
    if (!row) {
      return res.status(404).json({ code: 404, message: '供应商不存在' });
    }
    res.json({ code: 200, data: row });
  } catch (err) {
    console.error('获取供应商详情失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, contact, phone, email, address, remarks } = req.body;
    
    const info = await db.run('INSERT INTO suppliers (name, contact, phone, email, address, remarks) VALUES (?, ?, ?, ?, ?, ?)', [name, contact, phone, email, address, remarks]);
    
    res.json({ code: 200, message: '创建成功', data: { id: info.lastInsertRowid } });
  } catch (err) {
    console.error('创建供应商失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, contact, phone, email, address, remarks } = req.body;
    
    await db.run('UPDATE suppliers SET name = ?, contact = ?, phone = ?, email = ?, address = ?, remarks = ? WHERE id = ?', [name, contact, phone, email, address, remarks, req.params.id]);
    
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error('更新供应商失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const count = await db.get('SELECT COUNT(*) as count FROM inventory_in WHERE supplier_id = ?', [req.params.id]);
    if (count && count.count > 0) {
      return res.status(400).json({ code: 400, message: '存在关联入库记录，无法删除' });
    }
    
    const orderCount = await db.get('SELECT COUNT(*) as count FROM purchase_orders WHERE supplier_id = ?', [req.params.id]);
    if (orderCount && orderCount.count > 0) {
      return res.status(400).json({ code: 400, message: '存在关联采购订单，无法删除' });
    }
    
    await db.run('DELETE FROM suppliers WHERE id = ?', [req.params.id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error('删除供应商失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
