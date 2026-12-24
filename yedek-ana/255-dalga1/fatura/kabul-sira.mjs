// S-255-12 = A — düzenlenen fatura cari hareketlerindeki yerini korur (fatura-1 §3.0). Beklenen sayılar S2'den (vade ↑, belge tarihi ↑, kayıt sırası ↑) ve kullanıcının "ödeme ilk faturada kalsın" yanıtından elle.
// Kullanım: KOK=<ağaç> node kabul-sira.mjs [--bugun]; BOLUM=S,C ile yalnız o bölümler.
import { ac, sar, imp, kalem, defter, KOK } from "./kabul-ortak.mjs";
const W = "/api/workspace";
const BUGUN_TUTMAZ = ["S1", "S2", "S3b", "S4", "S5", "S6", "S7", "S8", "S10", "S13", "S14", "S15", "S16", "S17", "S18"];
const D = defter(BUGUN_TUTMAZ);
const B = (ad, fn) => (!process.env.BOLUM || process.env.BOLUM.split(",").includes(ad) ? D.bolum(ad, fn) : null);
let dk = 0;
/** Her yazımdan önce saat bir dakika ilerler (aynı anda yazılmış iki belge gerçek kullanımda olmaz). */
const ileri = x => { dk += 1; const s = 9 + Math.floor(dk / 60); x.s.server.clock.set(`${x.gun}T${String(s).padStart(2, "0")}:${String(dk % 60).padStart(2, "0")}:00+03:00`); };
const basla = async (gun, tut) => { dk = 0; const x = await ac(gun); x.gun = gun; tut(x); return x; };
const duz = t => kalem(t, { vatRate: 0 });
const vadeli = (dueDate, ek = {}) => ({ payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate, ...ek } });
const sat = async (x, C, tutar, ek = {}, kind = "sale", gun = "2026-11-02") => { ileri(x); const r = await x.fatura(kind, C, gun, [duz(tutar)], { ...vadeli("2026-12-02"), ...ek }); return r.invoice?.id || r.id; };
const para = async (x, C, tutar, gun = "2026-11-10", kind = "in") => { ileri(x); return x.kayit(C, kind, tutar, gun); };
const fat = async (x, id) => { const d = await x.faturaOku(id); return d.invoice || d; };
const govde = (v, ek = {}) => ({ kind: v.kind, scenario: v.scenario, accountId: v.accountId, originalId: v.originalId || "", issueDate: v.issueDate, issueTime: v.issueTime, profile: v.profile, currency: v.currency, number: v.number, note: "Açıklama düzeltildi", pricesIncludeVat: v.pricesIncludeVat,
  lines: v.lines.map(l => ({ itemId: l.itemId || "", name: l.name, code: l.code || "", unit: l.unit, qty: String(l.qty), unitPrice: String(l.unitPrice), discountRate: String(l.discountRate || 0), vatRate: String(l.vatRate || 0), originLineId: l.originLineId || "", expenseCode: l.expenseCode || "" })),
  payment: { cash: (v.payment?.cash || []).map((k, i) => ({ amount: String(k.amount), method: k.method, lineKey: k.lineKey || `i${i}` })), cheques: (v.payment?.cheques || []).map(k => ({ ...k, amount: String(k.amount) })), endorse: [], rest: "open", dueDate: v.dueDate || "" }, force: true, stockForce: true, cashForce: true, ...ek });
const duzenle = async (x, id, degis = b => b) => { ileri(x); const r = await x.api.post(`${W}/invoices/${id}/edit`, degis(govde(await fat(x, id)))); if (r.status !== 200) throw new Error(`düzenle: ${r.status} ${JSON.stringify([r.code, r.error]).slice(0, 300)}`); return r.data; };
const fiyat = f => b => ({ ...b, lines: b.lines.map(l => ({ ...l, unitPrice: String(f) })) });
/** Faturaların açık kalanı, verilen sırayla. */
const acik = async (x, ...ids) => { const out = []; for (const id of ids) out.push(Number((await fat(x, id)).open) || 0); return out; };
const ekstre = async (x, C) => { const d = await x.ok("cari", x.api.get(`${W}/accounts/${C}`)); return d.ledger.map(l => `${l.debit ? `+${l.debit}` : `-${l.credit}`}=${l.balance}`).join(" | "); };
const kartKalan = async (x, id) => { const v = await fat(x, id); const d = await x.ok("kart", x.api.get(`${W}/plans/${v.planId}`)); return (d.plan || d).items.map(i => Number(i.remaining)); };

