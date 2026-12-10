import Database from 'better-sqlite3';

const db = new Database('schoolapp.db');
db.prepare('INSERT INTO teacher_classes (teacher_id, class_id, subject_id) VALUES (?, ?, ?)').run(11, 1, 17);
console.log('Teacher class added');
db.close();