import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { z } from 'zod';

const gradeSchema = z.object({
  student_id: z.number().int().positive(),
  class_id: z.number().int().positive(),
  subject: z.string().min(1, 'Предмет обязателен'),
  value: z.number().int().min(2).max(5),
  comment: z.string().optional(),
  teacher_id: z.number().int().positive().optional(),
});

const router = Router();

// GET /api/grades — список с разграничением доступа
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;
  const { student_id, class_id, subject, date_from, date_to, limit } = req.query;

  let query = `
    SELECT g.*,
      u.full_name as student_name,
      c.name as class_name,
      c.grade,
      c.letter,
      s.name as school_name,
      t.full_name as teacher_name
    FROM grades g
    JOIN users u ON g.student_id = u.id
    JOIN classes c ON g.class_id = c.id
    JOIN schools s ON c.school_id = s.id
    LEFT JOIN users t ON g.teacher_id = t.id
  `;
  const params: any[] = [];
  const conditions: string[] = [];

  if (role === 'teacher') {
    conditions.push('g.teacher_id = ?');
    params.push(userId);
  } else if (role === 'student') {
    conditions.push('g.student_id = ?');
    params.push(userId);
  } else if (role === 'parent') {
    conditions.push('g.student_id IN (SELECT student_id FROM parent_students WHERE parent_id = ?)');
    params.push(userId);
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId);
    if (school) {
      conditions.push('c.school_id = ?');
      params.push((school as { id: number }).id);
    } else {
      return res.json({ grades: [] });
    }
  } else if (role === 'owner' || role === 'admin') {
    // Can see all grades
  }

  if (student_id) {
    conditions.push('g.student_id = ?');
    params.push(parseInt(student_id as string, 10));
  }
  if (class_id) {
    conditions.push('g.class_id = ?');
    params.push(parseInt(class_id as string, 10));
  }
  if (subject) {
    conditions.push('g.subject = ?');
    params.push(subject);
  }
  if (date_from) {
    conditions.push('date(g.created_at) >= date(?)');
    params.push(date_from);
  }
  if (date_to) {
    conditions.push('date(g.created_at) <= date(?)');
    params.push(date_to);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY g.created_at DESC';

  if (limit) {
    query += ' LIMIT ?';
    params.push(parseInt(limit as string, 10));
  } else {
    query += ' LIMIT 100';
  }

  const grades = db.prepare(query).all(...params);
  res.json({ grades });
});

// GET /api/grades/stats — статистика
router.get('/stats', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;

  let query = `
    SELECT AVG(g.value) as avg_grade,
           MIN(g.value) as min_grade,
           MAX(g.value) as max_grade,
           COUNT(*) as total_grades,
           COUNT(CASE WHEN g.value = 2 THEN 1 END) as count_2,
           COUNT(CASE WHEN g.value = 3 THEN 1 END) as count_3,
           COUNT(CASE WHEN g.value = 4 THEN 1 END) as count_4,
           COUNT(CASE WHEN g.value = 5 THEN 1 END) as count_5
    FROM grades g
    JOIN users u ON g.student_id = u.id
    JOIN classes c ON g.class_id = c.id
    JOIN schools s ON c.school_id = s.id
  `;
  const params: any[] = [];
  const conditions: string[] = [];

  if (role === 'teacher') {
    conditions.push('g.teacher_id = ?');
    params.push(userId);
  } else if (role === 'student') {
    conditions.push('g.student_id = ?');
    params.push(userId);
  } else if (role === 'parent') {
    conditions.push('g.student_id IN (SELECT student_id FROM parent_students WHERE parent_id = ?)');
    params.push(userId);
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId);
    if (school) {
      conditions.push('c.school_id = ?');
      params.push((school as { id: number }).id);
    } else {
      return res.json({ stats: [] });
    }
  } else if (role === 'owner' || role === 'admin') {
    // Can see all
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  const stats = db.prepare(query).all(...params);
  res.json({ stats });
});

// POST /api/grades — создать оценку (учитель)
router.post('/', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const parse = gradeSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: parse.error.errors[0].message });
  }

  const { student_id, class_id, subject, value, comment, teacher_id } = parse.data;
  const currentTeacherId = req.user!.id;

  // Check teacher teaches this subject in this class
  const teaches = db.prepare(`
    SELECT 1 FROM teacher_classes 
    WHERE teacher_id = ? AND class_id = ? AND subject = ?
  `).get(currentTeacherId, class_id, subject);

  if (!teaches) {
    return res.status(403).json({ error: 'Вы не ведете этот предмет в этом классе' });
  }

  // Check student is in this class
  const inClass = db.prepare('SELECT 1 FROM student_classes WHERE student_id = ? AND class_id = ?').get(student_id, class_id);
  if (!inClass) {
    return res.status(403).json({ error: 'Ученик не состоит в этом классе' });
  }

  const result = db.prepare(`
    INSERT INTO grades (student_id, class_id, subject, value, comment, teacher_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(student_id, class_id, subject, value, comment || null, teacher_id || currentTeacherId);

  const grade = db.prepare(`
    SELECT g.*, u.full_name as student_name, c.name as class_name, c.grade, c.letter, s.name as school_name, t.full_name as teacher_name
    FROM grades g
    JOIN users u ON g.student_id = u.id
    JOIN classes c ON g.class_id = c.id
    JOIN schools s ON c.school_id = s.id
    LEFT JOIN users t ON g.teacher_id = t.id
    WHERE g.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({ grade });
});

// PATCH /api/grades/:id — обновить оценку (учитель)
router.patch('/:id', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const gradeId = parseInt(req.params.id, 10);
  const teacher_id = req.user!.id;
  const { value, comment } = req.body;

  const grade = db.prepare('SELECT * FROM grades WHERE id = ?').get(gradeId) as any;
  if (!grade) {
    return res.status(404).json({ error: 'Оценка не найдена' });
  }
  if (grade.teacher_id !== teacher_id) {
    return res.status(403).json({ error: 'Можно редактировать только свои оценки' });
  }

  if (value !== undefined) {
    if (value < 2 || value > 5) {
      return res.status(400).json({ error: 'Оценка должна быть от 2 до 5' });
    }
    db.prepare('UPDATE grades SET value = ? WHERE id = ?').run(value, gradeId);
  }
  if (comment !== undefined) {
    db.prepare('UPDATE grades SET comment = ? WHERE id = ?').run(comment, gradeId);
  }

  const updated = db.prepare(`
    SELECT g.*, u.full_name as student_name, c.name as class_name, c.grade, c.letter, s.name as school_name, t.full_name as teacher_name
    FROM grades g
    JOIN users u ON g.student_id = u.id
    JOIN classes c ON g.class_id = c.id
    JOIN schools s ON c.school_id = s.id
    LEFT JOIN users t ON g.teacher_id = t.id
    WHERE g.id = ?
  `).get(gradeId);

  res.json({ grade: updated });
});

// DELETE /api/grades/:id — удалить оценку (учитель)
router.delete('/:id', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const gradeId = parseInt(req.params.id, 10);
  const teacher_id = req.user!.id;

  const grade = db.prepare('SELECT * FROM grades WHERE id = ?').get(gradeId);
  if (!grade) {
    return res.status(404).json({ error: 'Оценка не найдена' });
  }
  if ((grade as any).teacher_id !== teacher_id) {
    return res.status(403).json({ error: 'Можно удалять только свои оценки' });
  }

  db.prepare('DELETE FROM grades WHERE id = ?').run(gradeId);
  res.json({ message: 'Оценка удалена' });
});

export default router;
