// 2.5.3 P4b — Devirli Açık Faturalar, Stok, cari silme: DEVİRLİ = DEVİRSİZ (docs/devir/2.5.3-DEVAM/p4b-istem.txt; iş listesi 2.5.2 B 214, B 208 (sütun), B 209, B 227 ölçümü).
//   B 214: Açık Faturalar'ın 'Fatura Tutarı' sütunu K'de kısmen ödenmiş faturada (ve kısmen tükenmiş iadede) belgenin ÖZGÜN tutarı (arşivden; lib/devir/open-items.mjs withOriginalPayables).
//   B 208: Stok Hareket Özeti (Rapor Merkezi) ve Stok Değerleme (ayrıntılı okuma ucu) devrin stok açılışını 'Dönem Başı' (DBS) sütununda gösterir (toplam, dönem sonu, maliyet DEĞİŞMEZ).
//   B 209: devredilen yılda YALNIZ iptal edilmiş faturası olan cari yeni yılda devirsizdeki gibi silinemez (409 account-has-movements; veri tabanında silinmez).
//   B 227: Cari Listesi Borç / Alacak — yalnız ÖLÇÜLÜR (günlüğe; kodlanmadı — rapor 'KULLANICIYA SORULMALI').
// KÂHİN (ders 5 / 40): programın DEVİRSİZ dosyası (aynı veri, aynı kod, Dönem Kilidi K) + elle yazılmış sayılar. Veri programın API'sinden (ders 17); devir programın KENDİ takaslı devriyle;
// saat sahte (ders 13 — 05.01.2027). Bakiye, gecikmiş borç ve Mutabakat iki dosyada AYNI (değişmediği gösterilir).
// TABANDA BEKLENEN KIRMIZI (t253-taban): Fatura Tutarı K1 devirli 300 ↔ devirsiz 800, TOPLAM Alacak Fatura Tutarı devirli ≠ devirsiz; Stok Özeti Dönem Başı devirli 0 ↔ 7; değerleme dbsMinor
// devirli 0 ↔ 70.000; iptalli cari silme devirli 200 ↔ devirsiz 409.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · Fatura Tutarı'nı kalemin tutarından (devredilen açık) okuyan kod: K1 300 (beklenen 800), T1 450 (700), M3 iadesi 70 (120) — kırmızı.
//   · Fatura Tutarı'nı Kalan + K SONRASI ödemelerden kuran kod: K2 400 + 200 = 600 (doğru olurdu) AMA K1'de K ÖNCESİ 500 görünmez → 300 — kırmızı.
//   · Özgün tutarı yalnız satış faturasına uygulayan kod: T1 (alış) 450 ve M3 (iade satırı yolu) 70 kalır — kırmızı.
//   · Kalan'ı da özgün tutara çeken kod: K1 Kalan 800 olur (beklenen 300), özet Açık Alacak değişir — kırmızı.
//   · K'den sonra tamamen ödenen faturayı (K3) listeleyen kod: devirsizde satır yok — kırmızı.
//   · Stok devir açılışını her tarihte Dönem Başı sayan kod: 'Tüm Zamanlar' (başlangıçsız) aralığında devirsizde Dönem Başı 0 — burada yalnız 'Bu Yıl' denenir (BİLİNEN SINIR: başlangıçsız
//     aralıkta iki dosya zaten aynı olamaz — devirsizde 2026 hareketleri giriş / çıkıştır).
//   · Eksi stoklu ürünün devir açılışını (çıkış yönlü) Dönem Başı'na almayan kod: N Dönem Başı −3 beklenir (devirsiz), Çıkış 0 — kırmızı.
//   · Değerlemede devir açılışını DBS'ye alıp TOPLAMLARI da (ayrıntısız okuma) değiştiren kod: Gelir Tablosu stok-153 farkı (smm.differenceMinor) devirli ≠ devirsiz olur — kırmızı.
//   · Cari silmede arşivi okumayan kod: Q devirli 200 — kırmızı; arşivde hareketsiz yeni cariyi (R) de reddeden kod: R devirsizde 200 — kırmızı.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { NOW, boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const tracked = [];
after(async () => {
  for (const side of tracked) await side.server.app.close().catch(() => {});
  for (const side of tracked) if (side.server.root) removeTestDir(side.server.root);
});
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const pesin = { cash: [{ amount: 240, method: "cash" }], cheques: [], endorse: [], rest: "none" };
const DAY = "2027-01-05";

