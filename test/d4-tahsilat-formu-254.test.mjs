// 2.5.4 d4 — taksit kartının tahsilat formu: önerilen tutar ve sınır TEK alandan (kartın üst düzeyindeki collectLeft), "Hangi Taksite" listesinde kapalı görünen taksitin nedeni,
// avans notu YALNIZ avansı söyler. Para sayısı DEĞİŞMEZ.
// İstemcinin GERÇEK kodu koşar: client/assets/hof-plans.js ve hof-accounts.js sahte pencerede yüklenir (formülün kopyası yok), veri programın kendi API'siyle kurulur.
// Beklenen sayılar ELLE (kart 3 × 300; taksitler 01.02 / 01.03 / 01.04.2027; kilit 31.12.2026):
//   E1 avans 100 + stok iadesi 300 → not 100,00 · E2 yalnız stok iadesi 300 → not yok · E3 yalnız alış 300 → avans notu yok · E4 avans 300 → 300,00 · E5 kendi kartı, kilitli iade 300 + avans 100 → 100,00
//   E6 avanssız karışık (kart tahsilatı 150 + 200, stok iadesi 300, kilitli iade 300) → not yok · E7 kilitli iade 150 → listede "… kalan ₺300,00 (₺150,00 kadarı iade / değersiz ile …)"
//   E10 / E11 kayıttaki Taksit Planı = kart penceresi (kilitli iade 300 1. taksiti kapatır) → sıradaki 2. taksit, ₺ düğmesi yalnız 2. ve 3.'de
//   E12–E16 tek taksitli 900, kilitli iade 300: kart penceresi / satırın ₺'si / kayıt / cari kartı seçicisi / zil → önerilen 600,00; 600,01 yazılmaz.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   bütün farka avans diyen: E1 400, E2 300, E3 300 → kırmızı · satır satır Σ max(0, paid − ownPaid): E6 150 → kırmızı · covered − returned: E5 100 − 300 → not yok, kırmızı; E3 300 → kırmızı
//   alanın yerini değiştirip okuyucuyu unutan: E12–E16 900,00 ya da sınırı 0 olan kart seçicide → kırmızı · forCase'te tutulan payı atlayan: E10 1. taksit, E11 üç satır → kırmızı
//   nedeni yalnız sınıra bakarak yazan: E7 (2. ve 3. taksitte açıklama beklenmiyor) → kırmızı · zil tutarını sınırdan geçirmeyen: E15 900,00 → kırmızı
// Saat AKAR (fixed değil): donmuş saatte bütün kayıtlar aynı ana yazılır, kilitli iadenin kapattığı taksit gerçek kurulumdakinden farklı çıkar (ders 14).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import * as P from "./banka-220-pos-ortak.mjs";

const must = P.must;
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (qty, price) => [{ name: "Hizmet", qty, unitPrice: price, discountRate: 0, vatRate: 0 }];
const kaynak = name => fs.readFileSync(new URL(`../client/assets/${name}`, import.meta.url), "utf8");
const tl = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value).replace(/\s/g, "");

