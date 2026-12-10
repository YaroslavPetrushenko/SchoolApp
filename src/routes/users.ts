import { Router, Response } from 'express';
import db from '../db';
import bcrypt from 'bcryptjs';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { z } from 'zod';

const router = Router();

const createUserSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(6, 'Пароль должен быть не менее 6 символов'),
  role: z.enum(['owner', 'director', 'teacher', 'student', 'parent', 'accountant', 'admin']),
  full_name: z.string().min(1, 'ФИО обязательно'),
  student_id: z.number().int().positive().optional(),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Текущий пароль обязателен'),
  new_password: z.string().min(6, 'Новый пароль должен быть не менее 6 символов'),
});

// POST /api/users — создать пользователя (только админ)
router.post('/', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const parse = createUserSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: parse.error.errors[0].message });
  }

  const { email, password, role, full_name, student_id } = parse.data;

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
  }

  const password_hash = bcrypt.hashSync(password, 10);

  const result = db.prepare(
    'INSERT INTO users (email, password_hash, role, full_name, is_active) VALUES (?, ?, ?, ?, 1)'
  ).run(email, password_hash, role, full_name);

  const newUserId = result.lastInsertRowid as number;

  // Если создаём родителя — привязываем к ученику
  if (role === 'parent' && student_id) {
    const student = db.prepare('SELECT id, role FROM users WHERE id = ?').get(student_id) as { id: number; role: string } | undefined;
    if (!student || student.role !== 'student') {
      return res.status(400).json({ error: 'Указанный пользователь не является учеником' });
    }
    db.prepare('INSERT OR IGNORE INTO parent_students (parent_id, student_id) VALUES (?, ?)').run(newUserId, student_id);
  }

  const newUser = db.prepare(
    'SELECT id, email, role, full_name, phone, avatar_url, is_active, created_at FROM users WHERE id = ?'
  ).get(newUserId);

  res.status(201).json({ user: newUser });
});

// PATCH /api/users/:id/password — смена пароля (себя или админ)
router.patch('/:id/password', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = parseInt(req.params.id, 10);
  const { id: requesterId, role: requesterRole } = req.user!;

  // Админ может менять пароль любому, обычный пользователь — только себе
  if (requesterRole !== 'admin' && requesterId !== userId) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  if (requesterRole === 'admin' && requesterId !== userId) {
    // Админ меняет чужой пароль — только новый пароль нужен
    const parse = z.object({
      new_password: z.string().min(6, 'Новый пароль должен быть не менее 6 символов'),
    }).safeParse(req.body);
    if (!parse.success) {
      return res.status(400).json({ error: parse.error.errors[0].message });
    }

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const newPasswordHash = bcrypt.hashSync(parse.data.new_password, 10);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(newPasswordHash, userId);

    return res.json({ message: 'Пароль обновлён' });
  }

  // Пользователь меняет свой пароль — нужны текущий и новый
  const parse = changePasswordSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: parse.error.errors[0].message });
  }

  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as { password_hash: string } | undefined;
  if (!user) {
    return res.status(404).json({ error: 'Пользователь не найден' });
  }

  if (!bcrypt.compareSync(parse.data.current_password, user.password_hash)) {
    return res.status(403).json({ error: 'Текущий пароль неверен' });
  }

  if (bcrypt.compareSync(parse.data.new_password, user.password_hash)) {
    return res.status(400).json({ error: 'Новый пароль совпадает с текущим' });
  }

  const newPasswordHash = bcrypt.hashSync(parse.data.new_password, 10);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(newPasswordHash, userId);

  res.json({ message: 'Пароль обновлён' });
});

// DELETE /api/users/:id — удалить пользователя (только админ)
router.delete('/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const targetId = parseInt(req.params.id, 10);
  const { id: requesterId } = req.user!;

  if (targetId === requesterId) {
    return res.status(400).json({ error: 'Нельзя удалить самого себя' });
  }

  const user = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(targetId);
  if (!user) {
    return res.status(404).json({ error: 'Пользователь не найден' });
  }

  // Удаляем связанные записи перед удалением пользователя (foreign keys)
  db.prepare('DELETE FROM student_classes WHERE student_id = ?').run(targetId);
  db.prepare('DELETE FROM teacher_classes WHERE teacher_id = ?').run(targetId);
  db.prepare('DELETE FROM parent_students WHERE parent_id = ? OR student_id = ?').run(targetId, targetId);
  db.prepare('DELETE FROM grades WHERE student_id = ? OR teacher_id = ?').run(targetId, targetId);
  db.prepare('DELETE FROM homework WHERE teacher_id = ?').run(targetId);
  db.prepare('DELETE FROM homework_submissions WHERE student_id = ?').run(targetId);
  db.prepare('DELETE FROM notifications WHERE user_id = ?').run(targetId);
  db.prepare('DELETE FROM messages WHERE sender_id = ?').run(targetId);
  db.prepare('DELETE FROM chat_members WHERE user_id = ? OR other_user_id = ?').run(targetId, targetId);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
  db.prepare('DELETE FROM payments WHERE student_id = ? OR parent_id = ?').run(targetId, targetId);
  db.prepare('DELETE FROM absences WHERE student_id = ? OR parent_id = ? OR confirmed_by = ?').run(targetId, targetId, targetId);

  db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
  res.json({ message: 'Пользователь удалён' });
});

// PATCH /api/users/:id — редактировать пользователя (только админ)
router.patch('/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const targetId = parseInt(req.params.id, 10);

  const dbUser: any = db.prepare('SELECT id, email, role FROM users WHERE id = ?').get(targetId);
  if (!dbUser) {
    return res.status(404).json({ error: 'Пользователь не найден' });
  }

  const body: any = (req as any).body;
  const { email, role, full_name, is_active } = body;

  // Если меняется email — проверяем уникальность
  if (email !== undefined && email !== dbUser.email) {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
    }
  }

  db.prepare(
    `UPDATE users SET 
      email = COALESCE(?, email), 
      role = COALESCE(?, role), 
      full_name = COALESCE(?, full_name), 
      is_active = COALESCE(?, is_active),
      updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(email, role, full_name, is_active !== undefined ? (is_active ? 1 : 0) : undefined, targetId);

  const updated = db.prepare(
    'SELECT id, email, role, full_name, phone, avatar_url, is_active, created_at FROM users WHERE id = ?'
  ).get(targetId);

  res.json({ user: updated });
});

// GET /api/users — список пользователей (админ, владелец)
router.get('/', authMiddleware, requireRole('admin', 'owner'), (_req: AuthRequest, res: Response) => {
  const users = db.prepare(
    `SELECT u.id, u.email, u.role, u.full_name, u.phone, u.avatar_url, u.is_active, u.created_at,
            ps.student_id AS linked_student_id,
            s.full_name AS linked_student_name
     FROM users u
     LEFT JOIN parent_students ps ON ps.parent_id = u.id AND u.role = 'parent'
     LEFT JOIN users s ON s.id = ps.student_id
     ORDER BY u.created_at DESC`
  ).all();
  res.json({ users });
});

export default router;
