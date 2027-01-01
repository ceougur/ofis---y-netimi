// Tarayıcısız telefon: client/mobil/app.js'in GERÇEK kodu, client/mobil/index.html'in gerçek gövdesi ve verilen sunucu (gerçek HTTP). Tarayıcının yerine yalnız
// uygulamanın kullandığı kadar DOM vardır. GÖREMEDİĞİ: yerleşim, kaydırma, görünüm ve IntersectionObserver'ın kendiliğinden tetiklenmesi (dibe yaklaşmayı test
// `dibeIn()` ile söyler); onlar test/e2e/senaryo-mobil-liste-258.mjs'te. Tek süreçte aynı anda TEK telefon açık olur (uygulama genel `document`'i okur).
import { readFileSync } from "node:fs";
import { ozetPaketle } from "../../server/lib/mobile-ozet.mjs";

const BOS = new Set(["meta", "link", "input", "img", "br", "hr"]);
const VARLIK = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: "\u00a0" };
const coz = metin => metin.replace(/&(#?\w+);/g, (hepsi, ad) => VARLIK[ad] ?? hepsi);
const nitelikAdi = ad => `data-${ad.replace(/[A-Z]/g, harf => `-${harf.toLowerCase()}`)}`;

class Oge {
  constructor(belge, etiket) {
    Object.assign(this, { belge, tagName: etiket.toUpperCase(), nitelik: {}, cocuk: [], ust: null, dinleyen: {}, style: {}, clientWidth: 1000, selectionStart: 0 });
    this.dataset = new Proxy({}, {
      get: (_, ad) => this.nitelik[nitelikAdi(ad)],
      set: (_, ad, deger) => ((this.nitelik[nitelikAdi(ad)] = String(deger)), true),
    });
    const siniflar = () => new Set((this.nitelik.class || "").split(/\s+/).filter(Boolean));
    const yaz = kume => (this.nitelik.class = [...kume].join(" "));
    this.classList = {
      contains: ad => siniflar().has(ad),
      add: ad => yaz(siniflar().add(ad)),
      remove: ad => { const kume = siniflar(); kume.delete(ad); yaz(kume); },
      toggle: (ad, durum = !siniflar().has(ad)) => (durum ? this.classList.add(ad) : this.classList.remove(ad)),
    };
  }
  get id() { return this.nitelik.id || ""; }
  set id(deger) { this.nitelik.id = deger; }
  get className() { return this.nitelik.class || ""; }
  set className(deger) { this.nitelik.class = deger; }
  get disabled() { return "disabled" in this.nitelik; }
  set disabled(deger) { if (deger) this.nitelik.disabled = ""; else delete this.nitelik.disabled; }
  get value() {
    if (this.tagName === "SELECT") return this.deger ?? (this.querySelector("option")?.nitelik.value || "");
    return this.deger ?? this.nitelik.value ?? "";
  }
  set value(deger) { this.deger = String(deger); }
  /** Formun adlı alanları (form.elements.<ad>). */
  get elements() { return Object.fromEntries([...this.altlar()].filter(o => o.nitelik.name).map(o => [o.nitelik.name, o])); }
  get textContent() { return this.cocuk.map(c => (typeof c === "string" ? c : c.textContent)).join(""); }
  set textContent(deger) { this.bosalt(); if (deger !== "") this.cocuk.push(String(deger)); }
  set innerHTML(html) { this.bosalt(); ayristir(this, html); }
  bosalt() { for (const c of this.cocuk) if (c instanceof Oge) c.ust = null; this.cocuk = []; }
  append(...yeni) { for (const c of yeni) { c.ust = this; this.cocuk.push(c); } }
  prepend(...yeni) { for (const c of yeni) c.ust = this; this.cocuk.unshift(...yeni); }
  insertAdjacentHTML(yer, html) { if (yer !== "beforeend") throw Error(`sahte DOM: ${yer} yok`); ayristir(this, html); }
  remove() { if (this.ust) this.ust.cocuk.splice(this.ust.cocuk.indexOf(this), 1); this.ust = null; }
  addEventListener(tur, is) { (this.dinleyen[tur] ||= []).push(is); }
  setAttribute(ad, deger) { this.nitelik[ad] = String(deger); }
  getAttribute(ad) { return this.nitelik[ad] ?? null; }
  get bagli() { for (let o = this; o; o = o.ust) if (o === this.belge.body) return true; return false; }
  focus() { if (this.bagli && !this.disabled) this.belge.odak = this; }
  setSelectionRange(bas) { this.selectionStart = bas; }
  matches(secici) { return secici.split(",").some(parca => zincir(this, parca.trim().split(/\s+/))); }
  closest(secici) { for (let o = this; o; o = o.ust) if (o.matches(secici)) return o; return null; }
  * altlar() { for (const c of this.cocuk) if (c instanceof Oge) { yield c; yield* c.altlar(); } }
  querySelectorAll(secici) { return [...this.altlar()].filter(o => o.matches(secici)); }
  querySelector(secici) { for (const o of this.altlar()) if (o.matches(secici)) return o; return null; }
  olay(tur, ek = {}) {
    const olay = { type: tur, target: this, preventDefault() {}, ...ek };
    for (let o = this; o; o = o.ust) for (const is of o.dinleyen[tur] || []) is(olay);
    for (const is of this.belge.dinleyen[tur] || []) is(olay);
  }
}
const zincir = (oge, parcalar) => {
  if (!yalin(oge, parcalar.at(-1))) return false;
  if (parcalar.length === 1) return true;
  for (let o = oge.ust; o; o = o.ust) if (zincir(o, parcalar.slice(0, -1))) return true;
  return false;
};
function yalin(oge, secici) {
  const parcalar = secici.match(/#[\w-]+|\.[\w-]+|\[[\w-]+(?:="[^"]*")?\]|^[\w-]+/g);
  if (!parcalar || parcalar.join("") !== secici) throw Error(`sahte DOM: tanınmayan seçici ${secici}`);
  return parcalar.every(p => {
    if (p[0] === "#") return oge.id === p.slice(1);
    if (p[0] === ".") return oge.classList.contains(p.slice(1));
    if (p[0] !== "[") return oge.tagName === p.toUpperCase();
    const [, ad, deger] = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(p);
    return ad in oge.nitelik && (deger === undefined || oge.nitelik[ad] === deger);
  });
}
function ayristir(kok, html) {
  const yigin = [kok];
  for (const [, kapanan, acilan, nitelikler, metin] of String(html).replace(/<!--[\s\S]*?-->/g, "").matchAll(/<\/([\w-]+)>|<([\w-]+)((?:\s+[\w-]+(?:\s*=\s*"[^"]*")?)*)\s*\/?>|([^<]+)/g)) {
    if (metin !== undefined) yigin.at(-1).cocuk.push(coz(metin));
    else if (acilan) {
      const oge = new Oge(kok.belge, acilan);
      for (const [, ad, deger] of nitelikler.matchAll(/([\w-]+)(?:\s*=\s*"([^"]*)")?/g)) oge.nitelik[ad] = coz(deger || "");
      yigin.at(-1).append(oge);
      if (!BOS.has(acilan.toLowerCase())) yigin.push(oge);
    } else {
      const son = yigin.pop();
      if (son.tagName !== kapanan.toUpperCase()) throw Error(`sahte DOM: </${kapanan}> beklenmiyordu (açık: ${son.tagName})`);
    }
  }
  if (yigin.length !== 1) throw Error(`sahte DOM: kapanmayan ${yigin.at(-1).tagName}`);
}

const uyu = ms => new Promise(tamam => setTimeout(tamam, ms));
/** Koşul sağlanana dek bekler (süre dolarsa ne beklendiğini söyler). */
export async function bekle(ne, kosul, ms = 15000) {
  const bitis = Date.now() + ms;
  for (;;) {
    const sonuc = kosul();
    if (sonuc) return sonuc;
    if (Date.now() > bitis) throw Error(`beklenen olmadı: ${ne}`);
    await uyu(5);
  }
}

const gercekFetch = globalThis.fetch;
const EC = (ad, isler) => crypto.subtle.generateKey({ name: ad, namedCurve: "P-256" }, true, isler);
const acik = async cift => { const { kty, crv, x, y } = await crypto.subtle.exportKey("jwk", cift.publicKey); return { kty, crv, x, y }; };
/** Telefonun anahtar deposu (uygulamanın kullandığı kadar IndexedDB). */
const anahtarDeposu = kutu => ({
  open() {
    const nesneler = { get: ad => ({ result: kutu.get(ad) }), put: (deger, ad) => { kutu.set(ad, deger); return { result: ad }; } };
    const istek = { result: { createObjectStore() {}, close() {}, transaction() { const tx = { objectStore: () => nesneler }; setTimeout(() => tx.oncomplete()); return tx; } } };
    setTimeout(() => istek.onsuccess());
    return istek;
  },
});
let sira = 0;
/** Telefonu açar ve girer. base: sunucunun adresi. Dönüş: ekranı okuyan ve dokunan yardımcılar; istek listesi; `ag` (isteği bekletme / koparma). */
export async function telefonAc(base, { username = "admin", password, depo }) {
  const belge = { odak: null, dinleyen: {}, addEventListener: (tur, is) => (belge.dinleyen[tur] ||= []).push(is) };
  belge.body = new Oge(belge, "body");
  belge.body.innerHTML = /<body>([\s\S]*)<\/body>/.exec(readFileSync(new URL("../../client/mobil/index.html", import.meta.url), "utf8").replace(/<script[\s\S]*?<\/script>/g, ""))[1];
  Object.defineProperty(belge, "activeElement", { get: () => (belge.odak?.bagli ? belge.odak : belge.body) });
  belge.querySelector = s => belge.body.querySelector(s);
  belge.querySelectorAll = s => belge.body.querySelectorAll(s);
  belge.getElementById = id => { for (const o of belge.body.altlar()) if (o.id === id) return o; return null; };
  belge.createElement = etiket => new Oge(belge, etiket);
  belge.createRange = () => ({ selectNodeContents() {}, getBoundingClientRect: () => ({ width: 0 }) });

  const istekler = [];
  const cerez = new Map();
  const ag = { kural: null, sonra: null, yanit: null, ozet: null }; // yanit(adres): [durum, gövde] sunucuya gitmeden verilir (kapıcının yanıtı, sunucu hatası) · ozet: ofis kapalı, kapıcıda bu zarf var · kural(adres): istek gitmeden (hata fırlatırsa bağlantı kopar) · sonra(adres): sunucu yanıtladı, telefona geç ulaşır
  const sahteFetch = async (yol, secenek = {}) => {
    if (yol === "/kapi/ozet") return new Response(ag.ozet);
    istekler.push(yol.replace(/[?&]company=[^&]*/, ""));
    if (ag.ozet) throw new TypeError("fetch failed");
    await ag.kural?.(yol);
    const hazir = ag.yanit?.(yol);
    if (hazir) return { status: hazir[0], ok: hazir[0] < 400, headers: new Headers(), json: async () => hazir[1] };
    const yanit = await gercekFetch(base + yol, { method: secenek.method, body: secenek.body, headers: { ...secenek.headers, cookie: [...cerez].map(([ad, deger]) => `${ad}=${deger}`).join("; ") } });
    for (const satir of yanit.headers.getSetCookie()) { const [, ad, deger] = /^([^=]+)=([^;]*)/.exec(satir); cerez.set(ad, deger); }
    const govde = await yanit.text();
    await ag.sonra?.(yol);
    return { status: yanit.status, ok: yanit.ok, headers: yanit.headers, json: async () => JSON.parse(govde) };
  };
  const gozcu = { hedef: null, is: null };
  class IntersectionObserver {
    constructor(is) { this.is = is; }
    observe(hedef) { Object.assign(gozcu, { hedef, is: this.is }); }
    disconnect() { gozcu.hedef = null; }
  }
  const konum = { pathname: "/mobil/", search: "", hash: "", href: `${base}/mobil/`, origin: base };
  const pencere = { crypto, scrollY: 0, scrollTo: (_, y) => { pencere.scrollY = y; }, dinleyen: {}, addEventListener: (tur, is) => (pencere.dinleyen[tur] ||= []).push(is), localStorage: depo, isSecureContext: false, location: konum, matchMedia: () => ({ matches: false }) };
  for (const [ad, deger] of Object.entries({ document: belge, window: pencere, location: konum, history: { replaceState() {} }, navigator: { userAgent: "", maxTouchPoints: 0 }, screen: { width: 390, height: 844 }, getComputedStyle: () => ({ fontSize: "16px" }), IntersectionObserver })) {
    Object.defineProperty(globalThis, ad, { value: deger, configurable: true, writable: true });
  }
  // Uygulama göreli adres ister ("/api/mobil/…"); testin kendi istekleri tam adreslidir, gerçek fetch'e gider.
  globalThis.fetch = (adres, secenek) => (typeof adres === "string" && adres.startsWith("/") ? sahteFetch(adres, secenek) : gercekFetch(adres, secenek));

  await import(`../../client/mobil/app.js?telefon=${++sira}`);
  const $ = id => belge.getElementById(id);
  await bekle("giriş ekranı", () => !$("login").classList.contains("hidden"));
  const tel = {
    belge, istekler, ag, $, pencere, cerez,
    satirlar: () => belge.querySelectorAll(".list-item").map(o => ({ id: o.dataset.detail.split(":")[1], ad: o.querySelector("strong").textContent, tutar: o.querySelector(".list-amount").cocuk[0] })),
    adlar: () => tel.satirlar().map(o => o.ad),
    sayi: () => belge.querySelector("[data-count]")?.textContent ?? null,
    dugme: () => belge.querySelector('[data-action="more"]')?.textContent ?? "",
    ileti: () => $("toasts").cocuk.map(o => o.textContent),
    icerik: () => $("content").textContent,
    liste: () => istekler.filter(yol => /\/mobil\/(accounts|stock)\?/.test(yol)),
    dokun(secici) {
      const oge = typeof secici === "string" ? belge.querySelector(secici) : secici;
      if (!oge) throw Error(`dokunulacak öğe yok: ${secici}`);
      if (oge.disabled) return false; // tarayıcı da kapalı düğmeye basış vermez
      oge.focus();
      oge.olay("click");
      return true;
    },
    async git(sayfa) { tel.dokun(`.bottom-nav [data-nav="${sayfa}"]`); await tel.bitti(); },
    bitti: () => bekle("sayfa yüklendi", () => !belge.querySelector(".spinning") && tel.icerik() !== ""),
    async yenile() { tel.dokun('.topbar [data-action="refresh"]'); await tel.bitti(); },
    /** Dip görünür olur: tarayıcı gözlemciyi çağırır. false: gözlenen düğme yok. */
    dibeIn() {
      if (!gozcu.hedef?.bagli) return false;
      gozcu.is([{ isIntersecting: true, target: gozcu.hedef }]);
      return true;
    },
    /** Dibe iner ve gelen satırları bekler. */
    async devam() {
      const once = tel.satirlar().length;
      if (!tel.dibeIn()) throw Error("dipte devam düğmesi yok");
      await bekle(`${once} satırdan sonrası`, () => tel.satirlar().length > once);
    },
    async sonunaKadar() { for (let i = 0; i < 300 && gozcu.hedef?.bagli; i += 1) { const once = tel.liste().length; tel.dibeIn(); await bekle("devam isteği bitti", () => tel.liste().length > once && !belge.querySelector('[data-action="more"]')?.disabled); } },
    /** Arama kutusuna yazar (tek vuruş). */
    yaz(metin) {
      const kutu = $("list-search");
      kutu.focus();
      kutu.value = metin;
      kutu.selectionStart = metin.length;
      kutu.olay("input");
    },
    async ara(metin) { tel.yaz(metin); await bekle(`"${metin}" araması bitti`, () => tel.sayi() !== "Aranıyor…"); },
    /** Listedeki satıra dokunur, kartı (ya da kartın hatasını) bekler. */
    async kart(id) {
      tel.dokun(belge.querySelectorAll(".list-item").find(o => o.dataset.detail.endsWith(`:${id}`)));
      await bekle("kart", () => belge.querySelector("[data-detail-balance], #content .error-box"));
    },
    kartTutari: () => belge.querySelector("[data-detail-balance]")?.textContent.trim(),
    async don() { tel.dokun('[data-action="back"]'); await bekle("liste", () => belge.querySelector("#list-search")); },
    /** Karttaki düğmeyle formu açar, alanları doldurur, Kaydet'e basar (yanıtı beklemez). */
    async kaydet(dugme, alanlar) {
      tel.dokun(await bekle(`${dugme} düğmesi`, () => belge.querySelectorAll("[data-yazma]").find(o => o.textContent === dugme)));
      const form = await bekle("form (hesap seçicileri geldi, Kaydet bağlandı)", () => { const f = belge.querySelector(".yz-sheet"); return f?.dinleyen.submit && f; });
      for (const [ad, deger] of Object.entries(alanlar)) form.elements[ad].value = deger;
      form.olay("submit");
    },
    async sirket(id) { $("company").value = id; $("company").olay("change"); await bekle("Genel Bakış", () => belge.querySelector(".summary-grid")); },
  };
  tel.gir = async () => {
    $("username").value = username;
    $("password").value = password;
    $("login-form").olay("submit");
    await bekle("Genel Bakış", () => belge.querySelector(".summary-grid"));
  };
  /** Ofis bilgisayarı kapanır: programın uçlarına ulaşılmaz, kapıcı `veri`yi verir (programın gerçek zarfı; telefon kendi koduyla ister, imzasını denetler, açar). */
  tel.ofisKapanir = async veri => {
    const [imza, sifre, ofis] = await Promise.all([EC("ECDSA", ["sign", "verify"]), EC("ECDH", ["deriveBits"]), EC("ECDSA", ["sign", "verify"])]);
    pencere.indexedDB = globalThis.indexedDB = anahtarDeposu(new Map([["cihaz", "cihaz1"], ["ofis", { kimlik: "ofis1", anahtar: await acik(ofis) }], ["anahtar", imza], ["sifre", sifre], ["sira", 0]]));
    pencere.isSecureContext = true;
    ag.ozet = await ozetPaketle({ ofis: "ofis1", sira: 1, uretim: veri.uretim, imzaAnahtari: ofis.privateKey, kullanicilar: [{ anahtar: "u1", veri, cihazlar: [{ id: "cihaz1", sifre: await acik(sifre) }] }] });
  };
  tel.ofisAcilir = async () => { ag.ozet = null; await tel.yenile(); await bekle("Genel Bakış", () => belge.querySelector(".summary-grid")); };
  await tel.gir();
  istekler.length = 0;
  return tel;
}
