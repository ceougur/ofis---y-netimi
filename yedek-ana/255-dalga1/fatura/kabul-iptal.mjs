// 2.5.5 fatura — KABUL: iptalde ters kayıt (S-MMI-1, S-255-1, S-255-2, S-255-3 = A). Beklenenler KARAR metninden elle; borç +, alacak −.
import { ac, defter, kalem, ret } from "./kabul-ortak.mjs";
// Bugün kırmızı olması gereken (yeni davranış) hücreler; öbürleri DEĞİŞMEZ.
const BUGUN_TUTMAZ = ["A3", "A4", "A5", "A7", "A10", "A11", "B2", "B5", "C1", "E5", "F1", "F2", "G3", "H2", "H3", "I2", "I3", "J2", "K2", "K3", "L1", "L4", "M1", "M2", "M3", "N2", "P1", "R1"];
const D = defter(BUGUN_TUTMAZ), { hucre, bolum } = D;
const parca = new Set((process.env.BOLUM || "").split(",").filter(Boolean)), iste = ad => !parca.size || parca.has(ad);
const B = (ad, fn) => (iste(ad[0]) ? bolum(ad, fn) : null);

// A) S-MMI-1'in örneği AYNEN. 10.02 satış 5.000 + 1.000; ödenecek 600 çıksın diye 12.02 gider alışı 2.000 + 400 (1.000 − 400 = 600). Şubat mahsubu; 05.03 iptal.
await B("A", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("Karar Müşterisi"), ikiz = await x.cari("Karar Müşterisi"), T = await x.cari("Karar Tedarikçisi", "supplier");
  const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); await x.fatura("purchase", T, "2026-02-12", [kalem(2000)]);
  x.git("2026-02-21"); await x.fatura("sale", ikiz, "2026-02-21", [kalem(700, { vatRate: 0 })]); // aynı adlı ikinci cari, KDV'siz 700
  x.git("2026-03-05");
  await hucre("A1", "Şubat mahsubu ödenecek 600 (DEĞİŞMEZ)", 600, async () => (await x.mahsup("2026-02")).payableMinor / 100);
  await hucre("A2", "05.03 iptal kabul edilir: beyan edilmiş ay engel değildir (DEĞİŞMEZ)", [200, "cancelled"], async () => [(await x.iptal(f.id)).status, x.durum(f.id)]);
  // 28.02: 120 = 6.000 + 700; 600 = 5.000 + 700; 391 = 1.000 − 1.000 (mahsup) = 0; 191 = 400 − 400 = 0; 360 = 600; 320 = 2.400; 770 = 2.000. Silen kod: 120 700, 600 −700, 391 +1.000.
  await hucre("A3", "28.02 mizanı iptalden önceki gibi", { 120: 6700, 191: 0, 320: -2400, 360: -600, 391: 0, 600: -5700, 770: 2000 }, () => x.mizan("2026-02-28", [120, 600, 391, 191, 360, 320, 770]));
  await hucre("A4", "05.03 ters madde: 600 B 5.000, 391 B 1.000 / 120 A 6.000", [["05.03.2026", "120", 0, 6000], ["05.03.2026", "391", 1000, 0], ["05.03.2026", "600", 5000, 0]], () => x.ters("2026-01-01", "2026-12-31"));
  // 05.03: 120 = 700; 600 = −700; 391 = +1.000 (Mart mahsubuna kadar) — bugün de 1.000 borç; ayırt eden 04.03 ile farkıdır → iki gün birlikte.
  await hucre("A5", "04.03 → 05.03: 120 6.700 → 700, 391 0 → 1.000", [{ 120: 6700, 391: 0 }, { 120: 700, 391: 1000 }], async () => [await x.mizan("2026-03-04", [120, 391]), await x.mizan("2026-03-05", [120, 391])]);
  await hucre("A6", "cari bakiyesi 0, ekstre boş; aynı adlı ikinci cari 700 (DEĞİŞMEZ, S-255-2)", [0, [], 700], async () => [await x.bakiye(C), await x.ekstre(C), await x.bakiye(ikiz)]);
  await hucre("A7", "Şubat mahsup fişi güncel kalır (H 1.000, İ 400, ödenecek 600)", [1000, 400, 600, 0, false], () => x.fis("2026-02"));
  await hucre("A8", "Defter Mutabakatı ve Mutabakat Testi yeşil (DEĞİŞMEZ)", [true, true], () => x.denk());
  await hucre("A9", "ikinci kez İptal Et → 409 (DEĞİŞMEZ)", 409, async () => (await x.iptal(f.id)).status);
  // S-255-3 (ilk yarı): iptali deftere yazılmış belge silinmez, 'İptal Edildi' diye kalır.
  await hucre("A10", "Sil → 409, cümlede 'İptal Edildi'; belge kalır", [409, true, "cancelled"], async () => [...ret(await x.sil(f.id), /İptal Edildi/), x.durum(f.id)]);
  await hucre("A11", "Sil denemesinden sonra 28.02 mizanı aynı", { 120: 6700, 391: 0 }, () => x.mizan("2026-02-28", [120, 391]));
});

