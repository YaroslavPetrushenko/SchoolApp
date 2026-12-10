import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { z } from 'zod';

const homeworkSchema = z.object({
  class_id: z.number().int().positive(),
  subject_id: z.number().int().positive(),
  title: z.string().min(1, 'Название обязательно'),
  description: z.string().optional(),
  deadline: z.string().datetime().optional(),
});

const router = Router();

// GET /api/homework — список с разграничением доступа по ролям
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;
  const { class_id, subject_id, teacher_id } = req.query;

  let query = `
    SELECT h.*, c.name as class_name, c.grade, c.letter,
           sub.name as subject_name, u.full_name as teacher_name
    FROM homework h
    JOIN classes c ON h.class_id = c.id
    JOIN subjects sub ON h.subject_id = sub.id
    JOIN users u ON h.teacher_id = u.id
  `;
  const params: any[] = [];
  const conditions: string[] = [];

  if (role === 'teacher') {
    conditions.push('h.teacher_id = ?');
    params.push(userId);
  } else if (role === 'student') {
    conditions.push('h.class_id IN (SELECT class_id FROM student_classes WHERE student_id = ?)');
    params.push(userId);
  } else if (role === 'parent') {
    conditions.push('h.class_id IN (SELECT sc.class_id FROM parent_students ps JOIN student_classes sc ON ps.student_id = sc.student_id WHERE ps.parent_id = ?)');
    params.push(userId);
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId);
    if (school) {
      conditions.push('c.school_id = ?');
      params.push((school as { id: number }).id);
    } else {
      return res.json({ homework: [] });
    }
  } else if (role === 'owner' || role === 'admin') {
    // Can see all homework
  } else {
    conditions.push('1 = 0');
  }

  if (class_id) {
    conditions.push('h.class_id = ?');
    params.push(parseInt(class_id as string, 10));
  }
  if (subject_id) {
    conditions.push('h.subject_id = ?');
    params.push(parseInt(subject_id as string, 10));
  }
  if (teacher_id) {
    conditions.push('h.teacher_id = ?');
    params.push(parseInt(teacher_id as string, 10));
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY h.created_at DESC';
  const homework = db.prepare(query).all(...params);
  res.json({ homework });
});

// POST /api/homework — создать ДЗ (учитель)
router.post('/', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const parse = homeworkSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: parse.error.errors[0].message });
  }

  const { class_id, subject_id, title, description, deadline } = parse.data;
  const teacher_id = req.user!.id;

  // Check teacher teaches this subject in this class
  const teaches = db.prepare(`
    SELECT 1 FROM teacher_classes 
    WHERE teacher_id = ? AND class_id = ? AND subject_id = ?
  `).get(teacher_id, class_id, subject_id);

  if (!teaches) {
    return res.status(403).json({ error: 'Вы не ведете этот предмет в этом классе' });
  }

  const result = db.prepare(`
    INSERT INTO homework (class_id, subject_id, teacher_id, title, description, deadline)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(class_id, subject_id, teacher_id, title, description || null, deadline || null);

  const homework = db.prepare(`
    SELECT h.*, c.name as class_name, sub.name as subject_name, u.full_name as teacher_name
    FROM homework h
    JOIN classes c ON h.class_id = c.id
    JOIN subjects sub ON h.subject_id = sub.id
    JOIN users u ON h.teacher_id = u.id
    WHERE h.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({ homework });
});

// GET /api/homework/:id/submissions — сдачи (учитель)
router.get('/:id/submissions', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const homeworkId = parseInt(req.params.id, 10);
  const teacher_id = req.user!.id;

  // Check teacher owns this homework
  const homework = db.prepare('SELECT teacher_id FROM homework WHERE id = ?').get(homeworkId);
  if (!homework) {
    return res.status(404).json({ error: 'Домашнее задание не найдено' });
  }
  if ((homework as any).teacher_id !== teacher_id) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  const submissions = db.prepare(`
    SELECT hs.*, u.full_name as student_name, u.email as student_email
    FROM homework_submissions hs
    JOIN users u ON hs.student_id = u.id
    WHERE hs.homework_id = ?
    ORDER BY hs.submitted_at DESC
  `).all(homeworkId);

  res.json({ submissions });
});

// POST /api/homework/:id/submit — сдать ДЗ (ученик)
router.post('/:id/submit', authMiddleware, requireRole('student'), (req: AuthRequest, res: Response) => {
  const homeworkId = parseInt(req.params.id, 10);
  const student_id = req.user!.id;
  const { file_url, comment } = req.body;

  const homework = db.prepare('SELECT id, class_id FROM homework WHERE id = ?').get(homeworkId);
  if (!homework) {
    return res.status(404).json({ error: 'Домашнее задание не найдено' });
  }

  // Check student is in this class
  const inClass = db.prepare('SELECT 1 FROM student_classes WHERE student_id = ? AND class_id = ?').get(student_id, (homework as any).class_id);
  if (!inClass) {
    return res.status(403).json({ error: 'Вы не состоите в этом классе' });
  }

  const result = db.prepare(`
    INSERT INTO homework_submissions (homework_id, student_id, file_url, comment)
    VALUES (?, ?, ?, ?)
  `).run(homeworkId, student_id, file_url || null, comment || null);

  const submission = db.prepare(`
    SELECT hs.*, u.full_name as student_name
    FROM homework_submissions hs
    JOIN users u ON hs.student_id = u.id
    WHERE hs.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({ submission });
});

// PATCH /api/homework/:id — редактировать ДЗ (учитель)
router.patch('/:id', authMiddleware, requireRole('teacher'), (req: AuthRequest, res: Response) => {
  const homeworkId = parseInt(req.params.id, 10);
  const teacher_id = req.user!.id;
  const { title, description, deadline } = req.body;

  const homework = db.prepare('SELECT teacher_id FROM homework WHERE id = ?').get(homeworkId);
  if (!homework) {
    return res.status(404).json({ error: 'Домашнее задание не найдено' });
  }
  if ((homework as any).teacher_id !== teacher_id) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  db.prepare(`
    UPDATE homework SET title = COALESCE(?, title), description = COALESCE(?, description), 
                        deadline = COALESCE(?, deadline), updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(title, description, deadline, homeworkId);

  const updated = db.prepare(`
    SELECT h.*, c.name as class_name, sub.name as subject_name, u.full_name as teacher_name
    FROM homework h
    JOIN classes c ON h.class_id = c.id
    JOIN subjects sub ON h.subject_id = sub.id
    JOIN users u ON h.teacher_id = u.id
    WHERE h.id = ?
  `).get(homeworkId);

  res.json({ homework: updated });
});

// DELETE /api/homework/:id — удалить ДЗ (учитель, админ, владелец)
router.delete('/:id', authMiddleware, requireRole('teacher', 'admin', 'owner'), (req: AuthRequest, res: Response) => {
  const homeworkId = parseInt(req.params.id, 10);
  const { id: requesterId, role: requesterRole } = req.user!;

  const homework = db.prepare('SELECT teacher_id FROM homework WHERE id = ?').get(homeworkId);
  if (!homework) {
    return res.status(404).json({ error: 'Домашнее задание не найдено' });
  }

  // Учитель может удалять только своё ДЗ, админ и владелец — любое
  if (requesterRole === 'teacher' && (homework as any).teacher_id !== requesterId) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  db.prepare('DELETE FROM homework_submissions WHERE homework_id = ?').run(homeworkId);
  db.prepare('DELETE FROM homework WHERE id = ?').run(homeworkId);

  res.json({ message: 'Домашнее задание удалено' });
});

export default router;
