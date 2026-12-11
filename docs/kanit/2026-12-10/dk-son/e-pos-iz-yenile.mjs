// dk-son (e)/(n): (e)-iv POS iz satırı bağı — testin denemediği sıralar: Devri Yenile İKİ KEZ üst üste; Devri Geri Al → YENİDEN devir; her adımda iz satırının bağı, arşiv başvurusu
// (sayı / çalışma kimliği / yetim başvuru), Mutabakat ve 08.01 POS iadesi + 20.01 okuması (birlesik-d-eiv-pos-bag-252'nin BEKLENEN[500]'üyle — devirsiz eş elle yazılmış sayılar).
// Koşu: ROOT_KOD=<kök> node <bu dosya>
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.env.ROOT_KOD || process.cwd();
const imp = rel => import(pathToFileURL(path.join(R, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const P = await imp("test/banka-220-pos-ortak.mjs");
const { ROOT, restart, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { yenileBaslat } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { bitir001 } = await imp("test/fixtures/d4c3-ortak.mjs");
const { onBilgi, startGeriAl, waitUndo } = await imp("test/fixtures/devir-d4c1-ortak.mjs");
const { buildObligations } = await imp("server/lib/obligation-queue.mjs");
const { createObligationInput } = await imp("server/lib/obligation-input.mjs");
const servers = [];
const track = side => (servers.push(side.server), side);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const NOW0 = { time: "2026-12-01T10:00:00+03:00", fixed: true };
const NOW1 = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const BEKLENEN = { acikFaturalar: [["FIS2026000000002", "300,00 TL"], ["FIS2026000000001", "100,00 TL"]], bakiye: 60000, gecikmisKart: 50000, mutabakat: [] };
async function kur() {
  const side = track(await P.bootBank({ now: NOW0 }));
  const api = side.api;
  const acc = await P.openAcceptanceAccounts(api);
  const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
  const party = (await P.must("cari", api.post("/api/workspace/accounts", { name: "EIV Carisi", type: "customer" }))).id;
  side.server.clock.set("2026-12-15T10:00:00+03:00");
  await P.must("F0", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-12-15", lines: [L("Hizmet F0", 100)], payment: { ...pay, dueDate: "2027-01-25" }, force: true }));
  side.server.clock.set("2026-12-30T10:00:00+03:00");
  const f1 = await P.must("F1", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-12-30", lines: [L("Hizmet F1", 800)], payment: { ...pay, dueDate: "2026-12-30" }, force: true }));
  await P.must("POS", api.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", method: "card", amount: "500", date: "2026-12-30", posId: pos.id, note: "POS", invoiceId: f1.id }));
  return { side, ids: { party, f1: f1.id } };
}
const failed = async api => (await P.must("Mutabakat", api.get("/api/workspace/ledger/integrity"))).checks.filter(c => c.ok === false).map(c => `${c.code}:${c.count}`);
function izBagi(store, ids) {
  const iz = store.all("SELECT id, COALESCE(invoice_id, '') AS bag, devir_run AS run FROM account_entries WHERE devir_role = 'pos' ORDER BY id").map(r => ({ ...r }));
  const ref = store.all("SELECT id, src_table AS t, src_id AS sid, field, doc_no AS no, doc_date AS gun, devir_run AS run FROM archive_refs WHERE archive_id = ? ORDER BY id", ids.f1).map(r => ({ ...r }));
  const yetim = store.all("SELECT r.id FROM archive_refs r WHERE r.src_table = 'account_entries' AND NOT EXISTS (SELECT 1 FROM account_entries e WHERE e.id = r.src_id)").map(r => r.id);
  const runs = store.all("SELECT DISTINCT devir_run AS run FROM account_entries WHERE devir_run <> ''").map(r => r.run);
  return { iz, ref, yetim, runs };
}
async function oku(side, ids) {
  const { api, server } = side;
  const store = server.app.store;
  return {
    acikFaturalar: (await P.must("AF", api.get(`/api/workspace/report-center/acik-faturalar?account=${ids.party}`))).rows.map(row => [row[1], row[6]]),
    bakiye: Math.round(Number(((await P.must("kart", api.get(`/api/workspace/accounts/${ids.party}`))).totals?.balance)) * 100),
    gecikmisKart: Math.round(Number(((await P.must("kart", api.get(`/api/workspace/accounts/${ids.party}`))).totals?.overdueDebt)) * 100),
    mutabakat: await failed(api),
    _sira: buildObligations(createObligationInput({ store }).accountInput(ids.party, "2027-01-20")).items.filter(i => i.remaining > 0.005).map(i => [i.kind, i.vade, Math.round(i.remaining * 100)]),
  };
}
async function iadeVeOku(side, ids) {
  side.server.clock.set("2027-01-08T10:00:00+03:00");
  const sale = side.server.app.store.get("SELECT id FROM pos_sales WHERE kind = 'sale' AND gross_minor = 50000");
  const iade = await side.api.post(`${P.BANK}/pos/sales/${sale?.id}/refund`, { amount: "200", date: "2027-01-08", note: "POS İadesi" });
  side.server.clock.set("2027-01-20T10:00:00+03:00");
  return { iade: iade.status, ...(await oku(side, ids)) };
}
const out = { tz: process.env.TZ || "" };
const esit = o => JSON.stringify({ acikFaturalar: o.acikFaturalar, bakiye: o.bakiye, gecikmisKart: o.gecikmisKart, mutabakat: o.mutabakat }) === JSON.stringify(BEKLENEN);
try {
  // A) Devri Yenile iki kez
  {
    const { side: first, ids } = await kur();
    first.server.clock.set(NOW1.time);
    const { job } = await takas(first.api, { company: ROOT });
    out.A_devir = job.state;
    let side = track(await restart(first, { now: NOW1 }));
    out.A_0 = { ...izBagi(side.server.app.store, ids), mut: await failed(side.api) };
    for (const n of [1, 2]) {
      const oturum = await yenileBaslat(side.api, ROOT, { ikinciOnay: true });
      const done = await bitir001(side.api, oturum);
      out[`A_yenile${n}`] = { state: done.state, yeniCalisma: done.yeniCalisma, nedenler: done.state === "done" ? undefined : JSON.stringify(done.nedenler || done).slice(0, 600) };
      side = track(await restart(side, { now: NOW1 }));
      out[`A_${n}`] = { ...izBagi(side.server.app.store, ids), mut: await failed(side.api) };
    }
    const r = await iadeVeOku(side, ids);
    out.A_son = r;
    out.A_son_BEKLENEN = esit(r);
  }
  // B) Devri Geri Al → yeniden devir
  {
    const { side: first, ids } = await kur();
    first.server.clock.set(NOW1.time);
    const { job } = await takas(first.api, { company: ROOT });
    out.B_devir1 = job.state;
    let side = track(await restart(first, { now: NOW1 }));
    out.B_1 = izBagi(side.server.app.store, ids);
    const info = await P.must("ön bilgi", onBilgi(side.api, ROOT));
    const started = await startGeriAl(side.api, { kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
    const undo = await waitUndo(side.api, started.data.id);
    out.B_geriAl = undo.state;
    side = track(await restart(side, { now: NOW1 }));
    out.B_geri = { refs: Number(side.server.app.store.get("SELECT COUNT(*) AS n FROM archive_refs").n), bag: side.server.app.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE invoice_id = ?", ids.f1).n, mut: await failed(side.api) };
    const again = await takas(side.api, { company: ROOT });
    out.B_devir2 = again.job.state;
    out.B_devir2_neden = again.job.state === "done" ? undefined : JSON.stringify(again.job.nedenler || again.job).slice(0, 800);
    side = track(await restart(side, { now: NOW1 }));
    out.B_2 = { ...izBagi(side.server.app.store, ids), mut: await failed(side.api) };
    const r = await iadeVeOku(side, ids);
    out.B_son = r;
    out.B_son_BEKLENEN = esit(r);
  }
} catch (e) {
  out.hata = String(e?.stack || e).slice(0, 1500);
} finally {
  for (const s of servers.reverse()) await s.app.close().catch(() => {});
}
console.log(JSON.stringify(out, null, 1));