// B) S-255-2: formdaki peşin faturayla birlikte kasadan kendi gününden düşer; ayrı girilen tahsilat kalır.
await B("B", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const P = await x.cari("Peşinli Müşteri"), A = await x.cari("Ayrı Ödeyen Müşteri");
  const p = await x.fatura("sale", P, "2026-02-10", [kalem(5000)], { payment: { cash: [{ method: "cash", amount: 6000 }], rest: "open" } });
  const a = await x.fatura("sale", A, "2026-02-11", [kalem(3000)]); await x.kayit(A, "in", 3600, "2026-02-15");
  x.git("2026-03-05");
  await hucre("B0", "iptalden önce 28.02 kasası 6.000 + 3.600 (DEĞİŞMEZ)", { 100: 9600, 120: 0 }, () => x.mizan("2026-02-28", [100, 120]));
  await x.ok("iptal", x.iptal(p.id));
  await hucre("B1", "peşinli faturanın iptali: ekstre boş, bakiye 0, kasa 3.600 (DEĞİŞMEZ)", [[], 0, { 100: 3600 }], async () => [await x.ekstre(P), await x.bakiye(P), await x.mizan("2026-02-28", [100])]);
  // 28.02: asıl madde durur (120 +6.000), peşin düştü → 120 6.000 borç (kararın bilinen sonucu). 05.03 sonrası 0.
  await hucre("B2", "28.02'de 120 6.000, 31.03'te 0", [6000, 0], async () => [(await x.mizan("2026-02-28", [120]))[120], (await x.mizan("2026-03-31", [120]))[120]]);
  await x.ok("iptal", x.iptal(a.id));
  await hucre("B3", "ayrı tahsilat kalır: ekstre tek satır, cari 3.600 alacaklı, kasa 3.600 (DEĞİŞMEZ)", [[["2026-02-15", 0, 3600]], -3600, 3600], async () => [await x.ekstre(A), await x.bakiye(A), (await x.mizan("", [100]))[100]]);
  // Bugünkü toplam: 120 = −3.600 ya da avans hesabı; kalıcı değişmez: 120 + 340 = cari toplamı = −3.600.
  await hucre("B4", "iki iptalden sonra Mutabakat yeşil (DEĞİŞMEZ)", [true, true], () => x.denk());
  await hucre("B5", "28.02'de 600 8.000, 31.03'te 0", [-8000, 0], async () => [(await x.mizan("2026-02-28", [600]))[600], (await x.mizan("2026-03-31", [600]))[600]]);
});

