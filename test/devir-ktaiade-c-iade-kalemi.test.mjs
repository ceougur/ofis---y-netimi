// 2.5.2 KTA-IADE (c) — D4a TUR 14 İş 3 (BM-D5T3-1 (2) + BM-D4C3-1 (7); BAŞ MİMAR NETLEŞTİRMESİ (1)(2)): devirli dosyada K'de AÇIK İADE BELGESİ.
// (1) Devir planı açık alıştan iade belgesinin cari satırı kalemini belge numarası + türüyle yazar: "Devir: <belge no> Alıştan İade (<gg.aa.yyyy>)" (önceden "Devir: Cari Kalemi (…)").
// (2) lib/devir/open-items.mjs devirOpenInvoiceItems(…, { returns: true }) bu kalemi devirsiz invoices().openItems(…, { returns: true }) satırıyla AYNI verir: 'sale' tarafı (Açık Alacak —
//     'Alacak (Alıştan İade)'), isReturn, Kalan tek borç sırasının fatura durumu geçişinden (kalem − geri ödeme), vade / belge günü asıl gün. Varsayılan (returns verilmezse) AYNEN: Genel Bakış ve
//     Alacak Yaşlandırma iadeyi okumaz (devirsizde de okumaz) — Genel Bakış iki dosyada aynı.
// KÂHİN (ders 5): programın DEVİRSİZ dosyası (aynı veri, Dönem Kilidi K) + elle yazılmış sayılar. Veri programın API'sinden (ders 17); devir programın KENDİ takaslı devriyle; saat sahte (ders 13).
// TABANDA BEKLENEN KIRMIZI (t252-kta2-taban): kalemin açıklaması "Devir: Cari Kalemi (16.12.2026)"; returns seçeneği yok → devirli iade satırı 0 (devirsiz 1).
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · Yönü ters veren kod (alıştan iade 'purchase' — Açık Borç): S1 / S2 'sale' beklenir — kırmızı; aynı tutarlı (120) TERS yönlü veri (M: satıştan iade 120) devirlide 'sale' satırı VERMEMELİ.
//   · Kalanı kalemin tutarından (120) okuyan kod: S2'de Ocak geri ödemesi 50 → Kalan 70 beklenir (devirsiz 70) — kırmızı.
//   · Kalemi her zaman (returns verilmeden de) veren kod: Genel Bakış'ta Açık Alacak 120 / 70 olur (devirsiz 0) ve dv0 boş değil — kırmızı.
//   · Vadeyi devir gününden (01.01.2027) veren kod: vade 16.12.2026 / gün −20 beklenir — kırmızı.
// 2.5.2 birleşik tur D (3) — BEKLENTİ BİLEREK DEĞİŞTİ (BM-KTAIADE-R (a)(c)): Açık Faturalar raporu `returns: true` ile çağırır (test/birlesik-d-ktaiade-252.test.mjs); K'de açık SATIŞTAN
// iade (M) de ayrı devir kalemi: "Devir: <no> Satıştan İade (<gün>)", 'credit', rol ödeme, vade asıl gün — devirli açık iade satırı devirsizle AYNI ('purchase' — Açık Borç 120).
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, it } from "node:test";
import { NOW, boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const { devirOpenInvoiceItems } = await import(pathToFileURL(path.resolve("server/lib/devir/open-items.mjs")).href);
const DAY = "2027-01-05";
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const tracked = [];
after(async () => {
  for (const side of tracked) await side.server.app.close().catch(() => {});
  for (const side of tracked) if (side.server.root) removeTestDir(side.server.root);
});

async function veri(api) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
  const cari = async (name, type) => (await must(name, api.post("/api/workspace/accounts", { name, type }))).id;
  ids.S1 = await cari("İade Tedarikçisi Bir", "supplier");
  ids.S2 = await cari("İade Tedarikçisi İki", "supplier");
  ids.M = await cari("İade Müşterisi", "customer");
  const pesin = { cash: [{ amount: 240, method: "cash" }], cheques: [], endorse: [], rest: "none" };
  const belge = async (kind, accountId, number) => must(kind, api.post("/api/workspace/invoices", { kind, number, accountId, issueDate: "2026-12-06", lines: [{ name: "Parça", qty: 2, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: pesin, force: true, cashForce: true }));
  const iade = async (kind, original) => {
    const det = await must("det", api.get(`/api/workspace/invoices/${original.id}`));
    return must("iade", api.post("/api/workspace/invoices", { kind, originalId: original.id, issueDate: "2026-12-16", lines: [{ originLineId: det.lines[0].id, qty: 1 }], payment: open, force: true, cashForce: true }));
  };
  // Alış 240 peşin (06.12) → alıştan iade 120 açık (16.12): S1, S2. Satış 240 peşin → satıştan iade 120 açık: M (aynı tutar, ters yön — ders 59).
  const a1 = await belge("purchase", ids.S1, "ALS-KTAIADE-C1");
  const a2 = await belge("purchase", ids.S2, "ALS-KTAIADE-C2");
  const s1 = await belge("sale", ids.M);
  ids.r1 = (await iade("purchase_return", a1)).id;
  ids.r2 = (await iade("purchase_return", a2)).id;
  ids.rM = (await iade("sale_return", s1)).id;
  for (const key of ["r1", "r2", "rM"]) ids[`${key}No`] = (await must("iade", api.get(`/api/workspace/invoices/${ids[key]}`))).number;
  await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  return ids;
}
// K sonrası (devirsizde kilitten sonra, devirlide devirden sonra): S2'nin Ocak geri ödemesi 50 (bağsız).
const sonra = (api, ids) => must("S2 geri ödeme", api.post(`/api/workspace/accounts/${ids.S2}/entries`, { kind: "in", amount: "50", date: "2027-01-03", method: "cash", cashForce: true }));
const shape = item => ({ number: item.number, side: item.side, isReturn: Boolean(item.isReturn), accountId: item.accountId, dueDate: item.dueDate, issueDate: item.issueDate, payable: item.payable, open: item.open, days: item.days });

describe("KTA-IADE (c) — D4a TUR 14 İş 3: devirli dosyada K'de açık iade belgesi (devir kalemi açıklaması + açık iade satırı, devirli = devirsiz)", () => {
  const r = {};
  let ids;
  before(async () => {
    const a = await boot({ now: NOW });
    tracked.push(a);
    ids = await veri(a.api);
    await must("Dönem Kilidi K", a.api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    await sonra(a.api, ids);
    r.devirsiz = a;
    let b = await boot({ now: NOW });
    tracked.push(b);
    const idsB = await veri(b.api);
    const { job } = await takas(b.api);
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job).slice(0, 800));
    b = await restart(b, { now: NOW });
    tracked.push(b);
    await sonra(b.api, idsB);
    r.devirli = b;
    r.idsB = idsB;
  });

  it("devir planı açık alıştan ve satıştan iade kalemini belge numarası + türüyle yazar (tutar 120, rol ödeme, vade asıl gün)", async () => {
    const store = r.devirli.server.app.store;
    const kalem = store.all("SELECT account_id AS cari, kind, amount, note, due_date AS due, devir_role AS rol FROM account_entries WHERE id LIKE 'devir-____-kalem-line:%' ORDER BY note").map(row => ({ ...row }));
    console.log(`KTAIADE-C-KALEM ${JSON.stringify({ tz: process.env.TZ || "", kalem })}`);
    assert.deepEqual(kalem, [
      { cari: r.idsB.S1, kind: "debt", amount: 120, note: `Devir: ${r.idsB.r1No} Alıştan İade (16.12.2026)`, due: "2026-12-16", rol: "odeme" },
      { cari: r.idsB.S2, kind: "debt", amount: 120, note: `Devir: ${r.idsB.r2No} Alıştan İade (16.12.2026)`, due: "2026-12-16", rol: "odeme" },
      { cari: r.idsB.M, kind: "credit", amount: 120, note: `Devir: ${r.idsB.rMNo} Satıştan İade (16.12.2026)`, due: "2026-12-16", rol: "odeme" },
    ].sort((x, y) => (x.note < y.note ? -1 : 1)));
  });

  it("açık iade satırı (returns: true) devirli = devirsiz: S1 Kalan 120, S2 Kalan 70 (Ocak geri ödemesi 50), 'sale' tarafı (Açık Alacak); M (satıştan iade) devirlide 'sale' satırı VERMEZ", async () => {
    const out = {};
    for (const [ad, side, map] of [["devirsiz", r.devirsiz, ids], ["devirli", r.devirli, r.idsB]]) {
      const inv = side.server.app.context.invoices;
      const store = side.server.app.store;
      const own = inv.openItems(DAY, { returns: true }).filter(item => item.isReturn);
      const dv = devirOpenInvoiceItems(store, DAY, { entryStates: () => inv.allEntryStates(), returns: true });
      const dv0 = devirOpenInvoiceItems(store, DAY, { entryStates: () => inv.allEntryStates() });
      const name = new Map([[map.S1, "S1"], [map.S2, "S2"], [map.M, "M"]]);
      out[ad] = {
        iade: [...own, ...dv].map(shape).map(item => ({ ...item, accountId: name.get(item.accountId) || item.accountId })).sort((x, y) => (x.accountId < y.accountId ? -1 : 1)),
        varsayilan: dv0.filter(item => item.isReturn).length,
      };
    }
    console.log(`KTAIADE-C ${JSON.stringify({ tz: process.env.TZ || "", out })}`);
    // Elle (kâhin): S1 120; S2 120 − 50 = 70; vade = belge günü 16.12.2026 (05.01.2027'den 20 gün önce); Fatura Tutarı 120 (iadenin toplamı = devredilen tutar — kısmen geri ödenmemiş).
    const s = (who, no, open) => ({ number: no, side: "sale", isReturn: true, accountId: who, dueDate: "2026-12-16", issueDate: "2026-12-16", payable: 120, open, days: -20 });
    assert.deepEqual(out.devirsiz.iade.filter(item => item.accountId !== "M"), [s("S1", ids.r1No, 120), s("S2", ids.r2No, 70)]);
    assert.deepEqual(out.devirli.iade.filter(item => item.accountId !== "M"), [s("S1", r.idsB.r1No, 120), s("S2", r.idsB.r2No, 70)]);
    assert.deepEqual(out.devirsiz.iade.filter(item => item.accountId === "M").map(item => [item.side, item.open]), [["purchase", 120]], "devirsiz satıştan iade: Açık Borç 120");
    assert.equal(out.devirli.iade.filter(item => item.accountId === "M" && item.side === "sale").length, 0, "ters yönlü (satıştan) iade 'sale' satırı vermez");
    assert.deepEqual(out.devirli.iade.filter(item => item.accountId === "M").map(item => ({ ...item, number: "" })), out.devirsiz.iade.filter(item => item.accountId === "M").map(item => ({ ...item, number: "" })), "satıştan iade (M) devirli = devirsiz: Açık Borç 120");
    assert.equal(out.devirli.varsayilan, 0, "returns verilmezse iade kalemi dönmez (Genel Bakış / Alacak Yaşlandırma AYNEN)");
  });

  it("Genel Bakış (açık fatura özeti) devirli = devirsiz (iade okunmaz); carilerin bakiyesi ve Mutabakat iki dosyada aynı", async () => {
    const out = {};
    for (const [ad, side, map] of [["devirsiz", r.devirsiz, ids], ["devirli", r.devirli, r.idsB]]) {
      const ov = await must("Genel Bakış", side.api.get("/api/workspace/overview"));
      const liste = await must("Cari Listesi", side.api.get("/api/workspace/accounts?status=all"));
      const integrity = await must("Mutabakat Testi", side.api.get("/api/workspace/ledger/integrity"));
      const inv = ov.invoices || {};
      out[ad] = { ozet: [inv.openSale, inv.overdueSale, inv.openPurchase, inv.overduePurchase], bakiye: ["S1", "S2", "M"].map(key => liste.accounts.find(row => row.id === map[key])?.balance), mutabakat: Boolean(integrity.ok), kirmizi: (integrity.checks || []).filter(check => !check.ok).map(check => check.code) };
    }
    console.log(`KTAIADE-C-GENEL ${JSON.stringify({ tz: process.env.TZ || "", out })}`);
    assert.deepEqual(out.devirsiz.ozet, [0, 0, 0, 0]);
    // Elle: S1 alacaklıyız 120, S2 120 − 50 = 70, M borçluyuz 120.
    assert.deepEqual(out.devirsiz.bakiye.map(Math.abs), [120, 70, 120]);
    assert.equal(out.devirsiz.mutabakat, true, `devirsiz Mutabakat ${out.devirsiz.kirmizi}`);
    assert.deepEqual(out.devirli, out.devirsiz);
  });
});
