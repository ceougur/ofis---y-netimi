// 2.5.5 go-ekran — Gider Ödemesi formunun GÖNDERİM TABLOSU (sözleşme §3), bilgi satırları (iş emri 3.2), Alacak Yaz'ın Neden'i ve Değersiz Alacak sorusu (3.8), evrak penceresine geçen
// tarih ve açıklama (3.11), zil / takvim düğmesi (3.5), Karşılığını Yaz (3.4), mobil Ödeme gövdesi (3.9).
// İstemcinin GERÇEK kodu koşar (client/assets/hof-accounts.js, hof-promises.js, client/mobil/yazma.js); sahte sunucu sözleşmenin retlerini verir (fixtures/gider-sahte-sunucu.mjs).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   kutuyu carinin varsayılanından dolduran → "Düzelt: tür kayıttan" (Kira ↔ Yakıt) ve "işaretsiz kayıt işaretsiz kalır" kırmızı · varsayılanı her zaman gönderen → "dokunulmadan" kırmızı
//   gizli kutuyu gönderen → fatura / müşteri satırları 409 · fatura seçilen işaretli kayıtta false göndermeyen → 409 · ödeme gününün açık borcunu düzeltmede soran → istek sayısı 0 değil
//   Düzelt'in cümlesini karttan (avansLeft) kuran → hücre 4 (700 yerine 1.000) · geç gelen eski yanıtı yazan → 16.10 / 25.10 satırı 3.000 yerine 700 · tutar yazarken soran → istek sayısı 1 değil · onayda yeni kimlik kullanan → iki farklı kimlik
//   kutuyu borcun altındaki tutarda da gösteren → "yalnız borcu aşınca" · yanıt beklenirken işaretli kutuyu gizleyen → aynı hücrenin 16.10 adımı · silinecek karşılığı söylemeyen → "önceden söylenir" · kapama notunu yalnız change'de tazeleyen → "birlikte görünmez"
import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, test } from "node:test";
import vm from "node:vm";
import { GIDER_TURLERI, degersizSorusu, giderReddi } from "./fixtures/gider-sahte-sunucu.mjs";

const kaynak = name => fs.readFileSync(new URL(`../client/${name}`, import.meta.url), "utf8");
const tl = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);
class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data || {};
  }
}
const bekle = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms));

/** Formun gerektiği kadar sahte DOM'u: adlı kutular, kutunun sarmalı (hidden) ve insertAdjacentHTML ile eklenen [data-…] satırları. */
function sahteForm(fields) {
  const ek = new Map();
  const dinle = { change: [], input: [] };
  const node = (extra = {}) => ({ hidden: false, textContent: "", innerHTML: "", dataset: {}, ...extra });
  const ekle = (_, html) => {
    for (const [, ad] of html.matchAll(/<(?:p|div|small)\b[^>]*\s(data-[a-z-]+)/g)) ek.set(ad, node({ textContent: html.replace(/<[^>]*>/g, "") }));
  };
  const kutular = new Map(fields.map(field => {
    const sarmal = node({ insertAdjacentHTML: ekle, insertAdjacentElement() {} });
    return [field.name, { name: field.name, type: field.type || "text", value: field.type === "checkbox" ? "on" : field.type === "select" && !field.options.some(o => String(o.value) === String(field.value ?? "")) ? field.options[0]?.value : String(field.value ?? ""), checked: Boolean(field.value), options: field.options, closest: () => sarmal, sarmal, addEventListener() {}, setAttribute() {} }];
  }));
  const form = {
    dataset: {}, isConnected: true,
    addEventListener: (type, fn) => dinle[type]?.push(fn),
    querySelector: sel => {
      const ad = sel.match(/\[name="([^"]+)"\]/)?.[1];
      if (ad) return kutular.get(ad) || null;
      return ek.get(sel.match(/^\[(data-[a-z-]+)\]$/)?.[1]) || null;
    },
  };
  const oku = () => Object.fromEntries([...kutular].map(([ad, k]) => [ad, k.type === "checkbox" ? k.checked : k.value]));
  return {
    form, oku,
    dialog: { querySelector: sel => (sel === "form" ? form : form.querySelector(sel)) },
    yaz(ad, deger) {
      const k = kutular.get(ad);
      assert.ok(k, `formda '${ad}' kutusu var`);
      if (k.type === "checkbox") k.checked = deger;
      else k.value = deger;
      for (const fn of dinle.input) fn({ target: k });
      for (const fn of dinle.change) fn({ target: k });
    },
    tusla(ad, deger) {
      kutular.get(ad).value = deger;
      for (const fn of dinle.input) fn({ target: kutular.get(ad) });
    },
    gorunur: ad => Boolean(kutular.get(ad)) && !kutular.get(ad).sarmal.hidden,
    deger: ad => (kutular.get(ad)?.type === "checkbox" ? kutular.get(ad).checked : kutular.get(ad)?.value),
    satir: ad => {
      const n = ek.get(ad);
      return !n || n.hidden ? "" : (n.innerHTML || n.textContent).replace(/<\/p>\s*<p[^>]*>/g, " | ").replace(/<[^>]*>/g, "").trim();
    },
  };
}

const CARI = { id: "acc-1", refNo: "12", name: "Ahmet Yılmaz", type: "other", totals: { balance: 0 }, entries: [], ledger: [], plans: [], expenseDefault: "", expenseTypes: GIDER_TURLERI };
/**
 * İstemciyi kurar. cari: kartın yanıtı; acik: tarih → açık borç (sayı ya da { ms, open, received }); onizle: "tarih|tutar" → Düzelt'te işaretlenecek ödemenin gideri (sayı ya da
 * { ms, expense, received }); yanit: kayıt yanıtına eklenen alanlar; onay: soruya verilen yanıtlar.
 */
