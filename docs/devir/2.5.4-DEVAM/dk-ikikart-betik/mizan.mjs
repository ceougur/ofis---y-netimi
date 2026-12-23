import { writeFileSync } from "node:fs"; import { kos, musteri } from "./dk.mjs";
const out = {};
await kos({ KOD: process.env.KOD, devirli: true, tohum: 71, adet: 60, kilit: 0, DBG: async ({ gun, p }) => { if (!["2027-01-07", "2027-04-20"].includes(gun)) return; const t = (await p.ok("m", p.api.get(p.w("ledger")))).trial.accounts; out[gun] = t.map(r => [r.code, r.debit, r.credit, r.balance]); const k = await p.ok("k", p.api.get(p.w("cash"))); out[`${gun} kasa`] = k.totals ?? k.summary ?? k.balance; } });
writeFileSync(process.argv[2], JSON.stringify(out)); console.log(Object.values(out)[0].length, "hesap", JSON.stringify(out["2027-04-20 kasa"]).slice(0, 160)); process.exit(0);
