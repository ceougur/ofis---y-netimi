import { oturum, menu, ust, alanlar } from './ortak.mjs';
const [senaryo, cari, tarih, kalem, fiyat, kaydet] = process.argv.slice(2);
const { browser, page, istekler } = await oturum();
await menu(page, 'Fatura');
await ust(page).getByRole('button', { name: /Yeni Fatura/ }).first().click();
await page.waitForTimeout(1000);
await ust(page).getByText(senaryo, { exact: true }).click();
await page.waitForTimeout(1500);
const f = ust(page);
const c = f.locator('input[placeholder^="Cari adı"]');
await c.click(); await c.pressSequentially(cari, { delay: 40 });
await page.waitForTimeout(1000);
await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
await page.waitForTimeout(800);
await f.locator('input[type=date]').first().fill(tarih);
const ad = f.locator('input[placeholder^="Ürün ya da hizmet"]').first();
await ad.click(); await ad.pressSequentially(kalem, { delay: 30 });
await page.keyboard.press('Tab');
await page.waitForTimeout(500);
const satir = f.locator('tbody tr').first();
await satir.locator('input[placeholder="0,00"]').fill(fiyat);
await page.keyboard.press('Tab');
await page.waitForTimeout(1000);
await page.screenshot({ path: `/root/destek-ortam/mmi/ekran/k7-${kalem.replace(/\W+/g,'_')}-once.png`, fullPage: true });
console.log((await f.innerText()).slice(0, 3500));
if (kaydet) {
  await f.getByRole('button', { name: kaydet, exact: true }).click();
  await page.waitForTimeout(1500);
  const onay = ust(page);
  if ((await onay.innerText()).includes('ONAY')) { console.log('ONAY: ' + (await onay.innerText()).slice(0,600)); await onay.getByRole('button', { name: kaydet, exact: true }).click(); await page.waitForTimeout(2500); }
  const ust2 = ust(page);
  console.log('---SONRA---\n' + (await ust2.innerText()).slice(0, 2000));
  await page.screenshot({ path: `/root/destek-ortam/mmi/ekran/k7-${kalem.replace(/\W+/g,'_')}-sonra.png` });
  console.log(istekler.filter(x => /^(POST|PUT|PATCH)/.test(x) && !x.includes('expiry') && !x.includes('login')).join('\n'));
}
await browser.close();
