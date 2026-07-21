const express = require('express');
const db = require('../utils/db-utils');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  const { page = 1, pageSize = 10, keyword = '', category_id = '' } = req.query;
  const offset = (page - 1) * pageSize;
  
  let query = `
    SELECT p.*, c.name as category_name, u.name as unit_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN units u ON p.unit_id = u.id
    WHERE 1=1
  `;
  const params = [];
  
  if (keyword) {
    query += ' AND (p.code LIKE ? OR p.name LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  
  if (category_id) {
    query += ' AND p.category_id = ?';
    params.push(category_id);
  }
  
  query += ' ORDER BY p.id DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const rows = await db.all(query, params);
  
  let countQuery = `
    SELECT COUNT(*) as total FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN units u ON p.unit_id = u.id
    WHERE 1=1
  `;
  const countParams = [];
  
  if (keyword) {
    countQuery += ' AND (p.code LIKE ? OR p.name LIKE ?)';
    countParams.push(`%${keyword}%`, `%${keyword}%`);
  }
  
  if (category_id) {
    countQuery += ' AND p.category_id = ?';
    countParams.push(category_id);
  }
  
  const row = await db.get(countQuery, countParams);
  
  res.json({ 
    code: 200, 
    data: rows, 
    pagination: { total: row?.total || 0, page: parseInt(page), pageSize: parseInt(pageSize) } 
  });
});

router.get('/:id', authenticateToken, async (req, res) => {
  const row = await db.get(`
    SELECT p.*, c.name as category_name, u.name as unit_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    LEFT JOIN units u ON p.unit_id = u.id
    WHERE p.id = ?
  `, [req.params.id]);
  
  if (!row) {
    return res.status(404).json({ code: 404, message: '产品不存在' });
  }
  res.json({ code: 200, data: row });
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { code, name, category_id, unit_id, price, min_stock, description } = req.body;
    
    const existing = await db.get('SELECT * FROM products WHERE code = ?', [code]);
    if (existing) {
      return res.status(400).json({ code: 400, message: '产品编码已存在' });
    }
    
    const catId = category_id && category_id !== '' ? parseInt(category_id) : null;
    const unitId = unit_id && unit_id !== '' ? parseInt(unit_id) : 1;
    
    const info = await db.run('INSERT INTO products (code, name, category_id, unit_id, price, min_stock, description) VALUES (?, ?, ?, ?, ?, ?, ?)', [code, name, catId, unitId, price || 0, min_stock || 0, description]);
    
    res.json({ code: 200, message: '创建成功', data: { id: info.lastInsertRowid } });
  } catch (err) {
    console.error('创建产品失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    if (isNaN(productId)) {
      return res.status(400).json({ code: 400, message: '无效的产品ID' });
    }
    const existing = await db.get('SELECT * FROM products WHERE id = ?', [productId]);
    if (!existing) {
      return res.status(404).json({ code: 404, message: '产品不存在' });
    }
    const { code, name, category_id, unit_id, price, min_stock, description } = req.body;

    if (code !== undefined && code !== existing.code) {
      const codeExists = await db.get('SELECT id FROM products WHERE code = ? AND id != ?', [code, productId]);
      if (codeExists) {
        return res.status(400).json({ code: 400, message: '产品编码已存在' });
      }
    }

    const updateFields = [];
    const params = [];
    if (code !== undefined) { updateFields.push('code = ?'); params.push(code); }
    if (name !== undefined) { updateFields.push('name = ?'); params.push(name); }
    if (category_id !== undefined) {
      updateFields.push('category_id = ?');
      params.push(category_id && category_id !== '' ? parseInt(category_id) : null);
    }
    if (unit_id !== undefined) {
      updateFields.push('unit_id = ?');
      params.push(unit_id && unit_id !== '' ? parseInt(unit_id) : null);
    }
    if (price !== undefined) { updateFields.push('price = ?'); params.push(Number(price) || 0); }
    if (min_stock !== undefined) { updateFields.push('min_stock = ?'); params.push(parseInt(min_stock) || 0); }
    if (description !== undefined) { updateFields.push('description = ?'); params.push(description); }
    if (updateFields.length === 0) {
      return res.json({ code: 200, message: '更新成功' });
    }
    params.push(productId);
    await db.run(`UPDATE products SET ${updateFields.join(', ')} WHERE id = ?`, params);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error('更新产品失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const productId = parseInt(req.params.id);
    if (isNaN(productId)) {
      return res.status(400).json({ code: 400, message: '无效的产品ID' });
    }
    const existing = await db.get('SELECT id FROM products WHERE id = ?', [productId]);
    if (!existing) {
      return res.status(404).json({ code: 404, message: '产品不存在' });
    }
    const inCount = await db.get('SELECT COUNT(*) as count FROM inventory_in WHERE product_id = ?', [productId]);
    if (inCount?.count > 0) {
      return res.status(400).json({ code: 400, message: '存在入库记录，无法删除' });
    }

    const outCount = await db.get('SELECT COUNT(*) as count FROM inventory_out WHERE product_id = ?', [productId]);
    if (outCount?.count > 0) {
      return res.status(400).json({ code: 400, message: '存在出库记录，无法删除' });
    }

    await db.run('DELETE FROM products WHERE id = ?', [productId]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error('删除产品失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;