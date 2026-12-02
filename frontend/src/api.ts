export interface Site {
  id: number;
  name: string;
  region: string;
  status: string;
  createdAt: string;
  deviceCount: number;
}

export interface Device {
  id: number;
  siteId: number;
  name: string;
  type: 'radar' | 'camera';
  status: 'online' | 'offline' | 'degraded';
  lastSeen: string | null;
}

export interface Alert {
  id: number;
  deviceId: number;
  deviceName: string;
  siteName: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  createdAt: string;
  resolvedAt: string | null;
}

const BASE = '/api';

async function request<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export function getSites() {
  return request<Site[]>('/sites');
}

export function fetchDevices(siteId: number) {
  return request<Device[]>(`/devices?siteId=${siteId}`);
}

export async function loadAlerts(siteId: number) {
  const data = await request<{ alerts: Alert[] }>(`/alerts?site_id=${siteId}`);
  return data.alerts;
}
