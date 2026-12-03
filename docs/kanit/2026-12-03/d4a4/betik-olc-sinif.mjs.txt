// D4a TUR 4 — 100 bin veride devir sınıf tablosu: taslaklar programın KENDİ API'siyle silinir → ön izleme → kuru koşu (uygula-dene) → (istenirse) takaslı devir.
// D4a TUR 3'ün olc-devir.mjs'inden (docs/kanit/2026-12-03/d4a3/olc-devir.mjs.txt); fark: okuma ölçümü yok, değişmezlerin ayrıntısı KESİLMEDEN yazılır, takas sonrası yeni yıl Mutabakat'ı
// yeniden açılan uygulamada okunur.
// Kullanım: OLCUM_PAROLA=... node olc-sinif.mjs <kod kökü> <veri kopyası> <çıktı.json> [takas]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile, mode] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
if (!PASS) throw new Error("OLCUM_PAROLA yok");
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
console.log(`kod ${root} · TZ ${process.env.TZ} · yük ${load()}`);
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const open = async () => {
  const app = createApp({
    dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2027-01-10T12:00:00+03:00", moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
  return { app, client };
};
// "zorla": TANI içindir, KABUL değil — routes/devir.mjs __devirUygulamaTest.olcumSartAtla (ölçüm kancası) ile takas değişmez / yazılamayan tutar şartına bakmadan uygulanır; yeni yıl dosyası
// kalan sınıfların kök nedeni için okunur. Kabul koşusunda ("takas") kanca KAPALI.
if (mode === "zorla") (await import(pathToFileURL(path.join(root, "server", "routes", "devir.mjs")).href)).__devirUygulamaTest.olcumSartAtla = true;
let { app, client } = await open();
const body = res => (res.data && typeof res.data === "object" && res.data.ok === true ? res.data.data : res.data);
const K = "2026-12-31";
const drafts = app.store.all("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?", K).map(row => row.id);
let failed = 0;
for (const id of drafts) if ((await client.del(`/api/workspace/invoices/${id}`)).status !== 200) failed += 1;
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
const out = { load: load(), drafts: drafts.length, failed };
let s = performance.now();
const st = await start("/api/admin/devir/preview", base);
const preview = st?.id ? { ...(await poll(`/api/admin/devir/preview/${st.id}`, 900_000)), id: st.id } : { state: `başlamadı ${JSON.stringify(st)}` };
out.previewMs = Math.round(performance.now() - s);
out.previewState = preview.state;
out.onDenetim = preview?.result?.onDenetim || null;
const stops = (preview?.result?.onDenetim?.durdurur || []).map(item => item.kod);
console.log(`ön izleme ${preview.state} ${out.previewMs} ms · DURDURUR ${JSON.stringify(stops)}`);
if (preview.state === "done" && !stops.length) {
  s = performance.now();
  const dst = await start("/api/admin/devir/uygula-dene", { ...base, previewId: preview.id });
  const dry = dst?.id ? await poll(`/api/admin/devir/uygula-dene/${dst.id}`, 1_800_000) : { state: `başlamadı ${JSON.stringify(dst)}` };
  out.dryMs = Math.round(performance.now() - s);
  out.dryState = dry.state;
  out.dryDegismezler = dry?.sonuc?.degismezler || null;
  out.dryError = dry?.error || dry?.nedenler || null;
  const reds = (dry?.sonuc?.degismezler || []).filter(row => !row.ok);
  console.log(`kuru koşu ${dry.state} ${out.dryMs} ms · kırmızı değişmez ${reds.map(row => row.kod).join(", ") || "YOK"}`);
  if (mode === "takas" || mode === "zorla") {
    const p2 = await poll(`/api/admin/devir/preview/${(await start("/api/admin/devir/preview", base)).id}`, 900_000);
    s = performance.now();
    const tst = await start("/api/admin/devir/uygula", { ...base, previewId: p2.id });
    const job = tst?.id ? await poll(`/api/admin/devir/uygula/${tst.id}`, 1_800_000) : { state: `başlamadı ${JSON.stringify(tst)}` };
    out.takasMs = Math.round(performance.now() - s);
    out.takas = job;
    console.log(`takas ${job.state} ${out.takasMs} ms · ${JSON.stringify(job.nedenler || job.error || "").slice(0, 3000)}`);
    if (job.state === "done") {
      await app.close();
      ({ app, client } = await open());
      const mut = body(await client.get("/api/workspace/ledger/integrity"));
      if (mut && Array.isArray(mut.checks)) mut.kirmizi = mut.checks.filter(check => check.ok === false);
      delete mut?.log;
      out.yeniYilMutabakat = mut;
      console.log(`yeni yıl Mutabakat: ${JSON.stringify(mut).slice(0, 2000)}`);
    }
  }
}
out.loadEnd = load();
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`yük (sonda) ${load()}`);
await app.close();
