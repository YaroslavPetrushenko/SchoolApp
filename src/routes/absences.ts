// @ts-nocheck
import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';

const router = Router();

// Helper: check school access for director/teacher
function checkSchoolAccess(req: AuthRequest, schoolId: number) {
  if (req.user!.role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(req.user!.id);
    if (!school || school.id !== schoolId) {
      return false;
    }
    return true;
  }
  if (req.user!.role === 'teacher') {
    const link = db.prepare(`
      SELECT 1 FROM teacher_classes tc
      JOIN classes c ON tc.class_id = c.id
      WHERE tc.teacher_id = ? AND c.school_id = ?
      LIMIT 1
    `).get(req.user!.id, schoolId);
    if (!link) {
      return false;
    }
    return true;
  }
  return true;
}

// GET /api/absences — список отсутствий
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;
  const { student_id, reason, limit } = req.query;

  let query = `
    SELECT a.*, u.full_name as student_name, u2.full_name as parent_name,
           u3.full_name as confirmed_by_name, c.name as class_name, s.name as school_name
    FROM absences a
    JOIN users u ON a.student_id = u.id
    JOIN users u2 ON a.parent_id = u2.id
    JOIN classes c ON a.class_id = c.id
    JOIN schools s ON a.school_id = s.id
    LEFT JOIN users u3 ON a.confirmed_by = u3.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (role === 'parent') {
    query += ' AND a.parent_id = ?';
    params.push(userId);
  } else if (role === 'student') {
    query += ' AND a.student_id = ?';
    params.push(userId);
  } else if (role === 'teacher') {
    query += ` AND a.class_id IN (SELECT class_id FROM teacher_classes WHERE teacher_id = ?)`;
    params.push(userId);
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId);
    if (!school) {
      return res.json({ absences: [] });
    }
    query += ' AND a.school_id = ?';
    params.push(school.id);
  } else if (role === 'accountant' || role === 'owner' || role === 'admin') {
    // see all
  } else {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  if (student_id) {
    query += ' AND a.student_id = ?';
    params.push(parseInt(student_id as string, 10));
  }
  if (reason) {
    query += ' AND a.reason = ?';
    params.push(reason);
  }

  query += ' ORDER BY a.created_at DESC';

  if (limit) {
    query += ' LIMIT ?';
    params.push(parseInt(limit as string, 10));
  } else {
    query += ' LIMIT 100';
  }

  const absences = db.prepare(query).all(...params);
  res.json({ absences });
});

// POST /api/absences — создать отсутствие (родитель сообщает "ребёнок болеет")
router.post('/', authMiddleware, requireRole('parent'), (req: AuthRequest, res: Response) => {
  const { student_id, class_id, school_id, reason, start_date, end_date } = req.body;
  const parentId = req.user!.id;

  if (!student_id || !class_id || !school_id || !reason || !start_date) {
    return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
  }

  const validReasons = ['sick', 'family', 'other'];
  if (!validReasons.includes(reason)) {
    return res.status(400).json({ error: 'Неверная причина отсутствия' });
  }

  const link = db.prepare('SELECT id FROM parent_students WHERE parent_id = ? AND student_id = ?').get(parentId, student_id);
  if (!link) {
    return res.status(403).json({ error: 'Вы не являетесь родителем этого ученика' });
  }

  const classInfo = db.prepare('SELECT id, school_id FROM classes WHERE id = ?').get(class_id);
  if (!classInfo || classInfo.school_id !== school_id) {
    return res.status(400).json({ error: 'Класс не найден в этой школе' });
  }

  const result = db.prepare(`
    INSERT INTO absences (student_id, parent_id, class_id, school_id, reason, start_date, end_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(student_id, parentId, class_id, school_id, reason, start_date, end_date || null);

  const absence = db.prepare('SELECT * FROM absences WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ absence });
});

// PATCH /api/absences/:id/confirm — подтвердить отсутствие (учитель, директор)
router.patch('/:id/confirm', authMiddleware, requireRole('teacher', 'director'), (req: AuthRequest, res: Response) => {
  const absenceId = parseInt(req.params.id, 10);
  const { is_confirmed } = req.body;
  const userId = req.user!.id;

  const absence = db.prepare('SELECT * FROM absences WHERE id = ?').get(absenceId);
  if (!absence) {
    return res.status(404).json({ error: 'Отсутствие не найдено' });
  }

  if (!checkSchoolAccess(req, absence.school_id)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  if (req.user!.role === 'teacher') {
    const teaches = db.prepare('SELECT id FROM teacher_classes WHERE teacher_id = ? AND class_id = ?').get(userId, absence.class_id);
    if (!teaches) {
      return res.status(403).json({ error: 'Вы не ведете этот класс' });
    }
  }

  db.prepare('UPDATE absences SET is_confirmed = ?, confirmed_by = ?, confirmed_at = CURRENT_TIMESTAMP WHERE id = ?').run(
    is_confirmed ? 1 : 0, userId, absenceId
  );

  const updated = db.prepare('SELECT * FROM absences WHERE id = ?').get(absenceId);
  res.json({ absence: updated });
});

// GET /api/absences/student/:studentId — отсутствия конкретного ученика
router.get('/student/:studentId', authMiddleware, (req: AuthRequest, res: Response) => {
  const studentId = parseInt(req.params.studentId, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  if (role === 'parent') {
    const link = db.prepare('SELECT id FROM parent_students WHERE parent_id = ? AND student_id = ?').get(userId, studentId);
    if (!link) {
      return res.status(403).json({ error: 'Недостаточно прав' });
    }
  } else if (role === 'student' && studentId !== userId) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  const absences = db.prepare(`
    SELECT a.*, u.full_name as parent_name, c.name as class_name, s.name as school_name
    FROM absences a
    JOIN users u ON a.parent_id = u.id
    JOIN classes c ON a.class_id = c.id
    JOIN schools s ON a.school_id = s.id
    WHERE a.student_id = ?
    ORDER BY a.created_at DESC
  `).all(studentId);

  res.json({ absences });
});

// DELETE /api/absences/:id — удалить отсутствие (родитель своего, admin/owner)
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const absenceId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  const absence = db.prepare('SELECT * FROM absences WHERE id = ?').get(absenceId);
  if (!absence) {
    return res.status(404).json({ error: 'Отсутствие не найдено' });
  }

  if (role === 'parent' && absence.parent_id !== userId) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  if (role !== 'admin' && role !== 'owner' && role !== 'parent') {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  db.prepare('DELETE FROM absences WHERE id = ?').run(absenceId);
  res.json({ message: 'Отсутствие удалено' });
});

export default router;
