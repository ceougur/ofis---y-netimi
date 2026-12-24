// 2.5.5 gunluk — KABUL (API): G2 iki kişi, G3 taksitli faturanın kartı, G4 silinen alışın fiyatı, G6 çekin cari satırı, G7 iade düzeltmesi, G8 banka özeti. Beklenenler karar metninden ELLE; tutarlar TL.
// Hücre notu: "hangi yanlış kod ne verir" yorumdadır. DEĞİŞMEZ = bugün de tutan davranış.
import { ac, defter, kalem, ret } from "./kabul-ortak.mjs";
const BUGUN_TUTMAZ = ["A2", "A3", "A7", "A8", "B1", "B2", "B5", "B6", "C1", "C2", "C3", "C4", "C5", "C9", "C10", "C11", "C12", "D1", "D3", "D4", "D5", "D6", "E1", "E4", "F1", "F2", "F3", "F5"];
const D = defter(BUGUN_TUTMAZ, JSON.parse((await import("node:fs")).readFileSync(new URL("./cikti-254.json", import.meta.url), "utf8"))["kabul-gunluk"]), { hucre, bolum } = D;
const parca = new Set((process.env.BOLUM || "").split(",").filter(Boolean)), B = (ad, fn) => (!parca.size || parca.has(ad[0]) ? bolum(ad, fn) : null);
const W = "/api/workspace", BNK = `${W}/bank`, tl = v => Math.round((Number(v) || 0) * 100) / 100, gg = d => `${d.slice(8)}.${d.slice(5, 7)}`;
const saat = (x, t) => x.s.server.clock.set(`${t}:00+03:00`);
const fat = async (x, id) => { const d = await x.faturaOku(id); return d.invoice || d; };
const kimlik = r => r.invoice?.id || r.id;
/** Düzenle penceresinin gövdesi: açılan belgenin aynısı (dokunulmamış). */
const govde = (v, ek = {}) => ({ kind: v.kind, scenario: v.scenario, accountId: v.accountId, originalId: v.originalId || "", issueDate: v.issueDate, issueTime: v.issueTime, profile: v.profile, currency: v.currency, number: v.number, note: v.note || "", pricesIncludeVat: v.pricesIncludeVat,
  lines: v.lines.map(l => ({ itemId: l.itemId || "", name: l.name, code: l.code || "", unit: l.unit, qty: String(l.qty), unitPrice: String(l.unitPrice), discountRate: String(l.discountRate || 0), vatRate: String(l.vatRate || 0), originLineId: l.originLineId || "", expenseCode: l.expenseCode || "" })),
  payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: v.dueDate || "" }, force: true, stockForce: true, cashForce: true, ...ek });
const duzenle = (x, id, b) => x.api.post(`${W}/invoices/${id}/edit`, b);
const kartId = (x, C) => x.store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL ORDER BY rowid DESC", C)?.id;
const kart = async (x, id) => { const d = await x.ok("kart", x.api.get(`${W}/plans/${id}`)); return d.plan || d; };
const taksitler = p => p.items.map(i => `${gg(i.dueDate)} ${tl(i.amount)}${i.note ? ` ${i.note}` : ""}`);
const kalanlar = p => p.items.map(i => `${gg(i.dueDate)} ${tl(i.amount)}/${tl(i.remaining)}`);
const taksitli = (count, firstDue) => ({ cash: [], cheques: [], endorse: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } });

