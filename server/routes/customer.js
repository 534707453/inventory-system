const express = require('express');
const router = express.Router();
const { all, get, run } = require('../utils/db-utils');

const parseIntParam = (value, defaultValue = null) => {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
};

router.get('/', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '' } = req.query;
    const pageNum = parseIntParam(page, 1);
    const pageSizeNum = parseIntParam(pageSize, 10);
    let query = 'SELECT * FROM customers WHERE 1=1';
    const params = [];
    if (keyword) {
      query += " AND (name LIKE ? OR contact LIKE ?)";
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    query += " ORDER BY id DESC";
    const totalQuery = query.replace(/SELECT \*/, 'SELECT COUNT(*) as total');
    const total = await get(totalQuery, params);
    query += " LIMIT ? OFFSET ?";
    params.push(pageSizeNum, (pageNum - 1) * pageSizeNum);
    const data = await all(query, params);
    res.json({ code: 200, data, pagination: { page: pageNum, pageSize: pageSizeNum, total: total.total } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, contact, phone, email, address, remark } = req.body;
    const result = await run('INSERT INTO customers (name, contact, phone, email, address, remark) VALUES (?, ?, ?, ?, ?, ?)',
      [name, contact, phone, email, address, remark]);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const idNum = parseIntParam(id);
    const { name, contact, phone, email, address, remark } = req.body;
    await run('UPDATE customers SET name = ?, contact = ?, phone = ?, email = ?, address = ?, remark = ? WHERE id = ?',
      [name, contact, phone, email, address, remark, idNum]);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const idNum = parseIntParam(id);
    await run('DELETE FROM customers WHERE id = ?', [idNum]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
