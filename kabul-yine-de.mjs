// `oh` kabulü 4/… — "YİNE DE GÖNDER" (T 6.2, 6.3; S16, S22, S23, S29, S34, S7-a, S-W21-1/3, S-C5C-8; iş emri 3.6–3.8) ve donmuş içerik (T 5.2). Bugün = 03.11.2026.
// Belirsiz bırakma: sahte Meta isteği işler, bağlantı yanıtsız kesilir → ilk ileti sayılır (ilk satır), Yine de Gönder ikinci satırdır.
import { DK, EKSTRE, GUN, SAAT, SOZ, SUPHELI, TEDARIKCI, YOK, atlandi, bitir, borclu, hucre, ileti, kisi, kur, metaHata, startWa } from "./ortak-oh.mjs";

const BUGUN_TUTMAZ = ["Y01", "Y02", "Y03", "Y04", "Y05", "Y06", "Y07", "Y08", "Y09", "Y11", "Y12", "Y13", "Y17", "Y19", "Y20", "Y22", "Y23"];
const ctx = await startWa({ now: SAAT });
const k = kur(ctx);
const elle = (c, ...labels) => ({ manual: [{ id: c.id, labels }] });
const taksitli = async (ad, tutar = 1000) => { const c = await k.cari(ad); await k.taksitliFatura(c, tutar, "2026-08-05", 2, "2026-09-05"); return c; };
// 650 = 400 (05.08; sonra şüpheliye) + 250 (05.09): şüphesiz tutar 250 / 05.09 (S-W21-3 örneğinin sayıları).
const altiyuzelli = async ad => { const c = await k.cari(ad); await k.taksitliFatura(c, 400, "2026-07-05", 1, "2026-08-05"); await k.taksitliFatura(c, 250, "2026-08-05", 1, "2026-09-05"); return c; };
const sozlu = async (ad, soz = "") => { const c = await k.cari(ad); await k.taksitliFatura(c, 960, "2026-08-21", 1, "2026-09-21"); await k.borc(c, 40, "2026-09-01", "2026-09-25", soz); return c; };
const belirsiz = async (c, ek = {}) => {
  ctx.fake.state.dropAfter = /\/messages$/;
  try { const id = await k.baslatOk(c, ek); await ctx.drain(); const j = await k.is(id, c); k.kosul(j.state === "uncertain", `iş Sonucu Belirsiz olmadı (${j.state} ${j.reason})`); return j; } finally { ctx.fake.state.dropAfter = null; }
};
const son = c => k.giden(c).slice(1); // ilk (belirsiz) iletiden sonrakiler
const isSayisi = c => ctx.store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE account_id = ?", c.id).n;
/** Yine de Gönder'in sonucu: açılmadıysa istekteki neden, açıldıysa işin son durumu. */
const sonDurum = async (r, c) => (r.status === 200 ? atlandi(await k.is(r.d.batch.id, c)) : ["skipped", Object.keys(r.tam?.summary?.skipped || {})[0]]);

