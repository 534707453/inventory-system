const express = require('express');
const db = require('../utils/db-utils');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/summary', authenticateToken, async (req, res) => {
  try {
    let { warehouse_id = '', start_date = '', end_date = '' } = req.query;
    warehouse_id = warehouse_id === '' || warehouse_id === undefined ? null : warehouse_id;

    const productCount = await db.get('SELECT COUNT(*) as total FROM products');

    let stockQuery = 'SELECT SUM(quantity) as total FROM stock';
    let stockValueQuery = `
      SELECT SUM(s.quantity * p.price) as total
      FROM stock s
      LEFT JOIN products p ON s.product_id = p.id
    `;
    let alertQuery = `
      SELECT COUNT(*) as total
      FROM stock s
      LEFT JOIN products p ON s.product_id = p.id
      WHERE s.quantity <= p.min_stock AND p.min_stock > 0
    `;
    const stockParams = [];
    const stockValueParams = [];
    const alertParams = [];

    if (warehouse_id) {
      stockQuery += ' WHERE warehouse_id = ?';
      stockValueQuery += ' WHERE s.warehouse_id = ?';
      alertQuery += ' AND s.warehouse_id = ?';
      stockParams.push(warehouse_id);
      stockValueParams.push(warehouse_id);
      alertParams.push(warehouse_id);
    }

    const stockQuantity = await db.get(stockQuery, stockParams);
    const stockValue = await db.get(stockValueQuery, stockValueParams);
    const alertCount = await db.get(alertQuery, alertParams);

    let inQuery = 'SELECT SUM(quantity) as total FROM inventory_in WHERE 1=1';
    let outQuery = 'SELECT SUM(quantity) as total FROM inventory_out WHERE 1=1';
    const inParams = [];
    const outParams = [];

    const today = new Date().toISOString().split('T')[0];
    if (!start_date && !end_date) {
      start_date = today;
      end_date = today;
    }

    if (start_date) {
      inQuery += ' AND DATE(created_at) >= ?';
      outQuery += ' AND DATE(created_at) >= ?';
      inParams.push(start_date);
      outParams.push(start_date);
    }

    if (end_date) {
      inQuery += ' AND DATE(created_at) <= ?';
      outQuery += ' AND DATE(created_at) <= ?';
      inParams.push(end_date);
      outParams.push(end_date);
    }

    if (warehouse_id) {
      inQuery += ' AND warehouse_id = ?';
      outQuery += ' AND warehouse_id = ?';
      inParams.push(warehouse_id);
      outParams.push(warehouse_id);
    }

    const inResult = await db.get(inQuery, inParams);
    const outResult = await db.get(outQuery, outParams);

    res.json({
      code: 200,
      data: {
        product_count: Number(productCount?.total) || 0,
        stock_quantity: Number(stockQuantity?.total) || 0,
        stock_value: Number(stockValue?.total) || 0,
        today_in: Number(inResult?.total) || 0,
        today_out: Number(outResult?.total) || 0,
        alert_count: Number(alertCount?.total) || 0
      }
    });
  } catch (err) {
    console.error('[report/summary] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/stock-by-category', authenticateToken, async (req, res) => {
  try {
    let { warehouse_id = '' } = req.query;
    warehouse_id = warehouse_id === '' || warehouse_id === undefined ? null : warehouse_id;

    let query = `
      SELECT c.id, c.name as category_name, 
             COALESCE(SUM(s.quantity), 0) as total_quantity,
             COALESCE(SUM(s.quantity * p.price), 0) as total_value
      FROM categories c
      LEFT JOIN products p ON c.id = p.category_id
      LEFT JOIN stock s ON p.id = s.product_id
    `;
    const params = [];

    if (warehouse_id) {
      query += ' WHERE s.warehouse_id = ?';
      params.push(warehouse_id);
    }

    query += ' GROUP BY c.id, c.name ORDER BY total_value DESC';

    const rows = await db.all(query, params);

    const result = rows.map(row => ({
      ...row,
      total_quantity: Number(row.total_quantity) || 0,
      total_value: Number(row.total_value) || 0
    }));

    res.json({ code: 200, data: result });
  } catch (err) {
    console.error('[report/stock-by-category] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/in-out-trend', authenticateToken, async (req, res) => {
  try {
    let { warehouse_id = '', days = 7, start_date = '', end_date = '' } = req.query;
    warehouse_id = warehouse_id === '' || warehouse_id === undefined ? null : warehouse_id;

    let startDate, endDate;

    if (start_date && end_date) {
      startDate = start_date;
      endDate = end_date;
    } else {
      const dayCount = parseInt(days) || 7;
      endDate = new Date().toISOString().split('T')[0];
      const d = new Date();
      d.setDate(d.getDate() - (dayCount - 1));
      startDate = d.toISOString().split('T')[0];
    }

    const dates = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(d.toISOString().split('T')[0]);
    }

    let inQuery = `
      SELECT DATE_FORMAT(created_at, '%Y-%m-%d') as date, SUM(quantity) as total
      FROM inventory_in
      WHERE DATE(created_at) >= ? AND DATE(created_at) <= ?
    `;
    let outQuery = `
      SELECT DATE_FORMAT(created_at, '%Y-%m-%d') as date, SUM(quantity) as total
      FROM inventory_out
      WHERE DATE(created_at) >= ? AND DATE(created_at) <= ?
    `;
    const inParams = [startDate, endDate];
    const outParams = [startDate, endDate];

    if (warehouse_id) {
      inQuery += ' AND warehouse_id = ?';
      outQuery += ' AND warehouse_id = ?';
      inParams.push(warehouse_id);
      outParams.push(warehouse_id);
    }

    inQuery += ' GROUP BY date ORDER BY date';
    outQuery += ' GROUP BY date ORDER BY date';

    const inRows = await db.all(inQuery, inParams);
    const outRows = await db.all(outQuery, outParams);

    const inMap = {};
    const outMap = {};

    inRows.forEach(row => {
      inMap[row.date] = Number(row.total) || 0;
    });

    outRows.forEach(row => {
      outMap[row.date] = Number(row.total) || 0;
    });

    const result = dates.map(date => ({
      date,
      in_qty: inMap[date] || 0,
      out_qty: outMap[date] || 0
    }));

    res.json({ code: 200, data: result });
  } catch (err) {
    console.error('[report/in-out-trend] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
