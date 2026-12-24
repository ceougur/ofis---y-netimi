// 2.5.5 — günlük iş incelemesinin bulguları (G1–G10) EKRANDAN; sunucu yanı ve "nasıl bozulur" listesi test/gunluk-255.test.mjs'te.
// Her bölüm: gerçek tıklama ve yazım, yanıt kodu, ekrandaki yazı, veri tabanındaki satır; sonda Mutabakat Testi. Sahte saat 08.12.2026 (ders 13), lisans servisi ölü adres (ders 30).
// Çalıştırma: node test/e2e/senaryo-gunluk-255.mjs [G1 G5 …] — çıkış: "N geçti, M kaldı" (kaldıysa 1).
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createApp } from "../../server/app.mjs";
import { createClient, createUser, installPageClock } from "../helpers.mjs";
import { escClose } from "./esc-kapat.mjs";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "senaryo-gunluk-255");
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const GUN = "2026-12-08";
const W = "/api/workspace";
const BANK = `${W}/bank`;
const modal = ".hof-modal-backdrop.is-visible";
const top = `${modal}:nth-last-child(1 of ${modal})`;
const form = `${top} form.hof-form`;
const yalniz = process.argv.slice(2);

let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const esit = (got, want, what) => ok(JSON.stringify(got) === JSON.stringify(want), `${what}: ${JSON.stringify(got)}${JSON.stringify(got) === JSON.stringify(want) ? "" : ` (beklenen ${JSON.stringify(want)})`}`);
const icinde = (metin, parca, what) => ok(String(metin).includes(parca), `${what}: ${String(metin).includes(parca) ? `“${parca}”` : `“${String(metin).slice(0, 400)}” (beklenen “${parca}”)`}`);
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return unwrap(res);
};
const browser = await chromium.launch();

