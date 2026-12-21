import { ac, EK } from './ortak.mjs';
const [,, url, saat] = process.argv;
const { b, page } = await ac(url, saat, { height: 1600 });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
const d = page.getByText('Duruma Dön', { exact: true }); if (await d.count()) { await d.first().click(); await page.waitForTimeout(2000); }
await page.getByText('Devri Geri Al', { exact: true }).first().click(); await page.waitForTimeout(3000);
const M = page.locator('section.hof-modal').last();
if (await M.count() && await M.isVisible()) console.log('PENCERE', (await M.innerText()).slice(0, 3000));
else console.log('SAYFA', (await page.locator('#adm-app').innerText()).split('\n').filter(Boolean).slice(11, 60).join('\n'));
await page.screenshot({ path: EK + `/yn16-gerial.png`, fullPage: true });
await b.close();
