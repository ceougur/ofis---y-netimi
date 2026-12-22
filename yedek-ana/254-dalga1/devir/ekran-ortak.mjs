// Ekran betiklerinin ortak düzeni: sunucu (yeniden açılabilir), sabit adresli vekil, tarayıcı, yönetici girişi, Yıl Sonu Devri sayfası.
import { existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { al, startTestServer, loginAdmin, ADMIN_PASSWORD, vekil, chromiumAc, uyu } from "./ortak.mjs";
const { apiOf, must } = await al("test/banka-210-ortak.mjs");
let dk = 0;
const saat = () => ({ time: new Date(Date.parse("2027-01-05T10:00:00+03:00") + (dk += 10) * 60_000).toISOString(), fixed: true });
export const S = { srv: null, api: null };
export const ileri = () => { S.srv.clock.advance(10 * 60_000); dk += 10; }; // gerçek saat gibi: iki iş aynı anda olmaz, yeniden açılışta geri gitmez
export { must };
export const ac = async (ek = {}) => { S.srv = await startTestServer({ now: saat(), ...ek }); S.api = apiOf(await loginAdmin(S.srv)); if (v) v.hedef = S.srv.base; };
/** Program kapanıp yeniden açılır. bozuk: hazırlanan dosya silinir (açılışta uygulanamaz — yarım kalan disk işi benzetimi). */
export const yenidenAc = async ({ bozuk = false } = {}) => {
  const { dataDir, backupDir } = S.srv;
  await S.srv.app.close();
  if (bozuk) {
    let silinen = 0;
    for (const klasor of readdirSync(dataDir, { withFileTypes: true }).filter(d => d.isDirectory() && /restore|geri/i.test(d.name))) for (const ad of readdirSync(path.join(dataDir, klasor.name))) if (/\.sqlite/.test(ad)) { rmSync(path.join(dataDir, klasor.name, ad)); silinen += 1; }
    if (!silinen) throw new Error(`hazırlanan dosya bulunamadı (${existsSync(dataDir) ? readdirSync(dataDir).join(", ") : "klasör yok"})`);
  }
  await ac({ dataDir, backupDir });
};
let v = null;
await ac();
v = await vekil(S.srv.base);
export { v };
export const tarayici = await chromiumAc();
export const baglam = await tarayici.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
export const sayfa = await baglam.newPage();
sayfa.setDefaultTimeout(10_000);
export const giris = async (s = sayfa, ad = "admin", parola = ADMIN_PASSWORD) => {
  await s.goto(v.adres);
  await s.fill("#hof-auth input[name=username]", ad);
  await s.fill("#hof-auth input[name=password]", parola);
  await Promise.all([s.waitForEvent("load"), s.click('#hof-auth button[type="submit"]')]);
};
export const bekle = async (fn, ms = 10_000) => { const s = Date.now(); for (;;) { if (await fn().catch(() => false)) return true; if (Date.now() - s > ms) return false; await uyu(80); } };
export const TOP = ".hof-modal-backdrop.is-visible";
export const duz = s => String(s || "").replace(/\s+/g, " ").trim();
export const pencere = async () => duz(await sayfa.locator(TOP).last().innerText({ timeout: 1500 }).catch(() => ""));
export const devirMetni = async () => duz(await sayfa.locator("#adm-devir").innerText());
/** Yönetim › Yıl Sonu Devri, verilen şirketle ve sayfa yeniden yüklenerek. */
export async function devirSayfasi(sirket) {
  await sayfa.goto("about:blank");
  await S.api.post("/api/companies/select", { id: sirket, companyId: sirket });
  await sayfa.goto(`${v.adres}/admin.html#devir`);
  await sayfa.locator("#adm-devir").getByRole("button", { name: /Yıl Sonu Devrini Başlat|Yeniden Başla|Vazgeç/ }).first().waitFor();
}
export const PAROLA = ADMIN_PASSWORD;
export const kapat = async () => { await tarayici.close(); v.kapat(); await S.srv.close(); process.exit(); };
