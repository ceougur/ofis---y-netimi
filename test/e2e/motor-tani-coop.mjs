// DENEME: Firefox'ta yeni oturumun page.goto'su ara sıra bitmiyor. "cross-origin-opener-policy" başlığı (tarayıcı yeni sürece geçer) ile bağlı mı? Üç koşul, aynı sayıda deneme.
import { ayar, bekle, PASS, programAc } from "./motor-ortak.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";
const ADET = Number(process.env.ADET || 25);
const say = async (ad, coopSil, secenek = {}) => {
  ayar.coopSil = coopSil; const { app, BASE } = await programAc(); const browser = await tarayiciAc(secenek); const biten = []; const t = Date.now();
  const ilk = await (await browser.newContext()).newPage(); await ilk.goto(`${BASE}/`, { timeout: 8000 }).catch(() => null); await ilk.fill("#hof-auth input[name=username]", "admin").catch(() => null); await ilk.fill("#hof-auth input[name=password]", PASS).catch(() => null); await ilk.click('#hof-auth button[type="submit"]').catch(() => null); await bekle(1500);
  for (let i = 0; i < ADET; i += 1) { const b = await browser.newContext(); const p = await b.newPage(); biten.push(await p.goto(`${BASE}/`, { timeout: 4000 }).then(() => ".", () => "X")); await b.close().catch(() => null); }
  console.log(`DENEY ${ad}: takılan ${biten.filter(x => x === "X").length} / ${ADET} ${biten.join("")} · ${Math.round((Date.now() - t) / 1000)} sn`);
  await Promise.race([browser.close().catch(() => null), bekle(3000)]); await app.close?.();
};
await say("başlık var (bugünkü)", false);
await say("başlık yok", true);
if (motorAdi === "firefox") await say("başlık var, tarayıcı ayarı kapalı", false, { firefoxUserPrefs: { "browser.tabs.remote.useCrossOriginOpenerPolicy": false } });
console.log(`motor ${motorAdi} bitti`); process.exit(0);
