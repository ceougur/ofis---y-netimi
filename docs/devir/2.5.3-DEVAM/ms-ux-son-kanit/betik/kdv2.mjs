import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat, ad='kdv2', onayla='0'] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1300, width: 1500 });
const M = () => page.locator('section.hof-modal').last();
await page.click('text=Raporlar'); await page.waitForTimeout(1500);
await M().getByText('Tüm Raporlar', { exact: true }).first().click(); await page.waitForTimeout(1500);
await M().getByText(/^KDV Özeti/).first().click(); await page.waitForTimeout(1500);
await M().getByRole('button', { name: /KDV Mahsup Fişi Oluştur/ }).click(); await page.waitForTimeout(2000);
await M().getByRole('button', { name: 'Sırayla Mahsup Et' }).click(); await page.waitForTimeout(2500);
await page.screenshot({ path: EK + `/${ad}-0.png` });
console.log((await M().innerText()).replace(/\n+/g,' / ').slice(0, 3000));
await dump(M);
if (onayla === '1') {
  const bt = M().getByRole('button', { name: /Mahsup Et|Onayla|Oluştur/ }).last();
  console.log('BAS', await bt.innerText());
  await bt.click(); await page.waitForTimeout(4000);
  await page.screenshot({ path: EK + `/${ad}-1.png` });
  console.log('SONRA', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 3000));
}
istekler(kayit);
await b.close();
