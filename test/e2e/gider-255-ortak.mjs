// 2.5.5 go-ekran — iki ekran senaryosunun (senaryo-gider-odemesi-255, senaryo-alacak-nedeni-255) ortak kurulumu: sunucu, giriş, insan hızında yazım, sayaç, ekran görüntüsü.
// Sahte durağan saat: bugün 05.11.2026 (ders 13). Pencere seçicisi en üstteki görünür pencere (ders 39). Lisans servisi yok (ders 30).
// GIDER_SAHTE=1: sunucu sözleşmesini (go-sozlesme.md) bilmeyen sunucuda fixtures/gider-sahte-ekran.mjs araya girer; verilmezse gerçek sunucu denenir.
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createClock } from "../../server/lib/clock.mjs";
import { apiOf } from "../banka-210-ortak.mjs";
import { sahteKur } from "../fixtures/gider-sahte-ekran.mjs";
import { ADMIN_PASSWORD, installPageClock, loginAdmin, startTestServer } from "../helpers.mjs";

export const SAHTE = process.env.GIDER_SAHTE === "1";
export const BUGUN = "2026-11-05";
export const W = "/api/workspace";
export const MODAL = ".hof-modal-backdrop.is-visible";
export const UST = `${MODAL}:nth-last-child(1 of ${MODAL})`;
export const KART = `${MODAL} [data-accounts]`;
export const tl = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);

