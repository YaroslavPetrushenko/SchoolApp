import Database from 'better-sqlite3';

const db = new Database('schoolapp.db');
const subjects = db.prepare('SELECT * FROM subjects').all();
console.log('Subjects:', JSON.stringify(subjects, null, 2));
db.close();