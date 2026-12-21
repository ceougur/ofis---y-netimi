// iki sekme: A devir sihirbazında Onay adımındayken B 2026'ya kayıt girer; A Devri Başlat
import { ac, EK } from './ortak.mjs';
import { mk } from './islem.mjs';
const [,, url, saat] = process.argv;
const { b, page, ctx, api } = await ac(url, saat, { height: 1600, width: 1500 });
const resp = []; page.on('response', async r => { if (r.request().method() !== 'GET' && r.url().includes('/api/admin/devir')) resp.push(r.status() + ' ' + r.url().replace(url,'') + ' ' + (await r.text()).slice(0, 700)); });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2500);
await page.getByText('Yıl Sonu Devri', { exact: true }).first().click(); await page.waitForTimeout(2500);
await page.getByRole('button', { name: /Yıl Sonu Devrini Başlat/ }).first().click(); await page.waitForTimeout(2000);
for (const w of [4000, 2000, 5000, 2500]) { await page.getByRole('button', { name: 'İleri', exact: true }).click(); await page.waitForTimeout(w); }
console.log('A ONAY ADIMINDA');
// sekme B
const p2 = await ctx.newPage(); await p2.goto(url + '/'); await p2.waitForTimeout(2500);
const api2 = async (m, p, body) => p2.evaluate(async ([m, p, body]) => { const r = await fetch(p, { method: m, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return [r.status, (await r.text()).slice(0, 300)]; }, [m, p, body]);
console.log('B kilit', JSON.stringify(await api2('PUT', '/api/admin/period-lock?hofCompany=sirket-001', { lockedUntil: '2026-11-30' })));
const acc = (await api('GET', '/api/workspace/accounts?hofCompany=sirket-001')).b.data.accounts; const z = acc.find(a => a.name === 'Zeta Kırtasiye');
console.log('B kayıt', JSON.stringify(await api2('POST', `/api/workspace/accounts/${z.id}/entries?hofCompany=sirket-001`, { amount: '50', date: '2026-12-30', dueDate: '', expectedDate: '', note: 'iki sekme 2', kind: 'credit' })));
console.log('B kilit geri', JSON.stringify(await api2('PUT', '/api/admin/period-lock?hofCompany=sirket-001', { lockedUntil: '2026-12-31' })));
await p2.close();
await page.bringToFront();
const kod = page.locator('input[type=text]:visible').last(); await kod.fill(''); await kod.pressSequentially('001', { delay: 60 });
await page.getByRole('button', { name: 'Devri Başlat', exact: true }).click(); for (const w of [700, 1500, 3000]) { await page.waitForTimeout(w); console.log('ANI', w, (await page.locator('body').innerText()).replace(/\n+/g, ' / ').match(/.{0,80}(Ön İzlemeden Sonra|kayıt girildi).{0,200}/i)?.[0]); await page.screenshot({ path: EK + '/ts2-' + w + '.png' }); } await page.waitForTimeout(8000);
console.log('YANIT', resp.join('\n'));
const t = (await page.locator('#adm-app').innerText()).split('\n').filter(Boolean); console.log(t.slice(10, 45).join('\n'));
await page.screenshot({ path: EK + '/ts1-sonuc.png', fullPage: true });
await b.close();
