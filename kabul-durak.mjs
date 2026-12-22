// D2 — Bitir'in DURMASI gereken yerler, iletinin cümlesi ve ÇIKIŞ YOLU (geri al → Bitir tamam). Her satır ayrı şirket verisi, ayrı oturum. Sayılar elle.
import { defter } from "./ortak.mjs"; import { T, ac, cariYaz, duzeltmeOturumu, kartYaz, mizan } from "./ortak-y.mjs";
const D = defter(), S = {}, TEKNIK = /\bundefined\b|\bnull\b|\bNaN\b|\[object|invoice_id|plan_items|updated_at|sqlite|fin_events|sessionDiff|Error:/;
const dene = async (ad, f) => { try { S[ad] = await f(); } catch (e) { S[ad] = { HATA: String(e?.message || e).slice(0, 420) }; } };
const al1 = (ad, f) => () => { if (S[ad]?.HATA) throw new Error(S[ad].HATA); return f(S[ad]); };
/** devir 08.01'de; dolu(d) devirden önce, yeni(d, o) devirden sonra. */
async function kur(ad, once, yeni = async () => {}) {
  const d = await ac("2026-01-02"); await d.sirket(ad); d.gun("2026-12-01"); await d.ok("kasa açılışı", "post", "cash/opening", { amount: "5000", date: "2026-12-01" });
  const o = await once(d); d.gun("2027-01-08"); await d.devir(); await yeni(d, o); return { d, o };
}
const kartli = (ad, adet, fiyat, n, ilk) => async d => { const C = await d.cari(`Cari ${ad}`), f = await d.fatura(C, "2026-12-01", adet, fiyat, T(n, ilk)); const c = await d.cariOku(C); return { C, f, eskiK: c.plans[0].id }; };
const kartId = async (d, o) => (await d.cariOku(o.C)).plans[0].id;
/** 1.000 = 700 (15.01) + 300 (15.02): iki satır elle düzeltilir. */
const yedi_uc = ad => async d => { const o = await kartli(ad, 10, 100, 2, "2027-01-15")(d), k = await d.kartOku(o.eskiK), [a, b] = [...k.items].sort((x, y) => x.dueDate.localeCompare(y.dueDate)); await d.ok("taksit 700", "put", `plans/${o.eskiK}/items/${a.id}`, { dueDate: "2027-01-15", amount: "700" }); await d.ok("taksit 300", "put", `plans/${o.eskiK}/items/${b.id}`, { dueDate: "2027-02-15", amount: "300" }); return o; };
const cikis = async (s, geri) => { const b = await s.bitir(); let b2 = null, geriHata = ""; if (b.durum !== "done") { try { await geri(); } catch (e) { geriHata = String(e.message).slice(0, 300); } b2 = await s.bitir(); if (b2.durum !== "done") await s.vazgec().catch(() => {}); } return { b, b2, geriHata }; };

await Promise.all([
  // Y4 / Y19: yeni yılda vadesi değişmiş taksit
  dene("vade", async () => { const { d, o } = await kur("Vade", yedi_uc("Vade"), async (d, o) => { o.K = await kartId(d, o); const k = await d.kartOku(o.K), b = k.items.find(i => i.dueDate === "2027-02-15"); await d.ok("vade", "put", `plans/${o.K}/items/${b.id}`, { dueDate: "2027-02-28", amount: "300" }); });
    const once = await kartYaz(d, o.K), s = await duzeltmeOturumu(d); let iade; const r = await (async () => { iade = await s.iade(o.f, "2026-12-30", 8); return cikis(s, () => s.iptal(iade)); })(); const sonra = await kartYaz(d, o.K), mut = await d.mutabakat(); await d.kapat(); return { ...r, once, sonra, mut }; }),
  // Y5 / Y20: yeni yılda taksite bağlı tahsilat
  dene("tahsilat", async () => { const { d, o } = await kur("Tahsilat", yedi_uc("Tahsilat"), async (d, o) => { o.K = await kartId(d, o); const k = await d.kartOku(o.K), a = k.items.find(i => i.dueDate === "2027-01-15"); o.it = a.id; const r = await d.karttan(o.K, 75, "2027-01-08", { itemId: a.id }); if (r.status > 299) throw new Error(`karttan ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`); });
    const once = await kartYaz(d, o.K), s = await duzeltmeOturumu(d), iade = await s.iade(o.f, "2026-12-30", 7), r = await cikis(s, () => s.iptal(iade)); const sonra = await kartYaz(d, o.K), k = await d.kartOku(o.K); const bag = (k.entries || k.payments || []).filter(e => Number(e.amount) === 75).map(e => (e.itemId || e.item_id) === o.it ? "bağlı" : "bağsız").join(","); const mut = await d.mutabakat(); await d.kapat(); return { ...r, once, sonra, bag, mut }; }),
  // Y14: yeniden dağıtılmış kart
  dene("dagit", async () => { const { d, o } = await kur("Dağıt", kartli("Dağıt", 10, 100, 2, "2027-01-15"), async (d, o) => { o.K = await kartId(d, o); await d.ok("dağıt", "post", `plans/${o.K}/distribute`, { count: "4", firstDue: "2027-01-20", everyMonths: "1" }); });
    const once = await kartYaz(d, o.K), s = await duzeltmeOturumu(d), iade = await s.iade(o.f, "2026-12-30", 3), r = await cikis(s, () => s.iptal(iade)); const sonra = await kartYaz(d, o.K), mut = await d.mutabakat(); await d.kapat(); return { ...r, once, sonra, mut }; }),
  // Y8: silinmeyen Ocak gideri; sonra silinir
  dene("ocak", async () => { const { d, o } = await kur("Ocak", async d => ({ C: await d.cari("Cari Ocak") })); const s = await duzeltmeOturumu(d), x = await s.kasa("out", 12, "2027-01-06", "ocak gideri"), r = await cikis(s, () => s.kasaSil(x)); const L = (await d.ok("kasa", "get", "cash?from=2027-01-01&to=2027-12-31")).entries || []; await d.kapat(); return { ...r, iz: L.filter(e => /ocak gideri/.test(e.description || "")).length }; }),
  // Y9a / Y21: devirden önce girilmiş 05.01 gideri 25 → 35, sonra yeniden 25
  dene("tabanA", async () => { const { d, o } = await kur("Taban A", async d => { const C = await d.cari("Cari Taban"); d.gun("2027-01-05"); const e = await d.ok("gider", "post", "cash", { kind: "out", amount: "25", date: "2027-01-05", description: "ocak kira", cashForce: true, similarOk: true }); return { C, x: e.id || e.entry?.id || e.item?.id }; });
    const s = await duzeltmeOturumu(d), yaz = t => s.kasaDuzelt(o.x, { kind: "out", amount: String(t), date: "2027-01-05", description: "ocak kira", cashForce: true, similarOk: true }); await yaz(35); const r = await cikis(s, () => yaz(25)); const L = (await d.ok("kasa", "get", "cash?from=2027-01-01&to=2027-12-31")).entries || []; await d.kapat(); return { ...r, tutar: L.filter(e => /ocak kira/.test(e.description || "")).map(e => Number(e.amount)).join(",") }; }),
  // Y9b: aynı gider silinir
  dene("tabanB", async () => { const { d, o } = await kur("Taban B", async d => { const C = await d.cari("Cari Taban"); d.gun("2027-01-05"); const e = await d.ok("gider", "post", "cash", { kind: "out", amount: "25", date: "2027-01-05", description: "ocak kira", cashForce: true, similarOk: true }); return { C, x: e.id || e.entry?.id || e.item?.id }; });
    const s = await duzeltmeOturumu(d); await s.kasaSil(o.x); const b = await s.bitir(); if (b.durum !== "done") await s.vazgec().catch(() => {}); const L = (await d.ok("kasa", "get", "cash?from=2027-01-01&to=2027-12-31")).entries || []; await d.kapat(); return { b, tutar: L.filter(e => /ocak kira/.test(e.description || "")).map(e => Number(e.amount)).join(",") }; }),
  // Y11: oturumda girilen Aralık POS'u; valör (a) geçmiş, (b) ileride, (c) yanında Ocak gideri
  ...[["posA", 2, false], ["posB", 10, false], ["posC", 2, true]].map(([ad, gun, gider]) => dene(ad, async () => {
    const { d, o: { C } } = await kur(`POS ${ad}`, async d => { const B = "/api/workspace/bank"; await d.ham("post", `${B}/setup/dismiss`, {}); const h = await d.ok("hesap", "post", `${B}/accounts`, { bankName: "Deneme Bankası", name: "Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }); const p = await d.ok("pos", "post", `${B}/pos`, { name: "Deneme POS", bankAccountId: h.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: gun, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }); return { p: p.id || p.pos?.id, C: await d.cari("Cari POS") }; });
    const ps = (await d.ok("poslar", "get", "/api/workspace/bank/pos")); const pid = (ps.items || ps.pos || ps.terminals || ps)[0].id;
    const s = await duzeltmeOturumu(d); await s.ok("POS tahsilat", "post", `accounts/${C}/entries`, { kind: "in", amount: "100", date: "2026-12-30", method: "card", posId: pid, posInstallments: 1, note: "Aralık POS", similarOk: true, cashForce: true }); if (gider) await s.kasa("out", 7, "2027-01-05", "ocak ek");
    const b = await s.bitir(); if (b.durum !== "done") await s.vazgec().catch(() => {}); await d.kapat(); return { b }; })),
]);
const kod = b => (b ? (b.durum === "done" ? "tamam" : b.kod) : "koşulmadı"), temizMi = b => (TEKNIK.test(b.metin) ? `TEKNİK: ${b.metin.match(TEKNIK)[0]}` : "temiz"), icinde = (m, L) => L.filter(x => !(x instanceof RegExp ? x.test(m) : m.includes(x))).map(String).join(" / ");
await D.hucre("V1", "vadesi yeni yılda değişmiş taksit + 800 iade: durur (iki yerde)", al1("vade", s => ["yenile:iki-yerde", kod(s.b)]));
await D.hucre("V2", "iletide kartın ve carinin adı var, teknik söz yok", al1("vade", s => [" temiz", `${icinde(s.b.metin, ["Cari Vade", /taksit kart/i])} ${temizMi(s.b)}`]));
await D.hucre("V3", "iade iptal edilip Bitir'e yeniden basılınca tamam (Y19)", al1("vade", s => ["tamam", `${kod(s.b2)}${s.geriHata}`]));
await D.hucre("V4", "yeni yıldaki 28.02 vadesi ve kart 1.000 duruyor", al1("vade", s => ["1000/1000 [01-15:700:700 02-28:300:300] temiz", `${s.sonra} ${s.mut}`]));
await D.hucre("H1", "700'lük taksite yeni yılda 75 bağlı + 700 iade: durur (taksit tahsilatı)", al1("tahsilat", s => ["yenile:taksit-tahsilati", kod(s.b)]));
await D.hucre("H2", "iletide cari, vade, 700, 75, tahsilat günü; teknik söz yok", al1("tahsilat", s => [" temiz", `${icinde(s.b.metin, ["Cari Tahsilat", "15.01.2027", "700", "75", "08.01.2027"])} ${temizMi(s.b)}`]));
await D.hucre("H3", "iade iptal edilip Bitir'e yeniden basılınca tamam (Y20)", al1("tahsilat", s => ["tamam", `${kod(s.b2)}${s.geriHata}`]));
await D.hucre("H4", "taksit, 75 tahsilat ve bağı duruyor", al1("tahsilat", s => ["1000/925 [01-15:700:625 02-15:300:300] bağlı temiz", `${s.sonra} ${s.bag} ${s.mut}`]));
await D.hucre("G1", "yeni yılda 4 × 250 dağıtılmış kart + 300 iade: durur (iki yerde)", al1("dagit", s => ["yenile:iki-yerde", kod(s.b)]));
await D.hucre("G2", "iletide cari adı; teknik söz yok", al1("dagit", s => [" temiz", `${icinde(s.b.metin, ["Cari Dağıt"])} ${temizMi(s.b)}`]));
await D.hucre("G3", "iade iptal → Bitir tamam", al1("dagit", s => ["tamam", `${kod(s.b2)}${s.geriHata}`]));
await D.hucre("G4", "4 × 250 aynen", al1("dagit", s => ["1000/1000 [01-20:250:250 02-20:250:250 03-20:250:250 04-20:250:250] temiz", `${s.sonra} ${s.mut}`]));
await D.hucre("O1", "silinmeyen Ocak gideri: durur, 1 kayıt", al1("ocak", s => ["yenile:k-sonrasi 1", `${kod(s.b)} ${/(^|\D)1 kayıt|bir kayıt/i.test(s.b.metin) ? 1 : `? ${s.b.metin.slice(0, 160)}`}`]));
await D.hucre("O2", "gider silinip Bitir'e yeniden basılınca tamam; yeni yılda iz yok", al1("ocak", s => ["tamam 0", `${kod(s.b2)}${s.geriHata} ${s.iz}`]));
await D.hucre("B1", "devirden önceki 05.01 gideri oturumda 35 yapıldı: durur", al1("tabanA", s => ["yenile:k-sonrasi", kod(s.b)]));
await D.hucre("B2", "yeniden 25 yapılınca Bitir tamam ya da ileti Vazgeç yolunu yazar; yeni yılda 25", al1("tabanA", s => ["yol var 25", `${kod(s.b2) === "tamam" || /vazgeç/i.test(s.b.metin) ? "yol var" : `ÇIKMAZ ${s.b.metin.slice(0, 260)}`} ${s.tutar}`]));
await D.hucre("B3", "silinirse de durur; yeni yılda 25", al1("tabanB", s => ["yenile:k-sonrasi 25", `${kod(s.b)} ${s.tutar}`]));
await D.hucre("P1", "Aralık POS'u, valörü geçmiş: neden POS (tarih değil)", al1("posA", s => ["yenile:tasinan-kalem temiz", `${kod(s.b)} ${temizMi(s.b)}`]));
await D.hucre("P2", "Aralık POS'u, valörü ileride: neden POS", al1("posB", s => ["yenile:tasinan-kalem temiz", `${kod(s.b)} ${temizMi(s.b)}`]));
await D.hucre("P3", "yanında Ocak gideri: iki neden birlikte, gider 1 kayıt", al1("posC", s => ["k-sonrasi+tasinan-kalem", kod(s.b).replaceAll("yenile:", "").split("+").sort().join("+")]));
await D.hucre("P4", "P1 iletisi POS sözünü ve ne yapılacağını yazıyor", al1("posA", s => ["", icinde(s.b.metin, [/POS/, /valör|bankaya geçiş günü/i])]));
for (const k in S) if (S[k]?.b?.metin) console.log(`  ileti ${k}: ${S[k].b.metin.slice(0, 900)}`);
process.exit(D.bitir([]));
