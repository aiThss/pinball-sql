import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import workerApp from "./dist/pinball_sql/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const SQLITE_PATH = process.env.SQLITE_PATH || "/data/pinball.sqlite";
const CLIENT_DIR = path.resolve(__dirname, "dist", "client");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function normalizeParam(val) {
  if (val === undefined) return null;
  if (typeof val === "boolean") return val ? 1 : 0;
  return val;
}

function toPlainRow(row) {
  return row ? Object.assign({}, row) : null;
}

function isQueryStatement(sql) {
  const trimmed = sql.trimStart();
  return /^(SELECT|WITH|PRAGMA)\b/i.test(trimmed) || /\bRETURNING\b/i.test(trimmed);
}

function createD1Adapter(sqliteDb) {
  function executeStatement(sql, params) {
    const stmt = sqliteDb.prepare(sql);
    const bound = params.map(normalizeParam);
    if (isQueryStatement(sql)) {
      const rows = stmt.all(...bound).map(toPlainRow);
      return {
        results: rows,
        success: true,
        meta: { changes: 0, last_row_id: 0, duration: 0, rows_read: rows.length, rows_written: 0 },
      };
    }
    const info = stmt.run(...bound);
    const changes = Number(info.changes ?? 0);
    const lastRowId = Number(info.lastInsertRowid ?? 0);
    return {
      results: [],
      success: true,
      meta: { changes, last_row_id: lastRowId, duration: 0, rows_read: 0, rows_written: changes },
    };
  }

  class D1Statement {
    constructor(sql, params = []) {
      this._sql = sql;
      this._params = params;
    }
    bind(...values) {
      return new D1Statement(this._sql, values);
    }
    async first(colName) {
      const stmt = sqliteDb.prepare(this._sql);
      const row = toPlainRow(stmt.get(...this._params.map(normalizeParam)));
      if (!row) return null;
      return colName !== undefined ? (row[colName] ?? null) : row;
    }
    async all() {
      const stmt = sqliteDb.prepare(this._sql);
      const rows = stmt.all(...this._params.map(normalizeParam)).map(toPlainRow);
      return {
        results: rows,
        success: true,
        meta: { changes: 0, last_row_id: 0, duration: 0, rows_read: rows.length, rows_written: 0 },
      };
    }
    async run() {
      const stmt = sqliteDb.prepare(this._sql);
      const info = stmt.run(...this._params.map(normalizeParam));
      const changes = Number(info.changes ?? 0);
      const lastRowId = Number(info.lastInsertRowid ?? 0);
      return {
        results: [],
        success: true,
        meta: { changes, last_row_id: lastRowId, duration: 0, rows_read: 0, rows_written: changes },
      };
    }
    async raw() {
      const stmt = sqliteDb.prepare(this._sql);
      const rows = stmt.all(...this._params.map(normalizeParam));
      return rows.map((r) => Object.values(r));
    }
  }

  return {
    prepare(sql) {
      return new D1Statement(sql);
    },
    async batch(statements) {
      if (!statements.length) return [];
      const results = [];
      sqliteDb.exec("BEGIN IMMEDIATE");
      try {
        for (const s of statements) {
          results.push(executeStatement(s._sql, s._params));
        }
        sqliteDb.exec("COMMIT");
      } catch (err) {
        try {
          sqliteDb.exec("ROLLBACK");
        } catch {
          // ignore rollback error
        }
        throw err;
      }
      return results;
    },
    async exec(sql) {
      sqliteDb.exec(sql);
      return { count: 1, duration: 0 };
    },
  };
}

fs.mkdirSync(path.dirname(SQLITE_PATH), { recursive: true });
const sqliteDb = new DatabaseSync(SQLITE_PATH);
sqliteDb.exec("PRAGMA journal_mode = WAL;");
sqliteDb.exec("PRAGMA synchronous = NORMAL;");
sqliteDb.exec("PRAGMA foreign_keys = ON;");
sqliteDb.exec("PRAGMA busy_timeout = 5000;");

const d1Db = createD1Adapter(sqliteDb);

function serveStaticFile(urlPath) {
  let relPath = decodeURIComponent(urlPath);
  if (relPath === "/") relPath = "/index.html";
  const candidate = path.resolve(CLIENT_DIR, "." + relPath);
  let targetFile = null;

  if (candidate.startsWith(CLIENT_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    targetFile = candidate;
  } else {
    const fallback = path.join(CLIENT_DIR, "index.html");
    if (fs.existsSync(fallback)) targetFile = fallback;
  }

  if (!targetFile) {
    return new Response("Not Found", { status: 404 });
  }

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const isImmutable = relPath.startsWith("/assets/") || relPath.startsWith("/fonts/");
  const isNoCache = targetFile.endsWith("index.html") || targetFile.endsWith("sw.js");
  const cacheControl = isImmutable
    ? "public, max-age=31536000, immutable"
    : isNoCache
      ? "no-cache"
      : "public, max-age=3600";

  const body = fs.readFileSync(targetFile);
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": cacheControl,
    },
  });
}

const workerEnv = {
  DB: d1Db,
  ASSETS: {
    async fetch(req) {
      const url = new URL(req.url);
      return serveStaticFile(url.pathname);
    },
  },
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  ADMIN_DISPLAY_NAME: process.env.ADMIN_DISPLAY_NAME,
  TELEGRAM_BOT_WEBHOOK_URL: process.env.TELEGRAM_BOT_WEBHOOK_URL,
  PINBALL_BOT_WEBHOOK_URL: process.env.PINBALL_BOT_WEBHOOK_URL,
  BOT_WEBHOOK_URL: process.env.BOT_WEBHOOK_URL,
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
  BOT_TOKEN: process.env.BOT_TOKEN,
  TELEGRAM_ADMIN_USER_IDS: process.env.TELEGRAM_ADMIN_USER_IDS,
};

async function readRequestBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

const server = http.createServer(async (req, res) => {
  try {
    const proto = req.headers["x-forwarded-proto"] || "http";
    const host = req.headers.host || `localhost:${PORT}`;
    const url = new URL(req.url || "/", `${proto}://${host}`);

    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) headers.append(k, item);
      } else {
        headers.set(k, v);
      }
    }

    const method = req.method || "GET";
    const hasBody = method !== "GET" && method !== "HEAD";
    const body = hasBody ? await readRequestBody(req) : undefined;

    const webReq = new Request(url.toString(), { method, headers, body });
    const webRes = await workerApp.fetch(webReq, workerEnv);

    const outHeaders = {};
    for (const [k, v] of webRes.headers.entries()) {
      if (k.toLowerCase() === "set-cookie") continue;
      outHeaders[k] = v;
    }
    const setCookies = typeof webRes.headers.getSetCookie === "function" ? webRes.headers.getSetCookie() : [];
    if (setCookies.length) {
      outHeaders["set-cookie"] = setCookies;
    }

    res.writeHead(webRes.status, outHeaders);
    if (method === "HEAD" || !webRes.body) {
      res.end();
      return;
    }
    const buf = Buffer.from(await webRes.arrayBuffer());
    res.end(buf);
  } catch (err) {
    console.error("[server-error]", err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ message: "Internal Server Error" }));
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[pinball-sql] listening on http://${HOST}:${PORT} (sqlite=${SQLITE_PATH})`);
});

function shutdown() {
  server.close(() => {
    try {
      sqliteDb.close();
    } catch {
      // ignore
    }
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
