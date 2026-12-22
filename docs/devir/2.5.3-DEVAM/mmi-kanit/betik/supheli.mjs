import { oturum, menu, ust, alanlar } from './ortak.mjs';
const [cari, dugme, tutar, tarih, etiket] = process.argv.slice(2);
const { browser, page, istekler } = await oturum();
await menu(page, 'Cari');
await ust(page).getByText(cari).first().click();
await page.waitForTimeout(1500);
await ust(page).getByRole('button', { name: dugme, exact: true }).first().click();
await page.waitForTimeout(1200);
const d = ust(page);
console.log('FORM:\n' + (await d.innerText()).slice(0, 1500));
console.log(await alanlar(d));
if (tarih) { await d.locator('input[type=date]').first().fill(tarih); await page.keyboard.press('Tab'); await page.waitForTimeout(1000); }
if (tutar) { await d.locator('input[name=amount]').fill(tutar); await page.keyboard.press('Tab'); await page.waitForTimeout(500); }
console.log('FORM2:\n' + (await d.innerText()).slice(0, 1500));
await page.screenshot({ path: `/root/destek-ortam/mmi/ekran/sup-${etiket}-form.png` });
await d.getByRole('button', { name: dugme, exact: true }).last().click();
await page.waitForTimeout(1500);
if ((await ust(page).innerText()).includes('ONAY')) { console.log('ONAY: ' + (await ust(page).innerText()).slice(0,800)); await ust(page).getByRole('button').last().click(); await page.waitForTimeout(2000);}
console.log(istekler.filter(x => /^(POST|PUT)/.test(x) && !x.includes('expiry') && !x.includes('login')).join('\n'));
await browser.close();
