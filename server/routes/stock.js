const express = require('express');
const db = require('../utils/db-utils');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const parseIntParam = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const num = parseInt(value, 10);
  return isNaN(num) ? null : num;
};

const generateTransferNo = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `TR${year}${month}${day}${random}`;
};

const generateCheckNo = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `CK${year}${month}${day}${random}`;
};

router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '', category_id = '', warehouse_id = '' } = req.query;
    const pageNum = parseInt(page, 10) || 1;
    const pageSizeNum = parseInt(pageSize, 10) || 10;
    const offset = (pageNum - 1) * pageSizeNum;
    const categoryId = parseIntParam(category_id);
    const warehouseId = parseIntParam(warehouse_id);

    let query = `
      SELECT s.*, p.code, p.name, p.description as product_description, p.price, p.min_stock, c.name as category_name, u.name as unit, w.name as warehouse_name
      FROM stock s
      LEFT JOIN products p ON s.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN units u ON p.unit_id = u.id
      LEFT JOIN warehouses w ON s.warehouse_id = w.id
      WHERE 1=1
    `;
    const params = [];

    if (warehouseId !== null) {
      query += ' AND s.warehouse_id = ?';
      params.push(warehouseId);
    }

    if (keyword) {
      query += ' AND (p.code LIKE ? OR p.name LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (categoryId !== null) {
      query += ' AND p.category_id = ?';
      params.push(categoryId);
    }

    query += ' ORDER BY s.id DESC LIMIT ? OFFSET ?';
    params.push(pageSizeNum, offset);

    let rows = await db.all(query, params);

    rows = rows.map(row => ({
      ...row,
      quantity: Number(row.quantity) || 0,
      price: Number(row.price) || 0,
      min_stock: Number(row.min_stock) || 0
    }));

    rows.forEach(row => {
      row.is_low = row.quantity <= row.min_stock;
    });

    let countQuery = `
      SELECT COUNT(*) as total FROM stock s
      LEFT JOIN products p ON s.product_id = p.id
      WHERE 1=1
    `;
    const countParams = [];

    if (warehouseId !== null) {
      countQuery += ' AND s.warehouse_id = ?';
      countParams.push(warehouseId);
    }

    if (keyword) {
      countQuery += ' AND (p.code LIKE ? OR p.name LIKE ?)';
      countParams.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (categoryId !== null) {
      countQuery += ' AND p.category_id = ?';
      countParams.push(categoryId);
    }

    const row = await db.get(countQuery, countParams);

    res.json({
      code: 200,
      data: rows,
      pagination: { total: row?.total || 0, page: pageNum, pageSize: pageSizeNum }
    });
  } catch (err) {
    console.error('获取库存列表失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/alert', authenticateToken, async (req, res) => {
  try {
    const { warehouse_id = '' } = req.query;
    const warehouseId = parseIntParam(warehouse_id);

    let query = `
      SELECT s.*, p.code, p.name, p.description as product_description, p.min_stock, u.name as unit, w.name as warehouse_name
      FROM stock s
      LEFT JOIN products p ON s.product_id = p.id
      LEFT JOIN units u ON p.unit_id = u.id
      LEFT JOIN warehouses w ON s.warehouse_id = w.id
      WHERE s.quantity <= p.min_stock AND p.min_stock > 0
    `;
    const params = [];

    if (warehouseId !== null) {
      query += ' AND s.warehouse_id = ?';
      params.push(warehouseId);
    }

    query += ' ORDER BY s.quantity ASC';

    let rows = await db.all(query, params);

    rows = rows.map(row => ({
      ...row,
      quantity: Number(row.quantity) || 0,
      min_stock: Number(row.min_stock) || 0
    }));

    res.json({ code: 200, data: rows });
  } catch (err) {
    console.error('获取库存预警失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/transfer', authenticateToken, async (req, res) => {
  try {
    const { from_warehouse_id, to_warehouse_id, product_id, quantity, remark } = req.body;
    const fromWarehouse = parseIntParam(from_warehouse_id);
    const toWarehouse = parseIntParam(to_warehouse_id);
    const productId = parseIntParam(product_id);
    const quantityNum = parseIntParam(quantity);

    if (!fromWarehouse || !toWarehouse || !productId || !quantityNum) {
      return res.status(400).json({ code: 400, message: '参数不完整' });
    }

    if (fromWarehouse === toWarehouse) {
      return res.status(400).json({ code: 400, message: '调出仓库和调入仓库不能相同' });
    }

    const product = await db.get('SELECT * FROM products WHERE id = ?', [productId]);
    if (!product) {
      return res.status(400).json({ code: 400, message: '产品不存在' });
    }

    const fromStock = await db.get('SELECT quantity FROM stock WHERE product_id = ? AND warehouse_id = ?', [productId, fromWarehouse]);
    if (!fromStock || fromStock.quantity < quantityNum) {
      return res.status(400).json({ code: 400, message: '调出仓库库存不足' });
    }

    const transfer_no = generateTransferNo();

    const info = await db.run(
      'INSERT INTO inventory_transfer (transfer_no, from_warehouse, to_warehouse, product_id, quantity, operator_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [transfer_no, fromWarehouse, toWarehouse, productId, quantityNum, req.user.id, remark || '']
    );

    await db.run('UPDATE stock SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?', [quantityNum, productId, fromWarehouse]);

    const toStock = await db.get('SELECT quantity FROM stock WHERE product_id = ? AND warehouse_id = ?', [productId, toWarehouse]);
    if (toStock) {
      await db.run('UPDATE stock SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?', [quantityNum, productId, toWarehouse]);
    } else {
      await db.run('INSERT INTO stock (product_id, warehouse_id, quantity) VALUES (?, ?, ?)', [productId, toWarehouse, quantityNum]);
    }

    res.json({ code: 200, message: '调拨成功', data: { id: info.lastInsertRowid, transfer_no } });
  } catch (err) {
    console.error('库存调拨失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/transfer', authenticateToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '', start_date = '', end_date = '' } = req.query;
    const pageNum = parseInt(page, 10) || 1;
    const pageSizeNum = parseInt(pageSize, 10) || 10;
    const offset = (pageNum - 1) * pageSizeNum;

    let query = `
      SELECT t.*, p.code, p.name, p.description as product_description, u.name as unit_name, w1.name as from_warehouse_name, w2.name as to_warehouse_name, us.name as operator_name
      FROM inventory_transfer t
      LEFT JOIN products p ON t.product_id = p.id
      LEFT JOIN units u ON p.unit_id = u.id
      LEFT JOIN warehouses w1 ON t.from_warehouse = w1.id
      LEFT JOIN warehouses w2 ON t.to_warehouse = w2.id
      LEFT JOIN users us ON t.operator_id = us.id
      WHERE 1=1
    `;
    const params = [];

    if (keyword) {
      query += ' AND (p.code LIKE ? OR p.name LIKE ? OR t.transfer_no LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    if (start_date) {
      query += ' AND t.created_at >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND t.created_at <= ?';
      params.push(end_date + ' 23:59:59');
    }

    query += ' ORDER BY t.id DESC LIMIT ? OFFSET ?';
    params.push(pageSizeNum, offset);

    const rows = await db.all(query, params);

    let countQuery = `
      SELECT COUNT(*) as total FROM inventory_transfer t
      LEFT JOIN products p ON t.product_id = p.id
      WHERE 1=1
    `;
    const countParams = [];

    if (keyword) {
      countQuery += ' AND (p.code LIKE ? OR p.name LIKE ? OR t.transfer_no LIKE ?)';
      countParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    if (start_date) {
      countQuery += ' AND t.created_at >= ?';
      countParams.push(start_date);
    }

    if (end_date) {
      countQuery += ' AND t.created_at <= ?';
      countParams.push(end_date + ' 23:59:59');
    }

    const row = await db.get(countQuery, countParams);

    res.json({
      code: 200,
      data: rows,
      pagination: { total: row?.total || 0, page: pageNum, pageSize: pageSizeNum }
    });
  } catch (err) {
    console.error('获取调拨记录失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/check', authenticateToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, warehouse_id = '', start_date = '', end_date = '' } = req.query;
    const pageNum = parseInt(page, 10) || 1;
    const pageSizeNum = parseInt(pageSize, 10) || 10;
    const offset = (pageNum - 1) * pageSizeNum;
    const warehouseId = parseIntParam(warehouse_id);

    let query = `
      SELECT c.*, w.name as warehouse_name, u.name as operator_name
      FROM stock_check c
      LEFT JOIN warehouses w ON c.warehouse_id = w.id
      LEFT JOIN users u ON c.operator_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (warehouseId !== null) {
      query += ' AND c.warehouse_id = ?';
      params.push(warehouseId);
    }

    if (start_date) {
      query += ' AND c.check_date >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND c.check_date <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY c.id DESC LIMIT ? OFFSET ?';
    params.push(pageSizeNum, offset);

    const rows = await db.all(query, params);

    let countQuery = 'SELECT COUNT(*) as total FROM stock_check c WHERE 1=1';
    const countParams = [];

    if (warehouseId !== null) {
      countQuery += ' AND c.warehouse_id = ?';
      countParams.push(warehouseId);
    }

    if (start_date) {
      countQuery += ' AND c.check_date >= ?';
      countParams.push(start_date);
    }

    if (end_date) {
      countQuery += ' AND c.check_date <= ?';
      countParams.push(end_date);
    }

    const row = await db.get(countQuery, countParams);

    res.json({
      code: 200,
      data: rows,
      pagination: { total: row?.total || 0, page: pageNum, pageSize: pageSizeNum }
    });
  } catch (err) {
    console.error('获取盘点单列表失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/check', authenticateToken, async (req, res) => {
  try {
    const { check_date, warehouse_id, remark, details } = req.body;
    const warehouseId = parseIntParam(warehouse_id);

    if (!check_date || !warehouseId) {
      return res.status(400).json({ code: 400, message: '参数不完整' });
    }

    const check_no = generateCheckNo();

    const info = await db.run(
      'INSERT INTO stock_check (check_no, check_date, warehouse_id, operator_id, remark) VALUES (?, ?, ?, ?, ?)',
      [check_no, check_date, warehouseId, req.user.id, remark || '']
    );

    const checkId = info.lastInsertRowid;

    if (details && details.length > 0) {
      for (const detail of details) {
        const productId = parseIntParam(detail.product_id);
        if (!productId) continue;
        const systemQuantity = parseIntParam(detail.system_quantity) || 0;
        const actualQuantity = parseIntParam(detail.actual_quantity) || 0;
        const difference = actualQuantity - systemQuantity;
        await db.run(
          'INSERT INTO stock_check_detail (check_id, product_id, system_quantity, actual_quantity, difference, remark) VALUES (?, ?, ?, ?, ?, ?)',
          [checkId, productId, systemQuantity, actualQuantity, difference, detail.remark || '']
        );
      }
    }

    res.json({ code: 200, message: '盘点单创建成功', data: { id: checkId, check_no } });
  } catch (err) {
    console.error('创建盘点单失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/check/:id', authenticateToken, async (req, res) => {
  try {
    const checkId = parseIntParam(req.params.id);

    const check = await db.get(`
      SELECT c.*, w.name as warehouse_name, u.name as operator_name
      FROM stock_check c
      LEFT JOIN warehouses w ON c.warehouse_id = w.id
      LEFT JOIN users u ON c.operator_id = u.id
      WHERE c.id = ?
    `, [checkId]);

    if (!check) {
      return res.status(404).json({ code: 404, message: '盘点单不存在' });
    }

    const details = await db.all(`
      SELECT d.*, p.code, p.name, p.description as product_description, u.name as unit_name
      FROM stock_check_detail d
      LEFT JOIN products p ON d.product_id = p.id
      LEFT JOIN units u ON p.unit_id = u.id
      WHERE d.check_id = ?
    `, [checkId]);

    res.json({ code: 200, data: { check, details } });
  } catch (err) {
    console.error('获取盘点单详情失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/check/:id/save-details', authenticateToken, async (req, res) => {
  try {
    const { details } = req.body;
    const checkId = parseIntParam(req.params.id);

    const check = await db.get('SELECT * FROM stock_check WHERE id = ?', [checkId]);
    if (!check) {
      return res.status(404).json({ code: 404, message: '盘点单不存在' });
    }
    if (check.status === 1) {
      return res.status(400).json({ code: 400, message: '盘点单已完成，不能再修改' });
    }

    await db.run('DELETE FROM stock_check_detail WHERE check_id = ?', [checkId]);

    if (details && details.length > 0) {
      for (const detail of details) {
        const productId = parseIntParam(detail.product_id);
        if (!productId) continue;
        const systemQuantity = parseIntParam(detail.system_quantity) || 0;
        const actualQuantity = parseIntParam(detail.actual_quantity) || 0;
        const difference = actualQuantity - systemQuantity;
        await db.run(
          'INSERT INTO stock_check_detail (check_id, product_id, system_quantity, actual_quantity, difference, remark) VALUES (?, ?, ?, ?, ?, ?)',
          [checkId, productId, systemQuantity, actualQuantity, difference, detail.remark || '']
        );
      }
    }

    res.json({ code: 200, message: '暂存成功' });
  } catch (err) {
    console.error('保存盘点明细失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/check/:id/confirm', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const checkId = parseIntParam(req.params.id);

    const check = await db.get('SELECT * FROM stock_check WHERE id = ?', [checkId]);

    if (!check) {
      return res.status(404).json({ code: 404, message: '盘点单不存在' });
    }

    if (check.status === 1) {
      return res.status(400).json({ code: 400, message: '盘点单已确认，请勿重复操作' });
    }

    let details = await db.all('SELECT * FROM stock_check_detail WHERE check_id = ?', [checkId]);

    // 如果没有盘点明细，自动从当前库存初始化（差异为0，不调整库存）
    if (details.length === 0) {
      const stockRows = await db.all('SELECT product_id, quantity FROM stock WHERE warehouse_id = ?', [check.warehouse_id]);
      for (const s of stockRows) {
        const sysQty = Number(s.quantity) || 0;
        await db.run(
          'INSERT INTO stock_check_detail (check_id, product_id, system_quantity, actual_quantity, difference, remark) VALUES (?, ?, ?, ?, ?, ?)',
          [checkId, s.product_id, sysQty, sysQty, 0, '']
        );
      }
      details = await db.all('SELECT * FROM stock_check_detail WHERE check_id = ?', [checkId]);
    }

    for (const detail of details) {
      if (!detail.product_id) continue;
      const diff = Number(detail.difference) || 0;
      if (diff > 0) {
        const in_no = 'IN' + Date.now() + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        await db.run(
          'INSERT INTO inventory_in (in_no, type, product_id, quantity, warehouse_id, operator_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [in_no, 'other', detail.product_id, diff, check.warehouse_id, req.user.id, '盘点盈余']
        );
        await db.run(
          'UPDATE stock SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?',
          [diff, detail.product_id, check.warehouse_id]
        );
      } else if (diff < 0) {
        const out_no = 'OUT' + Date.now() + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        const outQty = Math.abs(diff);
        await db.run(
          'INSERT INTO inventory_out (out_no, type, product_id, quantity, warehouse_id, operator_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [out_no, 'other', detail.product_id, outQty, check.warehouse_id, req.user.id, '盘点亏损']
        );
        await db.run(
          'UPDATE stock SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?',
          [outQty, detail.product_id, check.warehouse_id]
        );
      }
    }

    await db.run('UPDATE stock_check SET status = 1 WHERE id = ?', [checkId]);

    res.json({ code: 200, message: '盘点确认成功，库存已更新' });
  } catch (err) {
    console.error('确认盘点失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
