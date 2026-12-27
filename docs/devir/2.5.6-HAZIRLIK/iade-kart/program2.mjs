// Program tarafı: aynı diziler API'den, genel tarih sırasıyla. KOK=<kod kökü> node program.mjs <diziler.json> <çıktı.json>
import path from "node:path"; import { readFileSync, writeFileSync } from "node:fs";
const { bootGO, ACC, must } = await import(path.join(process.env.KOK, "test/gider-odemesi-255-ortak.mjs"));
const go = await bootGO(); const D = JSON.parse(readFileSync(process.argv[2], "utf8"));
const g = n => new Date(Date.parse("2026-08-01T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const inv = body => must(body.kind, go.api.post("/api/workspace/invoices", { payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...body }));
const cari = []; for (let k = 0; k < D.length; k += 1) cari.push(await go.cari(`Hakem ${k}`, "other"));
const out = D.map(() => ({ gider: [], olcu: [] })); const hepsi = D.flatMap((E, k) => E.map((e, i) => ({ e, i, k }))).sort((a, b) => a.e.gun - b.e.gun || a.k - b.k || a.i - b.i);
const isaret = { expense: true, expenseCode: "rent" };
for (const { e, i, k } of hepsi) {
  const id = cari[k], d = g(e.gun), T = e.n * 1000;
  if (e.tur === "satis" || e.tur === "alis") { const { id: f } = await inv({ kind: e.tur === "satis" ? "sale" : "purchase", accountId: id, issueDate: d, ...(e.tur === "alis" ? { number: `HA${k}-${i}` } : {}), lines: [{ name: "Hizmet", qty: e.n, unitPrice: 1000, discountRate: 0, vatRate: 0 }] }); const kart = await must("f", go.api.get(`/api/workspace/invoices/${f}`)); e.id = f; e.line = (kart.invoice || kart).lines[0].id; }
  else if (e.tur === "iade") { const f = D[k][e.ref]; await inv({ kind: "sale_return", accountId: id, originalId: f.id, issueDate: d, lines: [{ originLineId: f.line, qty: e.n }] }); }
  else if (e.tur === "borc") await go.borc(id, T, d); else if (e.tur === "alacak") await go.alacak(id, T, d);
  else if (e.tur === "in" || e.tur === "out") await go.yaz(id, { kind: e.tur, amount: T, date: d });
  else { const o = await must("ölçü", go.api.get(`${ACC}/${id}/open-payable?date=${d}`)); const r = e.tur === "G" ? await go.gider(id, T, d) : await go.odeme(id, T, d); const y = e.tur === "G" ? r : await go.duzelt(id, r.entryId, isaret); (out[k].ids ||= []).push(r.entryId); out[k].gider.push(y.expenseWritten?.amount ?? 0); out[k].olcu.push([o.open, o.received]); }
}
for (let k = 0; k < D.length; k += 1) out[k].bakiye = await go.bakiye(cari[k]);
const AD = (await go.adaylar()).items; for (let k = 0; k < D.length; k += 1) { const m = AD.filter(x => x.accountId === cari[k]); out[k].acikKutulu = m.filter(x => (out[k].ids || []).includes(x.entryId)).reduce((s, x) => s + x.amount, 0); out[k].acikKutusuz = m.filter(x => !(out[k].ids || []).includes(x.entryId)).reduce((s, x) => s + x.amount, 0); } await go.mutabakat("hakem"); writeFileSync(process.argv[3], JSON.stringify(out)); console.log(D.length, "dizi", hepsi.length, "olay, mutabakat yeşil"); process.exit(0);
