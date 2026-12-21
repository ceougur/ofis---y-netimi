import { ac, EK } from './ortak.mjs';
const [,, url, saat, ad, ...adlar] = process.argv;
const { b, page } = await ac(url, saat, { height: 1100 });
const M = () => page.locator('section.hof-modal').last();
await page.click('text=Cari'); await page.waitForTimeout(1500);
let i = 0;
for (const n of adlar) {
  await M().getByText(n, { exact: true }).first().click(); await page.waitForTimeout(2000);
  await page.screenshot({ path: EK + `/${ad}-${i++}.png` });
  console.log('==', n, (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1600));
  await M().getByRole('button', { name: /Liste/ }).first().click(); await page.waitForTimeout(1200);
}
await b.close();
