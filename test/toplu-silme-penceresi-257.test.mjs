// 2.5.7 K1 — Toplu fatura silme penceresi (S-257-1 = A) ve Değişiklik Geçmişi ekranının çizim işlevleri; tarayıcısız (istemcinin KENDİ kaynağı çalıştırılır).
// ESKİ KODDA (v2.5.6) KIRMIZI: hof-invoices.js'te saf bölüm, hof-gecmis.js dosyası yok.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Sayıyı "içinde geçiyor mu" diye bakan: 3 belgede "33" ve "13". Yalnız ilk belgenin durumuna bakan: kaydedilmiş belge sonda. Kutuyu dolu getiren: value yok denetimi.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const oku = ad => readFileSync(fileURLToPath(new URL(`../client/${ad}`, import.meta.url)), "utf8");
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

describe("2.5.7 K1 — toplu silme penceresi (saf)", () => {
  const kaynak = oku("assets/hof-invoices.js");
  let bulkNeedsCount, bulkListHtml, bulkCountHtml, bulkCountReason, bulkRefresh;
  before(() => {
    const bolum = /\/\/ BULK-SAF-BASLA[^\n]*\n([\s\S]*?)\/\/ BULK-SAF-BITIS/.exec(kaynak);
    assert.ok(bolum, "saf bölüm yok");
    ({ bulkNeedsCount, bulkListHtml, bulkCountHtml, bulkCountReason, bulkRefresh } = vm.runInNewContext(`${bolum[1]}; ({ bulkNeedsCount, bulkListHtml, bulkCountHtml, bulkCountReason, bulkRefresh: typeof bulkRefresh === "function" ? bulkRefresh : null })`, { HOF: { esc } }));
  });
  const belge = (status, no) => ({ status, no });
  const uc = [belge("draft", "Taslak"), belge("cancelled", "SAT1"), belge("issued", "SAT2")];
  const taslaklar = [belge("draft", "a"), belge("cancelled", "b"), belge("draft", "c")];

  it("adet yalnız birden çok belgede ve seçimde kaydedilmiş belge varsa sorulur; kutu boş gelir", () => {
    assert.deepEqual([uc, taslaklar, [uc[2]], [uc[0]], []].map(bulkNeedsCount), [true, false, false, false, false]);
    const html = bulkCountHtml(uc);
    assert.match(html, /name="adet"/);
    assert.ok(!/value=|placeholder=/.test(html), html);
    assert.deepEqual([bulkCountHtml(taslaklar), bulkCountHtml([uc[2]])], ["", ""]);
  });

  it("sayı tutmadan Sil açılmaz; nedeni yazıdır; seçilen sayıyı söyler", () => {
    for (const yanlis of ["", " ", undefined, "2", "33", "13", "03", "üç", "3 belge", "-3"]) assert.ok(bulkCountReason(uc, yanlis), String(yanlis));
    assert.match(bulkCountReason(uc, ""), /^Kaydedilmiş belge siliniyor\. Silmek için seçili belge sayısını yazın\.$/);
    assert.match(bulkCountReason(uc, "2"), /3 belge seçili/);
    assert.deepEqual(["3", " 3 "].map(value => bulkCountReason(uc, value)), ["", ""]);
    assert.equal(bulkCountReason(taslaklar, ""), "");
  });

  it("belgeler tek tek listelenir: numara, cari, tutar; adlar kaçışlı; tek belgede liste yok", () => {
    const html = bulkListHtml(uc, doc => ({ no: doc.no, name: "<b>Ayşe", amount: "₺10,00" }));
    assert.equal(html.match(/<li>/g).length, 3);
    for (const doc of uc) assert.ok(html.includes(`<b>${doc.no}</b>`));
    assert.ok(!html.includes("<b>Ayşe") && html.includes("₺10,00"));
    assert.equal(bulkListHtml([uc[2]], () => ({})), "");
  });

  it("pencere açıkken taslak kaydedildiyse sunucunun yanıtıyla liste yenilenir ve adet sorulur", () => {
    const ikisi = [{ id: "a", status: "draft", displayNo: "Taslak" }, { id: "b", status: "cancelled", displayNo: "SAT1" }];
    assert.equal(bulkCountReason(ikisi, ""), "");
    const yeni = bulkRefresh(ikisi, [{ id: "a", status: "issued", displayNo: "SAT9" }]);
    assert.deepEqual(yeni.map(doc => [doc.id, doc.status, doc.displayNo]), [["a", "issued", "SAT9"], ["b", "cancelled", "SAT1"]]);
    assert.match(bulkCountReason(yeni, ""), /adet|belge sayısını yazın/);
    assert.equal(bulkCountReason(yeni, "2"), "");
  });

  // Düzeltme 1 (3d3e95e4e'de KIRMIZI): numara silinmişti, 220 px'lik liste 1100 x 700'de düğmeleri aşağı itiyordu.
  it("liste sıra numaralı; yüksekliği ekrana göre: 1366 x 768 ve 1100 x 700'de Vazgeç ve Sil kaydırmadan görünür", () => {
    const css = oku("assets/hof-ui.css").split(/\r?\n/).join("\n");
    const kural = /\n\.hof-bulk-list \{([^}]*)\}/.exec(css)[1];
    assert.match(kural, /list-style: decimal;/);
    const [, en, oran, cok] = /max-height: clamp\((\d+)px, (\d+)vh, (\d+)px\);/.exec(kural).map(Number);
    // Liste dışındaki satırlar 526 px (kenar ve iç boşluk 58, başlıklar 61, açıklama 6 satır 137, iki kutu 137, neden 18, düğmeler 46, aralar 70); pencere ekrandan 36 px kısa.
    for (const [ekran, sigar] of [[768, 732], [700, 664]]) assert.ok(526 + Math.min(cok, Math.max(en, (ekran * oran) / 100)) <= sigar, `${ekran} px`);
    assert.ok(en >= 90, "en az üç belge görünür");
    assert.match(css, /\.hof-form:has\(\.hof-bulk-list\):has\(\[name="posOutcome"\]\) > \.hof-actions \{\n  position: sticky;\n  bottom: 0;/);
  });

  it("pencere bu işlevleri kullanır; sayı kaydederken de denetlenir", () => {
    const bas = kaynak.indexOf("function askBulkDelete(");
    const pencere = kaynak.slice(bas, kaynak.indexOf("async function bulkCancel()", bas));
    assert.ok(bas > 0);
    for (const parca of ["typedCount: bulkNeedsCount(docs) ? docs.length : 0", '"bulk-count-required"', "askBulkDelete(bulkRefresh(docs, error.data.documents)", "bulkListHtml(docs", "bulkCountHtml(docs)", "button.disabled = Boolean(reason.textContent)", "bulkCountReason(docs, data.adet)"]) assert.ok(pencere.includes(parca), parca);
  });
});

