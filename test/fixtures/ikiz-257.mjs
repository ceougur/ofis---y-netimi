// İKİZ KARŞILAŞTIRMASI (prensip belgesi §2 2c; kullanıcı 25.12.2026): GERİ ALINAN İŞLEM HİÇ YAPILMAMIŞ GİBİ OLUR. Aynı rastgele işlem dizisi iki ayrı dosyada birebir yürür; A'da bir işlem
// yapılıp geri alınır, ikizi B'de o işlem hiç yapılmaz. Beklenen sayı hesaplanmaz: ikisi kuruşu kuruşuna aynı olmalıdır. Kısa koşu test/ikiz-geri-alma-257.test.mjs, uzun koşu test/ikiz/kos.mjs.
//
// Karşılaştırılan: carinin bakiyesi, ekrandaki Gecikmiş Borç (totals.overdueDebt — totals.overdue eski alandır, ekran okumaz), her taksit kartının dört sayısı (tutar, alınan, kalan, durum), Kasa ve
// Banka, stok miktarı, Ana Defter'in her hesabının bakiyesi; siparişin kalanı, taslakta duran ve fazla faturalanan miktarı. İki dosya ayrı olduğu için son üçü bütün dosyada okunur; her dizide yalnız o dizinin değişimi karşılaştırılır.
//
// BİLEREK AYRILAN DURUMLAR (yalnız kararla; her biri SAYILIR — ders 62):
//   · S206 / S210 / S211 = A: iptal edilen faturayı İÇİNE ALMIŞ Mevcut Borç kartı kapanır. Yalnız Gecikmiş Borç ve kart sayıları karşılaştırılmaz; bakiye, Kasa, stok ve Ana Defter yine karşılaştırılır.
//     Kartın faturadan aldığı pay fatura yanıtında yazmaz; programın kart defterinden (cardLedgerState → coveredBy) okunur. Aynı dizide kayan öbür kartlar da sayılır.
//   · Kilitli dönemde ters kayıt bugünün gününe yazılır (yalnız gün değişir): tarih karşılaştırılmaz, bugünkü bakiyeler karşılaştırılır.
//   · Silinen / iptal edilen belgenin numarası kullanılmış sayılır: numara karşılaştırılmaz.
import { apiOf } from "../banka-210-ortak.mjs";
import { loginAdmin, startTestServer } from "../helpers.mjs";
import { addDays, motorNow, rng } from "../mutabakat/motor.mjs";
import { at } from "./devir-d4b2-ortak.mjs";
import { devret } from "./ikiz-255-ortak.mjs";
import { saat } from "./para-254-ortak.mjs";

const kurus = value => Math.round((Number(value) || 0) * 100);
const tl = minor => (minor / 100).toFixed(2);

/**
 * Geri alma yolları. hazir: dizide önce bulunması gereken kayıt; hedef: geri alınacak işlem; geri: geri alma adımı.
 * acik: bugünkü programda ikizinden ayrılan ya da geri alınamayan yol ve onu düzeltecek paket. Bu yollar npm test'teki kısa koşuya girmez; uzun koşuda "--kapsam hepsi" ile koşar ve KIRMIZI
 * çıkar (istisna değildir). Paket düzeltince yalnız "acik" satırı silinir, yol kendiliğinden kısa koşuya girer.
 */
export const YOLLAR = {
  "fatura-iptal": { hedef: "fatura", geri: "fatura-iptal" },
  "fatura-sil": { hedef: "fatura", geri: "fatura-sil" },
  "tahsilat-sil": { hedef: "in", geri: "hareket-sil" },
  "alacak-sil": { hedef: "credit", geri: "hareket-sil" },
  "borc-sil": { hedef: "debt", geri: "hareket-sil" },
  "taksit-sil": { hazir: "kart", hedef: "taksit", geri: "taksit-sil" },
  // Stoktan iade (faturasız, açık hesaba) kartı küçültür; silinince kart aynı taksitlere geri büyür.
  "stok-iade-sil": { hazir: "kart", hedef: "stok-iade", geri: "stok-hareketi-sil" },
  "iade-iptal": { hazir: "fatura", hedef: "iade", geri: "fatura-iptal" },
  // Bir kısmı peşin, kalanı taksitli satış; iadenin parası nakit geri verilir; alış ve alıştan iade (2.5.6 listesi 1.4, 1.7: eski üreteç bunları üretmiyordu).
  "pesin-taksitli-iptal": { hedef: "pesin-taksitli", geri: "fatura-iptal" },
  "nakit-iade-iptal": { hazir: "pesin-taksitli", hedef: "nakit-iade", geri: "fatura-iptal" },
  "alis-iptal": { hedef: "alis", geri: "fatura-iptal" },
  "alis-iade-iptal": { hazir: "alis", hedef: "alis-iade", geri: "fatura-iptal" },
  "cek-sil": { hedef: "cek", geri: "cek-sil" },
  "cek-tahsil-geri": { hazir: "cek", hedef: "cek-tahsil", geri: "cek-geri" },
  "cek-karsiliksiz-geri": { hazir: "cek", hedef: "cek-karsiliksiz", geri: "cek-geri" },
  "kart-sil-geri": { hazir: "kart", hedef: "kart-sil", geri: "geri-yukle" },
  "tahsilat-sil-geri": { hazir: "in", hedef: "in-sil", geri: "geri-yukle" },
  "cek-sil-geri": { hazir: "cek", hedef: "cek-sil", geri: "geri-yukle" },
  // 2.5.8 (S-258-31 = A): silinen kaydedilmiş belge bütün etkileriyle döner.
  "fatura-sil-geri": { hazir: "fatura", hedef: "fatura-siler", geri: "geri-yukle" },
  "pesin-taksitli-sil-geri": { hazir: "pesin-taksitli", hedef: "pesin-taksitli-siler", geri: "geri-yukle" },
  "alis-sil-geri": { hazir: "alis", hedef: "alis-siler", geri: "geri-yukle" },
  "iade-sil-geri": { hazir: "iade", hedef: "iade-siler", geri: "geri-yukle" },
  "nakit-iade-sil-geri": { hazir: "nakit-iade", hedef: "nakit-iade-siler", geri: "geri-yukle" },
  "siparis-fatura-sil-geri": { hazir: "siparis-fatura", hedef: "siparis-fatura-siler", geri: "geri-yukle" },
  // 2.5.8 (S-258-34 = A): silinen tek taksit ve kaldırılan mahsup.
  "tek-taksit-sil-geri": { hazir: "kart", hedef: "tek-taksit-siler", geri: "geri-yukle", ayrinti: "taksit" },
  "mahsup-kaldir-geri": { hazir: "mahsup", hedef: "mahsup-kaldir", geri: "geri-yukle", ayrinti: "mahsup" },
  // 2.5.8 Siparişten fatura: açık hesap ya da "Önce Avansı Düş" ile taksitli; geri alınınca siparişin kalanı da ikiziyle aynıdır (iade kalanı hiç değiştirmez).
  "siparis-fatura-iptal": { hazir: "siparis", hedef: "siparis-fatura", geri: "fatura-iptal" },
  "siparis-fatura-sil": { hazir: "siparis", hedef: "siparis-fatura", geri: "fatura-sil" },
  "siparis-iade-iptal": { hazir: "siparis-fatura", hedef: "siparis-iade", geri: "fatura-iptal" },
  "siparis-sil-geri": { hazir: "siparis-taslak", hedef: "siparis-taslak-sil", geri: "geri-yukle" },
};

