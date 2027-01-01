// 2.5.5 S-MMI-1, S-255-1, S-255-2, S-255-3 = A — iptal edilen faturanın asıl maddesi yerinde kalır, iptal gününe ters kayıt yazılır; KDV Özeti, KDV Mahsup Fişi, Stopaj ve Tevkifat Özeti defterle aynı.
//
// NASIL BOZULUR (hücreler bu listeden): mahsup edilmiş ayın faturası sonraki ay iptal · aynı gün kesilip iptal · alış, dönemi ileri alış, iade, tevkifatlı alış iptali · KDV'li banka masrafı ters kaydı ·
//   yıl dönmüş iptal (Aralık mahsuplu / mahsupsuz / kilitli; iptal 31.12'nin kendisinde; Kasım faturası) · kilitli dönem · şüpheli alacaklı cari · 2.5.3'ün iptali · Sil ve geri yükle · yarıda kalan e-Arşiv iptali.
// KÂHİN (ders 5): sayılar iş emrinin hücre tablosundan elle. DERS 59: her beklenenin yanında yanlış yolun vereceği sayı yazar.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { ZIRAAT_IBAN } from "./banka-210-hesap-ortak.mjs";
import { dosyaAc, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const acilan = [];
const ac = async (...args) => { const D = await dosyaAc(...args); acilan.push(D); return D; };
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });
const sec = (m, ...kodlar) => kodlar.map(kod => m[kod] ?? 0);

/** O: 10.02.2026 satış 5.000 + 1.000; 12.02 hizmet alışı 2.000 + 400. */
async function O(D, { satis = true, alis = true, donem = "" } = {}) {
  D.gun("2026-02-10");
  const M = await D.cari("Müşteri");
  const S = await D.cari("Satıcı", "supplier");
  const f = satis ? await D.fatura(M, "2026-02-10", { net: 5000, kdv: 20 }) : "";
  D.gun("2026-02-12");
  const a = alis ? await D.fatura(S, "2026-02-12", { kind: "purchase", net: 2000, kdv: 20, ...(donem ? { vatPeriod: donem } : {}) }) : "";
  return { M, S, f, a };
}
/** Her hücrenin sonunda: Mutabakat Testi ve Defter Mutabakatı yeşil; ters madde = asıl maddenin tersi (hesap, tutar, cari). */
async function saglam(D, ad) {
  await D.mutabakat(ad);
  const { reconciliation } = await D.oku("ledger");
  assert.equal(reconciliation.ok, true, `${ad}: Defter Mutabakatı ${JSON.stringify(reconciliation).slice(0, 500)}`);
  // Yazım hızlı kapıda kalır: dokunulan belgenin iki maddesi birlikte okunur, "bulgu" ile bütün defterin denetimine düşülmez (iş emri §11).
  assert.equal(D.app.integrity.stats().tally.bulgu || 0, 0, `${ad}: hızlı kapı ${JSON.stringify(D.app.integrity.stats().tally)}`);
  const entries = D.app.ledger.build();
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  const tersler = entries.filter(entry => entry.id.startsWith("invoice-cancel:"));
  for (const ters of tersler) {
    const asil = byId.get(ters.id.replace("invoice-cancel:", "invoice:"));
    assert.deepEqual(ters.lines.map(line => ({ ...line, debit: line.credit, credit: line.debit })), asil.lines, `${ad}: ters madde aslın tersi`);
    assert.ok(ters.date >= asil.date);
  }
  return tersler.length;
}

