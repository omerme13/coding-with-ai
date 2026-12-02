import express from "express";
import type { NextFunction, Request, Response } from "express";
import "./db";
import { seedIfEmpty } from "./seed";
import sitesRouter from "./routes/sites";
import deviceRoutes from "./routes/deviceRoutes";
import alertsRouter from "./routes/alerts";
import {
  BODY_PARSE_ERROR_TYPE,
  ERROR_INTERNAL,
  ERROR_MALFORMED_JSON,
  ERROR_ROUTE_NOT_FOUND,
  HTTP_BAD_REQUEST,
  HTTP_INTERNAL_ERROR,
  HTTP_NOT_FOUND,
} from "./constants";
import { ValidationError } from "./validation";

seedIfEmpty();

const app = express();
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});
app.use("/api/sites", sitesRouter);
app.use("/api/devices", deviceRoutes);
app.use("/api/alerts", alertsRouter);

// Anything no router handled: answer with the same JSON error shape, not Express's HTML page.
app.use((_req, res) => {
  res.status(HTTP_NOT_FOUND).json({ error: ERROR_ROUTE_NOT_FOUND });
});

app.use(
  (
    err: Error & { type?: string },
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    if (err instanceof ValidationError) {
      res
        .status(HTTP_BAD_REQUEST)
        .json({ error: err.message, fields: err.fields });
      return;
    }
    if (err.type === BODY_PARSE_ERROR_TYPE) {
      res.status(HTTP_BAD_REQUEST).json({ error: ERROR_MALFORMED_JSON });
      return;
    }
    console.error(err);
    res.status(HTTP_INTERNAL_ERROR).json({ error: ERROR_INTERNAL });
  },
);

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
