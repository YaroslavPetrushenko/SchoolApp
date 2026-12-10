import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';
import { z } from 'zod';

const classSchema = z.object({
  school_id: z.number().int().positive(),
  name: z.string().min(1, 'Название класса обязательно'),
  grade: z.number().int().min(1).max(11),
  letter: z.string().min(1, 'Буква класса обязательна'),
  homeroom_teacher_id: z.number().int().positive().optional(),
});

const router = Router();

// GET /api/classes — список с разграничением доступа
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;
  const { school_id } = req.query;

  let classes: any[];
  if (role === 'admin' || role === 'owner') {
    if (school_id) {
      classes = db.prepare('SELECT c.*, s.name as school_name FROM classes c JOIN schools s ON c.school_id = s.id WHERE c.school_id = ? AND c.is_active = 1 ORDER BY c.grade, c.letter').all(parseInt(school_id as string, 10)) as any[];
    } else {
      classes = db.prepare('SELECT c.*, s.name as school_name FROM classes c JOIN schools s ON c.school_id = s.id WHERE c.is_active = 1 ORDER BY s.name, c.grade, c.letter').all() as any[];
    }
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as any;
    if (school) {
      classes = db.prepare('SELECT c.*, s.name as school_name FROM classes c JOIN schools s ON c.school_id = s.id WHERE c.school_id = ? AND c.is_active = 1 ORDER BY c.grade, c.letter').all(school.id) as any[];
    } else {
      classes = [];
    }
  } else if (role === 'teacher') {
    classes = db.prepare(`
      SELECT DISTINCT c.*, s.name as school_name FROM classes c
      JOIN schools s ON c.school_id = s.id
      JOIN teacher_classes tc ON c.id = tc.class_id
      WHERE tc.teacher_id = ? AND c.is_active = 1
      ORDER BY c.grade, c.letter
    `).all(userId) as any[];
  } else if (role === 'student') {
    classes = db.prepare(`
      SELECT c.*, s.name as school_name FROM classes c
      JOIN schools s ON c.school_id = s.id
      JOIN student_classes sc ON c.id = sc.class_id
      WHERE sc.student_id = ? AND c.is_active = 1
      ORDER BY c.grade, c.letter
    `).all(userId) as any[];
  } else if (role === 'parent') {
    classes = db.prepare(`
      SELECT DISTINCT c.*, s.name as school_name FROM classes c
      JOIN schools s ON c.school_id = s.id
      JOIN student_classes sc ON c.id = sc.class_id
      JOIN parent_students ps ON sc.student_id = ps.student_id
      WHERE ps.parent_id = ? AND c.is_active = 1
      ORDER BY c.grade, c.letter
    `).all(userId) as any[];
  } else {
    classes = [];
  }

  res.json({ classes });
});

// GET /api/classes/:id
router.get('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const classId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  let classInfo: any;
  if (role === 'admin' || role === 'owner') {
    classInfo = db.prepare('SELECT c.*, s.name as school_name FROM classes c JOIN schools s ON c.school_id = s.id WHERE c.id = ? AND c.is_active = 1').get(classId);
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as any;
    if (school) {
      classInfo = db.prepare('SELECT c.*, s.name as school_name FROM classes c JOIN schools s ON c.school_id = s.id WHERE c.id = ? AND c.school_id = ? AND c.is_active = 1').get(classId, school.id);
    }
  } else if (role === 'teacher') {
    classInfo = db.prepare(`
      SELECT c.*, s.name as school_name FROM classes c
      JOIN schools s ON c.school_id = s.id
      JOIN teacher_classes tc ON c.id = tc.class_id
      WHERE c.id = ? AND tc.teacher_id = ? AND c.is_active = 1
    `).get(classId, userId);
  } else if (role === 'student') {
    classInfo = db.prepare(`
      SELECT c.*, s.name as school_name FROM classes c
      JOIN schools s ON c.school_id = s.id
      JOIN student_classes sc ON c.id = sc.class_id
      WHERE c.id = ? AND sc.student_id = ? AND c.is_active = 1
    `).get(classId, userId);
  } else if (role === 'parent') {
    classInfo = db.prepare(`
      SELECT c.*, s.name as school_name FROM classes c
      JOIN schools s ON c.school_id = s.id
      JOIN student_classes sc ON c.id = sc.class_id
      JOIN parent_students ps ON sc.student_id = ps.student_id
      WHERE c.id = ? AND ps.parent_id = ? AND c.is_active = 1
    `).get(classId, userId);
  }

  if (!classInfo) {
    return res.status(404).json({ error: 'Класс не найден' });
  }

  res.json({ class: classInfo });
});