/** Veri (2026; aynı kod iki dosyada): kısmen ödenmiş / tam açık / K'den sonra ödenen satışlar, kısmen ödenmiş alış, kısmen tükenmiş iade, iptalli cari, hareketsiz cari, stok (artı ve eksi). */
async function veri(api) {
  const ids = {};
  const post = (label, url, body) => must(label, api.post(url, body));
  await post("kasa", "/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" });
  const cari = async (name, type) => (await post(name, "/api/workspace/accounts", { name, type })).id;
  ids.K1 = await cari("Kısmi Müşteri", "customer");
  ids.K2 = await cari("Açık Müşteri", "customer");
  ids.K3 = await cari("Sonra Ödeyen Müşteri", "customer");
  ids.T1 = await cari("Kısmi Tedarikçi", "supplier");
  ids.M3 = await cari("İadeli Müşteri", "customer");
  ids.Q = await cari("İptalli Cari", "customer");
  ids.R = await cari("Hareketsiz Cari", "customer");
  const fatura = (kind, accountId, issueDate, dueDate, amount, number) =>
    post(`${kind} ${amount}`, "/api/workspace/invoices", { kind, ...(number ? { number } : {}), accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...open, dueDate }, force: true, cashForce: true });
  // Satış serisi tarih sırasıyla yazılır (numara ↔ tarih sırası — 'chronology').
  // Q: tek işi iptal edilmiş fatura (01.11).
  const iptal = await fatura("sale", ids.Q, "2026-11-01", "2026-11-30", 100);
  await post("Q iptal", `/api/workspace/invoices/${iptal.id}/cancel`, { reason: "P4b deneme", cashForce: true });
  // K1: 800 (vade 10.12), K'den önce 500 tahsil (bağsız → en eski vadeli fatura) → Kalan 300.
  await fatura("sale", ids.K1, "2026-11-20", "2026-12-10", 800);
  await post("K1 tahsilat 500", `/api/workspace/accounts/${ids.K1}/entries`, { kind: "in", amount: "500", date: "2026-12-05", method: "cash", cashForce: true });
  // T1: alış 700 (vade 22.12), K'den önce 250 ödendi → Kalan 450 (Borç (Alış)).
  await fatura("purchase", ids.T1, "2026-12-02", "2026-12-22", 700, "ALS-P4B-1");
  await post("T1 ödeme 250", `/api/workspace/accounts/${ids.T1}/entries`, { kind: "out", amount: "250", date: "2026-12-08", method: "cash", cashForce: true });
  // M3 (dk-son f'in M3'ü): peşin satış 240 (06.12) → açık satıştan iade 120 (16.12) + açık satış 50 (18.12, vade 20.12) → iade Kalan 70 (devirde iade cari satırı kalemi — 'line' yolu).
  const satis = await post("M3 peşin satış", "/api/workspace/invoices", { kind: "sale", accountId: ids.M3, issueDate: "2026-12-06", lines: [{ name: "Parça", qty: 2, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: pesin, force: true, cashForce: true });
  // K2: 600 tam açık (vade 28.12); K'den sonra 200 → Kalan 400.
  await fatura("sale", ids.K2, "2026-12-12", "2026-12-28", 600);
  // K3: 1.000 açık (vade 15.01.2027); K'den sonra tamamı ödenir → listede yok.
  await fatura("sale", ids.K3, "2026-12-15", "2027-01-15", 1000);
  const det = await must("det", api.get(`/api/workspace/invoices/${satis.id}`));
  await post("M3 iade", "/api/workspace/invoices", { kind: "sale_return", originalId: satis.id, issueDate: "2026-12-16", lines: [{ originLineId: det.lines[0].id, qty: 1 }], payment: open, force: true, cashForce: true });
  await fatura("sale", ids.M3, "2026-12-18", "2026-12-20", 50);
  // Stok: U (10 alış @100 Haziran, 3 çıkış Temmuz → K'de 7); N (1 alış @50, 4 çıkış → K'de −3). Ocak: U 2 alış @130.
  const urun = async name => (await post(name, "/api/workspace/stock", { name, unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" })).id;
  ids.U = await urun("P4b Ürün Artı");
  ids.N = await urun("P4b Ürün Eksi");
  const hareket = (item, body) => post(`stok ${body.kind}`, `/api/workspace/stock/${item}/moves`, { note: "p4b", ...body });
  await hareket(ids.U, { kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01", pay: "cash", cashForce: true });
  await hareket(ids.U, { kind: "out", qty: "3", date: "2026-07-01", pay: "none" });
  await hareket(ids.N, { kind: "in", qty: "1", unitPrice: "50", date: "2026-06-02", pay: "cash", cashForce: true });
  await hareket(ids.N, { kind: "out", qty: "4", date: "2026-07-02", pay: "none", force: true, allowNegative: true });
  await post("KDV Aralık", "/api/workspace/tax/vat-offset", { month: "2026-12" });
  return ids;
}
/** K sonrası (iki dosyada aynı): K2 tahsilat 200, K3 tahsilat 1.000, U alış 2 @130. */
async function sonra(api, ids) {
  const post = (label, url, body) => must(label, api.post(url, body));
  await post("K2 200", `/api/workspace/accounts/${ids.K2}/entries`, { kind: "in", amount: "200", date: "2027-01-03", method: "cash", cashForce: true });
  await post("K3 1000", `/api/workspace/accounts/${ids.K3}/entries`, { kind: "in", amount: "1000", date: "2027-01-04", method: "cash", cashForce: true });
  await post("U Ocak", `/api/workspace/stock/${ids.U}/moves`, { note: "p4b", kind: "in", qty: "2", unitPrice: "130", date: "2027-01-03", pay: "cash", cashForce: true });
}
async function oku(side, ids) {
  const api = side.api;
  const name = new Map(Object.entries(ids).map(([key, id]) => [id, key]));
  const af = await must("Açık Faturalar", api.get("/api/workspace/report-center/acik-faturalar"));
  // Vade | Taraf | Cari | Fatura Tarihi | Fatura Tutarı | Kalan | Dilim (Fatura No hariç — iade belge numarası iki dosyada aynı seriden; sıralı karşılaştırma).
  const satir = af.rows.map(row => [row[0], row[2], row[3], row[4], row[5], row[6], row[8]].join(" | ")).sort();
  // TOPLAM satırları (yanıtın footers alanı — ekran, PDF ve Excel aynı diziyi yazar).
  const footer = (af.footers || []).map(row => row.join(" | "));
  const kart = {};
  for (const key of ["K1", "K2", "K3", "T1", "M3", "Q", "R"]) {
    const card = await must("kart", api.get(`/api/workspace/accounts/${ids[key]}`));
    kart[key] = [Math.round(Number(card.totals?.balance) * 100), Math.round(Number(card.totals?.overdueDebt) * 100)];
  }
  const liste = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all"));
  const cariListesi = Object.fromEntries(liste.accounts.filter(row => name.has(row.id)).map(row => [name.get(row.id), [row.debit, row.credit, row.balance]]));
  const ozet = await must("Stok Özeti", api.get("/api/workspace/report-center/stok-ozet"));
  const stok = ozet.rows.filter(row => String(row[1]).startsWith("P4b ")).map(row => [row[1], row[4], row[5], row[6], row[7]].join(" | ")).sort();
  const deger = await must("Stok Değerleme", api.get(`/api/workspace/financial-statements/stock-valuation?date=${DAY}`));
  const urunler = Object.fromEntries((deger.products || []).filter(row => name.has(row.id)).map(row => [name.get(row.id), { dbsQty: row.dbsQty, dbsMinor: row.dbsMinor, openingQty: row.openingQty, openingMinor: row.openingMinor, purchaseQty: row.purchaseQty, purchaseMinor: row.purchaseMinor, qty: row.qty, valueMinor: row.valueMinor, unitCost: row.unitCost }]));
  const gelir = await must("Gelir Tablosu", api.get("/api/workspace/financial-statements/income-statement"));
  const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  return {
    acikFaturalar: { satir, ozet: af.summary, footer },
    kart,
    cariListesi,
    stokOzeti: stok,
    degerleme: { urunler, toplam: deger.totals },
    gelirSmm: gelir.smm ? { minor: gelir.smm.minor, differenceMinor: gelir.smm.differenceMinor, dssMinor: gelir.smm.dssMinor } : null,
    mutabakat: (integ.checks || []).filter(check => check.ok === false).map(check => check.code),
  };
}
/** Cari silme yanıtı (durum + kod) ve veri tabanındaki silinme izi. */
async function sil(side, id) {
  const res = await side.api.del(`/api/workspace/accounts/${id}`);
  const row = side.server.app.store.get("SELECT deleted_at AS deletedAt FROM accounts WHERE id = ?", id);
  return { status: res.status, code: res.data?.code || res.data?.extra?.code || "", silindi: Boolean(row?.deletedAt) };
}

const result = {};
async function kur(option) {
  if (result[option]) return result[option];
  let side = await boot({ now: NOW });
  tracked.push(side);
  const ids = await veri(side.api);
  if (option === "devirsiz") {
    await must("Dönem Kilidi K", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  } else {
    const { job } = await takas(side.api, { option });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job).slice(0, 800));
    side = await restart(side, { now: NOW });
    tracked.push(side);
  }
  await sonra(side.api, ids);
  const okunan = await oku(side, ids);
  const silme = { Q: await sil(side, ids.Q), R: await sil(side, ids.R) };
  result[option] = { ...okunan, silme };
  console.log(`P4B ${option} ${JSON.stringify({ tz: process.env.TZ || "", ...result[option] })}`);
  return result[option];
}

// Elle yazılmış beklentiler (05.01.2027; kâhin): devirsiz Açık Faturalar.
const BEKLENEN_AF = [
  "10.12.2026 | Alacak (Satış) | Kısmi Müşteri | 20.11.2026 | 800,00 TL | 300,00 TL | 1–30 Gün",
  "28.12.2026 | Alacak (Satış) | Açık Müşteri | 12.12.2026 | 600,00 TL | 400,00 TL | 1–30 Gün",
  "22.12.2026 | Borç (Alış) | Kısmi Tedarikçi | 02.12.2026 | 700,00 TL | 450,00 TL | 1–30 Gün",
  "16.12.2026 | Borç (Satıştan İade) | İadeli Müşteri | 16.12.2026 | 120,00 TL | 70,00 TL | 1–30 Gün",
].sort();

// Stok Hareket Özeti 'Bu Yıl' (Ürün | Dönem Başı | Giriş | Çıkış | Dönem Sonu): U 7 + 2 = 9; N −3 (eksi devir).
const STOK_OZETI = ["P4b Ürün Artı | 7 | 2 | 0 | 9", "P4b Ürün Eksi | -3 | 0 | 0 | -3"];

describe("P4b — devirli dosyada Açık Faturalar (Fatura Tutarı), Stok (Dönem Başı) ve cari silme devirsizle AYNI", () => {
  it("devirsiz eş (kâhin sayıları): Açık Faturalar dört satır, Açık Alacak 700 / Açık Borç 520; stok Dönem Başı U 7 / N −3; Q silinmez, R silinir", async () => {
    const d = await kur("devirsiz");
    assert.deepEqual(d.acikFaturalar.satir, BEKLENEN_AF);
    assert.deepEqual(d.acikFaturalar.ozet, [["Açık Alacak", "700,00 TL"], ["Açık Borç", "520,00 TL"]]);
    // TOPLAM satırları (Fatura Tutarı | Kalan): Alacak 800 + 600 = 1.400 | 300 + 400 = 700; Borç 700 + 120 = 820 | 450 + 70 = 520; Net 180.
    assert.deepEqual(d.acikFaturalar.footer, [" |  | TOPLAM Alacak |  |  | 1.400,00 TL | 700,00 TL |  | ", " |  | TOPLAM Borç |  |  | 820,00 TL | 520,00 TL |  | ", " |  | Net (Alacak Fazlası) |  |  |  | 180,00 TL |  | "]);
    assert.deepEqual(d.stokOzeti, STOK_OZETI);
    assert.deepEqual([d.silme.Q.status, d.silme.Q.code, d.silme.Q.silindi], [409, "account-has-movements", false]);
    assert.deepEqual([d.silme.R.status, d.silme.R.silindi], [200, true]);
    assert.deepEqual(d.mutabakat, []);
  });
  it("borc-alacak devri: Açık Faturalar (Fatura Tutarı özgün, TOPLAM satırları), Stok Özeti, Stok Değerleme sütunları, silme yanıtı devirli = devirsiz; bakiye / gecikmiş / Mutabakat / Gelir Tablosu maliyeti aynı", async () => {
    const d = await kur("devirsiz");
    const v = await kur("borc-alacak");
    assert.deepEqual(v.acikFaturalar.satir, d.acikFaturalar.satir, "Açık Faturalar satırları (Fatura Tutarı dahil)");
    assert.deepEqual(v.acikFaturalar.ozet, d.acikFaturalar.ozet, "özet");
    assert.deepEqual(v.acikFaturalar.footer, d.acikFaturalar.footer, "TOPLAM satırları");
    assert.deepEqual(v.kart, d.kart, "bakiye / gecikmiş");
    assert.deepEqual(v.stokOzeti, d.stokOzeti, "Stok Hareket Özeti (Dönem Başı / Giriş / Çıkış / Dönem Sonu)");
    assert.deepEqual(v.degerleme.urunler, d.degerleme.urunler, "Stok Değerleme ürün sütunları");
    for (const key of ["dbsMinor", "openingMinor", "purchaseMinor", "returnMinor", "dssMinor", "smmStockMinor"]) assert.equal(v.degerleme.toplam[key], d.degerleme.toplam[key], `değerleme toplamı ${key}`);
    assert.deepEqual(v.gelirSmm, d.gelirSmm, "Gelir Tablosu satışların maliyeti ve stok-153 farkı");
    assert.deepEqual(v.silme, d.silme, "cari silme yanıtı (durum, kod, veri tabanı)");
    assert.deepEqual(v.mutabakat, []);
  });
  it("sadece-bakiye devri: Açık Faturalar ve Stok sütunları devirli = devirsiz; Cari Listesi Borç / Alacak yalnız ölçülür (günlükte)", async () => {
    const d = await kur("devirsiz");
    const v = await kur("sadece-bakiye");
    assert.deepEqual([v.acikFaturalar.satir, v.acikFaturalar.ozet, v.acikFaturalar.footer], [d.acikFaturalar.satir, d.acikFaturalar.ozet, d.acikFaturalar.footer]);
    assert.deepEqual(v.kart, d.kart);
    assert.deepEqual(v.stokOzeti, d.stokOzeti);
    assert.deepEqual(v.degerleme.urunler, d.degerleme.urunler);
    assert.deepEqual(v.silme, d.silme);
    console.log(`P4B B227 ${JSON.stringify({ tz: process.env.TZ || "", devirsiz: d.cariListesi, borcAlacak: result["borc-alacak"]?.cariListesi, sadeceBakiye: v.cariListesi })}`);
  });
});
