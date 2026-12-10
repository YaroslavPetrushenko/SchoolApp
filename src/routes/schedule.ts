import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';

const router = Router();

// Helper: determine current week type
function getCurrentWeekType(): 'numerator' | 'denominator' {
  const now = new Date();
  const year = now.getFullYear();
  const sept1 = new Date(year, 8, 1);
  const academicStart = now < sept1 ? new Date(year - 1, 8, 1) : sept1;
  const diffTime = now.getTime() - academicStart.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const weekNumber = Math.floor(diffDays / 7) + 1;
  return weekNumber % 2 === 1 ? 'numerator' : 'denominator';
}

// GET /api/schedule — список с разграничением доступа
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const { class_id, week_type } = req.query;
  const userId = req.user!.id;
  const role = req.user!.role;

  let classId: number;
  if (class_id) {
    classId = parseInt(class_id as string, 10);
  } else if (role === 'student') {
    const studentClass = db.prepare('SELECT class_id FROM student_classes WHERE student_id = ?').get(userId) as { class_id: number } | null;
    if (!studentClass) {
      return res.json({ schedule: [], current_week: getCurrentWeekType() });
    }
    classId = studentClass.class_id;
  } else if (role === 'teacher') {
    const teacherClass = db.prepare('SELECT class_id FROM teacher_classes WHERE teacher_id = ? LIMIT 1').get(userId) as { class_id: number } | null;
    if (!teacherClass) {
      return res.json({ schedule: [], current_week: getCurrentWeekType() });
    }
    classId = teacherClass.class_id;
  } else if (role === 'parent') {
    const parentStudent = db.prepare('SELECT student_id FROM parent_students WHERE parent_id = ? LIMIT 1').get(userId) as { student_id: number } | null;
    if (!parentStudent) {
      return res.json({ schedule: [], current_week: getCurrentWeekType() });
    }
    const studentClass = db.prepare('SELECT class_id FROM student_classes WHERE student_id = ?').get(parentStudent.student_id) as { class_id: number } | null;
    if (!studentClass) {
      return res.json({ schedule: [], current_week: getCurrentWeekType() });
    }
    classId = studentClass.class_id;
  } else {
    // admin и owner без class_id — возвращаем расписание всех классов
    const allClasses = db.prepare('SELECT id FROM classes WHERE is_active = 1').all() as { id: number }[];
    if (allClasses.length === 0) {
      return res.json({ class_id: null, current_week: getCurrentWeekType(), schedule: [] });
    }
    classId = allClasses[0].id;
  }

  // Access control
  if (role === 'student') {
    const access = db.prepare('SELECT 1 FROM student_classes WHERE student_id = ? AND class_id = ?').get(userId, classId);
    if (!access) return res.status(403).json({ error: 'Нет доступа к этому классу' });
  } else if (role === 'teacher') {
    const access = db.prepare('SELECT 1 FROM teacher_classes WHERE teacher_id = ? AND class_id = ?').get(userId, classId);
    if (!access) return res.status(403).json({ error: 'Нет доступа к этому классу' });
  } else if (role === 'parent') {
    const access = db.prepare('SELECT 1 FROM parent_students ps JOIN student_classes sc ON ps.student_id = sc.student_id WHERE ps.parent_id = ? AND sc.class_id = ?').get(userId, classId);
    if (!access) return res.status(403).json({ error: 'Нет доступа к этому классу' });
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as { id: number } | null;
    if (!school) return res.status(403).json({ error: 'Нет доступа' });
    const classInfo = db.prepare('SELECT school_id FROM classes WHERE id = ?').get(classId) as { school_id: number } | null;
    if (!classInfo || classInfo.school_id !== school.id) return res.status(403).json({ error: 'Нет доступа к классу' });
  }

  let schedule: any[];
  if (week_type) {
    schedule = db.prepare(`
      SELECT s.*, sub.name as subject_name, u.full_name as teacher_name
      FROM schedule s
      JOIN subjects sub ON s.subject_id = sub.id
      LEFT JOIN users u ON s.teacher_id = u.id
      WHERE s.class_id = ? AND s.week_type = ?
      ORDER BY s.day_of_week, s.lesson_number
    `).all(classId, week_type) as any[];
  } else {
    const currentWeek = getCurrentWeekType();
    schedule = db.prepare(`
      SELECT s.*, sub.name as subject_name, u.full_name as teacher_name
      FROM schedule s
      JOIN subjects sub ON s.subject_id = sub.id
      LEFT JOIN users u ON s.teacher_id = u.id
      WHERE s.class_id = ? AND s.week_type = ?
      ORDER BY s.day_of_week, s.lesson_number
    `).all(classId, currentWeek) as any[];
  }

  res.json({
    class_id: classId,
    current_week: getCurrentWeekType(),
    schedule,
  });
});

