// CIK İŞ 2 — mobil özet yüklemesinde (uploadNow) olay döngüsünü tutan eşzamanlı çağrıların sayımı ve süresi (GEÇİCİ izleme kancası; ürüne girmez).
// Kullanım: KOD=<kod kökü> TUR=<yükleme sayısı> node mobil-iz.mjs   (TMPDIR=/dev/shm/cik-tmp, HUKUK_LICENSE_URL=http://127.0.0.1:9)
// Enjeksiyon (zorla üretim, ayrı süreç): ENJ=<çağrı adı> ENJ_MS=<ms>  → o çağrının HER çağrılışına ENJ_MS eşzamanlı bekleme (Windows benzetimi);
//   ENJ=tek ENJ_MS=<ms> → yüklemenin rastgele bir anında TEK seferlik eşzamanlı duraklama (GC / sanal makine duraklaması benzetimi).
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import zlib from "node:zlib";

const KOD = process.env.KOD;
const TUR = Number(process.env.TUR || 5);
const ENJ = process.env.ENJ || "";
const ENJ_MS = Number(process.env.ENJ_MS || 0);
const imp = rel => import(pathToFileURL(path.join(KOD, rel)).href);
const mesgul = ms => {
  const son = performance.now() + ms;
  while (performance.now() < son);
};
let olcuyor = false;
const cagrilar = [];
const sar = (ad, fn, self) =>
  function (...args) {
    if (!olcuyor) return fn.apply(this ?? self, args);
    const t = performance.now();
    try {
      if (ENJ === ad && ENJ_MS) mesgul(ENJ_MS);
      return fn.apply(this ?? self, args);
    } finally {
      cagrilar.push({ ad, bas: t, sure: performance.now() - t, ...(process.env.YIGIN === ad ? { yigin: String(new Error().stack).split("\n").slice(2, 9).map(x => x.trim()).join(" | "), arg: String(args[0]).slice(0, 60) } : {}) });
    }
  };
for (const ad of ["writeFileSync", "readFileSync", "renameSync", "fsyncSync", "openSync", "closeSync", "unlinkSync", "statSync", "existsSync", "mkdirSync", "appendFileSync", "copyFileSync", "readdirSync"]) fs[ad] = sar(`fs.${ad}`, fs[ad], fs);
for (const ad of ["gzipSync", "gunzipSync"]) zlib[ad] = sar(`zlib.${ad}`, zlib[ad], zlib);
syncBuiltinESMExports();

const { kurulum } = await imp("test/mobil-gg247-ortak.mjs");
const { createUser } = await imp("test/helpers.mjs");
const ctx = await kurulum({ licenseId: "LIS-OZET-SIRA" });
for (let i = 0; i < 60; i += 1) await ctx.admin.post("/api/workspace/accounts", { name: `Sıra Carisi ${String(i + 1).padStart(2, "0")}` });
await ctx.yeniTelefon();
for (const username of ["sira1", "sira2"]) {
  await createUser(ctx.server, ctx.admin, { username, role: "muhasebe", password: "Sira-Personel-2026!" });
  await ctx.yeniTelefon(username, "Sira-Personel-2026!");
}
await ctx.sync.idle();
const store = ctx.server.app.store;
for (const ad of ["run", "get", "all", "tx", "setSetting", "setting", "exec"]) if (typeof store[ad] === "function") store[ad] = sar(`store.${ad}`, store[ad], store);
const sonuclar = [];
for (let tur = 1; tur <= TUR; tur += 1) {
  cagrilar.length = 0;
  const bosluklar = [];
  let son = performance.now();
  let dur = false;
  const tik = () => {
    const t = performance.now();
    bosluklar.push({ bas: son, bit: t, sure: t - son });
    son = t;
    if (!dur) setImmediate(tik);
  };
  if (ENJ === "tek" && ENJ_MS) setTimeout(() => mesgul(ENJ_MS), 20 + Math.floor(Math.random() * 120));
  setImmediate(tik);
  olcuyor = true;
  const t0 = performance.now();
  const r = await ctx.sync.uploadNow("elle");
  const toplam = performance.now() - t0;
  olcuyor = false;
  dur = true;
  const enUzun = bosluklar.reduce((a, b) => (b.sure > a.sure ? b : a), { sure: 0 });
  // Çağrı adı başına sayı / toplam / en çok; en uzun boşluğun içindeki çağrılar.
  const ozet = {};
  for (const c of cagrilar) {
    const o = (ozet[c.ad] ||= { sayi: 0, toplamMs: 0, enCokMs: 0 });
    o.sayi += 1;
    o.toplamMs += c.sure;
    o.enCokMs = Math.max(o.enCokMs, c.sure);
  }
  for (const o of Object.values(ozet)) Object.assign(o, { toplamMs: Number(o.toplamMs.toFixed(2)), enCokMs: Number(o.enCokMs.toFixed(2)) });
  const icinde = cagrilar.filter(c => c.bas >= enUzun.bas && c.bas < enUzun.bit);
  const icindeOzet = {};
  for (const c of icinde) icindeOzet[c.ad] = Number(((icindeOzet[c.ad] || 0) + c.sure).toFixed(2));
  // Tur başına veri tabanı sorgusu (store.get / all / setting): iki işaretçiyle (boşluklar ve çağrılar zaman sırasında).
  const sorgular = cagrilar.filter(c => /^store\.(get|all|setting)$/.test(c.ad)).sort((a, b) => a.bas - b.bas);
  let j = 0;
  let enCokTurSorgu = 0;
  let enCokTurSorguSure = 0;
  for (const g of bosluklar) {
    let n = 0;
    while (j < sorgular.length && sorgular[j].bas < g.bit) {
      if (sorgular[j].bas >= g.bas) n += 1;
      j += 1;
    }
    if (n > enCokTurSorgu) [enCokTurSorgu, enCokTurSorguSure] = [n, g.sure];
  }
  if (process.env.YIGIN) console.error(JSON.stringify(cagrilar.filter(c => c.yigin).map(c => ({ arg: c.arg, yigin: c.yigin })), null, 1));
  sonuclar.push({ tur, toplamSorgu: sorgular.length, enCokTurSorgu, enCokTurSorguSureMs: Math.round(enCokTurSorguSure), turOrani: Number((enCokTurSorgu / Math.max(1, sorgular.length)).toFixed(3)), ok: r.ok, kullanici: r.data?.kullanici, toplamMs: Math.round(toplam), enUzunMs: Math.round(enUzun.sure), oran: Number((enUzun.sure / toplam).toFixed(3)), dongu: bosluklar.length, enUzunIcindekiCagrilar: icindeOzet, cagrilar: ozet });
}
console.log(JSON.stringify({ kod: KOD, enj: ENJ ? `${ENJ}:${ENJ_MS}` : "yok", yuk: fs.readFileSync("/proc/loadavg", "utf8").trim(), sonuclar }, null, 1));
await ctx.close();
process.exit(0);
