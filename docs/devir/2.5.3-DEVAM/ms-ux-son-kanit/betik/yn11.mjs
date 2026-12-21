import { ac, EK } from './ortak.mjs';
const [,, url, saat, ad] = process.argv;
const { b, page } = await ac(url, saat, { height: 1600 });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
const t = await page.locator('#adm-app').innerText(); console.log(t.slice(0, 3000));
const btns = await page.locator('button:visible').allInnerTexts(); console.log('BTN', JSON.stringify(btns));
await page.screenshot({ path: EK + `/${ad}.png`, fullPage: true });
await b.close();
