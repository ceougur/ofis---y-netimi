// KABUL (EKRAN) — TEK hücre: kilit isteğinin yanıtı 33 saniye sonra gelir (gerçek bekleyiş); 30 saniyede "yanıt vermedi" denmez.
import { hucre, esit, bitir, uyu } from "./ortak.mjs";
import { v, gun, kilitle, durum, bekle, kilit, PUT, hazir, bildirim, kapali, YAZI, kapat } from "./kilit-ortak.mjs";
const BUGUN_TUTMAZ = ["B1"];
await hazir("");
v.kural = r => (PUT(r) ? { bekle: uyu(33_000) } : null);
await hucre("B1", "33 saniyelik kilit: 31,5. saniyede yazı ve kapalı düğmeler sürer, hata yok; sonra yeni gün", async () => {
  await gun.fill("2026-12-31"); await kilitle.click(); const t = Date.now();
  let hata = false;
  while (Date.now() - t < 31_500) { hata ||= /zamanında yanıt vermedi/.test(await bildirim()); await uyu(250); }
  const ara = [await durum(), (await kapali())[0], hata];
  await bekle(async () => (await durum()) === "31.12.2026 ve öncesi kilitli.", 8000);
  return esit([`Kilit uygulanıyor…${YAZI}`, true, false, "31.12.2026 ve öncesi kilitli.", "2026-12-31"], [...ara, await durum(), await kilit()]);
});
bitir(BUGUN_TUTMAZ);
await kapat();
