// Shared constants for the backend (HTTP codes, error messages, allowed values, limits).

export const HTTP_OK = 200;
export const HTTP_CREATED = 201;
export const HTTP_BAD_REQUEST = 400;
export const HTTP_NOT_FOUND = 404;
export const HTTP_CONFLICT = 409;
export const HTTP_INTERNAL_ERROR = 500;

// body-parser (express.json) sets this `type` on malformed JSON errors
export const BODY_PARSE_ERROR_TYPE = "entity.parse.failed";

// node:sqlite errors: `code` is always this, `errcode` is the extended SQLite result code
export const SQLITE_ERROR_CODE = "ERR_SQLITE_ERROR";
export const SQLITE_CONSTRAINT_UNIQUE = 2067;

export const ERROR_MALFORMED_JSON = "Malformed JSON body";
export const ERROR_INTERNAL = "Internal server error";
export const ERROR_ROUTE_NOT_FOUND = "Route not found";
export const ERROR_VALIDATION = "Validation failed";
export const ERROR_DUPLICATE_DEVICE =
  "A device with this name already exists in this site";

// Boolean query-string values, e.g. ?resolved=true
export const QUERY_TRUE = "true";
export const QUERY_FALSE = "false";

// Allowed values. The types in types.ts and the DB CHECK constraints derive from these.
export const DEVICE_TYPES = ["radar", "camera"] as const;
export const DEVICE_STATUSES = ["online", "offline", "degraded"] as const;
export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export const DEFAULT_DEVICE_STATUS = "online";

// Input limits
export const NAME_MAX_LENGTH = 100;
export const SEARCH_MAX_LENGTH = 100;

// Alerts paging
export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
