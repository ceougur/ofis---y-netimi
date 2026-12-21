import { ac, EK } from './ortak.mjs';
const [,, url, saat] = process.argv;
const { b, page } = await ac(url, saat, { width: 390, height: 844 });
const tasma = async (ad) => { const r = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); console.log(ad, 'scrollWidth/clientWidth', r.join('/')); await page.screenshot({ path: EK + `/ui1-${ad}.png`, fullPage: true }); };
await tasma('ana');
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
await tasma('devir-kart');
// geniş tablo içi taşma
const t = await page.evaluate(() => [...document.querySelectorAll('#adm-app table')].map(x => { const p = x.parentElement; return [x.scrollWidth, p.clientWidth, getComputedStyle(p).overflowX].join('/'); }));
console.log('TABLO', JSON.stringify(t));
await page.getByRole('button', { name: 'Devri Yenile', exact: true }).first().click().catch(() => {}); await page.waitForTimeout(2000);
await tasma('yenile-pencere');
await page.keyboard.press('Escape'); await page.waitForTimeout(800);
console.log('ESC sonrası pencere açık mı', await page.locator('section.hof-modal:visible').count());
await page.getByText('Devir Raporu', { exact: true }).first().click().catch(e => console.log('RAPOR-YOK', String(e).slice(0, 80))); await page.waitForTimeout(2500);
await tasma('devir-raporu');
await b.close();