// A) G2 — aynı faturayı iki kişi düzenler. 500'lük faturayı ikisi de 10.00'da açtı; birinci 10.05'te 640 yaptı, ikinci 10.10'da eski formu kaydediyor.
await B("A", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const C = await x.cari("Ege Yapı"), id = kimlik(await x.fatura("sale", C, "2026-12-01", [kalem(500, { vatRate: 0 })]));
  const acilan = await fat(x, id), eski = acilan.updatedAt;
  const yeniFiyat = (v, f) => ({ ...govde(v), lines: govde(v).lines.map(l => ({ ...l, unitPrice: String(f) })) });
  saat(x, "2026-12-08T10:05");
  await hucre("A1", "birinci kişi fiyatı 640 yapar: 200, borç 640 (DEĞİŞMEZ)", [200, 640], async () => [(await duzenle(x, id, { ...yeniFiyat(acilan, 640), updatedAt: eski })).status, await x.bakiye(C)]);
  saat(x, "2026-12-08T10:10");
  // Denetimsiz kod 200 verir ve borcu 500'e döndürür.
  await hucre("A2", "ikinci kişi eski formla yalnız notu değiştirir: 409, cümlede 'değiş' ve 'yeniden deneyin'", [409, true, true], async () => ret(await duzenle(x, id, { ...govde(acilan), note: "Aralık teslimi", updatedAt: eski }), /değiş/, /yeniden deneyin/));
  await hucre("A3", "borç 640, not boş kalır", [640, ""], async () => [await x.bakiye(C), (await fat(x, id)).note || ""]);
  await hucre("A4", "kartı yenileyip yeniden kaydeden: 200, borç 640, not yazılır (DEĞİŞMEZ)", [200, 640, "Aralık teslimi"], async () => { const v = await fat(x, id); if (v.lines[0].unitPrice !== 640) await x.ok("onar", duzenle(x, id, yeniFiyat(v, 640))); const w = await fat(x, id); const r = await duzenle(x, id, { ...govde(w), note: "Aralık teslimi", updatedAt: w.updatedAt }); return [r.status, await x.bakiye(C), (await fat(x, id)).note]; });
  saat(x, "2026-12-08T10:15");
  await hucre("A5", "sürüm göndermeyen istek (eski istemci) bugünkü gibi 200 (DEĞİŞMEZ)", 200, async () => (await duzenle(x, id, govde(await fat(x, id)))).status);
  // Form açıkken faturaya tahsilat girildi: belge değişmedi → haksız 409 olmaz. (updated_at'e bağlanıp tahsilatta da onu yazan kod 409 verirdi.)
  await hucre("A6", "form açıkken faturaya 100 TL tahsilat girilir, belge aynı: kaydet 200, borç 540 (DEĞİŞMEZ)", [200, 540], async () => { const v = await fat(x, id); saat(x, "2026-12-08T10:20"); await x.kayit(C, "in", 100, "2026-12-08", { invoiceId: id }); saat(x, "2026-12-08T10:25"); return [(await duzenle(x, id, { ...govde(v), updatedAt: v.updatedAt })).status, await x.bakiye(C)]; });
  // Taslak: 300 → birinci 320 yapar; ikinci eski taslakla kaydeder ya da keser.
  const T = await x.cari("Taslak Carisi"), t = kimlik(await x.fatura("sale", T, "2026-12-08", [kalem(300, { vatRate: 0 })], { status: "draft" })), tv = await fat(x, t);
  saat(x, "2026-12-08T10:30"); await x.ok("taslak düzelt", x.api.put(`${W}/invoices/${t}`, { ...yeniFiyat(tv, 320), status: "draft", updatedAt: tv.updatedAt })); saat(x, "2026-12-08T10:35");
  await hucre("A7", "eski taslakla Taslağı Kaydet: 409, taslak 320 kalır", [409, 320], async () => [(await x.api.put(`${W}/invoices/${t}`, { ...govde(tv), status: "draft", note: "acele", updatedAt: tv.updatedAt })).status, (await fat(x, t)).lines[0].unitPrice]);
  await hucre("A8", "eski taslakla Kes: 409, belge taslak kalır, borç 0", [409, "draft", 0], async () => { const r = await x.api.post(`${W}/invoices/${t}/issue`, { ...govde(tv), updatedAt: tv.updatedAt }); return [r.status, x.durum(t), await x.bakiye(T)]; });
});

