import { Router, Response } from 'express';
import db from '../db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/subjects — список предметов с поиском (для выпадающего списка)
// Query: ?q=поиск (опционально, ищет по названию)
// Query: ?limit=20 (опционально, по умолчанию 50)
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  const { q, limit } = req.query;

  const limitNum = limit ? parseInt(limit as string, 10) : 50;
  const rows = db.prepare('SELECT id, name FROM subjects ORDER BY name').all() as { id: number; name: string }[];

  let result = rows;
  if (q) {
    const query = (q as string).toLowerCase();
    result = rows.filter(r => r.name.toLowerCase().includes(query));
  }

  res.json({ subjects: result.slice(0, limitNum) });
});

export default router;