await hucre("Y01", "1.000 belirsiz, 400 ödendi → Yine de Gönder 600 (S-C5C-8, H15)", async () => { const c = await taksitli("Yine Y01"); const j = await belirsiz(c); await k.tahsil(c, 400); const r = await k.yineDe(j.id); await ctx.drain(); return { b: [200, [ileti(c.ad, "05.09.2026", "600,00", borclu("600,00"))]], g: [r.status, son(c)] }; });
await hucre("Y02", "Onaysız istek 409: labels boş, overdue güncel tutar ve vade; iş açılmaz (3.6)", async () => { const c = await taksitli("Yine Y02"); const j = await belirsiz(c); await k.tahsil(c, 400); const n = isSayisi(c); const r = await k.yineDe(j.id, {}); return { b: [409, "whatsapp-confirm-required", [], { amount: 600, dueDate: "2026-09-05" }, 0], g: [r.status, r.tam.code, r.tam.labels, r.tam.overdue && { amount: r.tam.overdue.amount, dueDate: r.tam.overdue.dueDate }, isSayisi(c) - n] }; });
await hucre("Y03", "Belirsizken şüpheli açıldı: 409'da etiket ve 250; onayla ELLE sayılır, 250 / 05.09, bakiye 650 (S16)", async () => {
  const c = await altiyuzelli("Yine Y03"); const j = await belirsiz(c); await k.supheli(c, 400); const s = await k.yineDe(j.id, {}); const r = await k.yineDe(j.id); await ctx.drain(); const y = r.status === 200 ? await k.is(r.d.batch.id, c) : null;
  return { b: [[SUPHELI], { amount: 250, dueDate: "2026-09-05" }, 200, [SUPHELI], [ileti(c.ad, "05.09.2026", "250,00", borclu("650,00"))]], g: [s.tam.labels, s.tam.overdue && { amount: s.tam.overdue.amount, dueDate: s.tam.overdue.dueDate }, r.status, y?.manual, son(c)] };
});
await hucre("Y04", "Belirsizken söz verildi: 409'da 'Ödeme Sözü Var'; onayla 1.000 gider (S-W21-1, E9)", async () => { const c = await sozlu("Yine Y04"); const j = await belirsiz(c); await k.sozVer(c, "2026-11-10"); const s = await k.yineDe(j.id, {}); const r = await k.yineDe(j.id); await ctx.drain(); return { b: [[SOZ], 200, [ileti(c.ad, "21.09.2026", "1.000,00", borclu("1.000,00"))]], g: [s.tam.labels, r.status, son(c)] }; });
await hucre("Y05", "İki etiket birden (şüpheli 200 + söz): 409'da ikisi, onayla 1.200 − 200 = 1.000 gider", async () => { const c = await sozlu("Yine Y05"); await k.borc(c, 200, "2026-07-01", "2026-07-15"); const j = await belirsiz(c); await k.supheli(c, 200); await k.sozVer(c, "2026-11-10"); await k.kart(c); const s = await k.yineDe(j.id, {}); const r = await k.yineDe(j.id); await ctx.drain(); return { b: [[SUPHELI, SOZ], 200, ["1.000,00 TL"], borclu("1.200,00")], g: [s.tam.labels, r.status, son(c).map(p => p[3]), son(c)[0]?.[4]] }; });
await hucre("Y06", "Belirsizken Tedarikçi oldu: Yine de Gönder ile de gitmez (S-C5C-3, H8)", async () => { const c = await taksitli("Yine Y06"); const j = await belirsiz(c); await k.duzelt(c, { type: "supplier" }); const r = await k.yineDe(j.id); await ctx.drain(); return { b: [["skipped", TEDARIKCI], []], g: [await sonDurum(r, c), son(c)] }; });
await hucre("Y07", "Basıldı, beklerken şüpheli açıldı, YENİDEN BASILMADI → Atlandı (S22)", async () => { const c = await altiyuzelli("Yine Y07"); const j = await belirsiz(c); const r = await k.yineDe(j.id); await k.supheli(c, 400); await ctx.drain(); return { b: [["skipped", SUPHELI], []], g: [await sonDurum(r, c), son(c)] }; });
await hucre("Y08", "Basıldı, beklerken şüpheli açıldı, YENİDEN BASILDI → aynı iş (reused), tek ileti 250 (S23, E2)", async () => {
  const c = await altiyuzelli("Yine Y08"); const j = await belirsiz(c); const r = await k.yineDe(j.id); await k.supheli(c, 400); const n = isSayisi(c); const r2 = await k.yineDe(j.id); const fazla = isSayisi(c) - n; await ctx.drain();
  return { b: [200, true, true, 0, [ileti(c.ad, "05.09.2026", "250,00", borclu("650,00"))]], g: [r2.status, r2.d.reused, r2.d.batch?.id === r.d.batch.id, fazla, son(c)] };
});
await hucre("Y09", "S23'ün söz hâli: beklerken söz çıktı, yeniden basıldı → aynı iş, 1.000 (3.7)", async () => { const c = await sozlu("Yine Y09"); const j = await belirsiz(c); const r = await k.yineDe(j.id); await k.sozVer(c, "2026-11-10"); const r2 = await k.yineDe(j.id); await ctx.drain(); return { b: [200, true, true, ["1.000,00 TL"]], g: [r2.status, r2.d.reused, r2.d.batch?.id === r.d.batch.id, son(c).map(p => p[3])] }; });
await hucre("Y10", "DEĞİŞMEZ: etiket yokken yeniden basılırsa 'Zaten Kuyrukta', yeni iş yok, tek ileti", async () => { const c = await taksitli("Yine Y10"); const j = await belirsiz(c); await k.yineDe(j.id); const n = isSayisi(c); const r2 = await k.yineDe(j.id); await ctx.drain(); return { b: [400, { "Zaten Kuyrukta": 1 }, 0, 1], g: [r2.status, r2.tam?.summary?.skipped, isSayisi(c) - n, son(c).length] }; });
await hucre("Y11", "İlk basışta şüphesiz tutar yok: 409'da overdue null, iş ALINIR; gönderime kadar 120 doğdu → 120 gider (S34, E3)", async () => {
  const c = await k.cari("Yine Y11"); await k.taksitliFatura(c, 200, "2026-08-05", 1, "2026-09-05"); const j = await belirsiz(c); await k.supheli(c, 200); const s = await k.yineDe(j.id, {}); const r = await k.yineDe(j.id); await k.borc(c, 120, "2026-09-01", "2026-09-28"); await ctx.drain();
  return { b: [[SUPHELI], null, 200, [ileti(c.ad, "28.09.2026", "120,00", borclu("320,00"))]], g: [s.tam.labels, s.tam.overdue && { amount: s.tam.overdue.amount, dueDate: s.tam.overdue.dueDate }, r.status, son(c)] };
});
await hucre("Y12", "YENİDEN basışta şüphesiz tutar yok, gönderime kadar 130 doğdu → aynı iş, 130 (S29)", async () => {
  const c = await k.cari("Yine Y12"); await k.taksitliFatura(c, 210, "2026-08-05", 1, "2026-09-05"); const j = await belirsiz(c); await k.yineDe(j.id); await k.supheli(c, 210); const r2 = await k.yineDe(j.id); await k.borc(c, 130, "2026-09-01", "2026-09-29"); await ctx.drain();
  return { b: [200, true, [ileti(c.ad, "29.09.2026", "130,00", borclu("340,00"))]], g: [r2.status, r2.d.reused, son(c)] };
});
await hucre("Y13", "Şüphesiz tutar hiç doğmadı → ileti gitmez, neden 'Gecikmiş Borç Yok' (S7-a)", async () => { const c = await k.cari("Yine Y13"); await k.taksitliFatura(c, 220, "2026-08-05", 1, "2026-09-05"); const j = await belirsiz(c); await k.supheli(c, 220); const r = await k.yineDe(j.id); await ctx.drain(); return { b: [["skipped", YOK], []], g: [await sonDurum(r, c), son(c)] }; });
await hucre("Y14", "DEĞİŞMEZ: hepsi ödenmişse Yine de Gönder göndermez, neden 'Gecikmiş Borç Yok'", async () => { const c = await taksitli("Yine Y14", 300); const j = await belirsiz(c); await k.tahsil(c, 300); const r = await k.yineDe(j.id); await ctx.drain(); return { b: [["skipped", YOK], []], g: [await sonDurum(r, c), son(c)] }; });
await hucre("Y15", "DEĞİŞMEZ: Ekstre'de Yine de Gönder AYNI ileti ve AYNI PDF (arada 400 ödendi, söz verildi)", async () => {
  const c = await sozlu("Yine Y15"); const j = await belirsiz(c, { kind: "statement", preset: "thisMonth" }); await k.tahsil(c, 400); await k.sozVer(c, "2026-11-10"); const s = await k.yineDe(j.id, {}); const r = await k.yineDe(j.id); await ctx.drain();
  const m = ctx.messages().filter(x => x.template === EKSTRE && x.to === c.tel);
  return { b: [409, "whatsapp-confirm-required", 200, 2, borclu("1.000,00"), true, true], g: [s.status, s.tam.code, r.status, m.length, m[1]?.params[3], JSON.stringify(m[0]?.params) === JSON.stringify(m[1]?.params), m[0]?.document?.id === m[1]?.document?.id] };
});
await hucre("Y16", "DEĞİŞMEZ: belirsiz kişi yeni gönderimde 'Sonucu Belirsiz'", async () => { const c = await taksitli("Yine Y16"); await belirsiz(c); const p = kisi(await k.onizle(c), c); const r = await k.baslat(c); await ctx.drain(); return { b: ["Sonucu Belirsiz", 400, 1], g: [p.skip, r.status, k.giden(c).length] }; });
await hucre("Y17", "Belirsiz ve sözlü kişi elle eklemeyle de aşılmaz: 'Sonucu Belirsiz' (6.4)", async () => { const c = await sozlu("Yine Y17", "2026-11-10"); await belirsiz(c, elle(c, SOZ)); const p = kisi(await k.onizle(c, elle(c, SOZ)), c); const kutusuz = kisi(await k.onizle(c), c); return { b: ["Sonucu Belirsiz", SOZ], g: [p.skip, kutusuz.skip] }; });
await hucre("Y18", "DEĞİŞMEZ: içeriği KVKK ile silinmiş belirsiz hatırlatma Yine de Gönder ile karttan hazırlanır (S37 = B)", async () => { const c = await taksitli("Yine Y18"); const j = await belirsiz(c); const e = await k.ham("/api/workspace/whatsapp/kvkk-erase", { accountId: c.id, confirm: true }); const r = await k.yineDe(j.id); await ctx.drain(); return { b: [200, 200, [ileti(c.ad, "05.09.2026", "1.000,00", borclu("1.000,00"))]], g: [e.status, r.status, son(c)] }; });

