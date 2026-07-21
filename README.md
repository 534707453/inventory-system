# 进销存管理系统

显示屏供应商进销存管理系统，基于 Vue 3 + Node.js + MySQL 构建的全栈库存管理应用。

## 功能特性

### 系统管理
- 用户登录 / JWT 认证
- 管理员账户管理

### 基础数据
- 商品分类管理
- 商品单位管理
- 商品信息管理
- 供应商管理
- 客户管理
- 仓库管理

### 库存管理
- 库存查询
- 采购入库
- 销售出库
- 其他入库 / 出库
- 库存调拨
- 库存盘点

### 采购管理
- 采购订单
- 采购入库
- 采购退货

### 销售管理
- 销售订单
- 销售出库
- 销售退货

### 报表统计
- 库存汇总
- 出入库趋势图
- 自定义日期范围统计

## 技术栈

### 前端
- **Vue 3** - 渐进式 JavaScript 框架
- **Vite** - 下一代前端构建工具
- **Element Plus** - Vue 3 组件库
- **Vue Router** - 官方路由管理器
- **Axios** - HTTP 客户端
- **ECharts** - 数据可视化图表库
- **Moment.js** - 日期时间处理

### 后端
- **Node.js** - JavaScript 运行时
- **Express** - Web 应用框架
- **MySQL** - 关系型数据库
- **mysql2** - MySQL 驱动（Promise 版本）
- **JWT** - JSON Web Token 认证
- **bcryptjs** - 密码加密
- **CORS** - 跨域资源共享

## 项目结构

```
inventory-system/
├── client/                 # 前端项目
│   ├── src/
│   │   ├── api/           # API 接口
│   │   ├── router/        # 路由配置
│   │   ├── views/         # 页面组件
│   │   ├── App.vue        # 根组件
│   │   └── main.js        # 入口文件
│   ├── index.html         # HTML 模板
│   ├── package.json       # 前端依赖
│   └── vite.config.js     # Vite 配置
├── server/                 # 后端项目
│   ├── config/            # 配置文件
│   │   ├── mysql-config.js    # MySQL 配置
│   │   └── database-mysql.js  # 数据库初始化
│   ├── middleware/        # 中间件
│   │   └── auth.js        # 认证中间件
│   ├── routes/            # 路由
│   │   ├── auth.js        # 认证接口
│   │   ├── category.js    # 分类接口
│   │   ├── product.js     # 商品接口
│   │   ├── inventory.js   # 库存接口
│   │   ├── purchase.js    # 采购接口
│   │   ├── sales.js       # 销售接口
│   │   ├── report.js      # 报表接口
│   │   └── ...
│   ├── utils/             # 工具函数
│   │   └── db-utils.js    # 数据库工具
│   └── index.js           # 服务入口
├── package.json           # 根依赖
├── start.ps1              # 单窗口启动脚本 (PowerShell)
├── start.bat              # 多窗口启动脚本
├── manage.ps1             # 系统管理脚本
└── 启动系统.bat            # 一键启动脚本
```

## 环境要求

- **Node.js** >= 16.0.0
- **MySQL** >= 5.7 或 MariaDB >= 10.2
- **npm** 或 **yarn**

## 快速开始

### 1. 克隆项目

```bash
git clone <repository-url>
cd inventory-system
```

### 2. 安装依赖

```bash
# 安装根目录和前端依赖
npm run install:all
```

或手动安装：

```bash
# 后端依赖
npm install

# 前端依赖
cd client
npm install
cd ..
```

### 3. 配置数据库

编辑 `server/config/mysql-config.js`，修改数据库连接信息：

```javascript
module.exports = {
  host: 'localhost',
  port: 3306,       // MySQL 端口
  user: 'root',     // 用户名
  password: '',     // 密码
  database: 'inventory',  // 数据库名
  // ...
};
```

**注意**：确保 MySQL 服务已启动，并创建对应的数据库（系统会自动初始化表结构）。

### 4. 启动项目

#### 方式一：单窗口启动（推荐 Windows 用户）

双击 `启动系统.bat` 或运行：

```powershell
.\start.ps1
```

**快捷键**：
- `Q` / `Ctrl+C` - 停止所有服务
- `1` - 查看后端日志
- `2` - 查看前端日志
- `0` - 查看混合日志（默认）

#### 方式二：多窗口启动

双击 `start.bat` 或分别运行：

```bash
# 启动后端（端口 3000）
npm start

# 启动前端（端口 8080）
cd client
npm run dev
```

### 5. 访问系统

- 前端地址：http://localhost:8080
- 后端 API：http://localhost:3000

**默认管理员账号**：
- 用户名：`admin`
- 密码：`admin123`

## API 接口

### 认证
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册
- `GET /api/auth/profile` - 获取用户信息

### 分类管理
- `GET /api/categories` - 获取分类列表
- `POST /api/categories` - 新增分类
- `PUT /api/categories/:id` - 更新分类
- `DELETE /api/categories/:id` - 删除分类

### 商品管理
- `GET /api/products` - 获取商品列表
- `POST /api/products` - 新增商品
- `PUT /api/products/:id` - 更新商品
- `DELETE /api/products/:id` - 删除商品

### 库存管理
- `GET /api/stock` - 库存列表
- `POST /api/inventory/in` - 入库
- `POST /api/inventory/out` - 出库
- `POST /api/inventory/transfer` - 调拨
- `POST /api/stock-check` - 盘点

### 采购管理
- `GET /api/purchase/orders` - 采购订单列表
- `POST /api/purchase/orders` - 创建采购订单
- `POST /api/purchase/orders/:id/confirm` - 确认采购订单

### 销售管理
- `GET /api/sales/orders` - 销售订单列表
- `POST /api/sales/orders` - 创建销售订单
- `POST /api/sales/orders/:id/confirm` - 确认销售订单

### 报表统计
- `GET /api/reports/summary` - 库存汇总
- `GET /api/reports/in-out-trend` - 出入库趋势

## 数据库表结构

系统自动创建以下数据表：

| 表名 | 说明 |
|------|------|
| users | 用户表 |
| categories | 商品分类表 |
| units | 单位表 |
| products | 商品表 |
| warehouses | 仓库表 |
| stock | 库存表 |
| suppliers | 供应商表 |
| customers | 客户表 |
| purchase_orders | 采购订单表 |
| sales_orders | 销售订单表 |
| inventory_in | 入库记录表 |
| inventory_out | 出库记录表 |
| inventory_transfer | 调拨记录表 |
| stock_check | 盘点单表 |
| stock_check_detail | 盘点明细表 |

## 开发说明

### 后端开发

```bash
# 使用 nodemon 热重载
npm run dev
```

### 前端开发

```bash
cd client
npm run dev    # 开发模式
npm run build  # 构建生产版本
npm run preview  # 预览构建结果
```

## 部署说明

1. 构建前端：
```bash
cd client
npm run build
```

2. 将 `client/dist` 目录部署到静态文件服务器，或配置 Express 提供静态文件服务

3. 后端使用 PM2 或类似工具部署：
```bash
npm install -g pm2
pm2 start server/index.js --name inventory-system
```

## 注意事项

1. MySQL 端口默认为 3307（如本地 MySQL 使用默认 3306 端口，请修改配置）
2. 首次启动会自动创建数据库表和默认管理员账户
3. 默认密码建议在首次登录后立即修改
4. 生产环境请修改 JWT 密钥和数据库密码

## 许可证

MIT License
