import { oturum, menu, ust } from './ortak.mjs';
const { browser, page } = await oturum();
await menu(page, 'Banka');
await ust(page).getByText('Hareketler', { exact: true }).first().click(); await page.waitForTimeout(1200);
const t = await ust(page).innerText(); const i = t.indexOf('Diğer İşlem'); console.log('HAREKETLER ÇEVRESİ: ' + t.slice(Math.max(0,i-300), i+200).replace(/\n/g,' | '));
await ust(page).getByText(/Diğer İşlem/).first().click();
await page.waitForTimeout(1200);
const d = ust(page);
const gl0 = await d.locator('select[name=gl]').evaluate(s => ({v: s.value, gor: !!s.offsetParent, txt: s.options[s.selectedIndex].text}));
console.log('ACILIS gl', gl0);
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/banka4-acilis.png' });
// insan gibi: tür kutusuna tıkla, klavyeyle Diğer Gider seç
await d.locator('select[name=type]').focus();
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(800);
const gl1 = await d.locator('select[name=gl]').evaluate(s => ({v: s.value, gor: !!s.offsetParent, txt: s.options[s.selectedIndex].text, tur: s.form ? s.form.querySelector('select[name=type]').value : ''}));
console.log('DIGER GIDER SECILINCE gl', gl1);
await page.screenshot({ path: '/root/destek-ortam/mmi/ekran/banka4-digergider-653.png' });
await browser.close();
