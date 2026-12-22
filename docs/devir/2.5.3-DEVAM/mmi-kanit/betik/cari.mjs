import { oturum, menu, ust, alanlar } from './ortak.mjs';
const [cari, dugme, tutar, tarih, aciklama, etiket] = process.argv.slice(2);
const { browser, page, istekler } = await oturum();
await menu(page, 'Cari');
await ust(page).getByText(cari).first().click();
await page.waitForTimeout(1500);
console.log('KART:\n' + (await ust(page).innerText()).slice(0, 1200));
if (dugme) {
  await ust(page).getByRole('button', { name: dugme, exact: true }).first().click();
  await page.waitForTimeout(1200);
  const d = ust(page);
  console.log('FORM:\n' + (await d.innerText()).slice(0, 1500));
  console.log(await alanlar(d));
  if (tutar) {
    const tt = d.locator('input[name=amount], input[name=tutar]').first();
    await tt.fill(tutar);
    if (tarih) await d.locator('input[type=date]').first().fill(tarih);
    const ac = d.locator('textarea[name=description], input[name=description], textarea[name=note], input[name=note]').first();
    if (await ac.count()) await ac.fill(aciklama || '');
    await page.screenshot({ path: `/root/destek-ortam/mmi/ekran/cari-${etiket}-form.png` });
    const kb = d.getByRole('button', { name: process.env.KAYDET || dugme, exact: true }).last();
    await kb.click();
    await page.waitForTimeout(2000);
    if ((await ust(page).innerText()).includes('ONAY')) { console.log('ONAY: ' + (await ust(page).innerText()).slice(0,800)); await ust(page).getByRole('button').last().click(); await page.waitForTimeout(2000);} 
    console.log('SONRA:\n' + (await ust(page).innerText()).slice(0, 2500));
    console.log(istekler.filter(x => /^(POST|PUT|PATCH|DELETE)/.test(x) && !x.includes('expiry') && !x.includes('login')).join('\n'));
  }
}
await browser.close();
