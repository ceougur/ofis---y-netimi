// 2.5.8 (S-258-38 = A) gorunum-rapor: rapor, cari, taksit ve devir ekranlarındaki küçük görünüm düzeltmeleri; her başlık kabul tablosundaki satırın numarasını taşır.
// DERS 59 — "hangi yanlış kod geçerdi?": 0,00'lık devir satırını ada göre süzen, tutarı olan devir satırını da siler (T1-34) · sırayı yalnız ekranda düzelten, yeniden açılınca değişir (T2-39) ·
//   üç noktayı her satıra koyan, sığan metinde düşer (T2-40) · çek bağını yetkiye bakmadan veren, dar yetkili kişide düşer (T2-49) · eksi stoğu hiç saymayan, yılda hareket görmüş üründe düşer (T2-29) ·
//   ikinci okumayı her zaman yapan, kaydın ilk istekten önce geldiği durumda düşer (T2-77).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { apiOf, boot, must } from "./banka-210-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { acik, islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";
import { createUser, removeTestDir } from "./helpers.mjs";
import { readableStoredReport } from "../server/lib/devir/report.mjs";
import { estimatedCost, notFinalReasons } from "../server/lib/financial-statements.mjs";
import { receiptPdf } from "../server/lib/plan-report.mjs";
import { MOVE_CLASS, createStockValuation } from "../server/lib/stock-valuation.mjs";

const ROOT = "sirket-001";
const W = "/api/workspace";
const kaynak = dosya => readFileSync(new URL(`../client/assets/${dosya}`, import.meta.url), "utf8");
const kes = (metin, bas, son) => {
  const at = metin.indexOf(bas);
  const end = metin.indexOf(son, at + bas.length);
  assert.ok(at >= 0 && end > at, `kaynakta yok: ${bas.trim()}`);
  return metin.slice(at, end);
};
/** İndirilen dosyanın baytları. */
const indir = async (api, url) => {
  const res = await api.raw("GET", url);
  assert.equal(res.status, 200, url);
  return res.buffer;
};
const para = value => `₺${Number(value).toFixed(2)}`;
const bekle = () => new Promise(resolve => { setTimeout(resolve, 5); });
const klasor = () => {
  const root = mkdtempSync(path.join(tmpdir(), "gr258-"));
  const ayar = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  mkdirSync(ayar.dataDir);
  return { root, ayar };
};
/** Yalnız dokunulan alanları olan sahte düğüm; aynı seçici hep aynı düğümü verir. */
const dugum = (ek = {}) => {
  const alt = new Map();
  return {
    value: "", innerHTML: "", textContent: "", dataset: {}, style: {}, hidden: false, disabled: false, isConnected: true, options: [], dinler: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener(tur, is) { this.dinler[tur] = is; }, setAttribute() {}, removeAttribute() {}, hasAttribute: () => false, getAttribute: () => "", append() {}, appendChild() {}, remove() {}, focus() {}, insertAdjacentHTML() {}, closest: () => null,
    matches: () => false, querySelector(secici) { if (!alt.has(secici)) alt.set(secici, dugum()); return alt.get(secici); }, querySelectorAll: () => [], getBoundingClientRect: () => ({ top: 0 }), ...ek,
  };
};

describe("T2-39 — aynı günlü kalemlerin sırası program yeniden açılınca değişmez", () => {
  it("Nakit Akışı: cariler ada göre; araya giren kayıt ve yeniden açılış sırayı değiştirmez", async () => {
    const { root, ayar } = klasor();
    let side = await boot({ now: { time: "2026-11-03T12:00:00+03:00", fixed: true }, ...ayar });
    try {
      let p = islemler(side.api, ROOT);
      const cari = [];
      for (const ad of ["Veli", "ali", "Mehmet", "Zeki"]) cari.push(await p.cari(ad));
      for (const id of cari) await p.kayit(id, "debt", 100, "2026-10-20", { dueDate: "2026-12-10" });
      const oku = async () => (await p.ok("nakit akışı", side.api.get(`${W}/overview/nakit-akisi?preset=next90`))).rows.map(row => row.party);
      const ilk = await oku();
      assert.deepEqual(ilk, ["ali", "Mehmet", "Veli", "Zeki"]);
      await p.kayit(cari[1], "debt", 50, "2026-10-21", { dueDate: "2026-12-20" }); // ali'nin özeti önbellekte yenilenir
      const sonra = await oku();
      await side.server.close();
      side = await boot({ now: { time: "2026-11-03T12:00:00+03:00", fixed: true }, ...ayar });
      p = islemler(side.api, ROOT);
      assert.deepEqual([sonra, await oku()], [["ali", "Mehmet", "Veli", "Zeki", "ali"], ["ali", "Mehmet", "Veli", "Zeki", "ali"]]);
    } finally {
      await side.server.close();
      removeTestDir(root);
    }
  });
});

