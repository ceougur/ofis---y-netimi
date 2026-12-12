import { oturum, menu, ust } from './ortak.mjs';
const { browser, page, istekler } = await oturum();
await menu(page, 'Raporlar');
await page.waitForTimeout(1000);
console.log((await ust(page).innerText()).slice(0, 2500));
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/k8-raporlar.png' });
await browser.close();
