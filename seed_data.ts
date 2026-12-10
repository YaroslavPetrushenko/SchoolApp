import Database from 'better-sqlite3';

const db = new Database('schoolapp.db');

// Add student to class 9A (ignore if exists)
try {
  db.prepare('INSERT INTO student_classes (student_id, class_id) VALUES (?, ?)').run(5, 1);
} catch (e) { console.log('Student already in class'); }

// Add parent-student link (ignore if exists)
try {
  db.prepare('INSERT INTO parent_students (parent_id, student_id) VALUES (?, ?)').run(6, 5);
} catch (e) { console.log('Parent-student link already exists'); }

// Add teacher_classes - teacher teaches Algebra in class 9A
// First get Algebra subject id
const algebra = db.prepare("SELECT id FROM subjects WHERE name = 'Алгебра'").get();
if (algebra) {
  try {
    db.prepare('INSERT INTO teacher_classes (teacher_id, class_id, subject_id) VALUES (?, ?, ?)').run(4, 1, algebra.id);
    console.log('Teacher class added for Algebra');
  } catch (e) { console.log('Teacher class already exists'); }
} else {
  console.log('Algebra subject not found');
}

// Add a grade for the student
try {
  db.prepare('INSERT INTO grades (student_id, class_id, subject_id, teacher_id, value, comment) VALUES (?, ?, ?, ?, ?, ?)').run(5, 1, algebra?.id || 1, 4, 5, 'Отличный ответ на уроке');
  console.log('Grade added');
} catch (e) { console.log('Grade already exists'); }

// Add a schedule entry
try {
  db.prepare('INSERT INTO schedule (class_id, subject_id, teacher_id, week_type, day_of_week, lesson_number, room) VALUES (?, ?, ?, ?, ?, ?, ?)').run(1, algebra?.id || 1, 4, 'numerator', 1, 1, '301');
  console.log('Schedule added');
} catch (e) { console.log('Schedule already exists'); }

// Add homework
try {
  const hwResult = db.prepare('INSERT INTO homework (class_id, subject_id, teacher_id, title, description, deadline) VALUES (?, ?, ?, ?, ?, ?)').run(1, algebra?.id || 1, 4, 'ДЗ по алгебре', 'Решить задачи 1-5 на стр. 45', '2026-12-10 23:59:00');
  console.log('Homework added, id:', hwResult.lastInsertRowid);
} catch (e) { console.log('Homework already exists'); }

// Add payment for student
try {
  db.prepare('INSERT INTO payments (student_id, school_id, type, amount, description, due_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(5, 1, 'tuition', 15000, 'Оплата за обучение за декабрь', '2026-12-20 23:59:59', 'pending');
  console.log('Payment added');
} catch (e) { console.log('Payment already exists'); }

db.close();
console.log('All seed data added successfully');