// C) Aynı gün iptal: iki madde de yazılır, ÖNCE asıl; net 0.
await B("C", async tut => {
  const x = await ac("2026-02-10"); tut(x);
  const C = await x.cari("Aynı Gün Müşterisi"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); await x.ok("iptal", x.iptal(f.id));
  await hucre("C1", "10.02 yevmiyesi: 120 +6.000 satırı ÖNCE, 120 −6.000 satırı sonra", [6000, -6000], async () => (await x.yevmiye("2026-02-10", "2026-02-10")).filter(r => r[2] === "120").map(r => r[3] - r[4]));
  await hucre("C2", "gün sonu 120, 600, 391 = 0 (DEĞİŞMEZ)", { 120: 0, 391: 0, 600: 0 }, () => x.mizan("2026-02-10", [120, 600, 391]));
  await hucre("C3", "bugüne ait iptal ile sonraki gün mizanı da 0 (DEĞİŞMEZ)", { 120: 0, 391: 0, 600: 0 }, () => x.mizan("", [120, 600, 391]));
});

// E) Eski iptal, taslak, mahsupsuz aydaki Sil ve geri yükleme.
await B("E", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("Eski İptal Müşterisi"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(4000)]); await x.ok("iptal", x.iptal(f.id));
  // Güncellemeden ÖNCE iptal edilmiş belge: iptal günü sütunu boştur (göç hiçbir satırı doldurmaz). Sütun bugünkü programda yok → orada zaten eski iptal.
  if (x.store.all("PRAGMA table_info(invoices)").some(k => k.name === "cancel_date")) x.store.db.prepare("UPDATE invoices SET cancel_date = '' WHERE id = ?").run(f.id);
  await hucre("E1", "eski iptal deftere GİRMEZ: 28.02 ve bugün 120 / 600 / 391 = 0, ters madde yok (DEĞİŞMEZ)", [{ 120: 0, 391: 0, 600: 0 }, []], async () => [await x.mizan("2026-02-28", [120, 600, 391]), await x.ters("2026-01-01", "2026-12-31")]);
  await hucre("E2", "eski iptal Sil ile silinir (DEĞİŞMEZ)", [200, "yok"], async () => [(await x.sil(f.id)).status, x.durum(f.id)]);
    await hucre("E3", "taslak Sil ile silinir (DEĞİŞMEZ)", ["draft", 200, "yok"], async () => { const { id } = await x.fatura("sale", C, "2026-02-11", [kalem(100)], { status: "draft" }); const once = x.durum(id); return [once, (await x.sil(id)).status, x.durum(id)]; });
  const g = await x.fatura("sale", C, "2026-02-12", [kalem(2500)]);
  await hucre("E4", "mahsupsuz aydaki kaydedilmiş fatura Sil ile silinir, defterde iz kalmaz (DEĞİŞMEZ)", [200, "yok", { 120: 0, 391: 0, 600: 0 }], async () => [(await x.sil(g.id)).status, x.durum(g.id), await x.mizan("", [120, 600, 391])]);
  // Geri yüklenen belge 'İptal Edildi' ve ETKİSİZ: iptal günü yazan bir Sil kodunda burada 3.000'lik çift madde görünürdü.
  await hucre("E6", "Silinenler'den dönen belge 'İptal Edildi', defterde maddesi yok (DEĞİŞMEZ)", [200, "cancelled", [], 0], async () => {
    const satir = x.store.get("SELECT id FROM trash WHERE ref = ? ORDER BY rowid DESC", g.id); const r = await x.api.post("/api/admin/trash/restore", { id: `trash:${satir.id}` });
    return [r.status, x.durum(g.id), (await x.yevmiye("2026-02-01", "2026-03-31")), await x.bakiye(C)]; });
  await hucre("E7", "geri yüklenen etkisiz belge yeniden silinir (DEĞİŞMEZ)", [200, "yok"], async () => [(await x.sil(g.id)).status, x.durum(g.id)]);
  const h = await x.fatura("sale", C, "2026-02-13", [kalem(900)]); await x.ok("iptal", x.iptal(h.id));
  await hucre("E5", "toplu silmede deftere yazılmış iptal kalır", "cancelled", async () => { await x.api.post("/api/workspace/invoices/bulk-delete", { ids: [h.id], reason: "deneme", force: true }); return x.durum(h.id); });
});

