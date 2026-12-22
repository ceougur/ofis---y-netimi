import { oturum, menu, ust } from './ortak.mjs';
const { browser, page, istekler } = await oturum();
await menu(page, 'Raporlar');
await ust(page).getByText('Tüm Raporlar', { exact: true }).click();
await page.waitForTimeout(1500);
console.log((await ust(page).innerText()).slice(0, 3000));
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/k9-tumraporlar.png' });
await browser.close();
