import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import authRoutes from './routes/auth';
import usersRoutes from './routes/users';
import subjectsRoutes from './routes/subjects';
import schoolsRoutes from './routes/schools';
import classesRoutes from './routes/classes';
import chatRoutes from './routes/chat';
import gradesRoutes from './routes/grades';
import scheduleRoutes from './routes/schedule';
import homeworkRoutes from './routes/homework';
import notificationsRoutes from './routes/notifications';
import paymentsRoutes from './routes/payments';
import absencesRoutes from './routes/absences';

const app = express();

app.use(helmet());
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/subjects', subjectsRoutes);
app.use('/api/schools', schoolsRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/grades', gradesRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/absences', absencesRoutes);
app.use('/api/homework', homeworkRoutes);
app.use('/api/notifications', notificationsRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Маршрут не найден' });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

export default app;
