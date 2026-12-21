import { ac, EK } from './ortak.mjs';
const [,, url, saat, ad] = process.argv;
const { b, page } = await ac(url, saat, { height: 1600 });
const resp = []; page.on('response', async r => { if (r.request().method() !== 'GET' && r.url().includes('/api/')) resp.push(r.status() + ' ' + r.url().replace(url,'') + ' ' + (await r.text()).slice(0, 600)); });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
await page.getByRole('button', { name: 'Bitir', exact: true }).click(); await page.waitForTimeout(2500);
const M = page.locator('section.hof-modal').last();
if (await M.count()) { console.log('PENCERE', (await M.innerText()).slice(0, 1500)); await page.screenshot({ path: EK + `/${ad}-pencere.png` });
  const ok = M.locator('button').filter({ hasText: /Bitir|Onayla|Uygula/ }).last(); console.log('ONAY', await ok.innerText()); await ok.click(); await page.waitForTimeout(12000); }
console.log('YANIT', resp.join('\n'));
console.log((await page.locator('#adm-app').innerText()).split('\n').filter(Boolean).slice(0, 60).join('\n'));
await page.screenshot({ path: EK + `/${ad}.png`, fullPage: true });
await b.close();
