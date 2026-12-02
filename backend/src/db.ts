import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEVICE_TYPES, SEVERITIES } from "./constants";

/** ['a', 'b'] -> "'a', 'b'" for use inside a SQL IN (...) list. Values come from constants, not user input. */
const sqlList = (values: readonly string[]) =>
  values.map((v) => `'${v}'`).join(", ");

const dataDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../data",
);
fs.mkdirSync(dataDir, { recursive: true });

// TODO: read the database path from an env var instead of hardcoding it
export const db = new DatabaseSync(path.join(dataDir, "monitor.db"));

db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS sites (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    region     TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS devices (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    site_id    INTEGER NOT NULL REFERENCES sites(id),
    name       TEXT NOT NULL,
    type       TEXT NOT NULL CHECK (type IN (${sqlList(DEVICE_TYPES)})),
    status     TEXT NOT NULL DEFAULT 'online',
    last_seen  TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS alerts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id   INTEGER NOT NULL REFERENCES devices(id),
    severity    TEXT NOT NULL CHECK (severity IN (${sqlList(SEVERITIES)})),
    message     TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    resolved_at TEXT
  );

  -- A device name is unique within its site, ignoring case ("cam-1" and "CAM-1" conflict).
  -- CREATE INDEX IF NOT EXISTS also applies this to databases created before the index existed.
  CREATE UNIQUE INDEX IF NOT EXISTS ux_devices_site_name ON devices (site_id, name COLLATE NOCASE);

  -- Support GET /api/sites/summary (sites -> devices -> open alerts, grouped by site and severity).
  -- The site -> devices join uses ux_devices_site_name above (it starts with site_id), so no extra devices index.
  -- alerts(device_id, resolved_at, severity): finds a device's open alerts (resolved_at IS NULL) and reads
  --   severity from the index itself, so the alerts table is never touched (a covering index).
  CREATE INDEX IF NOT EXISTS idx_alerts_device_open ON alerts (device_id, resolved_at, severity);
`);