// GET /api/schedule/current-week
router.get('/current-week', authMiddleware, (_req: AuthRequest, res: Response) => {
  res.json({ current_week: getCurrentWeekType() });
});

// GET /api/schedule/current-week/:classId
router.get('/current-week/:classId', authMiddleware, (req: AuthRequest, res: Response) => {
  const classId = parseInt(req.params.classId, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  // Access control
  if (role === 'student') {
    const access = db.prepare('SELECT 1 FROM student_classes WHERE student_id = ? AND class_id = ?').get(userId, classId);
    if (!access) return res.status(403).json({ error: 'Нет доступа к этому классу' });
  } else if (role === 'teacher') {
    const access = db.prepare('SELECT 1 FROM teacher_classes WHERE teacher_id = ? AND class_id = ?').get(userId, classId);
    if (!access) return res.status(403).json({ error: 'Нет доступа к этому классу' });
  } else if (role === 'parent') {
    const access = db.prepare('SELECT 1 FROM parent_students ps JOIN student_classes sc ON ps.student_id = sc.student_id WHERE ps.parent_id = ? AND sc.class_id = ?').get(userId, classId);
    if (!access) return res.status(403).json({ error: 'Нет доступа к этому классу' });
  } else if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as { id: number } | null;
    if (!school) return res.status(403).json({ error: 'Нет доступа' });
    const classInfo = db.prepare('SELECT school_id FROM classes WHERE id = ?').get(classId) as { school_id: number } | null;
    if (!classInfo || classInfo.school_id !== school.id) return res.status(403).json({ error: 'Нет доступа к классу' });
  }

  const currentWeek = getCurrentWeekType();
  const schedule = db.prepare(`
    SELECT s.*, sub.name as subject_name, u.full_name as teacher_name
    FROM schedule s
    JOIN subjects sub ON s.subject_id = sub.id
    LEFT JOIN users u ON s.teacher_id = u.id
    WHERE s.class_id = ? AND s.week_type = ?
    ORDER BY s.day_of_week, s.lesson_number
  `).all(classId, currentWeek) as any[];

  // Group by day
  const days: Record<number, any[]> = {};
  for (const s of schedule as any[]) {
    if (!days[s.day_of_week]) days[s.day_of_week] = [];
    days[s.day_of_week].push(s);
  }

  res.json({
    class_id: classId,
    current_week: currentWeek,
    week_label: currentWeek === 'numerator' ? 'Числитель' : 'Знаменатель',
    days,
  });
});

// GET /api/schedule/bell-times/:schoolId
router.get('/bell-times/:schoolId', authMiddleware, (req: AuthRequest, res: Response) => {
  const schoolId = parseInt(req.params.schoolId, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as { id: number } | null;
    if (!school || school.id !== schoolId) {
      return res.status(403).json({ error: 'Нет доступа к этой школе' });
    }
  } else if (role === 'student') {
    const studentClass = db.prepare('SELECT class_id FROM student_classes WHERE student_id = ?').get(userId) as any;
    if (!studentClass) return res.status(403).json({ error: 'Нет доступа' });
    const classInfo = db.prepare('SELECT school_id FROM classes WHERE id = ?').get(studentClass.class_id) as { school_id: number } | null;
    if (!classInfo || classInfo.school_id !== schoolId) return res.status(403).json({ error: 'Нет доступа' });
  } else if (role === 'parent') {
    const studentClass = db.prepare(`
      SELECT c.school_id FROM parent_students ps
      JOIN student_classes sc ON ps.student_id = sc.student_id
      JOIN classes c ON sc.class_id = c.id
      WHERE ps.parent_id = ? AND c.school_id = ?
      LIMIT 1
    `).get(userId, schoolId);
    if (!studentClass) return res.status(403).json({ error: 'Нет доступа' });
  } else if (role === 'teacher') {
    const teacherClass = db.prepare(`
      SELECT c.school_id FROM teacher_classes tc
      JOIN classes c ON tc.class_id = c.id
      WHERE tc.teacher_id = ? AND c.school_id = ?
      LIMIT 1
    `).get(userId, schoolId);
    if (!teacherClass) return res.status(403).json({ error: 'Нет доступа' });
  }

  const school = db.prepare('SELECT bell_schedule FROM schools WHERE id = ?').get(schoolId) as any;
  if (!school) {
    return res.status(404).json({ error: 'Школа не найдена' });
  }

  const bellSchedule = school.bell_schedule ? JSON.parse(school.bell_schedule) : [];
  res.json({ school_id: schoolId, bell_schedule: bellSchedule });
});