/** Kısa koşunun yolları: bugünkü programda ikiziyle aynı olanlar. */
export const KISA_YOLLAR = Object.keys(YOLLAR).filter(ad => !YOLLAR[ad].acik);

/** İade → asıl belgesinin adımı. */
const ASIL = { iade: "fatura", "nakit-iade": "pesin-taksitli", "alis-iade": "alis", "siparis-iade": "siparis-fatura" };
/** Siparişten kesilen belgeler. */
const SIPARISTEN = ["siparis-fatura", "siparis-taslak"];

// iadeli: araya stoktan iade girme olasılığı. karisik: faturadan iade, iade iptali, stok iadesinin ve faturanın silinmesi de araya girer. arada: kayıt Silinenler'deyken başka iş yapılma olasılığı.
/** Rastgele dizi: { adim, hedef: hedefin sırası, geri: geri almadan önce yürüyen son adımın sırası }. Tutarlar kuruş (stokta miktar 0,01 adımlı); k: kaç gün önce. */
export function diziUret(R, yol, { iadeli = 0, karisik = 0, arada = 0 } = {}) {
  const { hazir, hedef: tur, geri: geriAdi } = YOLLAR[yol];
  const enCokKart = R.chance(0.6) ? 1 : 3;
  const tutar = () => R.int(5, 150) * 1000 + (R.chance(0.6) ? R.int(0, 99) * 10 : 0);
  const adim = [];
  let k = 80;
  const say = a => adim.filter(x => x.a === a).length;
  let hedefVar = false;
  const ekle = a => {
    if (SIPARISTEN.includes(a) && !say("siparis")) ekle("siparis");
    if (a === "mahsup") for (const b of ["fatura", "alis"]) if (!say(b)) ekle(b);
    k = Math.max(1, k - R.int(0, 6));
    // Belge günü sabit: numara ve tarih sırası bütün dosyada uyuşmalıdır (satış, alış ve satışla aynı seriden numara alan alıştan iade 20, satıştan
    // iade 10 gün önce).
    const x = { a, k: ["fatura", "pesin-taksitli", "alis", "alis-iade", "siparis", ...SIPARISTEN].includes(a) ? 20 : a.endsWith("iade") ? 10 : k, t: tutar() };
    if (a === "kart") Object.assign(x, { n: R.int(1, 6), ilk: k - R.int(0, 30) });
    if (["in", "credit", "debt"].includes(a)) x.t += R.int(0, 9);
    if (a === "cek") Object.assign(x, { senet: R.chance(0.3), vade: k - R.int(-20, 30) });
    if (a === "taksit" || a === "kart-sil") x.p = R.int(0, say("kart") - 1);
    if (a === "taksit") x.t = R.int(5, 60) * 1000 + R.int(0, 99);
    if (a === "pesin-taksitli") Object.assign(x, { pesin: Math.floor((x.t * R.int(2, 6)) / 10), n: R.int(1, 6), ilk: 20 - R.int(0, 30) });
    if (SIPARISTEN.includes(a)) {
      x.s = R.int(0, say("siparis") - 1);
      x.t = Math.max(10, Math.floor((adim.filter(y => y.a === "siparis")[x.s].t * R.int(1, 10)) / 100) * 10);
      // Düşen avans faturanın kaydedildiği ana bakar: hedef işlem dururken kesilen başka fatura için ikiz karşılaştırması yapılamaz, kutu yalnız hedefe kadar işaretlidir.
      if (a === "siparis-fatura" && R.chance(0.6)) Object.assign(x, { n: R.int(1, 6), ilk: 20 - R.int(0, 30), avans: !hedefVar && R.chance(0.7) });
    }
    if (a === "siparis-taslak-sil") x.f = R.int(0, say("siparis-taslak") - 1);
    if (ASIL[a]) {
      x.f = R.int(0, say(ASIL[a]) - 1);
      const asil = adim.filter(y => y.a === ASIL[a])[x.f];
      x.t = Math.max(10, Math.floor((asil.t * R.int(1, 10)) / 100) * 10);
      if (a === "nakit-iade") x.nakit = R.chance(0.6) ? x.t : Math.max(1, Math.floor((x.t * R.int(2, 8)) / 10));
    }
    if (a === "tek-taksit-siler") Object.assign(x, { p: R.int(0, say("kart") - 1), i: R.int(0, 5) });
    else if (a.endsWith("-siler")) x.f = R.int(0, say(a.slice(0, -6)) - 1);
    if (a === "mahsup") Object.assign(x, { f: R.int(0, say("fatura") - 1), g: R.int(0, say("alis") - 1) });
    if (a === "mahsup-kaldir") x.f = R.int(0, say("mahsup") - 1);
    if (a === "iade-iptal-et") x.f = R.int(0, say("iade") - 1);
    if (a === "stok-iade-siler") x.f = R.int(0, say("stok-iade") - 1);
    if (a.startsWith("cek-")) x.c = R.int(0, say("cek") - 1);
    if (a === "in-sil") x.h = R.int(0, say("in") - 1);
    adim.push(x);
    return x;
  };
  const rastgele = () => {
    if (iadeli && say("kart") && R.chance(iadeli)) return ekle("stok-iade");
    if (karisik && R.chance(karisik)) {
      const olan = [["fatura", "iade"], ["fatura", "iade"], ["fatura", "fatura-siler"], ["iade", "iade-iptal-et"], ["stok-iade", "stok-iade-siler"], ["in", "in-sil"], ["cek", "cek-tahsil"]].filter(([once]) => say(once)).map(([, a]) => a);
      if (olan.length) return ekle(olan[R.int(0, olan.length - 1)]);
    }
    if (yol.startsWith("siparis") && R.chance(0.35)) return ekle(R.chance(0.3) ? "siparis" : R.chance(0.8) ? "siparis-fatura" : "siparis-taslak");
    const z = R.int(1, 100);
    if ((z <= 40 && say("kart") < enCokKart) || !say("kart")) return ekle("kart");
    if (z <= 48) return ekle("satis");
    if (z <= 57) return ekle("fatura");
    if (z <= 60) return ekle("pesin-taksitli");
    if (z <= 62) return ekle("alis");
    if (z <= 70) return ekle("taksit");
    if (z <= 76) return ekle("cek");
    return ekle(R.chance(0.4) ? "in" : R.chance(0.85) ? "credit" : "debt");
  };
  for (let i = R.int(2, 5); i > 0; i--) rastgele();
  if (ASIL[hazir] && !say(ASIL[hazir])) ekle(ASIL[hazir]);
  if (hazir && !say(hazir)) ekle(hazir);
  // İadenin taksitlerini tükettiği kartın silinecek taksiti yoktur: hedeften hemen önce taksitleri duran bir kart daha.
  if (tur === "tek-taksit-siler") ekle("kart");
  const x = ekle(tur);
  const hedef = adim.indexOf(x);
  hedefVar = true;
  // Geri alma dizinin ortasında ya da sonunda. Silinen kayıt geri gelene kadar araya iş girmez (arada istenmedikçe): kart Silinenler'deyken yazılan taksitli satış ya da taksit tahsilatı başka bir iştir.
  const ara = geriAdi === "geri-yukle" ? (arada && R.chance(arada) ? R.int(1, 3) : 0) : R.int(0, 3);
  for (let i = ara; i > 0; i--) rastgele();
  const geri = adim.length - 1;
  if (R.chance(0.4)) for (let i = R.int(1, 2); i > 0; i--) rastgele();
  return { yol, adim, hedef, geri };
}
/** Dizinin okunur hâli (rapor için). */
export const yaz = ({ adim, hedef, geri, yol }) => adim.flatMap((x, i) => [
  `${i === hedef ? "HEDEF " : ""}${x.a}${x.senet ? " (senet)" : ""} ${tl(x.t)} ${-x.k}${x.n ? ` (${x.pesin ? `${tl(x.pesin)} peşin, ` : ""}${x.n} tk ${-x.ilk})` : ""}${x.avans ? " (Önce Avansı Düş)" : ""}${x.s !== undefined ? ` sipariş ${x.s + 1}` : ""}${x.nakit ? ` (${tl(x.nakit)} nakit geri)` : ""}${x.p !== undefined ? ` kart ${x.p + 1}` : ""}${x.f !== undefined ? ` fatura ${x.f + 1}` : ""}${x.c !== undefined ? ` çek ${x.c + 1}` : ""}${x.h !== undefined ? ` tahsilat ${x.h + 1}` : ""}`,
  ...(i === geri ? [`GERİ AL (${YOLLAR[yol].geri})`] : []),
]);