// F) S-255-3 (ikinci yarı): KDV'si mahsup edilmiş aydaki kaydedilmiş fatura silinmez → 'İptal Et'i kullanın'.
await B("F", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("Mahsuplu Ay Müşterisi"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); x.git("2026-03-05"); await x.mahsup("2026-02");
  await hucre("F1", "Sil → 409, cümlede İptal Et; belge kaydedilmiş kalır", [409, true, "issued"], async () => [...ret(await x.sil(f.id), /İptal Et/), x.durum(f.id)]);
  // Silen kod: 391 1.000 borç kalır, 120 0.
  await hucre("F2", "28.02 mizanı: 120 6.000, 391 0", { 120: 6000, 391: 0 }, () => x.mizan("2026-02-28", [120, 391]));
});

// G) Kilitli ay (S-255-2) ve iadeli satış.
await B("G", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("Kilitli Müşteri"); const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); x.git("2026-03-05"); await x.kilit("2026-02-28");
  await hucre("G1", "kilitli aydaki fatura iptal edilmez (DEĞİŞMEZ)", [409, "issued", { 120: 6000, 391: -1000, 600: -5000 }], async () => [(await x.iptal(f.id)).status, x.durum(f.id), await x.mizan("2026-02-28", [120, 600, 391])]);
  await hucre("G2", "kilitli aydaki fatura silinmez (DEĞİŞMEZ)", [409, "issued"], async () => [(await x.sil(f.id)).status, x.durum(f.id)]);
  await x.kilit(""); await x.ok("iptal", x.iptal(f.id));
  await hucre("G3", "kilit açılınca iptal: ters kayıt 05.03'te", ["05.03.2026"], async () => [...new Set((await x.ters("2026-01-01", "2026-12-31")).map(r => r[0]))]);
  await hucre("G4", "sonra 28.02 yeniden kilitlenir; Mutabakat yeşil (DEĞİŞMEZ)", [true, true], async () => { await x.kilit("2026-02-28"); return x.denk(); });
});

// H) İade faturası yolu. Satış 10.01 10.000 + 2.000; iade 10.02 5.000 + 1.000.
await B("H", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const C = await x.cari("İadeli Müşteri"); const f = await x.fatura("sale", C, "2026-01-10", [kalem(5000, { qty: 2 })]); const s = (await x.faturaOku(f.id)).lines[0].id;
  const r = await x.fatura("sale_return", C, "2026-02-10", [{ originLineId: s, qty: 1 }], { originalId: f.id, number: "IAD-1" }); x.git("2026-03-05");
  await hucre("H1", "iadesi olan satış iptal edilmez; 28.02: 120 6.000, 610 5.000 (DEĞİŞMEZ)", [409, { 120: 6000, 610: 5000 }], async () => [(await x.iptal(f.id)).status, await x.mizan("2026-02-28", [120, 610])]);
  await x.ok("iade iptali", x.iptal(r.id));
  // 28.02 aynı kalır (iade o gün geçerliydi). KDV yönü hesaptan bağımsız: 391 + 191 = −2.000 + 1.000 = −1.000. 31.03: 12.000, 0, −2.000.
  const kdv = m => Math.round((m[391] + m[191]) * 100) / 100, oku = async g => { const m = await x.mizan(g, [120, 610, 391, 191]); return [m[120], m[610], kdv(m)]; };
  await hucre("H2", "iade iptalinden sonra 28.02: 120 6.000, 610 5.000, KDV −1.000", [6000, 5000, -1000], () => oku("2026-02-28"));
  await hucre("H3", "04.03'e kadar aynı, 31.03: 12.000, 0, −2.000", [[6000, 5000, -1000], [12000, 0, -2000]], async () => [await oku("2026-03-04"), await oku("2026-03-31")]);
  await hucre("H4", "cari bakiyesi 12.000, Mutabakat yeşil (DEĞİŞMEZ)", [12000, true, true], async () => [await x.bakiye(C), ...(await x.denk())]);
});