// B) G3 — taksitli faturanın kartı. (a) kart bilgileri taşınır; (b) S-255-16 = A ise elle verilen taksitler kalır, fark son taksite. B yanıtında B1, B5, B6 bölünmüş sayılarla değiştirilir.
await B("B", async tut => {
  const x = await ac("2026-12-05"); tut(x);
  const kur = async (ad, tutar, n, ilk) => { const C = await x.cari(ad), id = kimlik(await x.fatura("sale", C, "2026-12-05", [kalem(tutar, { vatRate: 0 })], { payment: taksitli(n, ilk) })); return { C, id, P: kartId(x, C) }; };
  const taksitYaz = async (P, i, d) => { const p = await kart(x, P), t = p.items[i]; await x.ok("taksit", x.api.put(`${W}/plans/${P}/items/${t.id}`, { dueDate: t.dueDate, amount: t.amount, note: t.note || "", rowVersion: t.rowVersion, ...d })); };
  const tutarYap = async (f, tutar, n, ilk, ek = {}) => { const v = await fat(x, f.id); const b = govde(v, { payment: taksitli(n, ilk), ...ek }); if (tutar) b.lines[0].unitPrice = String(tutar); await x.ok("Faturayı Düzenle", duzenle(x, f.id, b)); return kart(x, kartId(x, f.C)); };
  const f = await kur("Ege Lokanta", 900, 3, "2026-12-12");
  await taksitYaz(f.P, 1, { dueDate: "2027-01-25", note: "söz verdi" });
  const p0 = await kart(x, f.P);
  await x.ok("kart bilgileri", x.api.put(`${W}/plans/${f.P}`, { note: "kefil: Ali", phone: "0500 111 22 33", refNo: "512", groupName: "Bölge Kuzey", subgroupName: "Çarşı", updatedAt: p0.updatedAt }));
  const bilgi = p => [p.note, p.phone, String(p.refNo), p.groupName, p.subgroupName];
  await hucre("B0", "yalnız fatura notu değişince kart aynen (DEĞİŞMEZ)", [["12.12 300", "25.01 300 söz verdi", "12.02 300"], ["kefil: Ali", "0500 111 22 33", "512", "Bölge Kuzey", "Çarşı"]], async () => { const p = await tutarYap(f, 0, 3, "2026-12-12", { note: "yalnız not" }); return [taksitler(p), bilgi(p)]; });
  const p1 = await tutarYap(f, 960, 3, "2026-12-12");
  // Bugün 320 × 3, 12.01, not yok. Vadeyi koruyup tutarı eşit bölen kod 320 · 320 (25.01) · 320 verir.
  await hucre("B1", "S-255-16 = A: 900 → 960, elle verilen vade ve açıklama kalır, fark son taksite", ["12.12 300", "25.01 300 söz verdi", "12.02 360"], () => taksitler(p1));
  await hucre("B2", "kart notu, telefon, sıra no, grup, alt grup taşınır (yanıttan bağımsız)", ["kefil: Ali", "0500 111 22 33", "512", "Bölge Kuzey", "Çarşı"], () => bilgi(p1));
  const g = await kur("Dokunulmamış Kart", 900, 3, "2026-12-12");
  await hucre("B3", "elle dokunulmamış kart 900 → 960: 320 × 3 (DEĞİŞMEZ, S246 = B)", ["12.12 320", "12.01 320", "12.02 320"], async () => taksitler(await tutarYap(g, 960, 3, "2026-12-12")));
  await hucre("B4", "elle dokunulmamış kart 960 → 600: 200 × 3 (DEĞİŞMEZ, S249 = A)", ["12.12 200", "12.01 200", "12.02 200"], async () => taksitler(await tutarYap(g, 600, 3, "2026-12-12")));
  // 681,45 / 4 = 170,36 × 3 + 170,37. Elle: 2. taksit 120,36 (03.02), 4. taksit 220,37 → toplam 170,36 + 120,36 + 170,36 + 220,37 = 681,45. 693,00: fark +11,55 → 231,92.
  const h = await kur("Kuruşlu Kart", 681.45, 4, "2026-12-20"); await taksitYaz(h.P, 1, { dueDate: "2027-02-03", amount: 120.36, note: "maaş gününde" }); { const p = await kart(x, h.P); const i = p.items.findIndex(t => t.dueDate === "2027-03-20"); await taksitYaz(h.P, i, { amount: 220.37 }); }
  await hucre("B5", "S-255-16 = A, kuruşlu kart 681,45 → 693,00: fark 11,55 son taksite", ["20.12 170.36", "03.02 120.36 maaş gününde", "20.02 170.36", "20.03 231.92"], async () => taksitler(await tutarYap(h, 693, 4, "2026-12-20")));
  // 693,00 → 654,50: fark −38,50 → 231,92 − 38,50 = 193,42 (yanıt A ama bugünkü eşit bölme: 163,62 × 3 + 163,64).
  await hucre("B6", "S-255-16 = A, 693,00 → 654,50: son taksit 193,42", ["20.12 170.36", "03.02 120.36 maaş gününde", "20.02 170.36", "20.03 193.42"], async () => { const p = await kart(x, kartId(x, h.C)); if (tl(p.total) !== 693) throw new Error(`ön koşul: ${p.total}`); return taksitler(await tutarYap(h, 654.5, 4, "2026-12-20")); });
  await hucre("B7", "bakiyeler: 960 · 600 · 654,50 (DEĞİŞMEZ)", [960, 600, 654.5], async () => [await x.bakiye(f.C), await x.bakiye(g.C), await x.bakiye(h.C)]);
});

