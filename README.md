# Site Monitor

A small full-stack app for monitoring sites and the devices (radars, cameras) installed at them,
plus the alerts those devices raise. The basic list view works end to end: pick a site, see its
devices and recent alerts.

- **Backend:** Node.js, Express 5, TypeScript, SQLite (Node's built-in `node:sqlite`)
- **Frontend:** React 19, TypeScript, Vite

## Running it

You need Node 22.5+ (developed on Node 24). Use two terminals.

**Backend** (http://localhost:4000)

```bash
cd backend
npm install
npm run dev
```

The database is created and seeded on first start at `backend/data/monitor.db`.
To start over with fresh seed data, stop the server and delete that file.

**Frontend** (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api/*` to the backend, so start the backend first.

Type-check either side with `npm run typecheck`.

## Folder structure

```
backend/
  src/
    index.ts              app setup, router mounting, error handler
    db.ts                 SQLite connection + schema
    seed.ts               deterministic seed data (runs when the DB is empty)
    types.ts              DB row types
    helpers.ts            shared helpers used by routes and seed
    routes/
      sites.ts            /api/sites
      deviceRoutes.ts     /api/devices
      alerts.ts           /api/alerts
frontend/
  src/
    main.tsx              entry point
    App.tsx               page layout + data loading
    api.ts                fetch wrappers + API types
    styles.css
    components/
      SiteList.tsx
      DeviceTable.tsx
      AlertList.tsx
```

## API (current)

| Method | Path                                              | Notes                       |
| ------ | ------------------------------------------------- | --------------------------- |
| GET    | `/api/health`                                     |                             |
| GET    | `/api/sites`                                      | includes `deviceCount`      |
| GET    | `/api/sites/:id`                                  |                             |
| GET    | `/api/devices?siteId=`                            | optional site filter        |
| GET    | `/api/devices/:id`                                |                             |
| GET    | `/api/alerts?site_id=&severity=&resolved=&limit=` | returns `{ alerts: [...] }` |

## Assignment

Implement the features below. They overlap on purpose: expect to touch some of the same files.

- [ ] **1. Backend – validation with status codes.**
  Add `POST /api/devices` to create a device. Validate the body (name, type, siteId, status) and
  respond with sensible status codes (e.g. 201 on create, 400 for malformed input, 404 for an
  unknown site, 409 for a duplicate name within a site). Return a consistent JSON error shape.
- [ ] **2. Backend – server-side pagination and filtering.**
  Make `GET /api/alerts` paginated (`page` / `pageSize`) and return the total count alongside the
  items. Support filtering by severity and by open/resolved status, plus an optional text search on
  the message. Reject invalid paging or filter values with a 400.
- [ ] **3. Frontend – form and responsive layout.**
  Add an "Add device" form to the site page that calls the new endpoint. It must show loading
  (while submitting), error (server validation messages) and empty (no devices yet) states, and
  refresh the device list on success. Make the layout responsive with at least one breakpoint
  (e.g. the sidebar collapses above the content on narrow screens).
- [ ] **4. Database – join, group by and an index.**
  Add a query that joins sites, devices and alerts and groups by site to return the number of open
  alerts per severity for each site, and expose it (e.g. `GET /api/sites/summary`). Add an index
  that supports the query and confirm it is used with `EXPLAIN QUERY PLAN`.
