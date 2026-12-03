// 2.5.2 D4c TUR 1 — DEVRİ GERİ AL'ın HIZ ÖLÇÜMÜ (test DEĞİL; ders 47, 52, 53). Kullanım (veri klasörünün KOPYASIYLA; ölçüm `flock -x <not defteri>/olcum.lock` altında, yük ≤ 2):
//   node test/devir-d4c1-hiz-olcum.mjs <data klasörü kopyası> <K> <bugün> [002]
// Önce takaslı devir (YALNIZ ÖLÇÜM: olcumSartAtla — ana oturumun 100 bin eğitim verisi takas şartında durur; D4b tur 2 hız ölçümüyle aynı), sonra Geri Al: ön bilgi (sayım iş parçacığında),
// başlatma ve her adımın süresi + 'olay döngüsü en çok' (bütçe 50 ms). Çıktı JSON (yük başta / sonda — ders 52).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { apiOf } from "./banka-210-ortak.mjs";
import { ADMIN_PASSWORD, loginAdmin, startTestServer } from "./helpers.mjs";

const routes = await import("../server/routes/devir.mjs");
const [dataDir, K = "2025-12-31", today = "2026-10-10", which = "002"] = process.argv.slice(2);
if (!dataDir || !existsSync(path.join(dataDir, "destekofis.sqlite"))) throw new Error("kullanım: devir-d4c1-hiz-olcum.mjs <data klasörü> <K> <bugün> [002]");
const load = () => readFileSync("/proc/loadavg", "utf8").trim();
const loadStart = load();
const server = await startTestServer({ dataDir, backupDir: path.join(path.dirname(dataDir), "backups-olcum"), now: { time: `${today}T10:00:00+03:00`, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = apiOf(await loginAdmin(server));
const company = (server.app.companies.list().find(item => item.code === which) || {}).id;
if (!company) throw new Error(`şirket yok: ${which}`);
const q = which === "001" ? "" : `?hofCompany=${company}`;
await api.get(`/api/workspace/cash${q}`);
const wait = async (url, done = job => job.state !== "running") => {
  for (;;) {
    const job = (await api.get(url)).data;
    if (done(job)) return job;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
};
// 1. Devir (ölçülmez — D4b tur 2 ölçtü).
const started = await api.post("/api/admin/devir/preview", { company, cutoff: K, option: "borc-alacak" });
const preview = await wait(`/api/admin/devir/preview/${started.data.id}`);
routes.__devirUygulamaTest.olcumSartAtla = true;
let devir;
try {
  const res = await api.post("/api/admin/devir/uygula", { company, cutoff: K, option: "borc-alacak", previewId: preview.id });
  if (res.status !== 200) throw new Error(`devir başlatılamadı: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
  devir = await wait(`/api/admin/devir/uygula/${res.data.id}`);
} finally {
  routes.__devirUygulamaTest.olcumSartAtla = false;
}
if (devir.state !== "done") throw new Error(`devir bitmedi: ${JSON.stringify(devir.nedenler || []).slice(0, 600)}`);
// 2. Geri Al (ölçülür).
const loop = monitorEventLoopDelay({ resolution: 10 });
loop.enable();
const stages = [];
let stage = "on-bilgi";
let stageAt = performance.now();
const close = next => {
  stages.push({ asama: stage, ms: Math.round(performance.now() - stageAt), olayDongusuEnCokMs: Math.round(loop.max / 1e6), p99Ms: Math.round(loop.percentile(99) / 1e6) });
  loop.reset();
  stage = next;
  stageAt = performance.now();
};
const total0 = performance.now();
const info = (await api.get(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(company)}`)).data;
close("baslat");
routes.__devirUygulamaTest.izle = asama => close(asama);
let undo;
try {
  const code = server.app.companies.get(company).code;
  const res = await api.post("/api/admin/devir/geri-al", { company, confirm: code, onay: "GERİ AL", password: ADMIN_PASSWORD, gerekce: "Hız ölçümü", kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
  if (res.status !== 200) throw new Error(`geri al başlatılamadı: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
  undo = await wait(`/api/admin/devir/geri-al/${res.data.id}`);
} finally {
  routes.__devirUygulamaTest.izle = null;
}
close("ilk-okuma");
if (which !== "001") await api.get(`/api/workspace/cash${q}`);
close("son");
loop.disable();
console.log(JSON.stringify({
  K, today, sirket: which, yukBasta: loadStart, yukSonda: load(), toplamGeriAlMs: Math.round(performance.now() - total0), durum: undo?.state,
  nedenler: (undo?.nedenler || []).map(item => item.baslik), uyarilar: (undo?.uyarilar || []).map(item => item.baslik), onBilgiNedenleri: (info.nedenler || []).map(item => item.baslik),
  sonrakiKayit: info.sonrakiKayit ? { toplam: info.sonrakiKayit.toplam, eklenen: info.sonrakiKayit.eklenen, degisen: info.sonrakiKayit.degisen, silinen: info.sonrakiKayit.silinen } : null,
  asamalar: stages,
}, null, 1));
await server.app.close();
process.exit(0);
