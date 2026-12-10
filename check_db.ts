import Database from 'better-sqlite3';
const db = new Database('schoolapp.db');
console.log('Users:', db.prepare('SELECT id, email, role FROM users').all());
console.log('Grades count:', db.prepare('SELECT COUNT(*) FROM grades').get());