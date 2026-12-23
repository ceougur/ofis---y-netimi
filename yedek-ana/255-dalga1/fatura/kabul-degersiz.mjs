// 2.5.5 fatura — KABUL: Değersiz Alacak'ta KDV payı (S-MMI-5 = A; EK-3 B). Beklenenler karardan elle.
// Tanım: W değersiz tutar, R = min(W, eldeki 129), P = W × faturanın beyan edilen KDV'si ÷ faturanın cariye yazılan tutarı, Z = W − R − P; Z > 0 → 659 B, Z < 0 → 644 A. Kutu işaretsiz: P = 0.
import { ac, defter, kalem } from "./kabul-ortak.mjs";
const BUGUN_TUTMAZ = ["A2", "A3", "A4", "A5", "A6", "B1", "B2", "C1", "C2", "D1", "E1", "E2", "E3", "E4", "F1", "G1", "H1", "H2", "H3", "I1", "I2", "J1", "K1", "L1", "L2", "N1", "R1", "R2"];
const D = defter(BUGUN_TUTMAZ), { hucre, bolum } = D;
const parca = new Set((process.env.BOLUM || "").split(",").filter(Boolean));
const B = (ad, fn) => (!parca.size || parca.has(ad) ? bolum(ad, fn) : null);
const HS = ["128", "129", "191", "644", "659"];
const W = (a = 0, b = 0, c = 0, d = 0, e = 0) => ({ 128: a, 129: b, 191: c, 644: d, 659: e });

// A) S-MMI-5'in örneği AYNEN: 08.02 fatura 8.400 + 1.680 = 10.080; 10.02 şüpheli; 12.02 karşılık; 20.02 değersiz 10.080. Dört karşılık düzeyi, her biri ayrı cari ve ayrı gün.
await B("A", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const kur = async (ad, karsilik, gun, kutu) => { const C = await x.cari(ad); await x.fatura("sale", C, "2026-02-08", [kalem(8400)]); const d = await x.supheli(C, 10080, "2026-02-10"); if (karsilik) await x.karsilik(C, d, karsilik, "2026-02-12"); await x.degersiz(C, d, 10080, gun, kutu); return C; };
  const c0 = await kur("Delta Yapı A.Ş.", 6000, "2026-02-20"); // AYNI adlı ikinci cari aşağıda: pay ada göre eşlenmez
  await hucre("A1", "kutu gönderilmedi: 129 6.000, 659 4.080 / 128 10.080; 191 0 (DEĞİŞMEZ)", W(-10080, 6000, 0, 0, 4080), () => x.gunluk("2026-02-20", HS));
  await kur("Delta Yapı A.Ş.", 6000, "2026-02-21", true); // Z = 10.080 − 6.000 − 1.680 = 2.400
  await hucre("A2", "KARARIN ÖRNEĞİ, kutu işaretli: 129 6.000, 191 1.680, 659 2.400 / 128 10.080", W(-10080, 6000, 1680, 0, 2400), () => x.gunluk("2026-02-21", HS));
  await kur("Karşılıksız Ltd.", 0, "2026-02-22", true); // Z = 8.400
  await hucre("A3", "karşılık yok: 191 1.680, 659 8.400", W(-10080, 0, 1680, 0, 8400), () => x.gunluk("2026-02-22", HS));
  await kur("Karşılığı 9.000 Ltd.", 9000, "2026-02-23", true); // Z = −600
  await hucre("A4", "karşılık 9.000: 129 9.000, 191 1.680 / 644 600; 659 yok", W(-10080, 9000, 1680, -600, 0), () => x.gunluk("2026-02-23", HS));
  await kur("Karşılığı Tam Ltd.", 10080, "2026-02-24", true); // Z = −1.680
  await hucre("A5", "karşılık tam: 129 10.080, 191 1.680 / 644 1.680; 659 yok", W(-10080, 10080, 1680, -1680, 0), () => x.gunluk("2026-02-24", HS));
  // Satış KDV'si 5 × 1.680 = 8.400; indirim 4 × 1.680 = 6.720 → ödenecek 1.680.
  await hucre("A6", "KDV Özeti Şubat: 'Değersiz Alacak KDV İndirimi (KDVK 29/4)' 6.720; ödenecek 1.680", [6720, 1680], async () => { const o = await x.ozet("2026-02-01", "2026-02-28"); return [o.satir.filter(r => r[0] === "Değersiz Alacak KDV İndirimi (KDVK 29/4)").reduce((t, r) => t + r[1], 0), o.odenecek]; });
  await hucre("A7", "cari bakiyesi 0, 120 ve 128 0, Mutabakat yeşil (DEĞİŞMEZ)", [0, { 120: 0, 128: 0 }, true, true], async () => [await x.bakiye(c0), await x.mizan("", [120, 128]), ...(await x.denk())]);
});

