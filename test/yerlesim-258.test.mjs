// 2.5.8 gorunum-ekran-2 (S-258-38 = A) — Yerleşim küçükleri: yalnız davranışı (sıra, yer, seçili yazı, görünürlük, tazelenme) olan satırlar. Ölçü ve görüntü burada GÖRÜLMEZ: test/e2e/senaryo-yerlesim-258.mjs.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ?: Kaydet ve Gönder'i hesap gelene dek herkesten saklayan → e-Belge kullanan firmada açılışta vardır · yalnız e-Fatura işaretine bakan → e-SMM makbuzu ·
// geçmişi her ekran değişiminde sona taşıyan (odak düşer, sonsuz taşınma) → ikinci geçişte taşıma yok · yalnız geçmişi taşıyan → Belgeler onun hemen üstünde · cümleyi iki yerde bırakan → giriş
// paragrafında yok · öbür sekmede her şeyi baştan okuyan → rapor ekranında ve başka kart açıkken istek yok · kayıt daha sürerken okuyan → "eklendi" haberinde istek yok.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { boot, must } from "./banka-210-ortak.mjs";
import { bekle, telefonAc } from "./fixtures/mobil-sahte-telefon.mjs";
import { W, kisi } from "./fixtures/yetki-258-ortak.mjs";

