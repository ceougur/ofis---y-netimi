// 2.5.5 fatura — KABUL: KDV Özeti, KDV mahsubu, 191 / 391, stopaj-tevkifat, gider türü (S-MMI-1, S-MMI-4 = A; KDV indirim dönemi: EK-3 C). Beklenenler karardan elle.
import { ac, defter, kalem } from "./kabul-ortak.mjs";
const BUGUN_TUTMAZ = ["A2", "A3", "A4", "A5", "B1", "B2", "B3", "C1", "C2", "C3", "D1", "D3", "E1", "E2", "F1", "G1", "G2", "G3", "G4"];
const D = defter(BUGUN_TUTMAZ), { hucre, bolum } = D;
const parca = new Set((process.env.BOLUM || "").split(",").filter(Boolean));
const B = (ad, fn) => (!parca.size || parca.has(ad) ? bolum(ad, fn) : null);
/** Ayın özeti: { iptal: "İptal Edilen …" satırlarının [ad, KDV], hesaplanan, indirilecek, odenecek, devreden }. */
const ay = async (x, m) => {
  const son = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).toISOString().slice(0, 10); const o = await x.ozet(`${m}-01`, son);
  const bul = ad => x.tl((o.ham.summary.find(([k]) => k.startsWith(ad)) || [])[1]);
  return { iptal: o.satir.filter(r => r[0].startsWith("İptal Edilen")).map(r => [r[0], r[1]]), H: bul("Hesaplanan KDV"), I: bul("İndirilecek KDV"), odenecek: o.odenecek, devreden: o.devreden };
};

// A) Kararın örneği: Şubat H 1.000, İ 400, ödenecek 600; 05.03 iptal → Mart "İptal Edilen Satış Faturası" −1.000, devreden 1.000 (0 + 0 − (−1.000)).
await B("A", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("Özet Müşterisi"), T = await x.cari("Özet Tedarikçisi", "supplier"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); await x.fatura("purchase", T, "2026-02-12", [kalem(2000)]);
  x.git("2026-03-05"); await x.mahsup("2026-02"); const subat = { iptal: [], H: 1000, I: 400, odenecek: 600, devreden: 0 };
  await hucre("A1", "iptalden önce Şubat özeti (DEĞİŞMEZ)", subat, () => ay(x, "2026-02")); await x.ok("iptal", x.iptal(f.id));
  await hucre("A2", "iptalden sonra Şubat özeti AYNI", subat, () => ay(x, "2026-02"));
  await hucre("A3", "Mart: 'İptal Edilen Satış Faturası' −1.000, Hesaplanan −1.000, devreden 1.000", { iptal: [["İptal Edilen Satış Faturası", -1000]], H: -1000, I: 0, odenecek: 0, devreden: 1000 }, () => ay(x, "2026-03"));
  x.git("2026-04-02");
  // Mart mahsubu: H −1.000 → B 190 1.000 / A 391 1.000. Bugün Mart'ta hareket yok: mahsup reddedilir.
  await hucre("A4", "Mart mahsubu: H −1.000, ödenecek 0, devreden 1.000", [200, -1000, 0, 1000], async () => { const r = await x.mahsupHam("2026-03"), o = r.data?.offset || {}; return [r.status, (o.outMinor ?? 0) / 100, (o.payableMinor ?? 0) / 100, (o.carryOutMinor ?? 0) / 100]; });
  await hucre("A5", "31.03: 391 0, 191 0, 190 1.000 B, 360 600 A, 120 0", { 120: 0, 190: 1000, 191: 0, 360: -600, 391: 0 }, () => x.mizan("2026-03-31", [120, 190, 191, 360, 391]));
  await hucre("A6", "Mutabakat yeşil (DEĞİŞMEZ)", [true, true], () => x.denk());
});

