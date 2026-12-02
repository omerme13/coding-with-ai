# PROGRESS

Local only, not committed. Time budget: none, the user works in intermissions, so there are no clock checkpoints. Order is by feature.

## Requirements (copied from README, tick only after the user verifies)

- [x] **1. Backend – validation with status codes.** (ticked by me at your request after a curl run, all cases passed)
      Add `POST /api/devices` to create a device. Validate the body (name, type, siteId, status) and
      respond with sensible status codes (e.g. 201 on create, 400 for malformed input, 404 for an
      unknown site, 409 for a duplicate name within a site). Return a consistent JSON error shape.
- [x] **2. Backend – server-side pagination and filtering.** (ticked after you confirmed it worked)
      Make `GET /api/alerts` paginated (`page` / `pageSize`) and return the total count alongside the
      items. Support filtering by severity and by open/resolved status, plus an optional text search on
      the message. Reject invalid paging or filter values with a 400.
- [ ] **3. Frontend – form and responsive layout.**
      Add an "Add device" form to the site page that calls the new endpoint. It must show loading
      (while submitting), error (server validation messages) and empty (no devices yet) states, and
      refresh the device list on success. Make the layout responsive with at least one breakpoint
      (e.g. the sidebar collapses above the content on narrow screens).
- [x] **4. Database – join, group by and an index.** (ticked at your request)
      Add a query that joins sites, devices and alerts and groups by site to return the number of open
      alerts per severity for each site, and expose it (e.g. `GET /api/sites/summary`). Add an index
      that supports the query and confirm it is used with `EXPLAIN QUERY PLAN`.

## Next

