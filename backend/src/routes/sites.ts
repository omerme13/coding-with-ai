import { Router } from 'express';
import { db } from '../db';
import { toCamel, notFound } from '../helpers';
import type { SiteRow } from '../types';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM devices d WHERE d.site_id = s.id) AS device_count
       FROM sites s
       ORDER BY s.name`
    )
    .all() as unknown as SiteRow[];
  res.json(rows.map(toCamel));
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM sites WHERE id = ?').get(Number(req.params.id)) as SiteRow | undefined;
  if (!row) return notFound(res, 'Site');
  res.json(toCamel(row));
});

export default router;