// ---- Donmuş içerik: 131056 (geçici; aynı gün) ve Meta Bekletti (131049; 24 saat)
await hucre("Y19", "Yine de Gönder işi hazırlandı (131056, 650 dondu), şüpheli açıldı, YENİDEN basıldı → donuk içerik geçersiz, 250 (S-W21-3, 3.8)", async () => {
  const c = await altiyuzelli("Yine Y19"); const j = await belirsiz(c); ctx.fake.state.recipientErrors[c.tel] = metaHata(131056, "Pair rate limit hit"); const r = await k.yineDe(j.id); await ctx.drain();
  const o = await k.is(r.d.batch.id, c); k.kosul(["pending", "limited"].includes(o.state) && o.params[3] === "650,00 TL", `iş hazır ve beklemede değil (${o.state} ${o.params})`); delete ctx.fake.state.recipientErrors[c.tel];
  await k.supheli(c, 400); const r2 = await k.yineDe(j.id); ctx.clock.advance(60 * DK); await ctx.drain();
  return { b: [200, true, [ileti(c.ad, "05.09.2026", "250,00", borclu("650,00"))]], g: [r2.status, r2.d.reused, son(c)] };
});
const beklet = async (c, isId) => { const j = ctx.store.get("SELECT wamid FROM wa_jobs WHERE id = ?", isId); const h = ctx.statuses([{ id: j.wamid, status: "failed", timestamp: String(Math.floor(ctx.clock().getTime() / 1000)), recipient_id: c.tel.slice(1), errors: [{ code: 131049, title: "This message was not delivered to maintain healthy ecosystem engagement." }] }]); k.kosul(h.applied === 1, "131049 bildirimi uygulanmadı"); };
const bekleyen = {};
const hazirla = async (ad, fn) => { try { bekleyen[ad] = await fn(); } catch (error) { bekleyen[ad] = { hata: error }; } };
await hazirla("Y20", async () => { const c = await altiyuzelli("Yine Y20"); const j = await belirsiz(c); const r = await k.yineDe(j.id); await ctx.drain(); const y = await k.is(r.d.batch.id, c); await beklet(c, y.id); await k.supheli(c, 400); return { c, r2: await k.yineDe(j.id) }; });
await hazirla("Y21", async () => { const c = await taksitli("Yine Y21"); const id = await k.baslatOk(c); await ctx.drain(); await beklet(c, (await k.is(id, c)).id); await k.tahsil(c, 400); return { c }; });
await hazirla("Y22", async () => { const c = await sozlu("Yine Y22", "2026-11-10"); const id = await k.baslatOk(c, elle(c, SOZ)); await ctx.drain(); await beklet(c, (await k.is(id, c)).id); await k.tahsil(c, 300); return { c }; });
await hazirla("Y23", async () => { const c = await sozlu("Yine Y23"); const id = await k.baslatOk(c); await ctx.drain(); await beklet(c, (await k.is(id, c)).id); await k.sozVer(c, "2026-11-10"); return { c, id }; });
ctx.clock.advance(GUN + 60_000);
await ctx.drain();
const al = ad => { if (bekleyen[ad].hata) throw bekleyen[ad].hata; return bekleyen[ad]; };
await hucre("Y20", "Meta Bekletti: 2. denemeden önce iş elle sayıldı → 250 / 05.09 (650 / 05.08 değil) (S-W21-3, E1)", async () => { const { c, r2 } = al("Y20"); return { b: [200, true, ["650,00 TL", "250,00 TL"], "05.09.2026"], g: [r2.status, r2.d.reused, son(c).map(p => p[3]), son(c).at(-1)?.[2]] }; });
await hucre("Y21", "DEĞİŞMEZ: elle sayılmamış işin 2. denemesi donuk içerikle: 400 ödendi, yine 1.000 (T 5.2, E10)", async () => { const { c } = al("Y21"); return { b: ["1.000,00 TL", "1.000,00 TL"], g: k.giden(c).map(p => p[3]) }; });
await hucre("Y22", "BAŞTAN elle eklenmiş işin 2. denemesi de donuk: 300 ödendi, yine 1.000 (3.8 yalnız SONRADAN elle sayılan)", async () => { const { c } = al("Y22"); return { b: ["1.000,00 TL", "1.000,00 TL"], g: k.giden(c).map(p => p[3]) }; });
await hucre("Y23", "Meta Bekletti beklerken söz verildi, basılmadı → 2. deneme Atlandı — Ödeme Sözü Var (5.3)", async () => { const { c, id } = al("Y23"); return { b: [["skipped", SOZ], 1], g: [atlandi(await k.is(id, c)), k.giden(c).length] }; });
await ctx.close();
bitir(BUGUN_TUTMAZ);