/** akan: sunucu ve sayfa saati işler (duran saatte aynı anda yazılmış iki kayıt ayrılmaz). sunucu: ek sunucu ayarı (ör. { edocEnabled: true }). */
export async function ortam(ad, { akan = false, sunucu = {} } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), `${ad}-`));
  const shots = process.env.EKRAN_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", ad);
  mkdirSync(shots, { recursive: true });
  const clock = createClock({ time: `${BUGUN}T12:00:00+03:00`, fixed: !akan });
  const server = await startTestServer({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: clock, remoteNow: clock, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, ...sunucu });
  const api = apiOf(await loginAdmin(server));
  const store = server.app.store;
  let kilit = "";
  const sahte = SAHTE ? sahteKur({ api, store, bugun: BUGUN, kilit: () => kilit }) : null;
  const sayac = { gecti: 0, kaldi: 0, denenmedi: 0 };
  const hatalar = [];
  const o = {
    root, server, api, store, clock, sahte, sayac, hatalar, page: null,
    must: async (label, promise) => {
      const res = await promise;
      if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
      return res.data;
    },
    ok: (cond, what) => {
      sayac[cond ? "gecti" : "kaldi"] += 1;
      console.log(`  ${cond ? "✓" : "✗"} ${what}`);
      return Boolean(cond);
    },
    esit: (bulunan, beklenen, what) => o.ok(JSON.stringify(bulunan) === JSON.stringify(beklenen), `${what}: ${JSON.stringify(bulunan)}${JSON.stringify(bulunan) === JSON.stringify(beklenen) ? "" : ` (beklenen ${JSON.stringify(beklenen)})`}`),
    denenmedi: what => {
      sayac.denenmedi += 1;
      console.log(`  – DENENMEDİ (sahte sunucu): ${what}`);
    },
    shot: (name, page = o.page) => page.screenshot({ path: path.join(shots, `${ad}-${name}.png`) }).catch(() => null),
    adim: async (title, fn) => {
      console.log(`\n■ ${title}`);
      try {
        await fn();
      } catch (error) {
        o.ok(false, `adım yarıda kaldı: ${String(error?.message || error).split("\n").slice(0, 3).join(" / ")}`);
        await o.shot(`hata-${title.slice(0, 2).trim()}`);
        await o.kapat().catch(() => null);
      }
    },
    kilitle: async gun => {
      await o.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: gun }));
      kilit = gun;
    },
    cari: async (name, type, more = {}) => (await o.must(`cari ${name}`, api.post(`${W}/accounts`, { name, type, registeredOn: "2026-09-01", ...more }))).id,
    hareket: async (id, body) => (await o.must("hareket", api.post(`${W}/accounts/${id}/entries`, body))).entryId,
    /** Tarayıcının kendi oturumuyla istek (sahte sunucu kipinde de sözleşme alanlarıyla). */
    sayfaIstek: async (method, url, body) => {
      const res = await o.page.evaluate(async ([m, u, b]) => {
        const r = await fetch(u, { method: m, headers: { "content-type": "application/json", "x-requested-with": "DestekOfis", "x-hof-request": crypto.randomUUID() }, ...(b ? { body: JSON.stringify(b) } : {}) });
        return { status: r.status, json: await r.json() };
      }, [method, url, body]);
      if (res.status !== 200) throw new Error(`${method} ${url}: ${res.status} ${JSON.stringify(res.json).slice(0, 300)}`);
      return res.json.data;
    },
    satirlar: id => store.all("SELECT kind, amount, date FROM account_entries WHERE account_id = ? ORDER BY rowid", id).map(row => `${row.kind} ${row.amount} ${row.date}`),
    bakiye: async id => (await o.must("kart", api.get(`${W}/accounts/${id}`))).totals.balance,
    hesap: async kod => (await o.must("Ana Defter", api.get(`${W}/ledger`))).trial.accounts.find(row => row.code === kod)?.balance || 0,
    giris: async () => {
      o.browser = await chromium.launch();
      const context = await o.browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
      await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
      await sahte?.bagla(context);
      const page = await context.newPage();
      o.page = page;
      page.setDefaultTimeout(12000);
      page.on("pageerror", error => hatalar.push(error.message));
      o.istek = [];
      page.on("request", request => /\/api\/workspace\/accounts/.test(request.url()) && o.istek.push({ method: request.method(), url: request.url(), body: request.method() === "GET" ? null : request.postDataJSON?.(), kimlik: request.headers()["x-hof-request"] || "" }));
      await installPageClock(page, clock);
      await page.goto(`${server.base}/`);
      await page.fill("#hof-auth input[name=username]", "admin");
      await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
      await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
      await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
      await page.waitForFunction(() => Boolean(window.HOF?.accounts?.open && window.HOF?.dues), null, { timeout: 20000 });
      await page.evaluate(() => {
        localStorage.setItem(`hof-notices-off:${window.HOF.user.id}`, "1");
        document.querySelectorAll("#hof-notices .hof-notice").forEach(node => node.remove());
      });
      await page.waitForTimeout(600);
      return page;
    },
    yaz: async metin => {
      for (const ch of metin) await o.page.keyboard.type(ch, { delay: 45 });
    },
    /** Kutuya tıkla, eskisini sil, insan hızında yaz, Tab. */
    doldur: async (name, metin) => {
      await o.page.click(`${UST} [name="${name}"]`);
      await o.page.keyboard.press("Control+A");
      await o.page.keyboard.press("Backspace");
      await o.yaz(metin);
      await o.page.keyboard.press("Tab");
    },
    /** Tarih kutusu: başsız Chromium ay/gün/yıl sırası bekler (senaryo-cari-vade-245). */
    tarih: async (name, iso) => {
      const [y, m, d] = iso.split("-");
      await o.page.focus(`${UST} [name="${name}"]`);
      await o.yaz(`${m}${d}${y}`);
      await o.page.keyboard.press("Tab");
      const value = await o.page.$eval(`${UST} [name="${name}"]`, node => node.value);
      if (value !== iso) throw new Error(`tarih kutusu ${value}, beklenen ${iso}`);
      await o.page.waitForTimeout(1000); // HOF.dateEntry yazım bittikten 0,7 sn sonra bildirir
    },
    metin: selector => o.page.$eval(selector, node => (node.getClientRects().length ? node.innerText : "").replace(/\s+/g, " ").trim()).catch(() => ""),
    deger: name => o.page.$eval(`${UST} [name="${name}"]`, node => (node.type === "checkbox" ? node.checked : node.value)).catch(() => null),
    gorunur: name => o.page.$eval(`${UST} [name="${name}"]`, node => (node.closest(".hof-field, .hof-check") || node).getClientRects().length > 0).catch(() => false),
    kapat: async () => {
      for (let i = 0; i < 8 && (await o.page.$(MODAL)); i += 1) {
        const evet = await o.page.$(`${UST} [data-answer="yes"]`);
        if (evet) await evet.click().catch(() => null);
        else await o.page.keyboard.press("Escape");
        await o.page.waitForTimeout(220);
      }
    },
    kart: async id => {
      await o.kapat();
      await o.page.evaluate(value => void window.HOF.accounts.open(value), id);
      await o.page.waitForSelector(`${KART} .hof-plan-title`);
      await o.page.waitForTimeout(350);
    },
    /** Karttan hareket formu: kind düğmesi ya da ✎. */
    form: async (id, { kind = "out", entry = "" } = {}) => {
      await o.kart(id);
      await o.page.click(`${KART} ${entry ? `[data-edit-entry="${entry}"][title="Düzelt"]` : `[data-entry="${kind}"]`}`);
      await o.page.waitForSelector(`${UST} form [name="amount"]`);
      await o.page.waitForTimeout(500);
    },
    /** Kaydet: pencere kapanana ve bildirim çıkana kadar; dönüş bildirimin metni. */
    kaydet: async () => {
      await o.page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(node => node.remove()));
      await o.page.click(`${UST} form button[type="submit"]`);
      await o.page.waitForSelector(".hof-toast", { timeout: 12000 });
      await o.page.waitForTimeout(400);
      return (await o.page.$$eval(".hof-toast", nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ").trim()))).join(" | ");
    },
    sonIstek: () => o.istek.filter(item => item.method !== "GET").at(-1),
    kartSatirlari: () => o.page.$$eval(`${KART} .hof-plans-entries tbody tr`, rows => rows.map(row => [...row.children].map(cell => cell.innerText.replace(/\s+/g, " ").trim()).join(" ; "))),
    bitir: async () => {
      o.ok(!hatalar.length, `sayfa hatası yok${hatalar.length ? `: ${hatalar.slice(0, 4).join(" | ")}` : ""}`);
      console.log(`\n${sayac.kaldi ? "✗" : "✓"} ${ad}${SAHTE ? " [SAHTE SUNUCU]" : ""}: ${sayac.gecti} geçti, ${sayac.kaldi} kaldı, ${sayac.denenmedi} denenmedi`);
      await o.browser?.close();
      await server.close();
      process.exitCode = sayac.kaldi ? 1 : 0;
    },
  };
  await o.must("kurulum geç", api.post(`${W}/bank/setup/dismiss`, {}));
  return o;
}