describe("İptal ters kaydı: satış ve KDV mahsubu", () => {
  it("1, 2: aynı ay ve aynı gün iptal — dört madde sırayla; ters kayıt asıldan sonra", async () => {
    const D = await ac("2026-02-10");
    const { M, f } = await O(D);
    D.gun("2026-02-20");
    await D.iptal(f);
    D.gun("2026-03-02");
    await D.mahsup("2026-02");
    const y = await D.yevmiye("2026-02-01", "2026-02-28");
    assert.deepEqual(y.map(row => `${row[0]} ${row[1]}`), ["10.02.2026 Satış faturası", "12.02.2026 Alış faturası", "20.02.2026 Fatura İptali", "28.02.2026 KDV Mahsup Fişi"]);
    const no = (await D.oku(`invoices/${f}`)).number;
    assert.equal(y[2][2], `İptal — ${no} (10.02.2026)`);
    assert.deepEqual(y[2].slice(3).sort(), ["120 A 6000", "391 B 1000", "600 B 5000"]);
    const { trial } = await D.oku("ledger?to=2026-02-28");
    const h = trial.accounts.find(row => row.code === "120");
    assert.deepEqual([h.debit, h.credit], [6000, 6000], "silme: 120 hareketi 0 / 0");
    const [fis] = await D.fisler();
    assert.deepEqual([fis.outMinor, fis.inMinor, fis.carryOutMinor, fis.stale], [0, 40000, 40000, false], "mahsup H 0, İ 400, devreden 400");
    // 2: ayrı satış aynı gün kesilip iptal edilir.
    D.gun("2026-03-05");
    const g = await D.fatura(M, "2026-03-05", { net: 100, kdv: 20 });
    await D.iptal(g);
    assert.deepEqual((await D.yevmiye("2026-03-05", "2026-03-05")).map(row => row[1]), ["Satış faturası", "Fatura İptali"], "sınıf 20: ters sıra");
    assert.equal(await saglam(D, "1-2"), 2);
    // Cari ekstresi BUGÜNKÜ GİBİ (S-255-2 = A): iptal edilen faturanın satırı yok.
    assert.deepEqual(await D.ekstre(M), []);
  });

  it("3, 4, 5: mahsup edilmiş ayın faturası sonraki ay iptal — Şubat aynen, Mart eksi; KDV Özeti defterle aynı", async () => {
    const D = await ac("2026-02-10");
    const { f } = await O(D);
    D.gun("2026-03-01");
    await D.mahsup("2026-02");
    const once = await D.mizan("2026-02-28");
    D.gun("2026-03-05");
    await D.iptal(f);
    const m28 = await D.mizan("2026-02-28");
    assert.deepEqual(m28, once, "28.02 mizanı iptalden önceki gibi");
    assert.deepEqual(sec(m28, "120", "600", "391", "360"), [6000, -5000, 0, -600], "3 (silme: 120 0, 391 1.000 B)");
    assert.equal((await D.fisler())[0].stale, false, "3: fiş güncel");
    const s = await D.kdv("2026-02-01", "2026-02-28");
    assert.deepEqual([s.ozet["Hesaplanan KDV (391) (İadeler Düşülmüş)"], s.ozet["Ödenecek KDV"]], [1000, 600], "5 Şubat (yalnız defteri değiştiren: Hesaplanan 0)");
    const q = await D.kdv("2026-03-01", "2026-03-31");
    assert.deepEqual(q.satirlar, ["Mart 2026 · İptal Edilen Satış Faturası · -1000"], "5 Mart");
    assert.deepEqual([q.ozet["Hesaplanan KDV (391) (İadeler Düşülmüş)"], q.ozet["Sonraki Döneme Devreden KDV"]], [-1000, 1000]);
    const iki = await D.kdv("2026-02-01", "2026-03-31");
    assert.deepEqual([iki.ozet["Hesaplanan KDV (391) (İadeler Düşülmüş)"], iki.altlar["TOPLAM Satış"], iki.altlar["TOPLAM Alış"]], [0, 0, 400], "iki aylık aralık");
    D.gun("2026-04-01");
    assert.deepEqual(await D.onizle("2026-03").then(p => [p.h, p.i, p.odenecek, p.sonraki]), [-1000, 0, 0, 1000], "4 ön izleme");
    await D.mahsup("2026-03");
    const m31 = await D.mizan("2026-03-31");
    assert.deepEqual(sec(m31, "391", "190", "120", "600"), [0, 1000, 0, 0], "4 (tek taraflı kayıt: 391 açık kalır)");
    await saglam(D, "3-5");
  });

  it("6: mahsup edilmiş alış sonraki ay iptal — azalış iptal ayının kendi satırı, iki kez düşülmez", async () => {
    const D = await ac("2026-02-10");
    const { a } = await O(D, { satis: false });
    D.gun("2026-03-01");
    await D.mahsup("2026-02");
    D.gun("2026-03-05");
    await D.iptal(a);
    assert.deepEqual(sec(await D.mizan("2026-02-28"), "770", "320", "190"), [2000, -2400, 400], "28.02 (silme: 770 0)");
    D.gun("2026-04-01");
    const p = await D.onizle("2026-03");
    assert.deepEqual([p.i, p.devreden, p.odenecek, p.sonraki, p.uyari], [-400, 400, 0, 0, []], "Mart (iki kez düşen: −800); 'azaltan kayıtlar' uyarısı yok");
    await D.mahsup("2026-03");
    assert.deepEqual(sec(await D.mizan("2026-03-31"), "191", "190", "770", "320"), [0, 0, 0, 0]);
    const q = await D.kdv("2026-03-01", "2026-03-31");
    assert.equal(q.satirlar[0], "Mart 2026 · İptal Edilen Alış Faturası · -400");
    await saglam(D, "6");
  });

  it("7: KDV İndirim Dönemi ileri alış iptal ayından önce iptal — üç ayda da 0", async () => {
    const D = await ac("2026-02-10");
    const { a } = await O(D, { satis: false, donem: "2026-04" });
    D.gun("2026-03-05");
    await D.iptal(a);
    D.gun("2026-05-02");
    const aylar = [];
    for (const ay of ["2026-02", "2026-03", "2026-04"]) aylar.push((await D.onizle(ay)).i);
    assert.deepEqual(aylar, [0, 0, 0], "dönemi unutan 400 / −400 / 0; iptal ayına yazan 0 / −400 / 400");
    const nisan = await D.kdv("2026-04-01", "2026-04-30");
    assert.deepEqual(nisan.satirlar, ["Nisan 2026 · Alış · 400", "Nisan 2026 · İptal Edilen Alış Faturası · -400"]);
    assert.equal(nisan.ozet["İndirilecek KDV (191) (İadeler Düşülmüş)"], 0);
    assert.ok(!/Mahsup Edilmemiş/.test(JSON.stringify(nisan.ham)), "neti 0 olan ay 'Mahsup Edilmemiş Ay' görünmez");
    // Dönemi iptal ayından ÖNCE olan alış: asıl dönem ayında, iptal kendi ayında.
    D.gun("2026-05-04");
    const S = await D.cari("İkinci Satıcı", "supplier");
    const b = await D.fatura(S, "2026-02-13", { kind: "purchase", net: 1000, kdv: 20, vatPeriod: "2026-03" });
    await D.iptal(b);
    D.gun("2026-06-01");
    assert.deepEqual([(await D.onizle("2026-02")).i, (await D.onizle("2026-03")).i, (await D.onizle("2026-05")).i], [0, 200, -200]);
    await saglam(D, "7");
  });
});