// B) Kısmi yazım + karşılık: karşılık 6.000; önce 4.032, sonra 6.048. P1 = 4.032 × 1.680 ÷ 10.080 = 672, R1 = 4.032, Z1 = −672 → 644. P2 = 1.680 − 672 = 1.008, R2 = 1.968, Z2 = 3.072.
await B("B", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Kısmi Ltd."); await x.fatura("sale", C, "2026-02-08", [kalem(8400)]); const d = await x.supheli(C, 10080, "2026-02-10"); await x.karsilik(C, d, 6000, "2026-02-12");
  await x.degersiz(C, d, 4032, "2026-02-20", true); await x.degersiz(C, d, 6048, "2026-02-21", true);
  await hucre("B1", "1. parça: 129 4.032, 191 672 / 128 4.032, 644 672", W(-4032, 4032, 672, -672, 0), () => x.gunluk("2026-02-20", HS));
  await hucre("B2", "2. parça: 129 1.968, 191 1.008, 659 3.072 / 128 6.048", W(-6048, 1968, 1008, 0, 3072), () => x.gunluk("2026-02-21", HS));
});

// C) Kısmen tahsil edilmiş fatura: 10.000 + 2.000; 6.000 tahsil; 6.000 değersiz. P = 6.000 × 2.000 ÷ 12.000 = 1.000 (KDV'nin tamamını alan kod 2.000).
//    Çok oranlı fatura: 5.000 + %20 ve 5.000 + %10 = 11.500; KDV 1.500; değersiz 4.600 → P = 600 (yalnız %20'ye bakan 766,67).
await B("C", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Kısmen Ödeyen"); await x.fatura("sale", C, "2026-02-01", [kalem(10000)]); await x.kayit(C, "in", 6000, "2026-02-05"); const d = await x.supheli(C, 6000, "2026-02-10"); await x.degersiz(C, d, 6000, "2026-02-20", true);
  await hucre("C1", "kısmen tahsil edilmiş: 191 1.000, 659 5.000", W(-6000, 0, 1000, 0, 5000), () => x.gunluk("2026-02-20", HS));
  const E = await x.cari("Çok Oranlı"); await x.fatura("sale", E, "2026-02-01", [kalem(5000), kalem(5000, { name: "Kitap", vatRate: 10 })]); const e = await x.supheli(E, 11500, "2026-02-10"); await x.degersiz(E, e, 4600, "2026-02-21", true);
  await hucre("C2", "çok oranlı fatura, kısmi 4.600: 191 600, 659 4.000", W(-4600, 0, 600, 0, 4000), () => x.gunluk("2026-02-21", HS));
});

// D) İadeli iki oranlı fatura: %20'lik kalem iade (6.000) → kalan 5.500, KDV 500 (iadeyi düşmeyen 717,39; son parçaya hepsini veren 1.500).
await B("D", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("İadeli Ltd."); const f = await x.fatura("sale", C, "2026-02-01", [kalem(5000), kalem(5000, { name: "Kitap", vatRate: 10 })]); const ilk = (await x.faturaOku(f.id)).lines.find(l => Number(l.vatRate) === 20).id;
  await x.fatura("sale_return", C, "2026-02-05", [{ originLineId: ilk, qty: 1 }], { originalId: f.id, number: "IAD-9" }); const d = await x.supheli(C, 5500, "2026-02-10"); await x.degersiz(C, d, 5500, "2026-02-20", true);
  await hucre("D1", "iadeli iki oranlı fatura: 191 500, 659 5.000", W(-5500, 0, 500, 0, 5000), () => x.gunluk("2026-02-20", HS));
});

