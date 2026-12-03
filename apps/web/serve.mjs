/**
 * Máy chủ cho 1 site đã build (production): phục vụ file tĩnh + SPA fallback,
 * chuyển tiếp /api/* sang máy chủ API. Không phụ thuộc thư viện ngoài.
 *
 *   node serve.mjs <player|owner|admin> [cổng]      (hoặc biến môi trường SITE, PORT)
 *   API_URL mặc định http://localhost:4000
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const site = process.argv[2] ?? process.env.SITE ?? 'player';
const port = Number(process.argv[3] ?? process.env.PORT ?? 3000);
const api = new URL(process.env.API_URL ?? 'http://localhost:4000');
const dist = path.resolve(import.meta.dirname, 'dist', site);
const indexHtml = path.join(dist, 'index.html');

if (!fs.existsSync(indexHtml)) {
  console.error(`Chưa build site "${site}": thiếu ${indexHtml}`);
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'SAMEORIGIN',
};

function proxy(req, res) {
  const forwarded = req.headers['x-forwarded-for'];
  const upstream = http.request(
    {
      hostname: api.hostname,
      port: api.port || 80,
      path: req.url,
      method: req.method,
      // giữ Host gốc để API nhận diện website riêng của tổ chức (tên miền con / tên miền riêng)
      headers: {
        ...req.headers,
        'x-forwarded-for': [forwarded, req.socket.remoteAddress].filter(Boolean).join(', '),
        'x-forwarded-proto': req.headers['x-forwarded-proto'] ?? 'http',
      },
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    },
  );
  upstream.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Không kết nối được máy chủ API' }));
  });
  req.pipe(upstream);
}

function serveFile(res, file, cache) {
  const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
  res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': type, 'Cache-Control': cache });
  fs.createReadStream(file).pipe(res);
}

http
  .createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return proxy(req, res);
    if (url.pathname === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end('ok');
    }
    // chặn thoát khỏi thư mục dist
    const file = path.normalize(path.join(dist, decodeURIComponent(url.pathname)));
    if (file.startsWith(dist) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      const hashed = url.pathname.startsWith('/assets/');
      return serveFile(res, file, hashed ? 'public, max-age=31536000, immutable' : 'no-cache');
    }
    // SPA: mọi đường dẫn khác trả về index.html
    return serveFile(res, indexHtml, 'no-cache');
  })
  .listen(port, () => {
    console.info(`SanGo [${site}] chạy tại http://localhost:${port} → API ${api.origin}`);
  });