// I) Stoklu alış (tevkifatlı) ve stoklu satış iptali.
await B("I", async tut => {
  const x = await ac("2026-02-20"); tut(x);
  const T = await x.cari("Mal Tedarikçisi", "supplier"), C = await x.cari("Mal Müşterisi"); const u = await x.urun("ÜRÜN-A", 200), v = await x.urun("ÜRÜN-B", 300);
  const mal = (id, q, p, ek = {}) => kalem(p, { name: "", itemId: id, qty: q, ...ek });
  // ÜRÜN-A: 12.02 alış 10 × 200 = 2.000 + 400, tevkifat 5/10 (kod 604 değil, 612 = 9/10) → 360: 360; cariye 2.040.
  const a = await x.fatura("purchase", T, "2026-02-12", [mal(u, 10, 200, { withholdingCode: "612" })]);
  // ÜRÜN-B: 10.01 alış 10 × 300 = 3.000; 10.02 satış 10 × 500 = 5.000 → Şubat sonuna kadar kâr 2.000.
  await x.fatura("purchase", T, "2026-01-10", [mal(v, 10, 300)]); const s = await x.fatura("sale", C, "2026-02-10", [mal(v, 10, 500)]);
  const stok = async id => Number(x.store.get("SELECT COALESCE(SUM(CASE WHEN kind = 'in' THEN qty ELSE -qty END), 0) AS n FROM stock_moves WHERE item_id = ?", id).n);
  const kar = async g => { const d = await x.gelir("2026-01-01", g); return [d.subtotals.donemNetKari / 100, (d.warnings || []).filter(w => w.type === "stok-153-farki").length]; };
  await hucre("I1", "iptalden önce: kâr 28.02'de 2.000, uyarı yok; 360 360 A (DEĞİŞMEZ)", [[2000, 0], { 360: -360 }], async () => [await kar("2026-02-28"), await x.mizan("2026-02-28", [360])]);
  x.git("2026-03-05"); await x.ok("alış iptali", x.iptal(a.id));
  // 28.02: 153 = 2.000 + 3.000 = 5.000; 191 = 400 + 600 = 1.000; 360 = 360 A; 320 = 2.040 + 3.600 = 5.640 A. 05.03: 3.000 / 600 / 0 / 3.600.
  await hucre("I2", "stoklu + tevkifatlı alış iptali: 28.02 aynı kalır", { 153: 5000, 191: 1000, 320: -5640, 360: -360 }, () => x.mizan("2026-02-28", [153, 191, 320, 360]));
  await hucre("I3", "05.03 ters: 320 B 2.040, 360 B 360 / 153 A 2.000, 191 A 400", [["05.03.2026", "153", 0, 2000], ["05.03.2026", "191", 0, 400], ["05.03.2026", "320", 2040, 0], ["05.03.2026", "360", 360, 0]], () => x.ters("2026-01-01", "2026-12-31"));
  await hucre("I4", "stok miktarı 0, tedarikçi 3.600 alacaklı (DEĞİŞMEZ)", [0, -3600], async () => [await stok(u), await x.bakiye(T)]);
  // Ters kaydı deftere yazıp stok okumasını düzeltmeyen kod 28.02 kârını 2.000 düşürür (0) ve uyarı verir. 2.000 kâr yalnız ÜRÜN-B'nin satışından.
  await hucre("I5", "alış iptalinden sonra 28.02 kârı 2.000, uyarı yok (DEĞİŞMEZ)", [2000, 0], () => kar("2026-02-28"));
  await x.ok("satış iptali", x.iptal(s.id));
  await hucre("J1", "satış iptalinden sonra ÜRÜN-B stoğu yine 10, 31.03 kârı 0 (DEĞİŞMEZ)", [10, [0, 0]], async () => [await stok(v), await kar("2026-03-31")]);
  // 28.02: satış 5.000, maliyet 3.000 → 2.000 (bugün 0; değerlemeyi düzeltmeyen kod 5.000).
  await hucre("J2", "satış iptalinden sonra 28.02 kârı yine 2.000", [2000, 0], () => kar("2026-02-28"));
});

