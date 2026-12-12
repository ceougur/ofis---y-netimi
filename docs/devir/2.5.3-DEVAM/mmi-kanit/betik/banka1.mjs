import { oturum, menu, ust, alanlar } from './ortak.mjs';
const { browser, page, istekler } = await oturum();
await menu(page, 'Banka');
await page.waitForTimeout(1500);
console.log((await ust(page).innerText()).slice(0, 1800));
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/banka1.png' });
await browser.close();
