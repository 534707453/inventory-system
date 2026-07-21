const express = require('express');
const db = require('../utils/db-utils');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

const toIntOrNull = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? null : parsed;
};

const toFloatOrNull = (value) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const parsed = parseFloat(value);
  return isNaN(parsed) ? null : parsed;
};

const generateInNo = (type) => {
  const date = new Date();
  const dateStr = date.getFullYear().toString() +
    (date.getMonth() + 1).toString().padStart(2, '0') +
    date.getDate().toString().padStart(2, '0');
  const prefixMap = {
    purchase: 'RKCG',
    sales_return: 'RKXSTH',
    other: 'RKQT'
  };
  const prefix = prefixMap[type] || 'RK';
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}${dateStr}${random}`;
};

const generateOutNo = (type) => {
  const date = new Date();
  const dateStr = date.getFullYear().toString() +
    (date.getMonth() + 1).toString().padStart(2, '0') +
    date.getDate().toString().padStart(2, '0');
  const prefixMap = {
    sales: 'CKXS',
    purchase_return: 'CKCGTH',
    other: 'CKQT'
  };
  const prefix = prefixMap[type] || 'CK';
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}${dateStr}${random}`;
};

const updateStock = async (product_id, warehouse_id, quantityChange) => {
  const stock = await db.get('SELECT quantity FROM stock WHERE product_id = ? AND warehouse_id = ?', [product_id, warehouse_id]);
  if (stock) {
    await db.run('UPDATE stock SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?', [quantityChange, product_id, warehouse_id]);
  } else {
    await db.run('INSERT INTO stock (product_id, warehouse_id, quantity) VALUES (?, ?, ?)', [product_id, warehouse_id, quantityChange]);
  }
};

