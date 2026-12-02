import { Router } from "express";
import { db } from "../db";
import { toCamel, notFound, isUniqueViolation } from "../helpers";
import { requirePositiveInt, validateNewDevice } from "../validation";
import {
  ERROR_DUPLICATE_DEVICE,
  HTTP_CONFLICT,
  HTTP_CREATED,
} from "../constants";
import type { DeviceRow } from "../types";

const router = Router();

router.get("/", (req, res) => {
  let rows: DeviceRow[];
  if (req.query.siteId !== undefined) {
    const siteId = requirePositiveInt(req.query.siteId, "siteId");
    rows = db
      .prepare("SELECT * FROM devices WHERE site_id = ? ORDER BY name")
      .all(siteId) as unknown as DeviceRow[];
  } else {
    rows = db
      .prepare("SELECT * FROM devices ORDER BY name")
      .all() as unknown as DeviceRow[];
  }
  res.json(rows.map(toCamel));
});

router.get("/:id", (req, res) => {
  const id = requirePositiveInt(req.params.id, "id");
  const row = db.prepare("SELECT * FROM devices WHERE id = ?").get(id) as
    DeviceRow | undefined;
  if (!row) return notFound(res, "Device");
  res.json(toCamel(row));
});

// POST /api/devices  { name, type, siteId, status? }
// 400 invalid body (ValidationError, handled in index.ts), 404 unknown site, 409 duplicate name in the site
router.post("/", (req, res) => {
  const input = validateNewDevice(req.body);

  const site = db
    .prepare("SELECT id FROM sites WHERE id = ?")
    .get(input.siteId);
  if (!site) return notFound(res, "Site");

  try {
    const result = db
      .prepare(
        "INSERT INTO devices (site_id, name, type, status) VALUES (?, ?, ?, ?)",
      )
      .run(input.siteId, input.name, input.type, input.status);
    const row = db
      .prepare("SELECT * FROM devices WHERE id = ?")
      .get(Number(result.lastInsertRowid)) as unknown as DeviceRow;
    res.status(HTTP_CREATED).json(toCamel(row));
  } catch (err) {
    // The unique index on (site_id, name) is the source of truth, so this is race-safe.
    if (isUniqueViolation(err)) {
      res.status(HTTP_CONFLICT).json({ error: ERROR_DUPLICATE_DEVICE });
      return;
    }
    throw err;
  }
});

export default router;
