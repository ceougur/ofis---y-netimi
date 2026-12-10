// 2.5.2 KTA-IADE (b) — S-DKD2-3 = A: devirden sonra geçen yılın faturasına yazılmış iade Devri Yenile'de KORUNUR (bağ: açık faturada devir kalemi, kapanmışta '' + arşiv başvurusu;
// cari bakiyesi, Açık Faturalar, Mutabakat Yenile öncesiyle aynı) ve Devri Geri Al'da GİDER (ilk devrin öncesine dönülür; asıl fatura yeniden canlı dosyada, iade edilebilir miktar
// arşivdeki iadeden sonraki hâl). Veri programın API'sinden (ders 17); devir / Yenile / Geri Al programın KENDİ uçlarıyla; saat sahte (ders 13); sayılar veri tabanından ve yanıttan (ders 3).
// TABANDA BEKLENEN KIRMIZI (t252-kta2-taban): devirli dosyada iade yazılamaz (arama listesinde geçen yılın faturası yok) — ilk adım kırmızı.
// DERS 59 — hangi yanlış kod bu testi geçerdi? İadenin arşiv başvurusunu (archive_refs) devrin çalışma kimliğiyle yazan kod: Yenile önceki çalışmanın satırlarını siler, yeni plan
//   (yalnız ≤K veriden) onu yeniden kurmaz → Z'nin iade kartında asıl fatura no boş (ilk yazımda GÖRÜLDÜ — kırmızı). Bağı yeni çalışmanın kalemine taşımayan kod: X'in iadesi bağsız
//   kalır → inv2 0 / inv1 700 (beklenen 100 / 600) — kırmızı.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { K, NOW, boot, devirYearsOf, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { geriAl, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const YIL = K.slice(0, 4);
const IADE_GUNU = "2027-01-04";
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const tracked = [];
after(async () => {
  for (const side of tracked) await side.server.app.close().catch(() => {});
  for (const side of tracked) if (side.server.root) removeTestDir(side.server.root);
});

