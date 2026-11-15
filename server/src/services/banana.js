// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
// Interoperability: this file talks to Marc Conrad's Banana API (https://marcconrad.com/uob/banana/doc.php)
// over HTTP(S) using the REST style, exchanging JSON: { "question": <image link or base64>, "solution": <digit> }.
import { config } from '../config.js';
import { AppError } from '../errors.js';

const MAX_IMAGE_BYTES = 3_000_000;
const DATA_URI = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/;
const BASE64 = /^[A-Za-z0-9+/=\r\n]+$/;
const SIGNATURES = [
  ['iVBOR', 'image/png'],
  ['/9j/', 'image/jpeg'],
  ['R0lGOD', 'image/gif'],
  ['UklGR', 'image/webp'],
];

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Banana API responded with ${res.status}`);
  return res.json();
}

// The API may return raw base64 or a ready-made data URI: accept both, trust neither.
function normaliseBase64(value) {
  if (value.startsWith('data:')) return DATA_URI.test(value) ? value : null;
  if (!BASE64.test(value)) return null;
  const clean = value.replace(/\s/g, '');
  const mime = SIGNATURES.find(([prefix]) => clean.startsWith(prefix))?.[1] ?? 'image/png';
  return `data:${mime};base64,${clean}`;
}

// The real API returns an image LINK. We download it on the server, so the browser
// never sees the link. Only hosts on the allow-list are fetched (prevents SSRF).
async function downloadImage(link) {
  const url = new URL(link);
  if (!['http:', 'https:'].includes(url.protocol) || !config.banana.imageHosts.includes(url.hostname)) {
    throw new Error('Image host not allowed');
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  const type = res.headers.get('content-type') || '';
  if (!res.ok || !type.startsWith('image/')) throw new Error('Image download failed');
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > MAX_IMAGE_BYTES) throw new Error('Image too large');
  return `data:${type.split(';')[0]};base64,${buffer.toString('base64')}`;
}

async function fetchFrom(baseUrl) {
  const data = await getJson(`${baseUrl}?out=json&base64=yes`);
  const solution = Number(data.solution);
  if (!Number.isInteger(solution) || solution < 0 || solution > 9) throw new Error('Bad solution');

  const raw = String(data.question ?? data.image ?? '');
  if (!raw) throw new Error('No image in response');
  const image = /^https?:\/\//i.test(raw) ? await downloadImage(raw) : normaliseBase64(raw);
  if (!image || image.length > MAX_IMAGE_BYTES * 1.4) throw new Error('Invalid image');
  return { image, solution };
}

export async function fetchPuzzle() {
  for (const url of config.banana.apiUrls) {
    try {
      return await fetchFrom(url);
    } catch (err) {
      console.error(`[banana] ${url} failed:`, err.message);
    }
  }
  throw new AppError(502, 'The puzzle service is unavailable right now. Please try again.');
}
