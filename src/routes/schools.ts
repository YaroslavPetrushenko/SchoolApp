import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { z } from 'zod';

const schoolSchema = z.object({
  name: z.string().min(1, 'Название школы обязательно'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
});

const router = Router();

// GET /api/schools — список с разграничением доступа
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;

  let schools: any[];
  if (role === 'admin' || role === 'owner') {
    schools = db.prepare('SELECT * FROM schools WHERE is_active = 1 ORDER BY created_at DESC').all() as any[];
  } else if (role === 'director') {
    schools = db.prepare('SELECT * FROM schools WHERE owner_id = ? AND is_active = 1').all(userId) as any[];
  } else {
    const school = db.prepare(`
      SELECT s.* FROM schools s
      JOIN classes c ON c.school_id = s.id
      JOIN student_classes sc ON sc.class_id = c.id
      WHERE sc.student_id = ? AND s.is_active = 1
      LIMIT 1
    `).get(userId) as any;
    schools = school ? [school] : [];
  }

  res.json({ schools });
});

// GET /api/schools/:id
router.get('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const schoolId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  let school: any;
  if (role === 'admin' || role === 'owner') {
    school = db.prepare('SELECT * FROM schools WHERE id = ? AND is_active = 1').get(schoolId);
  } else if (role === 'director') {
    school = db.prepare('SELECT * FROM schools WHERE id = ? AND owner_id = ? AND is_active = 1').get(schoolId, userId);
  } else {
    school = db.prepare(`
      SELECT s.* FROM schools s
      JOIN classes c ON c.school_id = s.id
      JOIN student_classes sc ON sc.class_id = c.id
      WHERE s.id = ? AND sc.student_id = ? AND s.is_active = 1
    `).get(schoolId, userId);
  }

  if (!school) {
    return res.status(404).json({ error: 'Школа не найдена' });
  }

  res.json({ school });
});

// POST /api/schools — создать школу (admin, owner)
router.post('/', authMiddleware, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const parse = schoolSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: parse.error.errors[0].message });
  }

  const { name, address, phone, email } = parse.data;
  const ownerId = req.user!.role === 'owner' ? req.user!.id : req.body.owner_id;

  if (!ownerId) {
    return res.status(400).json({ error: 'owner_id обязателен для админа' });
  }

  const result = db.prepare(`
    INSERT INTO schools (name, owner_id, address, phone, email)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, ownerId, address || null, phone || null, email || null);

  const school = db.prepare('SELECT * FROM schools WHERE id = ?').get(result.lastInsertRowid) as any;
  res.status(201).json({ school });
});

// PATCH /api/schools/:id — обновить школу
router.patch('/:id', authMiddleware, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const schoolId = parseInt(req.params.id, 10);
  const { name, address, phone, email, is_active } = req.body;

  const school = db.prepare('SELECT * FROM schools WHERE id = ?').get(schoolId) as any;
  if (!school) {
    return res.status(404).json({ error: 'Школа не найдена' });
  }

  if (req.user!.role === 'owner' && school.owner_id !== req.user!.id) {
    return res.status(403).json({ error: 'Нельзя редактировать чужую школу' });
  }

  db.prepare(`
    UPDATE schools SET name = ?, address = ?, phone = ?, email = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    name !== undefined ? name : school.name,
    address !== undefined ? address : school.address,
    phone !== undefined ? phone : school.phone,
    email !== undefined ? email : school.email,
    is_active !== undefined ? is_active : school.is_active,
    schoolId
  );

  const updated = db.prepare('SELECT * FROM schools WHERE id = ?').get(schoolId) as any;
  res.json({ school: updated });
});

// DELETE /api/schools/:id — удалить школу (admin only)
router.delete('/:id', authMiddleware, requireRole('admin'), (req: AuthRequest, res: Response) => {
  const schoolId = parseInt(req.params.id, 10);

  const school = db.prepare('SELECT * FROM schools WHERE id = ?').get(schoolId) as any;
  if (!school) {
    return res.status(404).json({ error: 'Школа не найдена' });
  }

  db.prepare('UPDATE schools SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(schoolId);
  res.json({ message: 'Школа удалена' });
});

// GET /api/schools/:id/stats — статистика школы
router.get('/:id/stats', authMiddleware, (req: AuthRequest, res: Response) => {
  const schoolId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  let school: any;
  if (role === 'admin' || role === 'owner') {
    school = db.prepare('SELECT * FROM schools WHERE id = ? AND is_active = 1').get(schoolId);
  } else if (role === 'director') {
    school = db.prepare('SELECT * FROM schools WHERE id = ? AND owner_id = ? AND is_active = 1').get(schoolId, userId);
  } else {
    school = db.prepare(`
      SELECT s.* FROM schools s
      JOIN classes c ON c.school_id = s.id
      JOIN student_classes sc ON sc.class_id = c.id
      WHERE s.id = ? AND sc.student_id = ? AND s.is_active = 1
    `).get(schoolId, userId);
  }

  if (!school) {
    return res.status(404).json({ error: 'Школа не найдена' });
  }

  const classes = db.prepare('SELECT COUNT(*) as count FROM classes WHERE school_id = ? AND is_active = 1').get(schoolId) as { count: number };
  const students = db.prepare(`
    SELECT COUNT(*) as count FROM student_classes sc
    JOIN classes c ON sc.class_id = c.id
    WHERE c.school_id = ?
  `).get(schoolId) as { count: number };
  const teachers = db.prepare(`
    SELECT COUNT(DISTINCT teacher_id) as count FROM teacher_classes tc
    JOIN classes c ON tc.class_id = c.id
    WHERE c.school_id = ?
  `).get(schoolId) as { count: number };

  res.json({
    stats: {
      classes: classes.count,
      students: students.count,
      teachers: teachers.count,
    },
  });
});

export default router;
