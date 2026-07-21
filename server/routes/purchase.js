const express = require('express');
const router = express.Router();
const { all, get, run } = require('../utils/db-utils');

function generateOrderNo(prefix) {
  const date = new Date();
  const dateStr = date.getFullYear().toString() +
    (date.getMonth() + 1).toString().padStart(2, '0') +
    date.getDate().toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}${dateStr}${random}`;
}

router.get('/orders', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '', status = '' } = req.query;
    let query = `
      SELECT po.*, p.code, p.name as product_name, p.description as product_description, u2.name as unit, s.name as supplier_name, u.name as operator_name
      FROM purchase_orders po
      LEFT JOIN products p ON po.product_id = p.id
      LEFT JOIN units u2 ON p.unit_id = u2.id
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      LEFT JOIN users u ON po.operator_id = u.id
      WHERE 1=1
    `;
    const params = [];
    if (keyword) {
      query += " AND (p.code LIKE ? OR p.name LIKE ? OR s.name LIKE ?)";
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }
    if (status !== '') {
      query += " AND po.status = ?";
      params.push(status);
    }
    query += " ORDER BY po.id DESC";
    const totalQuery = query.replace(/SELECT.*FROM/, 'SELECT COUNT(*) as total FROM');
    const total = await get(totalQuery, params);
    query += " LIMIT ? OFFSET ?";
    params.push(parseInt(pageSize), (parseInt(page) - 1) * parseInt(pageSize));
    let data = await all(query, params);
    data = data.map(row => ({
      ...row,
      quantity: Number(row.quantity) || 0,
      price: Number(row.price) || 0,
      total_amount: Number(row.total_amount) || 0
    }));
    res.json({ code: 200, data, pagination: { page: parseInt(page), pageSize: parseInt(pageSize), total: Number(total?.total) || 0 } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/orders', async (req, res) => {
  try {
    const { supplier_id, product_id, quantity, price, remark } = req.body;
    const userId = req.user?.id || 1;
    const orderNo = generateOrderNo('PO');
    const totalAmount = (quantity || 0) * (price || 0);
    const result = await run(
      'INSERT INTO purchase_orders (order_no, supplier_id, product_id, quantity, price, total_amount, remark, operator_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)',
      [orderNo, supplier_id, product_id, quantity, price, totalAmount, remark, userId]
    );
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid, order_no: orderNo } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/orders/:id/inbound', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id || 1;
    const { warehouse_id = 1, remark } = req.body;

    const order = await get('SELECT * FROM purchase_orders WHERE id = ?', [id]);
    if (!order) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }
    if (order.status === 1) {
      return res.status(400).json({ code: 400, message: '订单已入库，请勿重复操作' });
    }
    if (order.status === 2) {
      return res.status(400).json({ code: 400, message: '订单已取消，无法入库' });
    }

    const product = await get('SELECT * FROM products WHERE id = ?', [order.product_id]);
    if (!product) {
      return res.status(400).json({ code: 400, message: '产品不存在' });
    }

    const inNo = generateOrderNo('IN');
    await run(
      'INSERT INTO inventory_in (in_no, type, product_id, quantity, price, warehouse_id, supplier_id, order_id, operator_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [inNo, 'purchase', order.product_id, order.quantity, order.price, warehouse_id, order.supplier_id, order.id, userId, remark || order.remark]
    );

    const stock = await get('SELECT quantity FROM stock WHERE product_id = ? AND warehouse_id = ?', [order.product_id, warehouse_id]);
    if (stock) {
      await run('UPDATE stock SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?', [order.quantity, order.product_id, warehouse_id]);
    } else {
      await run('INSERT INTO stock (product_id, warehouse_id, quantity) VALUES (?, ?, ?)', [order.product_id, warehouse_id, order.quantity]);
    }

    await run('UPDATE purchase_orders SET status = 1 WHERE id = ?', [id]);

    res.json({ code: 200, message: '入库成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const order = await get('SELECT * FROM purchase_orders WHERE id = ?', [id]);
    if (!order) {
      return res.status(404).json({ code: 404, message: '订单不存在' });
    }
    if (order.status === 1) {
      return res.status(400).json({ code: 400, message: '已入库的订单不能删除' });
    }
    await run('DELETE FROM purchase_orders WHERE id = ?', [id]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/return', async (req, res) => {
  try {
    const { product_id, quantity, reason, supplier_id, remark, warehouse_id = 1 } = req.body;
    const userId = req.user?.id || 1;
    const product = await get('SELECT * FROM products WHERE id = ?', [product_id]);
    if (!product) return res.status(400).json({ code: 400, message: '产品不存在' });

    const stock = await get('SELECT quantity FROM stock WHERE product_id = ? AND warehouse_id = ?', [product_id, warehouse_id]);
    if (!stock || stock.quantity < quantity) {
      return res.status(400).json({ code: 400, message: '库存不足' });
    }

    const outNo = generateOrderNo('OUT');
    await run(
      'INSERT INTO inventory_out (out_no, type, product_id, quantity, price, warehouse_id, supplier_id, operator_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [outNo, 'purchase_return', product_id, quantity, product.price, warehouse_id, supplier_id, userId, remark || reason]
    );

    await run('UPDATE stock SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?', [quantity, product_id, warehouse_id]);

    res.json({ code: 200, message: '退货成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