// POST /api/classes — создать класс
router.post('/', authMiddleware, requireRole('director', 'admin', 'owner'), (req: AuthRequest, res: Response) => {
  const parse = classSchema.safeParse(req.body);
  if (!parse.success) {
    return res.status(400).json({ error: parse.error.errors[0].message });
  }

  const { school_id, name, grade, letter, homeroom_teacher_id } = parse.data;

  if (req.user!.role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(req.user!.id) as any;
    if (!school || school.id !== school_id) {
      return res.status(403).json({ error: 'Нельзя создавать классы в чужой школе' });
    }
  }

  const existing = db.prepare('SELECT id FROM classes WHERE school_id = ? AND name = ? AND is_active = 1').get(school_id, name) as any;
  if (existing) {
    return res.status(409).json({ error: 'Класс с таким названием уже существует в этой школе' });
  }

  const result = db.prepare(`
    INSERT INTO classes (school_id, name, grade, letter, homeroom_teacher_id)
    VALUES (?, ?, ?, ?, ?)
  `).run(school_id, name, grade, letter, homeroom_teacher_id || null);

  const newClass = db.prepare('SELECT c.*, s.name as school_name FROM classes c JOIN schools s ON c.school_id = s.id WHERE c.id = ?').get(result.lastInsertRowid) as any;
  res.status(201).json({ class: newClass });
});

// PATCH /api/classes/:id — обновить класс
router.patch('/:id', authMiddleware, requireRole('director', 'admin', 'owner'), (req: AuthRequest, res: Response) => {
  const classId = parseInt(req.params.id, 10);
  const { name, grade, letter, homeroom_teacher_id, is_active } = req.body;

  const classInfo = db.prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!classInfo) {
    return res.status(404).json({ error: 'Класс не найден' });
  }

  if (req.user!.role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(req.user!.id) as any;
    if (!school || classInfo.school_id !== school.id) {
      return res.status(403).json({ error: 'Нельзя редактировать классы чужой школы' });
    }
  }

  db.prepare(`
    UPDATE classes SET name = ?, grade = ?, letter = ?, homeroom_teacher_id = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    name !== undefined ? name : classInfo.name,
    grade !== undefined ? grade : classInfo.grade,
    letter !== undefined ? letter : classInfo.letter,
    homeroom_teacher_id !== undefined ? homeroom_teacher_id : classInfo.homeroom_teacher_id,
    is_active !== undefined ? is_active : classInfo.is_active,
    classId
  );

  const updated = db.prepare('SELECT c.*, s.name as school_name FROM classes c JOIN schools s ON c.school_id = s.id WHERE c.id = ?').get(classId) as any;
  res.json({ class: updated });
});

// DELETE /api/classes/:id — удалить класс
router.delete('/:id', authMiddleware, requireRole('admin', 'owner'), (req: AuthRequest, res: Response) => {
  const classId = parseInt(req.params.id, 10);

  const classInfo = db.prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!classInfo) {
    return res.status(404).json({ error: 'Класс не найден' });
  }

  db.prepare('UPDATE classes SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(classId);
  res.json({ message: 'Класс удален' });
});

// GET /api/classes/:id/stats — статистика класса
router.get('/:id/stats', authMiddleware, (req: AuthRequest, res: Response) => {
  const classId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  let classInfo: any;
  if (role === 'admin' || role === 'owner') {
    classInfo = db.prepare('SELECT * FROM classes WHERE id = ? AND is_active = 1').get(classId);
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as any;
    if (school) {
      classInfo = db.prepare('SELECT * FROM classes WHERE id = ? AND school_id = ? AND is_active = 1').get(classId, school.id);
    }
  } else if (role === 'teacher') {
    classInfo = db.prepare(`
      SELECT c.* FROM classes c
      JOIN teacher_classes tc ON c.id = tc.class_id
      WHERE c.id = ? AND tc.teacher_id = ? AND c.is_active = 1
    `).get(classId, userId);
  } else if (role === 'student') {
    classInfo = db.prepare(`
      SELECT c.* FROM classes c
      JOIN student_classes sc ON c.id = sc.class_id
      WHERE c.id = ? AND sc.student_id = ? AND c.is_active = 1
    `).get(classId, userId);
  } else if (role === 'parent') {
    classInfo = db.prepare(`
      SELECT c.* FROM classes c
      JOIN student_classes sc ON c.id = sc.class_id
      JOIN parent_students ps ON sc.student_id = ps.student_id
      WHERE c.id = ? AND ps.parent_id = ? AND c.is_active = 1
    `).get(classId, userId);
  }

  if (!classInfo) {
    return res.status(404).json({ error: 'Класс не найден' });
  }

  const studentsCount = db.prepare('SELECT COUNT(*) as count FROM student_classes WHERE class_id = ?').get(classId) as { count: number };
  const teachersCount = db.prepare('SELECT COUNT(DISTINCT teacher_id) as count FROM teacher_classes WHERE class_id = ?').get(classId) as { count: number };

  res.json({
    stats: {
      students: studentsCount.count,
      teachers: teachersCount.count,
    },
  });
});

export default router;
