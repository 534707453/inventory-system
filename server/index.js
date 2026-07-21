const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./utils/db-utils');
const { initDatabase } = require('./config/database-mysql');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authRoutes = require('./routes/auth');
const categoryRoutes = require('./routes/category');
const supplierRoutes = require('./routes/supplier');
const productRoutes = require('./routes/product');
const inventoryRoutes = require('./routes/inventory');
const stockRoutes = require('./routes/stock');
const reportRoutes = require('./routes/report');
const purchaseRoutes = require('./routes/purchase');
const salesRoutes = require('./routes/sales');
const customerRoutes = require('./routes/customer');
const warehouseRoutes = require('./routes/warehouse');
const unitRoutes = require('./routes/unit');

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/products', productRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/purchase', purchaseRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/warehouses', warehouseRoutes);
app.use('/api/units', unitRoutes);

app.get('/', (req, res) => {
  res.send('进销存系统 API 服务运行中');
});

app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(500).json({ code: 500, message: err.message || '服务器内部错误' });
});

db.init().then(async () => {
  await initDatabase();
  app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('数据库初始化失败:', err);
  process.exit(1);
});
