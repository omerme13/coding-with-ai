import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import './db';
import { seedIfEmpty } from './seed';
import sitesRouter from './routes/sites';
import deviceRoutes from './routes/deviceRoutes';
import alertsRouter from './routes/alerts';

seedIfEmpty();

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});
app.use('/api/sites', sitesRouter);
app.use('/api/devices', deviceRoutes);
app.use('/api/alerts', alertsRouter);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
