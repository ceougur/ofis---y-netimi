// node iz.mjs <senaryo.mjs> <üreten> <okuyan> <gün> <hücre adı parçası>: ilk açılıştan sonra kartların açılış izi
import { mkdtempSync, readdirSync, rmSync } from "node:fs"; import os from "node:os"; import path from "node:path";
import { ac, islem, yeniCari, yurut } from "./ortak.mjs";
const [sen, ureten, okuyan, gun, parca = ""] = process.argv.slice(2);
const { hucreler, tur = {} } = await import(path.resolve(sen));
const g = d => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.UTC(2026, 8, 1)) / 864e5);
const kok0 = mkdtempSync(path.join(os.tmpdir(), "iz-")); const data = path.join(kok0, "data");
let x = await ac(ureten, { dataDir: data, gun: "2026-09-01" }); let p = islem(x.api); const O = [];
for (const [ad, adim] of Object.entries(hucreler).filter(([ad]) => ad.includes(parca))) { const o = yeniCari(`h${O.length}`, await p.cari(`Cari ${ad}`, tur[ad] || "customer"), ad); o.p = p; o.log = []; o.adim = adim.map(([d, op, a]) => [g(d), op, { i: 0, j: 0, ...a, ...(a.v ? { v: g(a.v) } : {}) }]); O.push(o); }
await yurut(x.s, O); await x.server.close();
for (const f of readdirSync(data, { recursive: true })) if (String(f).endsWith("-shm")) rmSync(path.join(data, String(f)));
x = await ac(okuyan, { dataDir: data, gun }); p = islem(x.api);
for (const o of O) { console.log("==", o.ad, "| faturalar", o.f.map((f, i) => `F${i + 1}=${f.id.slice(0, 8)}`).join(" "));
  for (const k of o.k) { const r = x.store.get("SELECT payload_json AS j FROM audit_events WHERE type = 'plan.created' AND entity_id = ?", k.id); const j = JSON.parse(r.j); console.log("   kart", j.total, "coverDebt", JSON.stringify(j.coverDebt), "same", j.coverSame ?? 0, "base", JSON.stringify(j.coverBase)); }
  for (const f of x.store.all("SELECT number, kind, payment_json AS j FROM invoices WHERE account_id = ?", o.C)) { const j = JSON.parse(f.j || "{}"); console.log("   ", f.number, f.kind, "coverCuts", JSON.stringify(j.coverCuts), "editCuts", JSON.stringify(j.editCuts)?.slice(0, 300)); }
  const lis = await p.liste(); const c = await p.X(x.api.get(p.w(`accounts/${o.C}`))); console.log("    liste", lis[o.C], "kart penceresi", JSON.stringify((await Promise.all(c.plans.map(k => p.X(x.api.get(p.w(`plans/${k.id}`)))))).map(d => [d.totals.total, "Kalan", d.totals.remaining, d.items.map(i => i.remaining)]))); }
await x.server.close(); rmSync(kok0, { recursive: true, force: true });
