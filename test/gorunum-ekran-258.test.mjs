// 2.5.8 gorunum-ekran-1 (S-258-38 = A) — Ekran küçükleri: arama, görev, bildirim, sayfa.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ?: "Kaydım Nerede"yi yetkiye, sayfaya ve gizli sekmeye bakmadan genişleten (ad sızar): aynı numaralı iki kişi, silinmiş kayıt, gizli sekme ve başka
// şirket ayrı ayrı aranır · sayfa sayısını yalnız eksilten: düzeltmeyle görünür sekmeye geçen satır yeniden sayılır · ETTN'yi aramadan tümden çıkaran: tam ETTN belgeyi bulur · görevin adını
// numaraya bakıp yazan: aynı numara başka kişideyken numara kalır · zili yalnız geciktiren: görev okunmadan önce ve sonra sayı okunur · çift tıklamada pencereyi hiç kapatmayan: tek basış kapatır.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { boot, must } from "./banka-210-ortak.mjs";
import { W, kisi, sirketten, tabloYukle } from "./fixtures/yetki-258-ortak.mjs";

const kaynak = dosya => readFileSync(new URL(`../client/assets/${dosya}`, import.meta.url), "utf8").replaceAll("\r\n", "\n"); // Windows kopyasında satır sonu CRLF (ders 27)
/** Kaynaktaki iki yazı arası (ikincisi dahil). */
const dilim = (dosya, bas, son) => {
  const metin = kaynak(dosya);
  const at = metin.indexOf(bas);
  const end = metin.indexOf(son, at);
  assert.ok(at >= 0 && end > at, `${dosya}: ${bas} bulunamadı`);
  return metin.slice(at, end + son.length);
};
const calistir = (kod, adlar, ortam = {}) => vm.runInNewContext(`(() => { ${kod}\nreturn { ${adlar} }; })()`, ortam);
const fold = value => String(value ?? "").toLocaleLowerCase("tr-TR").replace(/[ıi̇]/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ç/g, "c").replace(/ö/g, "o").replace(/ü/g, "u").replace(/[^a-z0-9]+/g, " ").trim();
const duz = deger => JSON.parse(JSON.stringify(deger)); // vm'in nesnesi: kalıbı başka
const nefes = (kez = 30) => Array.from({ length: kez }).reduce(onceki => onceki.then(() => new Promise(resolve => setImmediate(resolve))), Promise.resolve());

