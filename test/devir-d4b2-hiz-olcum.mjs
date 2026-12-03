// 2.5.2 D4b TUR 2 — HIZ VE OLAY DÖNGÜSÜ ÖLÇÜMÜ (kalıcı test DEĞİL; npm test'e girmez — .test.mjs değil). Ders 47, 52, 53; görev maddeleri 5–6.
// TAM AKIŞ uçlardan (ön izleme → takaslı devir: kip → devir yedeği → alan → iş parçacığı (kopya, plan, arşiv, yeni yıl, değişmezler) → takas → [002: yeniden açılış]) ana oturumun temiz
// 100 bin verisinin KOPYASINDA. Ana iş parçacığının olay döngüsü gecikmesi AŞAMA AŞAMA (her aşama geçişinde histogram okunur ve sıfırlanır — __devirUygulamaTest.izle).
// 100 bin eğitim verisi takas şartında (bekleyen değişmez: açık kalem — D4a TUR 2; hesabı atanmamış 102.00 / 108.00) durduğundan ölçümde şart ATLANIR (olcumSartAtla — YALNIZ ÖLÇÜM;
// takasın süresi dosya boyuna bağlı, değişmezlere değil) — raporda yazılır. Kullanım (ölçüm kilidiyle):
//   flock -x <not defteri>/olcum.lock node test/devir-d4b2-hiz-olcum.mjs <veri kopyası (data/)> <K> <bugün> <şirket: 001 | 002>
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { apiOf } from "./banka-210-ortak.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const routes = await import("../server/routes/devir.mjs");
const [dataDir, K = "2025-12-31", today = "2026-10-10", which = "002"] = process.argv.slice(2);
if (!dataDir || !existsSync(path.join(dataDir, "destekofis.sqlite"))) throw new Error("kullanım: devir-d4b2-hiz-olcum.mjs <data klasörü> <K> <bugün> <001|002>");
const load = () => readFileSync("/proc/loadavg", "utf8").trim();
const loadStart = load();
let t = performance.now();
const server = await startTestServer({ dataDir, backupDir: path.join(path.dirname(dataDir), "backups-olcum"), now: { time: `${today}T10:00:00+03:00`, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
// Ölçüm verisinin yönetici parolası ortam değişkeninden (OLCUM_PAROLA — veri setini üreten betikten okunur; depoya yazılmaz); yoksa testlerin parolası.
const api = process.env.OLCUM_PAROLA
  ? await (async () => {
      const client = server.client();
      const result = await client.login(process.env.OLCUM_KULLANICI || "admin", process.env.OLCUM_PAROLA);
      if (result.status !== 200) throw new Error(`ölçüm verisine giriş yapılamadı (${result.status})`);
      return apiOf(client);
    })()
  : apiOf(await loginAdmin(server));
const company = (server.app.companies.list().find(item => item.code === which) || {}).id;
if (!company) throw new Error(`şirket yok: ${which}`);
const q = which === "001" ? "" : `?hofCompany=${company}`;
// Şirket önce açılır (bekleyen göç — ölçüme girmez).
await api.get(`/api/workspace/cash${q}`);
const openMs = Math.round(performance.now() - t);
const loop = monitorEventLoopDelay({ resolution: 10 });
loop.enable();
const stages = [];
let stage = "on-izleme";
let stageAt = performance.now();
const close = next => {
  stages.push({ asama: stage, ms: Math.round(performance.now() - stageAt), olayDongusuEnCokMs: Math.round(loop.max / 1e6), p99Ms: Math.round(loop.percentile(99) / 1e6) });
  loop.reset();
  stage = next;
  stageAt = performance.now();
};
t = performance.now();
const started = await api.post("/api/admin/devir/preview", { company, cutoff: K, option: "borc-alacak" });
let preview;
for (;;) {
  preview = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
  if (preview.state !== "running") break;
  await new Promise(resolve => setTimeout(resolve, 200));
}
close("baslat");
routes.__devirUygulamaTest.izle = asama => close(asama);
routes.__devirUygulamaTest.olcumSartAtla = true;
const total0 = performance.now();
let job;
try {
  const res = await api.post("/api/admin/devir/uygula", { company, cutoff: K, option: "borc-alacak", previewId: preview.id });
  if (res.status !== 200) throw new Error(`başlatılamadı: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
  for (;;) {
    job = (await api.get(`/api/admin/devir/uygula/${res.data.id}`)).data;
    if (job.state !== "running") break;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
} finally {
  routes.__devirUygulamaTest.izle = null;
  routes.__devirUygulamaTest.olcumSartAtla = false;
}
close("yeniden-acilis");
// 002: yeni yıl dosyasıyla şirketin yeniden açılışı (ilk istek) — ana iş parçacığında.
if (which !== "001" && job.state === "done") await api.get(`/api/workspace/cash${q}`);
close("son");
loop.disable();
const totalMs = Math.round(performance.now() - total0);
console.log(JSON.stringify({
  K, today, sirket: which, yukBasta: loadStart, yukSonda: load(), acilisMs: openMs, toplamDevirMs: totalMs,
  durum: job?.state, nedenler: (job?.nedenler || []).map(item => item.baslik), uyarilar: (job?.uyarilar || []).map(item => item.baslik), takas: job?.takas ? { yontem: job.takas.yontem, adimlar: job.takas.adimlar, canliKopyaIleAyni: job.takas.canliKopyaIleAyni ?? null } : null,
  isParcacigiSureleri: job?.sonuc?.sureler || null, asamalar: stages, dosyaBoylari: job?.sonuc?.dosyalar ? Object.fromEntries(Object.entries(job.sonuc.dosyalar).map(([key, value]) => [key, value.boy])) : null,
}, null, 1));
await server.app.close();
process.exit(0);
