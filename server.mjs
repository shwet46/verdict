import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, 'dist');
const INDEX_FILE = path.join(DIST_DIR, 'index.html');
const PORT = Number(process.env.PORT) || 8080;
const HOST = '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

/** Resolve a request URL path to a safe file inside DIST_DIR, or null if invalid. */
function resolveDistPath(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split('?')[0]);
  const relative = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
  const resolved = path.resolve(DIST_DIR, relative);
  if (resolved !== DIST_DIR && !resolved.startsWith(DIST_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let filePath = resolveDistPath(req.url || '/');
  if (!filePath) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      await fs.stat(filePath);
    }
  } catch {
    // SPA fallback to index.html for client-side routes
    filePath = INDEX_FILE;
  }

  try {
    let data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isHtml = ext === '.html';
    if (isHtml) {
      const runtimeEnv = {};
      if (process.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY) {
        runtimeEnv.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY = process.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY;
      }
      if (process.env.VITE_RECAPTCHA_SITE_KEY) {
        runtimeEnv.VITE_RECAPTCHA_SITE_KEY = process.env.VITE_RECAPTCHA_SITE_KEY;
      }
      if (process.env.VITE_RECAPTCHA_PROVIDER) {
        runtimeEnv.VITE_RECAPTCHA_PROVIDER = process.env.VITE_RECAPTCHA_PROVIDER;
      }
      if (process.env.VITE_APPCHECK_DEBUG_TOKEN) {
        runtimeEnv.VITE_APPCHECK_DEBUG_TOKEN = process.env.VITE_APPCHECK_DEBUG_TOKEN;
      }
      if (Object.keys(runtimeEnv).length > 0) {
        const html = data.toString('utf8');
        const script = `<script>window.__VERDICT_ENV__=${JSON.stringify(runtimeEnv).replace(/</g, '\\u003c')};</script>`;
        data = Buffer.from(html.replace('</head>', `${script}</head>`), 'utf8');
      }
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=31536000, immutable',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Listening on http://${HOST}:${PORT}`);
});
