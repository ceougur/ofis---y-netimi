// KTB HIZ ÖLÇÜMÜ (ders 47, 52, 53 (a)) — değişen yollar 100 bin veride; ROOT = ölçülen kod ağacı (eski: /dev/shm/ktb-eski, yeni: KTB ağacı).
// Kullanım: ROOT=<ağaç> VERI=<veri klasörü> PAROLA=<yönetici parolası> ETIKET=<eski|yeni> node hiz.mjs
// Adımlar (her biri ayrı süre + olay döngüsü en çok): KDV Mahsup Fişi ön izlemesi (×3), Nakit Akış (yönetici ×3, Cari görüntüleme yetkisi olmayan göz ×3),
// devir ön izlemesi / ön denetim (×2), kilit 31.12.2025 → Mutabakat tam koşu (API ×3 + integrity.run ×3), Sırayla Mahsup Et (yeni: tek istek; eski: tek ay ucu ay ay — eşdeğer iş).
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const VERI = process.env.VERI;
const PAROLA = process.env.PAROLA;
const ETIKET = process.env.ETIKET || path.basename(ROOT);
const NOW = { time: process.env.BUGUN || "2027-01-05T10:00:00+03:00", fixed: true };
const helpers = await import(path.join(ROOT, "test", "helpers.mjs"));
const { apiOf } = await import(path.join(ROOT, "test", "banka-210-ortak.mjs"));

const root = mkdtempSync(path.join(tmpdir(), "ktb-hiz-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
for (const name of ["destekofis.sqlite", "sirketler.json", "sirketler.yedek.json", "e-belge-kullanim.sqlite"]) if (existsSync(path.join(VERI, name))) cpSync(path.join(VERI, name), path.join(dataDir, name));
if (existsSync(path.join(VERI, "sirketler"))) cpSync(path.join(VERI, "sirketler"), path.join(dataDir, "sirketler"), { recursive: true });

const out = row => console.log(JSON.stringify({ etiket: ETIKET, tz: process.env.TZ || "", ...row }));
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const YALNIZ = (process.env.YALNIZ || "").split(",").filter(Boolean);
async function step(ad, fn) {
  if (YALNIZ.length && !YALNIZ.some(x => ad.startsWith(x))) return;
  h.reset();
  const started = performance.now();
  let sonuc;
  try {
    sonuc = await fn();
  } catch (error) {
    sonuc = { hata: String(error?.message || error).slice(0, 300) };
  }
  out({ adim: ad, ms: Math.round(performance.now() - started), olayDongusuEnCokMs: Math.round(h.max / 1e6), ...(sonuc && typeof sonuc === "object" ? sonuc : {}) });
}
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};

let server = null;
try {
  server = await helpers.startTestServer({ dataDir, backupDir: path.join(root, "backups"), now: NOW, adminPassword: PAROLA, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const client = server.client();
  const login = await client.login("admin", PAROLA);
  if (login.status !== 200) throw new Error(`giriş ${login.status}`);
  const api = apiOf(client);
  await server.app.context.ledger?.snapshots?.runPending?.();
  out({ adim: "yuk", loadavg: (await import("node:fs")).readFileSync("/proc/loadavg", "utf8").trim() });
  // Cari görüntüleme yetkisi olmayan göz (muhasebe − accounts.view).
  const viewer = await helpers.createUser(server, client, { username: "hiz-goz", role: "muhasebe" });
  const users = await must("kullanıcılar", api.get("/api/admin/users"));
  const id = users.find(row => row.username === "hiz-goz")?.id;
  await must("yetki", client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove: ["accounts.view"] } }));
  const viewerApi = apiOf(viewer);
  for (let i = 1; i <= 3; i += 1) await step(`kdv-mahsup-onizleme-${i}`, async () => {
    const data = await must("ön izleme", api.get("/api/workspace/tax/vat-offset?month=2026-01"));
    return { izinli: data.preview?.allowed ?? null, sirayla: data.sirayla ? data.sirayla.aylar.length : "yok" };
  });
  for (let i = 1; i <= 3; i += 1) await step(`nakit-akis-yonetici-${i}`, async () => ({ satir: ((await must("nakit", api.get("/api/workspace/overview/nakit-akisi?preset=next30&overdue=1"))).rowTotal) }));
  for (let i = 1; i <= 3; i += 1) await step(`nakit-akis-yetkisiz-goz-${i}`, async () => ({ satir: ((await must("nakit", viewerApi.get("/api/workspace/overview/nakit-akisi?preset=next30&overdue=1"))).rowTotal) }));
  const { previewOf } = await import(path.join(ROOT, "test", "fixtures", "devir-d4b1-ortak.mjs"));
  for (let i = 1; i <= 2; i += 1) await step(`devir-onizleme-${i}`, async () => {
    const job = await previewOf(api);
    const pre = job.result?.preflight || job.result?.onDenetim || {};
    return { durum: job.state, durdurur: (pre.durdurur || []).map(item => item.kod) };
  });
  await step("kilit-31.12.2025", async () => {
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2025-12-31", force: true }));
    await server.app.context.ledger?.snapshots?.runPending?.();
    return {};
  });
  for (let i = 1; i <= 3; i += 1) await step(`mutabakat-api-${i}`, async () => {
    const data = await must("mutabakat", api.get("/api/workspace/ledger/integrity"));
    return { ok: data.ok, basarisiz: (data.failures || []).map(item => item.code), denetim: (data.checks || []).length };
  });
  for (let i = 1; i <= 3; i += 1) await step(`mutabakat-run-${i}`, async () => {
    const result = server.app.context.integrity.run();
    return { ok: result.ok, denetim: result.checks.length };
  });
  await step("sirayla-mahsup", async () => {
    const probe = await api.get("/api/workspace/tax/vat-offset/sequential?year=2026");
    if (probe.status === 200) {
      const plan = probe.data;
      const res = await api.post("/api/workspace/tax/vat-offset/sequential", { year: "2026" });
      return { yol: "sequential", planAy: (plan.aylar || []).length, durum: res.status, yapilan: (res.data?.yapilan || []).length, durdu: res.data?.durdu?.month || "" };
    }
    // Eski kod: aynı ayları tek ay ucuyla sırayla (KDV'li 2026 ayları).
    let yapilan = 0;
    let durdu = "";
    for (let m = 1; m <= 12; m += 1) {
      const month = `2026-${String(m).padStart(2, "0")}`;
      const view = (await must("ön izleme", api.get(`/api/workspace/tax/vat-offset?month=${month}`))).preview;
      if (!view || (!view.outMinor && !view.inMinor && !view.carryInMinor)) continue;
      const res = await api.post("/api/workspace/tax/vat-offset", { month });
      if (res.status !== 200) {
        durdu = month;
        break;
      }
      yapilan += 1;
    }
    return { yol: "tek-ay-ucu", yapilan, durdu };
  });
} finally {
  await server?.close().catch(() => {});
  rmSync(root, { recursive: true, force: true });
}
process.exit(0);
