import { Router } from 'express';
import { db } from '../db';
import { toCamel, toInt } from '../helpers';
import type { AlertRow } from '../types';

const router = Router();

// GET /api/alerts?site_id=1&severity=high&resolved=false&limit=20
router.get('/', (req, res) => {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (req.query.site_id) {
    where.push('d.site_id = ?');
    params.push(Number(req.query.site_id));
  }
  if (req.query.severity) {
    where.push('a.severity = ?');
    params.push(String(req.query.severity));
  }
  if (req.query.resolved !== undefined) {
    const wantResolved = Boolean(req.query.resolved);
    where.push(wantResolved ? 'a.resolved_at IS NOT NULL' : 'a.resolved_at IS NULL');
  }

  const limit = toInt(req.query.limit, 50);

  const sql = `
    SELECT a.*, d.name AS device_name, s.name AS site_name
    FROM alerts a
    JOIN devices d ON d.id = a.device_id
    JOIN sites s ON s.id = d.site_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY a.created_at DESC
    LIMIT ?
  `;
  const rows = db.prepare(sql).all(...params, limit) as unknown as AlertRow[];
  res.json({ alerts: rows.map(toCamel) });
});

export default router;
