// devirwa kabul 4/4 — EKRAN (002): Yıl Sonu Devri ön denetim cümlesi → devir ekrandan → Gönderimler'de 'Durduruldu (Devir)' → ekrandan yeni gönderim: alan elenir, almayan gider.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { KOK, NOW, ADMIN_PASSWORD, URLS, bitir, giden, hucre, ilk, kanca, kurulum, ok, startWa, temel, yeniSirket } from "./ortak.mjs";
const { chromium } = createRequire(path.join(KOK, "package.json"))("playwright");
const KUTU = ".hof-modal-backdrop.is-visible", UST = `${KUTU}:nth-last-child(1 of ${KUTU})`;
const RESIM = path.join(path.dirname(new URL(import.meta.url).pathname), "resim");
mkdirSync(RESIM, { recursive: true });
let tarayici, ctx, sayfa;
const o = {}; // adım adım dolar: geç bir adım düşerse erken hücreler yine ölçülür
const al = async ad => {
  const hata = await E().then(() => null, e => e);
  if (!(ad in o)) throw hata || new Error(`${ad} okunmadı`);
  return o[ad];
};
const E = kurulum(async () => {
  ctx = await startWa({ now: NOW, maxCompanies: 3 });
  const s = await yeniSirket(ctx, "Ekran Şirketi");
  for (const x of [ilk(ctx), s]) {
    const st = await ok("veri", x.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: [{ name: "Kayıtlar", matrix: [["Ad Soyad", "Telefon"], ["Örnek Kişi", "0500 000 00 09"]] }] }));
    await ok("veri onayı", x.post("/api/workspace/dataset/commit", { stageId: st.stageId, mode: "replace", confirm: true }));
  }
  await temel(s);
  await ok("bağlantıyı sına", s.post(`${URLS.conn}/test`, {}));
  const alan = await s.cari("Alan Kişi", "0500 800 00 01"), kalan = [await s.cari("Kalan Bir", "0500 800 00 02"), await s.cari("Kalan İki", "0500 800 00 03")];
  await ok("günlük sınır 1", s.put(URLS.sending, { dailyCap: 1 }));
  const is = await s.gonder([alan, ...kalan]);
  await ctx.drain();
  if (giden(ctx, alan) !== 1 || (await s.isler(is)).filter(x => x === "Sınır Nedeniyle Bekliyor").length !== 2) throw new Error("ön koşul: 1 gitti, 2 sınırda");
  tarayici = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
  const c = await tarayici.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR" });
  await c.clock.setFixedTime(new Date(NOW.time));
  await c.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  const p = (sayfa = await c.newPage());
  p.setDefaultTimeout(20_000);
  const kok = ctx.server.base;
  const metin = async sec => (await p.locator(sec).first().innerText()).replace(/\s+/g, " ").trim();
  const dugme = (ad, kap = "") => p.locator(`${kap} button:visible`).filter({ hasText: ad }).first();
  await p.goto(`${kok}/`);
  await p.fill("#hof-auth input[name=username]", "admin");
  await p.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]);
  await p.waitForSelector("#hof-sidecard");
  // Şirket seçici: 002
  await p.click("#hof-company [data-toggle]");
  await Promise.all([p.waitForEvent("load"), p.click(`#hof-company [data-pick="${s.id}"]`)]);
  await p.waitForFunction(() => /Ekran Şirketi/.test(document.querySelector("#hof-company .hof-session-text strong")?.textContent || ""));
  // YALNIZ betiğin kendi sınaması (ortak.mjs TAKLIT): durdurma bugünkü 'geri yükleme' nedeniyle taklit edilir.
  if (process.env.TAKLIT) kanca.izle = ad => ad === "takas-kayit" && ctx.wa.ledger.stopCompany(s.id, "restored", ctx.clock().toISOString());
  // Yıl Sonu Devri sihirbazı
  await p.goto(`${kok}/admin.html#devir`);
  await p.locator("#adm-devir [data-devir-basla]").click();
  const adim = async n => p.waitForSelector(`#adm-devir [data-devir-sihirbaz][data-adim="${n}"]`);
  await adim(1);
  o.sirket = await p.evaluate(() => window.HOF.companyId);
  if (o.sirket !== s.id) throw new Error(`ön koşul: ekran 002'de olmalı, ${o.sirket}`);
  await p.click("#adm-devir [data-devir-ileri]");
  await p.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60_000 });
  o.denetim = await metin("#adm-devir [data-devir-on-denetim]");
  await p.locator("#adm-devir article", { hasText: "WhatsApp Gönderimi Durdurulacak" }).first().scrollIntoViewIfNeeded();
  await p.screenshot({ path: path.join(RESIM, "1-on-denetim.png") });
  await p.click("#adm-devir [data-devir-ileri]");
  await adim(3);
  await p.check('#adm-devir input[name="devir-option"][value="borc-alacak"]');
  await p.click("#adm-devir [data-devir-ileri]");
  await adim(4);
  await p.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 60_000 });
  o.rapor = await metin("#adm-devir [data-devir-rapor]");
  await p.click("#adm-devir [data-devir-ileri]");
  await adim(5);
  await p.fill("#adm-devir [data-devir-onay-kod]", s.code);
  await p.click("#adm-devir [data-devir-ileri]");
  await p.waitForSelector('#adm-devir [data-devir-sonuc="tamam"]', { timeout: 60_000 });
  // Cari Listesi → WhatsApp → Gönderimler
  await p.goto(`${kok}/`);
  await p.waitForSelector("#hof-sidecard");
  const pencere = async () => {
    await p.click('#hof-sidecard [data-action="accounts"]');
    await p.click(`${UST} [data-status="all"]`);
    await dugme("Tümüne WhatsApp Ekstre", UST).click();
    await p.waitForSelector(`${UST} [data-wa-path="api"], ${UST} [data-wa-api]`);
    if (await p.locator(`${UST} [data-wa-path="api"]:visible`).count()) await p.click(`${UST} [data-wa-path="api"]`);
    await p.waitForSelector(`${UST} [data-wa-api] [data-wa-api-send]`, { state: "attached" });
  };
  await pencere();
  await dugme("Gönderimler", `${UST} [data-wa-api]`).click();
  await p.click(`${UST} [data-wa-api-open="${is}"] td`);
  await p.waitForSelector(`${UST} [data-wa-batch="${is}"]`);
  o.is = await metin(`${UST} [data-wa-batch="${is}"]`);
  o.durum = await metin(`${UST} [data-wa-batch-state]`);
  o.satirlar = (await p.locator(`${UST} [data-wa-job]`).evaluateAll(l => l.map(r => [r.cells[0].innerText.trim(), r.cells[2].innerText.trim()]))).sort();
  o.dugmeler = await p.locator(`${UST} .hof-wa-actions button`).allInnerTexts();
  await p.screenshot({ path: path.join(RESIM, "2-gonderim.png") });
  o.api = await s.hal(is);
  // Yeni gönderim: ekrandan
  await ok("günlük sınır yok", s.put(URLS.sending, { dailyCap: null }));
  await dugme("Gönderimler", `${UST} [data-wa-batch]`).click();
  await dugme("Yeni Gönderim", `${UST} [data-wa-api]`).click();
  await p.waitForSelector(`${UST} [data-wa-api-person]`);
  o.kisiler = Object.fromEntries((await p.locator(`${UST} [data-wa-api-person]`).evaluateAll(l => l.map(r => [r.cells[0].innerText.trim(), r.cells[2].innerText.trim().split("\n")[0]]))).filter(r => /^(Alan|Kalan)/.test(r[0])).sort());
  await p.screenshot({ path: path.join(RESIM, "3-yeni-gonderim.png") });
  const gonder = p.locator(`${UST} [data-wa-api-send]`);
  o.gonderAcik = await gonder.isEnabled();
  if (o.gonderAcik) {
    await gonder.click();
    await p.locator(`${UST} [data-answer="yes"]`, { hasText: "Gönder (2 Kişi)" }).click(); // Gönderim Başlasın mı?
    await p.waitForSelector(`${UST} [data-wa-batch]`);
  }
  await ctx.drain();
  o.ileti = [alan, ...kalan].map(k => giden(ctx, k));
  return o;
});
await hucre("S1", "ön denetim ekranı: 'Devir uygulanınca … Durduruldu (Devir) olur'", [true, false], async () => { const m = await al("denetim"); return [m.includes("Devir uygulanınca bu gönderimler Durduruldu (Devir) olur"), m.includes("Devir başlarken")]; }, { yeni: true });
await hucre("S2", "ön denetim uyarısı işi ve kişiyi sayar (değişmez)", true, async () => /WhatsApp Gönderimi Durdurulacak/.test((await al("denetim"))) && /1 toplu WhatsApp gönderimi bitmedi \(1 süren\); 2 kişiye ileti henüz gitmedi, bunların 2 kişisi sınır nedeniyle bekliyor/.test((await al("denetim"))));
await hucre("S3", "Gönderimler ekranı: Durduruldu + neden 'Durduruldu (Devir)'; API aynı", ["Durduruldu", true, ["Durduruldu", "Durduruldu (Devir)"]], async () => { return [await al("durum"), (await al("is")).includes("Durduruldu (Devir)"), await al("api")]; }, { yeni: true });
await hucre("S4", "kişi satırları: alan aynen, kalan ikisi Durduruldu", [["Alan Kişi", "Meta Kabul Etti"], ["Kalan Bir", "Durduruldu"], ["Kalan İki", "Durduruldu"]], async () => (await al("satirlar")), { yeni: true });
await hucre("S5", "durmuş işte Duraklat / Devam Et / İptal Et yok", ["Kapat"], async () => (await al("dugmeler")), { yeni: true });
await hucre("S6", "yeni gönderim ekranı: alan elenir, kalan ikisi gönderilecek", { "Alan Kişi": "Daha Önce Gönderildi", "Kalan Bir": "Gönderilecek", "Kalan İki": "Gönderilecek" }, async () => (await al("kisiler")), { yeni: true });
await hucre("S7", "ekrandan Gönder → kişi başına TEK ileti", [true, [1, 1, 1]], async () => [(await al("gonderAcik")), (await al("ileti"))], { yeni: true });
if (process.env.SON_RESIM) await sayfa?.screenshot({ path: path.join(RESIM, "son.png") }).catch(() => {});
await tarayici?.close().catch(() => {});
await ctx?.close().catch(() => {});
bitir();