// B) ALIŞ iptali: yalnız 12.02 gider alışı 2.000 + 400; Şubat devreden 400; 05.03 iptal. Mart İ −400, devreden 400 kullanılır → ödenecek 0, devreden 0.
await B("B", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const T = await x.cari("Alış İptali Tedarikçisi", "supplier"); const f = await x.fatura("purchase", T, "2026-02-12", [kalem(2000)]); x.git("2026-03-05"); await x.mahsup("2026-02"); await x.ok("iptal", x.iptal(f.id));
  await hucre("B1", "28.02: 770 2.000, 320 2.400 A, 190 400, 191 0", { 190: 400, 191: 0, 320: -2400, 770: 2000 }, () => x.mizan("2026-02-28", [190, 191, 320, 770]));
  await hucre("B2", "Şubat İ 400 aynı; Mart 'İptal Edilen Alış Faturası' −400, ödenecek 0, devreden 0", [400, { iptal: [["İptal Edilen Alış Faturası", -400]], H: 0, I: -400, odenecek: 0, devreden: 0 }], async () => [(await ay(x, "2026-02")).I, await ay(x, "2026-03")]);
  x.git("2026-04-02");
  // Aynı azalış iki kez düşülürse Mart 400 öder. Azalış ayın KENDİ satırıdır: 'önceki ayların … azaltan kayıtlar' uyarısı çıkmaz (bugün çıkar).
  await hucre("B3", "Mart mahsubu: İ −400, kullanılan devreden 400, ödenecek 0; 'azaltan kayıtlar' uyarısı yok", [-400, 400, 0, 0, false], async () => { const p = (await x.mahsupOku("2026-03")).preview; await x.mahsup("2026-03"); return [p.inMinor / 100, p.carryInMinor / 100, p.payableMinor / 100, p.carryOutMinor / 100, p.warnings.some(w => w.includes("azaltan"))]; });
  await hucre("B4", "31.03: 190, 191, 320, 360 = 0 (DEĞİŞMEZ)", { 190: 0, 191: 0, 320: 0, 360: 0 }, () => x.mizan("2026-03-31", [190, 191, 320, 360]));
});

// C) KDV indirim dönemi. Alış 1: 12.02, K 400, dönem Nisan; 05.03 iptal → 191'in dönemi max(Mart, Nisan) = Nisan: Şubat 0, Mart 0, Nisan 400 − 400 = 0.
//    Alış 2: 14.02, K 200, dönem Mart; 05.04 iptal → max(Nisan, Mart) = Nisan: Mart 200, Nisan −200.
await B("C", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const T = await x.cari("Dönemli Tedarikçi", "supplier"); const a = await x.fatura("purchase", T, "2026-02-12", [kalem(2000)], { vatPeriod: "2026-04" }), b = await x.fatura("purchase", T, "2026-02-14", [kalem(1000)], { vatPeriod: "2026-03" });
  await hucre("C0", "iptalden önce İ: Şubat 0, Mart 200, Nisan 400; 28.02 mizanı 191 600 (DEĞİŞMEZ)", [0, 200, 400, 600], async () => [(await ay(x, "2026-02")).I, (await ay(x, "2026-03")).I, (await ay(x, "2026-04")).I, (await x.mizan("2026-02-28", [191]))[191]]);
  // Etiket: 191 satırının YAZISINDA dönem; gün fatura günü. Dönemi kendi ayı olan satırda etiket yok (C3'te ayrı alış).
  await hucre("C1", "Yevmiye: 12.02'nin 191 satırında 'Nisan 2026', 14.02'ninkinde 'Mart 2026'", [["12.02.2026", true], ["14.02.2026", true]], async () => { const r = (await x.rapor("yevmiye", "2026-02-01", "2026-02-28")).rows.filter(s => String(s[3]).startsWith("191")); return r.map(s => [s[0], String(s[3]).includes(s[0].startsWith("12") ? "Nisan 2026" : "Mart 2026")]); });
  x.git("2026-03-05"); await x.ok("iptal", x.iptal(a.id)); x.git("2026-04-05"); await x.ok("iptal", x.iptal(b.id));
  await hucre("C2", "İ: Şubat 0, Mart 200, Nisan −200 (400 − 400 − 200)", [0, 200, -200], async () => [(await ay(x, "2026-02")).I, (await ay(x, "2026-03")).I, (await ay(x, "2026-04")).I]);
  await x.fatura("purchase", T, "2026-04-05", [kalem(500)]);
  await hucre("C3", "defter: 28.02 191 600 → 31.03 200 → 05.04 100", [600, 200, 100], async () => [(await x.mizan("2026-02-28", [191]))[191], (await x.mizan("2026-03-31", [191]))[191], (await x.mizan("2026-04-05", [191]))[191]]);
  await hucre("C4", "dönemi kendi ayı olan alışın 191 satırında etiket yok (DEĞİŞMEZ)", ["191"], async () => (await x.rapor("yevmiye", "2026-04-05", "2026-04-05")).rows.filter(s => s[1] === "Alış faturası" && String(s[3]).startsWith("191")).map(s => s[3]));
});