describe("2.5.7 K1 — Değişiklik Geçmişi çizimi (saf)", () => {
  const window = { HOF: { esc, formatDateTime: iso => `[${iso}]` } };
  let G;
  before(() => {
    vm.runInNewContext(oku("assets/hof-gecmis.js"), { window, document: {}, URLSearchParams, Date });
    G = window.HOF.gecmis;
  });

  it("son 90 gün, sorgu ve aralık yazısı", () => {
    assert.deepEqual([G.daysBefore("2026-12-26", 90), G.daysBefore("2026-03-01", 1), G.daysBefore("2028-03-01", 1)], ["2026-09-27", "2026-02-28", "2028-02-29"]);
    assert.equal(G.queryOf({ type: "", from: "2026-01-01", to: "", actor: null, q: "a b&c" }, { page: 2 }), "from=2026-01-01&q=a+b%26c&page=2");
    assert.deepEqual([{ from: "2026-01-02", to: "2026-02-03" }, { from: "", to: "2026-02-03" }, { from: "2026-01-02", to: "" }, { from: "", to: "" }].map(G.rangeText), ["02.01.2026 – 03.02.2026", "Başlangıç – 03.02.2026", "02.01.2026 – Bugün", "Bütün geçmiş"]);
  });

  it("satırlar: toplu silme tek satır ve düğmesi; metinler kaçışlı; boş liste cümlesi", () => {
    const html = G.rowsHtml({ rows: [{ createdAt: "t1", actorName: "<i>A", label: "Faturaları birlikte sildi", detail: "Aynı seferde toplam 12 belge silindi", deletion: true, batch: { id: "batch-1", count: 12 } }, { createdAt: "t2", actorName: "B", label: "Girdi", detail: "" }] });
    assert.equal(html.match(/<tr/g).length, 2);
    assert.match(html, /class="is-deletion"[\s\S]*data-batch="batch-1"[^>]*>Belgeleri Göster \(12\)</);
    assert.ok(!html.includes("<i>A") && !/undefined|null/.test(html));
    assert.match(G.rowsHtml({ rows: [] }), /Bu süzgece uyan işlem yok\./);
    assert.equal(G.batchHtml("batch-1", [{ detail: "SAT1 · <x>" }, { detail: "", label: "Faturayı sildi" }]).match(/<li>/g).length, 2);
  });

  it("süzgeç satırı: tarih kutuları komşusuyla aynı boyda; arama kutusu ipucunu keser kadar daralmaz (DERS 57)", () => {
    const css = oku("assets/admin.css").split(/\r?\n/).join("\n");
    assert.match(css, /\.adm-audit-filters input\[type="date"\] \{\n  height: 44px;/);
    assert.ok(Number(/\.adm-audit-filters \.adm-audit-search \{\n  flex: 2 1 (\d+)px;/.exec(css)[1]) >= 300);
  });

  it("sayfa düğmeleri: ilk ve son sayfada kapalı; toplam yazılır; sonuç yoksa düğme yok", () => {
    const [ilk, orta, son] = [1, 2, 3].map(page => G.pagerHtml({ page, pages: 3, size: 50, total: 1130 - 1000 }));
    assert.deepEqual([ilk, orta, son].map(html => [/data-page="\d+" disabled>Önceki/.test(html), /data-page="\d+" disabled>Sonraki/.test(html)]), [[true, false], [false, false], [false, true]]);
    assert.ok(son.includes("101–130 / 130"));
    assert.equal(G.pagerHtml({ total: 0 }), "");
  });

  it("Aranan Kayıt ve Hata Kaydı satırları", () => {
    assert.equal(G.answersHtml([{ state: "deleted", text: "SAT1 <b> silindi." }]), '<h2>Aranan Kayıt</h2><ul><li data-state="deleted">SAT1 &#60;b&#62; silindi.</li></ul>');
    const html = G.errorsHtml([{ kind: "refused", lastAt: "t", firstAt: "t0", count: 1, actorName: "", screen: "Cari", message: "Hareketi var", place: "routes/a.mjs:1", ip: "" }, { kind: "error", lastAt: "t", firstAt: "t0", count: 3, actorName: "A", screen: "Kasa", message: "x", place: "routes/a.mjs:1", ip: "10.0.0.2" }]);
    assert.match(html, /Reddedilen Silme · Cari<\/td><td class="adm-detail">Hareketi var</);
    assert.match(html, /ilk \[t0\][\s\S]*Program Hatası · Kasa<\/td><td class="adm-detail">x · routes\/a\.mjs:1 · IP 10\.0\.0\.2</);
    assert.match(G.errorsHtml([]), /Hata kaydı yok\./);
  });

  it("Destek Dosyası penceresi neyin girip girmediğini ve gönderilmediğini söyler", () => {
    for (const parca of ["kullanıcı hesabı", "müşteri adı, telefon, adres, vergi / kimlik no, IBAN, not ve açıklama girmez", "hiçbir yere göndermez"]) assert.ok(G.SUPPORT_TEXT.includes(parca), parca);
    assert.equal(G.SUPPORT_DAYS, 90);
  });

  it("ekranın kutuları kodun aradığı kimliklerle birebir; Destek Dosyası ve Hata Kaydı yalnız yöneticide", () => {
    const html = oku("admin.html");
    const kod = oku("assets/hof-gecmis.js");
    const aranan = new Set([...kod.matchAll(/\$\("#(adm-[\w-]+)"\)/g)].map(found => found[1]));
    assert.ok(aranan.size >= 12);
    for (const id of aranan) assert.ok(html.includes(`id="${id}"`), id);
    for (const id of ["adm-support-file", "adm-errors-box"]) assert.match(html, new RegExp(`id="${id}"[^>]*data-requires="system\\.manage"`), id);
    const secenekler = [...html.match(/id="adm-audit-type">([\s\S]*?)<\/select>/)[1].matchAll(/<option value="([^"]*)">([^<]+)</g)].map(found => found[2]);
    for (const ad of ["Silmeler", "Fatura", "Cari", "Taksit", "Çek / Senet", "Stok", "Kasa ve Banka"]) assert.ok(secenekler.includes(ad), ad);
  });
});
