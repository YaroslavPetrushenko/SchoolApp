import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { z } from 'zod';

const notificationSchema = z.object({
  user_id: z.number().int().positive(),
  type: z.string().min(1, 'Тип обязателен'),
  title: z.string().min(1, 'Заголовок обязателен'),
  message: z.string().min(1, 'Сообщение обязательно'),
});

const router = Router();

// GET /api/notifications — список уведомлений пользователя
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;

  let query = `
    SELECT n.*, u.full_name as user_name, u.role as user_role
    FROM notifications n
    JOIN users u ON n.user_id = u.id
    WHERE n.user_id = ?
  `;
  const params: any[] = [userId];

  if (role === 'teacher' || role === 'student' || role === 'parent') {
    // Already filtered by n.user_id = ? above — each user sees their own notifications
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId);
    if (school) {
      // Director sees notifications for users in their school — but notifications table
      // has no school_id, so fall back to own notifications only
    } else {
      return res.json({ notifications: [] });
    }
  } else if (role === 'owner' || role === 'admin') {
    // Can see all — remove user filter
    query = `
      SELECT n.*, u.full_name as user_name, u.role as user_role
      FROM notifications n
      JOIN users u ON n.user_id = u.id
    `;
    params.length = 0;
  } else {
    // accountant and others - see their own notifications only
  }

  query += ' ORDER BY n.created_at DESC';
  const notifications = db.prepare(query).all(...params);
  res.json({ notifications });
});

// GET /api/notifications/unread-count — количество непрочитанных
router.get('/unread-count', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const result = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(userId);
  res.json({ unread_count: (result as { count: number }).count || 0 });
});

// PATCH /api/notifications/:id/read — пометить прочитанным
router.patch('/:id/read', authMiddleware, (req: AuthRequest, res: Response) => {
  const notificationId = parseInt(req.params.id, 10);
  const userId = req.user!.id;

  const notification = db.prepare('SELECT user_id FROM notifications WHERE id = ?').get(notificationId);
  if (!notification) {
    return res.status(404).json({ error: 'Уведомление не найдено' });
  }
  if ((notification as any).user_id !== userId) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(notificationId);
  res.json({ message: 'Уведомление помечено прочитанным' });
});

// PATCH /api/notifications/read-all — пометить все прочитанными
router.patch('/read-all', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(userId);
  res.json({ message: 'Все уведомления помечены прочитанными' });
});

// POST /api/notifications — создать уведомление
router.post('/', authMiddleware, requireRole('teacher', 'director', 'owner', 'admin'), (req: AuthRequest, res: Response) => {
  const parse = notificationSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: parse.error.errors[0].message });
  }

  const { user_id, type, title, message } = parse.data;

  const result = db.prepare(`
    INSERT INTO notifications (user_id, type, title, message, is_read)
    VALUES (?, ?, ?, ?, 0)
  `).run(user_id, type, title, message);

  const notification = db.prepare('SELECT * FROM notifications WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ notification });
});

// DELETE /api/notifications/:id — удалить уведомление
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const notificationId = parseInt(req.params.id, 10);
  const userId = req.user!.id;

  const notification = db.prepare('SELECT user_id FROM notifications WHERE id = ?').get(notificationId);
  if (!notification) {
    return res.status(404).json({ error: 'Уведомление не найдено' });
  }
  if ((notification as any).user_id !== userId) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  db.prepare('DELETE FROM notifications WHERE id = ?').run(notificationId);
  res.json({ message: 'Уведомление удалено' });
});

export default router;
