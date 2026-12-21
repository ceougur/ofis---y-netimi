import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat, ad='bd1', kaydet='0', hesap=''] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1200 });
const M = () => page.locator('section.hof-modal').last();
await page.getByText('Banka', { exact: true }).first().click(); await page.waitForTimeout(2000);
for (let i = 0; i < 4; i++) { const at = M().getByRole('button', { name: /Bu Adımı Atla|Genel Bakış'a Git|Kurulumu Daha Sonra/ }); if (await at.count()) { console.log('SIHIRBAZ', await at.first().innerText()); await at.first().click(); await page.waitForTimeout(1200); } }
console.log('BANKA', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 600));
await M().getByText('Hesaplar', { exact: true }).first().click();
await page.waitForTimeout(1500);
await M().getByText('Vadesiz TL').first().click(); await page.waitForTimeout(1800);
await M().getByRole('button', { name: /Diğer İşlem/ }).first().click(); await page.waitForTimeout(1500);
console.log('FORM0', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1500));
await dump(M);
const tur = M().locator('select').first();
const opts = await tur.locator('option').allTextContents(); console.log('TURLER', opts.join(' | '));
const v = await tur.locator('option', { hasText: 'Diğer Gider' }).getAttribute('value'); await tur.selectOption(v); await page.waitForTimeout(1200);
console.log('FORM1', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1800));
await dump(M);
await page.screenshot({ path: EK + `/${ad}-form.png` });
if (kaydet === '1') {
  await M().locator('input[name=amount]').pressSequentially('1500', { delay: 50 });
  const d = M().locator('input[type=date]').first(); await d.fill('2027-01-04');
  const acik = M().locator('input[name=description], input[name=note]').first(); if (await acik.count()) await acik.pressSequentially('Ocak kirası', { delay: 30 });
  if (hesap) { const hs = M().locator('select').nth(1); const ho = await hs.locator('option').allTextContents(); console.log('HESAPLAR', ho.join(' | ').slice(0, 1500)); const hv = await hs.locator('option', { hasText: hesap }).first().getAttribute('value'); await hs.selectOption(hv); await page.waitForTimeout(800); }
  await page.screenshot({ path: EK + `/${ad}-dolu.png` });
  await M().locator('button[type=submit]').last().click(); await page.waitForTimeout(2000);
  console.log('SONRA', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 800));
  const onay = M().getByRole('button', { name: /Kaydet|Onayla|Evet/ }); if (await onay.count()) { console.log('ONAY?', (await M().innerText()).slice(0,300)); }
}
istekler(kayit);
await b.close();
