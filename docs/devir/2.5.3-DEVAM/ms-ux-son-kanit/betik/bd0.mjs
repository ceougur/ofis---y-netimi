import { ac, EK } from './ortak.mjs';
const [,, url, saat] = process.argv;
const { b, page } = await ac(url, saat, { height: 1200 });
await page.getByText('Banka', { exact: true }).first().click(); await page.waitForTimeout(2500);
console.log('MODAL', await page.locator('section.hof-modal').count());
const t = await page.locator('section.hof-modal').last().innerText().catch(()=> 'yok'); console.log(t.replace(/\n+/g,' / ').slice(0, 1500));
await page.screenshot({ path: EK + '/bd0.png' });
await b.close();