describe("İptal ters kaydı: yıl sınırı, kilit", () => {
  const CUMLE = /28\.12\.2026 tarihli.*31\.12\.2026 tarihiyle yazılır, ama Aralık 2026 KDV mahsubu yapılmış\. İptal yapılmadı, hiçbir kayıt değişmedi\..*“KDV Mahsup Fişi Oluştur” penceresinden Aralık 2026 mahsubunu geri alın, faturayı iptal edin, mahsubu yeniden yapın; ya da bu yıl iade faturası kesin\.$/;
  const aralik = async D => {
    const M = await D.cari("Müşteri");
    D.gun("2026-12-05");
    const a = await D.fatura(M, "2026-12-05", { net: 1000, kdv: 20 });
    D.gun("2026-12-28");
    const b = await D.fatura(M, "2026-12-28", { net: 5000, kdv: 20 });
    return { M, a, b };
  };

  it("8 (devirsiz bölümü): 28.12 faturası 03.01'de iptal — ters kayıt 31.12, mahsup 200", async () => {
    const D = await ac("2026-12-01");
    const { b } = await aralik(D);
    D.gun("2027-01-03");
    await D.iptal(b);
    const y = await D.yevmiye("2026-12-01", "2027-01-31");
    assert.deepEqual(y.map(row => `${row[0]} ${row[1]}`), ["05.12.2026 Satış faturası", "28.12.2026 Satış faturası", "31.12.2026 Fatura İptali"]);
    await D.mahsup("2026-12");
    assert.deepEqual(sec(await D.mizan("2026-12-31"), "600", "120", "360", "391"), [-1000, 1200, -200, 0], "iptal gününü yazan: mahsup 1.200");
    await saglam(D, "8");
  });

  it("9, 10: Aralık mahsubu yapılmış — 409, hiçbir kayıt değişmez; kilitliyken önce kilit cümlesi; mahsup geri alınınca iptal olur", async () => {
    const D = await ac("2026-12-01");
    const { b } = await aralik(D);
    D.gun("2027-01-02");
    await D.mahsup("2026-12");
    D.gun("2027-01-03");
    const once = [await D.mizan("2026-12-31"), await D.fisler(), D.satirlar("SELECT * FROM invoices ORDER BY id"), D.satirlar("SELECT * FROM account_entries ORDER BY id")];
    const simdi = async () => [await D.mizan("2026-12-31"), await D.fisler(), D.satirlar("SELECT * FROM invoices ORDER BY id"), D.satirlar("SELECT * FROM account_entries ORDER BY id")];
    assert.deepEqual(sec(once[0], "120", "600", "391", "360"), [7200, -6000, 0, -1200]);
    const ret = await D.iptalDene(b);
    assert.deepEqual([ret.status, ret.code], [409, "invoice-cancel-year-closed"], ret.error);
    assert.match(ret.error, CUMLE);
    assert.deepEqual(await simdi(), once, "denetimsiz: 391 1.000 B");
    // 10: kilitli
    await D.kilit("2026-12-31");
    const kilitli = await D.iptalDene(b);
    assert.deepEqual([kilitli.status, kilitli.code], [409, "period-locked"], kilitli.error);
    await D.kilit("");
    assert.equal((await D.iptalDene(b)).code, "invoice-cancel-year-closed", "tek denetim: ikincisi atlanır");
    await D.kilit("2026-11-30");
    assert.equal((await D.iptalDene(b)).code, "invoice-cancel-year-closed", "kilit 30.11 iken fatura kilitli değil");
    await D.kilit("");
    await D.fisGeriAl("2026-12");
    await D.iptal(b);
    await D.mahsup("2026-12");
    assert.equal((await D.fisler()).find(row => row.status === "active").payableMinor, 20000, "yeni mahsup 200");
    await saglam(D, "9-10");
  });

  it("9b: iptal 31.12'nin KENDİSİNDE, Aralık mahsubu yapılmış — yine 409; fiş güncel kalır", async () => {
    const D = await ac("2026-12-28");
    const M = await D.cari("Müşteri");
    const b = await D.fatura(M, "2026-12-28", { net: 5000, kdv: 20 });
    D.gun("2026-12-31");
    await D.mahsup("2026-12");
    const ret = await D.iptalDene(b);
    assert.equal(ret.code, "invoice-cancel-year-closed", "yalnız 'çekildiyse' denetleyen: iptal eder");
    assert.match(ret.error, CUMLE);
    assert.deepEqual(sec(await D.mizan("2026-12-31"), "391", "360"), [0, -1000]);
    assert.equal((await D.fisler())[0].stale, false);
    await saglam(D, "9b");
  });

  it("11: 20.11 faturası 03.01'de iptal — Kasım mahsubu engel değil; ters kayıt 31.12, Kasım fişi güncel, Aralık H −200", async () => {
    const D = await ac("2026-11-20");
    const M = await D.cari("Müşteri");
    const f = await D.fatura(M, "2026-11-20", { net: 1000, kdv: 20 });
    D.gun("2026-12-01");
    await D.mahsup("2026-11");
    D.gun("2027-01-03");
    await D.iptal(f);
    assert.equal(D.satirlar("SELECT cancel_date AS d FROM invoices WHERE id = ?", f)[0].d, "2026-12-31");
    const [fis] = await D.fisler();
    assert.deepEqual([fis.stale, fis.payableMinor], [false, 20000], "Kasım mahsubuna bakan: ret");
    assert.equal((await D.onizle("2026-12")).h, -200);
    await saglam(D, "11");
  });

  it("iade belgesinin, makbuzun yıl cümlesinde 'iade faturası kesin' yazmaz", async () => {
    const D = await ac("2026-12-28");
    const M = await D.cari("Müşteri");
    const s = await D.fatura(M, "2026-12-28", { kind: "smm", net: 1000, kdv: 20 });
    D.gun("2027-01-02");
    await D.mahsup("2026-12");
    const ret = await D.iptalDene(s);
    assert.equal(ret.code, "invoice-cancel-year-closed");
    assert.match(ret.error, /mahsubu yeniden yapın\.$/);
  });

  it("13: kilitli ayın faturası — 409; mizan, cari, fiş aynen", async () => {
    const D = await ac("2026-02-10");
    const { M, f } = await O(D);
    D.gun("2026-03-01");
    await D.mahsup("2026-02");
    await D.kilit("2026-02-28");
    D.gun("2026-03-05");
    const once = [await D.mizan(), await D.ekstre(M), await D.fisler()];
    const ret = await D.iptalDene(f);
    assert.deepEqual([ret.status, ret.code], [409, "period-locked"]);
    assert.deepEqual([await D.mizan(), await D.ekstre(M), await D.fisler()], once);
    await saglam(D, "13");
  });

  // Ders 59: bütün iptalleri sayan kod 'Kilitten Sonra'da, iptali hiç saymayan 'Yalnız İptalli'de kırmızı.
  it("13b: kilitli aydaki faturası iptal edilmiş carinin türü değişmez (maddeler türe göre yazılır); faturası kilitten sonraysa değişir", async () => {
    const D = await ac("2026-02-10");
    const [C, S] = [await D.cari("Yalnız İptalli"), await D.cari("Kilitten Sonra")];
    const f = await D.fatura(C, "2026-02-10", { net: 5000, kdv: 20 });
    D.gun("2026-03-05");
    const g = await D.fatura(S, "2026-03-05", { net: 700, kdv: 20 });
    await D.iptal(f);
    await D.iptal(g);
    await D.kilit("2026-02-28");
    const mizanlar = async () => [await D.mizan("2026-02-28"), await D.mizan("2026-03-05")];
    const once = await mizanlar();
    const red = await D.dene(`accounts/${C}`, { name: "Yalnız İptalli", type: "supplier" }, "put");
    assert.deepEqual([red.status, red.code], [409, "period-locked"]);
    assert.match(red.error, /28\.02\.2026 ve öncesinde \(kapatılmış dönem\) hareketi var/);
    assert.deepEqual(await mizanlar(), once, "denetimsiz: 05.03'te 120 6.000 B / 320 6.000 A");
    assert.equal((await D.dene(`accounts/${S}`, { name: "Kilitten Sonra", type: "supplier" }, "put")).status, 200);
    await saglam(D, "13b");
  });
});

