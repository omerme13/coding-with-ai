import { Router } from "express";
import { db } from "../db";
import { toCamel } from "../helpers";
import { validateAlertFilters } from "../validation";
import type { AlertFilters, AlertRow } from "../types";

const router = Router();

type SqlParam = string | number;

/** Escape LIKE wildcards so a search for "50%" or "a_b" matches those characters literally. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}

/** WHERE clause + params for the filters. Used by both the page query and the count query. */
function buildWhere(filters: AlertFilters): {
  clause: string;
  params: SqlParam[];
} {
  const where: string[] = [];
  const params: SqlParam[] = [];

  if (filters.siteId !== undefined) {
    where.push("d.site_id = ?");
    params.push(filters.siteId);
  }
  if (filters.severity !== undefined) {
    where.push("a.severity = ?");
    params.push(filters.severity);
  }
  if (filters.resolved !== undefined) {
    where.push(
      filters.resolved ? "a.resolved_at IS NOT NULL" : "a.resolved_at IS NULL",
    );
  }
  if (filters.search !== undefined) {
    where.push("a.message LIKE ? ESCAPE '\\'");
    params.push(`%${escapeLike(filters.search)}%`);
  }

  return { clause: where.length ? "WHERE " + where.join(" AND ") : "", params };
}

// GET /api/alerts?page=1&pageSize=20&site_id=1&severity=high&resolved=false&q=lens
// -> { alerts, total, page, pageSize }. Invalid params give 400 (ValidationError, handled in index.ts).
router.get("/", (req, res) => {
  const filters = validateAlertFilters(req.query);
  const { clause, params } = buildWhere(filters);

  const { total } = db
    .prepare(
      `SELECT COUNT(*) AS total FROM alerts a JOIN devices d ON d.id = a.device_id ${clause}`,
    )
    .get(...params) as { total: number };

  const offset = (filters.page - 1) * filters.pageSize;
  const rows = db
    .prepare(
      `SELECT a.*, d.name AS device_name, s.name AS site_name
       FROM alerts a
       JOIN devices d ON d.id = a.device_id
       JOIN sites s ON s.id = d.site_id
       ${clause}
       ORDER BY a.created_at DESC, a.id DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, filters.pageSize, offset) as unknown as AlertRow[];

  res.json({
    alerts: rows.map(toCamel),
    total,
    page: filters.page,
    pageSize: filters.pageSize,
  });
});

export default router;
