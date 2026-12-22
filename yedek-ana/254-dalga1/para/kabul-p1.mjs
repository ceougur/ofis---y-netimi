// P1 EKİ (S-P1-IKIKEZ = A): kilit kalkıkken iadeli Mevcut Borç kartı iki kez küçülmez. Beklenen: aynı adımları HİÇ KİLİTLENMEMİŞ dosyada yapan eş cari + elle hesap.
// Düzen: fatura 900 (3 × 300), Mevcut Borç kartı 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027), kilit 31.12.2026, Ocak'ta faturaya iade 300 → doğrusu 900 − 300 = 600.
import { ac, defter, say } from "./ortak.mjs";
const BUGUN_TUTMAZ = "T2a T2b T2c T2g T3a T3b T3c T3g T4a T4b T4c T4g IKa IKb IKc IKg IKt".split(" "), g = "2027-01-25", D = defter();
const olaylar = {
  T1: ["tek kart, ikinci olay yok", null],
  T2: ["tek kart + Ocak satışı 300 ve onun iadesi", async (d, o) => d.iade(o.fj, g, 1)],
  T3: ["tek kart + Ocak satışı 300 ve iptali", async (d, o) => d.ok("iptal", "post", `invoices/${o.fj.id}/cancel`, { reason: "vazgeçti", force: true, cashForce: true, stockForce: true })],
  T4: ["tek kart + Ocak satışı 300, bağsız tahsilat 300, iade 300", async (d, o) => { await d.kayit(o.C, "in", 300, g); await d.iade(o.fj, g, 1); }],
  T5: ["tek kart + faturasız stok iadesi 100", async (d, o) => d.ok("stok iadesi", "post", `stock/${o.urun}/moves`, { pay: "account", accountId: o.C, note: "iade", kind: "in", isReturn: true, qty: "1", unitPrice: "100", date: g, force: true, cashForce: true })],
  T6: ["tek kart, aynı faturaya ikinci iade 300 (hangi taksitin silindiği ayrı bulgu: taksit günleri karşılaştırılmaz)", async (d, o) => d.iade(o.f[0], g, 1)],
  IK: ["iki kart, her birinin faturasına iade 300", async (d, o) => d.iade(o.f[1], g, 1)],
  T7: ["DEĞİŞMEZ düzen: faturaya iade YOK; Ocak satışı 300, bağsız tahsilat 300, satışın iptali", async (d, o) => { await d.kayit(o.C, "in", 300, g); await d.ok("iptal", "post", `invoices/${o.fj.id}/cancel`, { reason: "vazgeçti", force: true, cashForce: true, stockForce: true }); }],
  Z: ["kart var, iade YOK (kilit gidip gelir)", null],
};
// Elle: [kart başına Kalan, cari bakiyesi, sınır (yazılmadıysa Kalan)]. T5'te sınır 600: stok iadesi karta bağlı değil, sınır kartın kendi hesabı (S118 = B). T4: 900 + 300 − 300 (iade) − 300 (tahsilat) − 300 (iade) = 300. T5: 600 − 100. T6: 900 − 600. T7: 900 + 300 − 300 − 300.
const EL = { T1: ["600", 600], T2: ["600", 600], T3: ["600", 600], T4: ["300", 300], T5: ["500", 500, "600"], T6: ["300", 300], IK: ["600 + 600", 1200], T7: ["600", 600], Z: ["900", 900] };
async function oku(d, o) {
  const k = []; for (const id of o.k) { const p = await d.kartOku(id), t = p.totals; k.push({ top: t.total, kal: say(t.queueRemaining ?? t.remaining), sinir: p.collectLeft ?? t.collectLeft ?? t.ownRemaining, taks: p.items.map(i => `${i.dueDate.slice(8)}.${i.dueDate.slice(5, 7)} ${i.amount}/${i.remaining}`).join(" ") }); }
  const c = (await d.cariOku(o.C)).totals;
  return { kart: k.map(x => `${x.top}/${x.kal}/${x.sinir} [${x.taks}]`).join(" + "), kal: k.map(x => x.kal).join(" + "), sinir: k.map(x => x.sinir).join(" + "), bakiye: say(c.balance), gec: say(c.overdueDebt) };
}
async function kos(kilitli) {
  const d = await ac("2026-12-01"), O = {}, S = {};
  const hepsi = async ad => { for (const h in O) S[h][ad] = O[h].dur ? { dur: O[h].dur } : await oku(d, O[h]); };
  try {
    await d.sirket("Deneme Şirketi");
    const urun = (await d.ok("ürün", "post", "stock", { name: "Mal", unit: "Adet", minQty: "", unitPrice: "100", openingQty: "100", openingCash: false, openingDate: "2026-12-01" })).id;
    for (const h in olaylar) { O[h] = { C: await d.cari(`Cari ${h}`), f: [], k: [], urun }; S[h] = {}; }
    for (const h in olaylar) { const o = O[h]; o.f.push(await d.fatura(o.C, "2026-12-01", 3)); o.k.push(await d.kart(o.C, "2026-12-01", 900, 3, "2027-02-01")); }
    { const o = O.IK; o.f.push(await d.fatura(o.C, "2026-12-01", 3)); o.k.push(await d.kart(o.C, "2026-12-01", 900, 3, "2027-05-01")); }
    d.gun("2027-01-20"); if (kilitli) await d.kilit("2026-12-31");
    for (const h of ["T2", "T3", "T4", "T7"]) O[h].fj = await d.fatura(O[h].C, "2027-01-20", 1);
    d.gun(g);
    for (const h in olaylar) { const o = O[h]; try { if (h !== "Z" && h !== "T7") await d.iade(o.f[0], g, 1); if (olaylar[h][1]) await olaylar[h][1](d, o); } catch (e) { o.dur = String(e.message).slice(0, 200); } }
    d.gun("2027-02-15");
    if (!kilitli) { await hepsi("son"); S.mut = await d.mutabakat(); S.t200 = (await d.karttan(O.IK.k[0], 200, "2027-02-10")).status; return S; }
    await hepsi("ilk"); S.mutIlk = await d.mutabakat();
    await d.kilit("2026-11-30"); await hepsi("geri");
    await d.kilit("2026-12-31"); await hepsi("yeniden");
    await d.kilit(""); await hepsi("kalk"); S.mut = await d.mutabakat();
    const t = await d.karttan(O.IK.k[0], 200, "2027-02-10"); S.t200 = t.status; S.t200m = t.data?.error || "";
    return S;
  } finally { await d.kapat(); }
}
const es = await kos(false), y = await kos(true), al = (s, h, ad) => { const r = s[h][ad]; if (r.dur) throw new Error(r.dur); return r; };
const esit = (h, ad) => [al(es, h, "son").kart, al(y, h, ad).kart].map(x => (h === "T6" ? x.replace(/\[.*?\]/g, "").trim() : x));
for (const [h, [ad]] of Object.entries(olaylar)) {
  await D.hucre(`${h}a`, `kilit kalkınca Kalan ve tahsilat sınırı (elle) — ${ad}`, () => { const r = al(y, h, "kalk"); return [`${EL[h][0]} · sınır ${EL[h][2] || EL[h][0]}`, `${r.kal} · sınır ${r.sinir}`]; });
  await D.hucre(`${h}b`, `kilit kalkınca kart Toplam/Kalan/sınır [taksitler] = hiç kilitlenmemiş eş — ${ad}`, () => esit(h, "kalk"));
  await D.hucre(`${h}c`, `kilit 30.11'e alınınca = hiç kilitlenmemiş eş — ${ad}`, () => esit(h, "geri"));
  await D.hucre(`${h}d`, `DEĞİŞMEZ: kilit 31.12'ye geri konunca ilk kilitli hâl — ${ad}`, () => [al(y, h, "ilk").kart, al(y, h, "yeniden").kart]);
  await D.hucre(`${h}e`, `DEĞİŞMEZ: cari bakiyesi (elle), ilk kilitli / kilit kalkmış — ${ad}`, () => [`${EL[h][1]} / ${EL[h][1]}`, `${al(y, h, "ilk").bakiye} / ${al(y, h, "kalk").bakiye}`]);
  await D.hucre(`${h}h`, `DEĞİŞMEZ: hiç kilitlenmemiş eşin kendisi (elle) — ${ad}`, () => { const r = al(es, h, "son"); return [`${EL[h][0]} · bakiye ${EL[h][1]}`, `${r.kal} · bakiye ${r.bakiye}`]; });
  await D.hucre(`${h}f`, `DEĞİŞMEZ: kilitliyken Kalan (elle) — ${ad}`, () => [EL[h][0].split(" + ").map(Number).reduce((a, b) => a + b, 0), al(y, h, "ilk").kal.split(" + ").map(Number).reduce((a, b) => a + b, 0)]);
  await D.hucre(`${h}g`, `kilit kalkınca cari Gecikmiş (15.02.2027) = eş — ${ad}`, () => [al(es, h, "son").gec, al(y, h, "kalk").gec]);
}
await D.hucre("IKt", "iki kart: kilit kalkınca birinci karttan 200 tahsilat (karttaki borç 600)", () => ["200 (eş 200)", `${y.t200} (eş ${es.t200})${y.t200m ? ` ${y.t200m.slice(0, 80)}` : ""}`]);
await D.hucre("M", "DEĞİŞMEZ: Mutabakat Testi (kilitli / kilit kalkmış)", () => ["temiz / temiz", `${y.mutIlk} / ${y.mut}`]);
process.exitCode = D.bitir(BUGUN_TUTMAZ);