describe("İptal ters kaydı: iade, tevkifat, şüpheli, banka masrafı", () => {
  it("15: şüpheli alacaklı cari — ters kayıt tahsilat sayılmaz", async () => {
    const D = await ac("2026-01-12");
    const M = await D.cari("Şüpheli");
    await D.fatura(M, "2026-01-12", { net: 6000 });
    D.gun("2026-02-10");
    const f = await D.fatura(M, "2026-02-10", { net: 6000 });
    D.gun("2026-02-20");
    await D.supheli(M, 6000, "2026-02-20");
    D.gun("2026-03-05");
    await D.iptal(f);
    assert.deepEqual(sec(await D.mizan("2026-02-28"), "120", "128"), [6000, 6000]);
    assert.deepEqual(sec(await D.mizan("2026-03-31"), "120", "128"), [0, 6000], "işaretsiz: iptal 409 (6.000,00 TL fark)");
    await saglam(D, "15");
  });

  it("16: satıştan iadenin iptali — 191'in borcu 191'in alacağıyla kapanır", async () => {
    const D = await ac("2026-01-10");
    const M = await D.cari("Müşteri");
    const f = await D.fatura(M, "2026-01-10", { net: 10000, kdv: 20, qty: 2 });
    D.gun("2026-02-10");
    const line = (await D.oku(`invoices/${f}`)).lines[0].id;
    const iade = await D.fatura(M, "2026-02-10", { kind: "sale_return", originalId: f, lines: [{ originLineId: line, name: "Hizmet", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }], payment: { rest: "open" } });
    D.gun("2026-03-05");
    await D.iptal(iade);
    assert.deepEqual(sec(await D.mizan("2026-02-28"), "120", "610", "191"), [6000, 5000, 1000]);
    assert.deepEqual(sec(await D.mizan("2026-03-31"), "120", "610", "191"), [12000, 0, 0], "391'e yazan: 191 1.000 kalır");
    const q = await D.kdv("2026-03-01", "2026-03-31");
    assert.equal(q.satirlar[0], "Mart 2026 · İptal Edilen Satıştan İade · -1000");
    const uc = await D.kdv("2026-01-01", "2026-03-31");
    assert.deepEqual([uc.altlar["TOPLAM Satış"], uc.altlar["TOPLAM Satıştan İade"]], [2000, 0], "iptal kendi türünün toplamında");
    assert.equal(q.ozet["Hesaplanan KDV (391) (İadeler Düşülmüş)"], 1000);
    await saglam(D, "16");
  });

  it("19: tevkifatlı alış — Stopaj ve Tevkifat Özeti defterle aynı", async () => {
    const D = await ac("2026-02-12");
    const S = await D.cari("Satıcı", "supplier");
    const a = await D.fatura(S, "2026-02-12", { kind: "purchase", lines: [{ name: "Temizlik", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20, withholdingCode: "612" }] });
    const no = (await D.oku(`invoices/${a}`)).number;
    D.gun("2026-03-05");
    await D.iptal(a);
    const oku = async (from, to) => (await D.rapor("stopaj-tevkifat", `from=${from}&to=${to}`)).rows.map(row => [row[0], row[1], row[4], row[8]].join(" · "));
    assert.deepEqual(await oku("2026-02-01", "2026-02-28"), [`12.02.2026 · ${no} · Bizim kestiğimiz (360) · 900,00 TL`]);
    assert.deepEqual(await oku("2026-03-01", "2026-03-31"), [`05.03.2026 · ${no} (İptal) · Bizim kestiğimiz (360) · -900,00 TL`]);
    assert.deepEqual([(await D.mizan("2026-02-28"))["360"], (await D.mizan("2026-03-31"))["360"] ?? 0], [-900, 0], "Şubat 0 diyen: iptali aslın gününden silen");
    await saglam(D, "19");
  });

  it("tevkifatlı satış, ihracatlı (601) satış, makbuz ve dövizli fatura: ters madde = asıl maddenin tersi", async () => {
    const D = await ac("2026-02-10", { fxEnabled: true });
    const M = await D.cari("Müşteri");
    const kalem = ek => [{ name: "Hizmet", qty: 1, unitPrice: 1234.56, discountRate: 0, vatRate: 20, ...ek }];
    const f = [
      await D.fatura(M, "2026-02-10", { lines: kalem({ unitPrice: 5000, withholdingCode: "612" }) }),
      await D.fatura(M, "2026-02-10", { scenario: "service_sale", lines: [...kalem({ vatRate: 0, exemptionCode: "301" }), ...kalem({ vatRate: 0, unitPrice: 77.7, exemptionCode: "301" })] }),
      await D.fatura(M, "2026-02-10", { kind: "smm", lines: kalem(), stoppageRate: 20 }),
      await D.fatura(M, "2026-02-10", { currency: "USD", rate: 41.2345, lines: [...kalem(), ...kalem({ unitPrice: 0.33, vatRate: 10 })] }),
    ];
    D.gun("2026-03-05");
    for (const id of f) await D.iptal(id);
    assert.equal(await saglam(D, "türler"), 4);
    const hesaplar = new Set(D.app.ledger.build().flatMap(entry => entry.lines.map(line => line.account)));
    for (const kod of ["601", "193", "391", "600"]) assert.ok(hesaplar.has(kod), `sınanan maddede ${kod} var`);
    assert.deepEqual((await D.yevmiye("2026-03-01", "2026-03-31")).map(row => row[1]).sort(), ["Fatura İptali", "Fatura İptali", "Fatura İptali", "Makbuz İptali"]);
    assert.ok(Object.values(await D.mizan()).every(bakiye => bakiye === 0), "bütün hesaplar 0");
  });

  it("20: KDV'li banka masrafı Ters Kaydet — ters kayıt masrafın gününde", async () => {
    const D = await ac("2026-02-01");
    const hesap = await D.yaz("hesap", "bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", iban: ZIRAAT_IBAN, opening: { date: "2026-02-01", amount: "10.000", confirmed: true } });
    D.gun("2026-02-10");
    const once = (await D.mizan())["102"] ?? 0;
    const T = await D.cari("Ziraat Bankası", "supplier");
    const masraf = await D.yaz("masraf", "bank/vouchers", { type: "fee", accountId: hesap.id, date: "2026-02-10", amount: "120", feeType: "eft", tax: "vat_incl", taxRate: "20", partyId: T, invoiceNo: "ZB-2026-0001", similarOk: true });
    assert.equal((await D.mizan())["191"], 20, "KDV'li masraf (100 + 20)");
    D.gun("2026-03-05");
    await D.yaz("Ters Kaydet", `bank/events/${masraf.id ?? masraf.event?.id ?? masraf.eventId}/reverse`, { reason: "yanlış" });
    assert.deepEqual(sec(await D.mizan("2026-02-28"), "102", "320", "770", "191"), [once, 0, 0, 0], "iptal günü: 28.02'de 320 120 A");
    const y = (await D.yevmiye("2026-02-10", "2026-03-31")).filter(row => /atura/.test(row[1]));
    assert.deepEqual(y.map(row => `${row[0]} ${row[1]}`), ["10.02.2026 Alış faturası", "10.02.2026 Fatura İptali"]);
    await saglam(D, "20");
  });

  it("20b: masraf 31.12'de, Aralık mahsubu yapılmış — Ters Kaydet 2.5.4'teki gibi olur (yıl sonu reddi yalnız faturanın iptalinde)", async () => {
    const D = await ac("2026-12-01");
    const hesap = await D.yaz("hesap", "bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", iban: ZIRAAT_IBAN, opening: { date: "2026-12-01", amount: "10.000", confirmed: true } });
    const T = await D.cari("Ziraat Bankası", "supplier");
    D.gun("2026-12-31");
    await D.fatura(await D.cari("Müşteri"), "2026-12-31", { net: 5000, kdv: 20 });
    const masraf = await D.yaz("masraf", "bank/vouchers", { type: "fee", accountId: hesap.id, date: "2026-12-31", amount: "120", feeType: "eft", tax: "vat_incl", taxRate: "20", partyId: T, invoiceNo: "ZB-2026-0002", similarOk: true });
    await D.mahsup("2026-12");
    assert.deepEqual(sec(await D.mizan("2026-12-31"), "102", "191", "360"), [9880, 0, -980]);
    D.gun("2027-01-05");
    await D.yaz("Ters Kaydet", `bank/events/${masraf.id ?? masraf.event?.id ?? masraf.eventId}/reverse`, { reason: "yanlış" });
    assert.deepEqual(sec(await D.mizan("2026-12-31"), "102", "320", "770", "191", "360"), [10000, 0, 0, -20, -980], "191'in alacağı sonraki mahsupta düşer (2.5.4'te de böyle)");
    await saglam(D, "20b");
  });
});

