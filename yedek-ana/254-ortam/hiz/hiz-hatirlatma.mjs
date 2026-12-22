// 2.5.4 HIZ — Ödeme Hatırlatma, 5.000 cari (programın kendi API'siyle kurulur): ön izleme, başlatma, cari listesi. KOK=<kod kökü> node hiz-hatirlatma.mjs <çıktı.json> [cari sayısı]
import { readFileSync, writeFileSync } from "node:fs"; import { monitorEventLoopDelay } from "node:perf_hooks";
const { startWa, URLS, kur } = await import("/root/destek-ortam/254-hazirlik/dalga2/oh/ortak-oh.mjs");
const [outFile, nText = "5000"] = process.argv.slice(2), N = Number(nText), load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" "), out = { kod: process.env.KOK, yukBasta: load(), N, olcum: {} };
const loop = monitorEventLoopDelay({ resolution: 5 }); loop.enable(); const orta = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const ctx = await startWa({ now: { time: "2026-11-03T10:00:00+03:00", fixed: true } }), k = kur(ctx), C = [];
let s = performance.now(); for (let i = 0; i < N; i += 1) { const c = await k.cari(`Hız Cari ${i + 1}`); C.push(c); await k.borc(c, 100 + (i % 900), "2026-10-01", i % 4 ? "2026-10-15" : "2026-12-15", i % 10 === 1 ? "2026-11-20" : ""); if (i % 20 === 3) await k.supheli(c, 50, "2026-11-02"); if (i % 25 === 0) await new Promise(r => setTimeout(r, 1)); }
out.kurulumSn = Math.round((performance.now() - s) / 1000); console.log(`kurulum ${out.kurulumSn} sn · ${N} cari`);
const olc = async (ad, n, f) => { const l = []; let x; loop.reset(); for (let i = 0; i < n; i += 1) { const s0 = performance.now(); x = await f(); l.push(Math.round(performance.now() - s0)); } out.olcum[ad] = { ms: l, medyan: orta(l), donguEnCok: Math.round(loop.max / 1e6) }; console.log(`${ad}: ${l.join(" / ")} ms (orta ${orta(l)}) · döngü en çok ${out.olcum[ad].donguEnCok}`); return x; };
const on = await olc("hatirlatma-onizleme", 3, () => k.onizle(C)); const say = {}; for (const p of on.people || []) say[p.skip || "gider"] = (say[p.skip || "gider"] || 0) + 1; out.dagilim = say; console.log(JSON.stringify(say));
await olc("ekstre-onizleme", 3, () => k.post("ekstre ön izleme", URLS.preview, { kind: "statement", ids: C.map(c => c.id) }).catch(e => ({ hata: String(e.message).slice(0, 200) })));
await olc("cari-listesi", 3, () => k.get("cari listesi", "/api/workspace/accounts"));
const b = await olc("hatirlatma-baslat", 1, () => k.baslat(C)); out.baslat = b.status; if (b.d?.batch?.id) await k.ham(`${URLS.batches}/${b.d.batch.id}/cancel`, {});
out.yukSonda = load(); writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log(`bitti · başlat ${b.status} · yük ${out.yukBasta} → ${out.yukSonda}`); process.exit(0);
