import { ac, EK } from './ortak.mjs';
const [,, url, saat, ad, tarih='2026-12-30'] = process.argv;
const { b, page } = await ac(url, saat, { height: 1400 });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
let git = page.getByText('Düzeltme Oturumuna Git', { exact: true });
if (!(await git.count())) {
  await page.getByRole('button', { name: 'Devri Yenile', exact: true }).first().click(); await page.waitForTimeout(2000);
  const M = page.locator('section.hof-modal').last();
  await M.locator('input[name=uyari]').check();
  await M.locator('textarea[name=gerekce]').pressSequentially('Geç gelen Aralık belgesi', { delay: 20 });
  await M.getByRole('button', { name: 'Düzeltme Oturumunu Aç' }).click(); await page.waitForTimeout(6000);
  git = page.getByText('Düzeltme Oturumuna Git', { exact: true });
}
const href = await git.first().getAttribute('href'); console.log('HREF', href);
await page.goto(url + href); await page.waitForTimeout(3000);
const resp = []; page.on('response', async r => { if (r.request().method() !== 'GET' && r.url().includes('/api/')) resp.push(r.status() + ' ' + (await r.text()).slice(0, 300)); });
const M = () => page.locator('section.hof-modal').last();
await page.click('text=Cari'); await page.waitForTimeout(1500);
await M().getByText('Zeta Kırtasiye', { exact: true }).first().click(); await page.waitForTimeout(2000);
await M().getByRole('button', { name: 'Alacak Yaz' }).click(); await page.waitForTimeout(1500);
await M().locator('input[name=amount]').pressSequentially('100', { delay: 40 });
await M().locator('input[type=date]').first().fill(tarih);
await M().locator('button[type=submit]').last().click(); await page.waitForTimeout(2500);
console.log('YANIT', resp.join('\n'));
await page.screenshot({ path: EK + `/${ad}.png` });
await b.close();
