// 2.5.2 D4c TUR 3 — İş 8 (HIZ, ders 47 / 52 / 53 (a)) ve İş 5 (c) (1 M satırlı arşivde Devri Yenile; S-HIZ20-1 = B: bütçe 10 dk) ÖLÇÜM BETİĞİ (kalıcı test DEĞİL; npm test'e girmez — .test.mjs değil).
// Değişen her yol, AYNI veri kopyasında, verilen kod kökünün (taban ya da yeni) KENDİ modülleriyle: DEVİRSİZ okumalar (Yıl Sonu Devri durum yanıtı, Açık Faturalar, Genel Bakış,
// Şirketler Özeti) → ön denetim (ön izleme) → takaslı devir (ölçülmez — D4b TUR 2 ölçtü; 001 yeniden başlatmada) → DEVİRLİ okumalar → Devri Yenile (başlat → oturum, Bitir → bitiş; 001: yeniden
// başlatma süresi) → Devri Geri Al (ön bilgi + iş; 001: yeniden başlatma). Her okuma N kez (medyan + olay döngüsü en çok). Çıktı JSON; yük başta / sonda (ders 52 — yük > çekirdek / 2 ise GEÇERSİZ).
// Kullanım (ölçüm kilidiyle; veri kopyası her koşuda TAZE — devir dosyayı değiştirir):
//   flock -x -w 3600 <not defteri>/olcum.lock node test/fixtures/d4c3-hiz-olcum.mjs <kod kökü> <veri kopyası (içinde data/)> <K> <bugün> <001|002> [tekrar=5]
//   Veri hazırlığı (002 için; 001 test/devir-hiz-hazirlik.mjs ile): aynı komutta tekrar yerine 'hazirla' — taslaklar silinir, 72 ay mahsup, ön izlemede durduran kalmadığı denetlenir.
//   OLCUM_PAROLA: ölçüm verisinin yönetici parolası (depoya yazılmaz). 1 M veride (İş 5 (c)) aynı komut; 'yenileButce10dk' alanı bütçeyi okur.
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, copy, K = "2026-12-31", today = "2027-01-10", which = "002", repeatText = "5"] = process.argv.slice(2);
const dataDir = copy ? path.join(copy, "data") : "";
if (!root || !existsSync(path.join(root, "server")) || !existsSync(path.join(dataDir, "destekofis.sqlite"))) throw new Error("kullanım: d4c3-hiz-olcum.mjs <kod kökü> <veri kopyası> <K> <bugün> <001|002> [tekrar]");
const repeat = Math.max(1, Number(repeatText) || 5);
const mod = rel => import(pathToFileURL(path.join(root, rel)).href);
const { ADMIN_PASSWORD, loginAdmin, startTestServer } = await mod("test/helpers.mjs");
const { apiOf } = await mod("test/banka-210-ortak.mjs");
const routes = await mod("server/routes/devir.mjs");
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const loadStart = load();
const backupDir = path.join(copy, "backups-olcum");
const open = () => startTestServer({ dataDir, backupDir, now: { time: `${today}T10:00:00+03:00`, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const password = process.env.OLCUM_PAROLA || ADMIN_PASSWORD;
let server = await open();
const login = async () => {
  if (!process.env.OLCUM_PAROLA) return apiOf(await loginAdmin(server));
  const client = server.client();
  const result = await client.login(process.env.OLCUM_KULLANICI || "admin", password);
  if (result.status !== 200) throw new Error(`ölçüm verisine giriş yapılamadı (${result.status})`);
  return apiOf(client);
};
let api = await login();
const company = (server.app.companies.list().find(item => item.code === which) || {}).id;
if (!company) throw new Error(`şirket yok: ${which}`);
const at = url => (which === "001" ? url : `${url}${url.includes("?") ? "&" : "?"}hofCompany=${company}`);
await api.get(at("/api/workspace/cash"));
// 'hazirla' kipi (tekrar yerine): verilen şirkette test/devir-hiz-hazirlik.mjs'in yaptığını (K'ye kadar taslak faturaları sil, 72 ay KDV mahsubu) programın KENDİ uçlarıyla yapar — o betik yalnız
// 001'i hazırlar; 002'nin ölçümü için. Ölçülmez; ön izlemenin durduran nedenlerini yazar, çıkar.
if (repeatText === "hazirla") {
  const { DatabaseSync } = await import("node:sqlite");
  const code = server.app.companies.get(company).code;
  const file = which === "001" ? path.join(dataDir, "destekofis.sqlite") : path.join(dataDir, "sirketler", code, "destekofis.sqlite");
  const db = new DatabaseSync(file, { readOnly: true });
  const drafts = db.prepare("SELECT id FROM invoices WHERE status = 'draft' AND issue_date <= ?").all(K).map(row => row.id);
  db.close();
  let failed = 0;
  for (const id of drafts) if ((await api.del(at(`/api/workspace/invoices/${id}`))).status !== 200) failed += 1;
  let written = 0;
  for (let i = 0; i < 72; i += 1) {
    const month = `${2021 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
    if ((await api.post(at("/api/workspace/tax/vat-offset"), { month })).status === 200) written += 1;
  }
  const started = await api.post("/api/admin/devir/preview", { company, cutoff: K, option: "borc-alacak" });
  let preview;
  for (;;) {
    preview = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (preview.state !== "running") break;
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  const durdurur = (preview.result?.onDenetim?.durdurur || []).map(item => item.kod || item.baslik);
  console.log(JSON.stringify({ sirket: which, taslak: drafts.length, taslakSilinemedi: failed, mahsupYazildi: written, onIzleme: preview.state, durdurur }));
  await server.app.close();
  process.exit(durdurur.length || preview.state !== "done" || failed ? 1 : 0);
}
const restartServer = async () => {
  await server.app.close();
  const t0 = performance.now();
  server = await open();
  const ms = Math.round(performance.now() - t0);
  api = await login();
  await api.get(at("/api/workspace/cash"));
  return ms;
};
const loop = monitorEventLoopDelay({ resolution: 10 });
loop.enable();
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
/** Bir okumayı N kez ölçer (ilk çağrı ısınma — ölçülmez). */
const reads = async label => {
  const urls = {
    durum: "/api/admin/devir/archives",
    acikFaturalar: at("/api/workspace/report-center/acik-faturalar"),
    genelBakis: at("/api/workspace/overview"),
    sirketlerOzeti: `/api/companies/report?ids=${encodeURIComponent(company)}`,
  };
  const out = {};
  for (const [key, url] of Object.entries(urls)) {
    const first = await api.get(url);
    const ms = [];
    let maxLoop = 0;
    for (let i = 0; i < repeat; i += 1) {
      loop.reset();
      const t0 = performance.now();
      const res = await api.get(url);
      ms.push(Math.round(performance.now() - t0));
      maxLoop = Math.max(maxLoop, Math.round(loop.max / 1e6));
      if (res.status !== 200) throw new Error(`${label} ${key}: ${res.status}`);
    }
    out[key] = { status: first.status, ms, medyan: median(ms), olayDongusuEnCokMs: maxLoop };
  }
  return out;
};
const waitJob = async (url, done = job => job.state !== "running") => {
  for (;;) {
    const job = (await api.get(url)).data;
    if (done(job)) return job;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
};
const timed = async fn => {
  loop.reset();
  const t0 = performance.now();
  const value = await fn();
  return { value, ms: Math.round(performance.now() - t0), olayDongusuEnCokMs: Math.round(loop.max / 1e6) };
};
const result = { K, today, sirket: which, kod: root, nproc: os.cpus().length, yukBasta: loadStart };
// 1. Devirsiz okumalar.
result.devirsiz = await reads("devirsiz");
// OLCUM_YALNIZ_DEVIRSIZ=1: yalnız devirsiz okumalar (taban / yeni sırası değiştirilerek tekrarlanan A/B ölçümü için) — dosya değişmez.
if (process.env.OLCUM_YALNIZ_DEVIRSIZ === "1") {
  loop.disable();
  result.yukSonda = load();
  result.gecerli = Number(loadStart.split(" ")[0]) <= result.nproc / 2 ? "evet" : "HAYIR (yük > çekirdek / 2)";
  console.log(JSON.stringify(result, null, 1));
  await server.app.close();
  process.exit(0);
}
// 2. Ön denetim (ön izleme işi; uygulamada kullanılır).
const pre = await timed(async () => {
  const started = await api.post("/api/admin/devir/preview", { company, cutoff: K, option: "borc-alacak" });
  if (started.status !== 200) throw new Error(`ön izleme: ${started.status} ${JSON.stringify(started.data).slice(0, 400)}`);
  return waitJob(`/api/admin/devir/preview/${started.data.id}`);
});
result.onDenetim = { ms: pre.ms, olayDongusuEnCokMs: pre.olayDongusuEnCokMs, durum: pre.value.state, nedenler: (pre.value.nedenler || []).map(item => item.baslik) };
// 3. Takaslı devir (ölçülmez).
const res = await api.post("/api/admin/devir/uygula", { company, cutoff: K, option: "borc-alacak", previewId: pre.value.id });
if (res.status !== 200) throw new Error(`devir başlatılamadı: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
const devir = await waitJob(`/api/admin/devir/uygula/${res.data.id}`);
if (devir.state !== "done") throw new Error(`devir bitmedi: ${JSON.stringify(devir.nedenler || []).slice(0, 600)}`);
if (which === "001") await restartServer();
else await api.get(at("/api/workspace/cash"));
// 4. Devirli okumalar.
result.devirli = await reads("devirli");
// 5. Devri Yenile (düzeltmesiz — yenilemenin kendi maliyeti).
const startRenew = await timed(() => api.post("/api/admin/devir/yenile", { company, gerekce: "Hız ölçümü", uyari: true }));
if (startRenew.value.status !== 200) {
  result.yenile = { durum: "reddedildi", status: startRenew.value.status, kod: startRenew.value.data?.code || null, ms: startRenew.ms };
} else {
  const session = startRenew.value.data.state === "oturum" ? startRenew.value.data : await waitJob(`/api/admin/devir/yenile/${startRenew.value.data.id}`);
  const stages = [];
  let stage = "bitir-istek";
  let stageAt = performance.now();
  const close = next => {
    stages.push({ asama: stage, ms: Math.round(performance.now() - stageAt), olayDongusuEnCokMs: Math.round(loop.max / 1e6) });
    loop.reset();
    stage = next;
    stageAt = performance.now();
  };
  loop.reset();
  const t0 = performance.now();
  if (routes.__devirUygulamaTest) routes.__devirUygulamaTest.izle = asama => close(asama);
  let done;
  try {
    const finish = await api.post(`/api/admin/devir/yenile/${session.id}/bitir`, {});
    if (finish.status !== 200) throw new Error(`bitir: ${finish.status} ${JSON.stringify(finish.data).slice(0, 400)}`);
    done = await waitJob(`/api/admin/devir/yenile/${session.id}`);
  } finally {
    if (routes.__devirUygulamaTest) routes.__devirUygulamaTest.izle = null;
  }
  close("son");
  const bitirMs = Math.round(performance.now() - t0);
  const yenidenBaslatmaMs = which === "001" && done.state === "done" ? await restartServer() : null;
  const toplamMs = startRenew.ms + bitirMs + (yenidenBaslatmaMs || 0);
  result.yenile = {
    durum: done.state, asama: done.asama || null, baslatMs: startRenew.ms, bitirMs, yenidenBaslatmaMs, toplamMs, yenileButce10dk: toplamMs <= 600_000 ? "içinde" : "AŞILDI",
    nedenler: (done.nedenler || []).map(item => item.baslik), asamalar: stages, olayDongusuEnCokMs: Math.max(0, ...stages.map(item => item.olayDongusuEnCokMs)),
  };
  if (which !== "001") await api.get(at("/api/workspace/cash"));
  result.yenilenmis = await reads("yenilenmiş");
}
// 6. Devri Geri Al (ön bilgi + iş; 001 yeniden başlatmada).
const info = await timed(() => api.get(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(company)}`));
const code = server.app.companies.get(company).code;
const undo = await timed(async () => {
  const started = await api.post("/api/admin/devir/geri-al", { company, confirm: code, onay: "GERİ AL", password, gerekce: "Hız ölçümü", kayitSayisi: info.value.data?.sonrakiKayit?.toplam ?? 0 });
  if (started.status !== 200) throw new Error(`geri al: ${started.status} ${JSON.stringify(started.data).slice(0, 400)}`);
  return waitJob(`/api/admin/devir/geri-al/${started.data.id}`);
});
const undoRestart = which === "001" && undo.value.state === "done" ? await restartServer() : null;
result.geriAl = {
  onBilgiMs: info.ms, onBilgiOlayDongusuEnCokMs: info.olayDongusuEnCokMs, sonrakiKayit: info.value.data?.sonrakiKayit?.toplam ?? null,
  isMs: undo.ms, olayDongusuEnCokMs: undo.olayDongusuEnCokMs, durum: undo.value.state, yenidenBaslatmaMs: undoRestart,
};
loop.disable();
result.yukSonda = load();
result.gecerli = Number(loadStart.split(" ")[0]) <= result.nproc / 2 ? "evet" : "HAYIR (yük > çekirdek / 2)";
console.log(JSON.stringify(result, null, 1));
await server.app.close();
process.exit(0);
