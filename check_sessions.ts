import Database from 'better-sqlite3';

const db = new Database('schoolapp.db');
const sessions = db.prepare('SELECT * FROM sessions').all();
console.log('Sessions:', JSON.stringify(sessions, null, 2));

const users = db.prepare('SELECT id, email, role FROM users').all();
console.log('Users:', JSON.stringify(users, null, 2));

db.close();