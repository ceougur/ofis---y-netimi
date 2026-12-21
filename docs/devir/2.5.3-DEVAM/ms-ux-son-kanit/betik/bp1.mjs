import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1200 });
const M = () => page.locator('section.hof-modal').last();
await page.getByText('Banka', { exact: true }).first().click(); await page.waitForTimeout(2000);
for (let i = 0; i < 4; i++) { const at = M().getByRole('button', { name: /Bu Adımı Atla|Genel Bakış'a Git/ }); if (await at.count()) { await at.first().click(); await page.waitForTimeout(1200); } }
await M().getByText('Hareketler', { exact: true }).first().click(); await page.waitForTimeout(1500);
console.log('BTN', await M().locator('button').evaluateAll(e=>e.filter(x=>x.offsetParent).map(x=>x.innerText.trim()).join(' | ')));
const pl = M().getByRole('button', { name: /Planlı İşlem/ }).first();
await pl.click(); await page.waitForTimeout(1500);
console.log('FORM', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1500));
await dump(M);
const tur = M().locator('select[name=type]'); if (await tur.count()) { await tur.selectOption('other_out'); await page.waitForTimeout(800); console.log('GIDER', (await M().innerText()).replace(/\n+/g,' / ').slice(0, 1500)); await dump(M); }
await page.screenshot({ path: EK + '/bp1-form.png' });
istekler(kayit);
await b.close();
