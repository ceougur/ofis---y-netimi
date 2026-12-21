import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat, ad='dv5', basla='0', secenek=''] = process.argv;
const OUT = '/root/destek-ortam/ms-ux-son/tmp/';
const { b, page, kayit } = await ac(url, saat, { height: 1600, width: 1500 });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
const body = () => page.locator('body');
const metin = async () => { const t = (await body().innerText()).replace(/\n+/g,' / '); const i = t.indexOf('/ 1 / Başlangıç'); return t.slice(i > 0 ? i : 0); };
await page.getByRole('button', { name: /Yıl Sonu Devrini Başlat/ }).first().click(); await page.waitForTimeout(2000);
await page.getByRole('button', { name: 'İleri', exact: true }).click(); await page.waitForTimeout(4000);
await page.getByRole('button', { name: 'İleri', exact: true }).click(); await page.waitForTimeout(2000);
if (secenek) { await page.getByText(secenek, { exact: true }).first().click(); await page.waitForTimeout(500); }
await page.getByRole('button', { name: 'İleri', exact: true }).click(); await page.waitForTimeout(5000);
console.log('PDFBTN', JSON.stringify(await page.locator('button, a').evaluateAll(es => es.filter(e => /^(PDF|Excel)$/.test(e.innerText.trim())).map(e => ({t:e.tagName, x:e.innerText, d:e.disabled, href:e.getAttribute('href'), vis:!!e.offsetParent, title:e.title, next:(e.parentElement?.innerText||'').slice(0,200)})))));
const gets=[]; page.context().on('request', r => { if (/devir|report|pdf|xlsx/i.test(r.url()) && r.method()==='GET') gets.push(r.url().replace(url,'')); });
page.context().on('page', p => console.log('YENI SEKME', p.url()));
const hrefs = await page.locator('a:visible').evaluateAll(es => es.filter(e => /^(PDF|Excel)$/.test(e.innerText.trim()) && e.getAttribute('href') !== '#').map(e => e.getAttribute('href')));
for (const h of hrefs) { const r = await page.context().request.get(url + h); const f = OUT + ad + '-' + h.split('/').pop(); (await import('node:fs')).writeFileSync(f, await r.body()); console.log('INDI', r.status(), r.headers()['content-type'], f); }
console.log('GETS', gets.join(' ; ').slice(0,800));
if (basla === '1') {
  await page.getByRole('button', { name: 'İleri', exact: true }).click(); await page.waitForTimeout(2500);
  console.log('ONAY', (await metin()).slice(0, 2500));
  await dump(body, 40);
  await page.screenshot({ path: EK + `/${ad}-onay.png`, fullPage: true });
  const kod = page.locator('input[type=text]:visible').last();
  console.log('KODKUTU', await kod.inputValue()); await kod.fill(''); await kod.pressSequentially('001', { delay: 80 });
  await page.getByRole('button', { name: 'Devri Başlat', exact: true }).click();
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(5000); try { const t = await metin(); if (i>=2 && /tamamlandı|durdu|yeniden başla|hata/i.test(t)) { console.log('SONUC', t.slice(0, 3000)); break; } } catch (e) { console.log('bekle', String(e).slice(0,100)); } }
  await page.screenshot({ path: EK + `/${ad}-sonuc.png`, fullPage: true }).catch(()=>{});
}
istekler(kayit);
await b.close();
