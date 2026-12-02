export type DeviceType = 'radar' | 'camera';
export type DeviceStatus = 'online' | 'offline' | 'degraded';
export type Severity = 'low' | 'medium' | 'high' | 'critical';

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
