import { ac, EK } from './ortak.mjs';
import { istekler } from './dump.mjs';
const [,, url, saat, tarih, ad] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1200 });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2000);
await page.getByText('Sistem', { exact: true }).first().click(); await page.waitForTimeout(1500);
const kart = page.locator('#adm-period-date').locator('xpath=ancestor::section[1]');
await kart.scrollIntoViewIfNeeded();
await kart.screenshot({ path: EK + `/${ad}-once.png` });
await page.fill('#adm-period-date', tarih); await page.click('#adm-period-save'); await page.waitForTimeout(2000);
const dlg = page.locator('section.hof-modal').last();
if (await dlg.count() && await dlg.isVisible()) { console.log('DLG', (await dlg.innerText()).slice(0,1500)); await page.screenshot({ path: EK + `/${ad}-dlg.png` }); await dlg.locator('button').last().click(); await page.waitForTimeout(3000); }
await kart.screenshot({ path: EK + `/${ad}-sonra.png` });
console.log('KART', (await kart.innerText()).slice(0, 1500));
istekler(kayit);
await b.close();
