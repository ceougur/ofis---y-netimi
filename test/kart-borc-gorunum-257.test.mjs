// 2.5.7 P3 — taksitlendirilmiş Borç Yaz azalınca / silinince kart (A28), tamamı iade edilen faturanın kartı (G4), taksitlendirilebilecek borç (D5), "alış ile kapalı" bilgisinin sayıları (A29), Taksit
// Ekstresi'nin yazımı (D11). Devredilmemiş dosya ile devredilmiş ikizi yan yana; beklenen sayılar ELLE.
//   KARARLAR: S-256-7 = A (Borç Yaz düzeltilince kart küçülür), S241 = A / 2B-S3 = A (vadesi en önce gelen açık taksitten), S242 = A (borç artınca kart büyümez), S206 = A (kalanı biten kart kapanır).
// DERS 59 — "hangi yanlış kod geçerdi?": taksitleri yeniden kuran, tutarları tutturur ama elle konan vadeyi siler ("elle değiştirilen vade" düşer) · ödenmiş taksiti silen "600'ü ödenmiş"te düşer ·
//   yalnız silmeyi gören "900 → 600"de düşer · iade edilmiş kartı "taksiti yok" ile tanıyan, taksiti henüz girilmemiş kartta düşer ("taksit girilmemiş kart").
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, describe, it } from "node:test";
import vm from "node:vm";
import { DEVIR_GUNU, OCAK, SUBAT, alis, borcKarti, elle, g, iade, kartiKapat, karttan, kos, taksitVadesi, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { pdfText } from "./fixtures/rapor-dosya-oku.mjs";

const borc = (gun, tutar, vade = "05.11") => elle(gun, async (p, o) => { (o.b ||= []).push({ date: g(gun), id: (await p.kayit(o.C, "debt", tutar, g(gun), { dueDate: g(vade) })).entryId }); });
const duzelt = (gun, sira, tutar, vade = "05.11") => elle(gun, (p, o) =>
  p.ok("borç düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`), { kind: "debt", amount: String(tutar), date: o.b[sira].date, dueDate: g(vade), note: "Deneme", similarOk: true })));
const sil = (gun, sira) => elle(gun, (p, o) => p.ok("borç sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.b[sira].id}`))));
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const taksitsiz = (gun, tutar) => elle(gun, async (p, o) => { o.k.push((await p.ok("kart", p.api.post(p.w("plans"), { name: "Taksitsiz", registeredOn: g(gun), total: String(tutar), accountId: o.C, coversBalance: true }))).id); });

const para = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value).replace(/\s/g, "");
/** Yeni Taksit Kartı ve kart tahsilat formu: istemcinin gerçek kodu (hof-plans.js), yalnız dokunduğu düğümlerle. */
function istemci(p) {
  const dugum = (ek = {}) => ({ value: "", dataset: {}, hidden: false, textContent: "", classList: { add() {}, remove() {}, toggle() {} }, options: [], addEventListener(tur, is) { this[`on${tur}`] = is; }, after() {}, before() {}, append() {}, appendChild: x => x,
    closest() { return (this.ust ||= dugum()); }, get firstChild() { return (this.ilk ||= dugum()); }, querySelector(sel) { return ((this.alt ||= {})[sel] ||= dugum()); }, querySelectorAll: () => [], ...ek });
  let acilan = null, form = null;
  const HOF = {
    esc: value => String(value ?? ""), formatMoney: para, formatDate: String, can: () => true, listGate: () => ({}), requestId: () => "istek", methodField: value => ({ name: "method", value }), payMethods: () => [["cash", "Nakit"]], whenReady() {}, on() {}, normalize: String,
    el: () => dugum(), toast() {}, toastError: error => { throw error; }, modal: () => ({ dialog: dugum(), close() {} }),
    api: url => (/taksitlendirilebilir/.test(url) ? p.ok("sınır", p.api.get(p.w(url.replace("/api/workspace/", "")))) : new Promise(() => {})),
    formModal: options => { acilan = options; const dialog = dugum(); form = dialog; for (const f of options.fields) dialog.querySelector(`${f.type === "select" ? "select" : "input"}[name="${f.name}"]`).value = f.value ?? ""; options.onOpen?.(dialog); return { dialog, close() {} }; },
  };
  const document = { addEventListener() {}, querySelector: () => form, querySelectorAll: () => [], body: dugum({ contains: () => false }), createElement: () => dugum() };
  const kum = vm.createContext({ window: { HOF, addEventListener() {} }, HOF, document, localStorage: { getItem: () => null, setItem() {} }, console, Intl, setTimeout, clearTimeout, URLSearchParams });
  vm.runInContext(readFileSync(new URL("../client/assets/hof-plans.js", import.meta.url), "utf8"), kum, { filename: "hof-plans.js" });
  const oku = () => { const kaynak = form.querySelector('select[name="source"]'); return [form.querySelector('input[name="total"]').value, kaynak.closest().querySelector("small").textContent]; };
  const bekle = () => new Promise(resolve => { setTimeout(resolve, 150); });
  return {
    async yeniKart(id, balance, { yazilan = "" } = {}) {
      form = null;
      HOF.plans.openNew({ accountId: id, accountName: "x", name: "x", phone: "", balance });
      if (yazilan) form.querySelector('input[name="total"]').value = yazilan;
      await bekle();
      const balanceHali = oku();
      form.querySelector('select[name="source"]').value = "new";
      form.querySelector('select[name="source"]').onchange();
      return [...balanceHali, oku()[1]];
    },
    tahsilat: kart => { HOF.plans.collect(kart); return [acilan.fields.find(f => f.name === "amount").value, String(acilan.extraHtml || "").replace(/<[^>]*>/g, "")]; },
  };
}

// 900'lük borcun kartı: 300 × 3, 01.12 / 01.01 / 01.02.
const uc = (borclar, son) => [...borclar, borcKarti("03.11", "03.11", 900, 3, "01.12"), ...son];
// Beklenen: [20.01 Gecikmiş, 20.02 Gecikmiş, bakiye, kart: [durum, Toplam, Tahsil Edilen, Kalan, [taksit: vade kalan]]]
const H = {
  "Borç Yaz 900 → 600": { adim: uc([borc("02.11", 900)], [duzelt("10.11", 0, 600)]), bekle: [300, 600, 600, ["overdue", 600, 0, 600, ["2027-01-01 300", "2027-02-01 300"]]] },
  "Borç Yaz 900 → 800, elle değiştirilen vade": { adim: uc([borc("02.11", 900)], [taksitVadesi("05.11", 0, 1, "15.12"), duzelt("10.11", 0, 800)]), bekle: [500, 800, 800, ["overdue", 800, 0, 800, ["2026-12-15 200", "2027-01-01 300", "2027-02-01 300"]]] },
  "Borç Yaz 900 → 600, 600'ü ödenmiş": { adim: uc([borc("02.11", 900)], [karttan("05.11", 0, 600), duzelt("10.11", 0, 600)]), bekle: [0, 0, 0, ["done", 600, 600, 0, ["2026-12-01 0", "2027-01-01 0"]]] },
  "Borç Yaz 900 → 1.200 (kart büyümez)": { adim: uc([borc("02.11", 900, "01.05")], [duzelt("10.11", 0, 1200, "01.05")]), bekle: [600, 900, 1200, ["overdue", 900, 0, 900, ["2026-12-01 300", "2027-01-01 300", "2027-02-01 300"]]] },
  "800 + 100'den 800 silindi": { adim: uc([borc("01.11", 800), borc("02.11", 100)], [sil("10.11", 0)]), bekle: [0, 100, 100, ["overdue", 100, 0, 100, ["2027-02-01 100"]]] },
  "tek borç silindi": { adim: uc([borc("02.11", 900)], [sil("10.11", 0)]), bekle: [0, 0, 0, ["closed", 0, 0, 0, []]] },
  "taksitli faturanın tamamı iade": { adim: [taksitliFatura("02.11", 600, 2, "01.12"), iade("10.11", 0, 600)], bekle: [0, 0, 0, ["done iade", 0, 0, 0, []]] },
  "taksitli faturanın 400'ü iade": { adim: [taksitliFatura("02.11", 600, 2, "01.12"), iade("10.11", 0, 400)], bekle: [200, 200, 200, ["overdue", 200, 0, 200, ["2027-01-01 200"]]] },
  "taksit girilmemiş kart": { adim: [borc("02.11", 500), taksitsiz("03.11", 500)], bekle: null },
  "taksitlendirilebilecek": { adim: [borc("02.11", 1000, "01.05"), borcKarti("03.11", "03.11", 600, 2, "01.12")], bekle: null },
  "kartsız borç": { adim: [borc("02.11", 300)], bekle: null },
  "kapatılmış kart": { adim: [borc("02.11", 700), borcKarti("03.11", "03.11", 700, 2, "01.12"), kartiKapat("10.11", 0)], bekle: null },
  "alış ile kapalı 110": { adim: [borc("02.11", 700), borcKarti("03.11", "03.11", 700, 2, "01.12"), alis("10.11", 110)], bekle: null },
  "Alacak Yaz ile kapalı 110": { adim: [borc("02.11", 700), borcKarti("03.11", "03.11", 700, 2, "01.12"), alacakYaz("10.11", 110)], bekle: null },
};

describe("2.5.7 P3 — Borç Yaz'ın kartı, iade edilmiş kart, formların sunucu sayıları", { timeout: 300_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const oku = async id => p.ok("kart", p.api.get(p.w(`plans/${id}`)));
      const kart = {};
      for (const [ad, o] of Object.entries(O)) for (const id of o.k) kart[ad] = await oku(id);
      const liste = async tab => Object.fromEntries((await p.ok("liste", p.api.get(p.w(`plans?status=${tab}&limit=500`)))).plans.map(row => [row.id, row]));
      const bitmis = await liste("done"), hepsi = await liste("all");
      const iadeli = kart["taksitli faturanın tamamı iade"];
      const cari = (await p.ok("cari", p.api.get(p.w(`accounts/${O["taksitli faturanın tamamı iade"].C}`)))).plans.find(row => row.id === iadeli.id);
      const C = O.taksitlendirilebilecek.C;
      const serbest = async id => p.api.get(p.w(`plans/taksitlendirilebilir?account=${id}`));
      const ac = total => p.api.post(p.w("plans"), { name: "İkinci", registeredOn: SUBAT, total: String(total), accountId: C, mode: "auto", count: 1, firstDue: "2027-06-01", coversBalance: true });
      const ui = istemci(p);
      const formlar = { kismi: await ui.yeniKart(C, 1000), yazilan: await ui.yeniKart(C, 1000, { yazilan: "250" }), tamami: await ui.yeniKart(O["kapatılmış kart"].C, 700), bos: await ui.yeniKart(O["kartsız borç"].C, 300), alis: ui.tahsilat(kart["alış ile kapalı 110"]), alacak: ui.tahsilat(kart["Alacak Yaz ile kapalı 110"]), acik: ui.tahsilat(kart["taksitlendirilebilecek"]) };
      const d5 = [];
      const free = x => (x.status === 200 ? Number(x.data.free) : x.status);
      d5.push(free(await serbest(C)), (await ac(401)).status, (await ac(400)).status, free(await serbest(C)), free(await serbest(O["alış ile kapalı 110"].C)), free(await serbest(O["tek borç silindi"].C)));
      const yol = (await serbest(O["kapatılmış kart"].C)).data;
      const pdf = async url => { const x = await p.api.raw("GET", p.w(url)); return x.status === 200 ? pdfText(x.buffer) : `durum ${x.status}`; };
      return { kart, bitmis: Boolean(bitmis[iadeli.id]), satir: hepsi[iadeli.id], bos: hepsi[kart["taksit girilmemiş kart"].id], cari, d5, yol, formlar, ekstre: await pdf(`plans/${kart["Borç Yaz 900 → 600"].id}/ekstre.pdf`), listePdf: await pdf("plans/liste.pdf?status=done"), rapor: (await p.rapor("taksit-kartlari", "planStatus=all")).rows.find(row => row.includes("Cari taksitli faturanın tamamı iade")) };
    };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, raporlu: false, sonra });
  });
  for (const devirli of [false, true]) {
    const yan = devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş";
    for (const [ad, { bekle }] of Object.entries(H)) if (bekle) it(`${ad} — ${yan}`, () => {
      const { totals: t, ...k } = r[devirli].ek.kart[ad];
      assert.deepEqual([
        r[devirli][OCAK][ad].gecikmis / 100, r[devirli][SUBAT][ad].gecikmis / 100, r[devirli][SUBAT][ad].bakiye / 100,
        [`${k.state}${k.returnedAll ? " iade" : ""}`, Number(t.total), Number(t.paid), Number(t.remaining), k.items.map(item => `${item.dueDate} ${Number(item.remaining)}`)],
      ], bekle);
    });
    it(`G4: tamamı iade edilen faturanın kartı Bitti listesinde ve cari kartında "İade Edildi"; taksiti girilmemiş kart değil — ${yan}`, () => {
      const { bitmis, satir, bos, cari, listePdf, rapor } = r[devirli].ek;
      assert.deepEqual([bitmis, satir.state, satir.returnedAll, cari.state, cari.returnedAll], [true, "done", true, "done", true]);
      assert.match(listePdf, /İade Edildi/);
      assert.equal(rapor.at(-1), "İade Edildi", "Raporlar › Taksit Kartları");
      assert.deepEqual([bos.state === "done", bos.returnedAll], [false, undefined]);
    });
    it(`D5: 1.000 borcun 600'ü kartta → taksitlendirilebilecek 400 (401 reddedilir, 400 açılır, sonra 0) — ${yan}`, () => {
      assert.deepEqual(r[devirli].ek.d5, [400, 400, 200, 0, 0, 0]);
      const { free, way } = r[devirli].ek.yol;
      assert.equal(free, 0, "kapatılmış kartın borcu yeni kartla taksitlendirilmez");
      // 2.5.8 S-258-49 = A: devirden sonra da yol Yeniden Aç.
      assert.match(way, /^Kapattığınız .* 700,00 TL duruyor; .*Yeniden Aç ile açıp Otomatik Dağıt ile bölün\.$/);
    });
    it(`A29: 700'lük kartın 110'u alış / Alacak Yaz ile kapalı; gösterilen Kalan 590, kartın kendi kalanı 700 — ${yan}`, () => {
      const oku = ad => { const { totals: t } = r[devirli].ek.kart[ad]; return [t.nettedBuy, t.nettedNote, t.remaining, t.ownRemaining].map(Number); };
      assert.deepEqual([oku("alış ile kapalı 110"), oku("Alacak Yaz ile kapalı 110")], [[110, 0, 590, 700], [0, 110, 590, 700]]);
    });
    it(`D5 ve A29 formda: kutu ve cümle taksitlendirilebilecek borçla, yazılan tutara dokunulmaz; "ile kapalı" satırı yalnız gerekince — ${yan}`, () => {
      const f = r[devirli].ek.formlar;
      const yeni = "Kart tutarı carinin borcuna eklenir (bu kartla yapılan yeni satış ya da hizmet).";
      const cumle = "Carinin borcu ₺1.000,00; ₺600,00 kısmı zaten taksit kartlarında. Bu kart en çok ₺400,00 tutarı vadelere böler; carinin defterine ikinci kez borç yazılmaz.";
      assert.deepEqual([f.kismi, f.yazilan], [["400,00", cumle, yeni], ["250", cumle, yeni]]);
      assert.deepEqual(f.bos, ["300,00", "Carinin borcu ₺300,00. Kart bu borcu vadelere böler; carinin defterine ikinci kez borç yazılmaz.", yeni]);
      assert.equal(f.tamami[0], "");
      assert.match(f.tamami[1], /^Carinin borcu ₺700,00; tamamı zaten taksit kartlarında\. Yeni satış ya da hizmet için “Yeni Borç” seçin\. .*700,00 TL duruyor;/);
      assert.deepEqual([f.alis, f.alacak, f.acik], [["350,00", "Kartın 110,00 TL'si alış ile kapalı, kalan 590,00 TL."], ["350,00", "Kartın 110,00 TL'si Alacak Yaz ile kapalı, kalan 590,00 TL."], ["300,00", ""]]);
    });
    it(`D11: Taksit Ekstresi'nin başlık ve kutu adları ekrandaki gibi — ${yan}`, () => {
      const { ekstre } = r[devirli].ek;
      for (const ad of ["Taksit Ekstresi", "Toplam Tutar", "Tahsil Edilen", "Kalan"]) assert.ok(ekstre.includes(ad), ad);
      assert.ok(!/Taksit ekstresi|Toplam tutar|Tahsil edilen/.test(ekstre));
    });
  }
});
