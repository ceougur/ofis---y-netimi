// 2.5.3 P2d kanıt betiği (kalıcı teste girmez): KOK kodunun GERÇEK API'siyle tohumlu rastgele önceki yıl dizisi (2024–2025: alış / satış / eski yönlü alış iadesi / mahsuptan sonra
// alış iptali; ayların bir kısmı mahsuplu, bir kısmı mahsupsuz; kural geçiş günü 31.12.2025 — güncellenmiş 2.4.x dosyası) + ortak 2026 sonu (Kasım / Aralık satış + mahsup; devredilen
// yılın bütün dolu ayları mahsuplu) + 03.01.2027 satış; devir 05.02.2027 (K 31.12.2026). Her tohumda: devirli Ocak 2027 mahsubu ve mizan 191 / 360 = devirsiz eş (KAYNAK dosyada Ocak 2027
// mahsubu). Duran devir sayılır, nedeni yazılır. Kullanım: KOK=<kod kökü> TOHUMLAR=1-24 HUKUK_LICENSE_URL=http://127.0.0.1:9 node rastgele.mjs   (KIP=C4: net eksi eski yıl bloğu sondası)
import { pathToFileURL } from "node:url";
import path from "node:path";
import { rmSync } from "node:fs";
const KOK = process.env.KOK;
const imp = rel => import(pathToFileURL(path.join(KOK, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const out = (label, value) => console.log(`${label}: ${JSON.stringify(value)}`);
const mizan = async (api, from, to) => {
  const trial = (await must("mizan", api.get(`/api/workspace/ledger?from=${from}&to=${to}`))).trial?.accounts || [];
  const bal = code => Math.round((Number(trial.find(r => String(r.code) === code)?.balance) || 0) * 100);
  return { m191: bal("191"), m360: bal("360") };
};
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
}
async function senaryo(seed, kip) {
  const R = rng(seed * 7919 + 17);
  const side = await boot({ now: { time: "2024-01-01T10:00:00+03:00", fixed: true }, env: ENV });
  const api = side.api;
  let cur = "2024-01-01";
  const at = day => { if (day > cur) { cur = day; side.server.clock.set(`${day}T10:00:00+03:00`); } };
  let n = 0;
  const pay = { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-03-31" };
  const inv = async (kind, acc, day, price, name) => { at(day); return (await must(name, api.post("/api/workspace/invoices", { kind, accountId: acc, number: kind === "purchase" ? `A-${(n += 1)}` : undefined, issueDate: day, lines: [{ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: pay, force: true }))).id; };
  const iade = async (originalId, acc, day) => { at(day); const lines = side.store.all("SELECT id FROM invoice_lines WHERE invoice_id = ? ORDER BY rowid", originalId); return (await must(`iade ${day}`, api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: acc, originalId, number: `I-${(n += 1)}`, issueDate: day, lines: lines.map(l => ({ originLineId: l.id, qty: 1 })), payment: pay, force: true }))).id; };
  const cancel = async (day, id) => { at(day); return api.del(`/api/workspace/invoices/${id}?reason=hata&force=1&cashForce=1`); };
  const log = [];
  const offset = async (day, m) => { at(day); const r = await api.post("/api/workspace/tax/vat-offset", { month: m }); log.push(r.status === 200 ? ["mahsup", m, r.data.offset.payableMinor] : ["mahsup-RED", m, r.status]); return r; };
  side.store.run("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('ledger.ruleShiftThrough', '2025-12-31', '2024-01-01T07:00:00.000Z')");
  const M = (await must("m", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const T = (await must("t", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  if (kip === "C4") {
    // Net eksi eski yıl bloğu: Ekim 2025 alışı Ekim mahsubunda indirilir, Aralık 2025'te (mahsupsuz) eski yönde iade edilir → açılış 191 @ 2025-12 −20 tek başına.
    await inv("sale", M, "2025-10-05", 100, "Ekim 2025 satış");
    const p = await inv("purchase", T, "2025-10-06", 100, "Ekim 2025 alış");
    await offset("2025-11-01", "2025-10");
    await iade(p, T, "2025-12-05");
    log.push(["iade", "2025-12-05", "Ekim alışı"]);
  } else {
    const alislar = [];
    for (const y of [2024, 2025]) {
      for (let mo = 1; mo <= 12; mo += 1) {
        if (R() < 0.55) continue;
        const ym = `${y}-${String(mo).padStart(2, "0")}`;
        const ops = 1 + Math.floor(R() * 3);
        for (let k = 0; k < ops; k += 1) {
          const day = `${ym}-${String(5 + k * 5).padStart(2, "0")}`;
          const r = R();
          const price = 50 * (1 + Math.floor(R() * 4));
          if (r < 0.4) { alislar.push({ id: await inv("purchase", T, day, price, "alış"), ym }); log.push(["alış", day, price * 20]); }
          else if (r < 0.65) { await inv("sale", M, day, price, "satış"); log.push(["satış", day, price * 20]); }
          else if (r < 0.85 && alislar.length) { const a = alislar.splice(Math.floor(R() * alislar.length), 1)[0]; await iade(a.id, T, day); log.push(["iade", day, a.ym]); }
          else if (alislar.length) { const a = alislar.splice(Math.floor(R() * alislar.length), 1)[0]; const c = await cancel(day, a.id); log.push([c.status === 200 ? "iptal" : `iptal-RED-${c.status}`, day, a.ym]); }
        }
        if (R() < 0.5) await offset(`${mo === 12 ? y + 1 : y}-${String(mo === 12 ? 1 : mo + 1).padStart(2, "0")}-01`, ym);
      }
    }
  }
  await inv("sale", M, "2026-11-10", 1000, "Kasım");
  await offset("2026-12-01", "2026-11");
  await inv("sale", M, "2026-12-10", 500, "Aralık");
  await offset("2027-01-02", "2026-12");
  await inv("sale", M, "2027-01-03", 200, "Ocak");
  at("2027-02-05");
  let d;
  try { d = await devirliKur(side, { K: "2026-12-31", now: { time: "2027-02-05T10:00:00+03:00", fixed: true } }); }
  catch (e) { await side.server.close?.(); return { seed, durdu: e.message.slice(0, 600), log }; }
  const cells = d.store.all("SELECT account, period, minor FROM vat_openings WHERE devir_run <> '' AND minor <> 0 AND account = '191' ORDER BY period").map(r => [r.period, r.minor]);
  const pv = (await must("p", d.api.get("/api/workspace/tax/vat-offset?month=2027-01"))).preview;
  const a = (await must("o", d.api.post("/api/workspace/tax/vat-offset", { month: "2027-01" }))).offset;
  const b = (await must("o", api.post("/api/workspace/tax/vat-offset", { month: "2027-01" }))).offset;
  const md = await mizan(d.api, "2027-01-01", "2027-02-28");
  const ms = await mizan(api, "2024-01-01", "2027-02-28");
  await d.server.close?.();
  await side.server.close?.();
  rmSync(d.root, { recursive: true, force: true });
  const devirli = [a.payableMinor, md.m191, md.m360];
  const devirsiz = [b.payableMinor, ms.m191, ms.m360];
  return { seed, acilis191: cells, onIzleme: [pv.inMinor, pv.carriedInMinor, pv.payableMinor], devirli, devirsiz, esit: JSON.stringify(devirli) === JSON.stringify(devirsiz), log };
}
const [lo, hi] = String(process.env.TOHUMLAR || "1-24").split("-").map(Number);
const sonuc = { esit: 0, farkli: [], durdu: [] };
const seeds = process.env.KIP === "C4" ? [0] : Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
for (const seed of seeds) {
  const r = await senaryo(seed, process.env.KIP);
  out(`tohum ${seed}`, { ...r, log: r.log.length > 40 ? r.log.slice(0, 40).concat([["…", r.log.length]]) : r.log });
  if (r.durdu) sonuc.durdu.push(seed); else if (r.esit) sonuc.esit += 1; else sonuc.farkli.push(seed);
}
out("ÖZET (KOK " + KOK + ")", sonuc);
process.exit(0);
