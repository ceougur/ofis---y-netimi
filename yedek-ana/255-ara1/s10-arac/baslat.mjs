// 2.5.3 SON ADAY — mali müşavir S + UI/UX ajanının (ms-ux-son) program BAŞLATICISI (ana oturum, 21.12.2026; MM-İ başlatıcısının kopyası). Ajan bu dosyayı OKUMAZ, yalnız ÇALIŞTIRIR.
// Programı üretimdeki bayraklarla (server/server.mjs) açar; yalnız şunlar farklı: veri / yedek klasörü, sahte saat (verilen andan AKAR), lisans kilidi kapalı
// (lisans servisine istek YOK — HUKUK_LICENSE_URL ölü adres; mobil kapıcı bu yüzden kapalı), zamanlanmış yedek kapalı, yönetici parolası sabit test parolası.
// Kullanım: KOD=<program ağacı> node baslat.mjs --veri <klasör> --port <p> --saat <ISO, ör. 2026-03-10T09:00:00+03:00>
import path from "node:path";
import { pathToFileURL } from "node:url";

const al = (ad, vars) => {
  const i = process.argv.indexOf("--" + ad);
  return i > 0 ? process.argv[i + 1] : vars;
};
const KOD = process.env.KOD;
if (!KOD) { console.error("KOD=<program ağacı> verilmeli"); process.exit(2); }
if (!al("veri")) { console.error("--veri <klasör> verilmeli"); process.exit(2); }
const veri = path.resolve(al("veri"));
const port = Number(al("port", "0"));
const saat = al("saat", "");
if (!saat || Number.isNaN(Date.parse(saat))) { console.error("--saat <ISO tarih-saat> verilmeli"); process.exit(2); }
const OLU = "http://127.0.0.1:9";
process.env.HUKUK_LICENSE_URL = OLU;
const PAROLA = "Ms-Ux-2026!";
const { createApp } = await import(pathToFileURL(path.join(KOD, "server/app.mjs")).href);
const app = createApp({
  edocEnabled: true, edocLive: true, esmmEnabled: true, mobileKapi: true, whatsappGraph: true,
  dataDir: path.join(veri, "data"),
  backupDir: path.join(veri, "backups"),
  scheduleBackups: false,
  env: { ...process.env, HUKUK_ADMIN_PASSWORD: PAROLA, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: OLU },
  license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false,
  now: saat,
});
const adres = await app.listen(port, "127.0.0.1");
console.log(`HAZIR http://127.0.0.1:${adres.port} kullanıcı: admin parola: ${PAROLA} saat: ${saat} veri: ${veri}`);
const kapat = () => process.exit(0);
process.on("SIGINT", kapat);
process.on("SIGTERM", kapat);
