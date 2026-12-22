// KABUL (EKRAN) — Yönetim › Sistem › Dönem Kilidi: uzun süren kilit işleminde bekleme yazısı, tek istek ve ret. Gecikmeyi araya giren vekil yapar.
import { hucre, esit, bitir, uyu } from "./ortak.mjs";
import { kanca, yon, v, sayfa, kart, kilitle, kaldir, gun, metin, durum, kapali, bekle, durul, kilit, PUT, GET, putSay, kapi, hazir, bildirim, YAZI, kapat } from "./kilit-ortak.mjs";
const BUGUN_TUTMAZ = ["K1", "K2", "K3", "K4", "K5", "K6"];
// ---- 1) Kilitle beklerken
await hazir("");
let k = kapi();
v.kural = r => (PUT(r) ? { bekle: k.p } : null);
await gun.fill("2026-12-31");
await kilitle.click();
await bekle(async () => putSay() === 1);
await hucre("K1", "Kilitle beklerken kartta bekleme yazısı", async () => { await bekle(async () => (await durum()).startsWith("Kilit uygulanıyor"), 2500); return esit(`Kilit uygulanıyor…${YAZI}`, await durum()); });
await hucre("K2", "beklerken Kilitle ve tarih kapalı", async () => { return esit([true, true], [await kilitle.isDisabled(), await gun.isDisabled()]); });
await hucre("K3", "sekme değiştirip dönünce yazı ezilmez, denetimler kapalı kalır", async () => {
  await sayfa.locator('.adm-tabs [data-tab="backups"]').click();
  const once = v.istekler.length;
  await sayfa.locator('.adm-tabs [data-tab="system"]').click();
  await bekle(async () => v.istekler.slice(once).some(i => i.u.startsWith("/api/admin/system")));
  await uyu(400);
  const [a, , c] = await kapali();
  return esit([`Kilit uygulanıyor…${YAZI}`, true, true], [await durum(), a, c]);
});
await hucre("D1", "DEĞİŞMEZ: beklerken Enter ve yeniden basış ikinci isteği göndermez", async () => {
  await kilitle.click({ force: true, timeout: 1000 }).catch(() => {});
  await gun.press("Enter", { timeout: 1000 }).catch(() => {});
  await uyu(300);
  return esit(1, putSay());
});
await hucre("K4", "form ikinci kez gönderilse de (tıklama dışı yol) ikinci istek yok", async () => { await kart.evaluate(f => f.requestSubmit()); await uyu(300); return esit(1, putSay()); });
k.ac();
await hucre("D2", "DEĞİŞMEZ: yanıt gelince kart yeni günü yazar, denetimler açılır, sunucuda kilit 31.12.2026", async () => {
  await bekle(async () => (await durum()) === "31.12.2026 ve öncesi kilitli." && !(await kilitle.isDisabled()));
  return esit(["31.12.2026 ve öncesi kilitli.", [false, false, false], "2026-12-31", true], [await durum(), await kapali(), await kilit(), /31\.12\.2026 ve öncesi kilitlendi\./.test(await bildirim())]);
});
// ---- 2) Kilidi Kaldır beklerken (dondurma sürerken: yoklama eski günü yazmamalı)
await hazir("");
const don = kapi();
kanca.fn = asama => (asama === "before-done" ? don.p : undefined);
await gun.fill("2026-11-30"); await kilitle.click();
await bekle(async () => /donduruluyor/.test(await durum()), 12000);
k = kapi();
v.kural = r => (PUT(r) ? { istekBekle: k.p } : null);
v.istekler.length = 0;
await kaldir.click();
await sayfa.locator('.hof-modal-backdrop.is-visible [data-answer="yes"]').click();
await bekle(async () => putSay() === 1);
await hucre("K5", "Kilidi Kaldır beklerken kendi yazısı; süren yoklama eski kilit gününü geri yazmaz", async () => {
  const s = Date.now();
  while (Date.now() - s < 4000 && v.istekler.filter(i => i.m === "GET" && i.u.startsWith("/api/workspace/ledger/lock")).length < 2) await uyu(80);
  return esit([`Kilit kaldırılıyor…${YAZI}`, [true, true, true]], [await durum(), await kapali()]);
});
k.ac(); await uyu(100); don.ac(); kanca.fn = null;
await hucre("D3", "DEĞİŞMEZ: kaldırma bitince 'Kilitli dönem yok', sunucuda kilit boş", async () => { await bekle(async () => /^Kilitli dönem yok/.test(await durum())); return esit([true, ""], [/^Kilitli dönem yok/.test(await durum()), await kilit()]); });
// ---- 3) Ret
await hazir("2026-11-30");
await hucre("D4", "DEĞİŞMEZ: gelecek tarih reddi: eski kilit yazısı durur, yazılan gün ve düğmeler yerinde, neden bildirilir", async () => {
  await gun.fill("2027-02-15"); await kilitle.click();
  await bekle(async () => putSay() === 1 && !(await kilitle.isDisabled()) && (await bildirim()) !== "");
  return esit(["30.11.2026 ve öncesi kilitli.", "2027-02-15", [false, false, false], true], [await durum(), await gun.inputValue(), await kapali(), (await bildirim()).length > 10]);
});
await hucre("D5", "DEĞİŞMEZ: Kural Farkı reddinin nedeni kartta kalır, yazılan gün silinmez, kilit yazısı eski güne döner", async () => {
  await hazir("2026-11-30");
  v.kural = r => (PUT(r) ? { uydur: { durum: 409, govde: { ok: false, code: "rule-diff-correction-active", error: "Fiş 2026-000001 kilitli dönemin farkını düzeltiyor; kilit 30.09.2026 gününden öncesine alınamaz." } } } : null);
  await gun.fill("2026-08-31"); await kilitle.click();
  await bekle(async () => /alınamadı/.test(await metin()) && !(await kilitle.isDisabled()));
  await uyu(300);
  return esit([true, "2026-08-31", "30.11.2026 ve öncesi kilitli.", [false, false, false]], [/Kilit 31\.08\.2026 gününe alınamadı: Fiş 2026-000001/.test(await metin()), await gun.inputValue(), await durum(), await kapali()]);
});
await hucre("K6", "ret bekletilince önce bekleme yazısı, sonra eski yazı (ağ isteği olmadan)", async () => {
  await hazir("2026-11-30");
  k = kapi();
  v.kural = r => (PUT(r) ? { bekle: k.p, uydur: { durum: 409, govde: { ok: false, code: "bank-pending-before-lock", error: "Kilitlenecek dönemde bankaya geçmemiş POS tahsilatı var." } } } : null);
  await gun.fill("2026-12-31"); await kilitle.click();
  await bekle(async () => (await durum()).startsWith("Kilit uygulanıyor"), 2500);
  const ara = (await durum()).slice(0, 17);
  v.istekler.length = 0; k.ac();
  await bekle(async () => (await durum()) === "30.11.2026 ve öncesi kilitli." && !(await kilitle.isDisabled()));
  await uyu(300);
  return esit(["Kilit uygulanıyor", "30.11.2026 ve öncesi kilitli.", "2026-12-31", 0], [ara, await durum(), await gun.inputValue(), v.istekler.filter(i => i.u.startsWith("/api/workspace/ledger/lock")).length]);
});
bitir(BUGUN_TUTMAZ);
await kapat();