router.get('/in', authenticateToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, type = '', keyword = '', warehouse_id = '', start_date = '', end_date = '' } = req.query;
    const offset = (page - 1) * pageSize;
    const warehouseId = toIntOrNull(warehouse_id);

    let query = `
    SELECT i.*, p.code, p.name as product_name, p.description as product_description, u.name as unit_name,
           s.name as supplier_name, c.name as customer_name,
           w.name as warehouse_name, op.name as operator_name
    FROM inventory_in i
    LEFT JOIN products p ON i.product_id = p.id
    LEFT JOIN units u ON p.unit_id = u.id
    LEFT JOIN suppliers s ON i.supplier_id = s.id
    LEFT JOIN customers c ON i.customer_id = c.id
    LEFT JOIN warehouses w ON i.warehouse_id = w.id
    LEFT JOIN users op ON i.operator_id = op.id
    WHERE 1=1
  `;
    const params = [];
    const countParams = [];

    if (type) {
      query += ' AND i.type = ?';
      params.push(type);
      countParams.push(type);
    }

    if (warehouseId) {
      query += ' AND i.warehouse_id = ?';
      params.push(warehouseId);
      countParams.push(warehouseId);
    }

    if (keyword) {
      query += ' AND (p.code LIKE ? OR p.name LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
      countParams.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (start_date) {
      query += ' AND i.created_at >= ?';
      params.push(start_date);
      countParams.push(start_date);
    }

    if (end_date) {
      query += ' AND i.created_at <= ?';
      params.push(end_date + ' 23:59:59');
      countParams.push(end_date + ' 23:59:59');
    }

    query += ' ORDER BY i.id DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), offset);

    let rows = await db.all(query, params);

    rows = rows.map(row => ({
      ...row,
      order_no: row.in_no,
      product_code: row.code,
      quantity: Number(row.quantity) || 0,
      price: Number(row.price) || 0
    }));

    let countQuery = `
    SELECT COUNT(*) as total FROM inventory_in i
    LEFT JOIN products p ON i.product_id = p.id
    WHERE 1=1
  `;

    if (type) {
      countQuery += ' AND i.type = ?';
    }

    if (warehouseId) {
      countQuery += ' AND i.warehouse_id = ?';
    }

    if (keyword) {
      countQuery += ' AND (p.code LIKE ? OR p.name LIKE ?)';
    }

    if (start_date) {
      countQuery += ' AND i.created_at >= ?';
    }

    if (end_date) {
      countQuery += ' AND i.created_at <= ?';
    }

    const row = await db.get(countQuery, countParams);

    res.json({
      code: 200,
      data: rows,
      pagination: { total: row?.total || 0, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (err) {
    console.error('获取入库列表失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/in', authenticateToken, async (req, res) => {
  try {
    const { type = 'purchase', product_id, quantity, price, warehouse_id = 1, supplier_id, customer_id, order_id, remark } = req.body;

    const productId = toIntOrNull(product_id);
    const qty = toIntOrNull(quantity);
    const warehouseId = toIntOrNull(warehouse_id) || 1;
    const supplierId = toIntOrNull(supplier_id);
    const customerId = toIntOrNull(customer_id);
    const orderId = toIntOrNull(order_id);
    const finalPrice = toFloatOrNull(price);

    if (!productId || !qty) {
      return res.status(400).json({ code: 400, message: '产品ID和数量不能为空' });
    }

    const product = await db.get('SELECT * FROM products WHERE id = ?', [productId]);
    if (!product) {
      return res.status(400).json({ code: 400, message: '产品不存在' });
    }

    const in_no = generateInNo(type);
    const priceValue = finalPrice !== null ? finalPrice : product.price;

    const info = await db.run(
      'INSERT INTO inventory_in (in_no, type, product_id, quantity, price, warehouse_id, supplier_id, customer_id, order_id, operator_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [in_no, type, productId, qty, priceValue, warehouseId, supplierId, customerId, orderId, req.user.id, remark]
    );

    await updateStock(productId, warehouseId, qty);

    res.json({ code: 200, message: '入库成功', data: { id: info.lastInsertRowid, in_no } });
  } catch (err) {
    console.error('入库失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/in/:id', authenticateToken, async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) {
      return res.status(400).json({ code: 400, message: '无效的记录ID' });
    }

    const record = await db.get('SELECT * FROM inventory_in WHERE id = ?', [id]);
    if (!record) {
      return res.status(404).json({ code: 404, message: '入库记录不存在' });
    }

    await db.run('DELETE FROM inventory_in WHERE id = ?', [id]);

    await updateStock(record.product_id, record.warehouse_id, -record.quantity);

    // 同步重置关联的采购订单状态
    if (record.order_id) {
      const remaining = await db.get(
        'SELECT COUNT(*) as count FROM inventory_in WHERE order_id = ?',
        [record.order_id]
      );
      if (!remaining || remaining.count === 0) {
        await db.run('UPDATE purchase_orders SET status = 0 WHERE id = ?', [record.order_id]);
      }
    }

    res.json({ code: 200, message: '删除成功，库存已回滚' });
  } catch (err) {
    console.error('删除入库记录失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/out', authenticateToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, type = '', keyword = '', warehouse_id = '', start_date = '', end_date = '' } = req.query;
    const offset = (page - 1) * pageSize;
    const warehouseId = toIntOrNull(warehouse_id);

    let query = `
    SELECT o.*, p.code, p.name as product_name, p.description as product_description, u.name as unit_name,
           c.name as customer_name, s.name as supplier_name,
           w.name as warehouse_name, op.name as operator_name
    FROM inventory_out o
    LEFT JOIN products p ON o.product_id = p.id
    LEFT JOIN units u ON p.unit_id = u.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN suppliers s ON o.supplier_id = s.id
    LEFT JOIN warehouses w ON o.warehouse_id = w.id
    LEFT JOIN users op ON o.operator_id = op.id
    WHERE 1=1
  `;
    const params = [];
    const countParams = [];

    if (type) {
      query += ' AND o.type = ?';
      params.push(type);
      countParams.push(type);
    }

    if (warehouseId) {
      query += ' AND o.warehouse_id = ?';
      params.push(warehouseId);
      countParams.push(warehouseId);
    }

    if (keyword) {
      query += ' AND (p.code LIKE ? OR p.name LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
      countParams.push(`%${keyword}%`, `%${keyword}%`);
    }

    if (start_date) {
      query += ' AND o.created_at >= ?';
      params.push(start_date);
      countParams.push(start_date);
    }

    if (end_date) {
      query += ' AND o.created_at <= ?';
      params.push(end_date + ' 23:59:59');
      countParams.push(end_date + ' 23:59:59');
    }

    query += ' ORDER BY o.id DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), offset);

    let rows = await db.all(query, params);

    rows = rows.map(row => ({
      ...row,
      order_no: row.out_no,
      product_code: row.code,
      quantity: Number(row.quantity) || 0,
      price: Number(row.price) || 0
    }));

    let countQuery = `
    SELECT COUNT(*) as total FROM inventory_out o
    LEFT JOIN products p ON o.product_id = p.id
    WHERE 1=1
  `;

    if (type) {
      countQuery += ' AND o.type = ?';
    }

    if (warehouseId) {
      countQuery += ' AND o.warehouse_id = ?';
    }

    if (keyword) {
      countQuery += ' AND (p.code LIKE ? OR p.name LIKE ?)';
    }

    if (start_date) {
      countQuery += ' AND o.created_at >= ?';
    }

    if (end_date) {
      countQuery += ' AND o.created_at <= ?';
    }

    const row = await db.get(countQuery, countParams);

    res.json({
      code: 200,
      data: rows,
      pagination: { total: row?.total || 0, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (err) {
    console.error('获取出库列表失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/out', authenticateToken, async (req, res) => {
  try {
    const { type = 'sales', product_id, quantity, price, warehouse_id = 1, customer_id, supplier_id, order_id, remark } = req.body;

    const productId = toIntOrNull(product_id);
    const qty = toIntOrNull(quantity);
    const warehouseId = toIntOrNull(warehouse_id) || 1;
    const customerId = toIntOrNull(customer_id);
    const supplierId = toIntOrNull(supplier_id);
    const orderId = toIntOrNull(order_id);
    const finalPrice = toFloatOrNull(price);

    if (!productId || !qty) {
      return res.status(400).json({ code: 400, message: '产品ID和数量不能为空' });
    }

    const product = await db.get('SELECT * FROM products WHERE id = ?', [productId]);
    if (!product) {
      return res.status(400).json({ code: 400, message: '产品不存在' });
    }

    const stock = await db.get('SELECT quantity FROM stock WHERE product_id = ? AND warehouse_id = ?', [productId, warehouseId]);
    if (!stock || stock.quantity < qty) {
      return res.status(400).json({ code: 400, message: '库存不足' });
    }

    const out_no = generateOutNo(type);
    const priceValue = finalPrice !== null ? finalPrice : product.price;

    const info = await db.run(
      'INSERT INTO inventory_out (out_no, type, product_id, quantity, price, warehouse_id, customer_id, supplier_id, order_id, operator_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [out_no, type, productId, qty, priceValue, warehouseId, customerId, supplierId, orderId, req.user.id, remark]
    );

    await updateStock(productId, warehouseId, -qty);

    res.json({ code: 200, message: '出库成功', data: { id: info.lastInsertRowid, out_no } });
  } catch (err) {
    console.error('出库失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/out/:id', authenticateToken, async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) {
      return res.status(400).json({ code: 400, message: '无效的记录ID' });
    }

    const record = await db.get('SELECT * FROM inventory_out WHERE id = ?', [id]);
    if (!record) {
      return res.status(404).json({ code: 404, message: '出库记录不存在' });
    }

    await db.run('DELETE FROM inventory_out WHERE id = ?', [id]);

    await updateStock(record.product_id, record.warehouse_id, record.quantity);

    // 同步重置关联的销售订单状态
    if (record.order_id) {
      const remaining = await db.get(
        'SELECT COUNT(*) as count FROM inventory_out WHERE order_id = ?',
        [record.order_id]
      );
      if (!remaining || remaining.count === 0) {
        await db.run('UPDATE sales_orders SET status = 0 WHERE id = ?', [record.order_id]);
      }
    }

    res.json({ code: 200, message: '删除成功，库存已回滚' });
  } catch (err) {
    console.error('删除出库记录失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/records', authenticateToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, type = '', biz_type = '', keyword = '', warehouse_id = '', start_date = '', end_date = '' } = req.query;
    const offset = (page - 1) * pageSize;
    const warehouseId = toIntOrNull(warehouse_id);

    let inConditions = ['1=1'];
    let outConditions = ['1=1'];
    const params = [];

    if (biz_type) {
      if (biz_type === 'purchase_in') {
        inConditions.push("type = 'purchase'");
        outConditions.push('1=0');
      } else if (biz_type === 'other_in') {
        inConditions.push("type = 'other'");
        outConditions.push('1=0');
      } else if (biz_type === 'sales_return') {
        inConditions.push("type = 'sales_return'");
        outConditions.push('1=0');
      } else if (biz_type === 'sales_out') {
        outConditions.push("type = 'sales'");
        inConditions.push('1=0');
      } else if (biz_type === 'other_out') {
        outConditions.push("type = 'other'");
        inConditions.push('1=0');
      } else if (biz_type === 'purchase_return') {
        outConditions.push("type = 'purchase_return'");
        inConditions.push('1=0');
      }
    }

    if (warehouseId) {
      inConditions.push('warehouse_id = ?');
      outConditions.push('warehouse_id = ?');
      params.push(warehouseId, warehouseId);
    }

    if (start_date) {
      inConditions.push('created_at >= ?');
      outConditions.push('created_at >= ?');
      params.push(start_date, start_date);
    }

    if (end_date) {
      inConditions.push("created_at <= ?");
      outConditions.push("created_at <= ?");
      params.push(end_date + ' 23:59:59', end_date + ' 23:59:59');
    }

    const inWhere = inConditions.join(' AND ');
    const outWhere = outConditions.join(' AND ');

    let unionParts = [];

    if (type !== 'out') {
      unionParts.push(`
      SELECT 
        'in' as type,
        id,
        in_no as order_no,
        type as raw_type,
        CASE 
          WHEN type = 'purchase' THEN 'purchase_in'
          WHEN type = 'other' THEN 'other_in'
          WHEN type = 'sales_return' THEN 'sales_return'
          ELSE type
        END as biz_type,
        product_id, quantity, price, warehouse_id,
        supplier_id, customer_id, operator_id, remark, created_at
      FROM inventory_in
      WHERE ${inWhere}
    `);
    }

    if (type !== 'in') {
      unionParts.push(`
      SELECT 
        'out' as type,
        id,
        out_no as order_no,
        type as raw_type,
        CASE 
          WHEN type = 'sales' THEN 'sales_out'
          WHEN type = 'other' THEN 'other_out'
          WHEN type = 'purchase_return' THEN 'purchase_return'
          ELSE type
        END as biz_type,
        product_id, quantity, price, warehouse_id,
        supplier_id, customer_id, operator_id, remark, created_at
      FROM inventory_out
      WHERE ${outWhere}
    `);
    }

    const unionQuery = unionParts.join(' UNION ALL ');

    let query = `
    SELECT r.*, 
           p.code as product_code, p.name as product_name, p.description as product_description,
           u.name as unit_name,
           w.name as warehouse_name,
           op.name as operator_name,
           s.name as supplier_name,
           c.name as customer_name,
           COALESCE(s.name, c.name) as partner_name
    FROM (${unionQuery}) r
    LEFT JOIN products p ON r.product_id = p.id
    LEFT JOIN units u ON p.unit_id = u.id
    LEFT JOIN warehouses w ON r.warehouse_id = w.id
    LEFT JOIN users op ON r.operator_id = op.id
    LEFT JOIN suppliers s ON r.supplier_id = s.id
    LEFT JOIN customers c ON r.customer_id = c.id
    WHERE 1=1
  `;

    if (keyword) {
      query += ' AND (p.code LIKE ? OR p.name LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    let countQuery = `
    SELECT COUNT(*) as total
    FROM (${unionQuery}) r
    LEFT JOIN products p ON r.product_id = p.id
    WHERE 1=1
  `;

    const countParams = params.slice();
    if (keyword) {
      countQuery += ' AND (p.code LIKE ? OR p.name LIKE ?)';
    }

    query += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';

    let rows = await db.all(query, [...params, parseInt(pageSize), offset]);
    const countRow = await db.get(countQuery, countParams);

    rows = rows.map(row => ({
      ...row,
      quantity: Number(row.quantity) || 0,
      price: Number(row.price) || 0
    }));

    res.json({
      code: 200,
      data: rows,
      pagination: { total: Number(countRow?.total) || 0, page: parseInt(page), pageSize: parseInt(pageSize) }
    });
  } catch (err) {
    console.error('获取库存记录失败:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
