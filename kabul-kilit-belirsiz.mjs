// KABUL (EKRAN) — Dönem Kilidi: yanıtı kopan ya da 500 dönen kilit isteğinden sonra kart gerçeği yazar; Mutabakat okuması düğmeleri bekletmez.
import { hucre, esit, bitir, uyu } from "./ortak.mjs";
import { kanca, yon, v, sayfa, kart, kilitle, kaldir, gun, metin, durum, kapali, bekle, durul, kilit, PUT, GET, putSay, kapi, hazir, bildirim, YAZI, kapat } from "./kilit-ortak.mjs";
const BUGUN_TUTMAZ = ["K7", "K9", "K10", "K11", "K12", "K13", "K14"];
let k;
// ---- 4) Belirsiz sonuç
await hucre("K7", "yanıt yolda koparsa kart gerçek (yeni) günü yazar", async () => {
  await hazir("");
  v.kural = r => (PUT(r) ? { sonra: "kes" } : null);
  await gun.fill("2026-12-31"); await kilitle.click();
  await durul(async () => (await durum()) === "31.12.2026 ve öncesi kilitli.", 12000);
  return esit(["31.12.2026 ve öncesi kilitli.", "2026-12-31", 1], [await durum(), await kilit(), putSay()]);
});
await hucre("K9", "sunucu kilidi yazıp 500 dönerse kart yine gerçek (yeni) günü yazar", async () => {
  await hazir("");
  v.kural = r => (PUT(r) ? { sonra: { durum: 500, govde: { ok: false, error: "Beklenmeyen hata." } } } : null);
  await gun.fill("2026-12-31"); await kilitle.click();
  await durul(async () => (await durum()) === "31.12.2026 ve öncesi kilitli.", 12000);
  return esit("31.12.2026 ve öncesi kilitli.", await durum());
});
await hucre("K10", "bağlantı kopar, sunucu kilidi 4 saniye SONRA uygular: kart sonunda yeni günü yazar", async () => {
  await hazir("");
  let gec = null;
  v.kural = r => { if (!PUT(r)) return null; gec ||= uyu(4000).then(() => yon.put("/api/admin/period-lock", { lockedUntil: "2026-12-31" })); return { uydur: "kes" }; };
  await gun.fill("2026-12-31"); await kilitle.click();
  await durul(async () => (await durum()) === "31.12.2026 ve öncesi kilitli.", 20000);
  await gec; // geciken yazım sonraki hücreye taşmasın
  return esit("31.12.2026 ve öncesi kilitli.", await durum());
});
await hucre("K11", "kopan istek hiç uygulanmadıysa: eski gün + 'uygulanmamış ya da hâlâ sürüyor olabilir' yazısı kartta kalır", async () => {
  await hazir("2026-11-30");
  v.kural = r => (PUT(r) ? { uydur: "kes" } : null);
  await gun.fill("2026-12-31"); await kilitle.click();
  const var1 = await durul(async () => /uygulanmamış ya da hâlâ sürüyor olabilir/.test(await metin()), 25000);
  return esit([true, "30.11.2026 ve öncesi kilitli."], [var1, await durum()]);
});
await hucre("K12", "kopan yanıttan sonra kilit de okunamıyorsa eski gün yazılmaz: 'Kilit durumu okunamadı'", async () => {
  await hazir("2026-11-30");
  v.kural = r => (PUT(r) ? { uydur: "kes" } : GET(r) ? { uydur: { durum: 500, govde: { ok: false, error: "Okunamadı." } } } : null);
  await gun.fill("2026-12-31"); await kilitle.click();
  await durul(async () => /Kilit durumu okunamadı/.test(await durum()), 25000);
  return esit([true, false, [true, true, true]], [/^Kilit durumu okunamadı/.test(await durum()), /30\.11\.2026 ve öncesi kilitli/.test(await metin()), await kapali()]);
});
// ---- 5) Mutabakat okuması düğmeleri bekletmez
await hucre("K13", "Mutabakat Testi sürerken kilit bitmişse denetimler açılır", async () => {
  await hazir("");
  k = kapi();
  v.kural = r => (r.url.startsWith("/api/workspace/ledger/integrity") ? { bekle: k.p } : null);
  await gun.fill("2026-12-31"); await kilitle.click();
  await bekle(async () => (await durum()) === "31.12.2026 ve öncesi kilitli.");
  await bekle(async () => !(await kilitle.isDisabled()), 2000);
  const g = await kapali(); k.ac();
  return esit([false, false, false], g);
});
await hucre("D6", "DEĞİŞMEZ: Mutabakat satırı sonunda yazılır", async () => { await bekle(async () => /Mutabakat: \d+ denetim tamam/.test(await metin())); return esit(true, /Mutabakat: \d+ denetim tamam/.test(await metin())); });
await hucre("K14", "bekleme yazısı kartta taşmaz, komşu yazıyla aynı görünür", async () => {
  await hazir("");
  const olc = () => sayfa.locator("#adm-period-status").evaluate(n => { const s = getComputedStyle(n), r = n.getBoundingClientRect(), f = n.closest("form").getBoundingClientRect(); return [s.fontFamily, s.fontSize, s.color, r.right <= f.right && r.left >= f.left && n.scrollWidth <= n.clientWidth + 1]; });
  const once = await olc();
  k = kapi(); v.kural = r => (PUT(r) ? { bekle: k.p } : null);
  await gun.fill("2026-12-31"); await kilitle.click();
  const var1 = await bekle(async () => (await durum()).startsWith("Kilit uygulanıyor"), 2500);
  const sonra = await olc();
  await sayfa.screenshot({ path: "tmp/kilit-bekleme.png" }); k.ac();
  return esit([true, once], [var1, sonra]);
});
bitir(BUGUN_TUTMAZ);
await kapat();