// POST /api/schedule — создать/обновить запись
router.post('/', authMiddleware, requireRole('director', 'admin', 'owner', 'teacher'), (req: AuthRequest, res: Response) => {
  const { class_id, subject_id, teacher_id, week_type, day_of_week, lesson_number, room } = req.body;
  const userId = req.user!.id;
  const role = req.user!.role;

  if (!class_id || !subject_id || !week_type || !day_of_week || !lesson_number) {
    return res.status(400).json({ error: 'Все поля обязательны' });
  }

  if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as any;
    if (!school) return res.status(403).json({ error: 'Нет доступа' });
    const classInfo = db.prepare('SELECT school_id FROM classes WHERE id = ?').get(class_id) as { school_id: number } | null;
    if (!classInfo || classInfo.school_id !== school.id) return res.status(403).json({ error: 'Нет доступа к классу' });
  } else if (role === 'teacher') {
    const teaches = db.prepare('SELECT 1 FROM teacher_classes WHERE teacher_id = ? AND class_id = ? AND subject_id = ?').get(userId, class_id, subject_id);
    if (!teaches) return res.status(403).json({ error: 'Вы не ведете этот предмет в этом классе' });
  }

  const existing = db.prepare('SELECT id FROM schedule WHERE class_id = ? AND week_type = ? AND day_of_week = ? AND lesson_number = ?').get(class_id, week_type, day_of_week, lesson_number) as { id: number } | null;

  if (existing) {
    db.prepare(`UPDATE schedule SET subject_id = ?, teacher_id = ?, room = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(subject_id, teacher_id || null, room || null, existing.id);
    const updated = db.prepare('SELECT * FROM schedule WHERE id = ?').get(existing.id);
    res.json({ schedule: updated, action: 'updated' });
  } else {
    const result = db.prepare(`INSERT INTO schedule (class_id, subject_id, teacher_id, week_type, day_of_week, lesson_number, room) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(class_id, subject_id, teacher_id || null, week_type, day_of_week, lesson_number, room || null);
    const created = db.prepare('SELECT * FROM schedule WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ schedule: created, action: 'created' });
  }
});

// PATCH /api/schedule/:id — отмена урока / замена учителя
router.patch('/:id', authMiddleware, requireRole('teacher', 'director', 'admin', 'owner'), (req: AuthRequest, res: Response) => {
  const scheduleId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;
  const { is_cancelled, cancelled_reason, teacher_id, room } = req.body;

  const schedule = db.prepare('SELECT * FROM schedule WHERE id = ?').get(scheduleId) as { id: number; class_id: number; teacher_id: number; is_cancelled: number; cancelled_reason: string | null; room: string | null } | null;
  if (!schedule) {
    return res.status(404).json({ error: 'Запись расписания не найдена' });
  }

  if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as { id: number } | null;
    if (!school) return res.status(403).json({ error: 'Нет доступа' });
    const classInfo = db.prepare('SELECT school_id FROM classes WHERE id = ?').get(schedule.class_id) as { school_id: number } | null;
    if (!classInfo || classInfo.school_id !== school.id) return res.status(403).json({ error: 'Нет доступа к классу' });
  } else if (role === 'teacher') {
    if (schedule.teacher_id !== userId) {
      return res.status(403).json({ error: 'Можно редактировать только свои уроки' });
    }
  }

  db.prepare(`UPDATE schedule SET is_cancelled = ?, cancelled_reason = ?, teacher_id = ?, room = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(
    is_cancelled !== undefined ? is_cancelled : schedule.is_cancelled,
    cancelled_reason !== undefined ? cancelled_reason : schedule.cancelled_reason,
    teacher_id !== undefined ? teacher_id : schedule.teacher_id,
    room !== undefined ? room : schedule.room,
    scheduleId
  );

  const updated = db.prepare('SELECT * FROM schedule WHERE id = ?').get(scheduleId);
  res.json({ schedule: updated });
});

// DELETE /api/schedule/:id — удалить запись
router.delete('/:id', authMiddleware, requireRole('director', 'admin', 'owner'), (req: AuthRequest, res: Response) => {
  const scheduleId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  const schedule = db.prepare('SELECT * FROM schedule WHERE id = ?').get(scheduleId) as { id: number; class_id: number } | null;
  if (!schedule) {
    return res.status(404).json({ error: 'Запись расписания не найдена' });
  }

  if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId) as { id: number } | null;
    if (!school) return res.status(403).json({ error: 'Нет доступа' });
    const classInfo = db.prepare('SELECT school_id FROM classes WHERE id = ?').get(schedule.class_id) as { school_id: number } | null;
    if (!classInfo || classInfo.school_id !== school.id) return res.status(403).json({ error: 'Нет доступа к классу' });
  }

  db.prepare('DELETE FROM schedule WHERE id = ?').run(scheduleId);
  res.json({ message: 'Запись расписания удалена' });
});

export default router;
