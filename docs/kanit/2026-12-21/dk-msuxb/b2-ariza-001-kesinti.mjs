// (b) dondurma hata verir (disk dolu / genel) → oturum açık, düzeltme duruyor, bayrak kalkınca Bitir; 001 yenilemesi + yeniden başlatma; Bitir'in ortasında süreç ölümü.
import { writeFileSync, rmSync, existsSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { K, NOW, ac, adim, veri, takas, donmus, at, oturum, yenileBaslat, bitir, arsivOf, liveOf, kapat, nedenMetni, read, boot, restart, ROOT, servers, F, G } from "./ortak.mjs";
const bak = async s => ((d => (d.items || d.accounts || d.rows).map(r => `${r.name}=${r.balance}`).join(" "))((await s.api.get(at("/api/workspace/accounts?limit=50", s.company))).data));
const mut = async (s, ek = "") => { const r = (await s.api.get(at("/api/workspace/ledger/integrity", s.company) + (ek ? `${s.company === ROOT ? "?" : "&"}hofArchive=2026` : ""))).data; return `${r.ok} ${JSON.stringify((r.failures || []).map(f => f.name))}`; };
const mod = process.argv[2];
if (mod === "ariza") {
  const bayrak = process.env.ARIZA_BAYRAK;
  const s = await ac("D"); const ids = await veri(s); await takas(s.api, { company: s.company });
  const job = await yenileBaslat(s.api, s.company);
  for (const x of [["kilit", "2026-12-29"], ["borc", 900], ["kilit", K]]) await adim(s, ids, job, x);
  writeFileSync(bayrak, "x");
  let r = await bitir(s.api, job);
  console.log("ARIZA", process.env.ARIZA, "→", r.state, "canlı aynı", r.canli?.ayni ?? JSON.stringify(Object.keys(r)), "\n", nedenMetni(r));
  rmSync(bayrak);
  const l = (await s.api.get(oturum("/api/workspace/ledger/lock", s.company, job))).data;
  console.log("oturum kilit", l.lockedUntil, l.frozenThrough, JSON.stringify(l.freeze.pending));
  r = await bitir(s.api, job);
  console.log("bayraksız Bitir", r.state, nedenMetni(r).slice(0, 300), await bak(s), "yeni yıl", await mut(s), "arşiv", await mut(s, 1));
  await kapat(); process.exit(0);
}
if (mod === "001") {
  let s = await ac("001"); const ids = await veri(s); await takas(s.api, { company: ROOT });
  s = Object.assign(await restart(s), { company: ROOT }); servers.push(s.server);
  for (const tutar of [900, 950]) {
    const job = await yenileBaslat(s.api, ROOT);
    const o = p => `${p}${p.includes("?") ? "&" : "?"}hofCompany=${ROOT}&hofArchive=2026&yenile=${job.id}`;
    const m = async (l, q) => { const r = await q; if (r.status !== 200) console.log(l, r.status, r.data.error); return r; };
    await m("kilit", s.api.put(o("/api/admin/period-lock"), { lockedUntil: "2026-12-29" }));
    await m("borç", s.api.put(o(`/api/workspace/accounts/${ids.cari}/entries/${ids.entry}`), { kind: "debt", amount: String(tutar), date: "2026-12-30", note: "Aralık" }));
    const k = await m("kilit", s.api.put(o("/api/admin/period-lock"), { lockedUntil: K }));
    const r = await bitir(s.api, job);
    console.log("001 yenileme", tutar, "bekleyen", JSON.stringify(k.data.freeze.pending), r.state, nedenMetni(r).slice(0, 400));
    s = Object.assign(await restart(s), { company: ROOT }); servers.push(s.server);
    console.log("  yeniden başladı", await bak(s), "yeni yıl", await mut(s), "arşiv", await mut(s, 1), "kaynak koşu", JSON.stringify(donmus(path.join(path.dirname(arsivOf(s)), "devir-kaynagi.sqlite")).kosu.map(x => [x.no, x.kind, x.state])));
  }
  await kapat(); process.exit(0);
}
if (mod === "olen") {
  // çocuk: Bitir'in istenen aşamasında SIGKILL
  const s = await boot({ now: NOW, dataDir: path.join(process.env.KLASOR, "data"), backupDir: path.join(process.env.KLASOR, "backups") });
  s.company = (await s.api.post("/api/companies", { name: "Olen" })).data.company.id;
  const ids = await veri(s); await takas(s.api, { company: s.company });
  const job = await yenileBaslat(s.api, s.company);
  for (const x of [["kilit", "2026-12-29"], ["borc", 900], ["kilit", K]]) await adim(s, ids, job, x);
  writeFileSync(path.join(process.env.KLASOR, "bilgi.json"), JSON.stringify({ sirket: s.company, arsiv: F.fileSha(arsivOf(s)), canli: F.dataDigest(liveOf(s)) }));
  await s.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
  for (;;) { const j = (await s.api.get(`/api/admin/devir/yenile/${job.id}`)).data; if (j.asama === process.env.ASAMA || j.state !== "running") { console.log("öldü:", j.asama, j.state); process.kill(process.pid, "SIGKILL"); } await new Promise(r => setImmediate(r)); }
}
if (mod === "kesinti") {
  const { mkdtempSync, readFileSync, mkdirSync } = await import("node:fs");
  for (const asama of ["yenile-fark", "plan", "yenile-yeni-yil", "yenile-takas-eski-arsiv"]) {
    const klasor = mkdtempSync(path.join(process.env.TMPDIR, "kesinti-")); mkdirSync(path.join(klasor, "data"));
    const c = spawnSync(process.execPath, [process.argv[1], "olen"], { env: { ...process.env, KLASOR: klasor, ASAMA: asama }, encoding: "utf8", timeout: 90000 });
    const b = JSON.parse(readFileSync(path.join(klasor, "bilgi.json"), "utf8"));
    const s = await boot({ now: NOW, dataDir: path.join(klasor, "data"), backupDir: path.join(klasor, "backups") }); servers.push(s.server); s.company = b.sirket;
    console.log(`kesinti ${asama}: ${c.stdout.trim()} sinyal ${c.signal} | açılış: arşiv aynı ${F.fileSha(arsivOf(s)) === b.arsiv}, canlı aynı ${F.dataDigest(liveOf(s)) === b.canli}, ${await bak(s)}, yeni yıl ${await mut(s)}, arşiv ${await mut(s, 1)}`);
    const st = (await s.api.get("/api/admin/devir")).data;
    const ids = { cari: read(liveOf(s), "SELECT id FROM accounts WHERE name='Cari Bir'")[0].id, entry: null };
    ids.entry = read(arsivOf(s), "SELECT id FROM account_entries WHERE amount IN (700,900) AND date='2026-12-30'")[0].id;
    const job = await yenileBaslat(s.api, s.company);
    for (const x of [["kilit", "2026-12-29"], ["borc", 950], ["kilit", K]]) await adim(s, ids, job, x);
    const r = await bitir(s.api, job);
    console.log("  yeni yenileme", r.state, nedenMetni(r).slice(0, 300), await bak(s), "yeni yıl", await mut(s));
  }
  await kapat(); process.exit(0);
}
