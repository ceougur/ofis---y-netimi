// 20. iş ölçümü: bağlı ofisin 24 saatte Meta'ya (yerel SAHTE sunucu) yaptığı çağrılar. Koşu: node cagri-24s.mjs <depo> [senaryo süzgeci]
// Zamanlayıcının gerçek kuralı taklit edilir (scheduler.mjs loop: iş yapıldıysa gapMs, yoksa max(gapMs, min(idleMs 30 sn, waitMs))); saat her adımda o kadar ilerler.
import path from "node:path";
import { pathToFileURL } from "node:url";
const repo = path.resolve(process.argv[2]);
const only = process.argv[3] || "";
Error.stackTraceLimit = 40;
const { startWa, URLS, TOKEN, WABA, PNID, PROGRAM_TEMPLATES } = await import(pathToFileURL(path.join(repo, "test/whatsapp-248-ortak.mjs")));
const realNow = Date.now.bind(Date);
const H = 3_600_000, GAP = 1000, IDLE = 30_000;
const APP = "1505264761663625";
const calls = [];
const spy = async (url, init) => {
  const u = new URL(String(url));
  const frames = String(new Error().stack).split("\n").filter(l => /server\/lib\/whatsapp\/(queue|connection|templates|hook)\.mjs/.test(l)).map(l => l.trim().replace(/^at (async )?/, "").replace(/\(?file:.*\/whatsapp\//, "(").replace(/:\d+\)?$/, ")"));
  let status = 0;
  try { const r = await fetch(url, init); status = r.status; return r; } finally { calls.push({ key: `${init?.method || "GET"} ${u.pathname.replace(/^\/v[\d.]+\//, "").replace(WABA, "<WABA>").replace(PNID, "<NUMARA>").replace(/^\d{12,}$/, "<MEDYA/ŞABLON>")}${u.searchParams.get("fields")?.startsWith("whatsapp_business_manager") ? "?sınır" : ""}`, status, frames }); }
};
const embedded = app => app.context.whatsapp.connection.saveEmbedded(app.context.store.get("SELECT * FROM users WHERE username = 'admin'") || { id: "x", name: "x" }, { token: TOKEN, wabaId: WABA, phoneNumberId: PNID, olay: "FINISH", appId: APP });
async function open(o = {}) {
  const ctx = await startWa({ now: { time: "2026-12-29T09:00:00+03:00", fixed: true }, fetchImpl: spy, ...o });
  Date.now = () => ctx.clock.ms();
  if (o.url !== false) ctx.server.app.context.mobileRemote.setPublicUrl("https://oabcdefghijklmnop.destekofis.net");
  return ctx;
}
async function close(ctx) { Date.now = realNow; await ctx.close(); }
async function run(ctx, ms, hooks = {}) {
  const end = ctx.clock.ms() + ms; let turns = 0;
  let wait = GAP;
  while (ctx.clock.ms() + wait <= end) {
    ctx.clock.advance(wait);
    await hooks.before?.(ctx);
    const r = await ctx.wa.scheduler.runOnce();
    turns += 1;
    wait = r.did ? GAP : Math.max(GAP, Math.min(IDLE, r.waitMs ?? IDLE));
  }
  return turns;
}
function report(name, note, from, turns) {
  const list = calls.slice(from); const by = new Map();
  for (const c of list) { const k = `${c.key} [${c.status}] ← ${c.frames.slice(0, 4).join(" ← ")}`; by.set(k, (by.get(k) || 0) + 1); }
  console.log(`\n## ${name}: TOPLAM ${list.length} çağrı / 24 saat (${turns} işçi turu)${note ? " — " + note : ""}`);
  for (const [k, n] of [...by].sort((a, b) => b[1] - a[1])) console.log(`   ${n} × ${k}`);
}
const must = (r, s = 200) => { if (r.status !== s) throw new Error(`${r.status} ${JSON.stringify(r.data).slice(0, 400)}`); return r.data.data; };
const people = async (ctx, n, base = 0) => { const ids = []; for (let i = 1; i <= n; i += 1) ids.push((await ctx.account(`Uydurma Kişi ${base + i}`, `0500 111 ${String(22 + base).padStart(2, "0")} ${String(i).padStart(2, "0")}`, 100)).id); return ids; };
async function pair() { const c = await open({ maxCompanies: 2 }); const d = must(await c.api.post("/api/companies", { name: "İkinci Şirket", select: false })); const two = d.company || d; const q = `hofCompany=${encodeURIComponent(two.id)}`;
  must(await c.api.put(`${URLS.conn}?${q}`, { phoneNumberId: PNID, wabaId: WABA, token: TOKEN })); must(await c.api.put(`${URLS.ack}?${q}`, { ack: true })); must(await c.api.put(`/api/admin/office?${q}`, { name: "İkinci Şirket" })); return { c, two, q }; }
const S = {
  async "1 ileti yok (Elle Bağla)"() { const c = await open(); const f = calls.length; const t = await run(c, 24 * H); report("1 ileti yok (Elle Bağla)", "", f, t); await close(c); },
  async "2 ileti yok (WhatsApp'ı Bağla)"() { const c = await open({ connect: false }); embedded(c.server.app); const f = calls.length; const t = await run(c, 24 * H); report("2 ileti yok (WhatsApp'ı Bağla)", "", f, t); await close(c); },
  async "3 uzaktan adres yok"() { const c = await open({ url: false }); const f = calls.length; const t = await run(c, 24 * H); report("3 uzaktan adres yok", "tünel hiç açılmamış", f, t); await close(c); },
  async "4 teslim bekliyor"() { const c = await open(); const ids = await people(c, 3); const f = calls.length; must(await c.api.post(URLS.batches, { kind: "statement", ids, preset: "thisMonth" })); const t = await run(c, 24 * H); report("4 teslim bekliyor", `3 ileti kabul edildi, teslim bildirimi gelmedi (Meta'daki ileti: ${c.messages().length})`, f, t); await close(c); },
  async "4b teslim edildi"() { const c = await open(); const ids = await people(c, 3); const f = calls.length; must(await c.api.post(URLS.batches, { kind: "statement", ids, preset: "thisMonth" })); let done = false;
    const t = await run(c, 24 * H, { before: async ctx => { if (!done && ctx.messages().length === 3 && ctx.store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE state='accepted'").n === 3) { done = true; ctx.statuses(ctx.store.all("SELECT wamid FROM wa_jobs").map(r => ({ id: r.wamid, status: "delivered", timestamp: String(Math.floor(ctx.clock.ms() / 1000)) }))); } } }); report("4b teslim edildi", `bildirim geldi: ${done}; durumlar ${JSON.stringify(c.store.all("SELECT state, COUNT(*) AS n FROM wa_jobs GROUP BY state"))}`, f, t); await close(c); },
  async "5 bekleyen ileti (günlük sınır)"() { const c = await open(); must(await c.api.put(URLS.sending, { dailyCap: 1 })); const ids = await people(c, 5); const f = calls.length; must(await c.api.post(URLS.batches, { kind: "statement", ids, preset: "thisMonth" })); const t = await run(c, 24 * H - 60_000); report("5 bekleyen ileti (günlük sınır 1, 5 kişi)", `durumlar ${JSON.stringify(c.store.all("SELECT state, COUNT(*) AS n FROM wa_jobs GROUP BY state"))}`, f, t); await close(c); },
  async "6 bekleyen ileti + Meta şablon okumasını reddediyor"() { const c = await open(); must(await c.api.put(URLS.sending, { dailyCap: 1 })); const ids = await people(c, 5); must(await c.api.post(URLS.batches, { kind: "statement", ids, preset: "thisMonth" })); await run(c, 60_000);
    c.fake.state.failNext = { sticky: true, match: /GET \/\d+\/message_templates/, status: 400, body: { error: { message: "(#200) Permissions error", type: "OAuthException", code: 200 } } }; const f = calls.length; const t = await run(c, 22 * H); report("6 bekleyen ileti + Meta şablon okumasını reddediyor (22 saat)", `durumlar ${JSON.stringify(c.store.all("SELECT state, COUNT(*) AS n FROM wa_jobs GROUP BY state"))}`, f, t); await close(c); },
  async "6b bekleyen ileti + Meta bütün okumaları reddediyor"() { const c = await open(); must(await c.api.put(URLS.sending, { dailyCap: 1 })); const ids = await people(c, 5); must(await c.api.post(URLS.batches, { kind: "statement", ids, preset: "thisMonth" })); await run(c, 60_000);
    c.fake.state.failNext = { sticky: true, match: /GET /, status: 400, body: { error: { message: "(#200) Permissions error", type: "OAuthException", code: 200 } } }; const f = calls.length; const t = await run(c, 22 * H); report("6b bekleyen ileti + Meta bütün okumaları reddediyor (22 saat)", "", f, t); await close(c); },
  async "7 kısa süreli şablon, okunamıyor"() { const c = await open(); const tpl = c.fake.state.templates.find(x => x.name === "destekofis_ekstre"); tpl.message_send_ttl_seconds = 3600; const ids = await people(c, 3); must(await c.api.post(URLS.batches, { kind: "statement", ids, preset: "thisMonth" })); await run(c, 60_000); c.store.setSetting("whatsapp.hookSeen", new Date(c.clock.ms()).toISOString()); c.store.setSetting("whatsapp.hookSeenMode", "manual");
    c.fake.state.failNext = { sticky: true, match: /GET \/\d+\/message_templates/, status: 400, body: { error: { message: "(#200) Permissions error", type: "OAuthException", code: 200 } } }; const f = calls.length; const t = await run(c, 24 * H); report("7 teslim bekliyor + şablon süresi 1 saat + Meta şablon okumasını reddediyor", "", f, t); await close(c); },
  async "7b kısa süreli şablon, okunuyor"() { const c = await open(); const tpl = c.fake.state.templates.find(x => x.name === "destekofis_ekstre"); tpl.message_send_ttl_seconds = 3600; const ids = await people(c, 3); must(await c.api.post(URLS.batches, { kind: "statement", ids, preset: "thisMonth" })); await run(c, 60_000); c.store.setSetting("whatsapp.hookSeen", new Date(c.clock.ms()).toISOString()); c.store.setSetting("whatsapp.hookSeenMode", "manual");
    const f = calls.length; const t = await run(c, 24 * H); report("7b teslim bekliyor + şablon süresi 1 saat, okuma olağan", `durumlar ${JSON.stringify(c.store.all("SELECT state, COUNT(*) AS n FROM wa_jobs GROUP BY state"))}`, f, t); await close(c); },
  async "8 Meta adres kaydını reddediyor"() { const c = await open(); c.fake.state.failNext = { sticky: true, match: /subscribed_apps/, status: 400, body: { error: { message: "(#200) Permissions error", type: "OAuthException", code: 200 } } }; const f = calls.length; const t = await run(c, 24 * H); report("8 Meta adres kaydını reddediyor", "", f, t); await close(c); },
  async "9 yeniden açılış"() { const { mkdtempSync } = await import("node:fs"); const dir = mkdtempSync(path.join(process.env.TMPDIR, "ac-")); const dataDir = path.join(dir, "data"), backupDir = path.join(dir, "backups");
    let c = await open({ dataDir, backupDir }); await run(c, 2 * H); let now = c.clock.ms(); const fake = c.fake; Date.now = realNow; await c.server.close(); const out = [];
    for (let i = 0; i < 4; i += 1) { now += (i < 2 ? 10 * 60_000 : 2 * H); const f = calls.length; c = await open({ dataDir, backupDir, fake, connect: false, ack: false, office: null, now: { time: new Date(now).toISOString(), fixed: true } }); await run(c, 5 * 60_000); now = c.clock.ms(); out.push(`${i < 2 ? "10 dk" : "2 sa"} kapalı kaldıktan sonra ilk 5 dk: ${calls.length - f}`); Date.now = realNow; await c.server.close(); }
    console.log(`\n## 9 yeniden açılış: ${out.join(" · ")}`); await fake.close(); },
  async "10 iki şirket, aynı numara, ileti yok"() { const { c, two } = await pair(); const f = calls.length; const t = await run(c, 24 * H); report("10 iki şirket, aynı numara, ileti yok", `işçideki kuyruk ${c.wa.scheduler.size()}`, f, t); await close(c); void two; },
  async "10b iki şirket, ikisinde de bekleyen ileti"() { const { c, q } = await pair(); must(await c.api.put(URLS.sending, { dailyCap: 1 })); must(await c.api.put(`${URLS.sending}?${q}`, { dailyCap: 1 })); const ids = await people(c, 5); const ids2 = [];
    for (let i = 1; i <= 5; i += 1) ids2.push(must(await c.api.post(`/api/workspace/accounts?${q}`, { name: `Öbür Kişi ${i}`, phone: `0500 111 33 0${i}`, openingBalance: "100" })).id);
    const f = calls.length; must(await c.api.post(URLS.batches, { kind: "statement", ids, preset: "thisMonth" })); must(await c.api.post(`${URLS.batches}?${q}`, { kind: "statement", ids: ids2, preset: "thisMonth" }));
    const t = await run(c, 24 * H - 60_000); report("10b iki şirket, ikisinde de bekleyen ileti", `kuyruk ${c.wa.scheduler.size()}`, f, t); await close(c); },
  async "11 ekran açık"() { const c = await open(); await run(c, 60_000); const f = calls.length; for (const u of [URLS.conn, URLS.ack, URLS.batches, URLS.stats, URLS.sending, "/api/workspace/whatsapp/sending-status", "/api/workspace/whatsapp/templates", "/api/workspace/whatsapp/app-webhook"]) { const r = await c.api.get(u); console.log(u, r.status); } console.log(`## 11 ekranların okuma uçları: ${calls.length - f} Meta çağrısı`); await close(c); },
};
for (const [name, fn] of Object.entries(S)) if (!only || new RegExp(only).test(name)) { try { await fn(); } catch (e) { Date.now = realNow; console.log(`\n## ${name}: DÜŞTÜ ${e.stack}`); } }
process.exit(0);
