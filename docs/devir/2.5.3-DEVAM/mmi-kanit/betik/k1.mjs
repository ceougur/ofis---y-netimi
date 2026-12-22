import { ac, giris } from './ortak.mjs';
const { browser, page, istekler } = await ac();
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/k1-giris.png' });
await giris(page);
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/k1-ana.png' });
console.log((await page.locator('body').innerText()).slice(0, 2000));
console.log(istekler.join('\n'));
await browser.close();