describe("T1-34, T4-27 — devirden sonra taksit kartı ve Devir Raporu", () => {
  let side, root, kartlar, rapor, cariler;
  const now = saat("2026-11-03");
  before(async () => {
    const k = klasor();
    root = k.root;
    side = await boot({ now: now.now, ...k.ayar });
    const p = islemler(side.api, ROOT);
    const bos = await p.cari("Hareketsiz Kart");
    const dolu = await p.cari("Tahsilatlı Kart");
    cariler = [bos, dolu];
    kartlar = [await p.kart(bos, "2026-11-03", 300, 3, "2026-12-01"), await p.kart(dolu, "2026-11-03", 300, 3, "2026-12-01")];
    await p.karttan(dolu, 100, "2026-11-03", kartlar[1]);
    now.gun("2027-01-05");
    await devret(side.api, ROOT);
    await side.server.close();
    side = await boot({ now: now.now, ...k.ayar });
    ({ rapor } = await must("Devir Raporu", side.api.get(`/api/admin/devir/rapor?company=${ROOT}`)));
  });
  after(async () => {
    await side.server.close();
    removeTestDir(root);
  });
  const pdf = async id => pdfText(await indir(side.api, `${W}/plans/${id}/ekstre.pdf`));

  it("ön koşul: devir hareketsiz karta 0,00'lık, tahsilatlı karta 100,00'lık açılış kaydı yazdı", async () => {
    const acilis = [];
    for (const id of kartlar) acilis.push((await must("kart", side.api.get(`${W}/plans/${id}`))).entries.filter(row => row.opening).map(row => row.amount));
    assert.deepEqual(acilis, [[0], [100]]);
  });
  it("Taksit Ekstresi PDF'i: 0,00'lık satır yok, tutarı olan devir satırı durur", async () => {
    const [bos, dolu] = [await pdf(kartlar[0]), await pdf(kartlar[1])];
    assert.match(bos, /Hareketler \(0\)/);
    assert.match(bos, /Henüz hareket yok\./);
    assert.doesNotMatch(bos, /Açılış \(devir\)/);
    assert.match(dolu, /Hareketler \(1\)/);
    assert.match(dolu, /Açılış \(devir\)/);
  });
  it("kart ekranı: aynı süzgeç, aynı sayaç", async () => {
    for (const [i, beklenen] of [[0, { sayac: "0", satir: 0, yazi: true, cip: false }], [1, { sayac: "1", satir: 1, yazi: false, cip: true }]]) {
      const plan = await must("kart", side.api.get(`${W}/plans/${kartlar[i]}`));
      const html = kartCiz(plan);
      assert.deepEqual({
        sayac: /data-entry-count>(\d+)</.exec(html)?.[1], satir: [...html.matchAll(/<tr data-entry=/g)].length, yazi: /Henüz hareket yok|Bu karta henüz hareket girilmedi/.test(html), cip: html.includes('data-entry-filter="in"'),
      }, beklenen, plan.name);
      assert.doesNotMatch(html, /Bu süzgeçte hareket yok/);
    }
  });
  // Hangi yanlış kod geçerdi?: yalnız 0,00'lık açılışı gizleyen (kart penceresinin süzgeci) → "Tahsilatlı Kart"; devrin bütün satırlarını gizleyen → Borç / Alacak satırları ve bakiye.
  it("cari kartında, ekstresinde ve Tüm Cari Hareketleri'nde devreden kartın tutarı boş açılış satırı yok; bakiye aynı (S-258-109 = A)", async () => {
    const devir = [["Borç", "Devir — Borç Toplamı", 300, 0]];
    const beklenen = [[300, devir], [200, [...devir, ["Alacak", "Devir — Alacak Toplamı", 0, 100]]]];
    const rapor = (await must("Tüm Cari Hareketleri", side.api.get(`${W}/report-center/cari-hareketleri?preset=all`))).rows;
    for (const [i, ad] of ["Hareketsiz Kart", "Tahsilatlı Kart"].entries()) {
      const cari = await must(ad, side.api.get(`${W}/accounts/${cariler[i]}`));
      const yeniYil = cari.ledger.filter(row => row.date >= "2027-01-01");
      assert.deepEqual([cari.totals.balance, yeniYil.map(row => [row.label, row.note, row.debit, row.credit]), yeniYil.at(-1).balance], [...beklenen[i], beklenen[i][0]], ad);
      const satirlar = rapor.filter(row => row[1] === ad && row[0] === "01.01.2027");
      assert.deepEqual(satirlar.map(row => [row[2], row[3]]), beklenen[i][1].map(row => row.slice(0, 2)), ad);
      const ekstre = pdfText(await indir(side.api, `${W}/accounts/${cariler[i]}/ekstre.pdf`));
      assert.match(ekstre, /Devir — Borç Toplamı/);
      assert.doesNotMatch(ekstre, /Açılış \(devir\)/);
    }
  });
  it("Devir Raporu'nun özetinde iç kimlik kutusu yok (ekran, PDF, Excel); eski sürümün sakladığı raporda da okunurken atılır", async () => {
    const adlar = rapor.summary.map(([ad]) => ad);
    assert.ok(adlar.includes("Cari Bakiye Tipi") && !adlar.includes("Devir Çalışma Kimliği"), adlar.join(" · "));
    const dosya = tur => indir(side.api, `/api/admin/devir/rapor.${tur}?company=${ROOT}`);
    assert.doesNotMatch(pdfText(await dosya("pdf")), /Çalışma Kimliği/);
    assert.doesNotMatch(JSON.stringify(xlsxRows(await dosya("xlsx"))), /Çalışma Kimliği/);
    const eski = { rows: [], summary: [["Cari Bakiye Tipi", "x"], ["Devir Çalışma Kimliği", "devir-2026-abc"], ["Veri Sürümü", "67"]] };
    assert.deepEqual(readableStoredReport(eski).summary, [["Cari Bakiye Tipi", "x"]]);
  });
});

