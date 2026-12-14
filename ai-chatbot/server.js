// Local development server (Vercel does not use this file).
const http = require('http');
const fs = require('fs');
const path = require('path');
try { process.loadEnvFile(); } catch {} // reads .env if present
const chat = require('./api/chat');

const files = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript'],
};

http.createServer((req, res) => {
  if (req.url === '/api/chat') {
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (obj) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
    let body = '';
    req.on('data', (chunk) => { body += chunk; if (body.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try { req.body = JSON.parse(body || '{}'); } catch { req.body = {}; }
      chat(req, res);
    });
    return;
  }
  const file = files[req.url.split('?')[0]];
  if (!file) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': `${file[1]}; charset=utf-8` });
  fs.createReadStream(path.join(__dirname, 'public', file[0])).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log(`Open http://localhost:${process.env.PORT || 3000}`));
