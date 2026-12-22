// kullanım: node rapor.mjs '<rapor adı>' <etiket> [donem]
import { oturum, menu, ust } from './ortak.mjs';
const [ad, etiket, donem] = process.argv.slice(2);
const { browser, page, istekler } = await oturum();
await menu(page, 'Raporlar');
await ust(page).getByText('Tüm Raporlar', { exact: true }).click();
await page.waitForTimeout(1200);
await ust(page).getByText(ad, { exact: true }).first().click();
await page.waitForTimeout(1500);
if (donem) { await ust(page).getByText(donem, { exact: true }).first().click(); await page.waitForTimeout(800); }
const on = ust(page).getByRole('button', { name: 'Ön İzle' });
if (await on.count()) { await on.first().click(); await page.waitForTimeout(2500); }
const t = await ust(page).innerText();
const i = t.indexOf(ad, t.indexOf('İşlem Geçmişi'));
console.log(t.slice(i >= 0 ? i : 0, (i>=0?i:0) + 9000));
await page.screenshot({ path: `/root/destek-ortam/mmi/ekran/rapor-${etiket}.png`, fullPage: true });
console.log(istekler.filter(x => x.includes('ledger') || x.includes('report') || x.includes('journal') || x.includes('muhasebe') || x.includes('trial')).slice(-5).join('\n'));
await browser.close();