/** Yeni ofis (ayrı veri klasörü) + yöneticinin sayfası. */
async function ofis(ad) {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-gunluk-255-"));
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: `${GUN}T10:00:00+03:00`, maxCompanies: 2, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false } });
  const { port } = await app.listen(0, "127.0.0.1");
  const base = `http://127.0.0.1:${port}`;
  const api = createClient(base);
  await api.login("admin", PASS);
  await must("sihirbaz", api.post(`${BANK}/setup/dismiss`, {}));
  const o = {
    ad,
    app,
    api,
    store: app.store,
    cari: (name, type = "customer") => must(`cari ${name}`, api.post(`${W}/accounts`, { name, type, registeredOn: "2026-10-01" })),
    fatura: (accountId, tutar, ek = {}) => must("fatura", api.post(`${W}/invoices`, { scenario: "service_sale", accountId, issueDate: GUN, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" }, ...ek })),
    hareket: (accountId, body) => must("hareket", api.post(`${W}/accounts/${accountId}/entries`, { date: GUN, method: "cash", ...body })),
    banka: (bankName, date = "2026-12-01", ek = {}) => must(`banka ${bankName}`, api.post(`${BANK}/accounts`, { bankName, name: "Ana Hesap", kind: "demand", currency: "TRY", opening: { date, amount: "10.000", confirmed: true }, ...ek })),
    oku: id => must("fatura oku", api.get(`${W}/invoices/${id}`)),
    sonHareket: accountId => ({ ...app.store.get("SELECT kind, amount, date, method, fin_ref AS hesap, note, invoice_id AS fatura FROM account_entries WHERE account_id = ? ORDER BY rowid DESC LIMIT 1", accountId) }),
    kullanici: async (username, role, yetki = null) => {
      await createUser({ client: () => createClient(base) }, api, { username, role });
      if (yetki) {
        const user = (await must("kullanıcılar", api.get("/api/admin/users"))).find(item => item.username === username);
        await must("yetki", api.patch(`/api/admin/users/${user.id}`, { grants: { add: [], remove: [], ...yetki } }));
      }
      return sayfa(o, base, username, "Personel-2026!");
    },
    kapat: async () => {
      for (const s of o.sayfalar) await s.page.context().close();
      const r = await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`));
      ok(r.ok === true, `${ad}: Mutabakat Testi temiz${r.ok ? "" : ` — ${JSON.stringify(r.failures).slice(0, 300)}`}`);
      await app.close();
      fs.rmSync(root, { recursive: true, force: true });
    },
    sayfalar: [],
  };
  o.ana = await sayfa(o, base, "admin", PASS);
  return o;
}
/** Bir kullanıcının tarayıcı penceresi ve üstündeki işler. */
async function sayfa(o, base, username, password, viewport = { width: 1440, height: 1000 }) {
  const context = await browser.newContext({ viewport, locale: "tr-TR" });
  const page = await context.newPage();
  const s = { page, yanitlar: [] };
  page.on("pageerror", e => ok(false, `sayfa hatası (${username}): ${e.message}`));
  page.on("response", async res => {
    const req = res.request();
    if (req.method() === "GET" || !res.url().includes(`${W}/`)) return;
    const body = await res.text().catch(() => "");
    s.yanitlar.push({ method: req.method(), url: new URL(res.url()).pathname, status: res.status(), sent: JSON.parse(req.postData() || "{}"), body });
  });
  s.bekle = ms => page.waitForTimeout(ms);
  s.metin = sel => page.$eval(sel, n => n.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
  s.gorunur = sel => page.$eval(sel, n => n.getClientRects().length > 0).catch(() => false);
  s.deger = sel => page.$eval(sel, n => n.value).catch(() => null);
  s.yaz = async (sel, value) => {
    await page.click(sel);
    await page.fill(sel, "");
    await page.type(sel, value, { delay: 30 });
  };
  s.tarih = async (sel, value) => {
    await page.fill(sel, value);
    await page.$eval(sel, n => n.dispatchEvent(new Event("change", { bubbles: true })));
    await s.bekle(500);
  };
  s.sec = async (sel, value) => {
    await page.selectOption(sel, value);
    await s.bekle(600);
  };
  s.cek = async name => {
    await page.screenshot({ path: path.join(OUT, `${o.ad}-${name}.png`) }).catch(() => null);
  };
  s.pencereMetni = () => s.metin(`${top} .hof-modal-text`);
  s.kapatHepsi = async () => {
    for (let i = 0; i < 8 && (await page.$(modal)); i += 1) {
      await escClose(page);
      await s.bekle(250);
    }
  };
  /** Kaydet'e basar; son yazan isteğin yanıtını (yoksa formdaki hatayı) döndürür. */
  s.gonder = async (sel = `${form} button[type="submit"]`, hataSel = `${top} .hof-form-error`) => {
    const mark = s.yanitlar.length;
    await page.click(sel);
    for (let i = 0; i < 40 && s.yanitlar.length === mark; i += 1) {
      await s.bekle(100);
      if (await s.metin(hataSel)) break;
    }
    await s.bekle(700);
    const res = s.yanitlar.length > mark ? s.yanitlar.at(-1) : null;
    return { status: res?.status ?? 0, sent: res?.sent || {}, body: res?.body || "", hata: await s.metin(hataSel) };
  };
  s.faturaAc = async id => {
    await page.evaluate(no => HOF.invoices.openDoc(no), id);
    await page.waitForSelector(`${top} .hof-inv-sum`, { timeout: 15000 });
    await s.bekle(400);
  };
  s.tahsilatAc = async id => {
    await s.faturaAc(id);
    await page.click(`${top} [data-act="pay"]`);
    await page.waitForSelector(`${form} input[name="amount"]`, { timeout: 10000 });
    await s.bekle(600);
  };
  /** Kart açıkken Düzenle; fatura formu. */
  s.duzenleAc = async id => {
    await s.faturaAc(id);
    await page.click(`${top} [data-act="modify"], ${top} [data-act="edit"]`);
    await page.waitForSelector(`${top} [data-totals]`, { timeout: 10000 });
    await s.bekle(900);
  };
  /** Fatura formunun Kaydet'i (act: issue | draft) ve onayı; yanıt ya da formdaki hata. onay: soru beklenir mi. */
  s.formKaydet = async (act = "issue", { onay = true } = {}) => {
    await s.bekle(500);
    await page.click(`${top} [data-act="${act}"]`);
    let soru = "";
    if (act === "issue") {
      await s.bekle(700);
      soru = await page.$(`${top} [data-answer="yes"]`) ? await s.metin(top) : "";
      if (soru && onay) return { ...(await s.gonder(`${top} [data-answer="yes"]`, `${modal} [data-form-error]`)), soru };
      return { status: 0, body: "", hata: await s.metin(`${modal} [data-form-error]`), soru };
    }
    await s.bekle(900);
    const res = s.yanitlar.at(-1);
    return { status: res?.status ?? 0, sent: res?.sent || {}, body: res?.body || "", hata: await s.metin(`${modal} [data-form-error]`), soru };
  };
  await installPageClock(page, o.app.config.now);
  await page.goto(`${base}/`);
  await page.fill("#hof-auth input[name=username]", username);
  await page.fill("#hof-auth input[name=password]", password);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await s.bekle(600);
  o.sayfalar.push(s);
  return s;
}
const bolumler = [];
const bolum = (ad, baslik, fn) => bolumler.push({ ad, baslik, fn });

bolum("G1", "Faturadan tahsilat: POS, borç bilgisi", async o => {
  const s = o.ana;
  const hesap = await o.banka("Ziraat Bankası", "2026-12-01", { usePos: true });
  const posAc = (name, rates) => must(`POS ${name}`, o.api.post(`${BANK}/pos`, { name, bankAccountId: hesap.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 1, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-12-01", rates })).then(data => data.pos);
  const satis = () => ({ ...o.store.get("SELECT pos_id AS posId, installments, auth_code AS prov, card_last4 AS son4, commission_minor AS komisyon FROM pos_sales WHERE status = 'active' ORDER BY rowid DESC LIMIT 1") });

  // G1-3: tek POS %3,40 — 1.840,00.
  const tek = await posAc("Dükkân POS", [{ installments: 1, rate: "3,40" }]);
  const a = await o.cari("Tek POS Müşterisi");
  const f3 = await o.fatura(a.id, 1840);
  await s.tahsilatAc(f3.id);
  await s.sec(`${form} select[name="method"]`, "card");
  icinde(await s.metin(form), "Dükkân POS POS'una yazılır.", "[G1-3] tek POS yazısı");
  await s.cek("tek-pos");
  let r = await s.gonder();
  ok(r.status === 200, `[G1-3] kaydedildi (${r.status} ${r.body.slice(0, 160)})`);
  esit([satis().posId === tek.id, satis().komisyon], [true, 6256], "[G1-3] komisyon 62,56 (net 1.777,44)");
  await s.kapatHepsi();

  // G1-1, G1-2: iki POS.
  const ikinci = await posAc("Mobil POS", [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }]);
  const b = await o.cari("İki POS Müşterisi");
  const f1 = await o.fatura(b.id, 300);
  await s.tahsilatAc(f1.id);
  await s.sec(`${form} select[name="method"]`, "card");
  ok(await s.gorunur(`${form} select[name="posId"]`), "[G1-1] POS kutusu görünür");
  await s.cek("iki-pos");
  await s.sec(`${form} select[name="posId"]`, ikinci.id);
  r = await s.gonder();
  ok(r.status === 200, `[G1-1] kaydedildi (${r.status} ${r.hata} ${r.body.slice(0, 160)})`);
  esit(satis(), { posId: ikinci.id, installments: 1, prov: "", son4: "", komisyon: 750 }, "[G1-1] seçilen POS, komisyon 7,50");
  esit((await o.oku(f1.id)).open, 0, "[G1-1] fatura kapandı");
  await s.kapatHepsi();

  // G1-2 + G1-5: Takvim'in / zilin açtığı yol (payDoc) ve SMM.
  const f2 = await o.fatura(b.id, 300.5, { scenario: "smm", lines: [{ name: "Danışmanlık", qty: 1, unitPrice: 300.5, vatRate: 0 }], stoppageRate: 0 }).catch(error => console.log(`  · SMM açılamadı: ${error.message}`));
  const f2b = await o.fatura(b.id, 300);
  for (const [doc, ad] of [[f2, "SMM"], [f2b, "Takvim yolu"]]) {
    if (!doc) {
      ok(false, `[G1-5] ${ad} belgesi`);
      continue;
    }
    await s.page.evaluate(id => HOF.invoices.payDoc(id), doc.id);
    await s.page.waitForSelector(`${form} input[name="amount"]`, { timeout: 15000 });
    await s.bekle(600);
    await s.sec(`${form} select[name="method"]`, "card");
    ok(await s.gorunur(`${form} select[name="posId"]`), `[G1-5] ${ad}: POS kutusu var`);
    if (doc === f2b) {
      await s.sec(`${form} select[name="posId"]`, ikinci.id);
      await s.sec(`${form} select[name="posInstallments"]`, "3");
      await s.yaz(`${form} input[name="authCode"]`, "445566");
      await s.yaz(`${form} input[name="cardLast4"]`, "1234");
      r = await s.gonder();
      if (/bank-similar/.test(r.body)) r = await s.gonder(`${top} [data-answer="yes"]`);
      ok(r.status === 200, `[G1-2] kaydedildi (${r.status} ${r.body.slice(0, 160)})`);
      esit(satis(), { posId: ikinci.id, installments: 3, prov: "445566", son4: "1234", komisyon: 1050 }, "[G1-2] üç bilgi ve komisyon 10,50");
      esit(o.store.all("SELECT DISTINCT i.value_date AS d FROM pos_items i JOIN pos_sales p ON p.id = i.sale_id WHERE p.auth_code = '445566'").length, 3, "[G1-2] üç ayrı valör günü");
    }
    await s.kapatHepsi();
  }

  // G1-4 (değişmez): nakit, havale (ikinci banka), alışta kredi kartı.
  const garanti = await o.banka("Garanti BBVA");
  const kart = await must("kart", o.api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Bonus", kind: "card", parentId: garanti.id, creditLimit: "50.000", opening: { date: "2026-12-01", amount: "0", confirmed: true } }));
  const c = await o.cari("Değişmeyen Yollar");
  const f4 = await o.fatura(c.id, 200);
  await s.tahsilatAc(f4.id);
  await s.yaz(`${form} input[name="amount"]`, "100");
  r = await s.gonder();
  esit([r.status, o.sonHareket(c.id).method, o.sonHareket(c.id).hesap, o.sonHareket(c.id).amount, o.sonHareket(c.id).fatura], [200, "cash", "", 100, f4.id], "[G1-4] nakit 100");
  await s.kapatHepsi();
  await s.tahsilatAc(f4.id);
  await s.sec(`${form} select[name="method"]`, "bank");
  await s.sec(`${form} select[name="bankAccountId"]`, garanti.id);
  r = await s.gonder();
  if (/bank-similar/.test(r.body)) r = await s.gonder(`${top} [data-answer="yes"]`);
  esit([r.status, o.sonHareket(c.id).method, o.sonHareket(c.id).hesap === garanti.id, o.sonHareket(c.id).amount], [200, "bank", true, 100], "[G1-4] havale ikinci bankaya");
  await s.kapatHepsi();
  const t = await o.cari("Kartla Ödenen", "supplier");
  const alis = await must("alış", o.api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId: t.id, number: "KRT-1", issueDate: GUN, lines: [{ name: "Gider", qty: 1, unitPrice: 250, vatRate: 0, expenseCode: "other" }], payment: { rest: "open" } }));
  await s.tahsilatAc(alis.id);
  await s.sec(`${form} select[name="method"]`, "card");
  r = await s.gonder();
  esit([r.status, o.sonHareket(t.id).method, o.sonHareket(t.id).hesap === kart.id, o.sonHareket(t.id).kind], [200, "card", true, "out"], "[G1-4] alışta kredi kartı 250");
  await s.kapatHepsi();

  // G1-6: borç açıktan küçük.
  const d = await o.cari("Alacak Yazılmış");
  const f6 = await o.fatura(d.id, 400);
  await o.hareket(d.id, { kind: "credit", amount: "100", method: undefined });
  await s.tahsilatAc(f6.id);
  esit(await s.deger(`${form} input[name="amount"]`), "400", "[G1-6] kutu faturanın açığı");
  const cumle = "Müşterinin borcu ₺300,00, ₺100,00'yi Mahsup Et ile bu faturadan düşebilirsiniz.";
  icinde(await s.pencereMetni(), cumle, "[G1-6] cümle (nakit)");
  await s.cek("borc-bilgisi");
  for (const yol of ["card", "bank"]) {
    await s.sec(`${form} select[name="method"]`, yol);
    icinde(await s.pencereMetni(), cumle, `[G1-6] cümle durur (${yol})`);
  }
  await s.kapatHepsi();
  await o.hareket(d.id, { kind: "credit", amount: "400", method: undefined });
  await s.tahsilatAc(f6.id);
  icinde(await s.pencereMetni(), "Müşterinin borcu yok, ₺400,00'yi Mahsup Et ile bu faturadan düşebilirsiniz.", "[G1-7] borç yok");
  await s.kapatHepsi();
  // Mahsup edemeyen kullanıcı: borç bilgisi var, yapamayacağı iş ve ₺0,00 yazmaz.
  const tahsildar = await o.kullanici("tahsildar", "personel", { add: ["accounts.collect", "invoices.view"], remove: ["accounts.manage", "invoices.manage"] });
  await tahsildar.tahsilatAc(f6.id);
  const metin = await tahsildar.pencereMetni();
  ok(metin.includes("Müşterinin borcu yok.") && !metin.includes("Mahsup Et"), `[G1-7] mahsup yetkisi olmayan: ${metin.slice(0, 260)}`);
  await tahsildar.kapatHepsi();
});

bolum("G2", "Aynı faturayı iki kişi düzenler", async o => {
  const bir = o.ana;
  const iki = await o.kullanici("ikinci", "avukat");
  const musteri = await o.cari("Ortak Müşteri");
  const { id } = await o.fatura(musteri.id, 500);
  await bir.duzenleAc(id);
  await iki.duzenleAc(id);
  await bir.yaz(`${top} [data-l="0"][data-f="unitPrice"]`, "640");
  let r = await bir.formKaydet();
  ok(r.status === 200, `[G2-1] birinci kişi 640 (${r.status} ${r.hata})`);
  const notu = `${top} [data-f="note"]:not([data-l])`;
  await iki.yaz(notu, "İkinci kişinin notu");
  r = await iki.formKaydet();
  esit([r.status, r.hata], [409, "Bu fatura siz bakarken değişti. Kartı yenileyip yeniden deneyin."], "[G2-1] ikinci kişi reddedilir");
  esit(await iki.deger(notu), "İkinci kişinin notu", "[G2-1] formdaki yazı durur");
  esit((await o.oku(id)).tryPayable, 640, "[G2-1] borç 640");
  await iki.cek("ikinci-kisi");
  await iki.kapatHepsi();
  await iki.duzenleAc(id);
  await iki.yaz(notu, "İkinci kişinin notu");
  r = await iki.formKaydet();
  const son = await o.oku(id);
  esit([r.status, son.tryPayable, son.note], [200, 640, "İkinci kişinin notu"], "[G2-1] yeniden açıp kaydeder");

  // Kopyala: yeni belge sürüm taşımaz.
  await iki.faturaAc(id);
  await iki.page.click(`${top} [data-act="copy"]`);
  await iki.page.waitForSelector(`${top} [data-totals]`, { timeout: 10000 });
  await iki.bekle(700);
  r = await iki.formKaydet();
  ok(r.status === 200 && !("updatedAt" in r.sent), `[G2-4] Kopyala'dan yeni belge (${r.status}, sürüm ${r.sent.updatedAt})`);
  await iki.kapatHepsi();

  // G2-2: taslak iki pencerede.
  const taslak = await o.fatura(musteri.id, 1250, { status: "draft" });
  await bir.kapatHepsi();
  await bir.duzenleAc(taslak.id);
  await iki.duzenleAc(taslak.id);
  await bir.yaz(`${top} [data-l="0"][data-f="unitPrice"]`, "1375");
  r = await bir.formKaydet("save-draft");
  ok(r.status === 200, `[G2-2] birinci kişi 1.375 (${r.status} ${r.hata})`);
  for (const act of ["save-draft", "issue"]) {
    r = await iki.formKaydet(act);
    esit([r.status, r.hata], [409, "Bu fatura siz bakarken değişti. Kartı yenileyip yeniden deneyin."], `[G2-2] ikinci kişi ${act}`);
  }
  const t = await o.oku(taslak.id);
  esit([t.status, t.number, t.tryPayable], ["draft", "", 1375], "[G2-2] taslak 1.375, numara yok");
});

bolum("G4", "Yanlış alış iptal edilince Alış Fiyatı geri gelir", async o => {
  const s = o.ana;
  const mal = await must("ürün", o.api.post(`${W}/stock`, { name: "Halı", unit: "Adet", openingQty: "21", unitPrice: "99,10" }));
  const t = await o.cari("Toptancı", "supplier");
  const alis = await must("alış", o.api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: t.id, number: "YNL-1", issueDate: GUN, pricesIncludeVat: false, lines: [{ itemId: mal.id, name: "Halı", qty: 6, unitPrice: 971, vatRate: 20 }], payment: { rest: "open" } }));
  const kart = async () => {
    await s.page.evaluate(id => HOF.stock.open(id), mal.id);
    await s.bekle(1200);
    return s.metin(top);
  };
  icinde(await kart(), "971,00", "[G4-1] alıştan sonra kart");
  await s.kapatHepsi();
  await s.faturaAc(alis.id);
  await s.page.click(`${top} [data-act="cancel-invoice"], ${top} [data-act="cancel"]`);
  await s.page.waitForSelector(`${form}`, { timeout: 8000 });
  if (await s.page.$(`${form} [name="reason"]`)) await s.yaz(`${form} [name="reason"]`, "Yanlış giriş");
  const r = await s.gonder();
  ok(r.status === 200, `[G4-1] iptal edildi (${r.status} ${r.hata} ${r.body.slice(0, 120)})`);
  await s.kapatHepsi();
  const sonra = await kart();
  icinde(sonra, "99,10", "[G4-1] kart eski Alış Fiyatı'nda");
  icinde(sonra, "2.081,10", "[G4-1] stok değeri");
  await s.cek("hali-kart");
});

bolum("G5", "Vade fatura tarihini izler", async o => {
  const s = o.ana;
  const gunlu = (name, dueDays, type = "customer") => must(`cari ${name}`, o.api.post(`${W}/accounts`, { name, type, registeredOn: "2026-10-01", ...(dueDays ? { dueDays } : {}) }));
  const c12 = await gunlu("On İki Gün", 12);
  await gunlu("Otuz Gün", 30);
  await gunlu("Günsüz Cari", 0);
  const tedarik = await gunlu("Otuz Günlük Tedarikçi", 30, "supplier");
  const vade = `${top} [data-payf="dueDate"]`;
  const tarih = `${top} [data-f="issueDate"]:not([data-l])`;
  const ilkVade = `${top} [data-payf="installments.firstDue"]`;
  const formAc = async (scenario, cari, tutar = "500") => {
    await s.kapatHepsi();
    await s.page.evaluate(([sc, a]) => HOF.invoices.newFor({ side: sc.includes("purchase") ? "purchase" : "sale", account: a }), [scenario, { id: cari.id, name: cari.name }]);
    await s.page.waitForSelector(`${top} [data-scenario="${scenario}"]`, { timeout: 10000 });
    await s.page.click(`${top} [data-scenario="${scenario}"]`);
    await s.page.waitForSelector(`${top} [data-totals]`, { timeout: 10000 });
    await s.yaz(`${top} [data-l="0"][data-f="name"]`, "Hizmet");
    await s.yaz(`${top} [data-l="0"][data-f="unitPrice"]`, tutar);
    await s.bekle(1200);
  };
  const cariSec = async ad => {
    await s.yaz(`${top} [data-acc-query]`, ad);
    await s.page.waitForSelector(`${top} .hof-acc-picker li[data-id]`, { timeout: 8000 });
    await s.page.dispatchEvent(`${top} .hof-acc-picker li[data-id]:has-text("${ad}")`, "mousedown");
    await s.bekle(1200);
  };
  const tarihYaz = async (sel, gun) => {
    await s.page.fill(sel, gun);
    await s.bekle(1200);
  };
  await formAc("service_sale", c12);
  esit(await s.deger(vade), "2026-12-20", "[G5-1] vade günü 12");
  await tarihYaz(tarih, ""); // tarih kutusu boşaltılır: sayfa hatası yok, vade de boş (sayfa hatasını senaryonun dinleyicisi düşürür)
  ok(!(await s.deger(vade)), "[G5-1] tarihsiz formda vade yok");
  await tarihYaz(tarih, "2026-11-10");
  esit(await s.deger(vade), "2026-11-22", "[G5-1] tarih değişince vade");
  await cariSec("Otuz Gün");
  esit(await s.deger(vade), "2026-12-10", "[G5-3] 30 günlük cari");
  await cariSec("Günsüz Cari");
  esit(await s.deger(vade), "", "[G5-3] vade günü olmayan cari");
  await cariSec("On İki Gün");
  esit(await s.deger(vade), "2026-11-22", "[G5-3] yeniden 12 gün");
  await s.cek("vade");
  let r = await s.formKaydet();
  const kayit = JSON.parse(r.body || "{}").data || {};
  esit([r.status, kayit.dueDate, kayit.issueDate], [200, "2026-11-22", "2026-11-10"], "[G5-1] kayıtta");
  // G5-6 (değişmez): kayıtlı vade durur.
  await s.kapatHepsi();
  await s.duzenleAc(kayit.id);
  await tarihYaz(tarih, "2026-11-12");
  esit(await s.deger(vade), "2026-11-22", "[G5-6] Düzenle'de kayıtlı vade");
  await tarihYaz(vade, "2026-11-12");
  r = await s.formKaydet();
  ok(r.status === 200, `[G5-6] vade = fatura tarihi kaydedildi (${r.status} ${r.hata})`);
  await s.kapatHepsi();
  await s.duzenleAc(kayit.id);
  await tarihYaz(tarih, "2026-11-14");
  esit(await s.deger(vade), "2026-11-14", "[G5-6] vadesi fatura tarihiyle aynı olan izler");

  // G5-4: elle yazılan durur; boşaltılınca yeniden dolar.
  await formAc("service_sale", c12);
  await tarihYaz(vade, "2027-01-15");
  await tarihYaz(tarih, "2026-11-10");
  await cariSec("Otuz Gün");
  esit(await s.deger(vade), "2027-01-15", "[G5-4] elle yazılan vade");
  await tarihYaz(vade, "");
  await tarihYaz(tarih, "2026-11-11");
  esit(await s.deger(vade), "2026-12-11", "[G5-4] boşaltılan kutu yeniden dolar");

  // G5-5: taksitin ilk vadesi.
  await formAc("service_sale", c12);
  await s.page.click(`${top} [data-rest="installments"]`);
  await s.bekle(400);
  esit(await s.deger(ilkVade), "2027-01-08", "[G5-5] İlk Vade");
  await tarihYaz(tarih, "2026-11-10");
  esit(await s.deger(ilkVade), "2026-12-10", "[G5-5] tarihi izler");
  await tarihYaz(ilkVade, "2027-01-25");
  await tarihYaz(tarih, "2026-11-12");
  esit(await s.deger(ilkVade), "2027-01-25", "[G5-5] elle yazılan durur");

  // G5-2: alış.
  await formAc("expense_purchase", tedarik);
  await tarihYaz(tarih, "2026-12-01");
  esit(await s.deger(vade), "2026-12-31", "[G5-2] alış, 30 gün");
  await tarihYaz(tarih, "2026-11-05");
  esit(await s.deger(vade), "2026-12-05", "[G5-2] tarih 05.11");

  // G5-7: ayarlardaki varsayılan.
  await must("ayar", o.api.put(`${W}/invoices/settings`, { defaults: { dueDays: 15 } }));
  const d = await gunlu("Ayardan Gün Alan", 0);
  await s.page.reload();
  await s.page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await s.bekle(600);
  await formAc("service_sale", d);
  await tarihYaz(tarih, "2026-11-10");
  esit(await s.deger(vade), "2026-11-25", "[G5-7] ayarlardaki Vade Günü 15");
  await s.kapatHepsi();
});

bolum("G6", "Çek kartında düzeltilen vade ve no ekstrede de yenilenir", async o => {
  const s = o.ana;
  const c = await o.cari("Çek Veren");
  const cek = await must("çek", o.api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: c.id, amount: "400,40", issueDate: GUN, dueDate: "2027-02-17", serialNo: "", bank: "Akbank Kızılay" }));
  await s.page.evaluate(id => HOF.cheques.open({ id }), cek.id);
  await s.bekle(1000);
  await s.page.click(`${top} [data-act="edit"], ${top} [data-action="edit"]`);
  await s.page.waitForSelector(`${form} [name="dueDate"]`, { timeout: 8000 });
  await s.tarih(`${form} [name="dueDate"]`, "2027-02-19");
  await s.yaz(`${form} [name="serialNo"]`, "AK-900");
  const r = await s.gonder();
  ok(r.status === 200, `[G6-1] çek düzeltildi (${r.status} ${r.hata})`);
  await s.kapatHepsi();
  await s.page.evaluate(id => HOF.accounts.open(id), c.id);
  await s.bekle(1200);
  icinde(await s.metin(top), "Çek alındı · No AK-900 · Akbank Kızılay · vade 19.02.2027", "[G6-1] cari ekstresinde");
  await s.cek("ekstre");
  await s.kapatHepsi();
});

