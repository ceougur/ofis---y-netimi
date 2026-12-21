import { ac, EK } from './ortak.mjs';
import fs from 'node:fs';
const [,, url, saat, user, ad] = process.argv;
const { b, page } = await ac(url, saat, { height: 1100, user });
await page.getByText('001 · Şirket 1').first().click(); await page.waitForTimeout(1200);
await page.getByText('001 · Şirket 1 · 2026 (Arşiv)').first().click(); await page.waitForTimeout(3500);
const t = await page.locator('body').innerText();
console.log('GECIKTI-BANDI', /GECİKTİ/.test(t), (t.match(/[^\n]*GECİKTİ[^\n]*/)||[''])[0]);
const href = await page.getByText('Devir Raporu - PDF').first().evaluate(e => (e.closest('a')||e).getAttribute('href') || e.outerHTML.slice(0,300));
console.log('HREF', href);
if (href && href.startsWith('/')) { const r = await page.context().request.get(url + href); console.log('INDIR', r.status(), r.headers()['content-type']); fs.writeFileSync(`/root/destek-ortam/ms-ux-son/tmp/${ad}.pdf`, await r.body()); }
await page.screenshot({ path: EK + `/${ad}-arsiv.png` });
await b.close();
