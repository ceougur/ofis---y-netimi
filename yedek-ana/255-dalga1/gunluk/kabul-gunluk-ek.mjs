// 2.5.5 gunluk — KABUL (API), İKİNCİ BETİK: G1 cümlesinin verisi, G2 kendi çeki, G3 (500'e düşme, tarihle birlikte), G4 (toplu silme, iki kez girilmiş alış, yıl sonu, sonradan eklenen kalem, iskonto, düzeltilmiş hareket, eski belge, rastgele diziler), G7 köşeleri, G10-1. Beklenenler karar metninden ELLE; tutarlar TL.
import { ac, defter, imp, kalem, ret } from "./kabul-ortak.mjs";
const { createUser } = await imp("test/helpers.mjs");
const BUGUN_TUTMAZ = ["N1", "N3", "N4", "H1", "H2", "L1", "L2", "J3", "T1", "G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "G9", "M1", "M2", "S1", "S2"];
const D = defter(BUGUN_TUTMAZ, JSON.parse((await import("node:fs")).readFileSync(new URL("./cikti-254.json", import.meta.url), "utf8"))["kabul-gunluk-ek"]), { hucre, bolum } = D;
const parca = new Set((process.env.BOLUM || "").split(",").filter(Boolean)), B = (ad, fn) => (!parca.size || parca.has(ad[0]) ? bolum(ad, fn) : null);
const W = "/api/workspace", tl = v => Math.round((Number(v) || 0) * 100) / 100, gg = d => `${d.slice(8)}.${d.slice(5, 7)}`;
const saat = (x, t) => x.s.server.clock.set(`${t}:00+03:00`), fat = async (x, id) => { const d = await x.faturaOku(id); return d.invoice || d; }, kimlik = r => r.invoice?.id || r.id;
const govde = (v, ek = {}) => ({ kind: v.kind, scenario: v.scenario, accountId: v.accountId, originalId: v.originalId || "", issueDate: v.issueDate, issueTime: v.issueTime, profile: v.profile, currency: v.currency, number: v.number, note: v.note || "", pricesIncludeVat: v.pricesIncludeVat,
  lines: v.lines.map(l => ({ itemId: l.itemId || "", name: l.name, code: l.code || "", unit: l.unit, qty: String(l.qty), unitPrice: String(l.unitPrice), discountRate: String(l.discountRate || 0), vatRate: String(l.vatRate || 0), originLineId: l.originLineId || "", expenseCode: l.expenseCode || "" })),
  payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: v.dueDate || "" }, force: true, stockForce: true, cashForce: true, ...ek });
