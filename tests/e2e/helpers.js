// Serves dist/ and opens the TV and phones in a real browser.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = new URL('../../dist/', import.meta.url).pathname; export const SHOT = new URL('./shots/', import.meta.url).pathname;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
export async function stage() {
  await mkdir(SHOT, { recursive: true });
  const server = createServer(async (q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html'; try { const b = await readFile(join(ROOT, p)); r.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(0);
  const base = `http://localhost:${server.address().port}/`, browser = await chromium.launch(), shared = await browser.newContext(), errs = [];
  const page = async (name, vp, url) => { const p = await (process.env.EMU ? await browser.newContext() : shared).newPage(); await p.setViewportSize(vp); p.on('pageerror', (e) => errs.push(`${name}: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && errs.push(`${name}: ${m.text()}`)); await p.goto(url.startsWith('http') ? url : base + url); return p; };
  return { base, page, errs, close: async () => { await browser.close(); server.close(); } };
}
