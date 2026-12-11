// 2.5.2 birleşik düzeltme turu D — İş 3 (KTA-IADE kalanları; BM-KTAIADE-R (a)(c), KTA-IADE §23 BAŞ MİMAR 1 ve 3): devirli dosyada K'de AÇIK iade belgesi Rapor Merkezi › Açık Faturalar'da.
//   (a) rapor devrin açık iade kalemini de okur (returns: true) — alıştan iade 'Alacak (Alıştan İade)';
//   (c) K'de açık SATIŞTAN iade net satıra değil AYRI devir kalemine gider ("Devir: <no> Satıştan İade (<gün>)", alacak yönlü, ödeme rolü, vade asıl gün) — 'Borç (Satıştan İade)'.
// KABUL (DEVİRLİ = DEVİRSİZ; devirsiz eş = aynı veri + Dönem Kilidi 31.12): Açık Faturalar satırları (Vade, Taraf, Cari, Fatura Tutarı, Kalan, Dilim) ve özet (Açık Alacak 190 / Açık Borç 120),
// carilerin bakiyesi / gecikmiş borcu / borç sırası kalemleri, Genel Bakış fatura özeti, Mutabakat — iki seçenek. Kâhin: devirsiz dosya (programın aynı verisi) + elle yazılmış sayılar.
// Aynı vadeli satırların SIRASI iki dosyada farklı olabilir (devirsiz önce kendi belgeleri, devirli devir kalemleri) — sayılar aynı; satırlar karşılaştırmada sıralanır (BİLİNEN SINIR, görünüm).
// (b) açık alıştan iadenin Alacak Yaşlandırma dilimi KODLANMADI (KULLANICIYA SORULMALI — rapor): yalnız cari toplamı iddia edilir, dilimler günlüğe yazılır.
// TABANDA BEKLENEN KIRMIZI (t252-s7-d): devirli Açık Faturalar boş (Açık Alacak 0 / Açık Borç 0); M'nin devir satırı net 'Devir — Alacak Toplamı'.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · yalnız (a) (rapor iadeyi okur) ama (c) yok: Açık Borç 0 (devirsiz 120) — kırmızı;
//   · (c) satıştan iadeyi 'debt' (yükümlülük) yönünde yazan kod: M bakiyesi −120 değil +120 / 'Alacak' tarafı — kırmızı;
//   · iadeyi K'de borç sırasında TÜKENMİŞ olsa da kalem yazan kod: ek veride (M'nin K'de açık 600'lük satışı; iade ona karşı tükenir) Açık Borç 120 çıkar, devirsiz 0 — kırmızı (ikinci veri bu yüzden);
//   · kalemin vadesini devir gününden (01.01) veren kod: Vade '16.12.2026' beklenir — kırmızı;
//   · net satırdan iadeyi düşmeyen kod (iki kez sayar): M bakiyesi −240 — kırmızı.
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