const duzenle = (x, id, b) => x.api.post(`${W}/invoices/${id}/edit`, b);
const kartId = (x, C) => x.store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL ORDER BY rowid DESC", C)?.id, kart = async (x, id) => { const d = await x.ok("kart", x.api.get(`${W}/plans/${id}`)); return d.plan || d; };
const taksitler = p => p.items.map(i => `${gg(i.dueDate)} ${tl(i.amount)}${i.note ? ` ${i.note}` : ""}`), kalanlar = p => p.items.map(i => `${gg(i.dueDate)} ${tl(i.amount)}/${tl(i.remaining)}`);
const taksitli = (count, firstDue) => ({ cash: [], cheques: [], endorse: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
const olmali = (ad, gorulen, beklenen) => { if (JSON.stringify(gorulen) !== JSON.stringify(beklenen)) throw new Error(`ön koşul ${ad}: ${JSON.stringify(gorulen)} ≠ ${JSON.stringify(beklenen)}`); };

// N) G1 / S-255-17 — fatura kartının yanıtındaki payHint { balance, offset }. Kutu doc.open ile dolar (DEĞİŞMEZ).
await B("N", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const S = (ad, t, tur = "sale", C) => x.fatura(tur, C, "2026-12-01", [kalem(t, { vatRate: 0 })], tur === "purchase" ? { scenario: "expense_purchase" } : {}).then(kimlik);
  const ipucu = async id => { const v = await fat(x, id); return [tl(v.open), v.payHint ? [tl(v.payHint.balance), tl(v.payHint.offset)] : null]; };
  const a = await x.cari("Alacaklı Yazılan"), fa = await S("", 400, "sale", a); await x.kayit(a, "credit", 100, "2026-12-02");
  await hucre("N1", "400 fatura, 100 Alacak Yaz: açık 400, borç 300, mahsup edilebilir 100", [400, [300, 100]], () => ipucu(fa));
  const b = await x.cari("İki Faturalı"), fb = await S("", 400, "sale", b); await S("", 250, "sale", b); await x.kayit(b, "credit", 100, "2026-12-02");
  await hucre("N2", "400 ve 250 iki fatura, 100 Alacak Yaz: borç 550 ≥ 400, cümle yok (DEĞİŞMEZ)", [400, null], () => ipucu(fb));
  const c = await x.cari("Alışı da Olan"), fc = await S("", 400, "sale", c); await S("", 150, "purchase", c);
  await hucre("N3", "400 satış, aynı cariden 150 açık alış: borç 250, mahsup edilebilir 150", [400, [250, 150]], () => ipucu(fc));
  // Toplamı açıkla sınırlamayan kod 500 yazar.
  const d = await x.cari("Fazla Alacaklı"), fd = await S("", 400, "sale", d); await x.kayit(d, "credit", 500, "2026-12-02");
  await hucre("N4", "400 fatura, 500 Alacak Yaz: borç −100, mahsup edilebilir 400 (500 değil)", [400, [-100, 400]], () => ipucu(fd));
  const e = await x.cari("Serbest Tahsilat"), fe = await S("", 400, "sale", e); await x.kayit(e, "in", 100, "2026-12-02");
  await hucre("N5", "400 fatura, 100 serbest tahsilat: açık 300, cümle yok (DEĞİŞMEZ)", [300, null], () => ipucu(fe));
  const t = await x.cari("Tedarikçi", "supplier"), ft = await S("", 200, "purchase", t);
  await hucre("N6", "alış faturasında cümle yok (DEĞİŞMEZ)", [200, null], () => ipucu(ft));
  // Cari yetkisi olmayan kullanıcı müşterinin borcunu buradan öğrenemez (yetkiye bakmayan kod 300 / 100 yazar).
  await hucre("N7", "accounts.view yetkisi olmayan kullanıcıda payHint yok, açık yine 400 (DEĞİŞMEZ)", [400, null], async () => { const rol = await x.ok("rol", x.api.post("/api/admin/roles", { name: "Yalnız Fatura", permissions: ["invoices.view"] })); const u = await createUser(x.s.server, x.api, { username: "yalnizfatura", role: (rol.data || rol).id }); const d = (await u.get(`${W}/invoices/${fa}`)).data, v = d.data?.invoice || d.data || d.invoice || d; return [tl(v.open), v.payHint ? [tl(v.payHint.balance), tl(v.payHint.offset)] : null]; });
});

// H) G2-7 — faturanın kendi çeki: form açıkken çekin vadesi kartından 15.12 → 30.12 yapılır; faturada yalnız not yazılır.
await B("H", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const C = await x.cari("Çekli Müşteri"), cekSatiri = { instrument: "cheque", amount: "400", dueDate: "2026-12-15", serialNo: "AK-7", bank: "Akbank", drawer: "" };
  const odeme = { cash: [], cheques: [cekSatiri], endorse: [], rest: "open", dueDate: "2026-12-20" }, id = kimlik(await x.fatura("sale", C, "2026-12-01", [kalem(1000, { vatRate: 0 })], { payment: odeme }));
  const v = await fat(x, id), q = x.store.get("SELECT id FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", id).id, vade = () => x.store.all("SELECT due_date AS d FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", id).map(r => r.d);
  saat(x, "2026-12-08T10:05"); await x.ok("çek kartı", x.api.put(`${W}/cheques/${q}`, { dueDate: "2026-12-30", serialNo: "AK-7", bank: "Akbank", drawer: "", note: "" })); olmali("çekin vadesi", vade(), ["2026-12-30"]);
  saat(x, "2026-12-08T10:10"); const r = await duzenle(x, id, { ...govde(v, { payment: odeme }), note: "yalnız not", updatedAt: v.updatedAt });
  await hucre("H1", "eski formla kaydet: 409 ve 'yeniden deneyin'", [409, true], () => ret(r, /yeniden deneyin/));
  await hucre("H2", "çekin vadesi 30.12 kalır (yalnız fatura satırına bakan kod 15.12'ye çevirir)", ["2026-12-30"], vade);
});