// C) G4 — silinen / iptal edilen alışın fiyatı. Açılış 21 × 99,10 = 2.081,10.
await B("C", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const T = await x.cari("Vadi İçecek", "supplier"); let no = 0;
  const urun = async (ad, fiyat, adet) => { const u = await x.ok("ürün", x.api.post(`${W}/stock`, { kind: "product", code: ad, name: ad, unit: "Adet", unitPrice: fiyat, salePrice: "150", openingQty: String(adet), openingDate: "2026-11-02" })); return (u.item || u).id; };
  const oku = async I => { const g = await x.ok("stok", x.api.get(`${W}/stock/${I}`)); const i = g.item || g; return [tl(i.qty), tl(i.unitPrice), tl(i.value ?? i.stockValue)]; };
  const alis = async (gun, satirlar) => kimlik(await x.fatura("purchase", T, gun, satirlar.map(([I, ad, q, f]) => ({ itemId: I, name: ad, unit: "Adet", qty: String(q), unitPrice: String(f), discountRate: "0", vatRate: "0" })), { scenario: "goods_purchase", number: `V-${++no}` }));
  const giris = async (I, qty, fiyat, date) => { const once = new Set(x.store.all("SELECT id FROM stock_moves WHERE item_id = ?", I).map(r => r.id)); await x.ok("Stok › Giriş", x.api.post(`${W}/stock/${I}/moves`, { kind: "in", qty: String(qty), unitPrice: fiyat, date, note: "", pay: "none" })); return x.store.all("SELECT id FROM stock_moves WHERE item_id = ?", I).find(r => !once.has(r.id)).id; };
  const dk = (() => { let n = 0; return () => saat(x, `2026-12-08T11:${String((n += 1)).padStart(2, "0")}`); })();
  const a = await urun("Deterjan", "99,10", 21); dk(); let f = await alis("2026-11-21", [[a, "Deterjan", 6, 971]]);
  await hucre("C0", "yanlış fiyatlı alıştan sonra 27 adet, 971 (DEĞİŞMEZ)", [27, 971], async () => (await oku(a)).slice(0, 2));
  dk(); await x.ok("Sil", x.sil(f));
  await hucre("C1", "alış silinince 21 adet, 99,10, değer 2.081,10 (bugün 971 / 20.391)", [21, 99.1, 2081.1], () => oku(a));
  const b = await urun("Sabun", "99,10", 21); dk(); f = await alis("2026-11-21", [[b, "Sabun", 6, 971]]); dk(); await x.ok("İptal Et", x.iptal(f));
  await hucre("C2", "iptal edilince de 99,10", [21, 99.1, 2081.1], () => oku(b));
  const c = await urun("Peçete", "99,10", 21); dk(); f = await alis("2026-11-21", [[c, "Peçete", 6, 971]]); dk(); await x.ok("toplu sil", x.api.post(`${W}/invoices/bulk-delete`, { ids: [f], force: true, stockForce: true, cashForce: true }));
  await hucre("C3", "toplu silmede de 99,10", [21, 99.1, 2081.1], () => oku(c));
  // 17 × 43,25 = 735,25.
  const d = await urun("Kolonya", "43,25", 17); dk(); const m = await giris(d, 8, "512,50", "2026-11-21"); dk(); await x.ok("hareketi sil", x.api.del(`${W}/stock/${d}/moves/${m}?stockForce=1`));
  await hucre("C4", "Stok › Giriş ile yazılan fiyat, hareket silinince döner: 17 adet, 43,25, 735,25", [17, 43.25, 735.25], () => oku(d));
  // Önce doğru alış 5 × 61,40, sonra yanlış 8 × 512,50; yanlış silinir → 22 × 61,40 = 1.350,80. (Açılışa dönen kod 43,25 verir.)
  const e = await urun("Şampuan", "43,25", 17); dk(); await alis("2026-11-10", [[e, "Şampuan", 5, 61.4]]); dk(); f = await alis("2026-11-21", [[e, "Şampuan", 8, 512.5]]); dk(); await x.ok("Sil", x.sil(f));
  await hucre("C5", "bir önceki alışın fiyatına döner: 22 adet, 61,40, 1.350,80", [22, 61.4, 1350.8], () => oku(e));
  const g = await urun("Krem", "43,25", 17); dk(); f = await alis("2026-11-21", [[g, "Krem", 8, 512.5]]); dk(); await alis("2026-11-25", [[g, "Krem", 3, 47.8]]); dk(); await x.ok("Sil", x.sil(f));
  await hucre("C6", "sonra doğru alış geldiyse onun fiyatı kalır: 47,80 (DEĞİŞMEZ)", [20, 47.8], async () => (await oku(g)).slice(0, 2));
  const h = await urun("Losyon", "43,25", 17); dk(); f = await alis("2026-11-21", [[h, "Losyon", 8, 512.5]]); dk(); { const i = (await x.ok("stok", x.api.get(`${W}/stock/${h}`))); await x.ok("elle fiyat", x.api.put(`${W}/stock/${h}`, { ...(i.item || i), unitPrice: "60" })); } dk(); await x.ok("Sil", x.sil(f));
  await hucre("C7", "sonra elle yazılmış fiyat kalır: 60 (DEĞİŞMEZ)", [17, 60], async () => (await oku(h)).slice(0, 2));
  const k = await urun("Tarak", "99,10", 21); dk(); f = await alis("2026-11-21", [[k, "Tarak", 6, 99.1]]); dk(); await x.ok("Sil", x.sil(f));
  await hucre("C8", "aynı fiyatlı alış silinince 99,10 (DEĞİŞMEZ)", [21, 99.1, 2081.1], () => oku(k));
  // Alış önce 971, Düzenle'de 120; silinince İLK hâl 99,10 (son değişikliğin eskisine dönen kod 971 verir).
  const l = await urun("Fırça", "99,10", 21); dk(); f = await alis("2026-11-21", [[l, "Fırça", 6, 971]]); dk(); { const v = await fat(x, f), y = govde(v); y.lines[0].unitPrice = "120"; await x.ok("Düzenle", duzenle(x, f, y)); } dk(); await x.ok("Sil", x.sil(f));
  await hucre("C9", "fiyatı Düzenle ile değişmiş alış silinince ilk fiyat: 99,10 (971 ya da 120 değil)", [21, 99.1, 2081.1], () => oku(l));
  const n1 = await urun("Ayna", "99,10", 21), n2 = await urun("Toka", "5", 10); dk(); f = await alis("2026-11-21", [[n1, "Ayna", 6, 971], [n2, "Toka", 4, 7]]); dk(); { const v = await fat(x, f), y = govde(v); y.lines = y.lines.filter(s => s.name === "Toka"); await x.ok("satır çıkar", duzenle(x, f, y)); }
  await hucre("C10", "Düzenle'de çıkarılan ürün 99,10'a döner; kalan ürün 7'de kalır", [[21, 99.1], [14, 7]], async () => [(await oku(n1)).slice(0, 2), (await oku(n2)).slice(0, 2)]);
  // Silinen alıştan SONRA yapılan satışın maliyeti: 2 × 99,10 = 198,20 (bugün 1.942,00).
  dk(); const M = await x.cari("Işık Yurt"); const maliyet = async I => tl(x.store.get("SELECT unit_cost AS c, qty AS q FROM invoice_lines WHERE item_id = ? AND invoice_id IN (SELECT id FROM invoices WHERE account_id = ?) ORDER BY rowid DESC", I, M)?.c);
  await x.fatura("sale", M, "2026-12-08", [{ itemId: a, name: "Deterjan", unit: "Adet", qty: "2", unitPrice: "150", discountRate: "0", vatRate: "0" }]);
  await hucre("C11", "alış silindikten sonra satılan ürünün birim maliyeti 99,10", 99.1, () => maliyet(a));
  // Geri yükleme: silinen fatura Silinenler'den 'İptal Edildi' olarak döner (stok ve borç etkisi yok) → fiyat 99,10 kalır (fiyatı yazan kod 971 verir).
  const r1 = await urun("Sünger", "99,10", 21); dk(); f = await alis("2026-11-21", [[r1, "Sünger", 6, 971]]); dk(); await x.ok("Sil", x.sil(f)); const ara = (await oku(r1))[1];
  dk(); { const l2 = await x.ok("Silinenler", x.api.get("/api/admin/trash")); const t = (l2.items || l2.trash || l2.rows || l2).find(q => JSON.stringify(q).includes(f)); await x.ok("geri yükle", x.api.post("/api/admin/trash/restore", { id: t.id, cashForce: true, force: true, stockForce: true })); }
  await hucre("C12", "Silinenler'den geri yüklenen alış 'İptal Edildi' döner: arada 99,10, sonra 21 adet ve 99,10", [99.1, 21, 99.1, "cancelled"], async () => [ara, ...(await oku(r1)).slice(0, 2), x.durum(f)]);
  await hucre("C13", "Mutabakat yeşil (DEĞİŞMEZ)", [true, true], () => x.denk());
});