/** Taksit kartının gerçek çizimi (hof-plans.js), sahte pencereyle. */
function kartCiz(plan) {
  const govde = dugum();
  const src = kaynak("hof-plans.js");
  const HOF = {
    esc: value => String(value ?? ""), formatMoney: para, formatDate: String, can: () => true, whenReady() {}, on() {}, onLedger() {}, emit() {}, refresher: () => () => {}, toast() {}, toastError: error => { throw error; },
    requestId: () => "istek", outputButton: () => "", payMethods: () => [], methodField: () => ({}), swap: (node, html) => { node.innerHTML = html; }, swapKeeping: (node, html) => { node.innerHTML = html; }, module: () => null, listGate: () => ({}),
  };
  const document = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], body: dugum({ contains: () => true }), createElement: () => dugum() };
  const ek = "HOF.kartCiz = (plan, kok) => { modal = { dialog: { querySelector: () => kok }, node: {} }; Object.assign(view, { mode: \"card\", plan, planId: plan.id, entryFilter: \"all\", itemFilter: \"all\" }); renderCard(); };\n  HOF.plans = {";
  assert.equal(src.split("HOF.plans = {").length, 2);
  vm.runInNewContext(src.replace("HOF.plans = {", ek), { window: { HOF, addEventListener() {} }, HOF, document, localStorage: { getItem: () => null, setItem() {} }, console, Intl, setTimeout, clearTimeout, URLSearchParams }, { filename: "hof-plans.js" });
  HOF.kartCiz(plan, govde);
  return govde.innerHTML;
}

