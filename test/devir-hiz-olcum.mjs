// 2.5.2 A 20 (H1) — DEVİR ÖN İZLEMESİ VE TAKASLI DEVRİN ANA İŞ PARÇACIĞI ÖLÇÜMÜ (kalıcı test DEĞİL; npm test'e girmez — .test.mjs değil). Ders 15, 47, 52, 53.
// D4b tur 2 ölçüm betiğinden (test/devir-d4b2-hiz-olcum.mjs) farkı: (1) İSTEMCİ AYRI İŞ PARÇACIĞINDA — yanıtların ayrıştırılması (ön izlemenin büyük sonucu dahil) ölçülen
// ana iş parçacığına girmez (üretimde istemci tarayıcıdır); ana iş parçacığında yalnız sunucu çalışır. (2) Aşama adları uçlarda tanımlı DÖNEMLERE göre (iş parçacığının hangi
// adımı sürerken ana iş parçacığı ne kadar durdu): 'isParcacigi:<adım>' = iş parçacığı o adımı yaparken. (3) 30 ms'yi aşan her durma ZAMANIYLA yazılır (aşama + an); PROFIL=<dosya>
// verilirse ana iş parçacığının CPU profili (inspector, 1 ms örnekleme) yazılır — durmanın hangi çağrıda olduğu tools-dışı çözümleyiciyle okunur (test/devir-hiz-profil-coz.mjs).
// Kullanım (ölçüm kilidiyle, veri kopyasında):
//   flock -x <not defteri>/olcum.lock node test/devir-hiz-olcum.mjs <data klasörü kopyası> <K> <bugün> <001|002> [onizleme|devir|rapor]
//   Ortam: OLCUM_PAROLA (ölçüm verisinin yönetici parolası; depoya yazılmaz), URETIM=1 (üretim ayarları: moneyStrict / gateVerify kapalı, rapor iş parçacığı açık), PROFIL=<.cpuprofile>.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

