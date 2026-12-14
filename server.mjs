import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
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

const COMPRESSIBLE_EXTS = new Set([
  ".html", ".js", ".mjs", ".css", ".json", ".webmanifest", ".svg", ".txt", ".xml", ".ttf",
]);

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

// In-memory static file cache with ETag + pre-compressed br/gzip variants
const staticCache = new Map();

function loadStaticEntry(targetFile, relPath) {
  let entry = staticCache.get(targetFile);
  if (entry) return entry;

  const raw = fs.readFileSync(targetFile);
  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const isImmutable = relPath.startsWith("/assets/") || relPath.startsWith("/fonts/");
  const isNoCache = targetFile.endsWith("index.html") || targetFile.endsWith("sw.js");
  const cacheControl = isImmutable
    ? "public, max-age=31536000, immutable"
    : isNoCache
      ? "no-cache"
      : "public, max-age=86400";
  const etag = `"${crypto.createHash("sha1").update(raw).digest("hex").slice(0, 16)}"`;
  const shouldPrecompress = COMPRESSIBLE_EXTS.has(ext) && raw.length >= 512;
  const br = shouldPrecompress
    ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } })
    : null;
  const gzip = shouldPrecompress ? zlib.gzipSync(raw, { level: 6 }) : null;

  entry = { raw, br, gzip, contentType, cacheControl, etag };
  staticCache.set(targetFile, entry);
  return entry;
}

function pickEncoding(acceptEncoding) {
  if (!acceptEncoding) return null;
  if (acceptEncoding.includes("br")) return "br";
  if (acceptEncoding.includes("gzip")) return "gzip";
  return null;
}

function isCompressibleContentType(ct) {
  if (!ct) return false;
  const low = ct.toLowerCase();
  return (
    low.startsWith("text/") ||
    low.includes("application/json") ||
    low.includes("application/javascript") ||
    low.includes("application/manifest+json") ||
    low.includes("image/svg+xml") ||
    low.includes("application/xml")
  );
}

function serveStaticFile(urlPath, req) {
  let relPath;
  try {
    relPath = decodeURIComponent(urlPath);
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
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

  const entry = loadStaticEntry(targetFile, relPath);
  const ifNoneMatch = req?.headers?.get("if-none-match");
  if (ifNoneMatch && ifNoneMatch === entry.etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: entry.etag,
        "Cache-Control": entry.cacheControl,
        Vary: "Accept-Encoding",
      },
    });
  }

  const enc = pickEncoding(req?.headers?.get("accept-encoding") || "");
  const headers = {
    "Content-Type": entry.contentType,
    "Cache-Control": entry.cacheControl,
    ETag: entry.etag,
    Vary: "Accept-Encoding",
  };

  if (enc === "br" && entry.br) {
    headers["Content-Encoding"] = "br";
    headers["Content-Length"] = String(entry.br.length);
    return new Response(entry.br, { status: 200, headers });
  }
  if (enc === "gzip" && entry.gzip) {
    headers["Content-Encoding"] = "gzip";
    headers["Content-Length"] = String(entry.gzip.length);
    return new Response(entry.gzip, { status: 200, headers });
  }

  headers["Content-Length"] = String(entry.raw.length);
  return new Response(entry.raw, { status: 200, headers });
}

const workerEnv = {
  DB: d1Db,
  ASSETS: {
    async fetch(req) {
      const url = new URL(req.url);
      return serveStaticFile(url.pathname, req);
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
      outHeaders[k.toLowerCase()] = v;
    }
    const setCookies = typeof webRes.headers.getSetCookie === "function" ? webRes.headers.getSetCookie() : [];
    if (setCookies.length) {
      outHeaders["set-cookie"] = setCookies;
    }

    if (method === "HEAD" || !webRes.body || webRes.status === 204 || webRes.status === 304) {
      res.writeHead(webRes.status, outHeaders);
      res.end();
      return;
    }

    let buf = Buffer.from(await webRes.arrayBuffer());
    const alreadyEncoded = Boolean(outHeaders["content-encoding"]);
    const acceptEnc = String(req.headers["accept-encoding"] || "");
    if (!alreadyEncoded && buf.length >= 512 && isCompressibleContentType(outHeaders["content-type"])) {
      const enc = pickEncoding(acceptEnc);
      if (enc === "br") {
        buf = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } });
        outHeaders["content-encoding"] = "br";
        outHeaders["vary"] = outHeaders["vary"] ? `${outHeaders["vary"]}, Accept-Encoding` : "Accept-Encoding";
      } else if (enc === "gzip") {
        buf = zlib.gzipSync(buf, { level: 5 });
        outHeaders["content-encoding"] = "gzip";
        outHeaders["vary"] = outHeaders["vary"] ? `${outHeaders["vary"]}, Accept-Encoding` : "Accept-Encoding";
      }
    }
    outHeaders["content-length"] = String(buf.length);

    res.writeHead(webRes.status, outHeaders);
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
