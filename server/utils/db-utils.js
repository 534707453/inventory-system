const mysql = require('mysql2/promise');
const config = require('../config/mysql-config');

let pool = null;

const initPool = async () => {
  pool = mysql.createPool(config);
  // 每个新连接设置北京时区，使 CURRENT_TIMESTAMP 返回 +08:00 时间
  pool.on('connection', (connection) => {
    connection.query("SET time_zone = '+08:00'");
  });
  try {
    const connection = await pool.getConnection();
    await connection.release();
    console.log('MySQL连接池初始化成功');
  } catch (err) {
    console.error('MySQL连接失败:', err.message);
    process.exit(1);
  }
};

const query = async (sql, params = []) => {
  const [rows] = await pool.query(sql, params);
  return rows;
};

const dbUtils = {
  init: initPool,
  
  get: async (queryStr, params = []) => {
    const rows = await query(queryStr, params);
    return rows.length > 0 ? rows[0] : null;
  },
  
  all: async (queryStr, params = []) => {
    return await query(queryStr, params);
  },
  
  run: async (queryStr, params = []) => {
    const [result] = await pool.query(queryStr, params);
    return { lastInsertRowid: result.insertId };
  }
};

module.exports = dbUtils;