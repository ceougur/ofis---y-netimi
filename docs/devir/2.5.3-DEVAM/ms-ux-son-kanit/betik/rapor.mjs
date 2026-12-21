import { ac, EK } from './ortak.mjs';
const [,, url, saat, ad, rapor, bas, bit, kisa] = process.argv;
const { b, page } = await ac(url, saat, { height: 1400, width: 1500 });
const M = () => page.locator('section.hof-modal').last();
const get = [];
page.on('request', r => { if (r.url().includes('/api/') && r.method()==='GET' && /report/i.test(r.url())) get.push(r.url().replace(url,'').split('&hofPage')[0]); });
await page.click('text=Raporlar'); await page.waitForTimeout(1500);
await M().getByText('Tüm Raporlar', { exact: true }).first().click(); await page.waitForTimeout(1500);
await M().getByText(rapor, { exact: true }).first().click(); await page.waitForTimeout(1500);
if (bas) { const d = M().locator('input[type=date]'); await d.nth(0).fill(bas); await d.nth(1).fill(bit); }
await M().getByRole('button', { name: 'Ön İzle' }).click(); await page.waitForTimeout(3000);
await page.screenshot({ path: EK + `/${ad}.png`, fullPage: true });
const t = (await M().innerText());
const i = t.indexOf('Ön İzle');
console.log(t.slice(i, i + (+kisa || 6000)).replace(/\n+/g,' / '));
console.log('GET', get.join(' ; ').slice(0, 600));
await b.close();
