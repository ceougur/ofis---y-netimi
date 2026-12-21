import { ac, EK } from './ortak.mjs';
import { dump, istekler } from './dump.mjs';
const [,, url, saat] = process.argv;
const { b, page, kayit, api } = await ac(url, saat, { height: 1000 });
const M = () => page.locator('section.hof-modal').last();
const T = async () => (await M().innerText()).replace(/\n+/g,' / ');
await page.click('text=Taksitler'); await page.waitForTimeout(2000);
await M().getByText('Yıldız Otomotiv').first().click(); await page.waitForTimeout(2000);
await M().getByRole('button', { name: 'Kartı Kapat' }).click(); await page.waitForTimeout(1500);
console.log('KAPAT-DLG', (await T()).slice(0, 900));
await page.screenshot({ path: EK + '/u5-kapat-dlg.png' });
await M().locator('button').last().click(); await page.waitForTimeout(2000);
console.log('KAPANDI', (await T()).slice(0, 700));
await page.screenshot({ path: EK + '/u5-kapandi.png' });
const tb = M().getByRole('button', { name: '+ Tahsilat' });
console.log('+Tahsilat sayısı', await tb.count(), await tb.count() ? await tb.first().isEnabled() : '-');
istekler(kayit);
// API ile kapalı karta tahsilat dene
const S = JSON.parse(await (await import('node:fs')).promises.readFile('/root/destek-ortam/ms-ux-son/s1.json','utf8'));
const r = await api('POST', `/api/workspace/plans/${S.f5.planId}/entries?hofCompany=sirket-001`, { amount:'300', date:'2027-01-20', method:'cash', itemId:'', note:'', kind:'in' });
console.log('KAPALI KARTA TAHSILAT', r.s, JSON.stringify(r.b).slice(0, 500));
const yb = M().getByRole('button', { name: /Yeniden Aç|Kartı Aç/ });
console.log('Yeniden Aç sayısı', await yb.count());
if (await yb.count()) { await yb.first().click(); await page.waitForTimeout(1500); const d = M(); if (/Yeniden|Onay|ONAY/.test(await T())) { await page.screenshot({ path: EK + '/u5-yeniden-dlg.png' }); console.log('YDLG', (await T()).slice(0,600)); await M().locator('button').last().click(); await page.waitForTimeout(2000);} }
console.log('ACILDI', (await T()).slice(0, 500));
istekler(kayit);
const r2 = await api('POST', `/api/workspace/plans/${S.f5.planId}/entries?hofCompany=sirket-001`, { amount:'300', date:'2027-01-20', method:'cash', itemId:'', note:'', kind:'in' });
console.log('YENIDEN ACIK KARTA TAHSILAT', r2.s, JSON.stringify(r2.b).slice(0, 300));
await b.close();
