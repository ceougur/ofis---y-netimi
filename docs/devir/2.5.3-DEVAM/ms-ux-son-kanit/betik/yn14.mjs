import { ac, EK } from './ortak.mjs';
const [,, url, saat, ad, dugme] = process.argv;
const { b, page } = await ac(url, saat, { height: 1600 });
const resp = []; page.on('response', async r => { if (r.request().method() !== 'GET' && r.url().includes('/api/')) resp.push(r.status() + ' ' + r.url().replace(url,'') + ' ' + (await r.text()).slice(0, 400)); });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
await page.getByRole('button', { name: dugme, exact: true }).first().click(); await page.waitForTimeout(2500);
const M = page.locator('section.hof-modal').last();
if (await M.count() && await M.isVisible()) { console.log('PENCERE', (await M.innerText()).slice(0, 2500)); await page.screenshot({ path: EK + `/${ad}-pencere.png`, fullPage: true }); }
console.log('YANIT', resp.join('\n'));
await b.close();
