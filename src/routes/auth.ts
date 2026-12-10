// @ts-nocheck
import { Router, Response } from 'express';
import db from '../db';
import bcrypt from 'bcryptjs';
import { verifyToken, generateAccessToken, generateRefreshToken, hashToken, verifyTokenHash } from '../utils/auth';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email и пароль обязательны' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND is_active = 1').get(email);
  if (!user) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }

  if (!bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }

  const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });
  const refreshToken = generateRefreshToken({ id: user.id, email: user.email, role: user.role });
  const refreshHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)').run(user.id, refreshHash, expiresAt);

  const permissions = {
    owner: ['schools:read','schools:write','users:read','users:write','grades:read','grades:write','schedule:read','schedule:write','homework:read','homework:write','chat:read','chat:write','payments:read','payments:write','reports:read'],
    director: ['school:read','school:write','users:read','users:write','grades:read','grades:write','schedule:read','schedule:write','homework:read','homework:write','chat:read','chat:write','payments:read','reports:read'],
    teacher: ['grades:read','grades:write','schedule:read','homework:read','homework:write','chat:read','chat:write'],
    student: ['grades:read','schedule:read','homework:read','chat:read','chat:write'],
    parent: ['grades:read','schedule:read','homework:read','chat:read','chat:write','payments:read','payments:write'],
    accountant: ['payments:read','payments:write','users:read','reports:read'],
    admin: ['schools:read','schools:write','users:read','users:write','roles:write','grades:read','grades:write','schedule:read','schedule:write','homework:read','homework:write','chat:read','chat:write','payments:read','payments:write','reports:read'],
  }[user.role] || [];

  res.json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
      phone: user.phone,
      avatar_url: user.avatar_url,
      is_active: user.is_active,
    },
    access_token: accessToken,
    refresh_token: refreshToken,
    permissions,
  });
});

// POST /api/auth/refresh
router.post('/refresh', (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) {
    return res.status(401).json({ error: 'Refresh token не提供' });
  }

  const payload = verifyToken(refresh_token);
  if (!payload || payload.type !== 'refresh') {
    return res.status(401).json({ error: 'Недействительный refresh token' });
  }

  const session = db.prepare('SELECT * FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC LIMIT 1').get(payload.id, new Date().toISOString());
  if (!session || !verifyTokenHash(refresh_token, session.token_hash)) {
    return res.status(401).json({ error: 'Сессия не найдена или истекла' });
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ? AND is_active = 1').get(payload.id);
  if (!user) {
    return res.status(401).json({ error: 'Пользователь не найден' });
  }

  const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });
  res.json({ access_token: accessToken });
});

// POST /api/auth/logout
router.post('/logout', authMiddleware, (req: AuthRequest, res) => {
  const userId = req.user!.id;
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  res.json({ message: 'Вы вышли из системы' });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const user = db.prepare('SELECT id, email, role, full_name, phone, avatar_url, is_active FROM users WHERE id = ?').get(userId);
  if (!user) {
    return res.status(404).json({ error: 'Пользователь не найден' });
  }
  res.json({ user });
});

// GET /api/auth/users — список всех пользователей (admin, owner)
router.get('/users', authMiddleware, (req: AuthRequest, res) => {
  const role = req.user!.role;
  if (role !== 'admin' && role !== 'owner') {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  const users = db.prepare('SELECT id, email, role, full_name, phone, avatar_url, is_active, created_at FROM users ORDER BY created_at DESC').all();
  res.json({ users });
});

export default router;