// E) Borç Yaz ile karışık kuyruk: Borç Yaz 2.000 (01.02, önce) + fatura 5.000 + 1.000 (05.02); şüpheli 8.000; değersiz 5.000 → 2.000 faturasız + 3.000 fatura → P = 3.000 × 1.000 ÷ 6.000 = 500.
//    Bütün tutara oran 625; yalnız faturaya yazan 833,33. Sonra kalan 3.000 → P 500 (birikimli 1.000).
//    Ters sıra: fatura 06.02, Borç Yaz 07.02; değersiz 3.000 → hepsi faturadan → P 500 (sırayı kaydın türünden kuran 166,67).
await B("E", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Karışık Ltd."); await x.kayit(C, "debt", 2000, "2026-02-01"); await x.fatura("sale", C, "2026-02-05", [kalem(5000)]); const d = await x.supheli(C, 8000, "2026-02-10");
  await x.degersiz(C, d, 5000, "2026-02-20", true); await hucre("E1", "Borç Yaz önce, 5.000: 191 500, 659 4.500", W(-5000, 0, 500, 0, 4500), () => x.gunluk("2026-02-20", HS));
  await x.degersiz(C, d, 3000, "2026-02-21", true); await hucre("E2", "kalan 3.000: 191 500, 659 2.500 (toplam pay 1.000)", W(-3000, 0, 500, 0, 2500), () => x.gunluk("2026-02-21", HS));
  const T = await x.cari("Ters Sıralı Ltd."); await x.fatura("sale", T, "2026-02-06", [kalem(5000)]); await x.kayit(T, "debt", 2000, "2026-02-07"); const t = await x.supheli(T, 8000, "2026-02-10");
  await x.degersiz(T, t, 3000, "2026-02-22", true); await hucre("E3", "fatura önce, 3.000: 191 500, 659 2.500", W(-3000, 0, 500, 0, 2500), () => x.gunluk("2026-02-22", HS));
  // Yalnız Borç Yaz: pay yok. 'kutu işaretli' istek sessizce 0 yazmaz; satır yazılmaz (iş emri 400) ve kutusuz yazım bugünkü gibi.
  const Y = await x.cari("Yalnız Borç Yaz Ltd."); await x.kayit(Y, "debt", 3000, "2026-02-01"); const y = await x.supheli(Y, 3000, "2026-02-10");
  await hucre("E4", "yalnız Borç Yaz + kutu işaretli: 400, satır yok, cari 3.000", [400, 3000], async () => [(await x.degersizHam(Y, y, 3000, "2026-02-23", true)).status, await x.bakiye(Y)]);
  const Z = await x.cari("Kutusuz Borç Yaz Ltd."); await x.kayit(Z, "debt", 3000, "2026-02-01"); const z = await x.supheli(Z, 3000, "2026-02-10"); await x.degersiz(Z, z, 3000, "2026-02-24", false);
  await hucre("E5", "yalnız Borç Yaz + kutu işaretsiz: 659 3.000 (DEĞİŞMEZ)", W(-3000, 0, 0, 0, 3000), () => x.gunluk("2026-02-24", HS));
});

// F) Kuruş: fatura 1.000,00 KDV dahil (KDV 166,67); 333,33 + 333,33 + 333,34 → birikimli 55,56 (55,5561) · 111,11 (111,1122) − 55,56 = 55,55 · 166,67 − 111,11 = 55,56. Ayrı yuvarlayan 55,56 × 3 = 166,68.
await B("F", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Kuruşlu Ltd."); await x.fatura("sale", C, "2026-02-01", [kalem(1000)], { pricesIncludeVat: true }); const d = await x.supheli(C, 1000, "2026-02-10"); const g = ["2026-02-20", "2026-02-21", "2026-02-22"];
  for (const [i, t] of ["333,33", "333,33", "333,34"].entries()) await x.degersiz(C, d, t, g[i], true);
  await hucre("F1", "paylar 55,56 + 55,55 + 55,56 = 166,67", [55.56, 55.55, 55.56], async () => { const o = []; for (const i of g) o.push((await x.gunluk(i, ["191"]))[191]); return o; });
});

// G) Tevkifatlı satış 10.000 + 2.000, tevkifat 1.800: beyan edilen KDV 200, cariye 10.200 → P 200 (tevkifatı unutan 2.000; 200 × 10.200 ÷ 12.000 = 170).
await B("G", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Tevkifatlı Ltd."); await x.fatura("sale", C, "2026-02-01", [kalem(10000, { withholdingCode: "612" })]); const d = await x.supheli(C, 10200, "2026-02-10"); await x.degersiz(C, d, 10200, "2026-02-20", true);
  await hucre("G1", "tevkifatlı satış: 191 200, 659 10.000", W(-10200, 0, 200, 0, 10000), () => x.gunluk("2026-02-20", HS));
});

