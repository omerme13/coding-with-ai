// Allowed values. The backend validates the same lists (backend/src/constants.ts); keep them in sync.
export const DEVICE_TYPES = ["radar", "camera"] as const;
export const DEVICE_STATUSES = ["online", "offline", "degraded"] as const;
export const DEFAULT_DEVICE_STATUS = "online";
export const NAME_MAX_LENGTH = 100;

export type DeviceType = (typeof DEVICE_TYPES)[number];
export type DeviceStatus = (typeof DEVICE_STATUSES)[number];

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
  type: DeviceType;
  status: DeviceStatus;
  lastSeen: string | null;
}

export interface NewDevice {
  siteId: number;
  name: string;
  type: DeviceType;
  status: DeviceStatus;
}

export interface Alert {
  id: number;
  deviceId: number;
  deviceName: string;
  siteName: string;
  severity: "low" | "medium" | "high" | "critical";
  message: string;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AlertsPage {
  alerts: Alert[];
  total: number;
  page: number;
  pageSize: number;
}

const BASE = "/api";
const FALLBACK_ERROR_PREFIX = "Request failed:";
const ALERTS_PAGE_SIZE = 50; // the site page shows the latest alerts, no paging UI yet

/** Error from the API. `fields` maps a field name to its validation message (400 responses). */
export class ApiError extends Error {
  readonly fields: Record<string, string>;
  constructor(message: string, fields: Record<string, string> = {}) {
    super(message);
    this.fields = fields;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

async function request<T>(
  path: string,
  { method = "GET", body }: RequestOptions = {},
): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    // Surface the server's { error, fields } message; fall back to the status if the body isn't JSON.
    const data = (await res.json().catch(() => null)) as {
      error?: string;
      fields?: Record<string, string>;
    } | null;
    throw new ApiError(
      data?.error ?? `${FALLBACK_ERROR_PREFIX} ${res.status}`,
      data?.fields,
    );
  }
  return res.json() as Promise<T>;
}

export function getSites() {
  return request<Site[]>("/sites");
}

export function fetchDevices(siteId: number) {
  return request<Device[]>(`/devices?siteId=${siteId}`);
}

export function createDevice(device: NewDevice) {
  return request<Device>("/devices", { method: "POST", body: device });
}

export async function loadAlerts(siteId: number) {
  const data = await request<AlertsPage>(
    `/alerts?site_id=${siteId}&pageSize=${ALERTS_PAGE_SIZE}`,
  );
  return data.alerts;
}