describe("T2-40 — makbuzda satıra sığmayan metin", () => {
  const makbuz = name => pdfText(receiptPdf(
    { name, items: [], totals: { total: 100, paid: 10, remaining: 90 }, groupName: "", subgroupName: "" },
    { kind: "in", amount: 10, date: "2026-11-03", receiptNo: 1, note: "", label: "Cari tahsilat" }, { officeName: "Ofis", now: new Date(0) },
  ));
  it("uzun ad '…' ile biter; sığan adda üç nokta yok", () => {
    assert.match(makbuz("Uzun Unvanlı Ticaret Sanayi Limited Şirketi ".repeat(4).trim()), /…/);
    assert.doesNotMatch(makbuz("Uzun Unvanlı Ticaret Sanayi Limited Şirketi"), /…/);
  });
});

describe("T2-29 — eksi stokla devreden ürün yılda hareket görmediyse satışların maliyeti tahmin değildir", () => {
  const mv = (date, cls, qty, ek = {}) => ({ itemId: "N", date, cls, qtyMilli: qty * 1000, valueMinor: 0, ...ek });
  const sonuc = moves => estimatedCost({ entries: [], valuation: createStockValuation({ items: [{ id: "N", code: "N", name: "N", unit: "Adet", unitPriceE4: 0, deletedDay: "" }], moves }), from: "2027-01-01", to: "2027-03-31" });
  it("yalnız devir açılışı: tahmin yok; eksi stok yine söylenir", () => {
    const r = sonuc([mv("2027-01-01", MOVE_CLASS.opening, -3, { devir: true })]);
    assert.deepEqual([r.estimated, r.negative.map(row => row.qty)], [false, [-3]]);
  });
  it("yıl içinde satılan, dönemden sonra satılan, devirsiz dosyada geçen yıldan eksi kalan", () => {
    const acilis = mv("2027-01-01", MOVE_CLASS.opening, -3, { devir: true });
    assert.equal(sonuc([acilis, mv("2027-02-10", MOVE_CLASS.quantity, -1)]).estimated, true, "yılda satış");
    assert.equal(sonuc([acilis, mv("2027-05-10", MOVE_CLASS.quantity, -1)]).estimated, false, "satış dönemden sonra");
    assert.equal(sonuc([mv("2026-05-10", MOVE_CLASS.quantity, -3)]).estimated, false, "devirsiz ikiz: geçen yılın eksisi");
  });
});

describe("T2-44, T2-62 — Kesin Değil nedenleri nereye gidileceğini söyler", () => {
  const cumle = (facts, kod) => notFinalReasons(facts).find(row => row.kod === kod)?.aciklama;
  it("her nedenin yolu", () => {
    const yol = [
      [{ openingMinor: 1 }, "tamamlanmamis-acilis", "Yıl devredilmediyse Yönetim › Sistem › Dönem Kilidi ve Mutabakat › Açılış Eşleştirme"],
      [{ costEstimated: true }, "smm-tahmini", "yalnız yılın tamamı için, Yıl Sonu Devri'nde yazılır; ara dönemler tahmini kalır"],
      [{ reconciliation: false }, "defter-farki", "Raporlar › Ana Defter › Defter Mutabakatı"],
      [{ negativeStock: [{ name: "a", qty: -1, unit: "Adet" }] }, "eksi-stok", "Faturalar'dan girin; yıl devredildiyse yönetici Yıl Sonu Devri'nden Devri Yenile'yi kullanmalı"],
      [{ openYears: [2025] }, "kapanmamis-yil", "Yönetim › Yıl Sonu Devri"],
      [{ vatMonths: ["Ekim 2025"] }, "onceki-yil-kdv", "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur"],
      [{ bookType: "operating" }, "bilgi-amacli", "Fatura Ayarları › Firma Bilgisi"],
      [{ vatChanged: ["Ekim 2026"] }, "kdv-mahsubu-guncel-degil", "en son aydan başlayarak geri alın"],
    ];
    for (const [facts, kod, soz] of yol) assert.ok(cumle(facts, kod)?.includes(soz), `${kod}: ${cumle(facts, kod)}`);
  });
  it("kilitsiz dosyadaki düzeltme fişi sonradan ters kaydedildiyse yapılacak iş söylenmez, günü söylenir", () => {
    const facts = { ruleDiff: ["671: 1,00 TL"], ruleDiffUnlocked: "Fiş 2026-000001" };
    assert.match(cumle(facts, "kural-farki"), /Ters Kaydedin\.$/);
    const sonra = cumle({ ...facts, ruleDiffReversed: "2027-01-20" }, "kural-farki");
    assert.match(sonra, /Fiş 20\.01\.2027 tarihinde ters kaydedildi; o günden sonraki tablolarda yoktur\.$/);
    assert.doesNotMatch(sonra, /Ters Kaydedin/);
  });
});

