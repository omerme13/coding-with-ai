import {
  DEFAULT_DEVICE_STATUS,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  DEVICE_STATUSES,
  DEVICE_TYPES,
  ERROR_VALIDATION,
  MAX_PAGE_SIZE,
  NAME_MAX_LENGTH,
  QUERY_FALSE,
  QUERY_TRUE,
  SEARCH_MAX_LENGTH,
  SEVERITIES,
} from "./constants";
import type { AlertFilters, NewDevice } from "./types";

/** Field name -> message, sent to the client as `fields` so a form can show them per input. */
export type FieldErrors = Record<string, string>;

/** Thrown for invalid input. The error handler in index.ts turns it into a 400. */
export class ValidationError extends Error {
  readonly fields: FieldErrors;
  constructor(fields: FieldErrors) {
    super(ERROR_VALIDATION);
    this.fields = fields;
  }
}

const POSITIVE_INT = /^[1-9]\d*$/;

/** A positive integer, given as a number or a digit string. `null` when it is anything else. */
export function parsePositiveInt(value: unknown): number | null {
  if (typeof value === "number")
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  if (typeof value === "string" && POSITIVE_INT.test(value)) {
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

/** Like parsePositiveInt, but throws a ValidationError (400) naming `field` when the value is invalid. */
export function requirePositiveInt(value: unknown, field: string): number {
  const n = parsePositiveInt(value);
  if (n === null)
    throw new ValidationError({
      [field]: `${field} must be a positive integer`,
    });
  return n;
}

/** The value if it is one of `allowed`, otherwise `null`. */
export function parseEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
): T | null {
  return allowed.find((item) => item === value) ?? null;
}

/** "true" / "false" query values, otherwise `null`. */
export function parseBoolean(value: unknown): boolean | null {
  if (value === QUERY_TRUE) return true;
  if (value === QUERY_FALSE) return false;
  return null;
}

/**
 * Read an optional query param. Absent gives undefined. Present but invalid records an error
 * under the param's name and gives undefined too (the caller throws once all params are read).
 */
function readOptional<T>(
  query: Record<string, unknown>,
  key: string,
  parse: (value: unknown) => T | null,
  message: string,
  fields: FieldErrors,
): T | undefined {
  if (query[key] === undefined) return undefined;
  const parsed = parse(query[key]);
  if (parsed === null) fields[key] = message;
  return parsed ?? undefined;
}

/** Validate the query of GET /api/alerts. Reports every bad param at once. */
export function validateAlertFilters(
  query: Record<string, unknown>,
): AlertFilters {
  const fields: FieldErrors = {};

  const page = readOptional(
    query,
    "page",
    parsePositiveInt,
    "page must be a positive integer",
    fields,
  );
  const pageSize = readOptional(
    query,
    "pageSize",
    (value) => {
      const n = parsePositiveInt(value);
      return n !== null && n <= MAX_PAGE_SIZE ? n : null;
    },
    `pageSize must be an integer from 1 to ${MAX_PAGE_SIZE}`,
    fields,
  );
  const severity = readOptional(
    query,
    "severity",
    (value) => parseEnum(value, SEVERITIES),
    `severity must be one of: ${SEVERITIES.join(", ")}`,
    fields,
  );
  const resolved = readOptional(
    query,
    "resolved",
    parseBoolean,
    `resolved must be ${QUERY_TRUE} or ${QUERY_FALSE}`,
    fields,
  );
  const siteId = readOptional(
    query,
    "site_id",
    parsePositiveInt,
    "site_id must be a positive integer",
    fields,
  );
  const search = readOptional(
    query,
    "q",
    (value) => {
      if (typeof value !== "string") return null;
      const text = value.trim();
      return text.length <= SEARCH_MAX_LENGTH ? text : null;
    },
    `q must be at most ${SEARCH_MAX_LENGTH} characters`,
    fields,
  );

  if (Object.keys(fields).length > 0) throw new ValidationError(fields);
  return {
    page: page ?? DEFAULT_PAGE,
    pageSize: pageSize ?? DEFAULT_PAGE_SIZE,
    severity,
    resolved,
    siteId,
    search: search || undefined, // an empty search means no search
  };
}

/** Validate the body of POST /api/devices. Reports every bad field at once. */
export function validateNewDevice(body: unknown): NewDevice {
  const input = (
    typeof body === "object" && body !== null ? body : {}
  ) as Record<string, unknown>;
  const fields: FieldErrors = {};

  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length === 0 || name.length > NAME_MAX_LENGTH) {
    fields.name = `name is required and must be 1-${NAME_MAX_LENGTH} characters`;
  }

  const type = parseEnum(input.type, DEVICE_TYPES);
  if (!type) fields.type = `type must be one of: ${DEVICE_TYPES.join(", ")}`;

  const siteId = parsePositiveInt(input.siteId);
  if (siteId === null) fields.siteId = "siteId must be a positive integer";

  // status is optional, but if given it must be valid
  const status =
    input.status === undefined
      ? DEFAULT_DEVICE_STATUS
      : parseEnum(input.status, DEVICE_STATUSES);
  if (!status)
    fields.status = `status must be one of: ${DEVICE_STATUSES.join(", ")}`;

  if (Object.keys(fields).length > 0 || !type || siteId === null || !status) {
    throw new ValidationError(fields);
  }
  return { name, type, siteId, status };
}
