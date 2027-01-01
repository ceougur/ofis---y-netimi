// 2.5.8 (S-258-99 = A, kullanıcı: "Faturadaki gibi dursun ve yolu yazsın: Önce Değersiz satırını silin, sonra bu borcu silin ya da düşürün"). Değersiz yazılmış faturasız borç — Borç Yaz satırı, stoktan
// açık hesap satış, Yeni Borç taksit kartı — değersiz yazılmış tutarın altına inmez, silinmez. Kurulum her hücrede: 1.200'lük borç + vadesi sonra gelen 5.000 borç. Sayılar elle: 6.200 − değersiz − tahsilat.
// Borç Mevcut Borç kartıyla taksitlendirilmişse satır kartın taksitinden yazılır; borç (fatura da, S-258-27 = A) yine korunur.
// DERS 59: yalnız carinin bakiyesine bakan (2.5.7) → bütün ret hücreleri · yalnız borcun tutarına bakan → "Ödenmiş" · her silmeyi / düzeltmeyi durduran → "Yarısı", "Artış", "Yalnız Not", "Öbür Borç", "Şüpheli" ·
//   kartın hangi borca ait olduğunu okumayan → "Taksitli …" hücreleri · karttan yazılanı her borca sayan → "Taksitli Öbür Borç".
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const RET = [409, "doubtful-writeoff-invoice"];
const KABUL = [200, undefined];