// D) G6 — çekin vadesi / no'su düzeltilince cari satırı.
await B("D", async tut => {
  const x = await ac("2026-12-08"); tut(x);
  const cek = async (C, ek = {}) => { const r = await x.ok("çek", x.api.post(`${W}/cheques`, { instrument: "cheque", direction: "in", amount: "400,40", dueDate: "2027-02-17", issueDate: "2026-12-02", serialNo: "", bank: "Akbank Kızılay", accountId: C, drawer: "", invoiceId: "", note: "", ...ek })); return (r.cheque || r).id; };
  const duzelt = (id, no, ek = {}) => x.api.put(`${W}/cheques/${id}`, { dueDate: "2027-02-19", serialNo: no, bank: "Akbank Kızılay", drawer: "", note: "", ...ek });
  const satir = C => x.store.get("SELECT note, date, amount, created_at AS yazim FROM account_entries WHERE account_id = ? AND note LIKE 'Çek%' ORDER BY rowid DESC", C);
  const YENI = "Çek alındı · No AK-900 · Akbank Kızılay · vade 19.02.2027";
  const C = await x.cari("Deniz Mobilya"); await x.kayit(C, "debt", 1000, "2026-12-01"); const q = await cek(C); const once = satir(C);
  await hucre("D0", "ilk yazı (DEĞİŞMEZ)", "Çek alındı · Akbank Kızılay · vade 17.02.2027", () => once.note);
  saat(x, "2026-12-08T10:10"); await x.ok("çek düzelt", duzelt(q, "AK-900"));
  await hucre("D1", "yalnız vade ve no düzeltilir: cari satırı yeni bilgileri yazar", YENI, () => satir(C).note);
  await hucre("D2", "tarih, tutar ve yazım anı değişmez; bakiye 599,60 (DEĞİŞMEZ)", [once.date, once.amount, once.yazim, 599.6], async () => { const s = satir(C); return [s.date, s.amount, s.yazim, await x.bakiye(C)]; });
  // Çekin kendi açıklaması satırın sonunda kalır.
  const E = await x.cari("Notlu Çek"); const n = await cek(E, { note: "teslimatta alındı" }); const ilk = satir(E).note; await x.ok("çek düzelt", duzelt(n, "AK-901", { note: "teslimatta alındı" }));
  await hucre("D3", "açıklamalı çekte yalnız no ve vade değişir", ilk.replace("Çek alındı · Akbank", "Çek alındı · No AK-901 · Akbank").replace("17.02.2027", "19.02.2027"), () => satir(E).note);
  // Faturaya bağlı çek: 'Bu Faturayı Kapatanlar' da yeni yazıyı gösterir.
  const F = await x.cari("Faturalı Çek"), fid = kimlik(await x.fatura("sale", F, "2026-12-01", [kalem(1000, { vatRate: 0 })])); const fq = await cek(F, { invoiceId: fid }); await x.ok("çek düzelt", duzelt(fq, "AK-902"));
  await hucre("D4", "faturanın 'Bu Faturayı Kapatanlar'ında vade 19.02.2027, eski vade yok", [true, false], async () => { const s = JSON.stringify(await x.faturaOku(fid)); return [s.includes("vade 19.02.2027"), s.includes("vade 17.02.2027")]; });
  // Taksite sayılan çek: kart hareketinin yazısı.
  const K = await x.cari("Kartlı Çek"); const pr = await x.ok("kart", x.api.post(`${W}/plans`, { name: "Halı Kartı", refNo: "", registeredOn: "2026-12-01", phone: "", total: "1200", note: "", accountId: K, mode: "auto", count: "3", firstDue: "2026-12-20", everyMonths: "1" })); const P = (pr.plan || pr).id;
  const kq = await cek(K, { accountId: K, planId: P }); await x.ok("çek düzelt", duzelt(kq, "AK-903"));
  await hucre("D5", "taksite sayılan çekte kart hareketinin yazısı da yenilenir", [true, false], () => { const s = x.store.all("SELECT note FROM plan_entries WHERE plan_id = ?", P).map(r => r.note).join("|"); return [s.includes("19.02.2027"), s.includes("17.02.2027")]; });
  const V = await x.cari("Tedarikçi Çeki", "supplier"); const vq = await cek(V, { direction: "out" }); const vi = satir(V).note; await x.ok("çek düzelt", duzelt(vq, "AK-904"));
  await hucre("D6", "verilen çekte de aynı", vi.replace(/ · Akbank/, " · No AK-904 · Akbank").replace("17.02.2027", "19.02.2027"), () => satir(V).note);
  await hucre("D7", "Mutabakat yeşil (DEĞİŞMEZ)", [true, true], () => x.denk());
});

