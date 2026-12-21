import { chromium } from 'playwright';
import fs from 'node:fs';
export const EK = '/root/destek-ortam/ms-ux-son/ekran';
export async function ac(url, saat, { width = 1400, height = 900, user = 'admin', pass = 'Ms-Ux-2026!', log = true } = {}) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width, height }, acceptDownloads: true, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date(saat) });
  const kayit = [];
  page.on('request', r => { if (log && r.url().includes('/api/') && r.method() !== 'GET') kayit.push({ m: r.method(), u: r.url().replace(url, ''), h: r.headers(), d: r.postData() }); });
  page.on('pageerror', e => kayit.push({ hata: String(e) }));
  await page.goto(url);
  await page.fill('input[name=username]', user);
  await page.fill('input[name=password]', pass);
  await page.click('button[type=submit]');
  await page.waitForTimeout(2500);
  const api = async (m, p, body) => page.evaluate(async ([m, p, body]) => {
    const csrf = document.cookie.split('; ').find(c => /csrf|xsrf/i.test(c));
    const h = { 'Content-Type': 'application/json' };
    if (csrf) h['X-CSRF-Token'] = decodeURIComponent(csrf.split('=')[1]);
    const r = await fetch(p, { method: m, headers: h, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
    let t = await r.text(); try { t = JSON.parse(t); } catch {}
    return { s: r.status, b: t };
  }, [m, p, body]);
  return { b, ctx, page, kayit, api };
}
export const yaz = (f, o) => fs.writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o, null, 2));