/** Veri (devir-ktaiade-c-iade-kalemi ile aynı): S1 / S2 alış 240 peşin → alıştan iade 120 açık; M satış 240 peşin → satıştan iade 120 açık. ek: M'nin K'de açık satışı 600 (vade 20.12). */
async function veri(api, { ek = false } = {}) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
  const cari = async (name, type) => (await must(name, api.post("/api/workspace/accounts", { name, type }))).id;
  ids.S1 = await cari("İade Tedarikçisi Bir", "supplier");
  ids.S2 = await cari("İade Tedarikçisi İki", "supplier");
  ids.M = await cari("İade Müşterisi", "customer");
  const belge = (kind, accountId, number) => must(kind, api.post("/api/workspace/invoices", { kind, number, accountId, issueDate: "2026-12-06", lines: [{ name: "Parça", qty: 2, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: pesin, force: true, cashForce: true }));
  const iade = async (kind, original) => {
    const det = await must("det", api.get(`/api/workspace/invoices/${original.id}`));
    return must("iade", api.post("/api/workspace/invoices", { kind, originalId: original.id, issueDate: "2026-12-16", lines: [{ originLineId: det.lines[0].id, qty: 1 }], payment: open, force: true, cashForce: true }));
  };
  const a1 = await belge("purchase", ids.S1, "ALS-BD-1");
  const a2 = await belge("purchase", ids.S2, "ALS-BD-2");
  const s1 = await belge("sale", ids.M);
  await iade("purchase_return", a1);
  await iade("purchase_return", a2);
  await iade("sale_return", s1);
  if (ek) await must("M açık satış", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.M, issueDate: "2026-12-18", lines: [{ name: "Ek", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { ...open, dueDate: "2026-12-20" }, force: true }));
  await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  return ids;
}
/** K sonrası: S2 geri ödemesi 50; ek veride M'nin Ocak tahsilatı 200. Sonra 05.01'de okunur. */
async function oku(side, ids, { ek = false } = {}) {
  const api = side.api;
  await must("S2 geri ödeme", api.post(`/api/workspace/accounts/${ids.S2}/entries`, { kind: "in", amount: "50", date: "2027-01-03", method: "cash", cashForce: true }));
  if (ek) await must("M Ocak tahsilatı", api.post(`/api/workspace/accounts/${ids.M}/entries`, { kind: "in", amount: "200", date: "2027-01-03", method: "cash", cashForce: true }));
  const af = await must("Açık Faturalar", api.get("/api/workspace/report-center/acik-faturalar"));
  // Fatura No (devirsiz / devirli seri sırası aynı veriyle aynı) karşılaştırmaya girer; satırlar sıralı (aynı vadeli satırların sırası BİLİNEN SINIR).
  const satir = af.rows.map(row => [row[0], row[1], row[2], row[3], row[5], row[6], row[8]].join(" | ")).sort();
  const ay = await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const ov = await must("Genel Bakış", api.get("/api/workspace/overview"));
  const kart = {};
  for (const key of ["S1", "S2", "M"]) {
    const card = await must("kart", api.get(`/api/workspace/accounts/${ids[key]}`));
    kart[key] = [Math.round(Number(card.totals?.balance ?? card.balance) * 100), Math.round(Number(card.totals?.overdueDebt) * 100)];
  }
  const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  return {
    satir,
    ozet: af.summary,
    kart,
    genelBakis: [ov.invoices?.openSale, ov.invoices?.overdueSale, ov.invoices?.openPurchase, ov.invoices?.overduePurchase],
    yaslandirmaToplam: Object.fromEntries(ay.rows.map(row => [row[0], row.at(-1)])),
    yaslandirmaDilim: ay.rows.map(row => [row[0], row[2], row[3]]),
    mutabakat: (integ.checks || []).filter(check => check.ok === false).map(check => check.code),
  };
}
async function devirsiz(opts) {
  const side = await boot({ now: NOW });
  tracked.push(side);
  const ids = await veri(side.api, opts);
  await must("Dönem Kilidi K", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  return oku(side, ids, opts);
}
async function devirli(opts, option) {
  const first = await boot({ now: NOW });
  tracked.push(first);
  const ids = await veri(first.api, opts);
  const { job } = await takas(first.api, { option });
  assert.equal(job.state, "done", JSON.stringify(job.nedenler || job).slice(0, 800));
  const side = await restart(first, { now: NOW });
  tracked.push(side);
  const kalem = side.server.app.store.all("SELECT kind, amount, note, due_date AS due, devir_role AS rol FROM account_entries WHERE account_id = ? AND devir_run <> '' ORDER BY id", ids.M).map(row => ({ ...row }));
  return { ...(await oku(side, ids, opts)), kalem };
}

// Elle yazılmış beklentiler (05.01.2027): S1 120 (iade 16.12, 20 gün), S2 120 − 50 = 70, M (müşteriye borcumuz) 120.
const BEKLENEN_SATIR = [
  "16.12.2026 | FIS2026000000002 | Alacak (Alıştan İade) | İade Tedarikçisi Bir | 120,00 TL | 120,00 TL | 1–30 Gün",
  "16.12.2026 | FIS2026000000003 | Alacak (Alıştan İade) | İade Tedarikçisi İki | 120,00 TL | 70,00 TL | 1–30 Gün",
  "16.12.2026 | IAD2026000000001 | Borç (Satıştan İade) | İade Müşterisi | 120,00 TL | 120,00 TL | 1–30 Gün",
].sort();

describe("KTA-IADE (a)(c) — devirli Açık Faturalar'da K'de açık iade belgeleri (alıştan + satıştan), devirli = devirsiz", () => {
  let esi;
  it("devirsiz eş: üç iade satırı, Açık Alacak 190 / Açık Borç 120; M bakiyesi −120, gecikmiş 0; Mutabakat yeşil", async () => {
    esi = await devirsiz();
    console.log(`BIRLESIK-D-KTAIADE devirsiz ${JSON.stringify({ tz: process.env.TZ || "", esi })}`);
    assert.deepEqual(esi.satir, BEKLENEN_SATIR);
    assert.deepEqual(esi.ozet, [["Açık Alacak", "190,00 TL"], ["Açık Borç", "120,00 TL"]]);
    assert.deepEqual(esi.kart, { S1: [12000, 12000], S2: [7000, 7000], M: [-12000, 0] });
    assert.deepEqual(esi.mutabakat, []);
  });
  for (const option of ["borc-alacak", "sadece-bakiye"]) {
    it(`${option}: M'nin satıştan iadesi ayrı devir kalemi (alacak yönlü 120, ödeme rolü, vade 16.12); Açık Faturalar, kart, Genel Bakış, Mutabakat devirli = devirsiz`, async () => {
      assert.ok(esi, "devirsiz eş önce");
      const { kalem, ...yeni } = await devirli({}, option);
      console.log(`BIRLESIK-D-KTAIADE devirli ${JSON.stringify({ tz: process.env.TZ || "", option, kalem, yeni })}`);
      const iade = kalem.filter(row => / İade \(/.test(row.note));
      assert.deepEqual(iade, [{ kind: "credit", amount: 120, note: "Devir: IAD2026000000001 Satıştan İade (16.12.2026)", due: "2026-12-16", rol: "odeme" }]);
      // Net satırdan düşüldü: M'nin devir satırlarının işaretli toplamı = K bakiyesi −120 (kalem dahil).
      assert.equal(kalem.reduce((sum, row) => sum + (row.kind === "debt" ? row.amount : -row.amount), 0), -120);
      const { yaslandirmaDilim: d1, ...a } = yeni;
      const { yaslandirmaDilim: d0, ...b } = esi;
      assert.deepEqual(a, b);
    });
  }
});

describe("KTA-IADE (c) — iade K'de borç sırasında TÜKENMİŞSE (M'nin K'de açık 600'lük satışı) ayrı kalem YAZILMAZ: devirli = devirsiz (DERS 59 ikinci veri)", () => {
  let esi;
  it("devirsiz eş: iade satırı yok; M satış Kalan 280 (600 − 120 − 200); Açık Alacak 470 / Açık Borç 0", async () => {
    esi = await devirsiz({ ek: true });
    assert.deepEqual(esi.ozet, [["Açık Alacak", "470,00 TL"], ["Açık Borç", "0,00 TL"]]);
    assert.equal(esi.satir.filter(row => row.includes("Satıştan İade")).length, 0);
    assert.deepEqual(esi.kart.M, [28000, 28000]);
  });
  it("borc-alacak: M'de iade kalemi yok; özet, iade satırları, kart, Genel Bakış, Mutabakat devirli = devirsiz (satışın Fatura Tutarı devredilen tutar — önceden bilinen sınır, Kalan aynı)", async () => {
    assert.ok(esi, "devirsiz eş önce");
    const { kalem, ...yeni } = await devirli({ ek: true }, "borc-alacak");
    assert.equal(kalem.filter(row => / İade \(/.test(row.note)).length, 0, JSON.stringify(kalem));
    const iadeler = rows => rows.filter(row => row.includes(" İade)"));
    assert.deepEqual(iadeler(yeni.satir), iadeler(esi.satir));
    const kalan = rows => rows.filter(row => row.includes("Alacak (Satış)")).map(row => { const c = row.split(" | "); return [c[0], c[3], c[5], c[6]].join(" | "); });
    assert.deepEqual(kalan(yeni.satir), kalan(esi.satir));
    assert.deepEqual([yeni.ozet, yeni.kart, yeni.genelBakis, yeni.yaslandirmaToplam, yeni.mutabakat], [esi.ozet, esi.kart, esi.genelBakis, esi.yaslandirmaToplam, esi.mutabakat]);
  });
});