// L) G3 — S-255-16 = A'nın iki köşesi. 900 = 12.12 · 12.01 · 12.02; ikinci taksit elle 25.01 'söz verdi'.
await B("L", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const kur = async ad => { const C = await x.cari(ad), id = kimlik(await x.fatura("sale", C, "2026-12-08", [kalem(900, { vatRate: 0 })], { payment: taksitli(3, "2026-12-12") })), P = kartId(x, C), t = (await kart(x, P)).items[1]; await x.ok("taksit", x.api.put(`${W}/plans/${P}/items/${t.id}`, { dueDate: "2027-01-25", amount: t.amount, note: "söz verdi", rowVersion: t.rowVersion })); return { C, id }; };
  const yap = async (f, tutar, ek = {}) => { const v = await fat(x, f.id), b = govde(v, { payment: taksitli(3, "2026-12-12"), ...ek }); b.lines[0].unitPrice = String(tutar); await x.ok("Faturayı Düzenle", duzenle(x, f.id, b)); return kart(x, kartId(x, f.C)); };
  const b = await kur("Tarih de Değişen"), a = await kur("Ege Lokanta"); // b serinin ilk numarası: tarihi geri alınabilir (chronology)
  // 900 → 500: fark 400 sondan düşer — 12.02 taksiti (300) biter, 25.01 taksiti 200 kalır. Bugün 166,67 × 3.
  await hucre("L1", "900 → 500: son taksit biter, ikinci 200'e iner, vade ve açıklama kalır", ["12.12 300", "25.01 200 söz verdi"], async () => taksitler(await yap(a, 500)));
  await hucre("L2", "tutar 960 VE fatura tarihi 08.12 → 05.12: taksitler korunur, kartın Kayıt Tarihi 05.12 (tarihi görünce yeni plan kuran kod 320 × 3)", [["12.12 300", "25.01 300 söz verdi", "12.02 360"], "2026-12-05"], async () => { const p = await yap(b, 960, { issueDate: "2026-12-05" }); return [taksitler(p), p.registeredOn]; });
  await hucre("L3", "bakiyeler 500 · 960 (DEĞİŞMEZ)", [500, 960], async () => [await x.bakiye(a.C), await x.bakiye(b.C)]);
});

