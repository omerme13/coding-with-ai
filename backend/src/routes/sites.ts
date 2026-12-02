import { Router } from "express";
import { db } from "../db";
import { toCamel, notFound } from "../helpers";
import { SEVERITIES } from "../constants";
import { requirePositiveInt } from "../validation";
import type { Severity, SiteRow, SiteSummary, SiteSummaryRow } from "../types";

const router = Router();

/**
 * Open alerts per severity for each site: sites -> devices -> alerts, grouped by site and severity.
 * LEFT JOINs keep sites with no devices or no open alerts (they come back as one row with severity NULL).
 * `resolved_at IS NULL` is in the ON clause, not WHERE, so it doesn't drop those sites.
 */
export const SITE_SUMMARY_SQL = `
  SELECT s.id AS site_id, s.name AS site_name, a.severity AS severity, COUNT(a.id) AS open_count
  FROM sites s
  LEFT JOIN devices d ON d.site_id = s.id
  LEFT JOIN alerts a ON a.device_id = d.id AND a.resolved_at IS NULL
  GROUP BY s.id, a.severity
  ORDER BY s.name
`;

/** Fold the (site, severity) rows into one zero-filled object per site. */
function toSiteSummaries(rows: SiteSummaryRow[]): SiteSummary[] {
  const bySite = new Map<number, SiteSummary>();
  for (const row of rows) {
    let summary = bySite.get(row.site_id);
    if (!summary) {
      const open = Object.fromEntries(
        SEVERITIES.map((severity) => [severity, 0]),
      ) as Record<Severity, number>;
      summary = {
        siteId: row.site_id,
        siteName: row.site_name,
        open,
        totalOpen: 0,
      };
      bySite.set(row.site_id, summary);
    }
    if (row.severity !== null) {
      summary.open[row.severity] = row.open_count;
      summary.totalOpen += row.open_count;
    }
  }
  return [...bySite.values()];
}

router.get("/", (_req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM devices d WHERE d.site_id = s.id) AS device_count
       FROM sites s
       ORDER BY s.name`,
    )
    .all() as unknown as SiteRow[];
  res.json(rows.map(toCamel));
});

// Must be registered before '/:id', otherwise "summary" is read as an id.
router.get("/summary", (_req, res) => {
  const rows = db
    .prepare(SITE_SUMMARY_SQL)
    .all() as unknown as SiteSummaryRow[];
  res.json(toSiteSummaries(rows));
});

router.get("/:id", (req, res) => {
  const id = requirePositiveInt(req.params.id, "id");
  const row = db.prepare("SELECT * FROM sites WHERE id = ?").get(id) as
    SiteRow | undefined;
  if (!row) return notFound(res, "Site");
  res.json(toCamel(row));
});

export default router;