// D) Tevkifatlı alış (9/10): 5.000 + 1.000, tevkifat 900, cariye 5.100. Rapor "defterle aynı sayı" der → Şubat 900, Mart −900.
await B("D", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const T = await x.cari("Temizlik Şirketi", "supplier"); const f = await x.fatura("purchase", T, "2026-02-12", [kalem(5000, { withholdingCode: "612" })]); x.git("2026-03-05"); await x.ok("iptal", x.iptal(f.id));
  const tev = async (a, b) => x.tl(((await x.rapor("stopaj-tevkifat", a, b)).summary.find(([k]) => k.includes("Ödeyeceğimiz Tevkifat")) || [])[1]);
  await hucre("D1", "Stopaj ve Tevkifat Özeti: Şubat 900, Mart −900", [900, -900], async () => [await tev("2026-02-01", "2026-02-28"), await tev("2026-03-01", "2026-03-31")]);
  await hucre("D2", "yıl toplamı 0 (DEĞİŞMEZ)", 0, () => tev("2026-01-01", "2026-12-31"));
  await hucre("D3", "defter 360: 28.02 900 A, 31.03 0; 320: 5.100 A, 0", [{ 320: -5100, 360: -900 }, { 320: 0, 360: 0 }], async () => [await x.mizan("2026-02-28", [320, 360]), await x.mizan("2026-03-31", [320, 360])]);
});

// E) Tevkifatlı SATIŞ iptali: 10.000 + 2.000, tevkifat 9/10 = 1.800 → cariye 10.200, 391 200. Tersi asılın aynısı (KDV'nin tamamını ters yazan kod 391 2.000 borç verir).
await B("E", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("Tevkifatlı Müşteri"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(10000, { withholdingCode: "612" })]); x.git("2026-03-05"); await x.ok("iptal", x.iptal(f.id));
  await hucre("E1", "ters: 120 A 10.200, 391 B 200, 600 B 10.000", [["05.03.2026", "120", 0, 10200], ["05.03.2026", "391", 200, 0], ["05.03.2026", "600", 10000, 0]], () => x.ters("2026-01-01", "2026-12-31"));
  await hucre("E2", "KDV Özeti: Şubat H 200, Mart H −200", [200, -200], async () => [(await ay(x, "2026-02")).H, (await ay(x, "2026-03")).H]);
});

// F) Aynı ay içinde iptal: özette +1.000 ve −1.000; ayın neti 0, ödenecek 0.
await B("F", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("Aynı Ay Müşterisi"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); await x.ok("iptal", x.iptal(f.id));
  await hucre("F1", "Şubat özetinde 'Satış' 1.000 ve 'İptal Edilen Satış Faturası' −1.000", [["Satış", 1000], ["İptal Edilen Satış Faturası", -1000]], async () => (await x.ozet("2026-02-01", "2026-02-28")).satir.filter(r => /Satış/.test(r[0])).map(r => [r[0], r[1]]).sort((p, q) => q[1] - p[1]));
  await hucre("F2", "ödenecek 0, devreden 0 (DEĞİŞMEZ)", [0, 0], async () => { const o = await ay(x, "2026-02"); return [o.odenecek, o.devreden]; });
  x.git("2026-03-05");
  await hucre("F3", "net 0 ay 'Mahsup Edilmemiş Ay' diye gösterilmez (DEĞİŞMEZ)", false, async () => JSON.stringify((await x.rapor("kdv-ozeti", "2026-01-01", "2026-12-31")).summary).includes("Mahsup Edilmemiş"));
  await hucre("F4", "boş dönemde özet boş (DEĞİŞMEZ)", [[], 0, 0], async () => { const o = await x.ozet("2025-01-01", "2025-01-31"); return [o.satir, o.odenecek, o.devreden]; });
});