describe("KTA-IADE (b) — geçen yılın faturasına iade × Devri Yenile (korunur) × Devri Geri Al (gider)", () => {
  let side;
  const ids = {};
  const durum = async () => {
    const api = side.api;
    const liste = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all"));
    const acik = await must("Açık Faturalar", api.get("/api/workspace/report-center/acik-faturalar"));
    const integrity = await must("Mutabakat Testi", api.get("/api/workspace/ledger/integrity"));
    const store = side.server.app.store;
    const bagi = id => store.get("SELECT original_id AS o FROM invoices WHERE id = ?", id)?.o ?? null;
    const ref = id => (store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'archive_refs'") ? store.get("SELECT year, doc_no AS no, archive_id AS a FROM archive_refs WHERE src_table = 'invoices' AND src_id = ? AND field = 'original_id'", id) || null : null);
    const kart = async id => {
      const d = await api.get(`/api/workspace/invoices/${id}`);
      return d.status === 200 ? [d.data.originalNumber, d.data.originalArchiveYear || ""] : [d.status];
    };
    return {
      bakiye: [ids.X, ids.Z].map(id => liste.accounts.find(row => row.id === id)?.balance),
      acik: (acik.rows || []).map(row => [String(row[1] || ""), String(row[6] || "")]).sort(),
      mutabakat: Boolean(integrity.ok),
      kirmizi: (integrity.checks || []).filter(check => !check.ok).map(check => check.code),
      bag: ids.rX ? [bagi(ids.rX), bagi(ids.rZ)] : null,
      ref: ids.rX ? [ref(ids.rX), ref(ids.rZ)] : null,
      kart: ids.rX ? [await kart(ids.rX), await kart(ids.rZ)] : null,
    };
  };
  before(async () => {
    side = await boot({ now: NOW });
    tracked.push(side);
    const api = side.api;
    ids.X = (await must("cari X", api.post("/api/workspace/accounts", { name: "Yenile İade Carisi", type: "customer" }))).id;
    ids.Z = (await must("cari Z", api.post("/api/workspace/accounts", { name: "Yenile Peşin Carisi", type: "customer" }))).id;
    await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
    const inv = (label, body) => must(label, api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, ...body }));
    ids.inv2 = (await inv("inv2", { kind: "sale", accountId: ids.X, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 250, discountRate: 0, vatRate: 20 }] })).id;
    ids.invZ = (await inv("peşin", { kind: "sale", accountId: ids.Z, issueDate: "2026-12-05", lines: [{ name: "Parça", qty: 1, unitPrice: 400, discountRate: 0, vatRate: 20 }], payment: { cash: [{ amount: 480, method: "cash" }], cheques: [], endorse: [], rest: "none" } })).id;
    ids.inv1 = (await inv("inv1", { kind: "sale", accountId: ids.X, issueDate: "2026-12-10", lines: [{ name: "Mal", qty: 3, unitPrice: 500, discountRate: 0, vatRate: 20 }] })).id;
    await must("X bağsız tahsilat", api.post(`/api/workspace/accounts/${ids.X}/entries`, { kind: "in", amount: "200", date: "2026-12-15", method: "cash", cashForce: true }));
    ids.inv1Line = (await must("inv1", api.get(`/api/workspace/invoices/${ids.inv1}`))).lines[0].id;
    ids.invZLine = (await must("Z", api.get(`/api/workspace/invoices/${ids.invZ}`))).lines[0].id;
    await inv("Aralık iadesi", { kind: "sale_return", originalId: ids.inv1, issueDate: "2026-12-16", lines: [{ originLineId: ids.inv1Line, qty: 1 }] });
    await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    const done = await takas(api);
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
    side = await restart(side, { now: NOW });
    tracked.push(side);
  });

  it("devirden sonra iade: X 1 Adet (600 — inv1'in devir kalemine), Z 1 Adet (480 — kapanmış; '' + arşiv başvurusu)", async () => {
    const api = side.api;
    const pick = async (accountId, rawId) => (await must("iade arama", api.get(`/api/workspace/invoices/returnable?side=sale&account=${accountId}`))).invoices.find(row => row.id === `arsiv:${YIL}:${rawId}`);
    const hx = await pick(ids.X, ids.inv1);
    const hz = await pick(ids.Z, ids.invZ);
    assert.ok(hx && hz, "arama listesinde geçen yılın faturaları");
    const post = (hit, line) => must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: hit.id, issueDate: IADE_GUNU, lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true }));
    ids.rX = (await post(hx, ids.inv1Line)).id;
    ids.rZ = (await post(hz, ids.invZLine)).id;
    ids.once = await durum();
    ids.runOnce = devirYearsOf(liveOf(side, "sirket-001"))[0]?.runId;
    assert.deepEqual(ids.once.bakiye, [700, -480]);
    assert.deepEqual(ids.once.bag, [`devir-${YIL}-kalem-inv:${ids.inv1}`, ""]);
    assert.deepEqual(ids.once.ref.map(row => row && [row.year, row.a]), [[YIL, ids.inv1], [YIL, ids.invZ]]);
    assert.equal(ids.once.mutabakat, true, `Mutabakat ${ids.once.kirmizi}`);
    // X: inv2 100 (01.12 300 − 200 bağsız tahsilat), inv1 600 (1.800 − 600 Aralık iadesi − 600 Ocak iadesi); Z'nin iadesi açık kalem (Borç (Satıştan İade)) 480.
    assert.deepEqual(ids.once.acik.map(row => row[1]).sort(), ["100,00 TL", "480,00 TL", "600,00 TL"]);
  });

  it("Devri Yenile: iade KORUNUR — bağ, arşiv başvurusu, iade kartı, bakiye, Açık Faturalar ve Mutabakat Yenile öncesiyle aynı", async () => {
    const job = await yenileBaslat(side.api, "sirket-001");
    const result = await bitir(side.api, job);
    assert.equal(result.state, "done", JSON.stringify(result.nedenler || result).slice(0, 1200));
    side = await restart(side, { now: NOW });
    tracked.push(side);
    const sonra = await durum();
    const runSonra = devirYearsOf(liveOf(side, "sirket-001"))[0]?.runId;
    console.log(`KTAIADE-YENILE ${JSON.stringify({ tz: process.env.TZ || "", once: ids.once, sonra, runOnce: ids.runOnce, runSonra })}`);
    assert.notEqual(runSonra, ids.runOnce, "yeni çalışma kimliği");
    assert.deepEqual(sonra, ids.once, "Yenile sonrası = Yenile öncesi");
  });

  it("Devri Geri Al: devirden sonraki iade GİDER; asıl fatura yeniden canlı, iade edilebilir 2 (arşivdeki Aralık iadesinden sonraki hâl), X bakiyesi 1.300", async () => {
    const { job } = await geriAl(side.api, { company: "sirket-001", code: "001" });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job).slice(0, 800));
    side = await restart(side, { now: NOW });
    tracked.push(side);
    const store = side.server.app.store;
    assert.deepEqual(devirYearsOf(liveOf(side, "sirket-001")), []);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM invoices WHERE id IN (?, ?)", ids.rX, ids.rZ).n, 0, "devirden sonraki iadeler gitti");
    const d = await must("inv1", side.api.get(`/api/workspace/invoices/${ids.inv1}`));
    assert.deepEqual(d.returnable.map(row => row.left), [2]);
    const liste = await must("Cari Listesi", side.api.get("/api/workspace/accounts?status=all"));
    assert.deepEqual([ids.X, ids.Z].map(id => liste.accounts.find(row => row.id === id)?.balance), [1300, 0]);
  });
});
