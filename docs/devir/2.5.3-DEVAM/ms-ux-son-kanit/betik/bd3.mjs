import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat, adim='0'] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1200 });
const M = () => page.locator('section.hof-modal').last();
await page.getByText('Banka', { exact: true }).first().click(); await page.waitForTimeout(2000);
for (let i = 0; i < 4; i++) { const at = M().getByRole('button', { name: /Bu Adımı Atla|Genel Bakış'a Git/ }); if (await at.count()) { await at.first().click(); await page.waitForTimeout(1200); } }
await M().getByText('Hesaplar', { exact: true }).first().click(); await page.waitForTimeout(1500);
await M().getByText('Vadesiz TL').first().click(); await page.waitForTimeout(1800);
kayit.length = 0;
await M().getByText('Ocak kirası').first().click(); await page.waitForTimeout(1500);
console.log('DETAY', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1500));
await dump(M);
const dz = M().getByRole('button', { name: /^Düzelt$/ });
if (adim === '1' && await dz.count()) {
  await dz.first().click(); await page.waitForTimeout(1500);
  console.log('DUZELT', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1500));
  await dump(M);
  const gl = M().locator('select[name=gl]'); if (await gl.count()) { await gl.selectOption('770'); await page.waitForTimeout(600); }
  const ned = M().locator('input[name=reason], textarea').first(); if (await ned.count()) await ned.pressSequentially('Kira gideri 770 olmalı', { delay: 20 });
  await page.screenshot({ path: EK + '/bd3-duzelt.png' });
  await M().locator('button[type=submit]').last().click(); await page.waitForTimeout(2500);
  console.log('SONRA', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1200));
  await page.screenshot({ path: EK + '/bd3-sonra.png' });
}
istekler(kayit);
await b.close();