// G) Gider türü (S-MMI-4): Finansman 2.500 + 500 → 780; 'other' 1.000 + 200 → 770; tanınmayan 300 + 60 ve boş 40 + 8 → 770.90.
await B("G", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const T = await x.cari("Leasing Şirketi", "supplier"); const g = (tutar, tur, gun = "2026-02-12") => x.fatura("purchase", T, gun, [kalem(tutar, tur === undefined ? {} : { expenseCode: tur })], { scenario: "expense_purchase" });
  // Türün iç kodu iş emrinden bağımsız: programın kendi listesinden, ADIYLA bulunur.
  const { EXPENSES } = await import(`${process.env.KOK}/server/lib/invoice-math.mjs`); const kod = Object.keys(EXPENSES).find(k => EXPENSES[k].label === "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)") || "bulunamadi";
  const fin = await g(2500, kod); await g(1000, "other"); await g(300, "boyle-bir-tur-yok"); await g(40, "");
  await hucre("G1", "listede 'Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)'", true, () => kod !== "bulunamadi");
  await hucre("G2", "mizan: 780 2.500, 770 1.340 (1.000 + 300 + 40), 191 768, 320 4.608 A", { 191: 768, 320: -4608, 770: 1340, 780: 2500 }, () => x.mizan("2026-02-28", [191, 320, 770, 780]));
  await hucre("G3", "Yevmiye hesapları: 780 2.500 · 770 1.000 · 770.90 300 ve 40", [["770", 1000], ["770.90", 40], ["770.90", 300], ["780", 2500]], async () => (await x.yevmiye("2026-02-12", "2026-02-12")).filter(r => /^7/.test(r[2])).map(r => [r[2], r[3]]).sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] < b[0] ? -1 : 1)));
  await hucre("G4", "Gider Raporu: 'Finansman Gideri…' 2.500; 'Diğer Giderler' yalnız 1.000", [2500, 1000], async () => { const r = (await x.rapor("gider-raporu", "2026-01-01", "2026-12-31")).rows; const t = ad => r.filter(s => s[1].startsWith(ad)).reduce((n, s) => n + x.tl(s[4]), 0); return [t("Finansman Gideri"), t("Diğer Giderler")]; });
  // Gelir Tablosu: 780 Finansman Giderleri'nde (H 2.500), 770'ler Faaliyet Giderleri'nde (E 1.340). Kâr −3.840 iki kodda aynı.
  await hucre("G5", "dönem kârı −3.840, KDV ödenecek 0 / devreden 768 (DEĞİŞMEZ)", [-3840, 0, 768], async () => { const d = await x.gelir("2026-01-01", "2026-02-28"), o = await ay(x, "2026-02"); return [d.subtotals.donemNetKari / 100, o.odenecek, o.devreden]; });
  await hucre("G6", "'other' türlü faturanın Düzenle ile kaydı 770'te kalır (DEĞİŞMEZ)", ["770"], async () => { const id = x.store.get("SELECT i.id FROM invoices i JOIN invoice_lines l ON l.invoice_id = i.id WHERE l.expense_code = 'other' AND l.net = 1000").id; const d = await x.faturaOku(id); await x.ok("düzenle", x.api.post(`/api/workspace/invoices/${id}/edit`, { kind: "purchase", scenario: "expense_purchase", accountId: T, number: d.number, issueDate: "2026-02-12", lines: [kalem(1000, { expenseCode: d.lines[0].expenseCode })], payment: { rest: "open" }, force: true })); return x.store.all("SELECT gl_account AS h FROM invoice_lines WHERE invoice_id = ?", id).map(r => r.h); });
  void fin;
});
process.exit(D.bitir());
