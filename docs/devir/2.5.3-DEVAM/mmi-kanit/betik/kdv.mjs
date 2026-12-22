import { oturum, menu, ust, alanlar } from './ortak.mjs';
const [islem, etiket] = process.argv.slice(2);
const { browser, page, istekler } = await oturum();
await menu(page, 'Raporlar');
await ust(page).getByText('Tüm Raporlar', { exact: true }).click();
await page.waitForTimeout(1200);
await ust(page).getByText('KDV Özeti (Beyanname Hazırlığı)', { exact: true }).first().click();
await page.waitForTimeout(1500);
await ust(page).getByText('Tüm Zamanlar', { exact: true }).first().click().catch(()=>{});
await page.waitForTimeout(500);
const on = ust(page).getByRole('button', { name: 'Ön İzle' }); if (await on.count()) { await on.first().click(); await page.waitForTimeout(2000); }
const t = await ust(page).innerText(); const i = t.indexOf('KDV Özeti', t.indexOf('İşlem Geçmişi'));
console.log(t.slice(i, i + 5000));
await page.screenshot({ path: `/root/destek-ortam/mmi/ekran/kdv-${etiket}.png`, fullPage: true });
if (islem === 'mahsup') {
  await ust(page).getByRole('button', { name: /KDV Mahsup Fişi Oluştur/ }).first().click();
  await page.waitForTimeout(1500);
  const d = ust(page);
  console.log('MAHSUP:\n' + (await d.innerText()).slice(0, 2000));
  console.log(await alanlar(d));
  await page.screenshot({ path: `/root/destek-ortam/mmi/ekran/kdv-${etiket}-mahsup.png` });
  if (process.env.OLUSTUR) { await d.getByRole('button', { name: 'Mahsup Fişini Oluştur', exact: true }).click(); await page.waitForTimeout(1500); if ((await ust(page).innerText()).includes('ONAY')) { console.log('ONAY: ' + (await ust(page).innerText()).slice(0,600)); await ust(page).getByRole('button').last().click(); await page.waitForTimeout(2000);} console.log('SONRA:\n' + (await ust(page).innerText()).slice(0, 1500)); }
}
await browser.close();
