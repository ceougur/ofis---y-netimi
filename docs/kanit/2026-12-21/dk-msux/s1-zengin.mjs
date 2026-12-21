// (1)(b): zengin veri; oturumda kilit gidiş gelişinin DÖRT biçimi ↔ kâhin (aynı adımlar devirden önce, Ocak kayıtlarından SONRA).
import { ac, bitir, devret, fark, hal, istemci, kapat, K, lockOf, liveOf, nedenler, yenileBaslat, archiveFileOf, dataDirOf } from "./ort.mjs";
import { veri, duzelt } from "./veri.mjs";
const BICIM = {
  "29.12-duzelt-31.12": async (c, ids) => { await c.kilit("2026-12-29"); await duzelt(c, ids); await c.kilit(K); },
  "29.12-duzelt-GERI-KONMADI": async (c, ids) => { await c.kilit("2026-12-29"); await duzelt(c, ids); },
  "31.12.2025-duzelt-15.12-31.12": async (c, ids) => { await c.kilit("2025-12-31"); await duzelt(c, ids); await c.kilit("2026-12-15"); await c.kilit(K); },
  "29.12-duzelt-04.01.2027": async (c, ids) => { await c.kilit("2026-12-29"); await duzelt(c, ids); await c.kilit("2027-01-04"); },
};
const sec = process.argv[2] ? [process.argv[2]] : Object.keys(BICIM);
for (const ad of sec) {
  console.log(`\n=== ${ad} (TZ=${process.env.TZ || ""})`);
  let kahin = null, kerr = "";
  try { const k = await ac("Kâhin"); const kid = await veri(k); await BICIM[ad](istemci(k), kid); await devret(k); kahin = await hal(k); } catch (e) { kerr = e.message.slice(0, 1200); console.log("KÂHİN:", kerr); }
  try {
    const s = await ac("Oturum"); const ids = await veri(s); await devret(s);
    const once = await hal(s);
    const job = await yenileBaslat(s.api, s.company); const c = istemci(s, job);
    const live = liveOf(s, s.company), ar = archiveFileOf(dataDirOf(s, s.company), "2026");
    await BICIM[ad](c, ids);
    console.log("oturum sürerken canlı kilit", lockOf(live), "arşiv kilidi", lockOf(ar));
    const r = await bitir(s.api, job);
    if (r.state !== "done") { console.log("BİTİR DURDU", r.state, JSON.stringify(nedenler(r), null, 1).slice(0, 3000)); continue; }
    const son = await hal(s);
    console.log("canlı kilit", lockOf(live), "arşiv kilidi", lockOf(ar), "yenileme öncesi ↔ kâhin fark sayısı", kahin ? fark(once, kahin).length : "-");
    if (kahin) { const f = fark(son, kahin); console.log("OTURUM ↔ KÂHİN farkı:", f.length); for (const x of f) console.log("  ", x); }
    const ledger = await s.api.get(istemci(s).u("/api/workspace/ledger/integrity")); console.log("mutabakat", ledger.data?.ok, JSON.stringify(ledger.data?.failures || []).slice(0, 400));
  } catch (e) { console.log("OTURUM HATA:", e.message.slice(0, 1500)); }
}
await kapat();
