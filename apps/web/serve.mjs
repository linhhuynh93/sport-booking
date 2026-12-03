/**
 * Máy chủ cho 1 site đã build (production): phục vụ file tĩnh + SPA fallback,
 * chuyển tiếp /api/* sang máy chủ API. Không phụ thuộc thư viện ngoài.
 * Nén brotli/gzip: file tĩnh nén sẵn 1 lần rồi giữ trong bộ nhớ, JSON từ API nén khi truyền.
 *
 *   node serve.mjs <player|owner|admin> [cổng]      (hoặc biến môi trường SITE, PORT)
 *   API_URL mặc định http://localhost:4000
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';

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

/** Loại nội dung đáng nén (ảnh png/woff2 đã nén sẵn) */
const COMPRESSIBLE = /^(text\/|application\/(json|javascript|manifest\+json)|image\/svg)/;
const MIN_COMPRESS = 1024;

/** Chọn kiểu nén theo Accept-Encoding của trình duyệt */
function pickEncoding(req) {
  const accept = String(req.headers['accept-encoding'] ?? '');
  if (/\bbr\b/.test(accept)) return 'br';
  if (/\bgzip\b/.test(accept)) return 'gzip';
  return null;
}

/** Bộ nhớ đệm file tĩnh: nội dung gốc + bản nén (dist không đổi khi đang chạy) */
const fileCache = new Map();
function loadFile(file) {
  let entry = fileCache.get(file);
  if (entry) return entry;
  const raw = fs.readFileSync(file);
  const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
  entry = { raw, type };
  if (COMPRESSIBLE.test(type) && raw.length >= MIN_COMPRESS) {
    entry.br = zlib.brotliCompressSync(raw, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
        [zlib.constants.BROTLI_PARAM_SIZE_HINT]: raw.length,
      },
    });
    entry.gzip = zlib.gzipSync(raw, { level: 9 });
  }
  fileCache.set(file, entry);
  return entry;
}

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
      const headers = { ...upstreamRes.headers };
      const encoding = pickEncoding(req);
      const length = Number(headers['content-length'] ?? Infinity);
      const compress =
        encoding &&
        !headers['content-encoding'] &&
        COMPRESSIBLE.test(String(headers['content-type'] ?? '')) &&
        length >= MIN_COMPRESS;
      if (!compress) {
        res.writeHead(upstreamRes.statusCode ?? 502, headers);
        upstreamRes.pipe(res);
        return;
      }
      delete headers['content-length'];
      headers['content-encoding'] = encoding;
      headers.vary = headers.vary ? `${headers.vary}, Accept-Encoding` : 'Accept-Encoding';
      res.writeHead(upstreamRes.statusCode ?? 502, headers);
      // nén nhanh (mức thấp) vì dữ liệu API thay đổi theo từng yêu cầu
      const stream =
        encoding === 'br'
          ? zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } })
          : zlib.createGzip({ level: 6 });
      upstreamRes.pipe(stream).pipe(res);
    },
  );
  upstream.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Không kết nối được máy chủ API' }));
  });
  req.pipe(upstream);
}

function serveFile(req, res, file, cache) {
  const { raw, type, ...compressed } = loadFile(file);
  const encoding = pickEncoding(req);
  const body = (encoding && compressed[encoding]) || raw;
  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': type,
    'Cache-Control': cache,
    'Content-Length': body.length,
  };
  if (compressed.br) headers.Vary = 'Accept-Encoding';
  if (body !== raw) headers['Content-Encoding'] = encoding;
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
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
      return serveFile(req, res, file, hashed ? 'public, max-age=31536000, immutable' : 'no-cache');
    }
    // file build cũ không còn (sau khi triển khai bản mới): trả 404 để trình duyệt tự tải lại trang
    if (url.pathname.startsWith('/assets/')) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end('Not found');
    }
    // SPA: mọi đường dẫn khác trả về index.html
    return serveFile(req, res, indexHtml, 'no-cache');
  })
  .listen(port, () => {
    console.info(`SanGo [${site}] chạy tại http://localhost:${port} → API ${api.origin}`);
  });
