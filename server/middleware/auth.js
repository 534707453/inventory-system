const jwt = require('jsonwebtoken');

const SECRET_KEY = 'inventory_system_secret_key';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ code: 401, message: '未授权访问' });
  }

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) {
      return res.status(403).json({ code: 403, message: '无效的令牌' });
    }
    req.user = user;
    next();
  });
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 1) {
    return res.status(403).json({ code: 403, message: '需要管理员权限' });
  }
  next();
};

const generateToken = (user) => {
  return jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET_KEY, { expiresIn: '8h' });
};

module.exports = { authenticateToken, requireAdmin, generateToken };
