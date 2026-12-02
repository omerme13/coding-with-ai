import { Router } from 'express';
import { db } from '../db';
import { toCamel, notFound } from '../helpers';
import type { DeviceRow } from '../types';

const router = Router();

router.get('/', (req, res) => {
  const siteId = req.query.siteId;
  let rows: DeviceRow[];
  if (siteId) {
    rows = db
      .prepare('SELECT * FROM devices WHERE site_id = ? ORDER BY name')
      .all(Number(siteId)) as unknown as DeviceRow[];
  } else {
    rows = db.prepare('SELECT * FROM devices ORDER BY name').all() as unknown as DeviceRow[];
  }
  res.json(rows.map(toCamel));
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM devices WHERE id = ?').get(Number(req.params.id)) as DeviceRow | undefined;
  if (!row) return notFound(res, 'Device');
  res.json(toCamel(row));
});

export default router;