function istemci({ cari = {}, acik = {}, onizle = {}, oteki = {}, yanit = {}, onay = [], degersiz = null, posRefund = false } = {}) {
  const account = { ...CARI, ...cari };
  if (account.type === "customer") account.expenseTypes = cari.expenseTypes || [];
  const kayit = { istek: [], onizleme: [], oteki: [], soru: [], bildirim: [], evrak: [], form: null };
  let kimlik = 0;
  const HOF = {
    esc: value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), formatMoney: tl, formatDate: iso => String(iso || "").split("-").reverse().join("."),
    can: () => true, listGate: () => ({}), requestId: () => `istek-${++kimlik}`, whenReady() {}, on() {}, emit() {}, normalize: String, el: () => ({ addEventListener() {} }),
    fullDate: value => /^(19|2\d)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(value ?? "")), localToday: () => "2026-11-05",
    // Gerçeği (hof-core.js) yazım bitince ve yalnız tam tarihte bildirir.
    dateEntry: (root, selector, apply) => root.addEventListener("change", event => event.target.name === "date" && HOF.fullDate(event.target.value) && apply(event.target)),
    payMethods: () => [["cash", "Nakit"], ["bank", "Havale / EFT"], ["card", "Kredi Kartı"]].map(([value, label]) => ({ value, label })), methodLabel: String,
    office: { todayIso: () => "2026-11-05", amountText: value => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2 }).format(value) },
    ApiError, trashHint: () => "", toast: text => kayit.bildirim.push(text), toastError: error => { throw error; },
    confirm: async soru => (kayit.soru.push(soru), onay.shift() ?? false),
    cheques: { newFor: preset => kayit.evrak.push(preset) },
    formModal: options => { kayit.form = options; kayit.dom = sahteForm(options.fields); options.onOpen?.(kayit.dom.dialog); return {}; },
    modal: () => ({ dialog: { addEventListener() {}, querySelector: () => null }, close() {} }),
    api: async (url, options = {}) => {
      if (url.includes("/invoices")) return { invoices: [], returns: [] };
      if (url.includes("/open-payable")) {
        const q = new URL(url, "http://x").searchParams;
        const date = q.get("date");
        // Tutarlı soru: Düzelt'te kutusu konan ("set") ya da kalkan ("clear") ödeme, yeni ödemede kutu ("yeni") — S-258-136. oteki: "tarih|tutar" → gideri değişecek öbür ödemeler.
        if (q.get("amount")) {
          const anahtar = `${date}|${q.get("amount")}`;
          const others = oteki[anahtar] ? { others: oteki[anahtar] } : {};
          if (!q.get("payment") || q.get("box")) {
            kayit.oteki.push(`${q.get("box") || "yeni"} ${anahtar}`);
            return { date, ...(q.get("payment") ? {} : { open: 0, received: 0 }), ...others };
          }
          kayit.onizleme.push(`${q.get("payment")} ${anahtar}`);
          const deger = onizle[anahtar] ?? new Error("beklenmeyen ön okuma");
          await bekle(deger.ms || 0);
          if (deger instanceof Error) throw deger;
          return { date, expense: deger.expense ?? deger, received: deger.received ?? 0, ...(deger.returned ? { returned: deger.returned } : {}), ...others };
        }
        kayit.istek.push({ url, date });
        const cevap = acik[date] ?? 0;
        if (cevap instanceof Error) throw cevap;
        await bekle(cevap.ms || 0);
        return { date, open: cevap.open ?? cevap, received: cevap.received ?? 0 };
      }
      if (!options.method) return account;
      const body = JSON.parse(JSON.stringify(options.body));
      const id = url.match(/entries\/(.+)$/)?.[1];
      kayit.istek.push({ method: options.method, url, body, requestId: options.requestId });
      const red = giderReddi(body, { type: account.type, marked: account.entries.find(entry => entry.id === id)?.expense || null, posRefund }) || (degersiz && !body.writeOffOk ? degersizSorusu(degersiz) : null);
      if (red) throw new ApiError(red.error, red.status, red);
      return { ...account, entryId: id || "aentry-9", ...yanit };
    },
  };
  const kum = vm.createContext({ window: { HOF, addEventListener() {}, open() {} }, document: { addEventListener() {}, body: { contains: () => true } }, localStorage: { getItem: () => null, setItem() {} }, console, Intl, setTimeout, clearTimeout, URLSearchParams, encodeURIComponent });
  // Düzelt penceresi karttaki ✎ ile açılır; burada aynı işlev (editEntry) doğrudan çağrılır — kaynak değişmez, yalnız dışa açılır.
  vm.runInContext(kaynak("assets/hof-accounts.js").replace("HOF.accounts = {", "HOF.accounts = { testDuzenle: editEntry, testSil: deleteEntry,"), kum, { filename: "hof-accounts.js" });
  const ac = async (kind = "out", entryId = "") => {
    kayit.form = null;
    if (kind === "in") await HOF.accounts.collect(account.id);
    else if (kind === "out" && !entryId) await HOF.accounts.pay(account.id);
    else await HOF.accounts.testDuzenle(account, { kind, entry: account.entries.find(entry => entry.id === entryId) || null });
    await bekle(5);
    assert.ok(kayit.form, "form açıldı");
    return kayit.dom;
  };
  const kaydet = async () => {
    await kayit.form.onSubmit(kayit.dom.oku());
    return kayit.istek.filter(item => item.method).at(-1);
  };
  return { HOF, kayit, ac, kaydet, sorulan: () => kayit.istek.filter(item => item.date).map(item => item.date) };
}
const GIDER = ["expense", "expenseCode", "expenseDefault"];
const gider = body => Object.fromEntries(GIDER.filter(key => key in body).map(key => [key, body[key]]));
const odeme = more => ({ id: "aentry-1", kind: "out", source: "", amount: 9000, date: "2026-10-16", method: "cash", note: "", glReason: "", editable: true, ...more });
const isaretli = (more = {}) => odeme({ glReason: "rent", expense: { code: "rent", label: "Kira", amount: 9000, open: 0 }, ...more });

