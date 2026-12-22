import { oturum, menu, ust, alanlar } from './ortak.mjs';
const [kaydet] = process.argv.slice(2);
const { browser, page, istekler } = await oturum();
await menu(page, 'Banka');
await page.waitForTimeout(1500);
const g = ust(page).getByRole('button', { name: "Genel Bakış'a Git" });
if (await g.count()) { await g.click(); await page.waitForTimeout(1200); }
await ust(page).getByText('Hareketler', { exact: true }).first().click(); await page.waitForTimeout(1200);
console.log((await ust(page).innerText()).slice(0,600));
await ust(page).getByText(/Diğer İşlem/).first().click();
await page.waitForTimeout(1200);
let d = ust(page);
console.log('FORM:\n' + (await d.innerText()).slice(0, 1500));
console.log(await alanlar(d));
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/banka3-form.png' });
const tur = d.locator('select').first();
const opts = await tur.evaluate(s => [...s.options].map(o=>o.value+'='+o.text));
console.log(opts);
const dg = opts.find(o => o.includes('Diğer Gider'));
if (dg) { await tur.selectOption(dg.split('=')[0]); await page.waitForTimeout(1000); }
d = ust(page);
console.log('FORM2:\n' + (await d.innerText()).slice(0, 1800));
console.log(await alanlar(d));
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/banka3-digergider.png' });
if (kaydet) {
  await d.locator('input[name=amount]').fill('9.000');
  await d.locator('input[type=date]').first().fill('2026-03-19');
  const ac = d.locator('input[name=description], input[name=note], textarea').first(); if (await ac.count()) await ac.fill('Mart ofis kirası (faturasız)');
  await d.getByRole('button', { name: /Kaydet/ }).last().click();
  await page.waitForTimeout(1500);
  if ((await ust(page).innerText()).includes('ONAY')) { console.log('ONAY: ' + (await ust(page).innerText()).slice(0,800)); await ust(page).getByRole('button').last().click(); await page.waitForTimeout(2000);}
  console.log(istekler.filter(x => /^(POST|PUT)/.test(x) && !x.includes('expiry') && !x.includes('login')).join('\n'));
}
await browser.close();