// F1 1.200 ve F2 2.400: aynı gün (02.11), aynı vade (02.12); 10.11'de bağsız 900 → F1'in 900'ü kapanır, 300 / 2.400.
await B("S", async tut => {
  const x = await basla("2026-11-20", tut);
  const kur = async ad => { ileri(x); const C = await x.cari(ad), f1 = await sat(x, C, 1200), f2 = await sat(x, C, 2400); await para(x, C, 900); return { C, f1, f2 }; };
  let k = await kur("Bir");
  await D.hucre("S0", "düzenlemeden önce", [300, 2400], () => acik(x, k.f1, k.f2));
  await D.hucre("S1", "ilk faturanın yalnız açıklaması düzeltilir", [300, 2400], async () => { await duzenle(x, k.f1); return acik(x, k.f1, k.f2); });
  await D.hucre("S4", "ikinci kez düzeltilir", [300, 2400], async () => { await duzenle(x, k.f1); return acik(x, k.f1, k.f2); });
  k = await kur("İki");
  await D.hucre("S2", "ilk faturanın tutarı 1.200 → 1.300", [400, 2400], async () => { await duzenle(x, k.f1, fiyat(1300)); return acik(x, k.f1, k.f2); });
  k = await kur("Üç");
  await D.hucre("S3", "ikinci faturanın açıklaması (DEĞİŞMEZ)", [300, 2400], async () => { await duzenle(x, k.f2); return acik(x, k.f1, k.f2); });
  await D.hucre("S3b", "yazan ve yazım anı: satırı ilk yazan kişi ve an kalır, son değiştiren ve değiştirme anı yazılır", true, async () => { const r = x.store.get("SELECT created_at AS a, updated_at AS u, updated_by AS b FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind = 'debt'", k.f2); return r.a < r.u && Boolean(r.b); });
  // Ortadaki fatura: 1.500 → F1 1.200 + F2 300. F2 2.400 → 2.000 olunca 1.700 kalır; başa ya da sona atan kod başka sayı verir (başa: 500 / 1.200 / 600; sona: 0 / 2.000 / 300).
  ileri(x); const C = await x.cari("Orta"), a = await sat(x, C, 1200), b = await sat(x, C, 2400), c = await sat(x, C, 600); await para(x, C, 1500);
  await D.hucre("S7", "üç faturanın ortadakinin tutarı 2.400 → 2.000", [0, 1700, 600], async () => { await duzenle(x, b, fiyat(2000)); return acik(x, a, b, c); });
  // Şüpheli: 05.11'in 1.200'ü önce yazılan F1'i tutar; F1'e bağlı 900'ün hepsi şüpheliden düşer → şüpheli 300, şüpheli dışı 2.400. Faturayı sona atan kod şüpheliyi F2'ye taşır: 1.200 / 1.500.
  ileri(x); const S = await x.cari("Şüpheli"), s1 = await sat(x, S, 1200); await sat(x, S, 2400); ileri(x); await x.supheli(S, 1200, "2026-11-05"); ileri(x); await x.kayit(S, "in", 900, "2026-11-10", { invoiceId: s1 });
  const ayrim = async () => { const t = (await x.ok("cari", x.api.get(`${W}/accounts/${S}`))).totals; return [Number(t.doubtfulQueue), Number(t.balance) - Number(t.doubtfulQueue)]; };
  await D.hucre("S18a", "şüpheli carinin faturası, düzenlemeden önce: şüpheli / şüpheli dışı", [300, 2400], ayrim);
  await D.hucre("S18", "yalnız açıklaması düzeltilir: ayrım değişmez", [300, 2400], async () => { await duzenle(x, s1); return ayrim(); });
  await D.hucre("S9", "Mutabakat Testi ve Defter Mutabakatı", [true, true], () => x.denk());
});
// Aynı gün fatura + tahsilat: ekstrede önce fatura, sonra tahsilat.
await B("E", async tut => {
  const x = await basla("2026-11-20", tut);
  ileri(x); const C = await x.cari("Aynı Gün"), f = await sat(x, C, 1200); await para(x, C, 500, "2026-11-02");
  await D.hucre("S5", "aynı günün ekstresinde fatura önce kalır", "+1200=1200 | -500=700", async () => { await duzenle(x, f); return ekstre(x, C); });
  ileri(x); const P = await x.cari("Peşinli"), g = await sat(x, P, 1200, vadeli("2026-12-02", { cash: [{ amount: "200", method: "cash" }] })); await para(x, P, 500, "2026-11-02");
  await D.hucre("S14", "formunda 200 peşin olan fatura", "+1200=1200 | -200=1000 | -500=500", async () => { await duzenle(x, g); return ekstre(x, P); });
});
// 03.11'de 1.200'lük Mevcut Borç kartı: en önce yazılan F1'i taksitlendirir; F1 düzeltilince kart F1'de kalır.
await B("K", async tut => {
  const x = await basla("2026-11-20", tut);
  ileri(x); const C = await x.cari("Kart"), f1 = await sat(x, C, 1200), f2 = await sat(x, C, 2400); ileri(x);
  await x.ok("kart", x.api.post(`${W}/plans`, { name: "Kart", registeredOn: "2026-11-03", total: "1200", accountId: C, mode: "auto", count: "2", firstDue: "2027-01-15", everyMonths: "1", coversBalance: true }));
  await D.hucre("S6a", "kart açılınca", [0, 2400], () => acik(x, f1, f2));
  await D.hucre("S6", "kartın taksitlendirdiği fatura düzeltilir", [0, 2400], async () => { await duzenle(x, f1); return acik(x, f1, f2); });
});
// Alış yönü ve kendi kartı olan (taksitli) fatura.
await B("A", async tut => {
  const x = await basla("2026-11-20", tut);
  ileri(x); const T = await x.cari("Satıcı", "supplier"), a1 = await sat(x, T, 1200, { number: "AL-1" }, "purchase"), a2 = await sat(x, T, 2400, { number: "AL-2" }, "purchase"); await para(x, T, 900, "2026-11-10", "out");
  await D.hucre("S8", "alış faturası", [300, 2400], async () => { await duzenle(x, a1); return acik(x, a1, a2); });
  // 1.200 = 02.12 600 + 02.01 600; F2 2.400 vade 02.12; 900 → önce 02.12 taksiti (600), sonra F2 (300): kart 0 + 600, F2 2.100. Tutar 1.300 olunca 650 + 650: kart 0 + 650, F2 2.150.
  ileri(x); const C = await x.cari("Taksitli"), plan = { payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 2, firstDue: "2026-12-02", everyMonths: 1 } } };
  const f1 = await sat(x, C, 1200, plan), f2 = await sat(x, C, 2400); await para(x, C, 900);
  await D.hucre("S10a", "taksitli fatura, düzenlemeden önce", [[0, 600], 2100], async () => [await kartKalan(x, f1), ...(await acik(x, f2))]);
  await D.hucre("S10", "taksitli faturanın tutarı 1.300 olur, plan aynı", [[0, 650], 2150], async () => { await duzenle(x, f1, b => ({ ...fiyat(1300)(b), ...plan })); return [await kartKalan(x, f1), ...(await acik(x, f2))]; });
});
// Cari değişirse yeni carideki ödeme yerinde kalır: B'nin faturası F3 (1.000), 900 ödemesi F3'te; A'dan aynı gün aynı vadeli F1 (1.200) B'ye alınır → F3 100, F1 1.200 (bugünkü gibi).
await B("C", async tut => {
  const x = await basla("2026-11-20", tut);
  ileri(x); const a = await x.cari("Yanlış Cari"); ileri(x); const b = await x.cari("Doğru Cari"), f1 = await sat(x, a, 1200), f3 = await sat(x, b, 1000); await para(x, b, 900);
  await D.hucre("S11", "carisi değişen fatura yeni carinin ödemesini almaz (DEĞİŞMEZ)", [1200, 100], async () => { await duzenle(x, f1, g => ({ ...g, accountId: b })); return acik(x, f1, f3); });
});
// 2.5.4'te düzenlenip sırası kaymış fatura: yeni sürümde kendiliğinden ve dokunmadan kaydedilince sayı değişmez (1.200 / 1.500 kalır). Veri 2.5.4'ün gerçek koduyla üretilir.
await B("G", async tut => {
  const { bootVersion, tagsAvailable } = await imp("test/guvenilirlik/surumler.mjs");
  const { mkdtempSync } = await import("node:fs"); const { tmpdir } = await import("node:os"); const { join } = await import("node:path");
  const eski = tagsAvailable(["v2.5.4"]) ? "v2.5.4" : "ace3aad17";
  const dir = mkdtempSync(join(tmpdir(), "sira-eski-")); let an = Date.parse("2026-11-20T09:00:00+03:00");
  const v = await bootVersion(eski, { dataDir: join(dir, "data"), backupDir: join(dir, "yedek"), now: () => new Date(an) });
  dk = 0; const x = sar({ api: await v.login(), app: v.app, server: { clock: { set: t => { an = Date.parse(t); } }, close: v.close } }); x.gun = "2026-11-20";
  ileri(x); const C = await x.cari("Eski"), f1 = await sat(x, C, 1200), f2 = await sat(x, C, 2400); await para(x, C, 900); await duzenle(x, f1);
  const once = await acik(x, f1, f2); await x.kapat();
  dk = 0; const { boot } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
  const y = sar(await boot({ dataDir: join(dir, "data"), backupDir: join(dir, "yedek"), now: { time: "2026-11-21T09:00:00+03:00", fixed: true } })); y.gun = "2026-11-21"; tut(y);
  await D.hucre("S12", "2.5.4'te sırası kaymış fatura: açılışta ve dokunmadan kaydedince", [[1200, 1500], [1200, 1500], [1200, 1500]], async () => { const acilis = await acik(y, f1, f2); await duzenle(y, f1); return [once, acilis, await acik(y, f1, f2)]; });
});
// Çekli fatura: 1.200'ün 500'ü formdaki çek, aynı gün ayrıca 300 nakit. Kapanan tutarlar aynı; ekstrede sıra fatura · çek · nakit.
await B("Q", async tut => {
  const x = await basla("2026-11-20", tut);
  ileri(x); const C = await x.cari("Çekli"), f = await sat(x, C, 1200, vadeli("2026-12-02", { cheques: [{ instrument: "cheque", amount: "500", dueDate: "2026-12-20", serialNo: "77", bank: "Ziraat", drawer: "Çekli" }] })); await para(x, C, 300, "2026-11-02");
  await D.hucre("S13", "formunda çek olan fatura", "+1200=1200 | -500=700 | -300=400", async () => { await duzenle(x, f); return ekstre(x, C); });
});
// Stok kartı: aynı gün 10 adet alış, sonra 3 adet satış. Alış düzeltilince satır yerinde kalır; kartın yürüyen miktarı eksiye düşmez.
await B("T", async tut => {
  const x = await basla("2026-11-20", tut);
  const kur = async ad => { ileri(x); const T = await x.cari(`${ad} Satıcı`, "supplier"); const C = await x.cari(`${ad} Müşteri`); const u = await x.urun(ad, "50"); ileri(x);
    const al = await x.fatura("purchase", T, "2026-11-02", [{ ...duz(50), itemId: u, name: ad, qty: "10", unitPrice: "50" }], { ...vadeli("2026-12-02"), number: `ST-${ad}` }); ileri(x);
    const sa = await x.fatura("sale", C, "2026-11-02", [{ ...duz(80), itemId: u, name: ad, qty: "3", unitPrice: "80" }], vadeli("2026-12-02")); return { C, u, al: al.invoice?.id || al.id, sa: sa.invoice?.id || sa.id }; };
  const yuruyen = async u => { const d = await x.ok("ürün", x.api.get(`${W}/stock/${u}`)); return (d.item || d).moves.map(m => `${m.kind === "in" ? "+" : "-"}${m.qty}=${m.balance}`).join(" | "); };
  let k = await kur("Halı");
  await D.hucre("S15a", "ürün kartı, düzenlemeden önce", "+10=10 | -3=7", () => yuruyen(k.u));
  await D.hucre("S15", "alış faturasının yalnız açıklaması düzeltilir", "+10=10 | -3=7", async () => { await duzenle(x, k.al); return yuruyen(k.u); });
  k = await kur("Kilim");
  await D.hucre("S16", "alışın miktarı 10 → 12", "+12=12 | -3=9", async () => { await duzenle(x, k.al, b => ({ ...b, lines: b.lines.map(l => ({ ...l, qty: "12" })) })); return yuruyen(k.u); });
  k = await kur("Yolluk"); ileri(x); const yeni = await x.cari("Yolluk Yeni Satıcı", "supplier");
  await D.hucre("S17", "alışın satıcısı değişir: stok satırı yine yerinde", "+10=10 | -3=7", async () => { await duzenle(x, k.al, b => ({ ...b, accountId: yeni })); return yuruyen(k.u); });
});
process.exit(D.bitir());
