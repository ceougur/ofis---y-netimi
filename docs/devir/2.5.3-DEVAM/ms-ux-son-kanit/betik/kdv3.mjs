import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat, ad='kdv-geri', ay='2026-12', geriAl='1', olustur='1'] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1300, width: 1500 });
const M = () => page.locator('section.hof-modal').last();
const ac2 = async () => {
  await page.click('text=Raporlar'); await page.waitForTimeout(1500);
  await M().getByText('Tüm Raporlar', { exact: true }).first().click(); await page.waitForTimeout(1500);
  await M().getByText(/^KDV Özeti/).first().click(); await page.waitForTimeout(1500);
  await M().getByRole('button', { name: /KDV Mahsup Fişi Oluştur/ }).click(); await page.waitForTimeout(2000);
};
await ac2();
if (geriAl === '1') {
  await M().getByRole('button', { name: 'Geri Al' }).last().click(); await page.waitForTimeout(1500);
  console.log('GERIAL-DLG', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1200));
  await page.screenshot({ path: EK + `/${ad}-dlg.png` });
  await dump(M);
  const inp = M().locator('input[type=text]:visible, textarea:visible');
  if (await inp.count()) await inp.first().pressSequentially('Mahsuptan sonra alıştan iade', { delay: 30 });
  await M().getByRole('button', { name: /Geri Al/ }).last().click(); await page.waitForTimeout(3000);
  console.log('GERIAL-SONRA', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 2500));
}
if (olustur === '1') {
  await M().locator('select').first().selectOption(ay); await page.waitForTimeout(1500);
  console.log('ONIZ', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1600));
  await M().getByRole('button', { name: 'Mahsup Fişini Oluştur' }).click(); await page.waitForTimeout(2000);
  console.log('ONAYDLG', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 400));
  await M().getByRole('button', { name: 'Mahsup Fişini Oluştur' }).last().click(); await page.waitForTimeout(3000);
  await page.screenshot({ path: EK + `/${ad}-sonra.png` });
  console.log('OLUSTUR', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 3000));
}
istekler(kayit);
await b.close();