const stokIslem = (x, T) => { let no = 0, n = 0; const y = {
  dk: () => { n += 1; saat(x, `${y.gun}T${String(11 + Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`); }, gun: "2026-12-08",
  urun: async (ad, fiyat, adet) => { const u = await x.ok("ürün", x.api.post(`${W}/stock`, { kind: "product", code: ad, name: ad, unit: "Adet", unitPrice: fiyat, salePrice: "150", openingQty: String(adet), openingDate: "2026-11-02" })); return (u.item || u).id; },
  oku: async I => { const g = await x.ok("stok", x.api.get(`${W}/stock/${I}`)), i = g.item || g; return [tl(i.qty), tl(i.unitPrice), tl(i.value ?? i.stockValue)]; }, fiyat: I => tl(x.store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", I).p),
  satir: (I, ad, q, f, isk = 0) => ({ itemId: I, name: ad, unit: "Adet", qty: String(q), unitPrice: String(f), discountRate: String(isk), vatRate: "0" }),
  alis: async (gun, satirlar) => kimlik(await x.fatura("purchase", T, gun, satirlar, { scenario: "goods_purchase", number: `E-${++no}` })),
  giris: async (I, qty, fiyat, date) => { const once = new Set(x.store.all("SELECT id FROM stock_moves WHERE item_id = ?", I).map(r => r.id)); await x.ok("Stok › Giriş", x.api.post(`${W}/stock/${I}/moves`, { kind: "in", qty: String(qty), unitPrice: String(fiyat), date, note: "", pay: "none" })); return x.store.all("SELECT id FROM stock_moves WHERE item_id = ?", I).find(r => !once.has(r.id)).id; } }; return y; };

// G) G4 — silinen alışın fiyatının köşeleri. 17 × 43,25 = 735,25.
await B("G", async tut => {
  const x = await ac("2026-12-08"); tut(x); const T = await x.cari("Vadi İçecek", "supplier"), y = stokIslem(x, T);
  const a = await y.urun("Kolonya", "43,25", 17); y.dk(); const a1 = await y.alis("2026-12-07", [y.satir(a, "Kolonya", 8, 512.5)]); y.dk(); const a2 = await y.alis("2026-12-01", [y.satir(a, "Kolonya", 8, 530)]); y.dk(); await x.ok("toplu sil", x.api.post(`${W}/invoices/bulk-delete`, { ids: [a1, a2], force: true, stockForce: true, cashForce: true }));
  await hucre("G1", "iki yanlış alış toplu silinir (belge tarihi yazım sırasının tersi): 17 adet, 43,25, 735,25", [17, 43.25, 735.25], () => y.oku(a));
  const b = await y.urun("Sabun", "43,25", 17); y.dk(); const b1 = await y.alis("2026-12-03", [y.satir(b, "Sabun", 8, 512.5)]); y.dk(); const b2 = await y.alis("2026-12-03", [y.satir(b, "Sabun", 8, 512.5)]); y.dk(); await x.ok("Sil", x.sil(b1)); const ara = y.fiyat(b); y.dk(); await x.ok("Sil", x.sil(b2));
  await hucre("G2", "aynı alış iki kez girilmiş; önce eskisi silinir: 512,50 kalır, sonra yenisi silinir: 43,25", [512.5, 43.25], () => [ara, y.fiyat(b)]);
  const c = await y.urun("Şampuan", "43,25", 17), z = await y.urun("Tarak", "5", 10); y.dk(); const c1 = await y.alis("2026-12-02", [y.satir(z, "Tarak", 4, 7)]); y.dk(); await y.alis("2026-12-04", [y.satir(c, "Şampuan", 5, 61.4)]); y.dk(); { const v = await fat(x, c1), g = govde(v); g.lines.push(y.satir(c, "Şampuan", 8, 512.5)); await x.ok("ürün ekle", duzenle(x, c1, g)); } olmali("eklenince fiyat", y.fiyat(c), 512.5); y.dk(); await x.ok("Sil", x.sil(c1));
  await hucre("G3", "eski faturaya Düzenle ile sonradan eklenen ürün, fatura silinince aradaki alışın fiyatına döner: 61,40 (belgenin ilk anından okuyan kod 43,25)", 61.4, () => y.fiyat(c));
  const d = await y.urun("Krem", "43,25", 17); y.dk(); const d1 = await y.alis("2026-12-02", [y.satir(d, "Krem", 10, 100, 20)]); olmali("iskontolu fiyat", y.fiyat(d), 80); y.dk(); await x.ok("Sil", x.sil(d1));
  const e = await y.urun("Losyon", "43,25", 17); y.dk(); const e1 = await y.alis("2026-12-02", [y.satir(e, "Losyon", 3, 500), y.satir(e, "Losyon", 2, 520)]); olmali("iki kalemli fiyat", y.fiyat(e), 520); y.dk(); await x.ok("Sil", x.sil(e1));
  await hucre("G4", "iskontolu alış ve aynı ürünün iki kalemi silinince: 43,25 · 43,25", [43.25, 43.25], () => [y.fiyat(d), y.fiyat(e)]);
  const f = await y.urun("Fırça", "43,25", 17); y.dk(); const m = await y.giris(f, 8, "512,50", "2026-12-02"); y.dk(); await x.ok("hareketi düzelt", x.api.put(`${W}/stock/${f}/moves/${m}`, { kind: "in", qty: "8", unitPrice: "51,25", date: "2026-12-02", note: "", pay: "none" })); olmali("düzeltince kart", y.fiyat(f), 512.5); y.dk(); await x.ok("hareketi sil", x.api.del(`${W}/stock/${f}/moves/${m}?stockForce=1`));
  await hucre("G5", "fiyatı sonradan düzeltilmiş Stok › Giriş silinince: 43,25 (fiyatı hareketten arayan kod 512,50)", 43.25, () => y.fiyat(f));
  await hucre("G0", "Mutabakat yeşil (DEĞİŞMEZ)", [true, true], () => x.denk());
});

// S) G4-17 — fiyat geçmişinden (2.5.2) önce yazılmış belge: geçmiş tablosu boşaltılır; sonra 530,00'lık alış girilip silinir; en son eski belge silinir.
await B("S", async tut => {
  const x = await ac("2026-12-08"); tut(x); const T = await x.cari("Eski Tedarikçi", "supplier"), y = stokIslem(x, T);
  const a = await y.urun("Kolonya", "43,25", 17), b = await y.urun("Sabun", "43,25", 17); y.dk(); await y.alis("2026-11-20", [y.satir(a, "Kolonya", 5, 61.4)]); y.dk(); const a1 = await y.alis("2026-11-21", [y.satir(a, "Kolonya", 8, 512.5)]); const b1 = await y.alis("2026-11-21", [y.satir(b, "Sabun", 8, 512.5)]);
  x.store.run("DELETE FROM stock_price_history"); y.dk(); const a2 = await y.alis("2026-12-01", [y.satir(a, "Kolonya", 4, 530)]); y.dk(); await x.ok("Sil", x.sil(a2));
  await hucre("S1", "yeni yanlış alış silinince eski belgenin fiyatı: 512,50", 512.5, () => y.fiyat(a));
  y.dk(); await x.ok("Sil", x.sil(a1)); await hucre("S2", "eski yanlış belge silinince daha eski kalan alışın fiyatı: 61,40", 61.4, () => y.fiyat(a));
  y.dk(); await x.ok("Sil", x.sil(b1)); await hucre("S3", "eski belge, başka alış yok: fiyat değişmez, 512,50 (BİLİNEN SINIR; DEĞİŞMEZ)", 512.5, () => y.fiyat(b));
});

// Y) G4-11…13 — Aralık'taki yanlış alış Ocak'ta iptal; yıl sonu devrinin açılış değeri. 21 × 99,10 = 2.081,10; 20 × 100 = 2.000.
for (const [no, ad, adet, fiyat, yanlis, ocak, bekKart, bekAcilis] of [["G6", "21 × 99,10; 28.12'de 6 × 971, 05.01'de iptal", 21, 99.1, [6, 971], 0, 99.1, 2081.1], ["G7", "20 × 100; 28.12'de 1 × 1.000, 05.01'de iptal", 20, 100, [1, 1000], 0, 100, 2000], ["G8", "ilk örnek + iptalden önce 03.01.2027 tarihli alış 120,00", 21, 99.1, [6, 971], 120, 120, 2081.1]]) await B("Y", async tut => {
  let x = await ac("2026-06-03"); tut({ kapat: () => x.kapat() }); const u = await x.urun("HALI", fiyat); await x.ok("faturasız giriş", x.api.post(`${W}/stock/${u}/moves`, { kind: "in", qty: String(adet), unitPrice: String(fiyat), pay: "none", date: "2026-06-03", note: "" }));
  x.git("2026-12-28"); const T = await x.cari("Tedarikçi", "supplier"), al = (gun, q, f) => x.fatura("purchase", T, gun, [{ itemId: u, name: "HALI", unit: "Adet", qty: q, unitPrice: f, discountRate: 0, vatRate: 0 }], { scenario: "goods_purchase" }).then(kimlik), a = await al("2026-12-28", ...yanlis);
  if (ocak) { x.git("2027-01-03"); await al("2027-01-03", 2, ocak); } x.git("2027-01-05"); await x.ok("İptal Et", x.iptal(a)); const kartFiyati = tl(x.store.get("SELECT unit_price AS p FROM stock_items WHERE id = ?", u).p);
  x.git("2027-01-06"); x = await x.devret("2027-01-06");
  await hucre(no, `${ad}: kart ${bekKart}, yeni yılın açılışı ${bekAcilis}`, [bekKart, bekAcilis], () => [kartFiyati, tl(x.store.get("SELECT SUM(amount) AS t FROM stock_moves WHERE is_opening = 1").t)]);
});

// R) G4 — RASTGELE DİZİ, İKİZ ÜRÜN: P'ye 2–6 alış yazılır, 1–3'ü rastgele sırayla silinir; ikizi Q'ya silinenler HİÇ yazılmaz. Kart fiyatı ve her iki yazım arasındaki günün fiyatı aynı olmalı.
await B("R", async tut => {
  const x = await ac("2026-12-08"); tut(x); const T = await x.cari("Rastgele Tedarik", "supplier"), y = stokIslem(x, T), DIZI = Number(process.env.DIZI || 40); let h = Number(process.env.TOHUM || 255) >>> 0; const r = n => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return Math.floor((h / 2 ** 32) * n); };
  let k = 0; const dk = () => { k += 1; const g = 8 + Math.floor(k / 1200), d = k % 1200; saat(x, `2026-12-${String(g).padStart(2, "0")}T${String(1 + Math.floor(d / 60)).padStart(2, "0")}:${String(d % 60).padStart(2, "0")}`); return x.s.server.app.config.now(); };
  const oAn = (I, t) => { const s = x.store.get("SELECT old_price AS p FROM stock_price_history WHERE item_id = ? AND changed_at > ? ORDER BY changed_at, id LIMIT 1", I, t); return s ? tl(s.p) : y.fiyat(I); };
  let kartFark = 0, gunFark = 0; const ilk = [];
  for (let i = 0; i < DIZI; i += 1) {
    const ac0 = (20 + r(4000) / 100).toFixed(2).replace(".", ","), P = await y.urun(`P${i}`, ac0, 17), Q = await y.urun(`Q${i}`, ac0, 17), n = 2 + r(5), sil = new Set(); while (sil.size < Math.min(1 + r(3), n)) sil.add(r(n));
    const an = [], belge = []; const yaz = async (I, ad, tur, f) => (tur ? ["m", I, await y.giris(I, 3, String(f).replace(".", ","), "2026-12-05")] : ["f", I, await y.alis("2026-12-05", [y.satir(I, ad, 3, f)])]);
    for (let j = 0; j < n; j += 1) { an.push(new Date(dk()).toISOString()); dk(); const f = 30 + r(90000) / 100, tur = r(3) === 0; belge.push(await yaz(P, `P${i}`, tur, f)); if (!sil.has(j)) await yaz(Q, `Q${i}`, tur, f); }
    an.push(new Date(dk()).toISOString()); for (const j of [...sil].sort(() => r(2) - 0.5)) { dk(); const [t, I, id] = belge[j]; await x.ok("sil", t === "m" ? x.api.del(`${W}/stock/${I}/moves/${id}?stockForce=1`) : x.sil(id)); }
    if (y.fiyat(P) !== y.fiyat(Q)) { kartFark += 1; ilk.push(`${i}: ${y.fiyat(P)} ≠ ${y.fiyat(Q)}`); } const f = an.filter(t => oAn(P, t) !== oAn(Q, t)).length; if (f) gunFark += 1;
  }
  if (ilk.length) console.log(`ilk farklar ${ilk.slice(0, 5).join(" · ")}`);
  await hucre("M1", `${DIZI} rastgele dizi: kart fiyatı ikizinden farklı ürün 0`, 0, () => kartFark);
  await hucre("M2", `${DIZI} rastgele dizi: geçmiş bir günün fiyatı ikizinden farklı ürün 0`, 0, () => gunFark);
});