// E) G7 — iade kaydını düzeltmek (S-255-11 = A). Borç 900 − iade 300 − tahsilat 150 = 450.
await B("E", async tut => {
  const x = await ac("2026-12-23"); tut(x);
  const kapsayan = async (C, tutar, n, ilk, gun) => { const r = await x.ok("kart", x.api.post(`${W}/plans`, { name: "Halı Kartı", refNo: "", registeredOn: gun, phone: "", total: String(tutar), note: "", accountId: C, mode: "auto", count: String(n), firstDue: ilk, everyMonths: "1", coversBalance: true })); return (r.plan || r).id; };
  const u = await x.ok("ürün", x.api.post(`${W}/stock`, { kind: "product", code: "HL-1", name: "Halı", unit: "Adet", unitPrice: "200", salePrice: "300", openingQty: "90", openingDate: "2026-08-02" })), U = (u.item || u).id;
  const hareket = async b => { const once = new Set(x.store.all("SELECT id FROM stock_moves WHERE item_id = ?", U).map(r => r.id)); await x.ok("hareket", x.api.post(`${W}/stock/${U}/moves`, b)); return x.store.all("SELECT id FROM stock_moves WHERE item_id = ?", U).find(r => !once.has(r.id)).id; };
  const iadeGovde = (C, ek = {}) => ({ kind: "in", reason: "return", qty: "1", unitPrice: "300", date: "2026-08-29", note: "Bir halı geri geldi", pay: "account", accountId: C, ...ek });
  const stokKur = async ad => { const C = await x.cari(ad); await hareket({ kind: "out", qty: "3", unitPrice: "300", date: "2026-08-15", note: "Veresiye", pay: "account", accountId: C }); const P = await kapsayan(C, 900, 3, "2026-09-16", "2026-08-16"); const m = await hareket(iadeGovde(C)); await x.ok("tahsilat", x.api.post(`${W}/plans/${P}/entries`, { kind: "in", amount: "150", date: "2026-09-18", method: "cash", cashForce: true })); return { C, P, m }; };
  const HAL = ["16.09 300/150", "16.11 300/300"];
  const s = await stokKur("Halı Müşterisi"); const s0 = kalanlar(await kart(x, s.P));
  await x.ok("iadeyi düzelt", x.api.put(`${W}/stock/${U}/moves/${s.m}`, iadeGovde(s.C, { note: "Bir halı geri geldi (mavi)" })));
  // Bugün: 16.09 300/150 · 16.10 150/150 · 16.11 150/150.
  await hucre("E1", "stoktan iadenin yalnız açıklaması: taksitler önceki gibi", [HAL, HAL], async () => [s0, kalanlar(await kart(x, s.P))]);
  await hucre("E2", "bakiye 450 (DEĞİŞMEZ)", 450, () => x.bakiye(s.C));
  // Miktar değişti: 2 adet iade → borç 900 − 600 − 150 = 150; bugünkü kural sürer (yalnız toplam sınanır).
  const t = await stokKur("Miktar Değişen"); await x.ok("iadeyi düzelt", x.api.put(`${W}/stock/${U}/moves/${t.m}`, iadeGovde(t.C, { qty: "2" })));
  await hucre("E3", "miktar 2 olunca yeniden kesilir: bakiye 150, kartta kalan toplam 150 (DEĞİŞMEZ)", [150, 150], async () => [await x.bakiye(t.C), tl((await kart(x, t.P)).items.reduce((a, i) => a + Number(i.remaining), 0))]);
  // İade FATURASI: satış 900 (3 × 300, 15.08), Mevcut Borç kartı 3 × 300 (16.09'dan), 29.08 iade 1 → 16.10 · 16.11; 18.09'da 150.
  const faturali = async (ad, iadeEk = {}) => { const C = await x.cari(ad); const F = kimlik(await x.fatura("sale", C, "2026-08-15", [{ name: "Halı", unit: "Adet", qty: "3", unitPrice: "300", discountRate: "0", vatRate: "0" }], { payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-09-14" } })); const P = await kapsayan(C, 900, 3, "2026-09-16", "2026-08-16"); const v = await fat(x, F);
    const I = kimlik(await x.fatura("sale_return", C, "2026-08-29", [{ name: "Halı", unit: "Adet", qty: "1", unitPrice: "300", discountRate: "0", vatRate: "0", originLineId: v.lines[0].id }], { scenario: "sale_return", originalId: F, ...iadeEk })); await x.ok("tahsilat", x.api.post(`${W}/plans/${P}/entries`, { kind: "in", amount: "150", date: "2026-09-18", method: "cash", cashForce: true })); return { C, F, P, I }; };
  const a = await faturali("İade Faturası"); const a0 = kalanlar(await kart(x, a.P)); await x.ok("iade faturasını düzelt", duzenle(x, a.I, govde(await fat(x, a.I), { note: "Açıklama düzeltildi" })));
  const HALF = ["16.10 300/150", "16.11 300/300"];
  // Bugün: 16.09 150 (ödendi) · 16.10 150 · 16.11 300.
  await hucre("E4", "iade faturasının yalnız açıklaması: taksitler önceki gibi", [HALF, HALF], async () => [a0, kalanlar(await kart(x, a.P))]);
  await hucre("E5", "bakiye 450; Mutabakat yeşil (DEĞİŞMEZ)", [450, true, true], async () => [await x.bakiye(a.C), ...(await x.denk())]);
  // Miktarı değişen iade faturası (fiyat satıştan gelir, değiştirilemez): 2 halı → borç 900 − 600 − 150 = 150.
  const c = await faturali("Miktarı Değişen"); { const y = govde(await fat(x, c.I)); y.lines[0].qty = "2"; await x.ok("iade faturasını düzelt", duzenle(x, c.I, y)); }
  await hucre("E6", "iade miktarı 2 olunca yeniden kesilir: bakiye 150, kartta kalan 150 (DEĞİŞMEZ)", [150, 150], async () => [await x.bakiye(c.C), tl((await kart(x, c.P)).items.reduce((q, i) => q + Number(i.remaining), 0))]);
});

// F) G8 — Banka › Genel Bakış ve Anlık Durum. POS 1.840,00 × %3,40 = 62,56; net 1.777,44; valör 1 iş günü (10.11 Salı → 11.11 Çarşamba).
await B("F", async tut => {
  const x = await ac("2026-11-10"); tut(x);
  const hesap = async (bankName, name, openingBalance, ek = {}) => { const h = await x.ok("hesap", x.api.post(`${BNK}/accounts`, { bankName, name, kind: "demand", currency: "TRY", opening: { date: "2026-11-03", amount: openingBalance, confirmed: true }, ...ek })); return (h.account || h).id; };
  const H = await hesap("Halkbank", "Ana Hesap", "7300", { usePos: true }), H2 = await hesap("Vakıfbank", "İkinci Hesap", "150");
  await x.ok("POS Kullan", x.api.put(`${BNK}/accounts/${H}`, { usePos: true }));
  const p = await x.ok("POS", x.api.post(`${BNK}/pos`, { name: "Halk POS", bankAccountId: H, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 1, installmentPayout: "first_valor", provisionDays: 0, refundCommission: "none", merchantNo: "998877", terminalNo: "T9", validFrom: "2026-10-01", rates: [{ installments: 1, rate: "3,4" }, { installments: 3, rate: "3,5" }] })), POS = (p.pos || p).id;
  const C = await x.cari("Menekşe Kırtasiye"); await x.kayit(C, "debt", 5000, "2026-11-10");
  await x.kayit(C, "in", 1840, "2026-11-10", { method: "card", posId: POS, posInstallments: 1 });
  const akis = async () => { const f = (await x.ok("özet", x.api.get(`${BNK}/summary`))).flows.today; return [f.inMinor, f.outMinor, f.transferInMinor, f.transferOutMinor].map(v => v / 100); };
  const anlik = async () => { const o = await x.ok("Anlık Durum", x.api.get(`${W}/overview`)); const b = (o.cash?.bank || o.bank || {}).today || {}; return JSON.stringify(b); };
  x.git("2026-11-11"); await x.ok("valör", x.api.post(`${BNK}/settle`, {}));
  await hucre("F1", "valör günü: Giriş 0 · Çıkış 0 · Transfer Giriş 1.777,44 · Transfer Çıkış 0 (bugün 0 / 62,56 / 1.777,44 / −62,56)", [0, 0, 1777.44, 0], akis);
  await x.ok("transfer", x.api.post(`${BNK}/transfers`, { type: "transfer", accountId: H, counterAccountId: H2, toAccountId: H2, amount: "500", fee: "12,60", feeAmount: "12,60", date: "2026-11-11" }));
  await hucre("F2", "+ transfer 500, ücret 12,60: 0 / 12,60 / 2.277,44 / 500", [0, 12.6, 2277.44, 500], akis);
  await hucre("F3", "Anlık Durum'un Banka kutusunda eksi Transfer Çıkış ve 62,56 / 75,16 yok", [false, false, false], async () => { const t = await anlik(); return [/-\d/.test(t), t.includes("6256") || t.includes("62.56"), t.includes("7516") || t.includes("75.16")]; });
  // DEĞİŞMEZ (plan §8.4): düzeltilen banka fişi ters kaydıyla birlikte sayılır. Faiz 330 → 345: Giriş +330 +345, Çıkış +330 → 675 / 342,60.
  await hucre("F4", "düzeltilen faiz fişinin farkı: Giriş +675, Çıkış +330 (DEĞİŞMEZ)", [675, 330], async () => { const o = await akis(); const g = { type: "interest_in", accountId: H, amount: "330", stoppageRate: "0", date: "2026-11-11" }; const v = await x.ok("faiz", x.api.post(`${BNK}/vouchers`, g)); await x.ok("Düzelt", x.api.post(`${BNK}/events/${v.id || v.event?.id}/correct`, { ...g, amount: "345", reason: "tutar" })); const s = await akis(); return [tl(s[0] - o[0]), tl(s[1] - o[1])]; });
  // Taksitli POS: 300 × %3,5 = 10,50; ilk ödeme 100 − 3,50 = 96,50 (12.11 satışı → 13.11 Cuma).
  x.git("2026-11-12"); await x.kayit(C, "in", 300, "2026-11-12", { method: "card", posId: POS, posInstallments: 3 }); x.git("2026-11-13"); await x.ok("valör", x.api.post(`${BNK}/settle`, {}));
  await hucre("F5", "3 taksitli POS'un ilk geçiş günü: 0 / 0 / 96,50 / 0", [0, 0, 96.5, 0], akis);
  await hucre("F6", "Ana Hesap bakiyesi 7.300 + 1.777,44 − 512,60 + 345 + 96,50 = 9.006,34 (DEĞİŞMEZ)", 9006.34, async () => { const h = await x.ok("hesap", x.api.get(`${BNK}/accounts/${H}`)); return (h.balanceMinor ?? h.account?.balanceMinor) / 100; });
});
process.exit(D.bitir());
