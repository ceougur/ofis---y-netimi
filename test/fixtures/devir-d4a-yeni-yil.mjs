// 2.5.2 D4a TUR 1 — TEST YARDIMCISI: devirsiz şirketten "devirli yeni yıl dosyası" kurar (docs/devir/2.5.2-DEVAM/d4a1-tasarim.md §7).
// 2.5.2 D4a TUR 6 (İş 6; BM-D4A3-1 (4)): yardımcı artık PROGRAMIN KENDİ DEVRİNİ kullanır — önceden D3'ün ön izleme planını bir kopyaya ELLE yazıyordu (kendi kimlik kalıbı
// `<çalışma>-cari-<cari>-<sıra>`, kendi budama listesi; programın devriyle ayrışabiliyordu). Şimdi:
//   1. devirsiz sunucunun veri dosyası VACUUM INTO ile kopyalanır (canlı dosya — devirsiz taraf — değişmez);
//   2. kopyayla ikinci sunucu açılır; programın ön izlemesi + kuru koşusu + TAKASLI DEVRİ (ölçüm şartı ATLANMAZ — kanca kaldırıldı) uçlardan çalışır;
//   3. takas 'done' değilse programın iletisiyle hata atılır (devir durduysa nedeni test çıktısında);
//   4. sunucu yeniden açılır (001'de devir yeniden açılışta uygulanır — restart).
// Programın devri Dönem Kilidi'ni K'ye çeker (devir tabanı; kaldırılamaz — 409 devir-base-lock); `lock` seçeneği bu yüzden artık yalnız geriye uyum içindir (her iki değerde kilit K).
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { loginAdmin, startTestServer } from "../helpers.mjs";
import { apiOf } from "../banka-210-ortak.mjs";
import { applyDry, K as KESIM } from "./devir-d4b1-ortak.mjs";
import { restart, takas } from "./devir-d4b2-ortak.mjs";

/** Kuruş → Türk biçimli tutar metni ("1234,50"; binlik ayırıcı yok). */
export const trAmount = minor => (Number(minor) / 100).toFixed(2).replace(".", ",");

export const nextDayOf = day => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

/** Ön izleme planı (programın API'si; ders 3: iş bitene kadar bekler). */
export async function planOf(api, { company = "sirket-001", cutoff, option = "borc-alacak" }) {
  const started = await api.post("/api/admin/devir/preview", { company, cutoff, option });
  if (started.status !== 200) throw new Error(`ön izleme: ${started.status} ${JSON.stringify(started.data).slice(0, 400)}`);
  for (let i = 0; i < 1200; i += 1) {
    const job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") {
      if (job.state !== "done") throw new Error(`ön izleme bitmedi: ${JSON.stringify(job.error || job).slice(0, 400)}`);
      return job.result.plan;
    }
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("ön izleme süresi doldu");
}

/**
 * @param {{ server, api }} source devirsiz sunucu (startTestServer) ve apiOf istemcisi
 * @param {{ K: string, option?: string, now?: object, lock?: boolean }} options
 * @returns {Promise<{ server, api, store, plan, run: string, counts: object, root: string }>}
 */
export async function devirliKur(source, { K, option = "borc-alacak", now }) {
  if (K !== KESIM) throw new Error(`devirliKur: kesim ${K} — programın devir yardımcıları ${KESIM} ile çalışır`);
  const plan = await planOf(source.api, { cutoff: K, option });
  const root = mkdtempSync(path.join(tmpdir(), "d4a1-devirli-"));
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, path.basename(source.server.app.config.dbPath));
  source.server.app.db.exec(`VACUUM INTO '${file.replaceAll("'", "''")}'`);
  const server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), ...(now ? { now } : {}), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const api = apiOf(await loginAdmin(server));
  let next;
  try {
    const dry = await applyDry(api, { option });
    if (dry.job.state !== "done") throw new Error(`devirliKur: kuru koşu bitmedi: ${JSON.stringify(dry.job.nedenler || dry.job.error || {}).slice(0, 1200)}`);
    const done = await takas(api, { option });
    if (done.job.state !== "done") throw new Error(`devirliKur: takaslı devir bitmedi: ${JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 1200)}`);
    next = await restart({ server, api }, { now: now || undefined });
  } catch (error) {
    await server.close().catch(() => {});
    throw error;
  }
  const store = next.server.app.store;
  const years = JSON.parse(store.setting("devir.years", "[]") || "[]");
  const run = years.find(row => row.cutoff === K)?.runId || "";
  return { server: next.server, api: next.api, store, plan, run, counts: {}, root };
}