describe("İptal ters kaydı: stoklu belge ve Gelir Tablosu / Bilanço (§3.8)", () => {
  const gelir = async (D, to) => {
    const r = await D.oku(`financial-statements/income-statement?from=2026-01-01&to=${to}`);
    return { kar: r.subtotals.donemNetKari / 100, maliyet: r.smm.minor / 100, fark: r.smm.differenceMinor, uyari: r.kesinDegil.map(item => item.kod).filter(kod => /153/.test(kod)) };
  };
  const bilancoFark = async (D, date) => (await D.oku(`financial-statements/balance-sheet?date=${date}`)).fark;
  const kalem = (urun, qty, unitPrice, vatRate = 20) => ({ itemId: urun, name: "Defter", unit: "Adet", qty, unitPrice, discountRate: 0, vatRate });

  it("17: stoklu alış sonraki ay iptal, satış yok — iki tarihte de maliyet 0, kâr 0, 153 farkı uyarısı yok", async () => {
    const D = await ac("2026-02-12", { fxEnabled: true });
    const S = await D.cari("Satıcı", "supplier");
    const urun = await D.urun("Defter");
    const a = await D.fatura(S, "2026-02-12", { kind: "purchase", scenario: "goods_purchase", lines: [kalem(urun, 10, 200)] });
    D.gun("2026-03-05");
    await D.iptal(a);
    for (const gun of ["2026-02-28", "2026-03-31"]) {
      assert.deepEqual(await gelir(D, gun), { kar: 0, maliyet: 0, fark: 0, uyari: [] }, `${gun} (§3.8 yoksa 28.02'de kâr −2.000)`);
      assert.equal(await bilancoFark(D, gun), null, "Bilanço denk (fark satırı yok)");
    }
    assert.deepEqual(await D.stok(urun), [], "stok kartı bugünkü gibi: hareket yok");
    assert.equal((await D.oku("financial-statements/stock-valuation?date=2026-02-28")).totals.dssMinor, 0, "Stok Değerleme bugünkü hareketleri okur");
    // Dövizli alış: değer deftere yazılan TL neti (kur × net, kuruşa yuvarlı).
    const b = await D.fatura(S, "2026-03-05", { kind: "purchase", scenario: "goods_purchase", currency: "USD", rate: 41.2345, lines: [kalem(urun, 3, 7.77)] });
    D.gun("2026-04-02");
    await D.iptal(b);
    assert.deepEqual(await gelir(D, "2026-03-31"), { kar: 0, maliyet: 0, fark: 0, uyari: [] }, "dövizli");
    await saglam(D, "17");
  });

  it("18: satılan malın faturası sonraki ay iptal — 28.02 kârı iptalden önceki gibi, 31.03 kârı 0", async () => {
    const D = await ac("2026-01-10");
    const S = await D.cari("Satıcı", "supplier");
    const M = await D.cari("Müşteri");
    const urun = await D.urun("Defter");
    await D.fatura(S, "2026-01-10", { kind: "purchase", scenario: "goods_purchase", lines: [kalem(urun, 10, 300)] });
    D.gun("2026-02-10");
    const f = await D.fatura(M, "2026-02-10", { lines: [kalem(urun, 10, 500)] });
    const once = await gelir(D, "2026-02-28");
    assert.equal(once.kar, 2000);
    D.gun("2026-03-05");
    await D.iptal(f);
    assert.deepEqual(await gelir(D, "2026-02-28"), once, "§3.8 yoksa 5.000");
    assert.equal((await gelir(D, "2026-03-31")).kar, 0);
    assert.deepEqual(await D.stok(urun), ["+10 → 10"]);
    await saglam(D, "18");
  });

  it("alıştan ve satıştan iadenin iptali: 28.02 kârı iptalden önceki gibi, iptalden sonra iadesiz kâr", async () => {
    const D = await ac("2026-01-10");
    const S = await D.cari("Satıcı", "supplier");
    const M = await D.cari("Müşteri");
    const urun = await D.urun("Defter");
    const a = await D.fatura(S, "2026-01-10", { kind: "purchase", scenario: "goods_purchase", lines: [kalem(urun, 10, 300)] });
    const f = await D.fatura(M, "2026-01-10", { lines: [kalem(urun, 4, 500)] });
    const iadesiz = await gelir(D, "2026-01-31"); // 2.000 − 4 × 300 = 800
    assert.equal(iadesiz.kar, 800);
    const satir = async id => (await D.oku(`invoices/${id}`)).lines[0].id;
    D.gun("2026-02-10");
    const ai = await D.fatura(S, "2026-02-10", { kind: "purchase_return", originalId: a, number: "AI-1", lines: [{ originLineId: await satir(a), ...kalem(urun, 2, 300) }] });
    const si = await D.fatura(M, "2026-02-10", { kind: "sale_return", originalId: f, lines: [{ originLineId: await satir(f), ...kalem(urun, 1, 500) }] });
    const once = await gelir(D, "2026-02-28"); // satış 2.000 − 500 = 1.500; maliyet 3 × 300 = 900
    assert.equal(once.kar, 600);
    D.gun("2026-03-05");
    await D.iptal(ai);
    await D.iptal(si);
    assert.deepEqual(await gelir(D, "2026-02-28"), once);
    assert.deepEqual([(await gelir(D, "2026-03-31")).kar, (await gelir(D, "2026-03-31")).fark], [800, 0]);
    assert.equal(await bilancoFark(D, "2026-02-28"), null, "Bilanço denk (fark satırı yok)");
    await saglam(D, "iadeler");
  });
});

