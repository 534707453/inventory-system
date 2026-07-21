const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../utils/db-utils');
const { authenticateToken, requireAdmin, generateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);

    if (!user) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }

    const isMatch = bcrypt.compareSync(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }

    const token = generateToken(user);
    res.json({
      code: 200,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role
        }
      }
    });
  } catch (err) {
    console.error('[auth/login] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/register', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { username, password, name, role } = req.body;

    let userRole = 0;
    if (role !== undefined && role !== '' && role !== null) {
      if (typeof role === 'number') {
        userRole = role;
      } else if (typeof role === 'string') {
        if (role === 'admin') userRole = 1;
        else if (role === 'user') userRole = 0;
        else userRole = parseInt(role, 10) || 0;
      }
    }

    const existing = await db.get('SELECT * FROM users WHERE username = ?', [username]);

    if (existing) {
      return res.status(400).json({ code: 400, message: '用户名已存在' });
    }

    const hash = bcrypt.hashSync(password, 10);

    const info = await db.run('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)', [username, hash, name || '', userRole]);

    res.json({ code: 200, message: '用户创建成功', data: { id: info.lastInsertRowid } });
  } catch (err) {
    console.error('[auth/register] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await db.get('SELECT id, username, name, role FROM users WHERE id = ?', [req.user.id]);
    res.json({ code: 200, data: user });
  } catch (err) {
    console.error('[auth/profile] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { name, oldPassword, newPassword } = req.body;

    if (oldPassword && newPassword) {
      const user = await db.get('SELECT password FROM users WHERE id = ?', [req.user.id]);

      if (!bcrypt.compareSync(oldPassword, user.password)) {
        return res.status(400).json({ code: 400, message: '原密码错误' });
      }

      const hash = bcrypt.hashSync(newPassword, 10);
      await db.run('UPDATE users SET name = ?, password = ? WHERE id = ?', [name, hash, req.user.id]);
    } else {
      await db.run('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
    }

    res.json({ code: 200, message: '修改成功' });
  } catch (err) {
    console.error('[auth/profile-update] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const users = await db.all('SELECT id, username, name, role, created_at FROM users');
    res.json({ code: 200, data: users });
  } catch (err) {
    console.error('[auth/users] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);

    if (userId == req.user.id) {
      return res.status(400).json({ code: 400, message: '不能删除自己' });
    }

    await db.run('DELETE FROM users WHERE id = ?', [userId]);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    console.error('[auth/delete-user] 错误:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
