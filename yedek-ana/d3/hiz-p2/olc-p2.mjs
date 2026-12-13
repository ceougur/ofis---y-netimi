// 2.5.3 P2 + P2b hız kabulü (13.12.2026, ana oturum; ders 47 / 52 / 53 (a)) — KDV mahsubu / KDV Özeti / devir ön denetimi ve planı (P2: vat-carry yürüyüşü, preflight,
// plan, plan-reader, iletiler, general-ledger, routes/tax, routes/devir; P2b: K−2, açılış artığı, kalemsiz iade bölmesi). olc-p4b.mjs'in açılış / ölçüm / devir adımları AYNEN;
// okuma listesi KDV yolları. Akış: devirsiz okumalar (mahsupsuz) → 72 ay mahsup (her biri ayrı süre) → devirsiz okumalar (mahsuplu) → ön izleme → kuru koşu → ön izleme → takas →
// yeniden açılış → devirli okumalar. Aynı betik TABAN ve YENİ ağaçta (ABBA).
// Kullanım: node olc-p2.mjs <kod kökü> <veri kopyası (TAZE temiz-100k)> <çıktı.json>
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { createHash } from "node:crypto";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile] = process.argv.slice(2);
if (!root || !dir || !outFile) throw new Error("kullanım: node olc-p2.mjs <kod kökü> <veri kopyası> <çıktı.json>");
const PASS = "Kapi-Olcum-2026!"; // temiz-100k'yı üreten aracın SABİT test parolası (olc-k8.mjs ile aynı)
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, yukBasta: load(), olcum: {} };
console.log(`kod ${root} · TZ ${process.env.TZ} · yük ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const { accountMovements } = await import(pathToFileURL(path.join(root, "server", "lib", "account-movements.mjs")).href);
const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
const open = async () => {
  loop.reset();
  const s = performance.now();
  const app = createApp({
    dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
  return { app, client, ms: Math.round(performance.now() - s), loop: Math.round(loop.max / 1e6) };
};
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !/(^at$|At$|Ms$|^ms$|duration|elapsed|checkedAt|generatedAt|took|^an$|^now$)/i.test(key)).map(([key, v]) => [key, strip(v)])) : value);
const sha = value => createHash("sha256").update(typeof value === "string" ? value : JSON.stringify(strip(value))).digest("hex").slice(0, 16);
const median = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
const rowsOf = data => (Array.isArray(data?.rows) ? data.rows.length : Array.isArray(data?.items) ? data.items.length : null);
let { app, client, ms: acilisMs, loop: acilisLoop } = await open();
out.olcum.acilisDevirsiz = { ms: [acilisMs], medyan: acilisMs, donguEnCok: acilisLoop };
console.log(`açılış (devirsiz) ${acilisMs} ms · döngü ${acilisLoop} · sürüm ${app.store.get("PRAGMA user_version").user_version}`);
const measure = async (tag, url, { binary = false } = {}) => {
  const ms = [], loops = [], shas = new Set();
  let status = 0, satir = null;
  for (let i = 0; i < 3; i += 1) {
    loop.reset();
    const s0 = performance.now();
    const res = binary ? await client.raw("GET", url) : await client.get(url);
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    status = res.status;
    const data = binary ? `${res.status}:${res.buffer.length} bayt` : body(res);
    satir = binary ? null : rowsOf(data);
    shas.add(binary ? data : sha(data));
  }
  out.olcum[tag] = { status, ms, ilk: ms[0], medyan: median(ms), donguEnCok: Math.max(...loops), ozet: [...shas].join("|"), satir, url };
  console.log(`${tag}: ${status} · ms ${ms.join(" / ")} (medyan ${median(ms)}) · döngü en çok ${Math.max(...loops)} · özet ${[...shas].join("|")} · satır ${satir}`);
};
const READS = [
  ["kdvOzetiTum", "/api/workspace/report-center/kdv-ozeti?preset=all"],
  ["kdvOzeti2026", "/api/workspace/report-center/kdv-ozeti?from=2026-01-01&to=2026-12-31"],
  ["vergiOdemesi", "/api/workspace/tax"],
  ["mahsupListesi", "/api/workspace/tax/vat-offset"],
  ["mahsupOnIzleme202612", "/api/workspace/tax/vat-offset?month=2026-12"],
  ["mahsupOnIzleme202701", "/api/workspace/tax/vat-offset?month=2027-01"],
  ["siraylaPlan2026", "/api/workspace/tax/vat-offset/sequential?year=2026"],
];
for (const [tag, url] of READS) await measure(`mahsupsuz-${tag}`, url);
// Devir (programın kendi yolu; olc-birlesik-d.mjs ile aynı adımlar).
const K = "2026-12-31";
const drafts = app.store.all("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", K).map(row => row.id);
let failed = 0;
for (const id of drafts) if ((await client.del(`/api/workspace/invoices/${id}`)).status !== 200) failed += 1;
out.taslak = { sayi: drafts.length, basarisiz: failed };
console.log(`taslak silme: ${drafts.length} taslak, ${failed} başarısız (hazırlık)`);
const poll = async (url, limitMs) => {
  const deadline = Date.now() + limitMs;
  let last;
  while (Date.now() < deadline) {
    last = body(await client.get(url));
    if (last?.state && last.state !== "running") return last;
    await new Promise(res => setTimeout(res, 300));
  }
  return { ...last, state: "zaman-asimi" };
};
const start = async (url, payload) => body(await client.post(url, payload));
const base = { company: "sirket-001", cutoff: K, option: "borc-alacak" };
out.mahsup = 0;
{
  const ms = [], loops = [], codes = {};
  for (let i = 0; i < 72; i += 1) {
    const month = `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
    loop.reset();
    const s0 = performance.now();
    const res = await client.post("/api/workspace/tax/vat-offset", { month });
    ms.push(Math.round(performance.now() - s0));
    loops.push(Math.round(loop.max / 1e6));
    codes[res.status] = (codes[res.status] || 0) + 1;
    if (res.status === 200) out.mahsup += 1;
  }
  out.olcum.mahsupYazimi = { ms, toplam: ms.reduce((a, b) => a + b, 0), medyan: median(ms), enCok: Math.max(...ms), donguEnCok: Math.max(...loops), kodlar: codes };
  console.log(`mahsup: ${out.mahsup} ay yazıldı · toplam ${out.olcum.mahsupYazimi.toplam} ms · medyan ${median(ms)} · en çok ${Math.max(...ms)} · döngü en çok ${Math.max(...loops)} · kodlar ${JSON.stringify(codes)}`);
}
for (const [tag, url] of READS) await measure(`mahsuplu-${tag}`, url);
const previewRun = async tag => {
  loop.reset();
  const s = performance.now();
  const st = await start("/api/admin/devir/preview", base);
  const p = st?.id ? { ...(await poll(`/api/admin/devir/preview/${st.id}`, 900_000)), id: st.id } : { state: `başlamadı ${JSON.stringify(st)}` };
  out.olcum[tag] = { ms: [Math.round(performance.now() - s)], donguEnCok: Math.round(loop.max / 1e6), state: p.state, durdurur: (p?.result?.onDenetim?.durdurur || []).map(item => item.kod) };
  console.log(`${tag} ${p.state} ${out.olcum[tag].ms[0]} ms · döngü ${out.olcum[tag].donguEnCok} · DURDURUR ${JSON.stringify(out.olcum[tag].durdurur)}`);
  return p;
};
const p2 = await previewRun("onIzleme1");
if (p2.state !== "done" || out.olcum.onIzleme1.durdurur.length) throw new Error(`ön izleme ${p2.state} ${JSON.stringify(out.olcum.onIzleme1.durdurur)}`);
{
  loop.reset();
  const s = performance.now();
  const dst = await start("/api/admin/devir/uygula-dene", { ...base, previewId: p2.id });
  const dry = dst?.id ? await poll(`/api/admin/devir/uygula-dene/${dst.id}`, 1_800_000) : { state: `başlamadı ${JSON.stringify(dst)}` };
  out.olcum.kuruKosu = { ms: [Math.round(performance.now() - s)], donguEnCok: Math.round(loop.max / 1e6), state: dry.state, kirmizi: (dry?.sonuc?.degismezler || []).filter(row => !row.ok).map(row => row.kod) };
  console.log(`kuru koşu ${dry.state} ${out.olcum.kuruKosu.ms[0]} ms · kırmızı değişmez ${out.olcum.kuruKosu.kirmizi.join(", ") || "YOK"}`);
  if (dry.state !== "done") throw new Error(`kuru koşu ${dry.state}`);
}
const p3 = await previewRun("onIzleme2");
await measure("onIzlemeDevirRaporuPdf", `/api/admin/devir/preview/${p3.id}/report.pdf`, { binary: true });
await measure("onIzlemeDevirRaporuXlsx", `/api/admin/devir/preview/${p3.id}/report.xlsx`, { binary: true });
{
  loop.reset();
  const s = performance.now();
  const tst = await start("/api/admin/devir/uygula", { ...base, previewId: p3.id });
  const job = tst?.id ? await poll(`/api/admin/devir/uygula/${tst.id}`, 1_800_000) : { state: `başlamadı ${JSON.stringify(tst)}` };
  out.olcum.takas = { ms: [Math.round(performance.now() - s)], donguEnCok: Math.round(loop.max / 1e6), state: job.state, nedenler: job.nedenler || job.error || null };
  console.log(`takas ${job.state} ${out.olcum.takas.ms[0]} ms · ${JSON.stringify(job.nedenler || job.error || "").slice(0, 600)}`);
  if (job.state !== "done") throw new Error(`takas ${job.state}`);
}
await app.close();
({ app, client, ms: acilisMs, loop: acilisLoop } = await open());
out.olcum.acilisDevirli = { ms: [acilisMs], medyan: acilisMs, donguEnCok: acilisLoop };
console.log(`açılış (devirli) ${acilisMs} ms · döngü ${acilisLoop}`);
for (const [tag, url] of READS) await measure(`devirli-${tag}`, url);
out.yukSonda = load();
out.gecerli = Number(out.yukBasta.split(" ")[0]) <= 2 ? "evet" : "HAYIR (1 dk yük > 2)";
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`bitti · geçerli ${out.gecerli} · yük başta ${out.yukBasta} · sonda ${out.yukSonda}`);
await app.close();
process.exit(0);
