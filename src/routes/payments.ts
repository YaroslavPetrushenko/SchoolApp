// @ts-nocheck
import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest, requireRole } from '../middleware/auth';

const router = Router();

// Helper: check school access for director
function checkSchoolAccess(req: AuthRequest, schoolId: number) {
  if (req.user!.role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(req.user!.id);
    if (!school || school.id !== schoolId) {
      return false;
    }
  }
  return true;
}

// GET /api/payments — список счетов
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const role = req.user!.role;
  const { status, type, student_id, limit } = req.query;

  let query = `
    SELECT p.*, u.full_name as student_name, u2.full_name as parent_name, s.name as school_name
    FROM payments p
    JOIN users u ON p.student_id = u.id
    JOIN users u2 ON p.parent_id = u2.id
    JOIN schools s ON p.school_id = s.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (role === 'parent') {
    query += ' AND p.parent_id = ?';
    params.push(userId);
  } else if (role === 'accountant' || role === 'director') {
    if (role === 'director') {
      const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId);
      if (!school) {
        return res.json({ payments: [] });
      }
      query += ' AND p.school_id = ?';
      params.push(school.id);
    }
  } else if (role === 'owner' || role === 'admin') {
    // see all
  } else {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  if (status) {
    query += ' AND p.status = ?';
    params.push(status);
  }
  if (type) {
    query += ' AND p.type = ?';
    params.push(type);
  }
  if (student_id) {
    query += ' AND p.student_id = ?';
    params.push(parseInt(student_id as string, 10));
  }

  query += ' ORDER BY p.created_at DESC';

  if (limit) {
    query += ' LIMIT ?';
    params.push(parseInt(limit as string, 10));
  } else {
    query += ' LIMIT 100';
  }

  const payments = db.prepare(query).all(...params);
  res.json({ payments });
});

// GET /api/payments/stats — статистика бухгалтерии
router.get('/stats', authMiddleware, requireRole('accountant', 'owner', 'director'), (req: AuthRequest, res: Response) => {
  const role = req.user!.role;
  const userId = req.user!.id;

  let schoolFilter = '';
  const params: any[] = [];

  if (role === 'director') {
    const school = db.prepare('SELECT id FROM schools WHERE owner_id = ?').get(userId);
    if (!school) {
      return res.json({
        total: 0, paid: 0, pending: 0, overdue: 0,
        total_amount: 0, paid_amount: 0,
      });
    }
    schoolFilter = ' AND p.school_id = ?';
    params.push(school.id);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM payments p WHERE 1=1${schoolFilter}`).get(...params);
  const paid = db.prepare(`SELECT COUNT(*) as count FROM payments p WHERE p.status = 'paid'${schoolFilter}`).get(...params);
  const pending = db.prepare(`SELECT COUNT(*) as count FROM payments p WHERE p.status = 'pending'${schoolFilter}`).get(...params);
  const overdue = db.prepare(`SELECT COUNT(*) as count FROM payments p WHERE p.status = 'overdue'${schoolFilter}`).get(...params);

  const totalAmount = db.prepare(`SELECT COALESCE(SUM(p.amount), 0) as sum FROM payments p WHERE 1=1${schoolFilter}`).get(...params);
  const paidAmount = db.prepare(`SELECT COALESCE(SUM(p.amount), 0) as sum FROM payments p WHERE p.status = 'paid'${schoolFilter}`).get(...params);

  res.json({
    total: total.count || 0,
    paid: paid.count || 0,
    pending: pending.count || 0,
    overdue: overdue.count || 0,
    total_amount: totalAmount.sum || 0,
    paid_amount: paidAmount.sum || 0,
  });
});

// GET /api/payments/:id — детали счета
router.get('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const paymentId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;

  const payment = db.prepare(`
    SELECT p.*, u.full_name as student_name, u2.full_name as parent_name, s.name as school_name
    FROM payments p
    JOIN users u ON p.student_id = u.id
    JOIN users u2 ON p.parent_id = u2.id
    JOIN schools s ON p.school_id = s.id
    WHERE p.id = ?
  `).get(paymentId);

  if (!payment) {
    return res.status(404).json({ error: 'Счет не найден' });
  }

  if (role === 'parent' && payment.parent_id !== userId) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  if ((role === 'director' || role === 'accountant') && !checkSchoolAccess(req, payment.school_id)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  const transactions = db.prepare('SELECT * FROM payment_transactions WHERE payment_id = ? ORDER BY created_at DESC').all(paymentId);
  res.json({ payment, transactions });
});

