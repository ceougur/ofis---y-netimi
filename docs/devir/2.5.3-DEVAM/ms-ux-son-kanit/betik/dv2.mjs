import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat, ad='dv2', ...adimlar] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1600, width: 1500 });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
const body = () => page.locator('body');
const metin = async () => { const t = (await body().innerText()).replace(/\n+/g,' / '); const i = t.indexOf('/ 1 / Başlangıç'); return t.slice(i > 0 ? i : 0); };
await page.getByRole('button', { name: /Yıl Sonu Devrini Başlat|Devre Devam|Sürdür/ }).first().click(); await page.waitForTimeout(2000);
let n = 0;
for (const a of ['İleri', ...adimlar]) {
  if (a.startsWith('sec:')) { const [, v] = a.split(':'); await page.getByLabel(v).check(); continue; }
  if (a.startsWith('yaz:')) { const [, v] = a.split(':'); const inp = page.locator('input[type=text]:visible').last(); await inp.pressSequentially(v, { delay: 60 }); continue; }
  await page.getByRole('button', { name: a, exact: true }).last().click(); await page.waitForTimeout(a === 'Devri Başlat' ? 15000 : 4000);
  await page.screenshot({ path: EK + `/${ad}-${n}.png`, fullPage: true });
  console.log(`== ${a}`, (await metin()).slice(0, 4500));
  n++;
}
await dump(body, 30);
istekler(kayit);
await b.close();
