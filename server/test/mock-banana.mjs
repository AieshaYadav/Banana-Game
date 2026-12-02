// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
// Fake Banana API for tests. MOCK_MODE=base64 (default) or MOCK_MODE=link (what the real API returns).
// Optional: PUZZLE_IMAGE=/path/to/image.png to serve a bigger picture.
import http from 'node:http';
import fs from 'node:fs';

const TINY = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const file = process.env.PUZZLE_IMAGE;
const PNG_B64 = file && fs.existsSync(file) ? fs.readFileSync(file).toString('base64') : TINY;
const mode = process.env.MOCK_MODE || 'base64';
const port = Number(process.env.MOCK_PORT || 5055);
let last = null;

http.createServer((req, res) => {
  if (req.url.startsWith('/last')) return res.end(JSON.stringify({ solution: last }));
  if (req.url.startsWith('/img.png')) { res.setHeader('Content-Type', 'image/png'); return res.end(Buffer.from(PNG_B64, 'base64')); }
  last = Math.floor(Math.random() * 10);
  res.setHeader('Content-Type', 'application/json');
  const question = mode === 'link' ? `http://127.0.0.1:${port}/img.png` : PNG_B64;
  res.end(JSON.stringify({ question, solution: last }));
}).listen(port);
