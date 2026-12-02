import type { DEVICE_STATUSES, DEVICE_TYPES, SEVERITIES } from "./constants";

export type DeviceType = (typeof DEVICE_TYPES)[number];
export type DeviceStatus = (typeof DEVICE_STATUSES)[number];
export type Severity = (typeof SEVERITIES)[number];

// Row shapes as they come out of SQLite (snake_case)
export interface SiteRow {
  id: number;
  name: string;
  region: string;
  status: string;
  created_at: string;
  device_count?: number;
}

export interface DeviceRow {
  id: number;
  site_id: number;
  name: string;
  type: DeviceType;
  status: DeviceStatus;
  last_seen: string | null;
  created_at: string;
}

export interface AlertRow {
  id: number;
  device_id: number;
  severity: Severity;
  message: string;
  created_at: string;
  resolved_at: string | null;
  device_name?: string;
  site_name?: string;
}

// One row of the summary query: a site and one severity's open-alert count (severity is null when
// the site has no open alerts).
export interface SiteSummaryRow {
  site_id: number;
  site_name: string;
  severity: Severity | null;
  open_count: number;
}

// GET /api/sites/summary item: open alerts per severity for one site, zero-filled.
export interface SiteSummary {
  siteId: number;
  siteName: string;
  open: Record<Severity, number>;
  totalOpen: number;
}

// Validated query of GET /api/alerts. Optional filters are undefined when not given.
export interface AlertFilters {
  page: number;
  pageSize: number;
  severity?: Severity;
  resolved?: boolean;
  siteId?: number;
  search?: string;
}

// Validated body of POST /api/devices
export interface NewDevice {
  name: string;
  type: DeviceType;
  siteId: number;
  status: DeviceStatus;
}