// H) Sil → Silinenler'den geri yükle; sonra dönem kilidi ve mahsup.
await B("H", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Geri Dönen Ltd."); await x.fatura("sale", C, "2026-02-08", [kalem(8400)]); const d = await x.supheli(C, 10080, "2026-02-10"); await x.karsilik(C, d, 6000, "2026-02-12"); await x.degersiz(C, d, 10080, "2026-02-20", true);
  const satir = () => x.store.get("SELECT id FROM account_entries WHERE account_id = ? AND source = 'doubtful' ORDER BY rowid DESC", C)?.id; const id = satir();
  await hucre("H1", "yazılınca 191 1.680, 659 2.400", W(-10080, 6000, 1680, 0, 2400), () => x.gunluk("2026-02-20", HS));
  await hucre("H4", "satır silinir: madde kalkar, cari 10.080 (DEĞİŞMEZ)", [200, W(), 10080], async () => { const r = await x.api.del(`/api/workspace/accounts/${C}/doubtful/${d}/write-offs/${id}`); return [r.status, await x.gunluk("2026-02-20", HS), await x.bakiye(C)]; });
  await hucre("H2", "Silinenler'den dönünce pay AYNEN: 191 1.680, 659 2.400", [200, W(-10080, 6000, 1680, 0, 2400)], async () => { const t = x.store.get("SELECT id FROM trash WHERE ref = ? ORDER BY rowid DESC", id); const r = await x.api.post("/api/admin/trash/restore", { id: `trash:${t?.id}` }); return [r.status, await x.gunluk("2026-02-20", HS)]; });
  x.git("2026-03-05");
  await hucre("H3", "Şubat mahsubu: H 1.680 − İ 1.680 = 0", [1680, 1680, 0], async () => { const m = await x.mahsup("2026-02"); return [m.outMinor / 100, m.inMinor / 100, m.payableMinor / 100]; });
  await hucre("H5", "Şubat kilitlenir, Mutabakat yeşil; kilitli aya değersiz yazılmaz (DEĞİŞMEZ)", [[true, true], true], async () => { await x.kilit("2026-02-28"); const k = await x.denk(); const Q = await x.cari("Kilit Sonrası Ltd."); await x.fatura("sale", Q, "2026-03-01", [kalem(100)]); const q = await x.supheli(Q, 120, "2026-03-02"); return [k, (await x.degersizHam(Q, q, 120, "2026-02-20", true)).status >= 400]; });
});

// I) İki fatura, iki şüpheli kayıt. A 01.02: 5.000 + 1.000 (%20); B 02.02: 5.000 + 500 (%10). Bir kayıtta 11.500, değersiz 8.000 → 1.000 + 2.000 × 500 ÷ 5.500 = 1.181,82 (ortalama oran 1.043,48).
//    İki kayıt 6.000 ve 5.500; değersiz yalnız İKİNCİ kayda 5.500 → B'nin payı 500 (baştan dağıtan 916,67).
await B("I", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const kur = async (ad, a, b) => { const C = await x.cari(ad); await x.fatura("sale", C, a, [kalem(5000)]); await x.fatura("sale", C, b, [kalem(5000, { vatRate: 10 })]); return C; };
  const C = await kur("İki Faturalı Ltd.", "2026-02-01", "2026-02-02"); const d = await x.supheli(C, 11500, "2026-02-10"); await x.degersiz(C, d, 8000, "2026-02-20", true);
  await hucre("I1", "eskiden yeniye: 191 1.181,82", 1181.82, async () => (await x.gunluk("2026-02-20", ["191"]))[191]);
  const E = await kur("İki Kayıtlı Ltd.", "2026-02-03", "2026-02-04"); await x.supheli(E, 6000, "2026-02-10"); const e2 = await x.supheli(E, 5500, "2026-02-11"); await x.degersiz(E, e2, 5500, "2026-02-21", true);
  await hucre("I2", "ikinci kaydın payı ikinci faturadan: 191 500", 500, async () => (await x.gunluk("2026-02-21", ["191"]))[191]);
});

// J) Taksitli fatura 5.000 + 1.000, üç taksit, hepsi şüpheli ve değersiz → faturalı alacaktır: P 1.000. K) KDV'siz fatura → kutu işaretli istek 400.
await B("J", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Taksitli Ltd."); await x.fatura("sale", C, "2026-01-05", [kalem(5000)], { payment: { cash: [], rest: "installments", installments: { count: 3, firstDue: "2026-01-10", everyMonths: 1 } } }); const d = await x.supheli(C, 6000, "2026-02-10"); await x.degersiz(C, d, 6000, "2026-02-20", true);
  await hucre("J1", "taksitli fatura: 191 1.000, 659 5.000", W(-6000, 0, 1000, 0, 5000), () => x.gunluk("2026-02-20", HS));
  const E = await x.cari("KDV'siz Ltd."); await x.fatura("sale", E, "2026-02-01", [kalem(1000, { vatRate: 0 })]); const e = await x.supheli(E, 1000, "2026-02-10");
  await hucre("K1", "KDV'siz fatura + kutu işaretli: 400, cari 1.000", [400, 1000], async () => [(await x.degersizHam(E, e, 1000, "2026-02-21", true)).status, await x.bakiye(E)]);
});