/** Bir dosya: programın kendi API'siyle işlemler ve okumalar. gun(k): k gün önce. */
async function taraf({ now, company = "" }) {
  const server = await startTestServer({ bankPickLegacy: true, now });
  const api = await loginAdmin(server);
  const ok = async (ad, istek) => {
    const r = await istek;
    if (r.status !== 200) throw Object.assign(new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`), { ret: r.status, kod: r.data?.code || "" });
    return r.data.data ?? r.data;
  };
  const sirket = company ? (await ok("şirket", api.post("/api/companies", { name: company }))).company.id : "";
  const adres = url => (sirket ? at(url, sirket) : url);
  const w = url => adres(`/api/workspace/${url}`);
  const T = { server, api, ok, w, adres, sirket, no: 0 };
  T.context = () => (sirket ? null : server.app.context);
  T.bugun = async () => (await ok("gün", api.get(w("ledger/lock")))).today;
  T.hazirla = async date => {
    T.item = (await ok("ürün", api.post(w("stock"), { name: "Ürün", unit: "Adet", salePrice: "10" }))).id;
    await ok("stok", api.post(w(`stock/${T.item}/moves`), { kind: "in", qty: "9000000", unitPrice: "1", pay: "none", date }));
    await ok("kasa", api.post(w("cash"), { kind: "in", amount: "9000000", method: "cash", description: "Açılış", date }));
  };
  T.cari = async (name, registeredOn) => ({ C: (await ok("cari", api.post(w("accounts"), { name, type: "customer", registeredOn }))).id, kart: [], belge: [], cek: [], tahsilat: [], siparis: [], kimlik: [] });
  const satis = (o, x, gun, ek = {}) => ok(x.a, api.post(w(`stock/${T.item}/moves`), { kind: "out", qty: String(x.t / 1000), unitPrice: "10", pay: "account", accountId: o.C, date: gun(x.k), force: true, ...ek }));
  const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
  const belge = async (o, x, gun, { payment = {}, ...ek }) => {
    const f = await ok(x.a, api.post(w("invoices"), { accountId: o.C, issueDate: gun(x.k), lines: [{ ...(SIPARISTEN.includes(x.a) ? { orderLineId: o.siparis[x.s].line } : {}), itemId: T.item, name: "", qty: x.t / 1000, unitPrice: 10, discountRate: 0, vatRate: 0, withholdingCode: "" }], payment: { ...bos, ...payment }, force: true, cashForce: true, ...ek }));
    o.belge.push({ a: x.a, id: f.id, line: f.lines[0].id, kart: f.plan?.id || "" });
    return f.id;
  };
  const iade = async (o, x, gun, kind, cash = []) => {
    const asil = o.belge.filter(b => b.a === ASIL[x.a])[x.f];
    const { id } = (await ok(x.a, api.post(w("invoices"), { kind, originalId: asil.id, accountId: o.C, issueDate: gun(x.k), lines: [{ originLineId: asil.line, qty: x.t / 1000 }], payment: { ...bos, cash }, force: true, cashForce: true })));
    (o.iade ||= []).push({ a: x.a, id });
    return id;
  };
  const cekIslemi = (o, x, gun, action) => ok(x.a, api.post(w(`cheques/${o.cek[x.c]}/actions`), { action, date: gun(x.k), method: "cash", cashForce: true }));
  const silinen = async id => {
    const row = (await ok("Silinenler", api.get(adres("/api/admin/trash")))).find(item => item.ref === id || item.id.endsWith(`:${id}`));
    if (!row) throw Object.assign(new Error(`Silinenler'de yok: ${id}`), { ret: 404 });
    return row.id;
  };
  const adimlar = {
    satis,
    "stok-iade": async (o, x, gun) => {
      const { moveId } = await satis(o, x, gun, { kind: "in", reason: "return" });
      (o.stokIade ||= []).push(moveId);
      return moveId;
    },
    "stok-iade-siler": (o, x) => ok("stok iadesi sil", api.del(w(`stock/${T.item}/moves/${o.stokIade[x.f]}?cashForce=1&force=1`))),
    "iade-iptal-et": (o, x) => ok("iade iptal", api.post(w(`invoices/${o.iade.filter(r => r.a === "iade")[x.f].id}/cancel`), { reason: "İkiz", force: true, cashForce: true })),
    kart: async (o, x, gun) => {
      await satis(o, x, gun, { installments: { count: x.n, firstDue: gun(x.ilk) } });
      const { plans } = await ok("cari oku", api.get(w(`accounts/${o.C}`)));
      o.kart.push(plans.find(p => !o.kart.includes(p.id) && !o.belge.some(b => b.kart === p.id)).id);
    },
    // Carinin Mevcut Borcu'ndan kart; yalnız elle dizilerde (borç iki dosyada aynı olmalı).
    "borc-kart": async (o, x, gun) => o.kart.push((await ok("borç kartı", api.post(w("plans"), { name: "Mevcut Borç", accountId: o.C, total: tl(x.t), count: x.n, firstDue: gun(x.ilk), registeredOn: gun(x.k), coversBalance: true }))).id),
    fatura: (o, x, gun) => belge(o, x, gun, { kind: "sale" }),
    "pesin-taksitli": (o, x, gun) => belge(o, x, gun, { kind: "sale", payment: { cash: [{ amount: x.pesin / 100, method: "cash" }], rest: "installments", installments: { count: x.n, firstDue: gun(x.ilk), everyMonths: 1 } } }),
    siparis: async (o, x, gun) => {
      const d = await ok("sipariş", api.post(w("offers"), { kind: "order", accountId: o.C, issueDate: gun(x.k), lines: [{ itemId: T.item, name: "Ürün", unit: "Adet", qty: x.t / 1000, unitPrice: 10, vatRate: 0 }] }));
      o.siparis.push({ id: d.id, line: d.lines[0].id });
    },
    "siparis-fatura": (o, x, gun) => belge(o, x, gun, { kind: "sale", orderForce: true, payment: x.n ? { rest: "installments", deductAdvance: x.avans, installments: { count: x.n, firstDue: gun(x.ilk), everyMonths: 1 } } : {} }),
    "siparis-taslak": (o, x, gun) => belge(o, x, gun, { kind: "sale", status: "draft", orderForce: true }),
    "siparis-iade": (o, x, gun) => iade(o, x, gun, "sale_return"),
    alis: (o, x, gun) => belge(o, x, gun, { kind: "purchase", number: `A${o.C.slice(-10)}-${o.belge.length}` }),
    iade: (o, x, gun) => iade(o, x, gun, "sale_return"),
    "nakit-iade": (o, x, gun) => iade(o, x, gun, "sale_return", [{ amount: x.nakit / 100, method: "cash" }]),
    "alis-iade": (o, x, gun) => iade(o, x, gun, "purchase_return"),
    taksit: async (o, x, gun) => ({ plan: o.kart[x.p], id: (await ok("taksit", api.post(w(`plans/${o.kart[x.p]}/entries`), { kind: "in", amount: tl(x.t), method: "cash", date: gun(x.k), overpay: true, similarOk: true }))).entryId }),
    cek: async (o, x, gun) => {
      o.cek.push((await ok("çek", api.post(w("cheques"), { direction: "in", instrument: x.senet ? "note" : "cheque", accountId: o.C, amount: tl(x.t), issueDate: gun(x.k), dueDate: gun(x.vade), serialNo: `${o.C.slice(-8)}-${o.cek.length + 1}`, bank: "Ziraat" }))).id);
      return o.cek.at(-1);
    },
    "cek-tahsil": async (o, x, gun) => (await cekIslemi(o, x, gun, "collect"), o.cek[x.c]),
    "cek-karsiliksiz": async (o, x, gun) => (await cekIslemi(o, x, gun, "bounce"), o.cek[x.c]),
    // Silme adımının kimliği Silinenler'deki satırdır; "Geri Yükle" onunla yapılır.
    "siparis-taslak-sil": async (o, x) => {
      const { id } = o.belge.filter(b => b.a === "siparis-taslak")[x.f];
      await ok("taslak sil", api.del(w(`invoices/${id}`)));
      return silinen(id);
    },
    // Mahsup: satış ile alış; tutar iki belgenin o anki açığını aşmaz.
    mahsup: async (o, x, gun) => {
      const g = o.belge.filter(b => b.a === "alis")[x.g].id;
      let f = o.belge.filter(b => b.a === "fatura")[x.f].id;
      let tutar = 0;
      // Fatura elle kaydedilmiş tahsilatlarla kapanmışsa açığı kalana kadar yeni fatura yazılır.
      for (let i = 0; i < 8 && !tutar; i += 1) {
        if (i) f = await belge(o, { ...x, a: "fatura", k: Number(x.k) ? 20 : x.k, t: 150000 }, gun, { kind: "sale" });
        const { open, invoices } = await ok("mahsup oku", api.get(w(`invoices/${f}/offsets`)));
        tutar = Math.min(x.t, kurus(open), kurus(invoices.find(item => item.id === g)?.open || 0));
      }
      const { offsetId } = await ok("mahsup", api.post(w(`invoices/${f}/offsets`), { counterType: "invoice", counterId: g, amount: tl(tutar), date: gun(Number(x.k) ? Math.min(x.k, 15) : x.k) }));
      (o.mahsup ||= []).push({ id: offsetId, f });
    },
    "mahsup-kaldir": async (o, x) => {
      if (!o.mahsup?.[x.f]) throw Object.assign(new Error("kaldırılacak mahsup kurulamadı"), { ret: 409, kod: "mahsup-yok" });
      return (await ok("mahsup kaldır", api.del(w(`invoices/${o.mahsup[x.f].f}/offsets/${o.mahsup[x.f].id}`))), silinen(o.mahsup[x.f].id));
    },
    "tek-taksit-siler": async (o, x) => {
      let kart = o.kart[x.p];
      const oku = async () => (await ok("kart oku", api.get(w(`plans/${kart}`)))).items;
      let items = await oku();
      if (!items.length) [kart, items] = [(kart = o.kart.at(-1)), await oku()];
      const { id } = items[x.i % items.length];
      await ok("taksit sil", api.del(w(`plans/${kart}/items/${id}`)));
      return silinen(id);
    },
    "kart-sil": async (o, x) => (await ok("kart sil", api.del(w(`plans/${o.kart[x.p]}?cashForce=1`))), silinen(o.kart[x.p])),
    "cek-sil": async (o, x) => (await ok("çek sil", api.del(w(`cheques/${o.cek[x.c]}?cashForce=1`))), silinen(o.cek[x.c])),
    "in-sil": async (o, x) => (await ok("tahsilat sil", api.del(w(`accounts/${o.C}/entries/${o.tahsilat[x.h]}?cashForce=1`))), silinen(o.tahsilat[x.h])),
  };
  for (const kind of ["in", "credit", "debt"]) adimlar[kind] = async (o, x, gun) => {
    const { entryId } = await ok(kind, api.post(w(`accounts/${o.C}/entries`), { kind, amount: tl(x.t), method: "cash", date: gun(x.k), cashForce: true, similarOk: true }));
    if (kind === "in") o.tahsilat.push(entryId);
    return entryId;
  };
  // Kaydedilmiş belgenin silinmesi (S-258-31 = A).
  for (const tur of ["fatura", "pesin-taksitli", "alis", "siparis-fatura", "iade", "nakit-iade"]) adimlar[`${tur}-siler`] = async (o, x) => {
    const hedef = ((tur.endsWith("iade") ? o.iade : o.belge) || []).filter(b => b.a === tur)[x.f];
    if (!hedef) throw Object.assign(new Error("silinecek belge kurulamadı"), { ret: 409, kod: "belge-yok" });
    const { id } = hedef;
    await ok(`${tur} sil`, api.del(w(`invoices/${id}?cashForce=1&force=1`)));
    return silinen(id);
  };
  const geriler = {
    "fatura-iptal": id => ok("iptal", api.post(w(`invoices/${id}/cancel`), { reason: "İkiz", force: true, cashForce: true, stockForce: true })),
    "fatura-sil": id => ok("fatura sil", api.del(w(`invoices/${id}?cashForce=1&force=1&reason=%C4%B0kiz`))),
    "hareket-sil": (id, o) => ok("hareket sil", api.del(w(`accounts/${o.C}/entries/${id}?cashForce=1`))),
    "stok-hareketi-sil": id => ok("stok hareketi sil", api.del(w(`stock/${T.item}/moves/${id}?cashForce=1&force=1`))),
    "taksit-sil": ({ plan, id }) => ok("taksit sil", api.del(w(`plans/${plan}/entries/${id}?cashForce=1`))),
    "cek-sil": id => ok("çek sil", api.del(w(`cheques/${id}?cashForce=1`))),
    "cek-geri": id => ok("çek geri al", api.post(w(`cheques/${id}/undo`), { cashForce: true, negativeOk: true })),
    "geri-yukle": id => ok("geri yükle", api.post(adres("/api/admin/trash/restore"), { id, cashForce: true, orderForce: true, stockForce: true })),
  };
  T.yap = (o, x, gun) => adimlar[x.a](o, x, gun);
  T.geriAl = (ad, id, o) => geriler[ad](id, o);
  // ayrinti: bakiyeyi ve kartın dört sayısını değiştirmeyen geri almada bakılan yer — "taksit" kartların taksitleri, "mahsup" faturaların ödenme durumu.
  T.oku = async (o, geriAlinan = "", ayrinti = "") => {
    const d = await ok("cari oku", api.get(w(`accounts/${o.C}`)));
    // Taksitli faturanın kendi kartı da okunur; geri alınan faturanınki ikizde hiç yoktur, okunmaz.
    const kart = [...o.kart, ...o.belge.filter(b => b.kart && b.id !== geriAlinan).map(b => b.kart)].map(id => {
      const p = d.plans.find(row => row.id === id);
      return p ? [kurus(p.totals.total), kurus(p.totals.paid), kurus(p.totals.remaining), p.status].join("/") : "yok";
    });
    const siparis = [];
    for (const { id } of o.siparis) siparis.push((await ok("sipariş oku", api.get(w(`offers/${id}`)))).lines.map(l => `kalan ${l.remaining} taslak ${l.draft} fazla ${l.over}`).join());
    const ek = [];
    if (ayrinti === "taksit") for (const id of o.kart) ek.push((await ok("kart oku", api.get(w(`plans/${id}`)))).items.map(t => [t.dueDate, kurus(t.amount), kurus(t.paid)].join("/")).join());
    if (ayrinti === "mahsup") ek.push(...(await ok("faturalar", api.get(w(`invoices?account=${o.C}`)))).invoices.map(f => [f.kind, kurus(f.tryPayable), kurus(f.paid), kurus(f.open), f.payState].join("/")).sort());
    return { bakiye: kurus(d.totals.balance), ...(ek.length ? { ayrinti: ek } : {}), gecikmis: kurus(d.totals.overdueDebt), kart, ...(siparis.length ? { siparis } : {}) };
  };
  /** Bütün dosya: { "kasa cash": kuruş, "stok": miktar, "defter 120": kuruş … }. */
  T.dosya = async () => {
    const out = {};
    const cash = await ok("kasa", api.get(w("cash?method=all")));
    for (const e of cash.entries) out[`kasa ${e.method}`] = (out[`kasa ${e.method}`] || 0) + (e.kind === "in" ? 1 : -1) * kurus(e.amount);
    for (const s of (await ok("stok", api.get(w("stock")))).items) out[`stok ${s.name}`] = Math.round(s.qty * 1000);
    const { trial } = await ok("mizan", api.get(w("ledger")));
    if (!trial.balanced) out["mizan dengesiz"] = 1;
    for (const a of trial.accounts) out[`defter ${a.code}`] = kurus(a.balance);
    return out;
  };
  /** İptal edilecek faturayı içine almış açık Mevcut Borç kartları (programın kart defteri). */
  T.icinde = id => {
    const row = server.app.store.get("SELECT id, account_id AS accountId, try_payable AS tryPayable, plan_id AS planId, payment_json AS paymentJson, status FROM invoices WHERE id = ?", id);
    return Object.entries(server.app.context.invoices.cardLedgerState(row).coveredBy || {}).filter(([, pay]) => Number(pay) > 0.005).map(([planId]) => planId);
  };
  return T;
}
const farkOf = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(key => [key, (a[key] || 0) - (b[key] || 0)]).filter(([, n]) => n));