bolum("G9", "Açılıştan önceki tarih: cümle hesabın yanında", async o => {
  const s = o.ana;
  const cumle = `${top} [data-bank-before]`;
  const hareketFormu = async (kim, cari, kind, method, amount) => {
    await kim.kapatHepsi();
    await kim.page.evaluate(id => HOF.accounts.open(id), cari.id);
    await kim.page.waitForSelector(`${top} [data-entry="${kind}"]`, { timeout: 10000 });
    await kim.page.click(`${top} [data-entry="${kind}"]`);
    await kim.page.waitForSelector(`${form} input[name="amount"]`, { timeout: 10000 });
    await kim.bekle(600);
    await kim.sec(`${form} select[name="method"]`, method);
    await kim.yaz(`${form} input[name="amount"]`, amount);
  };
  const yazilir = kim => kim.page.$$eval(`${top} [data-bank-single]`, list => list.some(n => n.getClientRects().length > 0));
  const eskiHareketler = async () => JSON.stringify(await must("eski hareketler", o.api.get(`${BANK}/legacy`)));
  const garanti = await o.banka("Garanti BBVA");
  const kart = await must("kart", o.api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Bonus", kind: "card", parentId: garanti.id, creditLimit: "50.000", opening: { date: "2026-11-24", amount: "0", confirmed: true } }));
  const t = await o.cari("Kırtasiyeci", "supplier");
  const KART = "Kartın açılış tarihi 24.11.2026. Bu tarihten önceki ödeme karta yazılmaz; Banka › Hesabı Atanmamış Eski Hareketler'de görünür.";
  const HESAP = "Hesabın açılış tarihi 01.12.2026. Bu tarihten önceki tahsilat hesaba yazılmaz; Banka › Hesabı Atanmamış Eski Hareketler'de görünür.";

  // G9-1, G9-2: tek kart, cari formu.
  await hareketFormu(s, t, "out", "card", "12,34");
  ok(await yazilir(s), "[G9-1] bugünün tarihinde “… kartına yazılır.” durur");
  ok(await s.gorunur(`${top} [data-bank-balance]`), "[G9-1] bugünün tarihinde İşlemden Sonra durur");
  await s.tarih(`${form} [name="date"]`, "2026-11-20");
  esit(await s.metin(cumle), KART, "[G9-1] kart cümlesi");
  esit([await yazilir(s), await s.gorunur(`${top} [data-bank-balance]`)], [false, false], "[G9-1] “… yazılır.” ve İşlemden Sonra yok");
  const ust = await s.pencereMetni();
  console.log(`  · üst açıklama: ${ust}`);
  ok(!ust.includes("seçilen kredi kartının borcuna yazılır"), "[G9-1] üst açıklama kartın borcuna yazıldığını söylemez (§13 yaması ana oturumda)");
  await s.cek("kart-once");
  await s.tarih(`${form} [name="date"]`, "2026-11-24");
  esit([await s.gorunur(cumle), await yazilir(s), await s.gorunur(`${top} [data-bank-balance]`)], [false, true, true], "[G9-2] açılış gününde eski satır döner");
  await s.tarih(`${form} [name="date"]`, "2026-11-23");
  esit(await s.metin(cumle), KART, "[G9-2] 23.11'de cümle yeniden");
  await s.tarih(`${form} [name="date"]`, "2026-11-20");
  let r = await s.gonder();
  esit([r.status, o.sonHareket(t.id).hesap, o.sonHareket(t.id).date], [200, "", "2026-11-20"], "[G9-1] kayıt hesapsız yazıldı");
  icinde(await eskiHareketler(), "2026-11-20", "[G9-1] Hesabı Atanmamış Eski Hareketler'de");

  // G9-8: Kredi Kartına İade karta yazılmadan kaydedilmez → cümle "görünür" ya da "Hesapsız seçin" demez, tarihi düzelttirir.
  const IADE = "Kartın açılış tarihi 24.11.2026. Bu tarihten önceki tahsilat karta yazılmaz; tarihi düzeltin.";
  await hareketFormu(s, t, "in", "card", "10");
  await s.page.click(`${form} input[name="cardRefund"]`);
  await s.bekle(500);
  await s.tarih(`${form} [name="date"]`, "2026-11-20");
  esit(await s.metin(cumle), IADE, "[G9-8] tek kart, Kredi Kartına İade");
  await s.cek("karta-iade");
  r = await s.gonder();
  ok(r.status === 400, `[G9-8] sunucu reddeder (${r.status} ${r.hata.slice(0, 120)})`);
  await s.tarih(`${form} [name="date"]`, "2026-11-24");
  ok(!(await s.gorunur(cumle)), "[G9-8] açılış gününde cümle yok");
  await s.kapatHepsi();

  // G9-3: havale.
  const m = await o.cari("Havaleci");
  await hareketFormu(s, m, "in", "bank", "100");
  await s.tarih(`${form} [name="date"]`, "2026-11-25");
  esit(await s.metin(cumle), HESAP, "[G9-3] hesap cümlesi");
  ok(!(await yazilir(s)), "[G9-3] “… hesabına yazılır.” yok");
  await s.cek("havale-once");
  r = await s.gonder();
  esit([r.status, o.sonHareket(m.id).hesap], [200, ""], "[G9-3] hesapsız yazıldı");

  // G9-1 faturadan; G9-5 fatura formunun peşin satırı.
  await s.kapatHepsi();
  const alis = await must("alış", o.api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId: t.id, number: "ESK-1", issueDate: "2026-11-15", lines: [{ name: "Gider", qty: 1, unitPrice: 250, vatRate: 0, expenseCode: "other" }], payment: { rest: "open" } }));
  await s.tahsilatAc(alis.id);
  await s.sec(`${form} select[name="method"]`, "card");
  await s.tarih(`${form} [name="date"]`, "2026-11-20");
  esit(await s.metin(cumle), KART, "[G9-1] faturadan ödemede kart cümlesi");
  await s.kapatHepsi();
  const faturaFormu = async (kim, scenario, cari, method, tarih) => {
    await kim.kapatHepsi();
    await kim.page.evaluate(([sc, a]) => HOF.invoices.newFor({ side: sc.includes("purchase") ? "purchase" : "sale", account: a }), [scenario, { id: cari.id, name: cari.name }]);
    await kim.page.waitForSelector(`${top} [data-scenario="${scenario}"]`, { timeout: 10000 });
    await kim.page.click(`${top} [data-scenario="${scenario}"]`);
    await kim.page.waitForSelector(`${top} [data-totals]`, { timeout: 10000 });
    await kim.yaz(`${top} [data-l="0"][data-f="name"]`, "Hizmet");
    await kim.yaz(`${top} [data-l="0"][data-f="unitPrice"]`, "500");
    await kim.bekle(900);
    await kim.page.click(`${top} [data-act="pay-add-cash"][data-method="${method}"]`);
    await kim.bekle(900);
    await kim.yaz(`${top} [data-pay="cash"][data-i="0"][data-f="amount"]`, "100");
    await kim.page.fill(`${top} [data-f="issueDate"]:not([data-l])`, tarih);
    await kim.bekle(1300);
  };
  await faturaFormu(s, "service_sale", m, "bank", "2026-11-25");
  esit([await s.metin(cumle), await yazilir(s), await s.gorunur(`${top} [data-inv-balance] [data-bank-balance]`)], [HESAP, false, false], "[G9-5] fatura formu, havale satırı");
  await s.page.$eval(cumle, n => n.scrollIntoView({ block: "center" }));
  await s.cek("fatura-pesin");
  await s.page.fill(`${top} [data-f="issueDate"]:not([data-l])`, "2026-12-01");
  await s.bekle(1300);
  esit([await s.gorunur(cumle), await yazilir(s), await s.gorunur(`${top} [data-inv-balance] [data-bank-balance]`)], [false, true, true], "[G9-5] açılış gününde eski satır");
  await s.page.fill(`${top} [data-f="issueDate"]:not([data-l])`, "2026-11-25");
  await s.bekle(1300);
  r = await s.formKaydet();
  esit([r.status, o.store.get("SELECT fin_ref AS h FROM account_entries WHERE account_id = ? AND source = 'invoice' AND kind = 'in' ORDER BY rowid DESC LIMIT 1", m.id)?.h], [200, ""], `[G9-5] kaydedildi, satır hesapsız ${r.hata}`);
  await faturaFormu(s, "expense_purchase", t, "card", "2026-11-20");
  esit(await s.metin(cumle), KART, "[G9-5] alış formu, kart satırı");
  await s.kapatHepsi();

  // G9-6: bakiye yetkisi olmayan kullanıcı.
  const kisitli = await o.kullanici("bakiyesiz", "avukat", { add: ["accounts.manage", "accounts.collect", "invoices.manage"], remove: ["bank.view", "cash.view"] });
  await hareketFormu(kisitli, t, "out", "card", "12,34");
  ok(!(await kisitli.gorunur(`${top} [data-bank-balance]`)), "[G9-6] bakiye satırı bu kullanıcıda yok");
  await kisitli.tarih(`${form} [name="date"]`, "2026-11-20");
  esit(await kisitli.metin(cumle), KART, "[G9-6] kart cümlesi yine görünür");
  await hareketFormu(kisitli, m, "in", "bank", "100");
  await kisitli.tarih(`${form} [name="date"]`, "2026-11-25");
  esit(await kisitli.metin(cumle), HESAP, "[G9-6] hesap cümlesi yine görünür");
  await kisitli.kapatHepsi();

  // G9-9: hesaba bağlı peşin satırı olan faturanın Düzenle'sinde tarih geriye alınır: satır kayıtlı hesabında kalır → tarihi düzeltin.
  const bagli = await o.fatura(m.id, 500, { issueDate: "2026-12-03", payment: { rest: "open", cash: [{ method: "bank", amount: 100, bankAccountId: garanti.id }] } });
  esit(o.store.get("SELECT fin_ref AS h FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind = 'in'", bagli.id).h, garanti.id, "[G9-9] ön koşul: satır hesaba bağlı");
  await s.duzenleAc(bagli.id);
  await s.page.fill(`${top} [data-f="issueDate"]:not([data-l])`, "2026-11-25");
  await s.bekle(1300);
  esit(await s.metin(cumle), "Hesabın açılış tarihi 01.12.2026. Bu tarihten önceki tahsilat hesaba yazılmaz; tarihi düzeltin.", "[G9-9] Düzenle'de bağlı peşin satır");
  await s.kapatHepsi();

  // G9-7: hesaba bağlı ödemeyi Düzelt; verilen çekin kendi hesabı.
  await o.hareket(t.id, { kind: "out", amount: "50", method: "bank", date: "2026-12-05" });
  await s.page.evaluate(id => HOF.accounts.open(id), t.id);
  const satir = o.store.get("SELECT id FROM account_entries WHERE account_id = ? AND method = 'bank' ORDER BY rowid DESC LIMIT 1", t.id).id;
  await s.page.waitForSelector(`${top} [data-edit-entry="${satir}"]`, { timeout: 10000 });
  await s.page.click(`${top} [data-edit-entry="${satir}"]`);
  await s.page.waitForSelector(`${form} input[name="amount"]`, { timeout: 10000 });
  await s.bekle(700);
  await s.tarih(`${form} [name="date"]`, "2026-11-28");
  const DUZELT = "Hesabın açılış tarihi 01.12.2026. Bu tarihten önceki ödeme hesaba yazılmaz; tarihi düzeltin.";
  esit(await s.metin(cumle), DUZELT, "[G9-7] düzeltmede");
  r = await s.gonder();
  ok(r.status === 409 && r.body.includes("bank-before-opening"), `[G9-7] kayıt 409 (${r.status} ${r.hata.slice(0, 120)})`);
  await s.kapatHepsi();
  await must("Çek Kullan", o.api.put(`${BANK}/accounts/${garanti.id}`, { useCheque: true }));
  const cek = await must("verilen çek", o.api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", accountId: t.id, amount: "75", issueDate: "2026-12-02", dueDate: "2026-12-07", serialNo: "V-1" }));
  await s.page.evaluate(id => HOF.cheques.open({ id }), cek.id);
  await s.page.waitForSelector(`${top} [data-action="pay"]`, { timeout: 10000 });
  await s.page.click(`${top} [data-action="pay"]`);
  await s.page.waitForSelector(`${form} [name="date"]`, { timeout: 10000 });
  await s.bekle(700);
  await s.tarih(`${form} [name="date"]`, "2026-11-28");
  esit(await s.metin(cumle), DUZELT, "[G9-7] verilen çekin ödemesinde");
  await s.kapatHepsi();

  // G9-4: iki kart (biri elle seçili), iki banka (varsayılan kendiliğinden).
  const ikinciKart = await must("ikinci kart", o.api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Miles", kind: "card", parentId: garanti.id, creditLimit: "50.000", opening: { date: "2026-12-07", amount: "0", confirmed: true } }));
  await hareketFormu(s, t, "out", "card", "12,34");
  await s.sec(`${form} select[name="cardAccountId"]`, ikinciKart.id);
  await s.tarih(`${form} [name="date"]`, "2026-12-02");
  esit(await s.metin(cumle), "Kartın açılış tarihi 07.12.2026. Bu tarihten önceki ödeme karta yazılmaz; listeden “Hesapsız (Açılıştan Önce)” seçin.", "[G9-4] elle seçilen kart");
  ok((await s.page.$$eval(`${form} select[name="cardAccountId"] option`, list => list.map(n => n.textContent.trim()))).includes("Hesapsız (Açılıştan Önce)"), "[G9-4] seçeneğin adı aynı");
  await s.cek("iki-kart");
  r = await s.gonder();
  ok(r.status === 409 && r.body.includes("bank-before-opening"), `[G9-4] kayıt 409 (${r.status})`);
  await s.sec(`${form} select[name="cardAccountId"]`, "none");
  ok(!(await s.gorunur(cumle)), "[G9-4] “Hesapsız” seçilince cümle kalkar");
  await o.banka("Ziraat Bankası", "2026-12-07");
  await hareketFormu(s, m, "in", "bank", "100");
  const secili = await s.deger(`${form} select[name="bankAccountId"]`);
  ok(Boolean(secili), "[G9-4] varsayılan hesap kendiliğinden seçili");
  await s.tarih(`${form} [name="date"]`, "2026-11-25");
  icinde(await s.metin(cumle), "; listeden “Hesapsız (Açılıştan Önce)” seçin.", "[G9-4] kendiliğinden seçili hesap");
  r = await s.gonder();
  ok(r.status === 409 && r.body.includes("bank-before-opening"), `[G9-4] kayıt 409 (${r.status})`);
  await s.kapatHepsi();
});

bolum("G10", "Birim fiyat, taslağın ödemesi, iade sayısı, vadesiz evrak", async o => {
  const s = o.ana;
  // G10-2: 0,0745.
  const t = await o.cari("Vidacı", "supplier");
  const vida = await must("ürün", o.api.post(`${W}/stock`, { name: "Vida", unit: "Adet" }));
  const alis = await must("alış", o.api.post(`${W}/invoices`, { scenario: "goods_purchase", accountId: t.id, number: "VD-1", issueDate: GUN, pricesIncludeVat: false, lines: [{ itemId: vida.id, name: "Vida", qty: 4000, unitPrice: 0.0745, vatRate: 0 }], payment: { rest: "open" } }));
  await must("giriş", o.api.post(`${W}/stock/${vida.id}/moves`, { kind: "in", qty: "1000", unitPrice: "0,0745", pay: "none", date: GUN, note: "elden" }));
  await s.faturaAc(alis.id);
  icinde(await s.metin(`${top} .hof-inv-doc-lines`), "₺0,0745", "[G10-2] fatura kartı");
  icinde(await s.metin(`${top} .hof-inv-doc-lines`), "₺298,00", "[G10-2] fatura kartının tutarı iki hane");
  await s.kapatHepsi();
  await s.page.evaluate(() => HOF.stock.open());
  await s.page.waitForSelector(`${top} tr[data-item="${vida.id}"]`, { timeout: 10000 });
  icinde(await s.metin(`${top} tr[data-item="${vida.id}"]`), "₺0,0745 ₺372,50", "[G10-2] stok listesi");
  await s.cek("stok-listesi");
  await s.page.click(`${top} tr[data-item="${vida.id}"]`);
  await s.page.waitForSelector(`${top} .hof-plans-entries tr[data-kind]`, { timeout: 10000 });
  icinde(await s.metin(`${top} .hof-kpis`), "Birim Fiyat ₺0,0745", "[G10-2] stok kartı göstergesi");
  icinde(await s.metin(`${top} .hof-plans-entries`), "₺0,0745 ₺74,50", "[G10-2] Stok › Giriş satırı");
  await s.cek("stok-karti");
  await s.kapatHepsi();

  // G10-3: taslak.
  const c = await o.cari("Taslak Müşterisi");
  const dolu = await o.fatura(c.id, 1200, { status: "draft", payment: { cash: [{ amount: "500", method: "cash" }], cheques: [{ instrument: "note", amount: "700", dueDate: "2027-01-10", serialNo: "S-1" }], endorse: [], rest: "open", dueDate: "2027-01-20" } });
  await s.faturaAc(dolu.id);
  esit(await s.metin(`${top} .hof-inv-pay > p`), "Taslakta girilen ödeme: Nakit 500,00 TL · 1 senet 700,00 TL (vade 10.01.2027). Kaydedilince işlenir.", "[G10-3] dolu taslak");
  // Taslağın vadesi, kaydedilince yazılacak gündür: tamamı ödeniyorsa belge günü, açık kalanı varsa yazılan vade.
  const vadeYazisi = async () => (await s.metin(`${top} .hof-chq-facts`)).match(/vade (\d\d\.\d\d\.\d{4})/i)?.[1];
  esit(await vadeYazisi(), "08.12.2026", "[G10-3] tamamı ödenen taslağın vadesi");
  await s.cek("taslak");
  await s.kapatHepsi();
  const kismi = await o.fatura(c.id, 1200, { status: "draft", payment: { cash: [{ amount: "500", method: "cash" }], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-20" } });
  await s.faturaAc(kismi.id);
  esit(await vadeYazisi(), "20.01.2027", "[G10-3] açık kalanı olan taslağın vadesi");
  await s.kapatHepsi();
  for (const [id, beklenen] of [[dolu.id, "2026-12-08"], [kismi.id, "2027-01-20"]]) esit((await must("taslağı kaydet", o.api.post(`${W}/invoices/${id}/issue`, {}))).dueDate, beklenen, "[G10-3] kaydedilince aynı vade");
  // Alış taslağı: tamamı portföyden ciro edilen çekle ödeniyor; dövizli taslakta ödenen TL, toplam TL karşılığıyla karşılaştırılır.
  const satici = await o.cari("Taslak Toptancısı", "supplier");
  const cek = await must("çek", o.api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: c.id, amount: "1000", issueDate: "2026-12-08", dueDate: "2027-02-01", serialNo: "Ç-1", bank: "Akbank" }));
  const alisTaslagi = (number, ek, payment) => must(number, o.api.post(`${W}/invoices`, { status: "draft", scenario: "expense_purchase", accountId: satici.id, number, issueDate: "2026-12-08", pricesIncludeVat: false, lines: [{ name: "Kırtasiye", qty: 1, unitPrice: 1000, vatRate: 0 }], ...ek, payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-20", ...payment } }));
  const cirolu = await alisTaslagi("AL-C1", {}, { endorse: [cek.id] });
  const dovizli = await alisTaslagi("AL-C2", { currency: "USD", rate: 40 }, { cash: [{ amount: "5000", method: "cash" }] });
  for (const [id, beklenen, ad] of [[cirolu.id, "08.12.2026", "tamamı ciro edilen"], [dovizli.id, "20.01.2027", "40.000 TL'nin 5.000'i ödenen dövizli"]]) {
    await s.faturaAc(id);
    esit(await vadeYazisi(), beklenen, `[G10-3] ${ad} alış taslağının vadesi`);
    await s.kapatHepsi();
  }
  for (const [id, beklenen] of [[cirolu.id, "2026-12-08"], [dovizli.id, "2027-01-20"]]) esit((await must("alış taslağını kaydet", o.api.post(`${W}/invoices/${id}/issue`, { cashForce: true, force: true }))).dueDate, beklenen, "[G10-3] alış kaydedilince aynı vade");
  const bos = await o.fatura(c.id, 1200, { status: "draft", payment: {} });
  await s.faturaAc(bos.id);
  esit(await s.metin(`${top} .hof-inv-pay > p`), "Peşin ödeme yok.", "[G10-3] boş taslak");
  await s.kapatHepsi();

  // G10-4: iki iade, biri iptal.
  const f = await o.fatura(c.id, 100, { lines: [{ name: "Hizmet", qty: 5, unitPrice: 100, vatRate: 0 }] });
  const iade = () => must("iade", o.api.post(`${W}/invoices`, { kind: "sale_return", originalId: f.id, issueDate: GUN, lines: [{ originLineId: f.lines[0].id, qty: 1 }], payment: { rest: "open" }, force: true }));
  const bir = await iade();
  await iade();
  await must("iptal", o.api.post(`${W}/invoices/${bir.id}/cancel`, { reason: "vazgeçildi", force: true }));
  await s.faturaAc(f.id);
  icinde(await s.metin(`${top} .hof-inv-pills [data-act="return"]`), "1 iade", "[G10-4] iade sayısı");
  icinde(await s.metin(`${top} .hof-inv-pay`), "iptal edildi", "[G10-4] İadeler listesi aynı");
  await s.kapatHepsi();

  // G10-5: vadesiz çek.
  const taslak = await o.fatura(c.id, 300, { status: "draft", payment: { cash: [], cheques: [{ instrument: "cheque", amount: "300", dueDate: "", serialNo: "" }], endorse: [], rest: "open" } });
  await s.duzenleAc(taslak.id);
  const say = s.yanitlar.length;
  await s.page.click(`${top} [data-act="issue"]`);
  await s.bekle(900);
  esit(await s.metin(`${modal} [data-form-error]`), "1. evrakın (çek) vadesi yazılmadı. Vade Tarihi'ni girin ya da satırı × ile silin.", "[G10-5] cümle");
  esit([Boolean(await s.page.$(`${top} [data-answer="yes"]`)), await s.page.evaluate(() => document.activeElement?.dataset.f || ""), s.yanitlar.slice(say).some(item => /\/invoices(\/[^/]+\/(issue|edit))?$/.test(item.url))], [false, "dueDate", false], "[G10-5] onay açılmadı, odak vade kutusunda, istek yok");
  await s.cek("vadesiz");
  await s.page.click(`${top} [data-act="save-draft"]`);
  await s.bekle(1000);
  esit([s.yanitlar.at(-1).method, s.yanitlar.at(-1).status], ["PUT", 200], "[G10-5] taslak kaydedilir");
  await s.kapatHepsi();
});

for (const { ad, baslik, fn } of bolumler) {
  if (yalniz.length && !yalniz.includes(ad)) continue;
  console.log(`\n══════ ${ad} · ${baslik}`);
  const o = await ofis(ad);
  try {
    await fn(o);
  } catch (error) {
    failed += 1;
    console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
    await o.ana.cek("hata");
  }
  await o.kapat().catch(error => ok(false, `kapanış: ${error.message}`));
}
await browser.close();
console.log(`\n${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
