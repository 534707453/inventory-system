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
    let query = 'SELECT * FROM warehouses WHERE 1=1';
    const params = [];
    if (keyword) {
      query += " AND (name LIKE ? OR code LIKE ?)";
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
    const { name, code, location, description, status = 1 } = req.body;
    const statusNum = parseIntParam(status, 1);
    const result = await run('INSERT INTO warehouses (name, code, location, description, status) VALUES (?, ?, ?, ?, ?)',
      [name, code, location, description, statusNum]);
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
    const existing = await get('SELECT * FROM warehouses WHERE id = ?', [idNum]);
    if (!existing) {
      return res.status(404).json({ code: 404, message: '仓库不存在' });
    }
    const { name, code, location, description, status } = req.body;
    const updateFields = [];
    const params = [];
    if (name !== undefined) { updateFields.push('name = ?'); params.push(name); }
    if (code !== undefined) { updateFields.push('code = ?'); params.push(code); }
    if (location !== undefined) { updateFields.push('location = ?'); params.push(location); }
    if (description !== undefined) { updateFields.push('description = ?'); params.push(description); }
    if (status !== undefined) { updateFields.push('status = ?'); params.push(parseIntParam(status, 1)); }
    if (updateFields.length === 0) {
      return res.json({ code: 200, message: '更新成功' });
    }
    params.push(idNum);
    await run(`UPDATE warehouses SET ${updateFields.join(', ')} WHERE id = ?`, params);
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
    await run('DELETE FROM warehouses WHERE id = ?', [idNum]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
