// 2.5.2 KİLİT PAKETİ TUR 3 — CI DIŞI ölçüm betiği (test değil): test/fixtures/kilit3-zincir.mjs kurgusunu verilen program kökünde (bu ağaç, taban ya da eski sürümün
// AYRI kopyası — ders 23) kurar, kilidi senaryonun sırasıyla değiştirir (k1 31.12 → k2 10.01 İLERİ → k3 30.06 GERİ → k4 10.01 yeniden İLERİ (SK-65) → k5 kaldır) ve her adımda
// programın okuduğu değerleri (fatura kartı, liste, cari kartı, taksit kartı, takvim, Vade Takip) JSON olarak basar. Kullanım:
//   node test/kilit3-olcum.mjs [--kok <program kökü>] [--cikti <dosya>]
// Kurgu dosyası BU ağaçtan, sunucu ve oturum yardımcısı --kok'tan yüklenir (eski kodun gerçek davranışı; ders 53 (b)).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildChain, readAll, TODAY } from "./fixtures/kilit3-zincir.mjs";

const args = process.argv.slice(2);
const opt = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(opt("--kok") || path.join(here, ".."));
const { boot, must } = await import(pathToFileURL(path.join(root, "test", "banka-210-ortak.mjs")).href);
const STEPS = [
  ["k1", null],
  ["k2", "2027-01-10"],
  ["k3", "2026-06-30"],
  ["k4", "2027-01-10"],
  ["k5", ""],
];
const ctx = await boot({ now: `${TODAY}T09:00:00`, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const result = { kok: root, tz: process.env.TZ || "", adimlar: {} };
try {
  const ids = await buildChain({ api: ctx.api, must });
  for (const [step, value] of STEPS) {
    if (value !== null) {
      const res = await ctx.api.put("/api/admin/period-lock", { lockedUntil: value, force: true });
      result.adimlar[`${step}:kilitYaniti`] = res.status;
    }
    result.adimlar[`${step}:kilit`] = ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
    result.adimlar[step] = await readAll({ api: ctx.api, must, ids });
  }
} finally {
  await ctx.server.close();
}
const text = JSON.stringify(result, null, 1);
if (opt("--cikti")) fs.writeFileSync(opt("--cikti"), text);
console.log(text);