describe("2.5.8 gorunum-ekran-1 — ekran (istemcinin gerçek kodu)", () => {
  it("T1-29: grup boşaltılıp aynı grup seçilince alt grubu geri gelir; başka grupta öbürünün alt grubu kalmaz; 'Yok' seçimi korunur", () => {
    const kutu = value => {
      const dinle = [];
      let html = "";
      const node = { value, disabled: false, options: [], addEventListener: (_, fn) => dinle.push(fn), sec: yeni => { node.value = yeni; dinle.forEach(fn => fn()); } };
      return Object.defineProperty(node, "innerHTML", { get: () => html, set: yeni => { html = yeni; node.options = [...yeni.matchAll(/<option value="([^"]*)"/g)].map(([, deger]) => ({ value: deger })); node.value = ""; } });
    };
    const kur = (groupId, subgroupId) => {
      const grup = kutu(groupId);
      const alt = kutu(subgroupId);
      const ad = { closest: () => ({ hidden: false }) };
      const dialog = { querySelector: secici => (secici.includes('select[name="groupId"]') ? grup : secici.includes('select[name="subgroupId"]') ? alt : ad) };
      const { wireGroupFields } = calistir(dilim("hof-plans.js", "  const wireGroupFields = ", "\n  };"), "wireGroupFields", { esc: String });
      wireGroupFields(dialog, [{ id: "g1", subgroups: [{ id: "a1", name: "Bir" }, { id: "a2", name: "İki" }] }, { id: "g2", subgroups: [{ id: "b1", name: "Üç" }] }]);
      return { grup, alt };
    };
    const { grup, alt } = kur("g1", "a2");
    assert.equal(alt.value, "a2", "ön koşul: kaydın alt grubu seçili");
    grup.sec("");
    assert.equal(alt.value, "");
    grup.sec("g1");
    assert.equal(alt.value, "a2", "aynı grup → alt grubu geri gelir");
    grup.sec("g2");
    assert.equal(alt.value, "", "öbür grubun alt grubu seçili gelmez");
    grup.sec("g1");
    assert.equal(alt.value, "a2");
    alt.sec("");
    grup.sec("");
    grup.sec("g1");
    assert.equal(alt.value, "", "kullanıcının '— Yok —' seçimi korunur");
  });

  it("T1-32: kart tutarı tablodaki yazısıyla gösterir; ham değer düğümde kalır (düzeltme penceresi, WhatsApp görseli); metin, telefon ve SATIŞ olduğu gibi", () => {
    const rows = [{ __hofKey: "1", __sheet: "Liste", TUTAR: "2500000", "ALINAN ÖDEME": "1250,5", SATIŞ: "2500000", TELEFON: "05321112233", TARİH: "01.03.2026", NOT: "3 adet" }];
    const HOF = { data: { rows, at: 1 }, columnOf: node => node.textContent, el: (_, { class: sinif }) => ({ sinif, textContent: "", remove() { this.hucre.shown = null; } }), selectedCase: () => ({ key: "1", panel: { querySelectorAll: () => hucreler } }) };
    const hucreler = Object.entries(rows[0]).filter(([ad]) => !ad.startsWith("__")).map(([ad, deger]) => {
      const hucre = { ad, shown: null, sinif: new Set(), classList: { toggle: (sinif, acik) => (acik ? hucre.sinif.add(sinif) : hucre.sinif.delete(sinif)) } };
      hucre.deger = { textContent: deger, after: node => { node.hucre = hucre; hucre.shown = node; } };
      hucre.querySelector = secici => (secici === ".detail-label" ? { textContent: ad } : secici === ".detail-value" ? hucre.deger : secici.includes("hof-money-text") ? hucre.shown : null);
      return hucre;
    });
    const rowFor = key => rows.find(row => row.__hofKey === key);
    const paylas = calistir(`${dilim("hof-doc-share.js", "/* MI2-DEGER-BASLA */", "/* MI2-DEGER-BITIS */")}\n${dilim("hof-doc-share.js", "  let turler = ", "\n  }")}`, "tabloYazisi", { HOF, Intl });
    HOF.docShare = { tabloYazisi: paylas.tabloYazisi };
    const { paintMoney } = calistir(dilim("hof-table.js", "  function paintMoney() {", "\n  }\n"), "paintMoney", { HOF, rowFor });
    const gorunen = () => Object.fromEntries(hucreler.map(hucre => [hucre.ad, [hucre.shown?.textContent ?? hucre.deger.textContent, hucre.sinif.has("hof-has-money")]]));
    paintMoney();
    const beklenen = { TUTAR: ["2.500.000,00", true], "ALINAN ÖDEME": ["1.250,50", true], SATIŞ: ["2500000", false], TELEFON: ["05321112233", false], TARİH: ["01.03.2026", false], NOT: ["3 adet", false] };
    assert.deepEqual(gorunen(), beklenen);
    assert.equal(hucreler[0].deger.textContent, "2500000", "React'in düğümü ham değeri taşır");
    // Değer değişince yazı da değişir, tutar olmayan yazıda kalkar; serbest sayfada dokunulmaz.
    hucreler[0].deger.textContent = "750";
    hucreler[1].deger.textContent = "ödenmedi";
    paintMoney();
    assert.deepEqual([gorunen().TUTAR, gorunen()["ALINAN ÖDEME"]], [["750,00", true], ["ödenmedi", false]]);
    HOF.free = { isActive: () => true };
    paintMoney();
    assert.deepEqual(gorunen().TUTAR, ["750", false]);
    assert.match(kaynak("hof-ui.css"), /\.dynamic-detail-grid > \.hof-has-money > \.detail-value:not\(\.hof-money-text\) \{\n  display: none;/, "ham düğüm ekranda gizli");
  });

  it("T1-32: kartta telefon aranan tutar hücresi ham değeriyle okunur (ham ve görünen yazı birleşince uydurma numara çıkardı)", () => {
    const okunan = [];
    const ham = { textContent: "5000000" };
    const target = { textContent: "CEPHE BEDELİ50000005.000.000,00", querySelector: secici => (secici === ".detail-value" ? ham : { textContent: "CEPHE BEDELİ" }) };
    const kod = dilim("hof-workspace.js", '    const label = HOF.columnOf(target.querySelector?.(".detail-label"));', "[0];");
    vm.runInNewContext(`(() => { ${kod} })()`, { target, header: "", HOF: { columnOf: node => node.textContent }, extractPhones: value => { okunan.push(value); return []; } });
    vm.runInNewContext(`(() => { ${kod} })()`, { target: { textContent: "0532 123 45 67" }, header: "Telefon", HOF: { columnOf: () => "" }, extractPhones: value => { okunan.push(value); return []; } });
    assert.deepEqual(okunan, ["5000000", "0532 123 45 67"]);
  });
  it("T1-33: doğrulanan özet kartı yoksa '0 özet kartı doğrulandı' yazılmaz; varsa sayısı yazılır", () => {
    const yazi = kart => {
      const ortam = { number: String, typesSummary: () => "", nice: String, LEVEL_TEXT: {}, verifiedCards: () => kart, analysis: { rowCount: 1, columnCount: 2, ms: 3, order: [], sector: { suggestion: "genel" }, quality: { score: 90 } } };
      return calistir(dilim("hof-insight.js", "    const s = analysis.sector;\n", "\n    };"), "details", ortam).details.ready;
    };
    assert.equal(yazi(0), "veri sağlığı %90 · arama hazır");
    assert.equal(yazi(3), "3 özet kartı doğrulandı · veri sağlığı %90 · arama hazır");
  });

  it("T1-36, T1-59: Görev Ata her yerde aynı form; kayda bağlama kutusu yalnız kaydın kartından açılınca işaretli gelir", async () => {
    const formlar = [];
    const istekler = [];
    const HOF = {
      can: () => true, selectedCase: () => ({ key: "2026/12", title: "2026/12 · Nil Er" }), data: { rows: [] }, tabOfKey: () => "Dosyalar", modules: {}, user: { id: "u1" }, toast() {},
      formModal: form => formlar.push(form), api: async (yol, { body }) => { istekler.push(body); return { id: "t1" }; },
    };
    const govde = dilim("hof-workspace.js", "    async task({", "\n    whatsapp() {").replace(/,\n {4}whatsapp\(\) \{$/, "");
    const actions = vm.runInNewContext(`({ ${govde} })`, { HOF, loadUsers: async () => {}, assigneeOptions: () => [], users: [], refreshBadges() {}, afterCaseChange() {} });
    const sag = [];
    vm.runInNewContext(dilim("hof-workspace.js", '      row.addEventListener("click", event => {\n        const action = event.target.closest("[data-case-action]")', "\n      });"), { row: { addEventListener: (_, fn) => sag.push(fn) }, actions });
    // Hızlı Arama ve + Yeni, Görevler penceresi, kayıt kartı.
    const palet = vm.runInNewContext(`[${/\{ group: "İşlem", create: \{ order: 100.*?run: \(\) => actions\.task\(\) \}/.exec(kaynak("hof-workspace.js"))[0]}]`, { actions });
    await palet[0].run();
    await actions.task({ onSaved() {} });
    sag[0]({ target: { closest: () => ({ dataset: { caseAction: "task" } }) } });
    await nefes(3);
    const kutular = formlar.map(form => form.fields.find(field => field.name === "linkCase"));
    assert.deepEqual(formlar.map(form => [form.title, form.submitLabel]), Array(3).fill(["Görev Ata", "Görevi Ata"]), "üçü de aynı iş");
    assert.deepEqual(kutular.map(kutu => kutu.value), [false, false, true]);
    assert.ok(kutular.every(kutu => kutu.label === 'Görevi "2026/12 · Nil Er" kaydına bağla'), "kutu üçünde de durur");
    await formlar[0].onSubmit({ title: "Ara", assigneeId: "u1", linkCase: false });
    await formlar[1].onSubmit({ title: "Ara", assigneeId: "u1", linkCase: true });
    assert.deepEqual(istekler.map(body => body.caseKey), ["", "2026/12"]);
  });

  it("T2-50: görevde Dosya No'nun yanında kişinin adı yazar; kayıt kesin değilse (numara iki kişide, sayfa silinmiş, başka sayfa) yalnız numara", () => {
    const satir = { __hofKey: "2026/12", __sheet: "Dosyalar", ad: "Nil Er" };
    const ic = { __hofKey: "satir:9", __sheet: "Dosyalar", ad: "Lale Uz" };
    const HOF = { datasetKey: "ana", data: { rows: [satir, ic] }, vocab: { record: "dosya" }, sessions: { pages: () => [{ key: "ana" }, { key: "rehber" }] }, plans: { recordLabel: row => (row === ic ? row.ad : `${row.__hofKey} · ${row.ad}`) } };
    const { taskRecord, recordsByKey } = calistir(`${dilim("hof-workspace.js", "  const taskRecord = ", "\n  };")}\n${dilim("hof-workspace.js", "  const recordsByKey = ", "\n  };")}`, "taskRecord, recordsByKey", { HOF, esc: String });
    const yaz = (task, tek = true) => taskRecord(task, recordsByKey(HOF.data.rows), tek).replace(/<[^>]*>/g, "");
    assert.equal(yaz({ caseKey: "2026/12" }), " · dosya 2026/12 Kayda Git", "sayfası yazılmamış eski görev: numara bugün başka kişinin olabilir");
    assert.equal(yaz({ caseKey: "2026/12", place: { session: "ana", tab: "Dosyalar", from: "Eski Liste" } }), " · dosya 2026/12 Kayda Git", "görevin sekmesi değişmiş: Kayda Git de sorar");
    assert.equal(yaz({ caseKey: "2026/12", place: { session: "ana", tab: "Dosyalar" } }), " · dosya 2026/12 · Nil Er Kayda Git");
    assert.equal(yaz({ caseKey: "satir:9" }), " · dosya Lale Uz Kayda Git");
    assert.equal(yaz({ caseKey: "2026/12" }, false), " · dosya 2026/12", "sayfası yazılmamış eski görev, iki sayfalı ofis");
    assert.equal(yaz({ caseKey: "2026/12", place: { session: "ana", deleted: true } }), " · dosya 2026/12 · sayfası silinmiş");
    assert.equal(yaz({ caseKey: "2026/12", place: { session: "ana", missing: true } }), " · dosya 2026/12");
    assert.equal(yaz({ caseKey: "2026/12", place: { session: "rehber", tab: "Rehber" } }), " · dosya 2026/12 Kayda Git", "öbür sayfadaki kişinin adı açık tablodan yazılmaz");
    HOF.data.rows.push({ ...satir, ad: "Mehmet Başka" });
    assert.equal(yaz({ caseKey: "2026/12" }), " · dosya 2026/12", "numara iki satırda");
  });

  it("T2-78: açan düğmeye çift tıklamanın ikinci basışı pencereyi kapatmaz; dışına tek basış kapatır, içine basış kapatmaz", () => {
    let kapandi = 0;
    const dinle = [];
    const node = { addEventListener: (_, fn) => dinle.push(fn) };
    vm.runInNewContext(dilim("hof-core.js", '      node.addEventListener("mousedown", event => {\n        if (event.target === node', "\n      });"), { node, userClose: () => (kapandi += 1) });
    const bas = (target, detail) => { dinle[0]({ target, detail }); return kapandi; };
    assert.deepEqual([bas(node, 2), bas(node, 3), bas({}, 1), bas(node, 1)], [0, 0, 0, 1]);
  });

  it("T4-29: 'Montajda' ile 'Ölçü Alındı' ayrı renkte; öbür durumların rengi değişmez", () => {
    const HOF = { on() {}, onDom() {}, home: true };
    const document = { createElement: () => ({ getContext: () => ({ measureText: () => ({ width: 0 }) }) }), body: { classList: { add() {}, contains: () => false } }, fonts: null, querySelector: () => null };
    vm.runInNewContext(kaynak("hof-chips.js"), { window: { HOF }, document, localStorage: { getItem: () => null }, console });
    const { tone } = HOF.chips;
    assert.notEqual(tone("Montajda"), tone("Ölçü Alındı"));
    assert.equal(tone("ÖLÇÜ ALINDI"), tone("Ölçü alındı"));
    assert.deepEqual(["Montajda", "Üretimde", "Sipariş Alındı", "Hazır", "Depoda", "Teslim Edildi", "Bekliyor", "İptal", "constructor"].map(durum => tone(durum)), ["h6", "h1", "h0", "h2", "h5", "good", "warn", "bad", tone("constructor")]);
    assert.match(tone("constructor"), /^h[0-7]$/);
  });
});

describe("2.5.8 gorunum-ekran-1 — zil ve köşedeki bildirim (hof-alerts.js'nin tamamı)", () => {
  /** gorevler: sunucudaki açık görevler. Süreler çalışmaz: kur(true) 2,5 sn'lik açılış beklemesini de çalıştırır. */
  function kur(gorevler, { guncelleme = null } = {}) {
    const dinle = new Map();
    const zaman = [];
    const rozet = { cocuk: null, querySelector: () => rozet.cocuk, appendChild: node => (rozet.cocuk = node), setAttribute() {} };
    const koseler = [];
    const sinif = () => ({ liste: new Set(), add(ad) { this.liste.add(ad); }, remove(ad) { this.liste.delete(ad); }, toggle() {}, contains(ad) { return this.liste.has(ad); } });
    const el = (_, oz = {}, html = "") => {
      const node = { html, olay: {}, isConnected: true, classList: sinif(), style: { setProperty() {} }, getBoundingClientRect: () => ({ height: 50 }), textContent: "", addEventListener: (ad, fn) => (node.olay[ad] = fn), appendChild: cocuk => koseler.push(cocuk), remove: () => { node.isConnected = false; if (node === rozet.cocuk) rozet.cocuk = null; else koseler.splice(koseler.indexOf(node), 1); }, contains: () => false };
      return node;
    };
    const document = {
      hidden: false, addEventListener() {}, body: { appendChild() {}, style: { setProperty() {} }, classList: sinif() }, getElementById: () => null,
      querySelector: secici => (secici.includes("icon-button") ? rozet : secici.includes(".hof-notice") ? koseler.at(-1) || null : null),
    };
    const HOF = {
      esc: String, user: { id: "u1" }, can: () => true, el, formatMoney: String, dues: { data: () => ({ items: [], deadlines: [] }) }, toast() {}, toastError(error) { throw error; }, refreshData() {}, onDom() {},
      on: (ad, fn) => dinle.set(ad, [...(dinle.get(ad) || []), fn]), emit: (ad, deger) => (dinle.get(ad) || []).forEach(fn => fn(deger)), whenReady: fn => fn(),
      api: async (yol, { method } = {}) => {
        if (yol.endsWith("/complete")) return gorevler.splice(gorevler.findIndex(gorev => yol.includes(gorev.id)), 1);
        return yol.includes("/tasks?") ? gorevler.map(gorev => ({ ...gorev })) : yol.includes("/dismissed") ? { ids: [] } : yol.includes("/update") ? { available: guncelleme, autoUpdate: true } : { counts: { candidate: 0 } };
      },
    };
    vm.runInNewContext(kaynak("hof-alerts.js"), { window: { HOF, innerWidth: 1600, innerHeight: 900, location: {} }, document, localStorage: { getItem: () => null, setItem() {} }, setTimeout: (fn, ms) => zaman.push({ fn, ms }), clearTimeout() {}, setInterval() {}, requestAnimationFrame: fn => fn(), Intl, Date, console });
    return { HOF, koseler, sayi: () => rozet.cocuk?.textContent || "", calistir: ms => zaman.filter(item => item.ms === ms && !item.bitti).forEach(item => { item.bitti = true; item.fn(); }) };
  }
  const acil = { id: "g1", title: "Evrakı teslim et", priority: "urgent", dueDate: "", actorName: "Yönetici" };

  it("T3-50: zil açılışta görevi ve yeni sürümü de sayar (2,5 sn'lik bildirim beklemesi dolmadan)", async () => {
    const e = kur([{ ...acil }], { guncelleme: { version: "9.9.9" } });
    await nefes();
    assert.equal(e.sayi(), "2");
    assert.equal(e.koseler.length, 0, "köşedeki bildirim yine beklemeyle gelir");
    e.calistir(2500);
    await nefes();
    assert.deepEqual([e.sayi(), e.koseler.length], ["2", 1]);
  });

  it("T2-56: Görevler penceresinden tamamlanan acil görevin köşedeki bildirimi ve zildeki sayısı düşer; başka görevinki kalır", async () => {
    const gorevler = [{ ...acil }];
    const e = kur(gorevler);
    await nefes();
    e.calistir(2500);
    await nefes();
    assert.match(e.koseler[0].html, /ACİL GÖREV/, "ön koşul: bildirim ekranda");
    e.HOF.emit("task-completed", "baska");
    assert.deepEqual([e.koseler[0].classList.contains("is-leaving"), e.sayi()], [false, "1"]);
    gorevler.pop();
    e.HOF.emit("task-completed", "g1");
    assert.deepEqual([e.koseler[0].classList.contains("is-leaving"), e.sayi()], [true, ""]);
    e.calistir(260);
    assert.equal(e.koseler.length, 0);
    // Görevler penceresinin Tamamlandı düğmesi bu haberi verir.
    assert.match(dilim("hof-workspace.js", 'HOF.toast("Görev tamamlandı."', "render();"), /HOF\.emit\("task-completed", target\.dataset\.complete\);/);
  });

  it("T2-56: canlı gelen kırmızı 'size acil görev atadı' bildirimi (uzunu kendiliğinden kapanmaz) görev tamamlanınca kalkar", () => {
    const dinle = new Map();
    const bildirim = [];
    const HOF = { user: { id: "u1", name: "Derya" }, on: (ad, fn) => dinle.set(ad, fn), normalize: String, selectedCase: () => null, toast: yazi => { const node = { yazi, remove: () => bildirim.splice(bildirim.indexOf(node), 1) }; bildirim.push(node); return node; } };
    vm.runInNewContext(dilim("hof-workspace.js", kaynak("hof-workspace.js").includes("  const taskToasts") ? "  const taskToasts" : '  HOF.on("live:workspace.changed", change => {\n    if (!change) return;', "\n  });\n  HOF.on(\"plans-changed\"").replace(/\n {2}HOF\.on\("plans-changed"$/, ""), { HOF, refreshBadges() {}, refreshActivity() {}, casePlanSoon() {}, badges() {}, openTasks() {} });
    const olay = dinle.get("live:workspace.changed");
    for (const id of ["g1", "g2"]) olay({ kind: "task", taskId: id, assigneeId: "u1", priority: "urgent", title: id });
    assert.equal(bildirim.length, 2);
    dinle.get("task-completed")?.("g1");
    assert.deepEqual(bildirim.map(node => node.yazi.slice(-2)), ["g2"]);
  });
});

describe("2.5.8 gorunum-ekran-1 — Hızlı Arama kişiyi bulur (hof-palette.js'nin tamamı)", () => {
  function kur({ yetki = true } = {}) {
    const istek = [];
    const acilan = [];
    const HOF = {
      esc: String, can: ad => (ad === "accounts.view" ? yetki : false), on() {}, whenReady() {},
      data: { at: 1, freeTabs: new Map([["Serbest", "fs1"]]), rows: [{ __hofKey: "2026/12", __sheet: "Dosyalar", ad: "Çiğdem Er" }, { __hofKey: "2026/13", __sheet: "Dosyalar", ad: "Kasım Uz" }, { __hofKey: "serbest:1", __sheet: "Serbest", ad: "Çiğdem Serbest" }] },
      plans: { recordLabel: row => `${row.__hofKey} · ${row.ad}` }, revealRecord: (...args) => acilan.push(["kayit", ...args]), accounts: { open: id => acilan.push(["cari", id]) },
      api: async yol => { istek.push(yol); return [{ id: "acc-1", refNo: "7", name: "Çiğdem Ticaret" }]; },
    };
    vm.runInNewContext(kaynak("hof-palette.js"), { window: { HOF }, document: { addEventListener() {} }, setTimeout, console });
    HOF.search.register(() => [{ group: "Sayfa", label: "Kasa", run() {} }, { group: "Ayar", label: "Çiğdem Ayarı", run() {} }]);
    return { HOF, istek, acilan, ara: async soz => duz(await HOF.search.query(soz)).map(item => `${item.group} | ${item.label} | ${item.path}`) };
  }

  it("T4-31: açık tablodaki kayıt ve cari, en altta 'Kişi' grubunda; Türkçe harf duyarsız; serbest sayfanın satırı kişi sayılmaz", async () => {
    const e = kur();
    assert.deepEqual(await e.ara("CIGDEM"), ["Ayar | Çiğdem Ayarı | ", "Kişi | 2026/12 · Çiğdem Er | Dosyalar", "Kişi | Çiğdem Ticaret | Cari · No 7"]);
    assert.deepEqual(await e.ara("er çiğ"), ["Kişi | 2026/12 · Çiğdem Er | Dosyalar", "Kişi | Çiğdem Ticaret | Cari · No 7"], "sözcükler hangi sırayla yazılırsa yazılsın");
    assert.ok((await e.ara("kas"))[0].startsWith("Sayfa | Kasa"), "sayfa hep kişiden önce: Enter bugünkü gibi Kasa'yı açar");
  });

  it("T4-31: Cari Görüntüleme yetkisi olmayan için sunucuya sorulmaz, cari çıkmaz; boş ve tek harfli aramada kişi listelenmez", async () => {
    const e = kur({ yetki: false });
    assert.deepEqual(await e.ara("çiğdem"), ["Ayar | Çiğdem Ayarı | ", "Kişi | 2026/12 · Çiğdem Er | Dosyalar"]);
    assert.deepEqual(e.istek, []);
    const a = kur();
    assert.deepEqual([await a.ara(""), await a.ara("ç"), await a.ara(" % ")], [[], ["Ayar | Çiğdem Ayarı | "], []]);
    assert.deepEqual(a.istek, []);
  });

  it("T4-31: yazarken: sayfa sonuçları beklemez, cari en alta eklenir ve seçili satır yerinde kalır; kapanan kutuyu geç gelen cari yeniden açmaz; yazı sürerken her harfte sorulmaz", async () => {
    const dugum = () => ({ value: "", innerHTML: "", hidden: true, style: {}, olay: {}, addEventListener(ad, fn) { this.olay[ad] = fn; }, querySelector: () => null, closest: () => ({ getBoundingClientRect: () => ({ left: 0, bottom: 0 }) }), blur() {}, focus() {} });
    const giris = dugum();
    const liste = dugum();
    const kutu = { ...dugum(), querySelector: () => giris };
    const e = kur();
    Object.assign(e.HOF, { user: { id: "u1" }, el: (_, oz) => (oz.id === "hof-search" ? kutu : liste) });
    const bekleyen = [];
    const ortam = { window: { HOF: e.HOF, innerWidth: 1200, innerHeight: 800, addEventListener() {} }, document: { addEventListener() {}, getElementById: () => null, body: { appendChild() {} } }, setTimeout: fn => bekleyen.push(fn), console };
    vm.runInNewContext(kaynak("hof-palette.js"), ortam);
    const acilan = [];
    e.HOF.search.register(() => ["Çiğdem Bir", "Çiğdem İki"].map(label => ({ group: "Sayfa", label, run: () => acilan.push(label) })));
    e.HOF.search.mount({ parentNode: { insertBefore() {} } });
    const yaz = async soz => { giris.value = soz; giris.olay.input(); await nefes(5); };
    const tus = key => giris.olay.keydown({ key, preventDefault() {} });
    const gorunen = () => [...liste.innerHTML.matchAll(/hof-search-item( is-active)?"[^>]*><span class="hof-search-label">(.*?)<\/span>/g)].map(([, secili, ad]) => `${secili ? "> " : ""}${ad.replace(/<[^>]*>/g, "")}`);
    await yaz("çi");
    await yaz("çiğ");
    assert.deepEqual([gorunen(), e.istek.length], [["> Çiğdem Bir", "Çiğdem İki", "2026/12 · Çiğdem Er"], 0]);
    tus("ArrowDown");
    bekleyen.splice(0).forEach(fn => fn());
    await nefes(5);
    assert.deepEqual([gorunen(), e.istek.length], [["Çiğdem Bir", "> Çiğdem İki", "2026/12 · Çiğdem Er", "Çiğdem Ticaret"], 1]);
    tus("Enter");
    assert.deepEqual([acilan, liste.hidden], [["Çiğdem İki"], true]);
    await yaz("çiğ");
    tus("Escape");
    bekleyen.splice(0).forEach(fn => fn());
    await nefes(5);
    assert.deepEqual([liste.hidden, liste.innerHTML], [true, ""]);
  });

  it("T4-31: tablo yenilenince eski kişiler kalmaz", async () => {
    const e = kur({ yetki: false });
    assert.equal((await e.ara("kasım")).length, 1);
    e.HOF.data = { ...e.HOF.data, at: 2, rows: [] };
    assert.deepEqual(await e.ara("kasım"), []);
  });
});

describe("2.5.8 gorunum-ekran-1 — sunucu", { concurrency: false }, () => {
  let side;
  let api;
  let ilk;
  const nerede = async (q, kim = api) => (await must(`nerede ${q}`, kim.get(`/api/admin/audit/where?q=${encodeURIComponent(q)}`))).answers.map(item => item.text);
  const yaz = (no, yol, govde, page = ilk) => must(yol, api.post(`${W}/cases/${encodeURIComponent(no)}/${yol}?hofPage=${encodeURIComponent(page)}`, govde));
  const sayfalar = async () => (await must("sayfalar", api.get(`${W}/sessions`))).sessions;
  const satirlar = async () => (await api.client.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`)).data.result.data.json.rows;
  const GECMIS = "kartının İşlem Geçmişi'nde duruyor";

  before(async () => {
    side = await boot();
    api = side.api;
    await tabloYukle(api, "Dosyalar", [["2026/12", "Nil Er"], ["2026/40", "Lale Uz"]]);
    ilk = (await sayfalar())[0].key;
  });
  after(() => side?.server.close());

  it("T4-22: not, görüşme notu, telefon, haciz bulunur; hangi kayıtta durduğu yazar, metni ve numarası yazmaz", async () => {
    await yaz("2026/12", "notes", { note: "Anahtarı KAPICIYA bıraktı" });
    await yaz("2026/12", "phones", { phone: "0532 123 45 67", label: "Cep" });
    await yaz("2026/12", "liens", { title: "Araç haczi", placedAt: "2026-10-01" });
    assert.equal((await api.client.put(`${W}/case-notes/${encodeURIComponent("2026/40")}`, { note: "Islak imza bekliyor" })).status, 200);
    const tel = [`2026/12 · Nil Er kaydındaki telefon silinmedi; ${GECMIS}.`];
    for (const [ara, beklenen] of [
      ["kapıcıya", [`2026/12 · Nil Er kaydındaki not silinmedi; ${GECMIS}.`]], ["bıraktı anahtarı", [`2026/12 · Nil Er kaydındaki not silinmedi; ${GECMIS}.`]], ["ISLAK İMZA", ["2026/40 · Lale Uz kaydındaki görüşme notu silinmedi; kartında duruyor."]],
      ["ARAÇ haczi", [`2026/12 · Nil Er kaydındaki haciz silinmedi; ${GECMIS}.`]], ["01.10.2026", [`2026/12 · Nil Er kaydındaki haciz silinmedi; ${GECMIS}.`]],
      ["0532 123 45 67", tel], ["+90 532 123 45 67", tel], ["905321234567", tel], ["(0532) 123-45-67", tel], ["5321234567", tel], ["123 45 67", tel], ["0532.123.45.67", tel],
    ]) assert.deepEqual(await nerede(ara), beklenen, ara);
    for (const ara of ["%", "0532 111 22 33", "kapıcı yokki"]) assert.match((await nerede(ara))[0], /kayıt bulunamadı/, ara);
    // Kısa sayı telefonda aranmaz (T4-35'teki gibi ilgisiz satır getirirdi).
    // "0001234" gibi çek numarasının baştaki sıfırları haneden sayılmaz; "1.234.567" tutardır.
    for (const ara of ["123", "0001234", "00000012", "1.234.567"]) assert.ok(!(await nerede(ara)).some(text => text.includes("kaydındaki telefon")), ara);
  });

  it("T4-22: aynı Dosya No iki kişideyken yalnız yazıldığı sayfadaki kişinin adı; eski (sayfası yazılmamış) notta ad yazılmaz", async () => {
    const eski = await yaz("2026/12", "notes", { note: "Zamansız hatıra" });
    await tabloYukle(api, "Rehber", [["2026/12", "Mehmet Başka"]], "session");
    const rehber = (await sayfalar()).find(item => item.name === "Rehber").key;
    await yaz("2026/12", "notes", { note: "Rehberdeki işaret" }, rehber);
    assert.deepEqual(await nerede("rehberdeki"), [`2026/12 · Mehmet Başka kaydındaki not silinmedi; ${GECMIS}.`]);
    assert.deepEqual(await nerede("zamansız"), [`2026/12 · Nil Er kaydındaki not silinmedi; ${GECMIS}.`]);
    side.db.prepare("UPDATE audit_events SET payload_json = json_remove(payload_json, '$.caseSource') WHERE entity_id = ?").run(eski.id);
    const [cevap] = await nerede("zamansız");
    assert.equal(cevap, `2026/12 numaralı kayıttaki not silinmedi; ${GECMIS} (kime ait olduğu belli değil).`);
    // Görüşme notu numaraya bağlıdır, iki sayfada da görünür.
    assert.equal((await api.client.put(`${W}/case-notes/${encodeURIComponent("2026/12")}`, { note: "Ortak görüşme" })).status, 200);
    assert.ok(!/Nil|Mehmet/.test((await nerede("ortak görüşme")).join()), "kişi adı yok");
    await must("sayfa sil", api.post(`${W}/sessions/delete`, { key: rehber, confirm: true }));
    assert.ok(!(await nerede("rehberdeki")).some(text => text.includes("Mehmet")), "silinen sayfanın kişisi çıkmaz");
  });

  it("T4-22: kaydı silinmiş ya da sekmesi gizlenmiş satır çıkmaz, geri gelince çıkar; başka şirketin notu çıkmaz", async () => {
    await yaz("2026/40", "notes", { note: "Gizlenecek cümle" });
    assert.equal((await nerede("gizlenecek")).length, 1, "ön koşul");
    await must("kaydı sil", api.post(`${W}/deleted`, { caseKey: "2026/40" }));
    const bos = async neden => assert.ok(!/Lale|2026\/40|not silinmedi/.test((await nerede("gizlenecek")).join()), neden);
    await bos("silinmiş kayıt");
    const oge = (await must("silinenler", api.get("/api/admin/trash"))).find(item => item.title.includes("Lale Uz"));
    await must("geri al", api.post("/api/admin/trash/restore", { id: oge.id }));
    assert.equal((await nerede("gizlenecek"))[0], `2026/40 · Lale Uz kaydındaki not silinmedi; ${GECMIS}.`);
    await must("sekme gizle", api.post(`${W}/tabs/hide`, { tab: "Dosyalar", confirm: true }));
    await bos("gizli sekme");
    await must("sekme geri", api.post(`${W}/tabs/unhide`, { original: "Dosyalar" }));
    assert.equal((await nerede("gizlenecek")).length, 1);
    const ikinci = (await must("şirket", api.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
    const oteki = sirketten(side, ikinci).api;
    assert.match((await nerede("gizlenecek", oteki))[0], /kayıt bulunamadı/);
  });

  it("T4-22: çok kayıtta geçen söz: bakılmayan satır varsa 'bulunamadı' denmez, başka kayıt olduğu söylenir", async () => {
    const ekle = (no, kac, soz) => { for (let i = 0; i < kac; i += 1) side.db.prepare("INSERT INTO notes (id, case_key, note, created_by, created_at) VALUES (?, ?, ?, 'x', '2026-10-01T00:00:00.000Z')").run(`kalabalik-${soz}-${no}-${i}`, no, `${soz} ${i}`); };
    await yaz("2026/40", "notes", { note: "Yıldızlı ilk" });
    ekle("2099/1", 200, "Yıldızlı"); // bugün hiçbir sayfada olmayan numara: kartı yok
    assert.deepEqual(await nerede("yıldızlı"), ["Bu söz çok kayıtta geçiyor, hepsine bakılamadı; aramaya bir söz daha ekleyin."]);
    assert.deepEqual(await nerede("yıldızlı ilk"), [`2026/40 · Lale Uz kaydındaki not silinmedi; ${GECMIS}.`]);
    await yaz("2026/40", "notes", { note: "Papatyalı ilk" });
    ekle("2026/12", 200, "Papatyalı");
    const [biri, ...kalan] = await nerede("papatyalı");
    assert.match(biri, /^2026\/12/);
    assert.deepEqual(kalan, ["Bu aramaya uyan başka kayıt da var; numara, ad ya da tutarla daraltın."]);
  });

  it("T4-22: numara aynı sayfada iki satırdaysa ad yazılmaz; gizli sekmedeki sekmesiz satırın ve programda eklenen kaydın notu çıkmaz", async () => {
    const hazir = await must("oku", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "uc.xlsx", sheets: [["Borçlu", ["Dosya No", "Ad", "Semt"], ["2028/1", "Ada Bir", "Merkez"]], ["Kefil", ["Dosya No", "Ad", "Teslim Yeri"], ["2028/1", "Ege İki", "Depo"], ["2028/2", "Su Üç", "Depo"]]].map(([name, ...matrix]) => ({ name, matrix, start: { r: 0, c: 0 } })) }));
    await must("yükle", api.post(`${W}/dataset/commit`, { stageId: hazir.stageId, mode: "session", confirm: true }));
    const page = (await sayfalar()).find(item => item.current).key;
    await must("yeni kayıt", api.post(`${W}/records?hofPage=${encodeURIComponent(page)}`, { values: { "Dosya No": "2028/3", Ad: "Can Dört", "Teslim Yeri": "Depo" }, sheet: "Kefil" }));
    side.db.prepare("UPDATE dataset_rows SET tab = '', values_json = json_remove(values_json, '$.__sheet') WHERE case_key = '2028/2'").run();
    for (const no of ["2028/1", "2028/2", "2028/3"]) await yaz(no, "notes", { note: `Menekşe ${no.at(-1)}` }, page);
    const cikan = async () => (await nerede("menekşe")).map(text => text.split(" not ")[0]).sort();
    assert.deepEqual(await cikan(), ["2028/1 numaralı kayıttaki", "2028/2 · Su Üç kaydındaki", "2028/3 · Can Dört kaydındaki"]);
    await must("gizle", api.post(`${W}/tabs/hide?hofPage=${encodeURIComponent(page)}`, { tab: "Kefil", confirm: true }));
    assert.deepEqual(await cikan(), ["2028/1 · Ada Bir kaydındaki"]);
    await must("sayfa sil", api.post(`${W}/sessions/delete`, { key: page, confirm: true }));
    await must("ilk sayfa", api.post(`${W}/sessions/select`, { key: ilk }));
  });

  it("T4-22: personel kartı aranmaz (KVKK, 2.4.4) ve yanıt bunu söyler; yalnız geçmişi gören kullanıcıya personel adı yazılmaz; geçmiş yetkisi olmayan soramaz", async () => {
    await must("personel", api.post(`${W}/staff`, { fullName: "Saklı Çalışan", phone: "0500 111 22 33" }));
    for (const ara of ["Saklı Çalışan", "0500 111 22 33"]) assert.match((await nerede(ara)).join(), /^Bu aramaya uyan kayıt bulunamadı.* Telefon en az 7 hanesiyle aranır\. Personel kartı, kaldırılan sekmedeki kaydın notu ve serbest sayfa satırının notu burada aranmaz; kendi ekranından bakın\.$/);
    const denetci = await kisi(side.server, api, "denetci", "personel", { add: ["audit.view"] });
    assert.deepEqual(await nerede("kapıcıya", denetci.client), [`2026/12 · Nil Er kaydındaki not silinmedi; ${GECMIS}.`], "notu kaydın kartında herkes görür");
    const personel = await kisi(side.server, api, "sade", "personel");
    assert.equal((await personel.client.get("/api/admin/audit/where?q=kap%C4%B1c%C4%B1ya")).status, 403);
  });

  it("T4-22: serbest sayfanın satırı, sayfasının adı ve numarasıyla; sözcükler ayrı hücrelerde olabilir; formülün kendisinde aranmaz; silinen satır ve sayfa çıkmaz", async () => {
    const sayfa = await must("serbest", api.post(`${W}/free`, { name: "Anahtarlar", columns: 3, rows: 4, names: ["Ad", "Yer", "Sayı"] }));
    const [ad, yer, sayi] = sayfa.columns.map(kolon => kolon.id);
    const [, satir, ucuncu] = sayfa.rows.map(row => row.id);
    await must("hücre", api.put(`${W}/free/${sayfa.id}/cells`, { cells: [{ row: satir, col: ad, raw: "Yedek Anahtar" }, { row: satir, col: yer, raw: "Çekmece" }, { row: satir, col: sayi, raw: "=TOPLA(1;2)" }, { row: ucuncu, col: ad, raw: "Yedek Lamba" }] }));
    assert.deepEqual(await nerede("ÇEKMECE anahtar"), ["Serbest sayfa satırı Anahtarlar · 2. satır (Yedek Anahtar · Çekmece) silinmedi; sayfada duruyor."]);
    assert.equal((await nerede("yedek")).filter(text => text.startsWith("Serbest sayfa satırı")).length, 2);
    assert.match((await nerede("topla"))[0], /kayıt bulunamadı/);
    await must("satır sil", api.del(`${W}/free/${sayfa.id}/rows/${satir}`));
    assert.ok(!(await nerede("çekmece")).some(text => text.startsWith("Serbest sayfa satırı Anahtarlar · 2. satır (Yedek Anahtar · Çekmece) silinmedi")));
    await must("sayfa sil", api.del(`${W}/free/${sayfa.id}`));
    assert.ok(!(await nerede("lamba")).some(text => text.includes("sayfada duruyor")));
  });

  it("T4-28: sekmesi yazılmamış eski satır ve sekmesi kalkmış kayıt, tabloda göründüğü kadar sayılır (sayfa düğmesi = tablodaki satır); düzeltmeyle yer değiştirince de", async () => {
    const yukle = async (sheets, mode) => {
      const hazir = await must("oku", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "iki.xlsx", sheets: sheets.map(([name, ...matrix]) => ({ name, matrix, start: { r: 0, c: 0 } })) }));
      await must("yükle", api.post(`${W}/dataset/commit`, { stageId: hazir.stageId, mode, confirm: true }));
    };
    await yukle([["Süren", ["Dosya No", "Ad", "Semt"], ["2027/1", "Kayıt Bir", "Merkez"]], ["Biten", ["Dosya No", "Ad", "Teslim Yeri"], ["2027/2", "Kayıt İki", "Depo"], ["2027/3", "Kayıt Üç", "Depo"]]], "replace");
    for (const no of ["2027/4", "2027/5"]) await must("yeni kayıt", api.post(`${W}/records`, { values: { "Dosya No": no, Ad: no, "Teslim Yeri": "Depo" }, sheet: "Biten" }));
    // Eski programın bıraktığı hâl: satırda ve kayıtta sekme yazmıyor (sekmesiz eklenmiş).
    side.db.prepare("UPDATE dataset_rows SET tab = '', values_json = json_remove(values_json, '$.__sheet') WHERE case_key = '2027/3'").run();
    side.db.prepare("UPDATE records SET values_json = json_remove(values_json, '$.__sheet') WHERE case_key = '2027/5'").run();
    const sayi = async () => {
      const sayfa = (await sayfalar()).find(item => item.current);
      return [sayfa.rowCount + sayfa.recordCount, (await satirlar()).length];
    };
    assert.deepEqual(await sayi(), [5, 5]);
    await must("gizle", api.post(`${W}/tabs/hide`, { tab: "Biten", confirm: true }));
    assert.deepEqual(await sayi(), [1, 1], "sekmesizlerin ikisi de Biten'de duruyordu");
    // Satır, düzeltilen hücresiyle Süren'e daha çok benzerse orada görünür ve sayılır.
    await must("düzelt", api.post(`${W}/overrides`, { caseKey: "2027/3", field: "Semt", value: "Çarşı" }));
    await must("düzelt", api.post(`${W}/overrides`, { caseKey: "2027/3", field: "Teslim Yeri", value: "" }));
    const sonra = await sayi();
    assert.equal(sonra[0], sonra[1]);
    assert.equal(sonra[1], 2, "ön koşul: satır görünür sekmeye geçti");
    await must("geri", api.post(`${W}/tabs/unhide`, { original: "Biten" }));
    assert.deepEqual(await sayi(), [5, 5]);
  });

  it("T4-25: İşlem Geçmişi raporunda toplu silinen belgenin satırında 'Aynı seferde toplam N belge silindi'; tek silinende yok", async () => {
    const cari = (await must("cari", api.post(`${W}/accounts`, { name: "Toplu Silinen", type: "customer" }))).id;
    const fatura = tutar => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: cari, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, vatRate: 0 }], force: true }));
    const [bir, iki, tek] = [await fatura(101), await fatura(102), await fatura(103)];
    await must("toplu", api.post(`${W}/invoices/bulk-delete`, { ids: [bir.id, iki.id], reason: "Deneme", force: true }));
    await must("tek", api.del(`${W}/invoices/${tek.id}?reason=Deneme`));
    const rapor = await must("rapor", api.get(`${W}/report-center/islem-gecmisi`));
    const ayrinti = no => rapor.rows.filter(row => row[2] === "Faturayı sildi" && row[4].includes(no)).map(row => row[4].split(" · ").at(-1));
    assert.ok(rapor.rows.length > 3);
    assert.deepEqual([ayrinti(bir.number), ayrinti(iki.number)], [["Aynı seferde toplam 2 belge silindi"], ["Aynı seferde toplam 2 belge silindi"]], JSON.stringify(rapor.rows.slice(0, 4)));
    assert.ok(!/Aynı seferde/.test(ayrinti(tek.number).join()));
  });

  it("T4-35: Faturalar'da kısa sayı görünmeyen ETTN'de aranmaz; numara, cari, vergi no, kalem ve notta aranır; ETTN'nin ilk öbeği ve tamamı bulur", async () => {
    const cari = (await must("cari", api.post(`${W}/accounts`, { name: "Kırtasiye 93", type: "customer" }))).id;
    const oteki = (await must("cari", api.post(`${W}/accounts`, { name: "Öbür Alıcı", type: "customer" }))).id;
    const fatura = (accountId, ek = {}) => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId, lines: [{ name: "Hizmet", qty: 1, unitPrice: 50, vatRate: 0 }], force: true, ...ek }));
    const a = await fatura(cari);
    const b = await fatura(oteki);
    const c = await fatura(oteki, { note: "Depo 93 teslim" });
    const d = await fatura(oteki, { lines: [{ name: "Kalem 93", qty: 1, unitPrice: 50, vatRate: 0 }] });
    for (const item of [a, b, c, d]) side.db.prepare("UPDATE invoices SET ettn = ? WHERE id = ?").run(`a93b93c9-1111-4222-8333-${String(item.id === a.id ? 1 : item.id === b.id ? 2 : item.id === c.id ? 3 : 4).padStart(12, "0")}`, item.id);
    side.db.prepare("UPDATE invoices SET ettn = ? WHERE id = ?").run("feedbee1-1111-4222-8333-944455556666", b.id);
    side.db.prepare("UPDATE invoices SET number = 'SAT2027000000001' WHERE id = ?").run(b.id);
    const bul = async q => (await must(q, api.get(`${W}/invoices?q=${encodeURIComponent(q)}`))).invoices.map(item => item.id).sort();
    assert.deepEqual(await bul("93"), [a.id, c.id, d.id].sort());
    assert.deepEqual([await bul("4222"), await bul("feedbee")], [[], []], "sekiz haneden kısa ETTN parçası");
    assert.deepEqual(await bul("öbür"), [b.id, c.id, d.id].sort());
    assert.deepEqual(await bul("sat2027"), [b.id]);
    assert.deepEqual([await bul("FEEDBEE1"), await bul("feedbee1-1111-4222-8333-944455556666")], [[b.id], [b.id]]);
    // Geçen yıldan devreden belgenin araması aynı kurala uyar (arşivdeki yüzü; burada arşiv yerine açık dosya).
    const { archivedFaces } = await import("../server/lib/devir/open-items.mjs");
    const yuz = soz => archivedFaces([{ line: false, source: b.id }], [{ file: side.db.location() }], soz).get({ line: false, source: b.id }).text;
    assert.deepEqual([yuz("feed"), yuz("feedbee1")].map(metin => [metin.includes("feedbee1"), metin.includes("Öbür Alıcı")]), [[false, true], [true, true]]);
  });

  it("T2-56: canlı görev olayı görevin kimliğini taşır (bildirim tamamlanınca kalkabilsin)", () => {
    assert.match(readFileSync(new URL("../server/routes/workspace.mjs", import.meta.url), "utf8"), /changed\(user, "task", \{ taskId: itemId, /);
  });
});
