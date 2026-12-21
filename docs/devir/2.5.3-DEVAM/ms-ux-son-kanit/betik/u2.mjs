import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat, cari, tutar, ad, avans] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1000 });
const M = () => page.locator('section.hof-modal').last();
await page.click('text=Taksitler'); await page.waitForTimeout(2000);
await M().getByText(cari).first().click(); await page.waitForTimeout(2000);
await M().getByRole('button', { name: '+ Tahsilat' }).first().click(); await page.waitForTimeout(1500);
await page.screenshot({ path: EK + `/${ad}-form.png` });
console.log('FORM', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1500));
await dump(M, 12);
const amt = M().locator('input[name=amount]');
await amt.click(); await amt.press('Control+a'); await amt.type(tutar, { delay: 80 }); await page.keyboard.press('Tab'); await page.waitForTimeout(800);
await page.screenshot({ path: EK + `/${ad}-yazildi.png` });
console.log('YAZILDI', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1500));
await M().locator('button[type=submit]').last().click(); await page.waitForTimeout(2000);
await page.screenshot({ path: EK + `/${ad}-sonuc.png` });
console.log('SONUC', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1800));
if (avans) {
  const btn = M().getByRole('button', { name: /Fazlasını Avans Yaz/ });
  if (await btn.count()) { await btn.click(); await page.waitForTimeout(2500); await page.screenshot({ path: EK + `/${ad}-avans.png` }); console.log('AVANS', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 2500)); }
  else console.log('Fazlasını Avans Yaz düğmesi YOK');
}
istekler(kayit);
await b.close();
