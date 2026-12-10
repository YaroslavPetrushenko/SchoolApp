import Database from 'better-sqlite3';
const db = new Database('schoolapp.db');
const users = db.prepare('SELECT id, email, password_hash, role FROM users').all();
users.forEach(u => console.log(u.id, u.email, u.role, u.password_hash.substring(0, 20)));