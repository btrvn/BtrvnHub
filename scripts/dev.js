// Chạy thử trên máy, có cả /api/sites: npm run dev
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSites } from "../lib/sites.js";

const ROOT = fileURLToPath(new URL("../public", import.meta.url));
const PORT = Number(process.env.PORT || 3100);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png" };

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (path === "/api/sites") {
      const body = JSON.stringify(await loadSites());
      return res.writeHead(200, { "Content-Type": "application/json" }).end(body);
    }
    const file = join(ROOT, normalize(path === "/" ? "/index.html" : path));
    const data = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" }).end(data);
  } catch (err) {
    res.writeHead(err.code === "ENOENT" ? 404 : 502).end();
  }
}).listen(PORT, "localhost", () => console.log(`http://localhost:${PORT}`));
