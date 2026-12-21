import { ac, EK } from './ortak.mjs';
const [,, url, saat, user, ad] = process.argv;
const { b, page } = await ac(url, saat, { height: 1100, user });
const gets = []; page.on('request', r => { if (r.url().includes('/api/') && /devir|archive|arsiv|report\.pdf/i.test(r.url())) gets.push(r.method()+' '+r.url().replace(url,'')); });
await page.getByText('001 · Şirket 1').first().click(); await page.waitForTimeout(1500);
console.log('SECICI', (await page.locator('body').innerText()).replace(/\n+/g,' / ').slice(0, 900));
await page.screenshot({ path: EK + `/${ad}-secici.png` });
const ars = page.getByText(/Arşiv|2026/).filter({ hasText: /Arşiv/ }).first();
if (await ars.count()) { await ars.click(); await page.waitForTimeout(3000); console.log('ARSIV', (await page.locator('body').innerText()).replace(/\n+/g,' / ').slice(0, 1200)); await page.screenshot({ path: EK + `/${ad}-arsiv.png` }); }
const dr = page.getByText(/Devir Raporu/).first();
console.log('DR', await dr.count());
if (await dr.count()) { const [p] = await Promise.all([page.context().waitForEvent('page', { timeout: 8000 }).catch(()=>null), dr.click()]); await page.waitForTimeout(2000); console.log('SEKME', p ? p.url() : 'yok'); }
console.log('GETS', gets.join(' ; '));
await b.close();
