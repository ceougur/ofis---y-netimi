import { createRequire } from "node:module";
import fs from "node:fs";
import { B, serve, newDb, clear, sql, inst, ev, M } from "./ortak.mjs";
const { chromium } = createRequire("/home/user/ofis---y-netimi/node_modules/x.js")("playwright");
const [version, only] = process.argv.slice(2);
const db = { version };
newDb(db);
const S = await serve(version, db);
const browser = await chromium.launch();
const out = (k, v) => console.log(`${version}|${k}|${typeof v === "string" ? v : JSON.stringify(v)}`);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let page, errs;
async function start(hash = "ozet") {
  await page?.context().close(); S.rules.length = 0; errs = [];
  page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" })).newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(`${S.url}#${hash}`); await idle();
}
const idle = async () => { let q = 0; for (let i = 0; i < 400 && q < 4; i++) { await sleep(40); q = S.pending ? 0 : q + 1; } };
const nav = async v => { await page.click(`.tabs a[data-view="${v}"]`); await idle(); };
const modalAcik = () => page.evaluate(() => !document.querySelector("#modal").hidden);
const baslik = async () => (await modalAcik()) ? `${await page.textContent("#modalEyebrow")} / ${await page.textContent("#modalTitle")}` : "(pencere yok)";
const toast = () => page.evaluate(() => { const t = document.querySelector("#toast"); return t.classList.contains("show") ? t.textContent : ""; });
const kutu = f => page.textContent(`.stat[data-go="kullananlar"][data-filter="${f}"] strong`);
const satir = () => page.locator("#installList > .rows button.row").count();
const formDeger = n => page.evaluate(k => document.querySelector(`#modalBody [name="${k}"]`)?.value ?? null, n);
const oz = () => page.evaluate(() => ({ kutular: [...document.querySelectorAll(".stat")].map(s => [...s.children].map(x => x.textContent).join("~")), kartlar: [...document.querySelectorAll("#content section.card:not(#infraSection)")].map(c => c.innerText.replace(/\s+/g, " ").slice(0, 260)), hepsi: document.querySelectorAll("#content .stats").length ? "" : document.querySelector("#content").innerText }));
const kart = m => page.click(`#content [data-act="open-installation"][data-machine="${M(m)}"] >> nth=0`);
const T = {
  async S1_guncelKart() {
    inst(db, 1, { ad: "Örnek Ofis Bir", tel: "0500 000 00 01" }); await start("kullananlar");
    sql(db, `update lisans.installations set office_name='Örnek Ofis Yeni', phone='0500 000 00 99', contact='Deneme Kişi' where machine='${M(1)}'`);
    await kart(1); await idle(); const b = await baslik();
    await page.click('[data-do="edit"]'); await page.fill('[name="note"]', "aranacak"); await page.click('#modalBody button[type=submit]'); await idle();
    out("S1 kart; not kaydından sonra VT", `${b} -> ${sql(db, "select office_name||'|'||phone||'|'||contact||'|'||note from lisans.installations")}`);
  },
  async S2_kutuListe() {
    for (const n of [1, 2]) inst(db, n, { ad: `Örnek Ofis ${n}`, tel: `0500 000 00 0${n}` });
    await start("kullananlar"); const once = await satir();
    for (const n of [3, 4, 5]) inst(db, n, { ad: `Örnek Ofis ${n}`, tel: `0500 000 00 0${n}`, gun: 3 });
    await nav("ozet"); const k = await kutu("all"), kd = await kutu("trial");
    S.mark(); await page.click('.stat[data-filter="all"][data-go="kullananlar"]'); await idle();
    const chip = await page.textContent('.chip[data-filter-key="all"] b');
    out("S2 ilk satır / Özet kutusu / tıklayınca sekme / satır / istek", `${once} / ${k} (denemede ${kd}) / ${chip} / ${await satir()} / ${S.count()}`);
    await page.screenshot({ path: `${B}/${version}-S2.png` });
  },
  async S3_lisansVer() {
    inst(db, 1, { ad: "Eski Ad Ofis", tel: "0500 000 00 01", gun: 3 }); await start("kullananlar");
    inst(db, 2, { ad: "Yeni Deneme Ofis", tel: "0500 000 00 02", gun: 3 });
    sql(db, `update lisans.installations set office_name='Yeni Ad Ofis', phone='0500 000 00 77' where machine='${M(1)}'`);
    await nav("ozet"); const say = await page.locator('[data-act="give-license"]').count();
    await page.click(`[data-act="give-license"][data-machine="${M(2)}"]`); await idle();
    out("S3a listede sonradan gelen ofise 'Lisans ver'", `aranacak ${say} satır -> ${await baslik()} toast='${await toast()}'`);
    await page.screenshot({ path: `${B}/${version}-S3a.png` });
    if (await modalAcik()) await page.click("#modalClose");
    const ekran = await page.locator(".attn", { has: page.locator(`[data-machine="${M(1)}"]`) }).locator("b").first().textContent();
    await page.click(`[data-act="give-license"][data-machine="${M(1)}"]`); await idle();
    const f = [await formDeger("customer"), await formDeger("phone")];
    await page.click('#modalBody button[type=submit]'); await idle();
    out("S3b adı değişmiş ofise 'Lisans ver'", `satırda '${ekran}', formda ${JSON.stringify(f)}, VT lisans: ${sql(db, "select customer||'|'||phone from lisans.licenses")}`);
  },
  async S4_ikiKart() {
    for (const n of [1, 2]) inst(db, n, { ad: `Örnek Ofis ${n}`, tel: `0500 000 00 0${n}` });
    await start("kullananlar"); S.mark(); S.rule("installations", { delay: 2500 });
    await kart(1); await sleep(400); const ara = await baslik();
    if (!(await modalAcik())) await kart(2); await sleep(500);
    const b2 = await baslik(); await page.click('[data-do="edit"]'); await page.fill('[name="note"]', "yazılıp gönderilmemiş not"); await sleep(3000);
    out("S4 yavaş 1. kart, sonra 2. kart; not yazılırken", `0,4 sn: ${ara} | açılan: ${b2} | 3 sn sonra: ${await baslik()} not=${await formDeger("note")} istek ${S.count()}`);
    await page.screenshot({ path: `${B}/${version}-S4.png` });
  },
  async S5_yeniLisansFormu() {
    inst(db, 1, { ad: "Örnek Ofis 1", tel: "0500 000 00 01", gun: 3 }); await start("ozet");
    S.rule("installations", { delay: 2500 });
    await page.click('.attn [data-act="open-installation"]'); await sleep(400); const ara = await baslik();
    if (await modalAcik()) await page.click("#modalClose");
    await page.click('[data-act="new-license"]'); await page.fill('[name="customer"]', "Telefondaki Müşteri"); await page.fill('[name="phone"]', "0500 000 00 55"); await sleep(3000);
    out("S5 yavaş Ayrıntı, sonra + Yeni lisans formu", `0,4 sn: ${ara} | 3 sn sonra: ${await baslik()} müşteri=${await formDeger("customer")}`);
  },
  async S6_kartHata() {
    inst(db, 1, { ad: "Örnek Ofis 1", tel: "0500 000 00 01" }); await start("kullananlar");
    S.rule("installations", { fail: {} }); await kart(1); await idle();
    out("S6 kart açılırken liste hatası", `${await baslik()} toast='${await toast()}'`);
    await page.screenshot({ path: `${B}/${version}-S6.png` });
    if (await modalAcik()) await page.click("#modalClose");
    await nav("ozet"); await nav("kullananlar"); out("S6b hatadan sonra Kullananlar satır", String(await satir()));
  },
  async S7_ozetHata() {
    inst(db, 1, { ad: "Örnek Ofis 1", tel: "0500 000 00 01", gun: 3 }); ev(db, "trial.started", 1, { m: 1 });
    for (const [ad, k] of [["liste", ["installations"]], ["hareket", ["events"]], ["ikisi", ["installations", "events"]], ["overview", ["overview"]]]) {
      await start("ayarlar"); for (const a of k) S.rule(a, { fail: {} });
      await nav("ozet"); out(`S7 ${ad}`, await oz()); if (ad === "ikisi") await page.screenshot({ path: `${B}/${version}-S7.png`, fullPage: true });
      await page.click("#refreshButton"); await idle(); out(`S7 ${ad} Yenile sonrası`, (await oz()).kutular[0] || "yok");
    }
    await start("ayarlar"); for (const a of ["installations", "events", "overview"]) S.rule(a, { fail: { status: 401, code: "SESSION", error: "Oturumunuz kapandı." } });
    await nav("ozet"); out("S7 oturum bitti", await page.evaluate(() => `giriş görünür=${!document.querySelector("#login").hidden} ${document.querySelector("#loginError").textContent}`));
    out("S7 sayfa hatası", errs);
  },
  async S8_sinir() {
    const son = async () => (await oz()).kartlar[1];
    await start("ozet"); out("S8 boş", await son());
    ev(db, "operator.login", 1000, { actor: "operator" }); await start("ozet"); out("S8 1000 giriş, 1 gün", await son()); await nav("hareketler"); out("S8 Hareketler", await page.evaluate(() => `${document.querySelectorAll("#eventList .ev").length} satır; ${document.querySelector("#eventNote")?.textContent || "-"}`));
    clear(db); ev(db, "operator.login", 1000, { actor: "operator", adim: "3 hours" }); await start("ozet"); out("S8 1000 giriş, 125 gün", await son()); await nav("hareketler"); out("S8 Hareketler 125 gün", await page.evaluate(() => `${document.querySelectorAll("#eventList .ev").length} satır; ${document.querySelector("#eventNote")?.textContent || "-"}`));
    clear(db); ev(db, "license.created", 5, { basla: 90, actor: "operator" }); await start("ozet"); out("S8 5 eski", await son());
    clear(db); ev(db, "operator.login", 5, { actor: "operator" }); await start("ozet"); out("S8 yalnız 5 giriş", await son());
    clear(db); ev(db, "license.created", 1000, { basla: 90, actor: "operator" }); await start("ozet"); out("S8 1000 eski (hepsi 90+ gün)", await son());
    clear(db); ev(db, "operator.login", 999, { actor: "operator" }); ev(db, "license.created", 3, { basla: 2, actor: "operator" }); await start("ozet"); out("S8 999 giriş altında 3 lisans", await son());
  },
  async S9_akislar() {
    inst(db, 1, { ad: "Örnek Ofis 1", tel: "0500 000 00 01", gun: 3 }); inst(db, 2, { ad: "Örnek Ofis 2", tel: "0500 000 00 02", gun: 3 }); inst(db, 3, { tel: "0500 000 00 03", gun: -5 });
    const durum = async () => `${await baslik()} | ${await page.evaluate(() => document.querySelector("#modalBody .pill")?.textContent || "")} | çipler ${await page.evaluate(() => [...document.querySelectorAll(".chip b")].map(b => b.textContent).join(","))} | ${await page.evaluate(() => [...document.querySelectorAll("#installList > .rows .row, .attn")].map(r => r.innerText.replace(/\s+/g, " ")).join(" ; ").slice(0, 330))} | istek ${S.count()}`;
    const kapat = async () => { if (await modalAcik()) await page.click("#modalClose"); };
    for (const sayfa of ["kullananlar", "ozet"]) {
      await start(sayfa); S.mark();
      const adim = async (ad, f) => { S.mark(); await f(); await idle(); out(`S9 ${sayfa} ${ad}`, await durum()); await kapat(); };
      const gonder = () => page.click("#modalBody button[type=submit]");
      const ac = async (m, d) => { await kart(m); await idle(); if (d) await page.click(`[data-do="${d}"]`); };
      await adim("kart aç", () => ac(1));
      await adim("deneme uzat", async () => { await ac(1, "extend-trial"); await gonder(); });
      await start(sayfa); sql(db, "update lisans.installations set trial_expires_at=now()+interval '3 days' where machine='" + M(1) + "'"); await start(sayfa);
      await adim("engelle", async () => { await ac(1, "trial-block"); await gonder(); });
      sql(db, "update lisans.installations set trial_status='active'"); await start(sayfa);
      await adim("not", async () => { await ac(1, "edit"); await page.fill('[name="note"]', "not " + sayfa); await gonder(); });
      await adim("lisans ver", async () => { await ac(2, "give"); await gonder(); });
      await adim("KVKK", async () => { await ac(3, "forget"); await gonder(); });
      if (sayfa === "kullananlar") { await adim("lisans kartı", async () => { await ac(2, "open-license"); }); }
      out(`S9 ${sayfa} VT`, sql(db, "select string_agg(office_name||'|'||phone||'|'||note||'|'||trial_status, ' ; ' order by machine) from lisans.installations").replace(/\d\d\.\d\d\.\d{4}/g, "T"));
      clear(db); inst(db, 1, { ad: "Örnek Ofis 1", tel: "0500 000 00 01", gun: 3 }); inst(db, 2, { ad: "Örnek Ofis 2", tel: "0500 000 00 02", gun: 3 }); inst(db, 3, { tel: "0500 000 00 03", gun: -5 });
    }
    sql(db, "select lisans.op_create_license('{\"customer\":\"Silinecek Lisans\"}'::jsonb,'')"); await start("lisanslar"); S.mark();
    await page.click('[data-act="open-license"]'); await idle(); await page.click('[data-do="delete"]'); await page.click("#modalBody button[type=submit]"); await idle();
    out("S9 lisans sil", `${await baslik()} | lisans ${sql(db, "select count(*) from lisans.licenses")} | ${await page.innerText("#licenseList")} | istek ${S.count()}`);
    out("S9 sayfa hatası", errs);
  },
  async S10_cikis() {
    inst(db, 1, { ad: "Örnek Ofis 1", tel: "0500 000 00 01" }); await start("kullananlar"); S.rule("installations", { delay: 2000 });
    await kart(1); await sleep(200); if (await modalAcik()) await page.click("#modalClose"); await page.click("#logoutButton"); await sleep(2600);
    out("S10 kart yüklenirken çıkış", `giriş görünür=${await page.evaluate(() => !document.querySelector("#login").hidden)} ${await baslik()}`);
  },
  async S11_kaydetSonrasi() {
    inst(db, 1, { ad: "Örnek Ofis 1", tel: "0500 000 00 01" }); await start("kullananlar"); await kart(1); await idle();
    await page.click('[data-do="edit"]'); await page.fill('[name="note"]', "bir"); S.rule("installations", { delay: 1500, times: 3 }); await page.click("#modalBody button[type=submit]"); await sleep(500);
    await page.fill('[name="note"]', "iki"); await sleep(3500); out("S11 kaydettikten sonra yavaş yenileme sırasında ikinci not", `${await baslik()} not=${await formDeger("note")} VT=${sql(db, "select note from lisans.installations")}`);
  },
  async S12_lisansKartiBayat() {
    inst(db, 1, { ad: "Örnek Ofis 1", tel: "0500 000 00 01" }); await start("lisanslar"); await nav("kullananlar");
    sql(db, `select lisans.op_create_license('{"customer":"Örnek Ofis 1","machine":"${M(1)}"}'::jsonb,'')`);
    await kart(1); await idle(); const b = await page.evaluate(() => document.querySelector("#modalBody .pill").textContent); const d = await page.locator('[data-do="open-license"]').count();
    if (d) { await page.click('[data-do="open-license"]'); await idle(); } out("S12 lisans başka yerde verildi; kart, Lisansı aç", `${b} | düğme ${d} | ${await baslik()} toast='${await toast()}'`);
  },
};
for (const [ad, f] of Object.entries(T)) {
  if (only && !only.split(",").some(o => ad.startsWith(o + "_"))) continue;
  clear(db);
  try { await f(); } catch (e) { out(`${ad} BETİK HATASI`, e.message.split("\n").slice(0, 3).join(" ")); }
}
await browser.close(); S.close(); console.log(`${version}|BİTTİ`);