describe("İptal ters kaydı: Sil, geri yükle, eski iptal, yarıda kalan", () => {
  // 2.5.8 (S-258-31 = A): BEKLENTİ BİLEREK DEĞİŞTİ — silinen kaydedilmiş fatura bütün etkileriyle döner (önceden "İptal Edildi", defterde maddesiz). Ters kayıt yine yazılmaz.
  it("21: mahsup yapılmamış ayın faturası Sil → geri yükle — kaydedilmiş döner, defter silinmeden önceki defter", async () => {
    const D = await ac("2026-02-10");
    const { f } = await O(D);
    const once = sec(await D.mizan(), "120", "600", "391");
    assert.ok(once.every(Boolean), once.join());
    D.gun("2026-03-05");
    const sil = await D.sil(f);
    assert.equal(sil.status, 200, sil.error);
    assert.deepEqual(sec(await D.mizan(), "120", "600", "391"), [0, 0, 0]);
    const cop = await D.ok("Silinenler", D.api.get("/api/admin/trash"));
    const kayit = (Array.isArray(cop) ? cop : Object.values(cop)).flat().find(item => item.kind === "invoice");
    D.tik();
    await D.ok("geri yükle", D.api.post("/api/admin/trash/restore", { id: kayit.id }));
    const doc = await D.oku(`invoices/${f}`);
    assert.deepEqual([doc.status, doc.canDelete, doc.deleteBlock], ["issued", true, ""]);
    assert.equal(D.satirlar("SELECT cancel_date AS d FROM invoices WHERE id = ?", f)[0].d, "");
    assert.deepEqual(sec(await D.mizan(), "120", "600", "391"), once);
    assert.ok(!(await D.yevmiye("2026-01-01", "2026-12-31")).some(row => /İptal/.test(row[1])));
    assert.equal(await saglam(D, "21"), 0);
  });

  // Yanlış kod: geçen yılın belgesinde de "ters kayıt iptal gününe yazılır" der; Aralık mahsup edilmişse İptal Et durur, kullanıcı iki ret arasında kalır.
  it("22b: geçen yılın mahsup edilmiş belgesinde Sil'in cümlesi İptal Et'in gerçek gününü ve yolunu yazar", async () => {
    const D = await ac("2026-11-10");
    const M = await D.cari("Müşteri");
    const kasim = await D.fatura(M, "2026-11-10", { net: 1000, kdv: 20 });
    D.gun("2026-12-20");
    await D.mahsup("2026-11");
    const aralik = await D.fatura(M, "2026-12-20", { net: 5000, kdv: 20 });
    D.gun("2027-01-03");
    const cumle = async id => (await D.oku(`invoices/${id}`)).deleteBlock;
    const yol = "Bu belge Kasım 2026 KDV'sine girdi ve o ayın KDV mahsubu yapıldı; silinmez. İptal Et'i kullanın: belge “İptal Edildi” olarak kalır, ters kayıt 31.12.2026 tarihiyle yazılır.";
    assert.deepEqual([await cumle(kasim), await cumle(aralik)], [yol, ""], "Aralık mahsubu yokken İptal Et işler");
    await D.mahsup("2026-12");
    const neYapmali = "silinmez. Ne yapmalı: Raporlar › KDV Özeti'nde “KDV Mahsup Fişi Oluştur” penceresinden Aralık 2026 mahsubunu geri alın, faturayı iptal edin, mahsubu yeniden yapın; ya da bu yıl iade faturası kesin.";
    for (const [id, ay] of [[kasim, "Kasım"], [aralik, "Aralık"]]) {
      assert.equal(await cumle(id), `Bu belge ${ay} 2026 KDV'sine girdi ve o ayın KDV mahsubu yapıldı; ${neYapmali}`);
      assert.equal((await D.iptalDene(id)).code, "invoice-cancel-year-closed", "aynı durumda İptal Et de durur");
    }
    await D.fisGeriAl("2026-12");
    assert.equal(await cumle(kasim), yol);
    await D.iptal(kasim);
    assert.equal(D.satirlar("SELECT cancel_date AS d FROM invoices WHERE id = ?", kasim)[0].d, "2026-12-31", "cümlenin söylediği gün");
    await saglam(D, "22b");
  });

  it("22: mahsup edilmiş ayın faturası Sil → ret; İptal Et; yine Sil → ayrı ret; 28.02 mizanı aynen", async () => {
    const D = await ac("2026-02-10");
    const { S, f } = await O(D);
    D.gun("2026-02-14");
    const sifir = await D.fatura(S, "2026-02-13", { kind: "purchase", net: 50 });
    const ileri = await D.fatura(S, "2026-02-14", { kind: "purchase", net: 100, kdv: 20, vatPeriod: "2026-04" });
    D.gun("2026-03-01");
    await D.mahsup("2026-02");
    const once = await D.mizan("2026-02-28");
    D.gun("2026-03-05");
    const bir = await D.sil(f);
    assert.deepEqual([bir.status, bir.code, bir.error], [409, "invoice-locked", "Bu belge Şubat 2026 KDV'sine girdi ve o ayın KDV mahsubu yapıldı; silinmez. İptal Et'i kullanın: belge “İptal Edildi” olarak kalır, ters kayıt iptal gününe yazılır."]);
    assert.equal((await D.sil(sifir)).error, "Bu belgenin ayı olan Şubat 2026'nın KDV mahsubu yapıldı; silinmez. İptal Et'i kullanın: belge “İptal Edildi” olarak kalır, ters kayıt iptal gününe yazılır.");
    assert.equal((await D.oku(`invoices/${ileri}`)).deleteBlock, "", "dönemi Nisan'a bırakılmış alış Şubat KDV'sinde değil");
    await D.iptal(f);
    const iki = await D.sil(f);
    assert.deepEqual([iki.status, iki.code, iki.error], [409, "invoice-locked", "Bu belgenin iptali Ana Defter'e yazıldı (ters kayıt 05.03.2026); belge silinmez, “İptal Edildi” olarak kalır. Faturalar › İptal Edilenler sekmesinde durur."]);
    assert.equal((await D.oku(`invoices/${f}`)).deleteBlock, iki.error);
    const toplu = await D.yaz("toplu sil", "invoices/bulk-delete", { ids: [f, sifir], force: true, cashForce: true });
    assert.deepEqual([toplu.deleted ?? 0, toplu.failed], [0, 2], JSON.stringify(toplu).slice(0, 300));
    assert.deepEqual(await D.mizan("2026-02-28"), once, "denetimsiz: 391 1.000 B");
    await saglam(D, "22");
  });

  it("14: 2.5.3'ün gerçek koduyla iptal edilmiş fatura — geriye dönük fiş yazılmaz", { skip: tagsAvailable(["v2.5.3"]) ? false : "v2.5.3 etiketi yok" }, async () => {
    const yer = klasor();
    const E = await ac("2026-02-10", { surum: "v2.5.3", yer });
    const { f } = await O(E);
    E.gun("2026-03-01");
    await E.mahsup("2026-02");
    E.gun("2026-03-05");
    await E.iptal(f);
    await E.close();
    const D = await ac("2026-03-06", { yer });
    assert.deepEqual(sec(await D.mizan("2026-02-28"), "120", "391"), [0, 1000], "cancelled_at okuyan: 120 6.000");
    assert.equal(await saglam(D, "14"), 0);
    const doc = await D.oku(`invoices/${f}`);
    assert.deepEqual([doc.status, doc.deleteBlock], ["cancelled", ""], "etkisiz eski iptal bugünkü gibi silinir");
  });
});