1. You verify task 3 and tick it (or tell me what's wrong).
2. Decide on the final-pass gap below (JSON 404 for unknown API routes).
3. Agent review, then delivery.

## Status

- Tasks 1, 2 and 4 done and ticked.
- Task 3 coded, typechecks, builds, and I checked it in the browser: desktop; iframes at 375px; the exact breakpoint (767px gives one column, 768px gives the 260px sidebar and a three-column form row); submitting state ("Saving…", button and fields disabled); server field message under Name; and the loading, empty and error states with a faked fetch. Not ticked, awaiting your verify.
- Test devices (CAM-TEST-1 x2, BROWSER-TEST-1) deleted from the dev DB. It has the 24 seed devices again.

## Final pass against the README (done)

- Task 1: met. The gap I found (unknown routes like `GET /api/nope` returned Express's HTML 404) is fixed: a JSON 404 fallback after the routers in index.ts. Coded and typechecked, not run yet.
- Also done at your request: `GET /api/devices?siteId=`, `GET /api/devices/:id` and `GET /api/sites/:id` now return 400 `{ error, fields }` for a non-numeric id, using `requirePositiveInt` in validation.ts. Note `?siteId=` (empty) is now a 400 too. Not run yet.
- Task 2: met (paging, total, severity, open/resolved, text search, 400 on invalid values).
- Task 3: met, see Status.
- Task 4: met (join + group by, `/api/sites/summary`, index, EXPLAIN QUERY PLAN in the README).
- README assignment checkboxes (`- [ ]`) are still unticked in README.md itself. I only tick PROGRESS.md.
- The new unique index would make server startup fail on a database that already has case-insensitive duplicate device names (the dev DB has none).

## Decisions

- **Fixed the alerts `resolved` and ordering bugs now, in the current handler** (alternative: fold them into task 2). Costs two small edits that task 2 rewrites anyway. Done, awaiting your verify.
- **Malformed JSON gives 400 via the global error handler** (alternative: a validation middleware per route). Costs nothing extra, and it also covers future routes. Done.
- **Frontend `request()` throws the server's `{ error }` message** (alternative: return a result object). Keeps the existing throw-based call sites unchanged. Done.
- **Duplicate device name (409): UNIQUE index `ux_devices_site_name` on `(site_id, name COLLATE NOCASE)` and catch the constraint error** (alternative: SELECT first). Race-safe and also applies to the existing DB (`CREATE UNIQUE INDEX IF NOT EXISTS`). Costs a schema change, and case-insensitive means `cam-1` and `CAM-1` conflict. I checked the existing DB has no duplicates. Unique violation detected by `code === 'ERR_SQLITE_ERROR'` and `errcode === 2067`, taken from the Node docs, and confirmed with a curl run (409 returned). Test devices CAM-TEST-1 (ids 25, 26) were added to the dev DB.
- **Alerts response shape: `{ alerts, total, page, pageSize }`** (alternative: generic `{ items, ... }`). Smaller frontend change.
- **Validation: hand-rolled in `validation.ts`** (alternative: zod). No dependency. Costs more of our own code.
- **Error shape `{ error, fields? }`**: `fields` maps a field name to its message, for the form in task 3.
- **Alerts: `limit` removed, replaced by `pageSize` (default 20, max 100).** A page past the end returns 200 with an empty list. Search `q` is a case-insensitive contains match, with `%`, `_` and `\` escaped. The frontend asks for `pageSize=50` to keep showing what it did before, with no paging UI.
- **Summary: one query, LEFT JOINs, folded into zero-filled `{ siteId, siteName, open: {low..critical}, totalOpen }` in code** (alternative: one query per site, or SQL pivot with CASE sums). Sites with no open alerts are included. `resolved_at IS NULL` sits in the ON clause so those sites aren't dropped.
- **One new index, not two: `idx_alerts_device_open (device_id, resolved_at, severity)`, a covering index** (alternative: a partial index `WHERE resolved_at IS NULL`, which the planner may not use for a LEFT JOIN ON condition). I dropped the planned `devices(site_id)` index, since `ux_devices_site_name` already starts with `site_id` and EXPLAIN shows the planner uses it. Cost: extra write overhead on alerts inserts. I also dropped a stale `idx_devices_site_id` from the dev DB that the server had created before I removed it from the code.
- **Task 3 state: `App` owns `devices` as one `{ key, devices, error }` result, and "loading" is derived (the result's key must match the current site + refresh count)** (alternative: separate `devices` / `loading` / `error` states). Costs a little indirection, but it removes the one-frame flash of the previous site's devices. An `ignore` flag in the effect cleanup drops late responses. After an add, a `devicesVersion` counter re-runs the same effect, so the list briefly shows "Loading…" again.
- **Form inline under the Devices heading, owned by `AddDeviceForm`** (`key={siteId}` resets it on site switch). Field errors from the server show under the field, anything else in a banner. No client-side validation, so the user sees the server's messages. After an add, sites are refetched so the sidebar count stays right (alternative: bump it locally, which makes a second copy of server data).
- **Mobile-first CSS, one breakpoint at 768px.** On narrow screens the sidebar sits above the content, which pushes the content down by about 6 site rows. The table scrolls sideways inside its wrapper.
- **Frontend device types/statuses are repeated in `api.ts`** (the frontend can't import backend constants, and a shared package is too much for this size). Must be kept in sync by hand.
- **Allowed values (device types, statuses, severities) live once in `constants.ts`.** Types in `types.ts` and the DB CHECKs derive from them.

## Bug fixes (verified by you)

- [x] `/api/alerts?resolved=false` returns only open alerts
- [x] Alerts order is stable (`created_at DESC, id DESC`)
- [x] Malformed JSON body returns 400 `{ error }`, not 500
- [x] Server error message reaches the frontend `Error`

Strings/status codes now live in `backend/src/constants.ts` (shared by index.ts, helpers.ts, alerts.ts). Frontend keeps its own constants, since it's a separate package.

## Cut or later

Known issues, deliberately not fixing unless they start to skew a task:

- `fmtDate` parses SQLite UTC timestamps as local time, so displayed times are shifted.
- `AlertList` can still show a previous site's alerts after a quick site switch (no ignore flag), and its fetch failures only `console.error`. The devices list was fixed in task 3.
- The site page shows at most the 50 latest alerts and has no paging UI.
- DB path is hardcoded (TODO in db.ts:9).
- `toCamel` returns `Record<string, unknown>`, which loses types.
