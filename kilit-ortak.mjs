// Dönem Kilidi kartı betiklerinin ortak düzeni (sunucu, araya giren vekil, tarayıcı, kart).
import { startTestServer, loginAdmin, ADMIN_PASSWORD, vekil, chromiumAc, uyu } from "./ortak.mjs";
const kanca = { fn: null };
const srv = await startTestServer({ now: "2027-01-20T10:00:00+03:00", __testFreezeHook: { fn: e => kanca.fn?.(e) } });
const yon = await loginAdmin(srv);
for (const [t, a] of [["2026-11-05", "100"], ["2026-12-05", "200"]]) await yon.post("/api/workspace/cash", { kind: "in", amount: a, date: t, description: "Kasa girişi" });
const v = await vekil(srv.base);
const tarayici = await chromiumAc();
const sayfa = await (await tarayici.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" })).newPage();
sayfa.setDefaultTimeout(8000);
await sayfa.goto(v.adres);
await sayfa.fill("#hof-auth input[name=username]", "admin");
await sayfa.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
await Promise.all([sayfa.waitForEvent("load"), sayfa.click('#hof-auth button[type="submit"]')]);
const kart = sayfa.locator("form", { hasText: "Dönem Kilidi ve Mutabakat" });
const kilitle = kart.getByRole("button", { name: "Kilitle", exact: true });
const kaldir = kart.getByRole("button", { name: "Kilidi Kaldır", exact: true });
const gun = kart.getByLabel("Son Kapalı Gün (Dahil)");
const metin = async () => (await kart.innerText()).replace(/\s+/g, " ");
const durum = async () => (await sayfa.locator("#adm-period-status").innerText()).replace(/\s+/g, " ").trim();
// Kilit yokken 'Kilidi Kaldır' ekranda görünmeyebilir: görünmeyen düğme basılamaz sayılır yalnız beklerken; açık hâlde yalnız görünenler okunur.
const kapali = async () => [await kilitle.isDisabled(), (await kaldir.count()) ? await kaldir.isDisabled() : null, await gun.isDisabled()];
/** Beklenen görülene ya da ekran durulana kadar (düğmeler açık, bekleme yazısı yok, 1,5 sn değişmedi) bekler. */
const durul = async (fn, ms) => { const s = Date.now(); let t = 0; for (;;) { if (await fn().catch(() => false)) return true; const acik = !(await kilitle.isDisabled()) && !/uygulanıyor|kaldırılıyor/.test(await durum()) && putSay() > 0; if (!acik) t = 0; else if (!t) t = Date.now(); else if (Date.now() - t > 1500) return false; if (Date.now() - s > ms) return false; await uyu(80); } };
const bekle = async (fn, ms = 8000) => { const s = Date.now(); for (;;) { if (await fn().catch(() => false)) return true; if (Date.now() - s > ms) return false; await uyu(60); } };
const kilit = async () => (await yon.get("/api/workspace/ledger/lock")).data.data.lockedUntil;
const PUT = r => r.method === "PUT" && r.url.startsWith("/api/admin/period-lock");
const GET = r => r.method === "GET" && r.url.startsWith("/api/workspace/ledger/lock");
const putSay = () => v.istekler.filter(i => i.m === "PUT" && i.u.startsWith("/api/admin/period-lock")).length;
const kapi = () => { let ac; const p = new Promise(r => (ac = r)); return { p, ac }; };
/** Kartı temiz hâliyle açar; sunucudaki kilit `d` olur. */
async function hazir(d) {
  v.kural = null; kanca.fn = null;
  const r = await yon.put("/api/admin/period-lock", { lockedUntil: d });
  if (r.status !== 200) throw new Error(`hazırlık kilidi ${r.status}`);
  await sayfa.goto("about:blank");
  await sayfa.goto(`${v.adres}/admin.html#system`);
  await sayfa.getByRole("tab", { name: "Sistem" }).or(sayfa.locator('.adm-tabs [data-tab="system"]')).first().click();
  const g = d ? `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)} ve öncesi kilitli.` : "Kilitli dönem yok";
  if (!(await bekle(async () => (await durum()).startsWith(g) && !(await kilitle.isDisabled())))) throw new Error(`kart hazır değil: ${await durum()}`);
  v.istekler.length = 0;
}
const bildirim = async () => (await sayfa.locator(".hof-toast").allInnerTexts()).join(" | ").replace(/\s+/g, " ");
const YAZI = " Büyük dosyada bir dakikayı bulabilir; bu sırada program geç yanıt verebilir. Pencereyi kapatsanız da işlem sürer.";

const kapat = async () => { await tarayici.close(); v.kapat(); await srv.close(); process.exit(); };
export { kanca, srv, yon, v, tarayici, sayfa, kart, kilitle, kaldir, gun, metin, durum, kapali, bekle, durul, kilit, PUT, GET, putSay, kapi, hazir, bildirim, YAZI, kapat };
