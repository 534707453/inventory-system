const db = require('../utils/db-utils');

const initDatabase = async () => {
  try {
    await db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(50),
        role INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        parent_id INT DEFAULT 0,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS units (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(50) NOT NULL,
        code VARCHAR(20) NOT NULL UNIQUE,
        description TEXT,
        status INT DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS products (
        id INT PRIMARY KEY AUTO_INCREMENT,
        code VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(200) NOT NULL,
        category_id INT,
        unit_id INT,
        price DECIMAL(10,2) DEFAULT 0,
        min_stock INT DEFAULT 0,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
        FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS warehouses (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(50) NOT NULL UNIQUE,
        location VARCHAR(200),
        description TEXT,
        status INT DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS stock (
        id INT PRIMARY KEY AUTO_INCREMENT,
        product_id INT NOT NULL,
        warehouse_id INT DEFAULT 1,
        quantity INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uk_product_warehouse (product_id, warehouse_id),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS suppliers (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(200) NOT NULL,
        contact VARCHAR(50),
        phone VARCHAR(20),
        email VARCHAR(100),
        address VARCHAR(500),
        remarks TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS customers (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(200) NOT NULL,
        contact VARCHAR(50),
        phone VARCHAR(20),
        email VARCHAR(100),
        address VARCHAR(500),
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id INT PRIMARY KEY AUTO_INCREMENT,
        order_no VARCHAR(50) UNIQUE,
        supplier_id INT,
        product_id INT,
        quantity INT NOT NULL,
        price DECIMAL(10,2) DEFAULT 0,
        total_amount DECIMAL(12,2) DEFAULT 0,
        remark TEXT,
        operator_id INT,
        status INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS sales_orders (
        id INT PRIMARY KEY AUTO_INCREMENT,
        order_no VARCHAR(50) UNIQUE,
        customer_id INT,
        product_id INT,
        quantity INT NOT NULL,
        price DECIMAL(10,2) DEFAULT 0,
        total_amount DECIMAL(12,2) DEFAULT 0,
        remark TEXT,
        operator_id INT,
        status INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS inventory_in (
        id INT PRIMARY KEY AUTO_INCREMENT,
        in_no VARCHAR(50) UNIQUE,
        type VARCHAR(20) NOT NULL DEFAULT 'purchase',
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        price DECIMAL(10,2),
        warehouse_id INT DEFAULT 1,
        supplier_id INT,
        customer_id INT,
        order_id INT,
        operator_id INT,
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL,
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
        FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS inventory_out (
        id INT PRIMARY KEY AUTO_INCREMENT,
        out_no VARCHAR(50) UNIQUE,
        type VARCHAR(20) NOT NULL DEFAULT 'sales',
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        price DECIMAL(10,2),
        warehouse_id INT DEFAULT 1,
        customer_id INT,
        supplier_id INT,
        order_id INT,
        operator_id INT,
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
        FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS inventory_transfer (
        id INT PRIMARY KEY AUTO_INCREMENT,
        transfer_no VARCHAR(50) UNIQUE,
        from_warehouse INT,
        to_warehouse INT,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        operator_id INT,
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (from_warehouse) REFERENCES warehouses(id) ON DELETE SET NULL,
        FOREIGN KEY (to_warehouse) REFERENCES warehouses(id) ON DELETE SET NULL,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS stock_check (
        id INT PRIMARY KEY AUTO_INCREMENT,
        check_no VARCHAR(50) UNIQUE,
        check_date DATE NOT NULL,
        warehouse_id INT,
        operator_id INT,
        status INT DEFAULT 0,
        remark TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL,
        FOREIGN KEY (operator_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await db.run(`
      CREATE TABLE IF NOT EXISTS stock_check_detail (
        id INT PRIMARY KEY AUTO_INCREMENT,
        check_id INT,
        product_id INT,
        system_quantity INT,
        actual_quantity INT,
        difference INT,
        remark TEXT,
        FOREIGN KEY (check_id) REFERENCES stock_check(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    const unitCount = await db.get('SELECT COUNT(*) as count FROM units');
    if (!unitCount || unitCount.count === 0) {
      await db.run("INSERT INTO units (name, code, description) VALUES ('个', 'ge', '默认单位')");
      await db.run("INSERT INTO units (name, code, description) VALUES ('台', 'tai', '台')");
      await db.run("INSERT INTO units (name, code, description) VALUES ('件', 'jian', '件')");
      await db.run("INSERT INTO units (name, code, description) VALUES ('箱', 'xiang', '箱')");
      await db.run("INSERT INTO units (name, code, description) VALUES ('套', 'tao', '套')");
      await db.run("INSERT INTO units (name, code, description) VALUES ('米', 'mi', '米')");
      await db.run("INSERT INTO units (name, code, description) VALUES ('千克', 'kg', '千克')");
    }

    const whCount = await db.get('SELECT COUNT(*) as count FROM warehouses');
    if (!whCount || whCount.count === 0) {
      await db.run("INSERT INTO warehouses (name, code, location, description) VALUES ('主仓库', 'main', '默认仓库', '系统默认仓库')");
      await db.run("INSERT INTO warehouses (name, code, location, description) VALUES ('备用仓', 'backup', '备用仓库', '备用仓库')");
    }

    const userCount = await db.get('SELECT COUNT(*) as count FROM users');
    if (!userCount || userCount.count === 0) {
      const bcrypt = require('bcryptjs');
      const password = bcrypt.hashSync('admin123', 10);
      await db.run('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)', ['admin', password, '管理员', 1]);
      console.log('默认管理员账户已创建: admin / admin123');
    }

    console.log('MySQL数据库初始化完成');
  } catch (err) {
    console.error('数据库初始化失败:', err.message);
    throw err;
  }
};

module.exports = { initDatabase };