describe("T2-42, T2-43, T2-48, T2-49 — rapor merkezi ve Ödemelerin Karşılığı", () => {
  let side, p, musteri, ted, cekId;
  const DONEM = "from=2026-01-01&to=2026-12-31";
  before(async () => {
    side = await boot({ now: { time: "2026-11-03T12:00:00+03:00", fixed: true } });
    p = islemler(side.api, ROOT);
    musteri = await p.cari("Müşteri A");
    ted = await p.cari("Tedarikçi B", "supplier");
    await p.fatura(musteri, "2026-10-01", 1, acik);
    await p.fatura(ted, "2026-07-02", 1, acik, { kind: "purchase" });
    cekId = (await p.ok("çek", side.api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "40", issueDate: "2026-10-05", dueDate: "2026-12-20", drawer: "X", serialNo: "", accountId: musteri }))).id;
  });
  after(() => side.server.close());

  it("T2-43: Hesap Planı Mizanı'nın her satırı o hesabın aynı dönemdeki Büyük Defter'ini açar", async () => {
    const r = await p.rapor("hesap-mizani", DONEM);
    assert.ok(r.rows.length >= 5);
    assert.deepEqual(r.rowLinks, r.rows.map(row => ({ tur: "buyuk-defter", hesap: row[0], from: "2026-01-01", to: "2026-12-31" })));
    for (const link of r.rowLinks) assert.ok((await p.rapor("buyuk-defter", `glAccount=${link.hesap}&from=${link.from}&to=${link.to}`)).total > 0, link.hesap);
  });
  it("T2-49: çekin cari satırında Kayda Git çeki açar; çeki göremeyen kişide cariyi", async () => {
    const satir = async get => {
      const r = await get(`${W}/report-center/buyuk-defter?glAccount=120&${DONEM}`);
      const at = r.rows.findIndex(row => /Çek/i.test(row.join(" ")));
      assert.ok(at >= 0, JSON.stringify(r.rows));
      return r.rowLinks[at];
    };
    const admin = url => must("defter", side.api.get(url));
    assert.deepEqual(await satir(admin), { tur: "cek", id: cekId });
    const rol = await must("rol", side.api.post("/api/admin/roles", { name: "Çeksiz", permissions: ["overview.view", "accounts.view", "invoices.view", "cash.view"] }));
    const dar = apiOf(await createUser(side.server, side.api.client, { username: "ceksiz", role: (rol.role || rol).id }));
    assert.deepEqual(await satir(url => must("dar", dar.get(url))), { tur: "cari", id: musteri });
    const silindi = gun => { // program bunu yazmaz (defter denetimi durdurur); eski dosyada kalmış olabilir
      const db = new DatabaseSync(side.app.config.dbPath);
      db.prepare("UPDATE cheques SET deleted_at = ? WHERE id = ?").run(gun, cekId);
      db.close();
    };
    silindi("2026-11-03");
    try {
      assert.deepEqual(await satir(admin), { tur: "cari", id: musteri }, "evrak silinmiş: açılacak çek yok");
    } finally {
      silindi(null);
    }
  });
  it("T2-48: müşteri carisinin ödemesi neden yazılamadığını söyler", async () => {
    await p.kayit(musteri, "out", 500, "2026-10-08");
    await p.kayit(ted, "out", 700, "2026-10-08");
    const { items } = await p.ok("adaylar", side.api.get(`${W}/accounts/expense-candidates`));
    assert.equal(items.find(item => item.accountName === "Müşteri A")?.reason, "Müşteri carisi: gider karşılığı yalnız Tedarikçi ve Diğer türlü caride yazılır.");
  });
  it("T2-42: Büyük Defter PDF'inde KDV dönemi yılıyla okunur (400 satırdan sonra gelen satırda da)", { timeout: 120_000 }, async () => {
    const uzun = await p.cari("Kuzey Yıldızı Gıda Tedarik Hizmetleri Sanayi ve Ticaret Anonim Şirketi", "supplier");
    const kdvli = { name: "Hizmet", qty: 1, unitPrice: 6_000_000, discountRate: 0, vatRate: 20 };
    const alis = (no, issueDate, ek = {}) => p.ok("KDV'li alış", side.api.post(`${W}/invoices`, { kind: "purchase", accountId: uzun, issueDate, number: `KUZEY-TEDARIK-${no}`, lines: [kdvli], payment: { cash: [], cheques: [], ...acik }, force: true, ...ek }));
    for (let i = 0; i < 405; i += 1) await alis(i, "2026-06-03");
    await alis("son", "2026-06-05", { vatPeriod: "2026-07" });
    const metin = pdfText(await indir(side.api, `${W}/report-center/buyuk-defter/pdf?glAccount=191&${DONEM}`)).replace(/\s+/g, " ");
    assert.match(metin, /Temmuz 2026\)/);
    assert.doesNotMatch(metin, /Temmuz ?…|Dönemi: ?…/);
  });
});