describe("Ödeme formu — gönderim tablosu (sözleşme §3)", () => {
  test("YENİ, kutu işaretli: expense, tür ve 'hep' kutusu; işaretsizken tür ve 'hep' görünmez", async () => {
    const c = istemci({ yanit: { expenseWritten: { amount: 9000, open: 0 } } });
    const f = await c.ac();
    assert.equal(c.kayit.form.fields.find(field => field.name === "expense")?.label, "Gider Ödemesi (Karşılığını da Yaz)");
    assert.deepEqual([f.gorunur("expense"), f.deger("expense"), f.gorunur("expenseCode"), f.gorunur("expenseDefault")], [true, false, false, false]);
    f.yaz("amount", "9.000");
    f.yaz("expense", true);
    assert.deepEqual([f.gorunur("expenseCode"), f.deger("expenseCode"), f.gorunur("expenseDefault"), f.deger("expenseDefault")], [true, "other", true, false]);
    f.yaz("expenseCode", "rent");
    f.yaz("expenseDefault", true);
    assert.deepEqual(gider((await c.kaydet()).body), { expense: true, expenseCode: "rent", expenseDefault: true });
    assert.deepEqual(c.kayit.bildirim, ["Ödeme kaydedildi; 9.000,00 TL gider karşılığı yazıldı."]);
  });
  test("YENİ, varsayılanı Kira olan cari: kutu işaretli, tür Kira gelir; TEK ödemenin kutusu kaldırılınca seçim durur, yalnız kendi kutusundan kapanır (hücre 5)", async () => {
    // Örnek: ev sahibine her ay kira, bir kez depozito (avans). "Hep işaretli gelsin" o ay kapansaydı sonraki ayın kirası işaretsiz gelirdi.
    const c = istemci({ cari: { expenseDefault: "rent" } });
    const f = await c.ac();
    assert.deepEqual([f.deger("expense"), f.deger("expenseCode"), f.deger("expenseDefault")], [true, "rent", true]);
    f.yaz("amount", "100");
    f.yaz("expense", false);
    assert.deepEqual([f.gorunur("expenseCode"), f.gorunur("expenseDefault"), f.deger("expenseDefault")], [false, true, true], "seçim görünür ve işaretli kalır");
    assert.deepEqual(gider((await c.kaydet()).body), { expense: false });
    const g = await c.ac();
    g.yaz("amount", "100");
    g.yaz("expense", false);
    g.yaz("expenseDefault", false);
    assert.deepEqual(gider((await c.kaydet()).body), { expense: false, expenseDefault: false }, "ikisi de kaldırılınca kapanır");
    const h = await c.ac();
    h.yaz("amount", "100");
    h.yaz("expenseDefault", false);
    h.yaz("expenseDefault", true);
    h.yaz("expense", false);
    assert.deepEqual(gider((await c.kaydet()).body), { expense: false }, "kaldırılıp geri işaretlenen seçim durur");
  });
  test("DÜZELT, dokunmadan: tür KAYITTAN (Kira; varsayılan Yakıt), varsayılan GÖNDERİLMEZ (hücre 6)", async () => {
    const c = istemci({ cari: { expenseDefault: "fuel", entries: [isaretli()] } });
    const f = await c.ac("out", "aentry-1");
    assert.deepEqual([f.deger("expense"), f.deger("expenseCode"), f.deger("expenseDefault")], [true, "rent", true]);
    assert.deepEqual(gider((await c.kaydet()).body), { expense: true, expenseCode: "rent" });
    assert.deepEqual([c.sorulan(), c.kayit.onizleme], [[], []], "düzeltmede açık borç sorulmaz");
  });
  test("DÜZELT, 'hep' kutusuna dokunulunca varsayılan gider", async () => {
    const c = istemci({ cari: { expenseDefault: "fuel", entries: [isaretli()] } });
    const f = await c.ac("out", "aentry-1");
    f.yaz("expenseDefault", false);
    assert.deepEqual(gider((await c.kaydet()).body), { expense: true, expenseCode: "rent", expenseDefault: false });
  });
  test("DÜZELT, varsayılanı işaretli caride İŞARETSİZ kayıt: kutu işaretsiz gelir, dokunmadan kaydedilince karşılık istenmez (hücre 7)", async () => {
    const c = istemci({ cari: { expenseDefault: "fuel", entries: [odeme({ avansLeft: 9000 })] } });
    const f = await c.ac("out", "aentry-1");
    assert.deepEqual([f.deger("expense"), f.deger("expenseCode")], [false, "fuel"]);
    assert.deepEqual(gider((await c.kaydet()).body), { expense: false });
  });
  test("Kapatılacak Fatura ya da Çek / Senet seçilince kutu gizlenir ve hiçbir gider alanı gitmez (hücre 8)", async () => {
    const c = istemci({ cari: { expenseDefault: "rent", refundables: [{ id: "inv-1", type: "invoice", refundKind: "out", label: "İade", amount: 50, left: 50 }] } });
    const f = await c.ac();
    f.yaz("amount", "50");
    for (const [ad, deger, geri] of [["method", "cheque", "bank"], ["invoiceId", "inv-1", ""]]) {
      f.yaz(ad, deger);
      assert.deepEqual([f.gorunur("expense"), f.gorunur("expenseCode"), f.gorunur("expenseDefault"), f.satir("data-expense-note")], [false, false, false, ""], ad);
      if (ad === "invoiceId") assert.deepEqual(gider((await c.kaydet()).body), {}, "gizli kutunun değeri gönderilmez");
      f.yaz(ad, geri);
      assert.equal(f.gorunur("expense"), true, `${ad} geri alınınca kutu yeniden görünür`);
    }
    assert.deepEqual(c.sorulan(), ["2026-11-05"], "yol / fatura değişince yeniden sorulmaz");
  });
  test("DÜZELT, işaretli kayıtta fatura seçilirse yalnız expense: false gider; işaretsiz kayıtta hiçbiri (hücre 9)", async () => {
    for (const [entry, beklenen] of [[isaretli({ invoiceId: "inv-1" }), { expense: false }], [odeme({ invoiceId: "inv-1" }), {}]]) {
      const c = istemci({ cari: { expenseDefault: "rent", entries: [entry] } });
      const f = await c.ac("out", "aentry-1");
      assert.equal(f.gorunur("expense"), false);
      assert.deepEqual(gider((await c.kaydet()).body), beklenen);
    }
  });
  test("Müşteri carisinde kutu yok, cümle var; türü sonradan Müşteri olmuş işaretli kayıtta da kutu yok ve alan gitmez (hücre 19)", async () => {
    const c = istemci({ cari: { type: "customer" } });
    const f = await c.ac();
    assert.equal(c.kayit.form.fields.some(field => GIDER.includes(field.name)), false);
    assert.equal(f.satir("data-customer-out-note"), "Müşteriye ödeme iade ya da avans olarak yazılır.");
    f.yaz("amount", "50");
    assert.deepEqual(gider((await c.kaydet()).body), {});
    const d = istemci({ cari: { type: "customer", entries: [isaretli()], refundables: [{ id: "inv-1", type: "invoice", refundKind: "out", label: "İade", amount: 50, left: 50 }] } });
    const g = await d.ac("out", "aentry-1");
    assert.equal(g.satir("data-customer-out-note"), "Bu ödeme Gider Ödemesi olarak yazılmış; tutarını değiştirirseniz gider karşılığı da değişir.");
    assert.deepEqual(gider((await d.kaydet()).body), {});
    g.yaz("invoiceId", "inv-1");
    assert.equal(g.satir("data-customer-out-note"), "Kaydedince 9.000,00 TL gider karşılığı silinir; ödeme seçilen belgeye yazılır.");
    assert.deepEqual(gider((await d.kaydet()).body), { expense: false });
    const kapanmis = isaretli({ expense: { code: "rent", label: "Kira", amount: 0, open: 9000 } });
    assert.equal((await istemci({ cari: { type: "customer", entries: [kapanmis] } }).ac("out", "aentry-1")).satir("data-customer-out-note"), "", "karşılığı olmayan ödemede 'karşılığı da değişir' denmez");
  });
  test("POS İadesi satırının düzeltmesinde ve Tahsilat'ta kutu yok; tür listesi vermeyen sunucuda da yok", async () => {
    const pos = istemci({ posRefund: true, cari: { entries: [odeme({ method: "card", finRef: "pos-1" })] } });
    await pos.ac("out", "aentry-1");
    assert.equal(pos.kayit.form.fields.some(field => field.name === "expense"), false);
    const kart = istemci({ cari: { entries: [odeme({ method: "card", finRef: "bacc-1" })] } });
    await kart.ac("out", "aentry-1");
    assert.equal(kart.kayit.form.fields.some(field => field.name === "expense"), true, "kredi kartıyla ödemede kutu var");
    const tahsilat = istemci();
    await tahsilat.ac("in");
    assert.equal(tahsilat.kayit.form.fields.some(field => field.name === "expense"), false);
    const eski = istemci({ cari: { expenseTypes: undefined, expenseDefault: undefined } });
    const f = await eski.ac();
    f.yaz("amount", "5");
    assert.deepEqual(gider((await eski.kaydet()).body), {});
  });
  test("Bildirim: karşılık 0 ise 'açık borcu kapattı'; düzeltmede 'Hareket düzeltildi'", async () => {
    const c = istemci({ cari: { expenseDefault: "rent" }, yanit: { expenseWritten: { amount: 0, open: 9000 } } });
    (await c.ac()).yaz("amount", "9000");
    await c.kaydet();
    assert.deepEqual(c.kayit.bildirim, ["Ödeme kaydedildi; açık borcu kapattı, gider karşılığı yazılmadı."]);
    // Düzelt: karşılık DEĞİŞTİYSE söylenir; dokunmadan kaydedilince "yazıldı" denmez.
    for (const [entry, amount, beklenen] of [
      [isaretli(), 7000, "Hareket düzeltildi; gider karşılığı 7.000,00 TL oldu."],
      [isaretli(), 0, "Hareket düzeltildi; gider karşılığı silindi."],
      [isaretli(), 9000, "Hareket düzeltildi. Bakiye ₺0,00."],
      [odeme({ avansLeft: 9000 }), 9000, "Hareket düzeltildi; 9.000,00 TL gider karşılığı yazıldı."],
    ]) {
      const d = istemci({ cari: { entries: [entry] }, yanit: { expenseWritten: { amount, open: 9000 - amount } } });
      await d.ac("out", "aentry-1");
      await d.kaydet();
      assert.deepEqual(d.kayit.bildirim, [beklenen]);
    }
    // 2.5.7 (A12): ödeme borcu değil, sonradan alınan parayı kapatmışsa bildirim de öyle söyler; yalnız bir kısmı o parayla dönmüşse borcu da söyler.
    for (const [returned, kapanan] of [[9000, "sonradan aldığınız parayla"], [4000, "açık borcunuzla ve sonradan aldığınız parayla"]]) {
      const e = istemci({ cari: { entries: [odeme()] }, onizle: { "2026-10-16|9000": { expense: 0, returned } }, yanit: { expenseWritten: { amount: 0, open: 9000 } } });
      (await e.ac("out", "aentry-1")).yaz("expense", true);
      await bekle(5);
      await e.kaydet();
      assert.deepEqual(e.kayit.bildirim, [`Hareket düzeltildi; ödeme ${kapanan} kapanmış, gider karşılığı yazılmadı.`]);
    }
  });
  test("Silme sorusu yalnız silinecek karşılık varsa söyler", async () => {
    for (const [amount, var_] of [[9000, true], [0, false]]) {
      const entry = isaretli({ expense: { code: "rent", label: "Kira", amount, open: 9000 - amount } });
      const c = istemci({ cari: { entries: [entry] } });
      await c.HOF.accounts.testSil(CARI, entry);
      assert.equal(/Gider karşılığı da birlikte silinir\./.test(c.kayit.soru[0].message), var_, String(amount));
    }
  });
});

