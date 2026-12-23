// 2.5.5 kucuk O1, O2 — Operatör Merkezi (site deposu; KOK=/home/user/destekofis). Sayfa gerçek dosyalarıyla açılır, yalnız /api/operator yanıtları burada (canlı hizmete istek YOK).
import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { KOK, defter } from "./ortak.mjs";
const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
const BUGUN_TUTMAZ = ["O1-1", "O1-2", "O1-3", "O1-4", "O1-5", "O1-6", "O1-7", "O2-1", "O2-2"];
const { hucre, bitir } = defter(BUGUN_TUTMAZ);
const M = "a1b2c3d4e5f60718293a4b5c6d7e8f90";
const gunSonu = ymd => new Date(`${ymd}T23:59:59+03:00`).toISOString();
const lisans = (id, customer, bitis, ek = {}) => ({ id, customer, contact: "", phone: "", email: "", note: "", message: "", key: `DO-${id}`, status: "active", state: "active", offline: false, machine: null, installation: null, everBound: true, mobileLimit: 3, createdAt: "2026-01-05T09:00:00Z", expiresAt: bitis && gunSonu(bitis), ...ek });
const LISANSLAR = [
  lisans("L1", "Ocak Sonu Ofisi", "2027-01-31", { machine: M, installation: { officeName: "Deneme Ofisi", lastSeen: "2026-12-22T09:00:00Z" } }),
  lisans("L2", "Ağustos Sonu Ofisi", "2027-08-31"), lisans("L3", "Artık Yıl Ofisi", "2028-02-29"), lisans("L4", "Olağan Ofis", "2027-03-15"),
];
const KURULUM = [{ machine: M, officeName: "Deneme Ofisi", contact: "Ayşe Deneme", phone: "0500 111 22 33", email: "", note: "", version: "2.5.4", lastSeen: "2026-12-22T09:00:00Z", firstSeen: "2026-02-01T09:00:00Z", state: "licensed", trial: null, license: LISANSLAR[0] }];
const OLAYLAR = [
  { id: 1, type: "license.created", at: "2026-12-20T09:00:00Z", machine: M, licenseId: "L1", officeName: "Deneme Ofisi", detail: {} },
  { id: 2, type: "license.created", at: "2026-12-19T09:00:00Z", machine: null, licenseId: "L2", officeName: "Ağustos Sonu Ofisi", detail: {} },
];
const istekler = [];
const yanit = ({ action, args }) => {
  istekler.push({ action, args });
  if (action === "me") return { session: { createdAt: "2026-12-23T08:00:00Z" } };
  if (action === "overview") return { attention: [], logins: [], unusedLicenses: 0 };
  if (action === "installations") return { items: KURULUM };
  if (action === "licenses") return { items: LISANSLAR };
  if (action === "events") return { items: OLAYLAR.filter(o => (!args.machine || o.machine === args.machine) && (!args.licenseId || o.licenseId === args.licenseId)) };
  if (action === "update_license") return { license: LISANSLAR.find(item => item.id === args.id) };
  return null;
};
const TUR = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
  const yol = new URL(req.url, "http://x").pathname;
  if (yol === "/api/operator") {
    let govde = "";
    req.on("data", parca => (govde += parca));
    req.on("end", () => {
      const data = yanit(JSON.parse(govde));
      res.writeHead(data ? 200 : 500, { "content-type": "application/json" });
      res.end(JSON.stringify(data ? { ok: true, ...data } : { ok: false, error: "Betikte yok" }));
    });
    return;
  }
  const dosya = path.join(KOK, "web", path.normalize(yol));
  if (!dosya.startsWith(path.join(KOK, "web")) || !existsSync(dosya) || !TUR[path.extname(dosya)]) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TUR[path.extname(dosya)] }).end(readFileSync(dosya));
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
async function ac(hash, { simdi = "2026-12-23T12:00:00+03:00", timezoneId = "Europe/Istanbul" } = {}) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR", timezoneId });
  await context.clock.setFixedTime(new Date(simdi));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(`${BASE}/admin.html#${hash}`);
  await page.waitForSelector("#app:not([hidden]) #content h1");
  return page;
}
const metin = (page, sel) => page.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim());
/** Lisansı aç → Süreyi değiştir → seçenek → 'Yeni bitiş' yazısındaki gün. */
async function uzat(page, ofis, secenek) {
  await page.reload(); // açık form 'yazdıklarınız' sorusunu sonraki hücreye taşımasın
  await page.waitForSelector("#app:not([hidden]) #content h1");
  await page.locator("#licenseList .row", { hasText: ofis }).click();
  await page.locator("#modal").getByRole("button", { name: "Süreyi değiştir" }).click();
  await page.locator("#modal .choice label", { hasText: secenek }).click();
  return (await metin(page, "#modal [data-preview]")).replace("Yeni bitiş: ", "");
}
try {
  const page = await ac("lisanslar");
  // Kural: ay eklenince o ayda gün yoksa ayın SON günü (29.02.2028 artık yıl). Bugün: taşan günler sonraki aya kayar (31 Ocak + 1 ay = '31 Şubat' = 3 Mart).
  await hucre("O1-1", "31.01.2027 +1 ay", "28.02.2027", () => uzat(page, "Ocak Sonu Ofisi", "+1 ay"));
  await hucre("O1-2", "31.01.2027 +3 ay", "30.04.2027", () => uzat(page, "Ocak Sonu Ofisi", "+3 ay"));
  await hucre("O1-3", "31.08.2027 +6 ay (artık yıl)", "29.02.2028", () => uzat(page, "Ağustos Sonu Ofisi", "+6 ay"));
  await hucre("O1-4", "29.02.2028 +1 yıl", "28.02.2029", () => uzat(page, "Artık Yıl Ofisi", "+1 yıl"));
  await hucre("O1-8", "DEĞİŞMEZ 15.03.2027 +3 ay", "15.06.2027", () => uzat(page, "Olağan Ofis", "+3 ay"));
  await hucre("O1-9", "DEĞİŞMEZ 31.01.2027 +1 yıl", "31.01.2028", () => uzat(page, "Ocak Sonu Ofisi", "+1 yıl"));
  await hucre("O1-5", "kaydedilen bitiş = yazıdaki günün sonu (İstanbul)", "2027-02-28T20:59:59.000Z", async () => {
    await uzat(page, "Ocak Sonu Ofisi", "+1 ay");
    await page.locator("#modal").getByRole("button", { name: "Kaydet" }).click();
    await page.waitForSelector("#modal [data-history]");
    return istekler.filter(item => item.action === "update_license").at(-1)?.args.expiresAt;
  });
  const tokyo = await ac("lisanslar", { timezoneId: "Asia/Tokyo" });
  // 29.02.2028 İstanbul gün sonu Tokyo'da 1 Mart sabahıdır; yerel saatle +1 ay = 1 Nisan sabahı = İstanbul'da 31.03 (iki gün fazla).
  await hucre("O1-6", "Tokyo saatli bilgisayarda 29.02.2028 +1 ay", "29.03.2028", () => uzat(tokyo, "Artık Yıl Ofisi", "+1 ay"));
  const artik = await ac("lisanslar", { simdi: "2028-02-29T12:00:00+03:00" });
  await hucre("O1-7", "29.02.2028'de yeni lisans, 1 yıl", "Bitiş: 28.02.2029", async () => {
    await artik.locator("#content").getByRole("button", { name: "+ Yeni lisans" }).click();
    await artik.locator("#modal .choice label", { hasText: "1 yıl" }).click();
    return metin(artik, "#modal [data-preview]");
  });

  // O2: penceredeki Geçmiş'te ofis adı düz yazı; sayfadaki listede düğme çalışır.
  const gecmis = async p => {
    await p.waitForSelector("#modal [data-history] .ev");
    return [await p.locator("#modal [data-history] button.who").count(), /Deneme Ofisi/.test(await metin(p, "#modal [data-history]"))];
  };
  const kurulum = await ac("kullananlar");
  await hucre("O2-1", "Kurulum › Ayrıntı › Geçmiş: ad var, düğme yok", [0, true], async () => {
    await kurulum.locator('#content [data-act="open-installation"]').first().click();
    return gecmis(kurulum);
  });
  const lisansSayfasi = await ac("lisanslar");
  await hucre("O2-2", "Lisans › Geçmiş: ad var, düğme yok", [0, true], async () => {
    await lisansSayfasi.locator("#licenseList .row", { hasText: "Ocak Sonu Ofisi" }).click();
    return gecmis(lisansSayfasi);
  });
  const hareketler = await ac("hareketler");
  await hucre("O2-3", "DEĞİŞMEZ Hareketler: ofis adı düğme, kurulum ve lisans kartını açar", [2, "Deneme Ofisi", "Ağustos Sonu Ofisi"], async () => {
    const adet = await hareketler.locator("#eventList button.who").count();
    await hareketler.locator("#eventList button.who", { hasText: "Deneme Ofisi" }).click();
    await hareketler.waitForSelector("#modal [data-history]");
    const ilk = await metin(hareketler, "#modalTitle");
    await hareketler.keyboard.press("Escape");
    await hareketler.locator("#eventList button.who", { hasText: "Ağustos Sonu Ofisi" }).click();
    await hareketler.waitForFunction(() => document.querySelector("#modalTitle").textContent === "Ağustos Sonu Ofisi");
    return [adet, ilk, await metin(hareketler, "#modalTitle")];
  });
  const ozet = await ac("ozet");
  await hucre("O2-4", "DEĞİŞMEZ Özet › Son hareketler: ofis adı düğme", 2, async () => {
    await ozet.waitForSelector("#content .timeline .ev");
    return ozet.locator("#content .timeline button.who").count();
  });
} finally {
  await browser.close();
  server.close();
}
process.exit(bitir());