// L) Form okuması ve Serbest Meslek defteri (kutu kapalı, nedeni yazılı).
await B("L", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Form Ltd."); await x.fatura("sale", C, "2026-02-08", [kalem(8400)]); const d = await x.supheli(C, 10080, "2026-02-10");
  const oku = async () => x.ok("form", x.api.get(`/api/workspace/accounts/${C}/doubtful/${d}/write-off?date=2026-02-20&amount=5040`));
  await hucre("L1", "form: 5.040 için pay 840, kutu açık", [840, ""], async () => { const q = await oku(); return [(q.vatShareMinor ?? 0) / 100, q.vatShareWhy ?? "alan yok"]; });
  await x.ok("defter türü", x.api.put("/api/workspace/invoices/settings", { bookType: "professional" }));
  await hucre("L2", "Serbest Meslek: neden yazılı, işaretli istek 400, cari 10.080", [true, 400, 10080], async () => [/Serbest Meslek/.test((await oku()).vatShareWhy || ""), (await x.degersizHam(C, d, 5040, "2026-02-20", true)).status, await x.bakiye(C)]);
  await hucre("L3", "Serbest Meslek'te kutusuz yazım bugünkü gibi: 659 5.040 (DEĞİŞMEZ)", 5040, async () => { await x.degersiz(C, d, 5040, "2026-02-21"); return (await x.gunluk("2026-02-21", ["659"]))[659]; });
});

// N) Değersiz yazılmış caride faturanın iptali reddedilir (DEĞİŞMEZ) ve sonraki tahsilat bugünkü gibi girilir; pay kımıldamaz.
await B("N", async tut => {
  const x = await ac("2026-02-28"); tut(x);
  const C = await x.cari("Sonradan Ödeyen Ltd."); const f = await x.fatura("sale", C, "2026-02-08", [kalem(8400)]); const d = await x.supheli(C, 10080, "2026-02-10"); await x.degersiz(C, d, 10080, "2026-02-20", true);
  await hucre("N2", "değersiz yazılmış caride fatura iptali 409 (DEĞİŞMEZ)", [409, "issued"], async () => [(await x.iptal(f.id)).status, x.durum(f.id)]);
  x.git("2026-03-05"); await x.kayit(C, "in", 3024, "2026-03-05");
  await hucre("N3", "sonraki tahsilat: cari 3.024 alacaklı (DEĞİŞMEZ)", -3024, () => x.bakiye(C));
  await hucre("N1", "28.02 mizanı: 191 1.680, 659 8.400, 644 0", { 191: 1680, 644: 0, 659: 8400 }, () => x.mizan("2026-02-28", [191, 659, 644]));
});

// R) DEVİR: fatura 10.11.2026'da 8.400 + 1.680, şüpheli 15.12.2026, karşılık 6.000 (2026); devir; 20.02.2027'de değersiz, kutu işaretli → pay arşivdeki faturadan 1.680; Z = 2.400.
await B("R", async tut => {
  const x = await ac("2026-11-10"); tut(x);
  const C = await x.cari("Yıl Aşan Ltd."); await x.fatura("sale", C, "2026-11-10", [kalem(8400)]); x.git("2026-12-20"); const d = await x.supheli(C, 10080, "2026-12-15"); await x.karsilik(C, d, 6000, "2026-12-16"); await x.mahsup("2026-11"); x.git("2027-01-05");
  const y = await x.devret("2027-02-20"); tut(y);
  const yd = y.store.get("SELECT id FROM doubtful_receivables WHERE account_id = ? ORDER BY rowid DESC", C)?.id;
  await hucre("R0", "devirden sonra 128 10.080, 129 6.000 A, cari 10.080 (DEĞİŞMEZ)", [{ 128: 10080, 129: -6000 }, 10080], async () => [await y.mizan("2027-02-19", [128, 129]), await y.bakiye(C)]);
  await y.degersiz(C, yd, 10080, "2027-02-20", true);
  await hucre("R1", "2027'de değersiz: 129 6.000, 191 1.680, 659 2.400 / 128 10.080", W(-10080, 6000, 1680, 0, 2400), () => y.gunluk("2027-02-20", HS));
  await hucre("R2", "Şubat 2027 KDV Özeti: 1.680 indirim, devreden 1.680", [1680, 1680], async () => { const o = await y.ozet("2027-02-01", "2027-02-28"); return [o.satir.filter(r => r[0] === "Değersiz Alacak KDV İndirimi (KDVK 29/4)").reduce((t, r) => t + r[1], 0), o.devreden]; });
});
process.exit(D.bitir());
