// Runs both sites locally, as Vercel serves them: static files with the same headers as
// each site's vercel.json, and the files under api/ as functions.
//
//   node scripts/dev.mjs
//   Ushuru Desk            http://127.0.0.1:8090/
//   Mbuyu Freight HR   http://127.0.0.1:8091/
//
// Stop it with Ctrl+C.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITES = [
  { name: "Ushuru Desk", dir: path.join(ROOT, "sites", "ushuru"), port: 8090 },
  { name: "Mbuyu Freight HR", dir: path.join(ROOT, "sites", "mbuyu-hr"), port: 8091 },
];
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};
const WORKER_CSP = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";
// The same files in an example folder, such as /examples/paye-caller/, are public too.
const PUBLIC = [/^(\/examples\/[\w-]+)?\/agent-manifest\.json$/, /^(\/examples\/[\w-]+)?\/[\w-]+\.network\.json$/, /^\/links\.json$/, /^(\/examples\/[\w-]+)?\/agent-mcp\.json$/, /^(\/examples\/[\w-]+)?\/\.well-known\/[\w.-]+$/];

class DevServer {
  constructor(site) {
    this.site = site;
  }

  start() {
    const server = http.createServer((req, res) => this.handle(req, res).catch((error) => {
      console.error(error);
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain" });
      }
      res.end("Server error.");
    }));
    server.listen(this.site.port, "127.0.0.1", () => {
      console.log(`${this.site.name.padEnd(22)} http://127.0.0.1:${this.site.port}/`);
    });
  }

  async handle(req, res) {
    const url = new URL(req.url, `http://127.0.0.1:${this.site.port}`);
    const urlPath = decodeURIComponent(url.pathname);
    if (urlPath.startsWith("/api/")) {
      return this.runFunction(urlPath, req, res);
    }
    let file = path.join(this.site.dir, urlPath);
    if (!file.startsWith(this.site.dir) || urlPath.includes("..")) {
      res.writeHead(403).end();
      return;
    }
    try {
      if ((await stat(file)).isDirectory()) {
        file = path.join(file, "index.html");
      }
      const body = await readFile(file);
      const headers = { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" };
      if (PUBLIC.some((pattern) => pattern.test(urlPath))) {
        headers["Access-Control-Allow-Origin"] = "*";
      }
      if (urlPath === "/runtime/sandbox-worker.js") {
        headers["Content-Security-Policy"] = WORKER_CSP;
      }
      res.writeHead(200, headers).end(body);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found.");
    }
  }

  async runFunction(urlPath, req, res) {
    const file = path.join(this.site.dir, `${urlPath.replace(/\/$/, "")}.js`);
    if (!file.startsWith(path.join(this.site.dir, "api")) || urlPath.includes("..") || urlPath.includes("/_")) {
      res.writeHead(404).end();
      return;
    }
    try {
      await stat(file);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" }).end("No such function.");
      return;
    }
    const module = await import(`${pathToFileURL(file).href}?t=${Date.now()}`);
    await module.default(req, res);
  }
}

for (const site of SITES) {
  new DevServer(site).start();
}