describe("T2-45, T2-61, T2-77 — ekranın kendi kodu", () => {
  it("T2-45: e-Belge görünümünün Önizle'si istek sürerken ikinci kez gitmez", async () => {
    const parca = kes(kaynak("hof-invoices.js"), 'if (act === "preview") {', '      if (act === "test" || act === "aliases") {');
    const acilan = [];
    let bitir = null;
    for (const hata of [false, true]) {
      const target = { disabled: false };
      const ortam = { act: "preview", target, collect() {}, draft: {}, state: { settings: {} }, showViewPreview: x => acilan.push(x), HOF: { toastError: e => acilan.push(e.message), api: () => new Promise((ok, red) => { bitir = () => (hata ? red(new Error("hata")) : ok("örnek")); }) } };
      const is = vm.runInNewContext(`(async () => { ${parca} })()`, ortam);
      assert.equal(target.disabled, true, "istek sürerken düğme basılmaz");
      bitir();
      await is;
      assert.equal(target.disabled, false, "sonra yeniden açık");
    }
    assert.deepEqual(acilan, ["örnek", "hata"]);
  });

  it("T2-61: yazılabilecek ödeme yoksa pencere bunu başta söyler; varsa söylemez", async () => {
    const parca = kes(kaynak("hof-accounts.js"), "  const EXPENSE_MAX = 500;", "  // ----------");
    const ciz = async items => {
      const pane = dugum();
      const HOF = { esc: value => String(value ?? ""), toast() {}, requestId: () => "x", formatDate: String, modal: () => ({ dialog: { querySelector: () => pane }, clean() {}, dismiss() {}, close() {} }), api: async () => ({ types: [{ code: "other", label: "Diğer" }], items }), emit() {} };
      vm.runInNewContext(`${parca}\nwriteExpense();`, { HOF, canManage: () => true, esc: HOF.esc, money: para, tlText: para, modal: null, view: {}, loadAccount() {}, loadList() {} });
      await bekle();
      return pane.innerHTML;
    };
    const odeme = { entryId: "e", accountName: "A", refNo: "", note: "", date: "2026-10-08", amount: 5, expenseCode: "other", returnDue: 0 };
    const kapali = await ciz([{ ...odeme, code: "customer", reason: "Müşteri carisi" }]);
    assert.match(kapali, /data-expense-none>Karşılığı buradan yazılabilecek ödeme yok; her ödemenin nedeni aşağıda\.</);
    assert.ok(kapali.indexOf("data-expense-none") < kapali.indexOf("data-expense-blocked"));
    assert.doesNotMatch(await ciz([odeme, { ...odeme, entryId: "f", code: "customer", reason: "Müşteri carisi" }]), /data-expense-none/);
  });

  it("T2-38: telefonda mali tablonun alt satırları sabitlenmez; yer varken ve geniş ekranda sabit kalır", () => {
    const parca = kes(kaynak("hof-report-center.js"), "  function fitTable() {", "  let fitQueued = false;");
    const serbest = (sinif, boy, en = 390) => {
      let son = null;
      const box = { matches: secici => secici.split(", ").includes(sinif), closest: () => cerceve, nextElementSibling: null, getBoundingClientRect: () => ({ top: 0 }), style: {}, clientHeight: boy, querySelector: () => ({ offsetHeight: 120 }), classList: { toggle: (ad, acik) => { son = [ad, acik]; }, remove: ad => { son = [ad, false]; } } };
      const cerceve = { getClientRects: () => [1], getBoundingClientRect: () => ({ bottom: boy }), scrollTop: 0 };
      vm.runInNewContext(`${parca}\nfitTable();`, { root: () => ({ querySelector: () => box }), window: { innerHeight: boy, innerWidth: en }, getComputedStyle: () => ({ paddingBottom: "0" }) });
      return son;
    };
    assert.deepEqual([serbest(".is-mali", 200), serbest(".is-mali", 600), serbest(".is-baska", 200)], [["is-foot-free", true], ["is-foot-free", false], null]);
    assert.deepEqual(serbest(".is-mali", 200, 1366), ["is-foot-free", false], "1366 genişlikte toplam hep görünür");
  });

  /** Raporlar penceresinin gerçek kodu; istekler elle bitirilir. */
  async function raporlar({ agir = false, mizan = false } = {}) {
    const istek = [];
    const olay = {};
    const host = dugum();
    const depo = new Map();
    const HOF = {
      esc: value => String(value ?? ""), can: () => true, toast() {}, toastError: error => { throw error; }, formatMoney: para, formatDate: String, fullDate: value => /^\d{4}-\d\d-\d\d$/.test(value), outputButton: () => "", keepsBar: () => false,
      swapKeeping: (node, html) => { node.innerHTML = html; }, whenReady: is => is(), refresher: is => Object.assign(() => is(), { now: () => is() }), on: (ad, is) => { olay[ad] = is; }, onLedger: (kinds, is) => { olay.defter = is; }, emit() {},
      api: url => (url.endsWith("/report-center") ? Promise.resolve({ reports: ["r", ...(mizan ? ["buyuk-defter"] : [])].map(id => ({ id, title: id, group: "Kasa", description: "", params: id === "r" ? ["range"] : ["range", "glAccount"], preset: "thisYear", agir })) }) : new Promise(resolve => {
        const sorgu = new URL(url, "http://x").searchParams;
        const rowLinks = mizan ? [{ tur: "buyuk-defter", hesap: "120", from: sorgu.get("from"), to: sorgu.get("to") }] : undefined;
        istek.push({ url, bitir: () => { resolve({ id: "r", title: "R", headers: ["A"], types: [""], rows: [["x"]], rowLinks, total: 1, summary: [] }); return bekle(); } });
      })),
      overview: { openReports: (_sekme, { report }) => HOF.reportCenter.mount(host, report) },
    };
    const localStorage = { getItem: ad => depo.get(ad) ?? null, setItem: (ad, deger) => depo.set(ad, deger) };
    const document = { createElement: () => dugum(), addEventListener() {}, body: dugum() };
    vm.runInNewContext(kaynak("hof-report-center.js"), { window: { HOF, addEventListener() {}, innerHeight: 800 }, HOF, document, localStorage, performance, console, Intl, Date, URLSearchParams, setTimeout, clearTimeout, requestAnimationFrame: is => is(), matchMedia: () => ({ matches: false }), getComputedStyle: () => ({}) }, { filename: "hof-report-center.js" });
    await HOF.reportCenter.mount(host, "r");
    await bekle();
    const main = host.querySelector("[data-rc]").querySelector("[data-rc-main]");
    const kutu = ad => main.querySelector(`[data-param="${ad}"]`);
    const onIzle = (from, to) => {
      kutu("from").value = from;
      kutu("to").value = to;
      const dugme = dugum({ hasAttribute: ad => ad === "data-rc-run" });
      host.dinler.click({ target: { closest: secici => (secici === "button, a" ? dugme : null) } });
    };
    /** Düğmeye basar, çıkan isteği bitirir; dönüş: isteğin süzgeci, Başlangıç kutusu, yanık dönem düğmesi. */
    const bas = async dataset => {
      host.dinler.click({ preventDefault() {}, target: { closest: secici => (secici === "button, a" ? dugum({ dataset }) : null) } });
      await bekle();
      await istek.at(-1).bitir();
      const html = host.querySelector("[data-rc]").querySelector("[data-rc-main]").innerHTML;
      const sorgu = new URL(istek.at(-1).url, "http://x");
      return [sorgu.pathname.split("/").at(-1), sorgu.searchParams.get("preset") || "", /data-param="from" value="([^"]*)"/.exec(html)?.[1], /is-on"[^>]*data-preset="(\w+)"/.exec(html)?.[1] || ""];
    };
    return { istek, olay, onIzle, bas, hatirlanan: () => JSON.parse(depo.get("hof.rc.range.v1") || "{}").r };
  }

  // Hangi yanlış kod geçerdi?: aralığı olduğu gibi yazan → Başlangıç "1976-01-01" (2.3.0 İz 5.2: 1976 görünmez); her zaman Tüm Zamanlar açan → Bu Yıl'dan açılan satır.
  it("Mizan satırının Büyük Defter düğmesi dönemi taşır: Tüm Zamanlar'da Başlangıç boş ve düğme yanık; Bu Yıl'da yılın başı yazar", async () => {
    const yil = await raporlar({ mizan: true });
    await yil.istek[0].bitir();
    const basi = new URL(yil.istek[0].url, "http://x").searchParams.get("from");
    assert.match(basi, /^20\d\d-01-01$/);
    assert.deepEqual(await yil.bas({ rcLink: "0" }), ["buyuk-defter", "", basi, ""]);
    const hepsi = await raporlar({ mizan: true });
    await hepsi.istek[0].bitir();
    assert.deepEqual(await hepsi.bas({ preset: "all" }), ["r", "all", "", "all"], "ön koşul: Mizan Tüm Zamanlar'da");
    assert.deepEqual(await hepsi.bas({ rcLink: "0" }), ["buyuk-defter", "all", "", "all"]);
  });

  it("T2-77: değişmemiş tarihle Ön İzle dönem düğmesini söndürmez; değişen tarih söndürür", async () => {
    const r = await raporlar();
    await r.istek[0].bitir();
    const sorgu = new URL(r.istek[0].url, "http://x").searchParams;
    r.onIzle(sorgu.get("from"), sorgu.get("to"));
    assert.equal(r.istek.length, 2, "istek yine gider (yeni sayılar)");
    assert.equal(r.hatirlanan(), undefined, "özel aralık hatırlanmaz: Bu Yıl durur");
    await r.istek[1].bitir();
    r.onIzle("2026-02-01", "2026-02-28");
    assert.deepEqual(r.hatirlanan(), { from: "2026-02-01", to: "2026-02-28" });
  });
  it("T2-77: ilk sonuç beklenirken gelen kayıt sonuçtan sonra bir kez daha okutur; önceden gelen okutmaz", async () => {
    const r = await raporlar();
    r.olay["ledger:changed"]({ kinds: ["cash"] });
    r.olay.defter({ local: true });
    assert.equal(r.istek.length, 1, "ekranda sonuç yokken canlı yenileme yok");
    await r.istek[0].bitir();
    assert.equal(r.istek.length, 2, "sonuç eskiydi");
    await r.istek[1].bitir();
    assert.equal(r.istek.length, 2, "bir kez");
    const temiz = await raporlar();
    await temiz.istek[0].bitir();
    assert.equal(temiz.istek.length, 1);
    const agir = await raporlar({ agir: true });
    agir.olay["ledger:changed"]({ kinds: ["cash"] });
    await agir.istek[0].bitir();
    assert.equal(agir.istek.length, 1, "ağır rapor kendiliğinden yeniden hesaplanmaz");
  });
});