// K) Şüpheli alacaklı müşteride satış iptali: 128'in payı kımıldamaz. İki fatura 6.000'er (12.01, 10.02); 20.02 şüpheli 6.000 (ilk fatura); ikincisi 05.03'te iptal.
await B("K", async tut => {
  const x = await ac("2026-02-22"); tut(x);
  const C = await x.cari("Şüpheli Müşteri"); await x.fatura("sale", C, "2026-01-12", [kalem(5000)]); const f = await x.fatura("sale", C, "2026-02-10", [kalem(5000)]); await x.supheli(C, 6000, "2026-02-20"); x.git("2026-03-05");
  await hucre("K1", "iptal kabul edilir (DEĞİŞMEZ)", 200, async () => (await x.iptal(f.id)).status);
  await hucre("K2", "28.02: 120 6.000, 128 6.000", { 120: 6000, 128: 6000 }, () => x.mizan("2026-02-28", [120, 128]));
  await hucre("K3", "ters madde yalnız 120'den: 05.03 120 A 6.000", ["05.03.2026", "120", 0, 6000], async () => (await x.ters("2026-01-01", "2026-12-31")).find(r => r[1] === "120" || r[1] === "128"));
  await hucre("K4", "31.03: 120 0, 128 6.000; Mutabakat yeşil (DEĞİŞMEZ)", [{ 120: 0, 128: 6000 }, true, true], async () => [await x.mizan("2026-03-31", [120, 128]), ...(await x.denk())]);
});