/** Uzun koşuda her bu kadar dizide yeni dosya: defter büyüdükçe okuma yavaşlar. */
const DOSYA_BOYU = 40;
/** Dizi rastgelesi için yolu sabitleyen tohum. */
const tohumOf = (tohum, no) => (Math.imul(tohum, 1_000_003) + no * 7919) >>> 0;

/**
 * Koşu. yollar: YOLLAR'ın adları (dizi no'suna göre sırayla) · adet: dizi sayısı · boz: karşılaştırmanın dişi — "eksik" (A'da geri almadan sonra 1 kuruş geri alınmamış kalır), "hic" (A'da geri alma
 * yapılmaz) · uretilen: hazır dizi (en küçük örneği yeniden koşmak için).
 * Dönüş: { dizi, ayni, fark, istisna, istisnaOteki, ret, retler, yol: { ad: { dizi, ayni, fark, istisna, ret } }, ornek: [{ no, yol, fark, adim, a, b }] }.
 */
export async function ikizKos({ tohum = 1, adet = 40, yollar = Object.keys(YOLLAR), boz = "", uretilen = null, iadeli = 0, karisik = 0, arada = 0, log = () => {} } = {}) {
  const say = () => ({ dizi: 0, ayni: 0, fark: 0, istisna: 0, ret: 0 });
  const rapor = { tohum, ...say(), istisnaOteki: 0, retler: {}, yol: {}, ornek: [] };
  let A = null;
  let B = null;
  let taban = {};
  const kapat = async () => {
    for (const T of [A, B].filter(Boolean)) await T.server.close();
    A = B = null;
  };
  try {
    for (let no = 0; no < adet; no++) {
      if (no % DOSYA_BOYU === 0) {
        await kapat();
        const now = motorNow();
        A = await taraf({ now });
        B = await taraf({ now });
        const bugun = await A.bugun();
        for (const T of [A, B]) {
          T.gun = k => addDays(bugun, -k);
          await T.hazirla(T.gun(100));
        }
        taban = farkOf(await A.dosya(), await B.dosya());
      }
      const R = rng(tohumOf(tohum, no));
      R.next();
      const dizi = uretilen?.[no] || diziUret(R, yollar[no % yollar.length], { iadeli, karisik, arada });
      const y = (rapor.yol[dizi.yol] ||= say());
      const art = ad => { rapor[ad] += 1; y[ad] += 1; };
      art("dizi");
      const ad = `Müşteri ${tohum}-${no + 1}`;
      const a = await A.cari(ad, A.gun(100));
      const b = await B.cari(ad, B.gun(100));
      let icinde = [];
      let ret = "";
      // Programın gerekçeyle reddettiği istek: kodu döner (ders 3); başka hata koşuyu durdurur.
      const dene = async is => {
        try {
          await is();
          return "";
        } catch (error) {
          if (![400, 404, 409].includes(error.ret)) throw new Error(`dizi ${no + 1} (${dizi.yol}): ${error.message}\n  ${yaz(dizi).join("\n  ")}`, { cause: error });
          return error.kod || String(error.ret);
        }
      };
      // Geri alındıktan sonra aynı adım bir dosyada kabul edilip öbüründe reddedilirse bu da farktır. İkisi de reddederse adım iki dosyada da yoktur.
      let tekYanli = "";
      for (const [i, x] of dizi.adim.entries()) {
        const ra = await dene(async () => { a.kimlik[i] = await A.yap(a, x, A.gun); });
        if (i === dizi.hedef) ret = ra;
        else {
          const rb = await dene(() => B.yap(b, x, B.gun));
          if (Boolean(ra) !== Boolean(rb)) {
            if (i > dizi.geri) tekYanli = `${x.a} yalnız ${ra ? "geri alınan dosyada" : "ikizde"} reddedildi (${ra || rb})`;
            else ret = `${x.a} ${ra || rb}`;
          }
        }
        if (i === dizi.geri && !ret) {
          if (["fatura", "pesin-taksitli", "siparis-fatura"].includes(dizi.adim[dizi.hedef].a)) icinde = A.icinde(a.kimlik[dizi.hedef]);
          if (boz !== "hic") ret = await dene(() => A.geriAl(YOLLAR[dizi.yol].geri, a.kimlik[dizi.hedef], a));
          if (boz === "eksik") await A.yap(a, { a: "debt", t: 1, k: 1 }, A.gun);
        }
        if (ret || tekYanli) break;
      }
      const dosyaFarki = farkOf(await A.dosya(), await B.dosya());
      const dosya = farkOf(dosyaFarki, taban);
      taban = dosyaFarki;
      if (ret) {
        art("ret");
        rapor.retler[`${dizi.yol} ${ret}`] = (rapor.retler[`${dizi.yol} ${ret}`] || 0) + 1;
        continue;
      }
      const [oa, ob] = [await A.oku(a, a.kimlik[dizi.hedef], YOLLAR[dizi.yol].ayrinti), await B.oku(b, "", YOLLAR[dizi.yol].ayrinti)];
      const kapanan = a.kart.map((id, i) => icinde.includes(id) && oa.kart[i].endsWith("/closed"));
      const kararli = kapanan.some(Boolean); // S206 / S210 / S211 = A
      const kartFarki = oa.kart.join() !== ob.kart.join();
      const fark = tekYanli ? (kararli ? [] : [tekYanli]) : [oa.bakiye !== ob.bakiye && "bakiye", !kararli && oa.gecikmis !== ob.gecikmis && "Gecikmiş Borç", !kararli && kartFarki && "kart", String(oa.siparis) !== String(ob.siparis) && "kalan", String(oa.ayrinti) !== String(ob.ayrinti) && "taksit ya da ödenme durumu", ...Object.keys(dosya)].filter(Boolean);
      if (fark.length) {
        art("fark");
        const satir = { no: no + 1, yol: dizi.yol, fark, dosya, adim: yaz(dizi), a: oa, b: ob, dizi };
        rapor.ornek.push(satir);
        log(`✗ dizi ${no + 1} (${dizi.yol}): ${fark.join(", ")}`);
      } else if (kararli && (tekYanli || kartFarki || oa.gecikmis !== ob.gecikmis)) {
        art("istisna");
        if (oa.kart.some((satir, i) => !kapanan[i] && satir !== ob.kart[i])) rapor.istisnaOteki += 1;
      } else art("ayni");
    }
  } finally {
    await kapat();
  }
  return rapor;
}

