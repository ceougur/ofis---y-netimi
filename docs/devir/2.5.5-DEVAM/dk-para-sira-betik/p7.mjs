// node p7.mjs <girdi> <devirli> <cikti> : her kartın her taksitine seçerek tahsilat dener (kalan, kalan+10, tam taksit), kabul edileni geri siler
import { readFileSync, writeFileSync } from "node:fs"; import { kos, at, kurus } from "./motor.mjs";
const [g, d, c] = process.argv.slice(2); const s = JSON.parse(readFileSync(g)); const cik = new Set();
const sonra = async (ctx, O) => { const out = {}; const w = u => at(`/api/workspace/${u}`, ctx.co); const gun = "2027-12-31";
  for (const [no, o] of Object.entries(O)) for (const [kn, k] of Object.entries(o.n)) if (k.t === "kart") {
    const v = (await ctx.api.get(w(`plans/${k.id}`))).data; if (!v?.items) continue; const L = [];
    for (const it of v.items) for (const m of [...new Set([it.remaining, it.remaining + 10, it.amount].filter(x => x > 0))]) {
      const r = await ctx.api.post(w(`plans/${k.id}/entries`), { kind: "in", amount: String(m).replace(".", ","), method: "cash", date: gun, itemId: it.id, similarOk: true, cashForce: true });
      let sonra = ""; if (r.status === 200) { const n = r.data; sonra = n.items.map(x => kurus(x.remaining)).join(","); const x = await ctx.api.del(w(`plans/${k.id}/entries/${n.entryId}?cashForce=1`)); if (x.status !== 200) sonra += ` SILINMEDI ${x.status}`; }
      L.push(`t${it.no} ${kurus(m)} → ${r.status} ${r.code || ""} ${r.status === 200 ? sonra : String(r.error).slice(0, 140)}`); }
    out[`${no}/${kn}`] = { L, gorunen: v.items.map(x => `${kurus(x.remaining)}/${kurus(x.ownRemaining)}`).join(" ") };
  } return out; };
for (let n = 0; n < 6; n += 1) { const hucreler = Object.fromEntries(Object.entries(s.hucreler).filter(([no]) => !cik.has(no)));
  try { const r = await kos({ devirli: d === "1", hucreler, tipler: s.tipler, okumalar: ["2027-12-31"], ikinci: false, adimOku: false, sonra }); writeFileSync(c, JSON.stringify({ sonra: r.sonra, iz: r.iz })); console.log("tamam", c, [...cik].join()); break; }
  catch (e) { const a = [...new Set([...String(e.message).matchAll(/C(\d+)_/g)].map(x => x[1]))]; console.log(String(e.message).slice(0, 500)); if (!a.length) break; a.forEach(x => cik.add(x)); } }
