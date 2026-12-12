import { oturum, menu, ust, alanlar } from './ortak.mjs';
const { browser, page, istekler } = await oturum();
await menu(page, 'Fatura');
await ust(page).getByRole('button', { name: /Yeni Fatura/ }).first().click();
await page.waitForTimeout(1000);
await ust(page).getByText('Hizmet ve Gider Alışı', { exact: true }).click();
await page.waitForTimeout(1500);
const f = ust(page);
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/k10-gideralis.png', fullPage: true });
console.log((await f.innerText()).slice(0, 3000));
console.log(await alanlar(f));
const ek = f.getByText('⋯').first();
if (await ek.count()) { await ek.click(); await page.waitForTimeout(800); console.log('---DETAY---\n' + (await ust(page).innerText()).slice(0,2000)); console.log(await alanlar(ust(page))); await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/k10-detay.png' }); }
await browser.close();