// J) G7 köşeleri — iade düzeltmesi. Borç 900 = 3 × 300, iade 300, sonra 150 tahsilat.
await B("J", async tut => {
  const x = await ac("2026-12-23"); tut(x); const kapsayan = async (C, ad) => { const q = await x.ok("kart", x.api.post(`${W}/plans`, { name: ad, refNo: "", registeredOn: "2026-08-16", phone: "", total: "900", note: "", accountId: C, mode: "auto", count: "3", firstDue: "2026-09-16", everyMonths: "1", coversBalance: true })); return (q.plan || q).id; };
  const u = await x.ok("ürün", x.api.post(`${W}/stock`, { kind: "product", code: "HL-1", name: "Halı", unit: "Adet", unitPrice: "200", salePrice: "300", openingQty: "90", openingDate: "2026-08-02" })), U = (u.item || u).id;
  const hareket = async b => { const once = new Set(x.store.all("SELECT id FROM stock_moves WHERE item_id = ?", U).map(q => q.id)); await x.ok("hareket", x.api.post(`${W}/stock/${U}/moves`, b)); return x.store.all("SELECT id FROM stock_moves WHERE item_id = ?", U).find(q => !once.has(q.id)).id; };
  const iade = (C, ek = {}) => ({ kind: "in", reason: "return", qty: "1", unitPrice: "300", date: "2026-08-29", note: "Bir halı geri geldi", pay: "account", accountId: C, ...ek }), tahsil = (P, gun) => x.ok("tahsilat", x.api.post(`${W}/plans/${P}/entries`, { kind: "in", amount: "150", date: gun, method: "cash", cashForce: true }));
  const C = await x.cari("İki Yarım Halı"); await hareket({ kind: "out", qty: "3", unitPrice: "300", date: "2026-08-15", note: "Veresiye", pay: "account", accountId: C }); const P = await kapsayan(C, "Halı Kartı"), m = await hareket(iade(C)); await tahsil(P, "2026-09-18"); await x.ok("iadeyi düzelt", x.api.put(`${W}/stock/${U}/moves/${m}`, iade(C, { qty: "2", unitPrice: "150" })));
  // Toplam aynı (300) ama miktar ve fiyat değişti → bugünkü yol AYNEN: yeniden kesilir (yalnız toplama bakan kod 16.09 300/150 · 16.11 300/300 bırakır).
  await hucre("J1", "1 × 300 yerine 2 × 150: yeniden kesilir, 16.09 300/150 · 16.10 150/150 · 16.11 150/150 (DEĞİŞMEZ)", ["16.09 300/150", "16.10 150/150", "16.11 150/150"], async () => kalanlar(await kart(x, P)));
  // Kilit varken yazılmış iadenin yalnız açıklaması düzeltilir, sonra kilit kalkar: hiç düzeltilmemiş ikiziyle aynı.
  const faturali = async ad => { const K = await x.cari(ad), F = kimlik(await x.fatura("sale", K, "2026-08-15", [{ name: "Halı", unit: "Adet", qty: "3", unitPrice: "300", discountRate: "0", vatRate: "0" }], { payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-09-14" } })); return { K, F, P: await kapsayan(K, ad) }; };
  const A = await faturali("Düzeltilen"), Z = await faturali("Dokunulmayan"); await x.kilit("2026-10-31");
  for (const q of [A, Z]) { const v = await fat(x, q.F); q.I = kimlik(await x.fatura("sale_return", q.K, "2026-11-05", [{ name: "Halı", unit: "Adet", qty: "1", unitPrice: "300", discountRate: "0", vatRate: "0", originLineId: v.lines[0].id }], { scenario: "sale_return", originalId: q.F })); await tahsil(q.P, "2026-11-10"); }
  await x.ok("iade faturasını düzelt", duzenle(x, A.I, govde(await fat(x, A.I), { note: "yalnız açıklama" })));
  await hucre("J2", "kilit varken: düzeltilen iade ile dokunulmayan ikizinin taksitleri aynı", true, async () => { const [p, q] = [kalanlar(await kart(x, A.P)), kalanlar(await kart(x, Z.P))]; if (JSON.stringify(p) !== JSON.stringify(q)) console.log("  ", p.join(" · "), "≠", q.join(" · ")); return JSON.stringify(p) === JSON.stringify(q); });
  await x.ok("kilidi kaldır", x.api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
  await hucre("J3", "kilit kalkınca da aynı", true, async () => { const [p, q] = [kalanlar(await kart(x, A.P)), kalanlar(await kart(x, Z.P))]; if (JSON.stringify(p) !== JSON.stringify(q)) console.log("  ", p.join(" · "), "≠", q.join(" · ")); return JSON.stringify(p) === JSON.stringify(q); });
  await hucre("J4", "bakiyeler 450 · 450; Mutabakat yeşil (DEĞİŞMEZ)", [450, 450, true, true], async () => [await x.bakiye(A.K), await x.bakiye(Z.K), ...(await x.denk())]);
});

// G10-1) 400 satış, 338,80 alış ile Mahsup Et.
await B("T", async tut => {
  const x = await ac("2026-12-08"); tut(x); const C = await x.cari("Hem Alan Hem Satan"), O = await x.cari("Başka Cari"), s = kimlik(await x.fatura("sale", C, "2026-12-01", [kalem(400, { vatRate: 0 })])), a = kimlik(await x.fatura("purchase", C, "2026-12-02", [kalem(338.8, { vatRate: 0 })], { scenario: "expense_purchase" }));
  await x.ok("Mahsup Et", x.api.post(`${W}/invoices/${s}/offsets`, { counterType: "invoice", counterId: a, amount: "338,80", date: "2026-12-03" })); const yap = async (t, ek = {}) => { const b = govde(await fat(x, s), ek); b.lines[0].unitPrice = String(t); return duzenle(x, s, b); };
  await hucre("G9", "tutar 300'e düşürülemez: 409 ve 338,80 TL'nin mahsup edildiğini söyleyen cümle", [409, true, true], async () => ret(await yap(300), /338,80 TL'si mahsup edilmiş/, /300,00 TL'ye düşürülemez/));
  await hucre("T1", "carisi değiştirilemez: 409 ve cümle", [409, true], async () => ret(await yap(400, { accountId: O }), /carisi değiştirilemez/));
  await hucre("T2", "350'ye düşürülür: 200, bakiye 11,20 (DEĞİŞMEZ)", [200, 11.2], async () => [(await yap(350)).status, await x.bakiye(C)]);
});
process.exit(D.bitir());