const kaynak = dosya => readFileSync(new URL(`../client/assets/${dosya}`, import.meta.url), "utf8").replaceAll("\r\n", "\n"); // ders 27
/** Kaynaktaki iki yazı arası (ikincisi dahil). */
const dilim = (dosya, bas, son) => {
  const metin = kaynak(dosya);
  const at = metin.indexOf(bas);
  const end = metin.indexOf(son, at);
  assert.ok(at >= 0 && end > at, `${dosya}: ${bas} bulunamadı`);
  return metin.slice(at, end + son.length);
};
const calistir = (kod, adlar, ortam = {}) => vm.runInNewContext(`(() => { ${kod}\nreturn { ${adlar} }; })()`, ortam);
const esc = value => String(value ?? "").replace(/[&<>"]/g, harf => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[harf]);
const para = value => `₺${Number(value).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}`;
const uyu = ms => new Promise(tamam => setTimeout(tamam, ms));

describe("T1-36 — Kaydet ve Gönder, belge türü hesaplanmadan (meta ve hesap gerçek sunucudan)", () => {
  let side;
  let api;
  let cari;
  before(async () => {
    side = await boot({ edocEnabled: true, esmmEnabled: true });
    api = side.api;
    cari = (await must("cari", api.post(`${W}/accounts`, { name: "Ayşe Demir", type: "customer" }))).id;
  });
  after(() => side.server.close());

  const dugmeler = (meta, form) => {
    const { formActions } = calistir(dilim("hof-invoices.js", "  const formActions = form => ", "\n  const draftUploadFor = form => ") + dilim("hof-invoices.js", "Boolean(meta?.settings?.draftUpload)", ";\n"), "formActions", { meta, edoc: () => meta?.edocEnabled === true, esc, ISSUE_LABELS: { sale: "Faturayı Kaydet", smm: "Makbuzu Kaydet" } });
    return [...formActions(form).matchAll(/data-act="([\w-]+)"/g)].map(([, ad]) => ad).slice(1);
  };
  const GONDER = ["save-draft", "issue-later", "issue-now"];
  const KAYDET = ["save-draft", "issue"];
  const oku = async ayar => {
    await must("ayar", api.put(`${W}/invoices/settings`, ayar));
    const meta = await must("meta", api.get(`${W}/invoices/meta`));
    const tur = async kind => (await must("hesap", api.post(`${W}/invoices/calc`, { kind, accountId: cari, issueDate: meta.today, lines: [{ name: "Hizmet", qty: "1", unitPrice: "100", vatRate: 20 }] }))).profile;
    return { meta, tur };
  };
  /** Form açılırken (hesap yok) ve hesap geldikten sonra. */
  const yuru = async (ayar, kind) => {
    const { meta, tur } = await oku(ayar);
    const profile = await tur(kind);
    return [dugmeler(meta, { kind, calc: null, profile: "" }), dugmeler(meta, { kind, calc: { profile }, profile })];
  };

  it("işareti olmayan firmada fatura ve makbuz baştan 'Kaydet'; düğme hesaptan sonra değişmez", async () => {
    const yok = { efatura: false, earsiv: false, esmm: false };
    assert.deepEqual(await yuru(yok, "sale"), [KAYDET, KAYDET]);
    assert.deepEqual(await yuru(yok, "smm"), [KAYDET, KAYDET]);
  });
  it("e-Belge kullanan firmada düğme açılışta vardır, hesabı beklemez", async () => {
    const var_ = { efatura: true, earsiv: true, esmm: true };
    assert.deepEqual(await yuru(var_, "sale"), [GONDER, GONDER]);
    assert.deepEqual(await yuru(var_, "smm"), [GONDER, GONDER]);
  });
  it("e-Fatura işareti makbuzu, e-SMM işareti faturayı açmaz", async () => {
    assert.deepEqual(await yuru({ efatura: true, earsiv: true, esmm: false }, "smm"), [KAYDET, KAYDET]);
    assert.deepEqual(await yuru({ efatura: false, earsiv: false, esmm: true }, "sale"), [KAYDET, KAYDET]);
  });
  it("yalnız e-Fatura işaretli firmada düğme açılışta vardır (mükellef cariye gönderilebilir); gönderilebilecek belge hiçbir zaman baştan gizlenmez", async () => {
    const { meta } = await oku({ efatura: true, earsiv: false, esmm: false });
    for (const kind of ["sale", "purchase_return"]) assert.deepEqual(dugmeler(meta, { kind, calc: null, profile: "" }), GONDER, kind);
    assert.deepEqual(dugmeler(meta, { kind: "sale", calc: { profile: "TICARIFATURA" }, profile: "" }), GONDER);
    // SINIR: mükellef olmayan caride tür ancak hesapla belli olur (KAGIT); düğme o ana dek görünür.
    assert.deepEqual(dugmeler(meta, { kind: "sale", calc: { profile: "KAGIT" }, profile: "" }), KAYDET);
  });
  it("hesap hata verirse: kayıtlı e-Belge taslağında düğme kalır; karşı tarafın belgesinde hiç olmaz", async () => {
    const { meta } = await oku({ efatura: false, earsiv: false, esmm: false });
    assert.deepEqual(dugmeler(meta, { kind: "sale", calc: null, profile: "EARSIVFATURA" }), GONDER, "bilinen tür tahminden önce gelir");
    assert.deepEqual(dugmeler(meta, { kind: "purchase", calc: null, profile: "" }), KAYDET);
  });
});

describe("T3-64 — Tahsilat Ekle'de borç cümlesi tutar kutusunun altında (formu çizen gerçek kod)", () => {
  const CUMLE = "Müşterinin borcu ₺300,00, ₺100,00'yi Mahsup Et ile bu faturadan düşebilirsiniz.";
  function ac(doc) {
    let pencere = null;
    let giris = null;
    const HOF = { requestId: () => "r", can: () => false, methodField: () => ({ name: "method", label: "Ödeme Yolu" }), formModal: form => (pencere = form), accounts: { syncEntryHelp: (dialog, yon, yaz) => (giris = yaz("Kayıt cariye ve Kasa'ya yazılır.")) } };
    const ortam = { HOF, money: para, amountText: para, sideOf: kind => (kind === "purchase" ? "purchase" : "sale"), docTitle: () => "Satış Faturası", todayIso: () => "2026-03-01", setTimeout };
    const { payForm } = calistir(dilim("hof-invoices.js", "  const planNote = doc => ", "\n  // Mahsup Et (v2.0.17)"), "payForm", ortam);
    payForm({ id: "f1", open: 400, kind: "sale", displayNo: "A1", ...doc });
    pencere.onOpen({ querySelector: () => null });
    const core = { esc, isoDate: () => "", todayIso: () => "2026-03-01" };
    vm.runInNewContext(dilim("hof-core.js", "  HOF.fieldHtml = field => {", "\n  };"), { HOF: core });
    const kutu = core.fieldHtml(pencere.fields.find(field => field.name === "amount"));
    return { giris: [pencere.intro, giris], alt: />\s*<small>([^<]*)<\/small><\/label>$/.exec(kutu)?.[1] ?? "", kutu };
  }
  it("cümle aynen, kutunun altında; üstteki paragrafta (açılışta ve yol değişince) yok", () => {
    const { giris, alt, kutu } = ac({ payHint: { balance: 300, offset: 100 } });
    assert.equal(alt, CUMLE);
    assert.ok(kutu.indexOf('name="amount"') < kutu.indexOf("<small>"), "cümle kutudan sonra");
    for (const yazi of giris) {
      assert.doesNotMatch(yazi, /Müşterinin borcu/);
      assert.match(yazi, /^Açık tutar ₺400,00\..*açık borcuna gider\)\.$/);
    }
  });
  it("borç yok ve mahsup yok hâlleri; ipucu yoksa kutunun altı boş", () => {
    assert.equal(ac({ payHint: { balance: 0, offset: 400 } }).alt, "Müşterinin borcu yok, ₺400,00'yi Mahsup Et ile bu faturadan düşebilirsiniz.");
    assert.equal(ac({ payHint: { balance: 250, offset: 0 } }).alt, "Müşterinin borcu ₺250,00.");
    for (const doc of [{ payHint: null }, { kind: "purchase" }]) assert.doesNotMatch(ac(doc).kutu, /<small>/);
  });
});

describe("T1-37 — Hangi Taksite: seçilenin tam yazısı kapalı kutudan da okunur (hof-plans.js'nin tamamı)", () => {
  it("nedeni yazan taksit seçiliyken ipucu tam metni taşır, seçim değişince değişir", () => {
    let form = null;
    const HOF = { esc, formatMoney: para, formatDate: String, can: () => true, listGate: () => ({}), requestId: () => "r", methodField: value => ({ name: "method", value }), payMethods: () => [], whenReady() {}, on() {}, normalize: String, el: () => ({}), formModal: options => (form = options) };
    const window = { HOF, addEventListener() {} };
    vm.runInNewContext(kaynak("hof-plans.js"), { window, document: { addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, console, Intl, setTimeout, clearTimeout, URLSearchParams });
    const taksit = (no, fark) => ({ id: `t${no}`, no, dueDate: `2026-0${no}-15`, amount: 300, paid: 0, returned: 0, remaining: 300, ownRemaining: 300, ...fark });
    const plan = { id: "k1", name: "Kart", totals: { total: 600, paid: 0, remaining: 400, ownRemaining: 600 }, items: [taksit(1, { remaining: 100, returned: 200 }), taksit(2)], ownNext: { id: "t1", no: 1, remaining: 300, days: 0 } };
    const kutu = secili => {
      HOF.plans.collect(plan, plan.items.find(row => row.id === secili) || null);
      const alan = form.fields.find(field => field.name === "itemId");
      const dinle = [];
      const select = { value: alan.value, title: "", addEventListener: (tur, fn) => tur === "change" && dinle.push(fn), get selectedOptions() { return alan.options.filter(option => option.value === select.value).map(option => ({ textContent: option.label })); } };
      form.onOpen({ querySelector: secici => (secici === 'select[name="itemId"]' ? select : null) });
      return { select, sec: value => { select.value = value; dinle.forEach(fn => fn()); } };
    };
    const { select, sec } = kutu("t1");
    const NEDENLI = "1. taksit · 2026-01-15 · kalan ₺300,00 (₺200,00 kadarı iade / değersiz ile kapalı görünüyor)";
    assert.equal(select.title, NEDENLI, "açılışta");
    sec("t2");
    assert.equal(select.title, "2. taksit · 2026-02-15 · kalan ₺300,00");
    sec("t1");
    assert.equal(select.title, NEDENLI);
    assert.equal(kutu("").select.title, "En Eski Açık Taksite (önerilen)");
    // Ödeme / İade formunda bu kutu yoktur; form yine açılır.
    HOF.plans.collect(plan, null);
    assert.doesNotThrow(() => form.onOpen({ querySelector: () => null }));
  });
});

describe("T3-50 / T4-31 — satırsız sayfadan dönünce kart alanları Belgeler'in üstünde kalır", () => {
  /** Kartın paneli: yalnız kardeş sırası. React'in işi tarayıcıda okunduğu gibi: ilk çocuk (başlık ya da boş yazı) yerinde ad değiştirir; alanlar ve düğmeler kaldırılır, yeniden çizince SONA eklenir. */
  function kur({ isaretli = [] } = {}) {
    const tasinan = [];
    class Dugum {
      constructor(ad) { Object.assign(this, { ad, cocuk: [], parentNode: null, dataset: {}, hidden: false, innerHTML: "" }); }
      kopar() { if (this.parentNode) this.parentNode.cocuk.splice(this.parentNode.cocuk.indexOf(this), 1); this.parentNode = null; }
      insertBefore(node, once) {
        if (node.parentNode) tasinan.push(node.ad);
        node.kopar();
        this.cocuk.splice(once ? this.cocuk.indexOf(once) : this.cocuk.length, 0, node);
        node.parentNode = this;
      }
      appendChild(node) { this.insertBefore(node, null); }
      get previousElementSibling() { return this.parentNode?.cocuk[this.parentNode.cocuk.indexOf(this) - 1] || null; }
      get nextSibling() { return this.parentNode?.cocuk[this.parentNode.cocuk.indexOf(this) + 1] || null; }
      after(node) { node.kopar(); this.parentNode.cocuk.splice(this.parentNode.cocuk.indexOf(this) + 1, 0, node); node.parentNode = this.parentNode; }
      before(node) { this.parentNode.insertBefore(node, this); }
      remove() { this.kopar(); }
      compareDocumentPosition(node) { const liste = this.parentNode.cocuk; return liste.indexOf(node) > liste.indexOf(this) ? 4 : 2; }
      querySelector(secici) { return this.cocuk.find(node => `.${node.ad}` === secici.replace(":scope ", "") || `#${node.ad}` === secici) || null; }
      addEventListener() {}
      setAttribute() {}
    }
    const panel = new Dugum("detail-panel");
    panel.appendChild(new Dugum("empty-state"));
    const react = secili => {
      panel.cocuk.find(node => ["detail-header", "empty-state"].includes(node.ad)).ad = secili ? "detail-header" : "empty-state";
      for (const ad of ["dynamic-detail-grid", "detail-actions"]) {
        panel.querySelector(`.${ad}`)?.kopar();
        if (secili) panel.appendChild(new Dugum(ad));
      }
    };
    let anahtar = "";
    const HOF = {
      detailPanel: () => panel, selectedCase: () => (panel.querySelector(".detail-header") ? { key: anahtar, panel } : null), el: (_, oz) => { const dugum = new Dugum(oz.id || oz.class); if (oz["data-key"]) dugum.dataset.key = oz["data-key"]; return dugum; }, data: { rows: isaretli.map(key => ({ __hofKey: key, __hofFlag: "Tarih okunamadı" })) }, esc, home: null, can: () => true, modules: {},
      api: async () => ({ items: [] }),
    };
    const document = { getElementById: id => panel.querySelector(`#${id}`) };
    const ortam = { HOF, document, Node: { DOCUMENT_POSITION_FOLLOWING: 4 }, esc, caseUrl: String, onClick() {}, wireDrop() {}, labelWhatsApp() {} };
    const kart = calistir(`let activityKey = "", activityRequest = 0, activityExpanded = false, activityItems; const ACTIVITY_SHOWN = 3;\n${dilim("hof-workspace.js", "  async function renderActivity() {", "\n  }\n")}\n${dilim("hof-workspace.js", "  function installDetailActions() {", "\n  }\n")}`, "renderActivity, installDetailActions", ortam);
    const belgeler = calistir(dilim("hof-documents.js", "  function section() {", "\n  }\n"), "section", ortam);
    const uyari = calistir(dilim("hof-chips.js", "  function flagBox(selected) {", "\n  }\n"), "flagBox", ortam);
    /** Ekran her değiştiğinde çalışan işler (HOF.onDom), sıra oturana dek; oturmazsa (birbirini taşıyan iki iş) test düşer. */
    const ciz = () => {
      for (let tur = 0; tur < 6; tur += 1) {
        const once = panel.cocuk.map(node => node.ad).join();
        if (HOF.selectedCase()) uyari.flagBox(HOF.selectedCase());
        belgeler.section();
        kart.installDetailActions();
        kart.renderActivity();
        if (once === panel.cocuk.map(node => node.ad).join()) return;
      }
      assert.fail("kartın bölümleri birbirini taşıyıp duruyor");
    };
    return {
      tasinan, sira: () => panel.cocuk.map(node => node.ad), bul: ad => panel.querySelector(`.${ad}`),
      sec: key => { const ayni = Boolean(anahtar) && panel.querySelector(".detail-header"); anahtar = key; if (!ayni) react(true); ciz(); },
      bosSayfa: () => { react(false); ciz(); },
    };
  }
  const DOGRU = ["detail-header", "hof-case-actions", "dynamic-detail-grid", "detail-actions", "hof-documents", "hof-activity"];
  it("kayıt → satırsız sayfa → kayıt: sıra ilk açılıştakiyle aynı; iki kez de", () => {
    const e = kur();
    e.sec("2026/1");
    assert.deepEqual(e.sira(), DOGRU, "ön koşul: ilk açılış");
    for (const key of ["2026/1", "2026/2"]) {
      e.bosSayfa();
      e.sec(key);
      assert.deepEqual(e.sira(), DOGRU);
    }
  });
  it("içeri almada işaretlenen kayıtta sarı uyarı kutusu da yerine döner: başlığın altında, alanların hemen üstünde", () => {
    const e = kur({ isaretli: ["2026/1"] });
    e.sec("2026/1");
    const ilk = e.sira();
    assert.equal(ilk.indexOf("hof-flag-box") + 1, ilk.indexOf("dynamic-detail-grid"), "ön koşul: ilk açılış");
    e.bosSayfa();
    e.sec("2026/1");
    assert.deepEqual(e.sira(), ilk);
    const kutu = e.bul("hof-flag-box");
    e.sec("2026/1");
    assert.ok(e.bul("hof-flag-box") === kutu, "yerindeki kutu her çizimde yeniden kurulmaz (düğmesindeki odak düşer)");
    e.sec("2026/2");
    assert.deepEqual(e.sira(), DOGRU, "işaretsiz kayıtta kutu yok");
  });
  it("kayıttan kayda geçişte hiçbir bölüm yerinden oynamaz (taşınan bölüm odağı düşürür)", () => {
    const e = kur();
    e.sec("2026/1");
    e.tasinan.length = 0;
    e.sec("2026/2");
    e.sec("2026/3");
    assert.deepEqual(e.tasinan, []);
  });
});

describe("T2-65 — telefon (client/mobil'in gerçek kodu, gerçek sunucu)", () => {
  let side;
  let api;
  let tel;
  let ayse;
  let veli;
  let sahaId;
  const ANAHTAR = "destekofis-mobil-bekleyen";
  const yazilan = [];
  const depo = { getItem: key => (key === ANAHTAR ? yazilan.at(-1)?.newValue ?? null : null), setItem: (key, newValue) => key === ANAHTAR && yazilan.push({ key, oldValue: yazilan.at(-1)?.newValue ?? null, newValue }) };
  const tl = n => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(n);
  const borc = (id, amount) => must("masaüstünde borç", api.post(`${W}/accounts/${id}/entries`, { kind: "debt", amount }));
  const satirTutari = id => tel.satirlar().find(satir => satir.id === id)?.tutar;
  const kutular = companies => must("şirket kutusu", api.put(`/api/companies/access/${sahaId}`, { companies }));
  /** Öbür sekmenin haberi: tarayıcı "storage" olayını yalnız yazan sekmenin DIŞINDAKİLERE verir. Olaylar gerçek bir kayıttan alınır. */
  const haber = olay => { for (const is of tel.pencere.dinleyen.storage || []) is(olay); };
  let ekleme;
  let dusme;

  before(async () => {
    side = await boot({});
    api = side.api;
    ayse = (await must("cari", api.post(`${W}/accounts`, { name: "Ayşe Demir", type: "customer" }))).id;
    veli = (await must("cari", api.post(`${W}/accounts`, { name: "Veli Er", type: "customer" }))).id;
    await borc(ayse, "1000");
    await borc(veli, "500");
    sahaId = (await kisi(side.server, api, "saha", "muhasebe")).id;
    tel = await telefonAc(side.server.base, { username: "saha", password: "Personel-2026!", depo });
  });
  after(() => side.server.close());

  it("öbür sekmede kayıt bitince listede yalnız o satır yeni bakiyeyle okunur", async () => {
    await tel.git("accounts");
    await tel.kart(ayse);
    await tel.kaydet("Tahsilat Gir", { amount: "250" });
    await bekle("kayıt bitti", () => yazilan.length === 2);
    [ekleme, dusme] = yazilan;
    assert.deepEqual([JSON.parse(ekleme.newValue).length, JSON.parse(dusme.newValue).length], [1, 0], "ön koşul: önce eklenir, bitince düşer");
    await tel.git("accounts");
    assert.equal(satirTutari(ayse), tl(750));
    await borc(ayse, "50");
    tel.istekler.length = 0;
    haber(ekleme);
    await uyu(60);
    assert.deepEqual([tel.istekler, satirTutari(ayse)], [[], tl(750)], "kayıt daha sürüyor: okunmaz");
    haber({ ...dusme, key: "baska" });
    haber({ key: null, oldValue: null, newValue: null });
    haber({ ...dusme, oldValue: dusme.oldValue.replace(/"company":"[^"]*"/, '"company":"002"') });
    await uyu(60);
    assert.deepEqual(tel.istekler, [], "başka anahtar, silinen depo, başka şirketin kaydı");
    haber(dusme);
    await bekle("satır yenilendi", () => satirTutari(ayse) === tl(800), 3000);
    assert.deepEqual(tel.istekler.map(yol => yol.replace(/\?.*/, "")), [`/api/mobil/accounts/${ayse}`], "liste baştan okunmaz");
  });

  it("açık kart yenilenir, üstünde yazılmakta olan form silinmez; başka kart açıkken yalnız dönüşte satırı tazelenir", async () => {
    await tel.kart(ayse);
    tel.dokun(await bekle("düğme", () => tel.belge.querySelectorAll("[data-yazma]").find(o => o.textContent === "Ödeme Gir")));
    const form = await bekle("form", () => tel.belge.querySelector(".yz-sheet"));
    form.elements.amount.value = "12,34";
    await borc(ayse, "100");
    haber(dusme);
    await bekle("kart yeni bakiyeyle", () => tel.kartTutari() === tl(900), 3000);
    assert.ok(tel.belge.querySelector(".yz-sheet") === form && form.elements.amount.value === "12,34", "yazılan tutar yerinde");
    tel.dokun('[data-yz="close"]');
    // Bağlantı kopukken gelen haber okunmuş kartı silmez (kopma ve sunucu hatası); kart yoksa, yani silinmişse, durum yazılır.
    const ekran = tel.icerik();
    for (const yanit of [() => { throw new TypeError("fetch failed"); }, () => [500, { ok: false, error: "Beklenmeyen hata" }]]) {
      tel.ag.yanit = yanit;
      tel.istekler.length = 0;
      haber(dusme);
      await bekle("kart yeniden istendi", () => tel.istekler.length > 0, 3000);
      await uyu(60);
      assert.deepEqual([tel.kartTutari(), tel.icerik()], [tl(900), ekran]);
    }
    tel.ag.yanit = () => [404, { ok: false, error: "Cari bulunamadı" }];
    haber(dusme);
    await bekle("silinen kart", () => /Cari bulunamadı/.test(tel.icerik()), 3000);
    tel.ag.yanit = null;
    await tel.git("accounts");
    await tel.kart(veli);
    await borc(ayse, "1");
    tel.istekler.length = 0;
    haber(dusme);
    await uyu(60);
    assert.deepEqual([tel.istekler, tel.kartTutari()], [[], tl(500)], "açık kart Veli Er'in");
    tel.dokun('[data-action="back"]');
    await bekle("dönüşte satır", () => satirTutari(ayse) === tl(901), 3000);
  });

  it("Genel Bakış'ta toplamlar yeniden okunur; rapor ekranında yazılan süzgece dokunulmaz; çıkış yapılmışsa istek yok", async () => {
    await tel.git("home");
    tel.istekler.length = 0;
    haber(dusme);
    await bekle("toplamlar", () => tel.istekler.some(yol => /\/mobil\/cash/.test(yol)), 3000);
    await tel.bitti();
    await tel.git("money");
    await tel.bitti();
    tel.istekler.length = 0;
    haber(dusme);
    await bekle("Kasa ve Banka", () => tel.istekler.length > 0, 3000);
    await tel.bitti();
    await tel.git("reports");
    const ekran = tel.icerik();
    tel.istekler.length = 0;
    haber(dusme);
    await uyu(60);
    assert.deepEqual([tel.istekler, tel.icerik()], [[], ekran]);
    yazilan.push(ekleme);
    tel.dokun('.topbar [data-action="logout"]');
    await bekle("giriş ekranı", () => !tel.$("login").classList.contains("hidden"));
    tel.istekler.length = 0;
    assert.ok(tel.$("yz-pending"), "ön koşul: bekleyen kayıt çubuğu");
    yazilan.push(dusme);
    haber(dusme);
    await uyu(60);
    assert.deepEqual([tel.istekler, Boolean(tel.$("yz-pending"))], [[], false], "istek yok; biten kaydın çubuğu kalkar");
  });

  it("boş kutu: şirketi kalmayan hesapta şirket seçimi görünmez, şirket verilince geri gelir", async () => {
    if (tel.$("app").classList.contains("hidden")) await tel.gir();
    const gizli = () => tel.$("company").classList.contains("hidden");
    const secenek = () => tel.$("company").querySelectorAll("option").length;
    assert.deepEqual([gizli(), secenek()], [false, 1]);
    const sirket = tel.$("company").value;
    await kutular([]);
    tel.dokun('.topbar [data-action="logout"]');
    await bekle("giriş ekranı", () => !tel.$("login").classList.contains("hidden"));
    tel.$("password").value = "Personel-2026!";
    tel.$("login-form").olay("submit");
    await bekle("şirketsiz ekran", () => /Yetkili olduğunuz şirket yok/.test(tel.icerik()), 5000);
    assert.deepEqual([gizli(), secenek()], [true, 0]);
    await kutular([sirket]);
    tel.dokun('.topbar [data-action="refresh"]');
    await bekle("şirket geldi", () => secenek() === 1, 5000);
    await tel.bitti();
    assert.equal(gizli(), false);
  });
});
