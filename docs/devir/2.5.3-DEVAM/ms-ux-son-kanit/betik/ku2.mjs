import { ac } from './ortak.mjs';
import { istekler } from './dump.mjs';
const [,, url, saat] = process.argv;
const { b, page, kayit } = await ac(url, saat, { height: 1200 });
await page.goto(url + '/admin.html'); await page.waitForTimeout(2000);
for (const [ad, kul, rol] of [['Mehmet Muhasebe', 'muhasebe1', 'muhasebe'], ['Pelin Personel', 'personel1', 'personel']]) {
  await page.getByText('Kullanıcılar', { exact: true }).first().click(); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /Yeni Kullanıcı|Kullanıcı Ekle/ }).first().click(); await page.waitForTimeout(1200);
  const M = page.locator('section.hof-modal').last();
  await M.locator('input[name=name]').pressSequentially(ad, { delay: 30 });
  await M.locator('input[name=username]').pressSequentially(kul, { delay: 30 });
  await M.locator('select[name=role]').selectOption(rol); await page.waitForTimeout(400);
  await M.locator('input[name=password]').fill('Ms-Ux-2026!');
  await M.locator('input[name=mustChangePassword]').uncheck();
  await M.getByRole('button', { name: 'Kullanıcıyı Oluştur' }).click(); await page.waitForTimeout(2000);
}
istekler(kayit);
await b.close();