// L–R) YIL DÖNÜMÜ (S-255-1). 05.12.2026 satış 1.000 + 200; 28.12.2026 satış 5.000 + 1.000; iptal 03.01.2027. 'Aralık açık' = 31.12 kilitli değil VE Aralık mahsubu yok → dört birleşim.
const yilVerisi = async (tut, { kilit = false, mahsup = false } = {}) => {
  const x = await ac("2026-12-28"); tut(x);
  const C = await x.cari("Yıl Sonu Müşterisi"); await x.fatura("sale", C, "2026-12-05", [kalem(1000)]); const f = await x.fatura("sale", C, "2026-12-28", [kalem(5000)]);
  x.git("2027-01-03"); const m = mahsup ? await x.mahsup("2026-12") : null; if (kilit) await x.kilit("2026-12-31");
  return { x, C, f, m };
};
const SON = "2026-12-31", H4 = [120, 600, 391, 360];
await B("L", async tut => { // kilitsiz + mahsupsuz: ters kayıt 31.12
  const { x, C, f } = await yilVerisi(tut);
  await hucre("L1", "kilitsiz + mahsupsuz: iptal olur, ters kayıt 31.12.2026", [200, [["31.12.2026", "120", 0, 6000], ["31.12.2026", "391", 1000, 0], ["31.12.2026", "600", 5000, 0]]], async () => [(await x.iptal(f.id)).status, await x.ters("2026-01-01", "2027-12-31")]);
  // 31.12: 120 1.200; 600 1.000; 391 200. İptal gününe (03.01) yazan kod 7.200 / 6.000 / 1.200.
  await hucre("L2", "31.12: 120 1.200, 600 1.000, 391 200; cari 1.200 (DEĞİŞMEZ)", [{ 120: 1200, 360: 0, 391: -200, 600: -1000 }, 1200], async () => [await x.mizan(SON, H4), await x.bakiye(C)]);
  await hucre("L3", "2027'de iptalin izi yok; Ocak mizanı 31.12 ile aynı (DEĞİŞMEZ)", [[], { 120: 1200, 360: 0, 391: -200, 600: -1000 }], async () => [await x.ters("2027-01-01", "2027-12-31"), await x.mizan("2027-01-31", H4)]);
  await hucre("L4", "30.12 mizanında fatura durur: 120 7.200", 7200, async () => (await x.mizan("2026-12-30", [120]))[120]);
  await hucre("L5", "Aralık mahsubu 200 öder (DEĞİŞMEZ)", 200, async () => (await x.mahsup("2026-12")).payableMinor / 100);
  // Devir: yeni yılda cari 1.200 borçlu ve devir toplamlarında iptal edilmiş 6.000 iki yana da yazılmamış (borç 1.200, alacak 0).
  const y = await x.devret("2027-01-05"); tut(y);
  await hucre("L6", "devir biter; cari 1.200, kartında borç toplamı 1.200 / alacak toplamı 0 (DEĞİŞMEZ)", [1200, 1200, 0], async () => { const e = await y.ekstre(C); return [await y.bakiye(C), e.reduce((t, r) => t + r[1], 0), e.reduce((t, r) => t + r[2], 0)]; });
});
await B("M", async tut => { // kilitsiz + mahsuplu: ret, iki çıkış yolu
  const { x, f, m } = await yilVerisi(tut, { mahsup: true }); const once = { 120: 7200, 360: -1200, 391: 0, 600: -6000 };
  await hucre("M1", "kilitsiz + mahsuplu: 409; cümlede 'mahsub… geri al' ve 'iade faturası'", [409, true, true, "issued"], async () => [...ret(await x.iptal(f.id), /mahsub\S*[^.]*geri al/i, /iade faturası/i), x.durum(f.id)]);
  // Silen kod 31.12: 120 1.200, 391 +1.000 borç.
  await hucre("M2", "hiçbir kayıt değişmedi: 31.12 120 7.200, 391 0, 360 1.200, 600 6.000", once, () => x.mizan(SON, H4));
  await hucre("M3", "mahsup geri alınınca iptal olur, ters kayıt 31.12", [200, ["31.12.2026"]], async () => { await x.mahsupGeri(m.id); const r = await x.iptal(f.id); return [r.status, [...new Set((await x.ters("2026-01-01", "2027-12-31")).map(t => t[0]))]]; });
  await hucre("M4", "yeni mahsup 200; 31.12: 120 1.200, 391 0, 360 200 (DEĞİŞMEZ)", [200, { 120: 1200, 360: -200, 391: 0, 600: -1000 }], async () => [(await x.mahsup("2026-12")).payableMinor / 100, await x.mizan(SON, H4)]);
});
await B("N", async tut => { // kilitli + mahsupsuz: bugünkü kilit cümlesi
  const { x, f } = await yilVerisi(tut, { kilit: true });
  await hucre("N1", "kilitli + mahsupsuz: 409 kilit; 31.12 aynı (DEĞİŞMEZ)", [409, "period-locked", { 120: 7200, 360: 0, 391: -1200, 600: -6000 }], async () => { const r = await x.iptal(f.id); return [r.status, r.code, await x.mizan(SON, H4)]; });
  await x.kilit("2026-11-30");
  await hucre("N2", "kilit 30.11'e alınınca Aralık açıktır: ters kayıt 31.12", ["31.12.2026"], async () => { await x.ok("iptal", x.iptal(f.id)); return [...new Set((await x.ters("2026-01-01", "2027-12-31")).map(t => t[0]))]; });
});
await B("O", async tut => { // kilitli + mahsuplu: önce kilit
  const { x, f } = await yilVerisi(tut, { kilit: true, mahsup: true });
  await hucre("O1", "kilitli + mahsuplu: 409 kilit; 31.12 aynı (DEĞİŞMEZ)", [409, "period-locked", { 120: 7200, 360: -1200, 391: 0, 600: -6000 }], async () => { const r = await x.iptal(f.id); return [r.status, r.code, await x.mizan(SON, H4)]; });
});
await B("P", async tut => { // Kasım faturası, Kasım mahsuplu, Aralık açık → ters 31.12; Kasım değişmez
  const x = await ac("2026-11-20"); tut(x); const C = await x.cari("Kasım Müşterisi"); const f = await x.fatura("sale", C, "2026-11-20", [kalem(1000)]); x.git("2026-12-02"); await x.mahsup("2026-11"); x.git("2027-01-03");
  // 30.11: 120 1.200, 391 200 − 200 = 0, 360 200. 31.12: 120 0, 391 +200 borç, 600 0.
  await hucre("P1", "Kasım mahsuplu, Aralık açık: ters 31.12; 30.11 aynı kalır, 31.12'de 391 200 B", [200, { 120: 1200, 360: -200, 391: 0, 600: -1000 }, { 120: 0, 360: -200, 391: 200, 600: 0 }], async () => [(await x.iptal(f.id)).status, await x.mizan("2026-11-30", H4), await x.mizan(SON, H4)]);
});
await B("R", async tut => { // aynı yıl: 28.12 faturası 30.12'de iptal → 30.12 (31.12'ye çekilmez)
  const x = await ac("2026-12-28"); tut(x); const C = await x.cari("Aralık Müşterisi"); const f = await x.fatura("sale", C, "2026-12-28", [kalem(5000)]); x.git("2026-12-30"); await x.ok("iptal", x.iptal(f.id));
  await hucre("R1", "yıl dönmeden iptal: ters kayıt iptal gününde (30.12)", ["30.12.2026"], async () => [...new Set((await x.ters("2026-01-01", "2027-12-31")).map(t => t[0]))]);
});
await B("T", async tut => { // KDV'li banka masrafı 100 + 20 (10.02), 05.03 Ters Kaydet: banka satırı ASIL günden kalkar → masraf belgesinin iki maddesi de aynı günde kapanmalı; iptal gününe yazan kod 28.02'de 320'yi 120 A bırakır.
  const x = await ac("2026-02-10"); tut(x); const T = await x.cari("Banka A.Ş.", "supplier"), Y = "/api/workspace/bank";
  await x.ok("hesap", x.api.post(`${Y}/accounts`, { bankName: "Ziraat Bankası", name: "A", kind: "demand", opening: { date: "2026-01-02", amount: "100.000", confirmed: true } }));
  const m = await x.ok("masraf", x.api.post(`${Y}/vouchers`, { type: "fee", accountId: x.store.get("SELECT id FROM bank_accounts").id, amount: "120", feeType: "eft", tax: "vat_incl", partyId: T, invoiceNo: "ZB-1", date: "2026-02-10" }));
  await hucre("T1", "masraf: 102 99.880, 770 100, 191 20 (DEĞİŞMEZ)", { 102: 99880, 191: 20, 320: 0, 770: 100 }, () => x.mizan("2026-02-28", [102, 320, 770, 191])); x.git("2026-03-05");
  await hucre("T2", "Ters Kaydet'ten sonra 28.02: 102 100.000, 320 / 770 / 191 0; Mutabakat yeşil (DEĞİŞMEZ)", [200, { 102: 100000, 191: 0, 320: 0, 770: 0 }, true, true], async () => [(await x.api.post(`${Y}/events/${m.id}/reverse`, { reason: "yanlış" })).status, await x.mizan("2026-02-28", [102, 320, 770, 191]), ...(await x.denk())]);
});
process.exit(D.bitir());
