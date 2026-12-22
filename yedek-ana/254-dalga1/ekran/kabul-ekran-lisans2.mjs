// 2.5.4 'ekran' paketi — S-OM-BILGI = A ekran kabulü (2. parça): firma bilgisi denemenin ilk açılışında da sorulur, 'Daha Sonra' ile geçilir, 3 günde bir yinelenir.
import { generateKeyPairSync } from "node:crypto";
import { al, startTestServer, loginAdmin, createUser, ADMIN_PASSWORD, BUGUN, TOP, olsun, veri, yukle, tarayici, sayfaAc, otur, girisYap, metin, baslik, kapat, pencereSayisi, defter } from "./ortak-ekran.mjs";
import * as V from "./veri.mjs";
const BUGUN_TUTMAZ = ["L7", "L8", "L9"];
const { createReferenceLicenseService } = await al("tools/lib/license-service.mjs");
const D = defter(BUGUN_TUTMAZ), h = D.hucre, GUN = 86_400_000;
const k = generateKeyPairSync("ed25519"), TRUST = { "kabul-ekran": k.publicKey.export({ format: "der", type: "spki" }).toString("base64") }, pem = k.privateKey.export({ format: "pem", type: "pkcs8" });
const br = await tarayici();
let sira = 0;
// Sunucu saati, lisans saati ve sayfa saati birlikte yürür (ders 13). Lisans saati gerçek saatten geri kalmasın diye başlangıç gerçekten ileridedir.
const kur = async () => {
  const basla = Math.max(Date.parse(BUGUN), Date.now() + 3_600_000), z = { t: basla };
  const servis = createReferenceLicenseService({ privateKeyPem: pem, keyId: "kabul-ekran", now: () => z.t });
  const s = await startTestServer({ now: { time: new Date(basla).toISOString(), fixed: true }, license: { enforce: true, trustedKeys: TRUST, services: ["https://lisans.test/api/lisans"], fetchImpl: servis.fetch, machineId: `${++sira}`.padStart(32, "b"), now: () => z.t, firstCheckDelayMs: 3_600_000 } });
  return { s, a: await loginAdmin(s), z, basla };
};
const FORM = `${TOP} input[name="companyName"]`;
// Pencere program tarafından 2,5 sn sonra açılır; en çok 'ms' beklenir (gelirse hemen döner).
const soruldu = (p, ms = 7000) => p.waitForSelector(FORM, { timeout: ms }).then(() => true).catch(() => false);
const gun = async (o, p, g) => { o.z.t = o.basla + g * GUN; o.s.clock.set(new Date(o.z.t).toISOString()); await p.clock.setFixedTime(o.z.t); await p.goto(`${o.s.base}/`, { waitUntil: "load" }); await p.waitForSelector("#hof-sidecard .hof-side-item", { timeout: 20000 }); };
const o2 = await kur(), o3 = await kur();
try {
  olsun("deneme", await o2.a.post("/api/license/trial", {})); await yukle(o2.a, "dosya takip.xlsx", V.DOSYA, "replace");
  const { page: r } = await sayfaAc(br, o2.s);
  await h("L7", "Soru zamanı başka pencere açıksa araya girmez; pencere kapanınca sorulur", "üstüne açılmadı · kapanınca soruldu", async () => { await r.locator("#hof-sidecard .hof-side-item", { hasText: "Görevler" }).click(); await r.waitForSelector(`${TOP} [data-list]`); const x = await soruldu(r, 4500), t = await baslik(r); await r.locator(TOP).getByRole("button", { name: "Kapat", exact: true }).last().click(); const y = await soruldu(r, 9000); return { tuttu: !x && t === "Görevler" && y, gorulen: `${x ? "üstüne açıldı" : "üstüne açılmadı"} · kapanınca ${y ? "soruldu" : "sorulmadı"}` }; });
  await kapat(r);

  const { page: u } = await sayfaAc(br, o3.s);
  await h("L8", "Program açıkken deneme sonradan başlarsa (internet geç geldi) sayfa yenilenmeden sorulur", "önce yok → deneme başlayınca soruldu", async () => { const x = await soruldu(u, 3500); await kapat(u); olsun("deneme", await o3.a.post("/api/license/trial", {})); const y = await soruldu(u, 9000); return { tuttu: !x && y, gorulen: `${x ? "erken soruldu" : "önce yok"} → ${y ? "soruldu" : "sorulmadı"}` }; });
  await h("L9", "Telefon ve e-posta boşsa pencere kapanmaz, nedeni yazılır", "telefon veya e-posta yazın", async () => { if (!(await u.locator(FORM).count())) return { tuttu: false, gorulen: "pencere yok" }; await u.fill(FORM, "Örnek Ofis"); await u.locator(TOP).getByRole("button", { name: "Bilgileri Gönder" }).click(); await u.waitForFunction(() => document.querySelector(".hof-form-error")?.textContent.trim(), null, { timeout: 5000 }); const m = await metin(u, `${TOP} .hof-form-error`); return { tuttu: /telefon veya e-posta/.test(m), gorulen: m }; });
  await h("L10", "DEĞİŞMEZ: deneme bitince (31. gün) bu soru gelmez; Görevler'de atama düğmesi yok, pencere açılır", "firma sorusu yok · Görevler · 0 düğme", async () => { await gun(o3, u, 31); const x = await soruldu(u, 4500); await kapat(u); await u.locator("#hof-sidecard .hof-side-item", { hasText: "Görevler" }).click(); await u.waitForSelector(`${TOP} [data-list]`); const t = await baslik(u), n = await u.locator(TOP).getByRole("button", { name: /Görev Ata|Yeni Görev/ }).count(); return { tuttu: !x && t === "Görevler" && n === 0, gorulen: `${x ? "soruldu" : "firma sorusu yok"} · ${t} · ${n} düğme` }; });
} catch (e) { console.log(`KURULUM HATASI: ${e.stack}`); process.exitCode = 2; } finally { await br.close(); for (const o of [o2, o3]) await o.s.close(); }
process.exit(process.exitCode || D.bitir());