const KDV = "KDV'li faturanız varsa Fatura → Hizmet ve Gider Alışı ile girin; bu kutu KDV indirmez.";
const NET = "Net ödemeyi kaydeder; stopaj ve bordro için mali müşavirinize danışın.";
describe("Ödeme formu — bilgi satırları (iş emri 3.2)", () => {
  const yeni = async (acik, { tutar = "12.000", isaret = true, tur = "office" } = {}) => {
    const c = istemci({ acik: { "2026-11-05": acik } });
    const f = await c.ac();
    f.yaz("amount", tutar);
    if (isaret) {
      f.yaz("expense", true);
      f.yaz("expenseCode", tur);
    }
    return f.satir("data-expense-note");
  };
  test("YENİ: kutu yalnız tutar açık borcu aşınca görünür; gizliyken gider alanı gitmez; okunamayan borçta görünür (kullanıcı kararı 28.11)", async () => {
    const borclu = { totals: { balance: -3000 } };
    const c = istemci({ cari: borclu, acik: { "2026-11-05": 3000, "2026-10-16": { ms: 30, open: 0 } } });
    const f = await c.ac();
    const gorunen = [];
    for (const tutar of ["", "3", "3.000", "3.000,01"]) gorunen.push((f.tusla("amount", tutar), f.gorunur("expense")));
    assert.deepEqual(gorunen, [false, false, false, true]);
    f.yaz("expense", true);
    assert.match(f.satir("data-expense-note"), /açık borcunuz 3\.000,00 TL; ödemenin 0,01 TL'si gider karşılığı yazılır/);
    f.yaz("amount", "2.000");
    assert.deepEqual([f.gorunur("expense"), f.gorunur("expenseCode"), f.satir("data-expense-note"), f.satir("data-fifo-note") !== ""], [false, false, "", true], "borcu aşmayan tutar: kutu yok, kapama notu var");
    assert.deepEqual(gider((await c.kaydet()).body), {});
    f.yaz("amount", "12.000");
    f.yaz("date", "2026-10-16");
    assert.equal(f.gorunur("expense"), true, "yeni günün yanıtı beklenirken işaretli kutu kaybolmaz");
    assert.deepEqual(gider((await c.kaydet()).body), { expense: true, expenseCode: "other", expenseDefault: false });
    // Tarihten hemen sonra yazılan tutar yanıtı beklemez: kutu bilinen son borca göre görünür.
    const hizli = await istemci({ cari: borclu, acik: { "2026-11-05": 3000, "2026-10-16": { ms: 30, open: 0 } } }).ac();
    hizli.yaz("date", "2026-10-16");
    assert.equal(hizli.gorunur("expense"), false);
    hizli.yaz("amount", "12.000");
    assert.equal(hizli.gorunur("expense"), true);
    const okunamadi = istemci({ cari: borclu, acik: { "2026-11-05": new Error("kopuk") } });
    assert.equal((await okunamadi.ac()).gorunur("expense"), true);
    // "Hep işaretli" cari: yanıttan önce kaydeden kullanıcının işareti düşmez; borç tutarı karşılıyorsa kutu gizlenir.
    const hep = istemci({ cari: { ...borclu, expenseDefault: "rent" }, acik: { "2026-11-05": { ms: 40, open: 12000 } } });
    const g = await hep.ac();
    assert.equal(g.gorunur("expense"), false);
    g.yaz("amount", "12.000");
    assert.deepEqual(gider((await hep.kaydet()).body), { expense: true, expenseCode: "rent", expenseDefault: true });
    await bekle(60);
    assert.equal(g.gorunur("expense"), false);
    assert.deepEqual(gider((await hep.kaydet()).body), {});
  });
  test("YENİ, borcumuz ödeme gününden SONRA: işaretsizde 'borcu kapatmıyor' denmez; işaretlide sonraki borcun açık kalacağı yazılır", async () => {
    const c = istemci({ cari: { totals: { balance: -3000 } }, acik: { "2026-11-05": 3000, "2026-10-16": 0 } });
    const f = await c.ac();
    f.yaz("amount", "3.000");
    f.yaz("date", "2026-10-16");
    await bekle(5);
    assert.deepEqual([f.gorunur("expense"), f.satir("data-expense-note"), f.satir("data-fifo-note") !== ""], [true, "", true]);
    f.yaz("expense", true);
    assert.equal(f.satir("data-expense-note"), `Bu tarihte açık borcunuz yok: ödemenin tamamı gider karşılığı yazılır, sonraki tarihli borcunuz açık kalır. | ${KDV}`);
    f.yaz("expense", false);
    f.yaz("amount", "12.000");
    assert.equal(f.satir("data-expense-note"), "Ödemenin borcunuzu aşan kısmı gider ise kutuyu işaretleyin; işaretlemezseniz cari size borçlu (verilen avans) yazılır.", "sonraki borcu da aşan işaretsiz ödeme");
  });
  test("YENİ, cariden alınmış para (S-255-37 = A): kutu görünür; iki hâl de ne olacağını söyler", async () => {
    const c = istemci({ cari: { totals: { balance: -50000 } }, acik: { "2026-11-05": { open: 0, received: 50000 }, "2026-10-16": { open: 3000, received: 50000 } } });
    const f = await c.ac();
    f.yaz("amount", "20.000");
    assert.deepEqual([f.gorunur("expense"), f.satir("data-expense-note")], [true, "İşaretlemezseniz ödeme, bu cariden aldığınız 50.000,00 TL borcunuzdan düşer."]);
    f.yaz("expense", true);
    assert.equal(f.satir("data-expense-note"), `Ödemenin tamamı gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır. | ${KDV}`);
    assert.deepEqual(gider((await c.kaydet()).body), { expense: true, expenseCode: "other", expenseDefault: false });
    // Alacak Yaz 3.000 de varsa önce o kapanır; onu aşmayan tutarda kutu yine görünmez.
    f.yaz("date", "2026-10-16");
    await bekle(5);
    f.yaz("amount", "12.000");
    assert.equal(f.satir("data-expense-note"), `Bu caride açık borcunuz 3.000,00 TL; ödemenin 9.000,00 TL'si gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır. | ${KDV}`);
    f.yaz("amount", "3.000");
    assert.equal(f.gorunur("expense"), false);
    // İşaretsiz ödeme alınan parayı aşarsa artanı avanstır; cümle ikisini de söyler (bağımsız göz B-6).
    f.yaz("expense", false);
    f.yaz("date", "2026-11-05");
    await bekle(5);
    f.yaz("amount", "70.000");
    assert.equal(f.satir("data-expense-note"), "İşaretlemezseniz ödemenin 50.000,00 TL'si bu cariden aldığınız paradan düşer, kalan 20.000,00 TL verilen avans yazılır.");
  });
  test("YENİ: gider satırı ile 'en eski açık borcu kapatır' notu birlikte görünmez — tutar yazılırken ve açık borç yanıtı gelince de", async () => {
    const borclu = { totals: { balance: -3000 } };
    const ikisi = f => [f.satir("data-expense-note") !== "", f.satir("data-fifo-note") !== ""];
    // İşaretlendi, tutar borcun altına indi (kutu gizli), sonra borçsuz bir güne geçildi: kutu yanıtla geri gelir.
    const f = await istemci({ cari: borclu, acik: { "2026-11-05": 3000, "2026-10-16": { ms: 10, open: 0 } } }).ac();
    f.yaz("amount", "12.000");
    f.yaz("expense", true);
    assert.deepEqual(ikisi(f), [true, false]);
    f.yaz("amount", "2.000");
    assert.deepEqual(ikisi(f), [false, true]);
    f.yaz("date", "2026-10-16");
    await bekle(30);
    assert.deepEqual([f.gorunur("expense"), ...ikisi(f)], [true, true, false]);
    // "Hep işaretli" cari: tutar tuş tuş yazılırken (change yok).
    const g = await istemci({ cari: { ...borclu, expenseDefault: "rent" }, acik: { "2026-11-05": 3000 } }).ac();
    g.tusla("amount", "12.000");
    assert.deepEqual(ikisi(g), [true, false]);
    g.tusla("amount", "2.000");
    assert.deepEqual(ikisi(g), [false, true]);
  });
  test("YENİ: kullanıcının işaretlediği kutu, tarih değişip yeni yanıt beklenirken gizlenmez ve işaret gider (borç önce okunamamış olsa da)", async () => {
    const c = istemci({ cari: { totals: { balance: -3000 } }, acik: { "2026-11-05": new Error("kopuk"), "2026-10-16": { ms: 40, open: 0 } } });
    const f = await c.ac();
    f.yaz("amount", "2.000");
    f.yaz("expense", true);
    f.yaz("date", "2026-10-16");
    assert.equal(f.gorunur("expense"), true);
    assert.deepEqual(gider((await c.kaydet()).body), { expense: true, expenseCode: "other", expenseDefault: false });
  });
  test("DÜZELT, işaretli kayıt: kutu kaldırılınca ya da belge seçilince silinecek karşılık önceden söylenir", async () => {
    const refundables = [{ id: "inv-1", type: "invoice", refundKind: "out", label: "İade", amount: 50, left: 50 }];
    for (const [amount, open, satir] of [[6000, 2000, "Kaydedince 6.000,00 TL gider karşılığı silinir; "], [0, 8000, ""]]) {
      const f = await istemci({ cari: { refundables, entries: [isaretli({ amount: 8000, expense: { code: "office", label: "Kırtasiye", amount, open } })] } }).ac("out", "aentry-1");
      f.yaz("expense", false);
      assert.equal(f.satir("data-expense-note"), satir && `${satir}ödemenin açık borcunuzu aşan kısmı cariye verilen avans olarak kalır.`, "avansın tutarı sonraki borca ve yeni tutara bağlıdır: söylenmez");
      f.yaz("expense", true);
      f.yaz("invoiceId", "inv-1");
      assert.deepEqual([f.gorunur("expense"), f.satir("data-expense-note")], [false, satir && `${satir}ödeme seçilen belgeye yazılır.`]);
    }
  });
  test("YENİ, işaretli: açık borç 3.000 / 12.000 / 0", async () => {
    assert.equal(await yeni(3000), `Bu caride açık borcunuz 3.000,00 TL; ödemenin 9.000,00 TL'si gider karşılığı yazılır. | ${KDV}`);
    assert.equal(await yeni(12000), "", "borcu aşmayan tutarda kutu da satırı da yok");
    assert.equal(await yeni(0), KDV);
    assert.equal(await yeni(3000, { tur: "rent" }), `Bu caride açık borcunuz 3.000,00 TL; ödemenin 9.000,00 TL'si gider karşılığı yazılır. | ${NET} | ${KDV}`);
    assert.equal(await yeni(0, { tur: "salary" }), `${NET} | ${KDV}`);
  });
  test("YENİ, işaretsiz: açık borç yoksa uyarı, varsa (tutardan küçük de olsa) satır yok", async () => {
    assert.equal(await yeni(0, { isaret: false }), "Bu ödeme açık bir borcu kapatmıyor. Gider ise kutuyu işaretleyin; işaretlemezseniz cari size borçlu (verilen avans) yazılır.");
    assert.equal(await yeni(3000, { isaret: false }), "");
  });
  test("Tarih değişince yeniden sorulur, tutar yazarken sorulmaz, geç gelen eski yanıt yenisini ezmez, hata satırı boş bırakır (hücre 3)", async () => {
    const c = istemci({ acik: { "2026-11-05": { ms: 40, open: 700 }, "2026-10-16": 0, "2026-10-25": 3000, "2026-10-26": new Error("kopuk") } });
    const f = await c.ac();
    for (const metin of ["1", "12", "12.", "12.000"]) f.tusla("amount", metin);
    f.yaz("expense", true);
    f.yaz("date", "2026-10-16");
    await bekle(60);
    assert.equal(f.satir("data-expense-note"), KDV, "16.10'da açık borç yok (05.11'in geç gelen 700'ü yazılmaz)");
    f.yaz("date", "0202-10-25");
    f.yaz("date", "2026-10-25");
    await bekle(5);
    assert.match(f.satir("data-expense-note"), /açık borcunuz 3\.000,00 TL; ödemenin 9\.000,00 TL'si/);
    f.yaz("date", "2026-10-26");
    await bekle(5);
    assert.equal(f.satir("data-expense-note"), KDV);
    assert.deepEqual(c.sorulan(), ["2026-11-05", "2026-10-16", "2026-10-25", "2026-10-26"]);
  });
  test("Öbür ödemelerin gideri (S-258-136): yeni ödemede, kutu konurken ve kalkarken yazılır; en çok üçü tek tek; kutu yoksa, tutar yazılırken ve değişen yoksa yazılmaz", async () => {
    const OTEKI = (date, amount, from, to) => ({ date, amount, from, to });
    const cikar = "20.10.2026 tarihli 4.000,00 TL ödemenin gider tutarı da 0,00 TL'den 4.000,00 TL'ye çıkar.";
    const iner = "20.10.2026 tarihli 4.000,00 TL ödemenin gider tutarı da 4.000,00 TL'den 0,00 TL'ye iner.";
    const son = f => f.satir("data-expense-note").split(" | ").filter(satir => /tarihli|daha/.test(satir));
    const yeni = istemci({ acik: { "2026-11-05": 0 }, oteki: { "2026-11-05|8000": [OTEKI("2026-10-20", 4000, 0, 4000)], "2026-11-05|9000": ["2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23", "2026-10-24"].map(date => OTEKI(date, 4000, 0, 4000)) } });
    const f = await yeni.ac();
    f.yaz("amount", "8.000");
    await bekle(2);
    assert.deepEqual([son(f), yeni.kayit.oteki], [[], []], "kutu işaretsizken sorulmaz");
    f.yaz("expense", true);
    await bekle(2);
    assert.deepEqual([son(f), yeni.kayit.oteki], [[cikar], ["yeni 2026-11-05|8000"]]);
    for (const metin of ["9", "9.", "9.000"]) f.tusla("amount", metin);
    assert.deepEqual([son(f), yeni.kayit.oteki.length], [[], 1], "tutar yazılırken eski cümle durmaz, sorulmaz");
    f.yaz("amount", "9.000");
    await bekle(2);
    assert.deepEqual([son(f).length, son(f)[0], son(f)[3]], [4, cikar, "2 ödemenin daha gider tutarı değişir."]);
    f.yaz("expense", false);
    await bekle(2);
    assert.deepEqual([son(f), yeni.kayit.oteki.length], [[], 2]);

    const konur = istemci({ cari: { entries: [odeme({ amount: 8000 })] }, onizle: { "2026-10-16|8000": 2000 }, oteki: { "2026-10-16|8000": [OTEKI("2026-10-20", 4000, 0, 4000)] } });
    const g = await konur.ac("out", "aentry-1");
    g.yaz("expense", true);
    await bekle(2);
    assert.deepEqual(g.satir("data-expense-note").split(" | ").slice(0, 2), ["Ödemenin 2.000,00 TL'si gider karşılığı yazılır.", cikar]);

    const kalkar = istemci({ cari: { entries: [isaretli({ amount: 8000 })] }, oteki: { "2026-10-16|8000": [OTEKI("2026-10-20", 4000, 4000, 0)] } });
    const h = await kalkar.ac("out", "aentry-1");
    await bekle(2);
    assert.deepEqual([son(h), kalkar.kayit.oteki], [[], []], "işaretli ödeme dokunulmadan açılınca sorulmaz");
    h.yaz("expense", false);
    await bekle(2);
    assert.deepEqual([son(h), kalkar.kayit.oteki], [[iner], ["clear 2026-10-16|8000"]]);
    h.yaz("expense", true);
    await bekle(2);
    assert.deepEqual([son(h), kalkar.kayit.oteki.length], [[], 1]);
  });
  test("DÜZELT, işaretsiz kayıt: kutu işaretlenince cümle KAYDEDİNCE YAZILACAK gideri söyler (sunucudan); tutar ve tarih değişince yeniden okunur (hücre 4; S-255-37 = A)", async () => {
    const GENEL = "Açık borcunuzu aşan kısım gider karşılığı yazılır.";
    const c = istemci({
      cari: { entries: [odeme({ amount: 5000, avansLeft: 700 })] },
      onizle: { "2026-10-16|5000": 1000, "2026-10-16|6000": 2000, "2026-10-17|6000": 0, "2026-10-17|20000": { expense: 20000, received: 50000 }, "2026-10-17|11000": { expense: 0, returned: 11000 }, "2026-10-17|12000": { expense: 0, returned: 4000 }, "2026-10-17|13000": { expense: 1000, returned: 12000 }, "2026-10-17|7000": new Error("kopuk"), "2026-10-17|8000": { ms: 30, expense: 100 }, "2026-10-17|9000": 300 },
    });
    const f = await c.ac("out", "aentry-1");
    const satir = () => f.satir("data-expense-note").split(" | ")[0];
    assert.deepEqual([satir(), c.kayit.onizleme], ["", []], "işaretlenmeden satır ve istek yok");
    f.yaz("expense", true);
    assert.equal(satir(), GENEL, "yanıt gelene dek tutar söylenmez (karttaki 700 değil)");
    const degis = async (ad, deger) => { f.yaz(ad, deger); await bekle(2); return satir(); };
    await bekle(2);
    assert.equal(satir(), "Ödemenin 1.000,00 TL'si gider karşılığı yazılır.");
    for (const metin of ["6", "6.", "6.000"]) f.tusla("amount", metin);
    assert.deepEqual([satir(), c.kayit.onizleme.length], [GENEL, 1], "tutar yazılırken sorulmaz, eski tutar da söylenmez");
    assert.equal(await degis("amount", "6.000"), "Ödemenin 2.000,00 TL'si gider karşılığı yazılır.");
    assert.equal(await degis("date", "2026-10-17"), "Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz.");
    assert.equal(await degis("amount", "20.000"), "Ödemenin 20.000,00 TL'si gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır.");
    // 2.5.7 (A12): kapanan şey borç değil, ödemeden sonra alınan parayla dönen avanstır.
    assert.equal(await degis("amount", "11.000"), "Ödeme, bu cariden sonradan aldığınız parayla kapanmış; gider karşılığı yazılmaz.");
    assert.equal(await degis("amount", "12.000"), "Ödeme, açık borcunuzla ve bu cariden sonradan aldığınız parayla kapanmış; gider karşılığı yazılmaz.");
    assert.equal(await degis("amount", "13.000"), "Ödemenin 1.000,00 TL'si gider karşılığı yazılır.");
    assert.equal(await degis("amount", "7.000"), GENEL, "okunamadı: tutar söylenmez");
    // Geç gelen eski yanıt yenisini ezmez.
    assert.equal(await degis("amount", "8.000"), GENEL);
    assert.equal(await degis("amount", "9.000"), "Ödemenin 300,00 TL'si gider karşılığı yazılır.");
    await bekle(40);
    assert.equal(satir(), "Ödemenin 300,00 TL'si gider karşılığı yazılır.");
    assert.equal(c.kayit.onizleme[0], "aentry-1 2026-10-16|5000");
    assert.deepEqual(gider((await c.kaydet()).body), { expense: true, expenseCode: "other" });
  });
  test("DÜZELT, işaretli kayıt: açık borca giden kısım sabit, kalan formdaki tutara göre; açık kısım 0 ise satır yok", async () => {
    const c = istemci({ cari: { entries: [isaretli({ amount: 12000, expense: { code: "office", label: "Kırtasiye", amount: 9000, open: 3000 } })] } });
    const f = await c.ac("out", "aentry-1");
    f.yaz("amount", "10.000");
    assert.equal(f.satir("data-expense-note"), `Ödemenin 3.000,00 TL'si açık borcu kapattı; kalan 7.000,00 TL gider karşılığıdır. | ${KDV}`);
    for (const tutar of ["3.000", "2.000"]) {
      f.yaz("amount", tutar);
      assert.equal(f.satir("data-expense-note"), `Ödemenin tamamı açık borcu kapatır; gider karşılığı yazılmaz. | ${KDV}`, tutar);
    }
    const g = await istemci({ cari: { entries: [isaretli()] } }).ac("out", "aentry-1");
    assert.equal(g.satir("data-expense-note"), `${NET} | ${KDV}`);
  });
  test("Kutu işaretliyken 'en eski açık borcu kapatır' notu gizli, işaretsizken görünür", async () => {
    const f = await istemci({ cari: { totals: { balance: -3000 } }, acik: { "2026-11-05": 3000 } }).ac();
    assert.match(f.satir("data-fifo-note"), /^Bu ödeme carinin vadesi en önce gelen açık borcundan/);
    f.yaz("amount", "12.000");
    f.yaz("expense", true);
    assert.equal(f.satir("data-fifo-note"), "");
  });
});

describe("Alacak Yaz: Neden ve Değersiz Alacak sorusu (iş emri 3.8)", () => {
  const alacak = more => ({ id: "aentry-1", kind: "credit", source: "", amount: 1750, date: "2026-10-16", note: "", glReason: "", editable: true, ...more });
  test("Müşteride Neden: Diğer (varsayılan), İndirim / İskonto; Düzelt'te kayıttan gelir (hücre 15); Tedarikçide yok (hücre 16)", async () => {
    const c = istemci({ cari: { type: "customer" } });
    const f = await c.ac("credit");
    assert.deepEqual(JSON.parse(JSON.stringify(c.kayit.form.fields.find(field => field.name === "reason"))), { name: "reason", label: "Neden", type: "select", value: "", options: [{ value: "", label: "Diğer" }, { value: "discount", label: "İndirim / İskonto" }] });
    f.yaz("amount", "10");
    assert.equal((await c.kaydet()).body.reason, "");
    f.yaz("reason", "discount");
    assert.equal((await c.kaydet()).body.reason, "discount");
    const d = istemci({ cari: { type: "customer", entries: [alacak({ glReason: "discount" })] } });
    await d.ac("credit", "aentry-1");
    assert.equal((await d.kaydet()).body.reason, "discount");
    for (const type of ["supplier", "other"]) {
      const t = istemci({ cari: { type } });
      (await t.ac("credit")).yaz("amount", "640");
      assert.equal("reason" in (await t.kaydet()).body, false, type);
    }
  });
  test("Düzelt'te yön Borç'a çevrilince gizlenir ve gönderilmez; açılış satırında ve Borç Yaz'da yok", async () => {
    const c = istemci({ cari: { type: "customer", entries: [alacak({ glReason: "discount" })] } });
    const f = await c.ac("credit", "aentry-1");
    f.yaz("kind", "debt");
    assert.equal(f.gorunur("reason"), false);
    assert.equal("reason" in (await c.kaydet()).body, false);
    f.yaz("kind", "credit");
    assert.equal(f.gorunur("reason"), true);
    const a = istemci({ cari: { type: "customer", openingEntryId: "aentry-1", entries: [alacak()] } });
    await a.ac("credit", "aentry-1");
    assert.equal("reason" in (await a.kaydet()).body, false, "açılış satırı");
    const b = istemci({ cari: { type: "customer" } });
    const g = await b.ac("debt");
    g.yaz("amount", "5");
    assert.equal("reason" in (await b.kaydet()).body, false, "Borç Yaz");
  });
  test("Yardım metinleri: faturasız düzeltme, KDV ayrılmaz", async () => {
    const son = "Faturalı alım ve satışı Fatura'dan girin; Alacak Yaz / Borç Yaz faturasız düzeltme içindir (KDV ayrılmaz).";
    const c = istemci();
    await c.ac("debt");
    assert.equal(c.kayit.form.intro, `Cari size borçlanır. Kasa'ya yazılmaz. ${son}`);
    await c.ac("credit");
    assert.equal(c.kayit.form.intro, `Siz cariye borçlanırsınız. Kasa'ya yazılmaz. ${son}`);
  });
  test("Değersiz Alacak sorusu: sunucunun cümlesi; Vazgeç'te yazılmaz, onayda AYNI istek kimliğiyle writeOffOk (hücre 17)", async () => {
    const c = istemci({ cari: { type: "customer" }, degersiz: 300, onay: [false, true] });
    (await c.ac("credit")).yaz("amount", "500");
    await assert.rejects(c.kaydet(), /^Error: Kaydedilmedi\.$/);
    assert.deepEqual([c.kayit.istek.length, c.kayit.istek[0].body.writeOffOk], [1, undefined]);
    const son = await c.kaydet();
    assert.equal(son.body.writeOffOk, true);
    assert.deepEqual([...new Set(c.kayit.istek.map(item => item.requestId))].length, 1, "tek istek kimliği");
    assert.deepEqual([c.kayit.soru[0].title, c.kayit.soru[0].confirmLabel, c.kayit.soru[0].cancelLabel], ["Değersiz Alacak Var", "Yine de Kaydet", "Vazgeç"]);
    assert.match(c.kayit.soru[0].message, /cariyi 300 TL alacaklı yapacak/);
  });
});

describe("Evrak penceresine tarih ve açıklama (iş emri 3.11)", () => {
  test("Tahsilat ve Ödeme'den Çek / Senet: tarih, açıklama, tutar geçer; gider alanı geçmez (hücre 20)", async () => {
    for (const [kind, direction, date] of [["in", "in", "2026-11-02"], ["out", "out", "2026-11-03"]]) {
      const c = istemci({ cari: { expenseDefault: "rent" } });
      const f = await c.ac(kind);
      f.yaz("amount", "640,00");
      f.yaz("date", date);
      f.yaz("note", "kapora");
      f.yaz("method", "cheque");
      await c.kaydet();
      await bekle(200);
      assert.deepEqual(JSON.parse(JSON.stringify(c.kayit.evrak)), [{ direction, account: { id: "acc-1", name: "Ahmet Yılmaz" }, amount: "640,00", invoiceId: "", date, note: "kapora" }]);
      assert.equal(c.kayit.istek.filter(item => item.method).length, 0);
    }
  });
});

describe("Mobil Ödeme gövdesi ve notu (iş emri 3.9)", () => {
  test("kutu işaretliyse expense ve tür; işaretsizse yalnız expense: false; müşteride hiçbiri; varsayılan gönderilmez", async () => {
    globalThis.window ||= { localStorage: null };
    const mobil = await import("../client/mobil/yazma.js");
    assert.equal(typeof mobil.giderAlanlari, "function", "mobil gider alanları");
    const form = { type: "other", expenseTypes: GIDER_TURLERI, expenseDefault: "rent" };
    assert.deepEqual(mobil.giderAlanlari({ target: form, checked: true, code: "rent" }), { expense: true, expenseCode: "rent" });
    assert.deepEqual(mobil.giderAlanlari({ target: form, checked: false, code: "rent" }), { expense: false });
    assert.deepEqual(mobil.giderAlanlari({ target: { ...form, type: "customer", expenseTypes: [] }, checked: true, code: "rent" }), {});
    assert.deepEqual(mobil.giderAlanlari({ target: { type: "supplier" }, checked: true, code: "rent" }), {}, "tür listesi vermeyen sunucu");
    const gun = " Kayıt bugünün tarihiyle (ofis sunucusunun günü) yazılır.";
    assert.equal(mobil.bilgiNotu({ pay: true, balance: -500, gider: true }), `Açık borcunuz varsa önce o kapanır, kalanı gider yazılır.${gun}`);
    assert.equal(mobil.bilgiNotu({ pay: true, balance: -500 }), `Ödeme carinin en eski açık borcunu kapatır; fatura seçilmez.${gun}`);
  });
});