// POST /api/payments — создать счет (accountant, owner, director)
router.post('/', authMiddleware, requireRole('accountant', 'owner', 'director'), (req: AuthRequest, res: Response) => {
  const { student_id, parent_id, school_id, type, title, description, amount, due_date } = req.body;

  if (!student_id || !parent_id || !school_id || !type || !title || !amount || !due_date) {
    return res.status(400).json({ error: 'Все обязательные поля должны быть заполнены' });
  }

  const validTypes = ['tuition', 'meals', 'transport', 'other'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: 'Неверный тип счета' });
  }

  if (!checkSchoolAccess(req, school_id)) {
    return res.status(403).json({ error: 'Нельзя создавать счета в чужой школе' });
  }

  const result = db.prepare(`
    INSERT INTO payments (student_id, parent_id, school_id, type, title, description, amount, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(student_id, parent_id, school_id, type, title, description || null, amount, due_date);

  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ payment });
});

// PATCH /api/payments/:id/status — обновить статус счета (accountant, owner, director)
router.patch('/:id/status', authMiddleware, requireRole('accountant', 'owner', 'director'), (req: AuthRequest, res: Response) => {
  const paymentId = parseInt(req.params.id, 10);
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Статус обязателен' });
  }

  const validStatuses = ['pending', 'paid', 'overdue', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Неверный статус' });
  }

  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
  if (!payment) {
    return res.status(404).json({ error: 'Счет не найден' });
  }

  if (!checkSchoolAccess(req, payment.school_id)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  db.prepare('UPDATE payments SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, paymentId);
  const updated = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
  res.json({ payment: updated });
});

// POST /api/payments/:id/transaction — создать транзакцию оплаты (СБП и др.)
router.post('/:id/transaction', authMiddleware, (req: AuthRequest, res: Response) => {
  const paymentId = parseInt(req.params.id, 10);
  const userId = req.user!.id;
  const role = req.user!.role;
  const { amount, method, sbp_qr_code, sbp_transaction_id } = req.body;

  if (!amount || !method) {
    return res.status(400).json({ error: 'Сумма и способ оплаты обязательны' });
  }

  const validMethods = ['sbp', 'card', 'cash', 'transfer'];
  if (!validMethods.includes(method)) {
    return res.status(400).json({ error: 'Неверный способ оплаты' });
  }

  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
  if (!payment) {
    return res.status(404).json({ error: 'Счет не найден' });
  }

  if (role === 'parent' && payment.parent_id !== userId) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  if ((role === 'director' || role === 'accountant') && !checkSchoolAccess(req, payment.school_id)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  const result = db.prepare(`
    INSERT INTO payment_transactions (payment_id, amount, method, sbp_qr_code, sbp_transaction_id, status)
    VALUES (?, ?, ?, ?, ?, 'pending')
  `).run(paymentId, amount, method, sbp_qr_code || null, sbp_transaction_id || null);

  const transaction = db.prepare('SELECT * FROM payment_transactions WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ transaction });
});

// PATCH /api/payments/:id/transaction/:txId — обновить статус транзакции (accountant, owner, director)
router.patch('/:id/transaction/:txId', authMiddleware, requireRole('accountant', 'owner', 'director'), (req: AuthRequest, res: Response) => {
  const txId = parseInt(req.params.txId, 10);
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: 'Статус обязателен' });
  }

  const validStatuses = ['pending', 'completed', 'failed', 'expired'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Неверный статус' });
  }

  const tx = db.prepare('SELECT t.*, p.school_id FROM payment_transactions t JOIN payments p ON t.payment_id = p.id WHERE t.id = ?').get(txId);
  if (!tx) {
    return res.status(404).json({ error: 'Транзакция не найдена' });
  }

  if (!checkSchoolAccess(req, tx.school_id)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  if (status === 'completed') {
    db.prepare('UPDATE payment_transactions SET status = ?, paid_at = ? WHERE id = ?').run(status, new Date().toISOString(), txId);
    db.prepare('UPDATE payments SET status = \'paid\', updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(tx.payment_id);
  } else {
    db.prepare('UPDATE payment_transactions SET status = ? WHERE id = ?').run(status, txId);
  }

  const updated = db.prepare('SELECT * FROM payment_transactions WHERE id = ?').get(txId);
  res.json({ transaction: updated });
});

// DELETE /api/payments/:id — удалить счет (accountant, owner)
router.delete('/:id', authMiddleware, requireRole('accountant', 'owner'), (req: AuthRequest, res: Response) => {
  const paymentId = parseInt(req.params.id, 10);
  const role = req.user!.role;

  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId);
  if (!payment) {
    return res.status(404).json({ error: 'Счет не найден' });
  }

  if (role === 'accountant' && !checkSchoolAccess(req, payment.school_id)) {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }

  db.prepare('DELETE FROM payment_transactions WHERE payment_id = ?').run(paymentId);
  db.prepare('DELETE FROM payments WHERE id = ?').run(paymentId);
  res.json({ message: 'Счет удален' });
});

export default router;
