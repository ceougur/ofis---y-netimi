import { ac, EK } from './ortak.mjs';
const [,, url, saat] = process.argv;
const { b, page } = await ac(url, saat, { height: 1600 });
const resp = []; page.on('response', async r => { if (r.request().method() !== 'GET' && r.url().includes('/api/')) resp.push(r.status() + ' ' + r.url().replace(url,'') + ' ' + (await r.text()).slice(0, 300)); });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
await page.getByRole('button', { name: 'Vazgeç', exact: true }).first().click(); await page.waitForTimeout(1500);
await page.locator('section.hof-modal').last().getByRole('button', { name: 'Vazgeç', exact: true }).click(); await page.waitForTimeout(5000);
console.log('YANIT', resp.join('\n'));
console.log((await page.locator('#adm-app').innerText()).split('\n').filter(Boolean).slice(11, 30).join('\n'));
// Devri Geri Al
await page.getByRole('button', { name: 'Devri Geri Al', exact: true }).first().click(); await page.waitForTimeout(2500);
const M = page.locator('section.hof-modal').last();
console.log('GERIAL', (await M.innerText()).slice(0, 3000));
await page.screenshot({ path: EK + `/yn15-gerial-pencere.png`, fullPage: true });
await b.close();
