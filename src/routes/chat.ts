import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/chats — список чатов пользователя
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;

  let chats: any[];
  if (role === 'teacher') {
    chats = db.prepare(`
      SELECT cm.id, cm.title, cm.type, cm.other_user_id,
             u.full_name as other_name, u.role as other_role
      FROM chat_members cm
      LEFT JOIN users u ON cm.other_user_id = u.id
      WHERE cm.user_id = ?
    `).all(userId) as any[];
  } else if (role === 'student' || role === 'parent') {
    chats = db.prepare(`
      SELECT cm.id, cm.title, cm.type, cm.other_user_id,
             u.full_name as other_name, u.role as other_role
      FROM chat_members cm
      LEFT JOIN users u ON cm.other_user_id = u.id
      WHERE cm.user_id = ?
    `).all(userId) as any[];
  } else {
    chats = [];
  }

  res.json({ chats });
});

// GET /api/chats/:chatId/messages — сообщения чата
router.get('/:chatId/messages', authMiddleware, (req: AuthRequest, res: Response) => {
  const chatId = parseInt(req.params.chatId, 10);
  const { limit = 50 } = req.query;

  const messages = db.prepare(`
    SELECT m.id, m.chat_id, m.sender_id, m.text, m.file_url, m.created_at,
           u.full_name as sender_name, u.role as sender_role
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    WHERE m.chat_id = ?
    ORDER BY m.created_at DESC
    LIMIT ?
  `).all(chatId, parseInt(limit as string, 10)) as any[];

  res.json({ messages: messages.reverse() });
});

// POST /api/chats/:chatId/messages — отправить сообщение
router.post('/:chatId/messages', authMiddleware, (req: AuthRequest, res: Response) => {
  const chatId = parseInt(req.params.chatId, 10);
  const senderId = req.user!.id;
  const { text, file_url } = req.body;

  const result = db.prepare(`
    INSERT INTO messages (chat_id, sender_id, text, file_url, created_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).run(chatId, senderId, text || null, file_url || null);

  const message = db.prepare(`
    SELECT m.id, m.chat_id, m.sender_id, m.text, m.file_url, m.created_at,
           u.full_name as sender_name, u.role as sender_role
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    WHERE m.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({ message });
});

// POST /api/chats — создать прямой чат между двумя пользователями
router.post('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { other_user_id } = req.body;

  if (!other_user_id) {
    return res.status(400).json({ error: 'other_user_id обязателен' });
  }

  const existing = db.prepare(`
    SELECT id FROM chat_members WHERE user_id = ? AND other_user_id = ?
  `).get(userId, other_user_id) as any;

  if (existing) {
    return res.json({ chat_id: existing.id });
  }

  const otherUser = db.prepare('SELECT id, full_name, role FROM users WHERE id = ?').get(other_user_id) as any;
  if (!otherUser) {
    return res.status(404).json({ error: 'Пользователь не найден' });
  }

  const result = db.prepare(`
    INSERT INTO chat_members (user_id, other_user_id, title, type, created_at)
    VALUES (?, ?, ?, 'direct', CURRENT_TIMESTAMP)
  `).run(userId, other_user_id, `Чат с ${otherUser.full_name}`);

  const chatId = result.lastInsertRowid as number;

  res.status(201).json({ chat_id: chatId, title: `Чат с ${otherUser.full_name}`, other_user: otherUser });
});

// GET /api/chats/class/:classId — чат класса
router.get('/class/:classId', authMiddleware, (req: AuthRequest, res: Response) => {
  const classId = parseInt(req.params.classId, 10);
  const role = req.user!.role;

  let chat: any;
  if (role === 'teacher') {
    chat = db.prepare(`
      SELECT c.id, c.title, c.type, c.class_id,
             u.full_name as teacher_name
      FROM class_chats c
      JOIN users u ON c.teacher_id = u.id
      WHERE c.class_id = ?
    `).get(classId);
  } else if (role === 'student' || role === 'parent') {
    chat = db.prepare(`
      SELECT c.id, c.title, c.type, c.class_id
      FROM class_chats c
      WHERE c.class_id = ?
    `).get(classId);
  }

  if (!chat) {
    return res.status(404).json({ error: 'Чат класса не найден' });
  }

  res.json({ chat });
});

export default router;
