import { ac, son, not, I } from "./ort.mjs";
const g = await ac(); const c = await g.cari("Ş"); const f = await g.fatura("purchase", c, 500, "2026-10-01"); await g.yaz(c, "out", 800, "2026-10-05");
not(JSON.stringify(await g.vade(""), null, 1).slice(0, 1800)); const f2 = await g.fatura("purchase", c, 500, "2026-10-07");
not(JSON.stringify((await g.api.get(`${I}/${f2.id}/offsets`)).data).slice(0, 900)); not(JSON.stringify((await g.kart(c)).entries[1])); not(JSON.stringify(await g.adaylar()));
await son(g);
