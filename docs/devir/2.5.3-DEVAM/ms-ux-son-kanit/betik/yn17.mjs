import { ac, EK } from './ortak.mjs';
const [,, url, saat] = process.argv;
const { b, page } = await ac(url, saat, { height: 1600 });
const resp = []; page.on('response', async r => { if (r.request().method() !== 'GET' && r.url().includes('/api/')) resp.push(r.status() + ' ' + r.url().replace(url,'') + ' ' + (await r.text()).slice(0, 500)); });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
await page.getByText('Devri Geri Al', { exact: true }).first().click(); await page.waitForTimeout(3000);
const M = page.locator('section.hof-modal').last();
const ins = M.locator('input:visible, textarea:visible');
const n = await ins.count(); const desc = [];
for (let i = 0; i < n; i++) desc.push(await ins.nth(i).evaluate(e => `${e.tagName}:${e.type}:${e.name}:${e.value}`));
console.log(desc.join(' | '));
for (let i = 0; i < n; i++) { const el = ins.nth(i); const [t, ty, nm, v] = desc[i].split(':');
  if (ty === 'checkbox') { await el.check(); continue; }
  if (nm === 'parola') { await el.pressSequentially('Ms-Ux-2026!', { delay: 20 }); continue; }
  if (t === 'TEXTAREA') { await el.pressSequentially('Aralık düzeltmesi Devri Yenile ile yapılamadı', { delay: 10 }); continue; }
  if (nm === 'sozcuk') { await el.fill(''); await el.pressSequentially('GERİ AL', { delay: 30 }); continue; }
  if (/kod|company/i.test(nm) && !v) { await el.pressSequentially('001', { delay: 30 }); continue; }
}
await page.waitForTimeout(800); console.log('PAROLA', await M.locator('input[name=parola]').evaluate(e => [e.type, getComputedStyle(e).webkitTextSecurity, e.autocomplete].join('/'))); console.log('NEDEN', await M.locator('#hof-devir-geri-al-neden').innerText().catch(()=> '-'));
await page.screenshot({ path: EK + `/yn17-gerial-dolu.png`, fullPage: true });
await M.getByRole('button', { name: 'Geri Al', exact: true }).click(); await page.waitForTimeout(15000);
console.log('YANIT', resp.join('\n'));
console.log((await page.locator('#adm-app').innerText()).split('\n').filter(Boolean).slice(11, 50).join('\n'));
await page.screenshot({ path: EK + `/yn17-gerial-sonra.png`, fullPage: true });
await b.close();