/**
 * Devredilmiş dosya: geçen yılın işleri iki dosyada aynı; ikisi de programın kendi devriyle devredilir; yeni yılda A'da işlem yapılıp geri alınır, B'de yapılmaz. Her yol bir müşteri.
 * Dönüş: [{ yol, a, b }] + dosya farkı.
 */
export async function ikizDevir({ yollar }) {
  const s = saat("2026-12-10");
  const gun = d => d;
  const taraflar = [];
  try {
    for (const ad of ["A", "B"]) {
      const T = await taraf({ now: s.now, company: `İkiz ${ad}` });
      taraflar.push(T);
      T.O = {};
    }
    const herkes = async is => { for (const T of taraflar) await is(T); };
    await herkes(T => T.hazirla("2026-09-01"));
    await herkes(async T => {
      for (const yol of yollar) {
        const o = (T.O[yol] = await T.cari(`Müşteri ${yol}`, "2026-09-01"));
        // 600'lük kart 3 taksit (okuma gününde ikisinin vadesi geçmiş, üçüncününki gelmemiş), 250 açık satış, 180 kart seçmeden tahsilat, 40 vadeli çek.
        for (const x of [{ a: "kart", t: 60000, n: 3, k: "2026-10-05", ilk: "2026-12-05" }, { a: "satis", t: 25000, k: "2026-11-10" }, { a: "in", t: 18000, k: "2026-11-20" }, { a: "cek", t: 4000, k: "2026-12-01", vade: "2027-01-15" }]) await T.yap(o, x, gun);
      }
    });
    s.gun("2027-01-05");
    await herkes(T => devret(apiOf(T.api), T.sirket));
    s.gun("2027-01-20");
    const [A, B] = taraflar;
    const once = farkOf(await A.dosya(), await B.dosya());
    // Devirde kart ve çek kendi kimliğiyle kalmayabilir: yeni yıldaki kimlik cari kartından okunur.
    await herkes(async T => {
      for (const o of Object.values(T.O)) {
        o.kart = (await T.ok("cari oku", T.api.get(T.w(`accounts/${o.C}`)))).plans.map(p => p.id);
        o.cek = (await T.ok("çekler", T.api.get(T.w("cheques?limit=500")))).cheques.filter(c => c.accountId === o.C).map(c => c.id);
      }
    });
    const sonuc = [];
    for (const yol of yollar) {
      const { hazir, hedef, geri } = YOLLAR[yol];
      // Devirden gelen kart ve çek silinmez (devir açılış satırı, 409 devir-row): silinip geri yüklenen kayıt yeni yılda açılır; taksit tahsilatı ve çekin işlemleri devirden gelenle sınanır.
      if (yol.startsWith("siparis") && hazir !== "siparis") await herkes(T => T.yap(T.O[yol], { a: "siparis", t: 30000, k: "2027-01-12" }, gun));
      // Yeni yılda silinip geri yüklenen iadenin aslı, mahsubun iki faturası.
      if (geri === "geri-yukle") for (const a of hazir === "mahsup" ? ["fatura", "alis"] : ASIL[hazir] ? [ASIL[hazir]] : []) await herkes(T => T.yap(T.O[yol], { a, t: 40000, k: "2027-01-12", n: 2, ilk: "2027-01-15", pesin: 5000 }, gun));
      const yeni = geri === "geri-yukle" || hazir === "siparis" || Object.values(ASIL).includes(hazir) ? hazir : "";
      if (yeni) await herkes(T => T.yap(T.O[yol], { a: yeni, t: 20000, k: "2027-01-12", f: 0, g: 0, nakit: 9000, s: 0, avans: true, n: 2, ilk: "2027-01-15", pesin: 5000, vade: "2027-02-15" }, gun));
      const son = liste => A.O[yol][liste].length - 1;
      const x = { a: hedef, t: 7350, k: "2027-01-12", p: ["kart-sil", "tek-taksit-siler"].includes(hedef) ? son("kart") : 0, i: 1, c: hedef === "cek-sil" ? son("cek") : 0, f: 0, s: 0, avans: true, h: son("tahsilat"), n: 2, ilk: "2027-01-15", pesin: 2000, nakit: 7350, vade: "2027-02-15" };
      const id = await A.yap(A.O[yol], x, gun);
      await A.geriAl(geri, id, A.O[yol]);
      sonuc.push({ yol, a: await A.oku(A.O[yol], id, YOLLAR[yol].ayrinti), b: await B.oku(B.O[yol], "", YOLLAR[yol].ayrinti) });
    }
    return { sonuc, once, dosya: farkOf(await A.dosya(), await B.dosya()) };
  } finally {
    for (const T of taraflar) await T.server.close();
  }
}