if (!isMainThread && workerData?.devirHizIstemci) {
  // ---------- İSTEMCİ (ayrı iş parçacığı): bütün HTTP istekleri ve yanıt ayrıştırması burada ----------
  const { createClient } = await import("./helpers.mjs");
  const { base, user, password, company, K, kip } = workerData;
  const client = createClient(base);
  const say = (ad, ek = {}) => parentPort.postMessage({ ad, ...ek });
  const must = async (label, promise) => {
    const res = await promise;
    if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 600)}`);
    return res.data?.data ?? res.data;
  };
  const wait = async (url, done = job => job.state !== "running") => {
    for (;;) {
      const job = await must(url, client.get(url));
      if (done(job)) return job;
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  };
  try {
    await must("giriş", client.login(user, password));
    say("giris");
    const started = await must("ön izleme", client.post("/api/admin/devir/preview", { company, cutoff: K, option: "borc-alacak" }));
    const preview = await wait(`/api/admin/devir/preview/${started.id}`);
    const sonucBoyu = JSON.stringify(preview.result || null).length;
    say("onizleme-bitti", { state: preview.state, sonucBoyu, durdurur: (preview.result?.onDenetim?.durdurur || []).map(item => item.baslik || item.kod), zamanlama: preview.result?.zamanlama || null });
    if (kip === "rapor") {
      for (const tur of ["pdf", "xlsx"]) {
        say(`rapor-${tur}-basladi`);
        const res = await client.raw("GET", `/api/admin/devir/preview/${preview.id}/report.${tur}`);
        say(`rapor-${tur}-bitti`, { status: res.status, boy: res.buffer.length });
      }
    }
    if (kip !== "devir") {
      say("son");
    } else {
      const res = await client.post("/api/admin/devir/uygula", { company, cutoff: K, option: "borc-alacak", previewId: preview.id });
      if (res.status !== 200) throw new Error(`başlatılamadı: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
      say("baslatildi");
      const job = await wait(`/api/admin/devir/uygula/${res.data.data.id}`);
      say("son", { job: { state: job.state, nedenler: (job.nedenler || []).map(item => item.baslik), uyarilar: (job.uyarilar || []).map(item => item.baslik), takas: job.takas ? { yontem: job.takas.yontem, canliKopyaIleAyni: job.takas.canliKopyaIleAyni ?? null } : null, sureler: job.sonuc?.sureler || null, dosyalar: job.sonuc?.dosyalar ? Object.fromEntries(Object.entries(job.sonuc.dosyalar).map(([key, value]) => [key, { boy: value.boy, sha256: value.sha256 }])) : null } });
    }
  } catch (error) {
    say("hata", { message: String(error?.stack || error) });
  }
} else if (isMainThread) {
  // ---------- SUNUCU (ana iş parçacığı — ölçülen) ----------
  const { startTestServer, ADMIN_PASSWORD } = await import("./helpers.mjs");
  const routes = await import("../server/routes/devir.mjs");
  const [dataDir, K = "2025-12-31", today = "2026-10-10", which = "001", kip = "devir"] = process.argv.slice(2);
  if (!dataDir || !existsSync(path.join(dataDir, "destekofis.sqlite"))) throw new Error("kullanım: devir-hiz-olcum.mjs <data klasörü> <K> <bugün> <001|002> [onizleme|devir|rapor]");
  const load = () => readFileSync("/proc/loadavg", "utf8").trim();
  const loadStart = load();
  const uretim = process.env.URETIM === "1";
  const t0 = performance.now();
  const server = await startTestServer({
    dataDir,
    backupDir: path.join(path.dirname(dataDir), "backups-olcum"),
    now: { time: `${today}T10:00:00+03:00`, fixed: true },
    env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" },
    ...(uretim ? { moneyStrict: false, gateVerify: false, reportWorker: true, legacyCasePayments: false, legacyTableTransfer: false } : {}),
  });
  const company = (server.app.companies.list().find(item => item.code === which) || {}).id;
  if (!company) throw new Error(`şirket yok: ${which}`);
  // Şirket önce açılır (bekleyen göç — ölçüme girmez); açılış ana iş parçacığında, istemcisiz (uygulama örneği doğrudan).
  server.app.companies.get?.(company);
  const acilisAt = performance.now();
  {
    const { createClient } = await import("./helpers.mjs");
    const warm = createClient(server.base);
    const login = await warm.login(process.env.OLCUM_KULLANICI || "admin", process.env.OLCUM_PAROLA || ADMIN_PASSWORD);
    if (login.status !== 200) throw new Error(`giriş yapılamadı (${login.status})`);
    const res = await warm.raw("GET", `/api/workspace/cash${which === "001" ? "" : `?hofCompany=${company}`}`);
    if (res.status !== 200) throw new Error(`şirket açılamadı (${res.status})`);
  }
  const acilisMs = Math.round(performance.now() - acilisAt);
  // Profil (isteğe bağlı): yalnız ana iş parçacığı.
  let session = null;
  if (process.env.PROFIL) {
    const inspector = await import("node:inspector/promises");
    session = new inspector.Session();
    session.connect();
    await session.post("Profiler.enable");
    await session.post("Profiler.setSamplingInterval", { interval: 1000 });
    await session.post("Profiler.start");
  }
  const loop = monitorEventLoopDelay({ resolution: 10 });
  loop.enable();
  const stages = [];
  const stalls = [];
  let stage = "on-izleme";
  let stageAt = performance.now();
  const startAt = performance.now();
  const close = next => {
    stages.push({ asama: stage, basMs: Math.round(stageAt - startAt), ms: Math.round(performance.now() - stageAt), olayDongusuEnCokMs: Math.round(loop.max / 1e6), p99Ms: Math.round(loop.percentile(99) / 1e6) });
    loop.reset();
    stage = next;
    stageAt = performance.now();
  };
  // Zamanlı durma kaydı: 10 ms'lik zincir; gecikme > 30 ms → { aşama, an (ms, ölçüm başından), gecikme }.
  let expected = performance.now() + 10;
  let watching = true;
  const tick = () => {
    const at = performance.now();
    const late = at - expected;
    if (late > 30) stalls.push({ asama: stage, anMs: Math.round(at - late - startAt), gecikmeMs: Math.round(late) });
    expected = performance.now() + 10;
    if (watching) setTimeout(tick, 10);
  };
  setTimeout(tick, 10);
  // Aşama adları: iş parçacığının bildirdiği adım BİTTİ demektir (devir-worker step(): adım bittikten sonra bildirir) → sonraki dönem 'isParcacigi:<sonraki adım>'.
  const SONRAKI = { kip: "ana:yedek", yedek: "ana:alan-denetimi", alan: "isParcacigi:kopya", kopya: "isParcacigi:plan", plan: "isParcacigi:arsiv", arsiv: "isParcacigi:yeni-yil", "yeni-yil": "isParcacigi:degismez+rapor", degismez: "ana:sonuc+ozet" };
  routes.__devirUygulamaTest.izle = asama => close(SONRAKI[asama] || `ana:${asama}->`);
  const istemci = new Worker(new URL(import.meta.url), { workerData: { devirHizIstemci: true, base: server.base, user: process.env.OLCUM_KULLANICI || "admin", password: process.env.OLCUM_PAROLA || ADMIN_PASSWORD, company, K, kip } });
  const olaylar = [];
  const sonuc = await new Promise((resolve, reject) => {
    istemci.on("message", message => {
      olaylar.push({ ad: message.ad, anMs: Math.round(performance.now() - startAt) });
      if (message.ad === "onizleme-bitti") {
        close(kip === "devir" ? "ana:baslat" : "son");
        olaylar.at(-1).bilgi = { state: message.state, sonucBoyu: message.sonucBoyu, durdurur: message.durdurur, zamanlama: message.zamanlama };
      } else if (message.ad.startsWith("rapor-") && message.ad.endsWith("-basladi")) close(message.ad.replace("-basladi", ""));
      else if (message.ad.startsWith("rapor-") && message.ad.endsWith("-bitti")) {
        close("son");
        olaylar.at(-1).bilgi = { status: message.status, boy: message.boy };
      } else if (message.ad === "son") resolve(message.job || null);
      else if (message.ad === "hata") reject(new Error(message.message));
    });
    istemci.once("error", reject);
  });
  close("son");
  routes.__devirUygulamaTest.izle = null;
  watching = false;
  loop.disable();
  if (session) {
    const { profile } = await session.post("Profiler.stop");
    writeFileSync(process.env.PROFIL, JSON.stringify(profile));
    session.disconnect();
  }
  await istemci.terminate();
  const toplamMs = Math.round(performance.now() - startAt);
  // Histogram aşama sınırında sıfırlandığından, sınırdaki eşzamanlı (senkron) bekleme bir sonraki aşamaya ya da hiçbirine yazılabilir: her aşamanın 'enCok'u
  // histogramla birlikte, BAŞLANGICI o aşamaya düşen zamanlı durmalardan da hesaplanır (durma = gecikme + 10 ms'lik zincir aralığı kadar az görünür).
  for (const stall of stalls) {
    const owner = [...stages].reverse().find(item => item.basMs <= stall.anMs);
    if (owner) {
      stall.asama = owner.asama;
      owner.durmaEnCokMs = Math.max(owner.durmaEnCokMs || 0, stall.gecikmeMs);
    }
  }
  for (const item of stages) item.enCokMs = Math.max(item.olayDongusuEnCokMs, item.durmaEnCokMs || 0);
  console.log(JSON.stringify({
    K, today, sirket: which, kip, uretim, yukBasta: loadStart, yukSonda: load(), sunucuAcilisMs: Math.round(acilisAt - t0), sirketAcilisMs: acilisMs, toplamMs,
    enCokMs: Math.max(0, ...stages.filter(item => item.asama !== "son").map(item => item.enCokMs)),
    is: sonuc, asamalar: stages, durmalar: stalls, olaylar,
  }, null, 1));
  await server.app.close();
  process.exit(0);
}
