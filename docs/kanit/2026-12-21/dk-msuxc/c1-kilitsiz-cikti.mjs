// Kilit DEĞİŞMEDEN yenileme: oturum arka planda yazıyor mu + çıktı (JSON) → iki kodda karşılaştırılır. node c1 <çıktı.json> [kilitsiz]
import { writeFileSync, readFileSync, readdirSync, existsSync, statSync } from "node:fs"; import { createHash } from "node:crypto"; import path from "node:path";
import { DEPO, K, ac, acilislar, arsiv, arsivDosya, bitir, canli, dataDirOf, DEVIR_SOURCE_FILE, ekranlar, kapat, kosular, liveOf, oturum, oturumda, read, takas, veri, yenileBaslat, yurut, at, must } from "./ortak.mjs";
const [cikti, kip] = process.argv.slice(2); console.log("DEPO", DEPO, kip || "kilitli");
const { __devirUygulamaTest } = await import(`${DEPO}/server/routes/devir.mjs`);
const bul = d => readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? bul(path.join(d, e.name)) : e.name === "yenile-kaynak.sqlite" ? [path.join(d, e.name)] : []));
const sha = f => createHash("sha256").update(readFileSync(f)).update(existsSync(`${f}-wal`) ? readFileSync(`${f}-wal`) : "").digest("hex").slice(0, 16);
const say = f => Object.fromEntries(["audit_events", "integrity_log", "ledger_snapshot_runs", "ledger_snapshots", "settings"].map(t => [t, read(f, `SELECT COUNT(*) AS n FROM ${t}`)[0].n]));
const o = await ac(); await veri(o, { ilkKilit: kip === "kilitsiz" ? "" : K }); const d = await takas(o.api, { company: o.company }); if (d.job.state !== "done") throw new Error(JSON.stringify(d.job.nedenler).slice(0, 500));
const job = await yenileBaslat(o.api, o.company); const f = bul(o.server.dataDir)[0];
await o.api.get(oturum("/api/workspace/ledger/lock", o.company, job)); const s0 = [sha(f), JSON.stringify(say(f))];
await ekranlar(o, oturumda(o, job), [K]); await new Promise(r => setTimeout(r, 2500)); const s1 = [sha(f), JSON.stringify(say(f))];
console.log("oturum açıldı", ...s0); console.log("okuma + 2,5 sn", ...s1, "aynı:", s0.join() === s1.join());
if (DEPO.endsWith("/t0")) console.log("t0: kilit isteği", (await o.api.put(oturum("/api/admin/period-lock", o.company, job), { lockedUntil: "2026-11-30" })).status);
const red = await o.api.put(oturum("/api/admin/period-lock", o.company, job), { lockedUntil: "2027-03-01" }); console.log("reddedilen kilit", red.status, "dosya aynı", sha(f) === s1[0]);
// durmuş Bitir → yeniden açılan oturum
__devirUygulamaTest.boz = "yenile-kasa"; const dur = await bitir(o.api, job); __devirUygulamaTest.boz = ""; console.log("durdurulan Bitir", dur.state, (dur.nedenler || []).map(x => x.kod));
await o.api.get(oturum("/api/workspace/ledger/lock", o.company, job)); const s2 = [sha(f), JSON.stringify(say(f))]; await ekranlar(o, oturumda(o, job), [K]); await new Promise(r => setTimeout(r, 2500)); const s3 = [sha(f), JSON.stringify(say(f))]; console.log("yeniden açılan oturum", ...s2, "→", ...s3, "aynı:", s2.join() === s3.join(), "| Bitir öncesiyle sayılar aynı", s1[1] === s2[1]);
console.log("düzeltme", (await yurut(o, kip === "kilitsiz" ? [["gider", "2026-12-20", 21], ["alis", "u1", "2026-12-21", 2, 150], ["fiyat", "u2", 61]] : [["fiyat", "u2", 61]], job)).map(x => x.join(" ")).join(" | "));
const b = await bitir(o.api, job); console.log("Bitir", b.state, (b.nedenler || []).map(x => x.kod));
const kaynak = path.join(path.dirname(arsivDosya(o)), DEVIR_SOURCE_FILE);
writeFileSync(cikti, JSON.stringify({ arsiv: kosular(arsivDosya(o)), yeni: kosular(liveOf(o, o.company)), kaynak: existsSync(kaynak) ? kosular(kaynak) : null, acilis: acilislar(liveOf(o, o.company)), arsivEkran: await ekranlar(o, arsiv(o)), yeniEkran: await ekranlar(o, canli(o), [K, "2027-01-05"]) }, null, 1));
await kapat(); process.exit(0);