describe("2.5.8 S-258-99 — değersiz yazılmış faturasız borç silinmez, yazılan tutarın altına inmez", { concurrency: false, timeout: 120_000 }, () => {
  let D;
  before(async () => { D = degersiz(await dosyaAc("2026-04-01")); D.tik(); });
  after(async () => { await D.close(); removeTestDir(D.yer.root); });

  const borc = async o => { o.b = (await D.kayit(o.C, "debt", 1200, "2026-04-01", { dueDate: "2026-05-01" })).entryId; };
  const kart = async o => { o.k = (await D.yaz("kart", "plans", { name: o.ad, registeredOn: "2026-04-01", total: "1200", accountId: o.C, mode: "auto", ...taksit })).id; };
  const stok = async (o, ek = {}) => {
    o.u = await D.urun(`Ürün ${o.ad}`);
    const d = await D.yaz("satış", `stock/${o.u}/moves`, { kind: "out", qty: 2, unitPrice: "600", pay: "account", accountId: o.C, date: "2026-04-01", force: true, similarOk: true, ...ek });
    o.m = (d.moves || d.item.moves)[0].id;
  };
  const taksit = { count: 2, firstDue: "2026-05-01", everyMonths: 1 };
  const stokTaksitli = o => stok(o, { installments: taksit });
  const fatura = async o => { o.f = await D.fatura(o.C, "2026-04-01", { net: 1000, kdv: 20, qty: 10 }); };
  const taksitli = kur => async o => { await kur(o); await D.yaz("Mevcut Borç kartı", "plans", { name: o.ad, registeredOn: "2026-04-01", total: "1200", accountId: o.C, coversBalance: true, mode: "auto", ...taksit }); };
  const silSatir = id => o => D.dene(`accounts/${o.C}/entries/${o[id]}?cashForce=1`, undefined, "del");
  const duzelt = ek => async o => D.dene(`accounts/${o.C}/entries/${o.b}`, { kind: "debt", amount: "1200", date: "2026-04-01", dueDate: "2026-05-01", note: "x", similarOk: true, ...(typeof ek === "function" ? await ek() : ek) }, "put");
  const kartYap = ek => o => D.dene(`plans/${o.k}`, ek, "put");
  const stokYap = ek => o => D.dene(`stock/${o.u}/moves/${o.m}`, { kind: "out", qty: 2, unitPrice: "600", pay: "account", accountId: o.C, date: "2026-04-01", force: true, similarOk: true, cashForce: true, ...ek }, "put");

  // ad: [borcu kuran, değersiz yazılan, işlem, beklenen, işlemden sonra bakiye, { once: değersizden önce, supheli }]
  const hucreler = {
    Silinen: [borc, 1200, silSatir("b"), RET, 5000],
    Düşürülen: [borc, 1200, duzelt({ amount: "600" }), RET, 5000],
    "Başka Cariye": [borc, 1200, duzelt(async () => ({ accountId: await D.cari("Başka Cari") })), RET, 5000],
    "Alacak Yapılan": [borc, 1200, duzelt({ kind: "credit", dueDate: "" }), RET, 5000],
    "Yarısı Fazla": [borc, 600, duzelt({ amount: "500" }), RET, 5600],
    Yarısı: [borc, 600, duzelt({ amount: "600" }), KABUL, 5000],
    Ödenmiş: [borc, 600, duzelt({ amount: "1000" }), RET, 5000, { once: o => D.kayit(o.C, "in", 600, "2026-06-01"), supheli: 600 }],
    Artış: [borc, 1200, duzelt({ amount: "1500" }), KABUL, 5300],
    "Yalnız Not": [borc, 1200, duzelt({ note: "yeni not" }), KABUL, 5000],
    "Öbür Borç": [borc, 1200, silSatir("b2"), KABUL, 0],
    Şüpheli: [borc, 0, silSatir("b"), KABUL, 5000],
    "Kart Silinen": [kart, 1200, o => D.dene(`plans/${o.k}?force=1`, undefined, "del"), RET, 5000],
    "Kart Düşürülen": [kart, 1200, kartYap({ total: "600" }), RET, 5000],
    "Kartın Adı": [kart, 1200, kartYap({ name: "Yeni Ad" }), KABUL, 5000],
    "Stok Silinen": [stok, 1200, o => D.dene(`stock/${o.u}/moves/${o.m}?force=1&cashForce=1`, undefined, "del"), RET, 5000],
    "Stok Düşürülen": [stok, 1200, stokYap({ unitPrice: "300" }), RET, 5000],
    "Stok Nakde": [stok, 1200, stokYap({ pay: "cash", accountId: undefined }), RET, 5000],
    "Stok Notu": [stok, 1200, stokYap({ note: "yeni not" }), KABUL, 5000],
    "Taksitli Silinen": [taksitli(borc), 1200, silSatir("b"), RET, 5000],
    "Taksitli Düşürülen": [taksitli(borc), 1200, duzelt({ amount: "600" }), RET, 5000],
    "Taksitli Yarısı": [taksitli(borc), 600, duzelt({ amount: "600" }), KABUL, 5000],
    "Taksitli Öbür Borç": [taksitli(borc), 1200, silSatir("b2"), KABUL, 0],
    "Taksitli Stok": [stokTaksitli, 1200, o => D.dene(`stock/${o.u}/moves/${o.m}?force=1&cashForce=1`, undefined, "del"), RET, 5000],
    "Taksitli Fatura": [taksitli(fatura), 1200, o => D.iptalDene(o.f), RET, 5000],
    "Taksitli Fatura Yarısı": [taksitli(fatura), 600, o => { const b = D.bodies.get(o.f); return D.dene(`invoices/${o.f}/edit`, { ...b, lines: [{ ...b.lines[0], unitPrice: 50 }] }); }, KABUL, 5000],
  };
  const o = Object.fromEntries(Object.keys(hucreler).map(ad => [ad, { ad }]));
  const bakiye = async x => (await D.oku(`accounts/${x.C}`)).totals.balance;
  before(async () => {
    for (const [ad, [kur]] of Object.entries(hucreler)) {
      o[ad].C = await D.cari(ad);
      await kur(o[ad]);
      o[ad].b2 = (await D.kayit(o[ad].C, "debt", 5000, "2026-04-01", { dueDate: "2027-12-01" })).entryId;
    }
    D.gun("2026-06-01");
    for (const [ad, [, , , , , { once } = {}]] of Object.entries(hucreler)) await once?.(o[ad]);
    D.gun("2026-09-01");
    for (const [ad, [, yazilan, , , , { supheli = 1200 } = {}]] of Object.entries(hucreler)) {
      o[ad].did = await D.supheliAl(o[ad].C, supheli, "2026-09-01");
      if (yazilan) await D.degersiz(o[ad].C, o[ad].did, yazilan, "2026-09-01", {});
    }
    D.gun("2026-10-05");
  });
  for (const [ad, [, , islem, beklenen, son]] of Object.entries(hucreler)) it(`${ad}: ${beklenen === RET ? "durur" : "olur"}`, async () => {
    const r = await islem(o[ad]);
    assert.deepEqual([r.status, r.status === 200 ? undefined : r.code, await bakiye(o[ad])], [...beklenen, son], r.error);
  });
  it("ileti nedeni ve yolu yazar; Değersiz satırı silinince borç da silinir, öbür borç 5.000 kalır", async () => {
    const r = await silSatir("b")(o.Silinen);
    assert.equal(r.error, "Borç hareketi silinemez: bu borcun 1.200,00 TL tutarı 01.09.2026 tarihinde değersiz alacak yazılmış; işlemden sonra borçtan bir şey kalmazdı. " +
      "Borcun kalanı, değersiz yazılmış tutarın altına inemez; inseydi fark carinin başka borcundan düşerdi. Ne yapmalı: önce Değersiz Alacak satırını silin (cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi), " +
      "sonra borç hareketini silin. Hiçbir şey kaydedilmedi.");
    await D.sil2(o.Silinen.C, o.Silinen.did, D.satir(o.Silinen.did));
    await D.ok("kayıt sil", D.api.del(D.w(`accounts/${o.Silinen.C}/doubtful/${o.Silinen.did}`)));
    assert.equal((await silSatir("b")(o.Silinen)).status, 200);
    assert.equal(await bakiye(o.Silinen), 5000);
    await D.mutabakat("işlemlerden sonra");
  });
});
