import { db } from "./db";
import { toSqlDate } from "./helpers";
import { SEVERITIES } from "./constants";
import type { DeviceType } from "./types";

// small deterministic PRNG so every fresh database looks the same
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SITES = [
  { name: "Highway 6 North", region: "North" },
  { name: "Harbor Gate", region: "Coast" },
  { name: "Central Interchange", region: "Central" },
  { name: "Airport Perimeter", region: "Central" },
  { name: "Mountain Pass", region: "North" },
  { name: "Southern Border Crossing", region: "South" },
];

const ALERT_MESSAGES = {
  radar: [
    "Signal strength dropped",
    "Calibration drift detected",
    "No sweep data received",
    "Interference on band 2",
  ],
  camera: [
    "Lens obstructed",
    "Frame rate below threshold",
    "Stream disconnected",
    "Night mode failure",
  ],
};
const STATUSES = ["online", "online", "online", "degraded", "offline"] as const;

export function seedIfEmpty() {
  const row = db.prepare("SELECT COUNT(*) AS n FROM sites").get() as {
    n: number;
  };
  if (row.n > 0) return;

  const rand = mulberry32(42);
  const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const now = Date.now();
  const minutesAgo = (m: number) => toSqlDate(new Date(now - m * 60_000));

  const insertSite = db.prepare(
    "INSERT INTO sites (name, region, status, created_at) VALUES (?, ?, ?, ?)",
  );
  const insertDevice = db.prepare(
    "INSERT INTO devices (site_id, name, type, status, last_seen, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const insertAlert = db.prepare(
    "INSERT INTO alerts (device_id, severity, message, created_at, resolved_at) VALUES (?, ?, ?, ?, ?)",
  );

  db.exec("BEGIN");
  try {
    const devices: { id: number; type: DeviceType }[] = [];

    SITES.forEach((s, i) => {
      const siteStatus = i === 5 ? "inactive" : "active";
      const siteId = Number(
        insertSite.run(s.name, s.region, siteStatus, minutesAgo(60 * 24 * 90))
          .lastInsertRowid,
      );

      for (let d = 1; d <= 4; d++) {
        const type = d % 2 === 1 ? "radar" : "camera";
        const prefix = type === "radar" ? "RDR" : "CAM";
        const status = pick(STATUSES);
        const lastSeen =
          status === "offline"
            ? minutesAgo(600 + Math.floor(rand() * 3000))
            : minutesAgo(Math.floor(rand() * 30));
        const id = Number(
          insertDevice.run(
            siteId,
            `${prefix}-${i + 1}${d}`,
            type,
            status,
            lastSeen,
            minutesAgo(60 * 24 * 60),
          ).lastInsertRowid,
        );
        devices.push({ id, type });
      }
    });

    for (let n = 0; n < 60; n++) {
      const device = pick(devices);
      const age = Math.floor(rand() * 60 * 24 * 14) + 5;
      const resolved =
        rand() < 0.4
          ? minutesAgo(Math.max(1, age - Math.floor(rand() * 120)))
          : null;
      insertAlert.run(
        device.id,
        pick(SEVERITIES),
        pick(ALERT_MESSAGES[device.type]),
        minutesAgo(age),
        resolved,
      );
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