// İstemcinin iki dosyası, yalnız dokundukları HOF araçlarıyla: formModal / modal açılan pencereyi saklar, api gerçek sunucuya gider.
function istemci(api) {
  const acilan = { form: null, secici: null };
  const HOF = {
    esc: value => String(value ?? ""), formatMoney: tl, formatDate: iso => String(iso || "").split("-").reverse().join("."), can: () => true, listGate: () => ({}), requestId: () => "istek",
    methodField: value => ({ name: "method", value }), payMethods: () => [["cash", "Nakit"]], whenReady: () => {}, on: () => {}, normalize: String, el: () => ({}),
    api: url => must(url, api.get(url)),
    toastError: error => { throw error; },
    formModal: options => { acilan.form = options; return { dialog: { addEventListener() {} }, close() {} }; },
    modal: options => { acilan.secici = options; return { dialog: { addEventListener() {} }, close() {} }; },
  };
  const window = { HOF, addEventListener() {} };
  const kum = vm.createContext({ window, document: { addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, console, Intl, setTimeout, clearTimeout, URLSearchParams });
  vm.runInContext(kaynak("hof-plans.js"), kum, { filename: "hof-plans.js" });
  vm.runInContext(kaynak("hof-accounts.js"), kum, { filename: "hof-accounts.js" });
  const oku = () => {
    const f = acilan.form;
    assert.ok(f, "tahsilat formu açıldı");
    return {
      tutar: f.fields.find(field => field.name === "amount").value,
      cumle: f.intro.split(". Tutar seçilen")[0],
      liste: [...(f.fields.find(field => field.name === "itemId")?.options || [])].slice(1).map(option => option.label),
      not: String(f.extraHtml || "").replace(/<[^>]*>/g, ""),
    };
  };
  return {
    form(plan, item = null) { acilan.form = null; HOF.plans.collect(plan, item); return oku(); },
    async zil(item) { acilan.form = null; await HOF.plans.pay(item); return oku(); },
    // Cari kartı → + Tahsilat: açık kart seçicisi mi çıktı (içindeki kartlar), doğrudan taksit dışı form mu.
    async secici(accountId) {
      acilan.secici = null; acilan.form = null;
      await HOF.accounts.collect(accountId);
      return acilan.secici ? String(acilan.secici.body).match(/data-plan="[^"]+"/g)?.map(text => text.slice(11, -1)) || [] : [];
    },
  };
}

describe("2.5.4 d4 — taksit tahsilat formu: sınır tek alandan, listede neden, not yalnız avans", () => {
  let ctx;
  let api;
  let ui;
  let stok;
  const k = {};
  const kayit = {};
  const not = tutar => `Carinin avansı bu kartın ${tutar} TL'sini kapatıyor.`;
  async function kur(ad, { kendi = false, taksit = 3, satir = L(3, 300), ek = false } = {}) {
    const cari = (await must("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-10-01" }))).id;
    const fatura = await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: cari, issueDate: "2026-12-01", lines: satir, payment: kendi ? { ...pay, rest: "installments", installments: { count: taksit, firstDue: "2027-02-01" } } : pay, force: true, cashForce: true }));
    let planId = fatura.planId || fatura.plan?.id;
    if (!kendi) {
      const r = await must("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: `${ad} Kart`, registeredOn: "2026-12-02", total: "900,00", accountId: cari, mode: "auto", count: String(taksit), firstDue: "2027-02-01", coversBalance: true }));
      planId = r.id ?? r.plan?.id;
    }
    // Ek borç (vadesi kartınkilerden sonra): iade / alacak kartı bakiyeye göre küçültmesin, fark kartta kalsın.
    if (ek) await must("ek borç", api.post(`/api/workspace/accounts/${cari}/entries`, { kind: "debt", amount: "500", date: "2026-12-20", dueDate: "2027-06-01", note: "ek" }));
    const lineId = (await must("fatura", api.get(`/api/workspace/invoices/${fatura.id}`))).lines[0].id;
    return { cari, fatura: fatura.id, lineId, planId };
  }
  const avans = (c, tutar) => must("kart seçilmeden tahsilat", api.post(`/api/workspace/accounts/${c.cari}/entries`, { kind: "in", amount: String(tutar), date: "2027-01-12", method: "cash", cashForce: true, similarOk: true }));
  const stokIadesi = (c, tutar) => must("faturasız stok iadesi", api.post(`/api/workspace/stock/${stok}/moves`, { kind: "in", qty: "1", unitPrice: String(tutar), pay: "account", accountId: c.cari, date: "2027-01-10", reason: "return" }));
  const alis = (c, tutar) => must("alış faturası", api.post("/api/workspace/invoices", { kind: "purchase", number: `AL${c.cari.slice(-6)}`, accountId: c.cari, issueDate: "2027-01-11", lines: L(1, tutar), payment: pay, force: true, cashForce: true }));
  const iade = (c, qty = 1) => must("iade faturası", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: c.cari, originalId: c.fatura, issueDate: "2027-01-10", lines: [{ originLineId: c.lineId, qty }], payment: {}, force: true, cashForce: true }));
  const kartTahsilati = (c, tutar, date) => must("kart tahsilatı", api.post(`/api/workspace/plans/${c.planId}/entries`, { kind: "in", amount: String(tutar), method: "cash", date, cashForce: true, similarOk: true }));
  const pencere = c => must("kart penceresi", api.get(`/api/workspace/plans/${c.planId}`));
  const cariKarti = async c => (await must("cari kartı", api.get(`/api/workspace/accounts/${c.cari}`))).plans.find(plan => plan.id === c.planId);
  const kayittaki = async (key, c) => (await must("kaydın kartları", api.get(`/api/workspace/cases/${encodeURIComponent(key)}/plans`))).plans.find(plan => plan.id === c.planId);
  const bagla = (c, key) => must("kayda bağla", api.put(`/api/workspace/plans/${c.planId}`, { caseKey: key, caseTitle: key }));

  before(async () => {
    ctx = await P.bootBank({ now: "2027-01-20T10:00:00+03:00" });
    api = ctx.api;
    ui = istemci(api);
    const adlar = ["tek", "iadeli", "kilitliAvans", "avansli"];
    const matrix = [["Dosya No", "Borçlu", "Telefon", "Tutar"], ...adlar.map((ad, i) => [`2026/${i + 1}`, `Kayıt ${ad}`, `0532 999 99 9${i}`, "900"])];
    const staged = await must("tablo yükle", api.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "d4.xlsx", sheets: [{ name: "Aktif", matrix }] }));
    await must("tablo onayla", api.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace" }));
    const rows = (await must("tablo satırları", api.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`))).result.data.json.rows;
    adlar.forEach((ad, i) => { kayit[ad] = rows.find(row => row["Dosya No"] === `2026/${i + 1}`).__hofKey; });
    stok = (await must("stok", api.post("/api/workspace/stock", { kind: "goods", code: "D4", name: "Ürün", unit: "Adet", salePrice: "300", openingQty: "100" }))).id;
    k.e1 = await kur("Avans ve Stok", { ek: true });
    k.e2 = await kur("Yalnız Stok", { ek: true });
    k.e3 = await kur("Yalnız Alış", { ek: true });
    k.e4 = await kur("Yalnız Avans");
    k.e5 = await kur("Kilitli İade ve Avans", { kendi: true });
    k.e6 = await kur("Avanssız Karışık", { kendi: true, ek: true });
    k.e7 = await kur("Kısmi İade", { satir: L(6, 150) });
    k.iadeli = await kur("Kayıtta İadeli", { kendi: true });
    k.kilitliAvans = await kur("Kayıtta İade ve Avans", { kendi: true });
    k.avansli = await kur("Kayıtta Avanslı", { kendi: true });
    k.tek = await kur("Tek Taksit", { taksit: 1 });
    k.iki = await kur("İki Taksit", { taksit: 2, satir: L(9, 100) });
    k.sifir = await kur("Sınır Sıfır", { kendi: true });
    await kartTahsilati(k.e6, 150, "2026-12-10");
    await kartTahsilati(k.sifir, 600, "2026-12-10");
    for (const ad of adlar) await bagla(k[ad], kayit[ad]);
    await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    await stokIadesi(k.e1, 300);
    await avans(k.e1, 100);
    await stokIadesi(k.e2, 300);
    await alis(k.e3, 300);
    await avans(k.e4, 300);
    await iade(k.e5);
    await avans(k.e5, 100);
    await stokIadesi(k.e6, 300);
    await iade(k.e6);
    await kartTahsilati(k.e6, 200, "2027-01-12");
    await iade(k.e7);
    await iade(k.iadeli);
    await iade(k.kilitliAvans);
    await avans(k.kilitliAvans, 100);
    await avans(k.avansli, 300);
    await iade(k.tek);
    await iade(k.iki, 5);
    await iade(k.sifir);
  }, { timeout: 180_000 });
  after(() => ctx?.server.close());

  for (const [no, ad, beklenen] of [["E1", "e1", "100,00"], ["E2", "e2", ""], ["E4", "e4", "300,00"], ["E5", "e5", "100,00"], ["E6", "e6", ""]])
    it(`${no} — avans notu: ${beklenen ? `${beklenen} TL` : "yok"}`, async t => {
      const plan = await pencere(k[ad]);
      const f = ui.form(plan);
      t.diagnostic(JSON.stringify({ f, totals: { paid: plan.totals.paid, ownPaid: plan.totals.ownPaid, returned: plan.totals.returned, queueRemaining: plan.totals.queueRemaining } }));
      assert.equal(f.not, beklenen ? not(beklenen) : "");
    });
  // 2.5.7 A29 (S-256-6): avans notu yine yok; alış ile kapalı kısmı tek satır söyler (önceden bu formda satır yoktu).
  it("E3 — avans notu yok, alış ile kapalı kısım yazılı", async () => {
    assert.equal(ui.form(await pencere(k.e3)).not, "Kartın 300,00 TL'si alış ile kapalı, kalan 600,00 TL.");
  });
  it("E1–E4 — cümle ve listedeki neden: iade, avans ve alacak ayrı ayrı adıyla", async () => {
    const satir = async (ad, i) => ui.form(await pencere(k[ad])).liste[i];
    assert.equal(await satir("e1", 0), "1. taksit · 01.02.2027 · kalan ₺300,00 (iade / değersiz ile kapalı görünüyor)");
    assert.equal(await satir("e1", 1), "2. taksit · 01.03.2027 · kalan ₺300,00 (₺100,00 kadarı carinin avansıyla kapalı görünüyor)");
    assert.equal(await satir("e1", 2), "3. taksit · 01.04.2027 · kalan ₺300,00");
    assert.equal(await satir("e3", 0), "1. taksit · 01.02.2027 · kalan ₺300,00 (carinin alacağıyla kapalı görünüyor)");
    assert.equal(await satir("e4", 0), "1. taksit · 01.02.2027 · kalan ₺300,00 (carinin avansıyla kapalı görünüyor)");
    assert.equal(ui.form(await pencere(k.e3)).cumle, "Kartın kendi tahsilatlarına göre kalanı ₺900,00 · sıradaki 1. taksit ₺300,00 (carinin alacağıyla kapalı görünüyor)");
  });
  it("E6 — avans yokken satırdaki neden de avans demez (kart tahsilatı iade yüzünden başka taksite kaymış görünür)", async t => {
    const plan = await pencere(k.e6);
    t.diagnostic(JSON.stringify(plan.items.map(item => [item.remaining, item.ownRemaining, item.paid, item.ownPaid, item.returned])));
    assert.ok(plan.items.some(item => item.paid - item.ownPaid > 0.005 && item.ownRemaining - item.remaining > 0.005), "ön koşul: satırda kayma var");
    assert.deepEqual(ui.form(plan).liste, ["3. taksit · 01.04.2027 · kalan ₺250,00 (iade / değersiz ile kapalı görünüyor)"]);
  });
  it("E7 — listede yalnız iadenin kapattığı taksitin yanında neden yazar; sıra ve kalan aynı", async () => {
    assert.deepEqual(ui.form(await pencere(k.e7)).liste, [
      "1. taksit · 01.02.2027 · kalan ₺300,00 (₺150,00 kadarı iade / değersiz ile kapalı görünüyor)",
      "2. taksit · 01.03.2027 · kalan ₺300,00",
      "3. taksit · 01.04.2027 · kalan ₺300,00",
    ]);
  });
  it("sınırla kesilen kalan: neden yalnız formda yazan sayı satırdakinden büyükse (tek 900 / iade 300; 2 × 450 / iade 500)", async () => {
    const tek = ui.form(await pencere(k.tek));
    assert.deepEqual([tek.cumle, tek.liste], ["Kalan ₺600,00 · sıradaki 1. taksit ₺600,00 (12 gün kaldı)", ["1. taksit · 01.02.2027 · kalan ₺600,00"]]);
    const iki = ui.form(await pencere(k.iki));
    assert.deepEqual([iki.cumle, iki.liste], [
      "Kalan ₺400,00 · sıradaki 1. taksit ₺400,00 (iade / değersiz ile kapalı görünüyor)",
      ["1. taksit · 01.02.2027 · kalan ₺400,00 (iade / değersiz ile kapalı görünüyor)", "2. taksit · 01.03.2027 · kalan ₺400,00"],
    ]);
  });
  it("E10 / E11 — kayıttaki Taksit Planı: sıradaki 2. taksit; ₺ düğmesinin okuduğu kalan yalnız 2. ve 3. taksitte", async () => {
    const plan = await kayittaki(kayit.iadeli, k.iadeli);
    const f = ui.form(plan);
    assert.equal(f.cumle, "Kalan ₺600,00 · sıradaki 2. taksit ₺300,00 (40 gün kaldı)");
    assert.deepEqual(f.liste, ["2. taksit · 01.03.2027 · kalan ₺300,00", "3. taksit · 01.04.2027 · kalan ₺300,00"]);
    assert.deepEqual(plan.items.map(item => P.kurus(item.ownRemaining)), [0, 30000, 30000]);
  });
  for (const ad of ["iadeli", "kilitliAvans", "avansli", "tek"])
    it(`forCase = kart penceresi (${ad}): form alanları birebir`, async () => {
      const alanlar = plan => ({ collectLeft: plan.collectLeft, ownNext: plan.ownNext, next: plan.next, totals: plan.totals, items: plan.items });
      const kart = await pencere(k[ad]);
      const liste = await kayittaki(kayit[ad], k[ad]);
      assert.deepEqual(alanlar(liste), alanlar(kart));
      assert.deepEqual(ui.form(liste), ui.form(kart));
    });
  it("collectLeft kartın ÜST düzeyinde (kart penceresi, kayıt, cari kartı); toplamların içinde eski ad yok; sınırı kendi kalanı olan kartta alan yok", async () => {
    for (const plan of [await pencere(k.tek), await kayittaki(kayit.tek, k.tek), await cariKarti(k.tek)]) {
      assert.equal(P.kurus(plan.collectLeft), 60000);
      assert.equal("collectLeft" in plan.totals, false, "totals.collectLeft kalmadı");
    }
    for (const plan of [await pencere(k.avansli), await cariKarti(k.avansli)]) assert.equal("collectLeft" in plan || "collectLeft" in plan.totals, false);
  });
  it("E12–E16 — dört yoldan (kart penceresi, satırın ₺'si, kayıt, cari kartı seçicisi, zil) önerilen 600,00; 600,01 yazılmaz, 600 yazılır", async () => {
    const plan = await pencere(k.tek);
    const kayitta = await kayittaki(kayit.tek, k.tek);
    assert.equal(ui.form(plan).tutar, "600,00", "E12 kart penceresi");
    assert.equal(ui.form(plan, plan.items[0]).tutar, "600,00", "E12 kart penceresi, satırın ₺ düğmesi");
    assert.equal(ui.form(kayitta, kayitta.items[0]).tutar, "600,00", "E13 kayıttaki Taksit Planı");
    assert.deepEqual(await ui.secici(k.tek.cari), [k.tek.planId], "E14 cari kartının seçicisi kartı önerir");
    assert.deepEqual(await ui.secici(k.sifir.cari), [], "E14 sınırı 0 olan kart seçicide yok");
    assert.equal((await ui.zil({ planId: k.tek.planId, itemId: plan.items[0].id, amount: 900 })).tutar, "600,00", "E15 zil / Vade Takip (tutar 900 ile gelir)");
    assert.equal((await ui.zil({ planId: k.tek.planId, itemId: plan.items[0].id, amount: 250 })).tutar, "250,00", "E15 sınırın altındaki tutar aynen");
    const tahsil = amount => api.post(`/api/workspace/plans/${k.tek.planId}/entries`, { kind: "in", amount, method: "cash", date: "2027-01-20", cashForce: true, similarOk: true });
    const fazla = await tahsil("600,01");
    assert.equal(fazla.status, 409, "E16 600,01 reddedilir");
    assert.match(JSON.stringify(fazla.data), /plan-overpay/);
    assert.equal(P.kurus((await pencere(k.tek)).totals.paid), 0, "reddedilen tutar yazılmadı");
    assert.equal((await tahsil("600")).status, 200);
    const son = await pencere(k.tek);
    assert.deepEqual([P.kurus(son.totals.paid), P.kurus(son.totals.remaining)], [60000, 0]);
  });
});
