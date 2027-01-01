// 2.5.8 (8. iş; 7-1.11 / 1 ve 5) — Değersiz Alacak satırı hangi borçlardan düştüğünü kendisi saklar (account_entries.debt_detail); KDV payı oradan okunur. Sayılar elle:
// A 6.000 (%20, KDV 1.000), B 5.500 (%10, KDV 500).
//
// NASIL BOZULUR: kutusuz satır araya girer, ilk satır silinir · öbür kayıt değersiz yazıldıktan sonra çıkarılır / silinir / geriye tarihli alınır · satır silinip geri yüklenir · kartın taksitleri
//   yeniden dağıtılır · öbür kayıt değersiz YAZILMADAN ÖNCE çıkarılır (S-258-112 = A) · 2.5.7'nin yazdığı satırda döküm yok · Serbest Meslek Kazanç Defteri'nde pay yok ama döküm var.
// DERS 59 (hangi yanlış kod geçerdi?): dökümü yazıp okumayan → 1.227,27 yerine 1.000 · çıkarılan borcu açık kayda tutturan → Kısmî 318,18 yerine 0 · dökümü vat_detail'e yazan → Kuruş 10 + 10 yerine 20 ·
//   dökümü yalnız kutu işaretliyken yazan → "5" ve Döküm hücresi · geri yüklemede taşımayan → Geri Yüklenen.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { ownDebts } from "../server/lib/bank/doubtful-vat.mjs";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const CIKARMA = /^Değersiz Alacak yazıldıktan sonra bir şüpheli alacak listeden çıkarıldığı için/;
const EKLENEN = /^Değersiz Alacak yazıldıktan sonra daha eski tarihli bir şüpheli alacak ya da borç eklendiği için/;
const kutu = { vatShare: true };
const acilan = [];
const ac = async (...args) => { const D = degersiz(await dosyaAc(...args)); acilan.push(D); D.tik(); return D; };
after(async () => { for (const D of acilan) await D.close().catch(() => {}); for (const root of new Set(acilan.map(D => D.yer.root))) removeTestDir(root); });
const dokum = (D, did) => D.satirlar("SELECT debt_detail AS d FROM account_entries WHERE source = 'doubtful' AND source_id = ? ORDER BY rowid", did).map(row => JSON.parse(row.d || "[]"));

/** İki faturalı müşteriler; ad → { C, a, b, d: şüpheli kayıtlar }. */
async function kur(D, liste) {
  const x = {};
  D.gun("2026-11-10");
  for (const ad of Object.keys(liste)) {
    const C = await D.cari(ad);
    x[ad] = { C, a: await D.fatura(C, "2026-11-10", { net: 5000, kdv: 20, vade: "2026-11-15" }), b: await D.fatura(C, "2026-11-10", { net: 5000, kdv: 10, vade: "2026-11-20" }), d: [] };
  }
  D.gun("2026-12-01");
  for (const [ad, kayitlar] of Object.entries(liste)) for (const tutar of kayitlar) x[ad].d.push(await D.supheliAl(x[ad].C, tutar, "2026-12-01"));
  D.gun("2026-12-10");
  return x;
}
const yaz = async (D, k, i, tutar, ek) => { await D.degersiz(k.C, k.d[i], tutar, "2026-12-10", ek); return D.satir(k.d[i]); };
const pay = async (D, k, i, tutar) => { const r = await D.form(k.C, k.d[i], "2026-12-20", String(tutar)); return [r.vatShareMinor, r.vatShareWhy]; };

describe("2.5.8 — şüpheli kaydın kendi borcu (S-258-112 = A)", () => {
  const borc = (invoice, minor, ek = {}) => ({ key: `inv:${invoice}`, invoice, plan: "", minor, ...ek });
  const taksit = (no, minor) => ({ key: `t${no}`, invoice: "", plan: "kart", minor });
  const bul = (pieces, ...records) => Object.fromEntries([...ownDebts({ pieces, records: records.map(([id, minor, debts]) => ({ id, minor, debts })) })].map(([id, debts]) => [id, debts.map(debt => `${debt.key} ${debt.minor}`)]));
  const uc = [borc("a", 1200), borc("b", 1100), borc("c", 1000)];
  it("tutar hangi borç olduğunu belli ediyorsa bulunur, etmiyorsa boş kalır", () => {
    assert.deepEqual(bul(uc, ["1", 1200], ["2", 1100]), { 1: ["inv:a 1200"], 2: ["inv:b 1100"] });
    assert.deepEqual(bul(uc, ["1", 1100], ["2", 1200]), { 1: ["inv:b 1100"], 2: ["inv:a 1200"] }, "ters sıra");
    assert.deepEqual(bul(uc, ["1", 2300]), { 1: ["inv:a 1200", "inv:b 1100"] }, "en eski iki borcun toplamı");
    assert.deepEqual(bul(uc, ["1", 1200], ["2", 2100]), { 1: ["inv:a 1200"], 2: ["inv:b 1100", "inv:c 1000"] }, "öbür kayıttan kalanların toplamı");
    assert.deepEqual(bul(uc, ["1", 500]), {}, "belli değil");
    assert.deepEqual(bul(uc, ["1", 500], ["2", 1100]), { 2: ["inv:b 1100"] }, "belli olmayan öbürünü engellemez");
    assert.deepEqual(bul([borc("a", 600), borc("b", 500), borc("c", 1100)], ["1", 1100]), { 1: ["inv:c 1100"] }, "hem en eski ikisinin toplamı hem tek fatura: fatura (S-258-120 = A)");
    assert.deepEqual(bul([borc("a", 1200), borc("b", 1100)], ["1", 1200], ["2", 400]), { 1: ["inv:a 1200"], 2: ["inv:b 400"] }, "geriye tek borç kaldıysa kısmî tutar da belli");
    assert.deepEqual(bul([borc("a", 900), borc("b", 900), borc("c", 900)], ["1", 900], ["2", 900]), { 1: ["inv:a 900"], 2: ["inv:b 900"] }, "aynı tutarlı aylık faturalar sırayla");
    assert.deepEqual(bul([borc("b", 1100), taksit(1, 400), taksit(2, 400), taksit(3, 400)], ["1", 1200]), { 1: ["t1 400", "t2 400", "t3 400"] }, "kartın taksitleri tek borçtur");
  });
  it("saklı borç önce yerini alır: anahtarıyla, değiştiyse aynı faturayla; ödenmiş kısmı yoktur", () => {
    assert.deepEqual(bul(uc, ["1", 1100], ["2", 1100, [borc("b", 1100)]]), { 2: ["inv:b 1100"] }, "b tutulu, 1.100 başka borca uymuyor");
    assert.deepEqual(bul([borc("a", 300), borc("b", 1100)], ["1", 1100], ["2", 1200, [borc("a", 1200)]]), { 1: ["inv:b 1100"], 2: ["inv:a 1200"] }, "900'ü ödenmiş");
    assert.deepEqual(bul([{ key: "line:devir-1", invoice: "a", plan: "", minor: 1200 }, borc("b", 1100)], ["1", 1100], ["2", 1200, [borc("a", 1200)]]), { 1: ["inv:b 1100"], 2: ["inv:a 1200"] }, "devirden sonra kalemin anahtarı değişir");
  });
});

describe("2.5.8 — Değersiz satırı düştüğü borcu saklar", { concurrency: false }, () => {
  it("öbür kayıt değersiz yazılmışken çıkarma, silme, geriye tarihli kayıt payı susturmaz; kutusuz satırın borcu bilinir", { timeout: 180_000 }, async () => {
    const D = await ac("2026-11-10");
    const x = await kur(D, { Çıkarılan: [6000, 5500], Silinen: [6000, 5500], "Geriye Kayıt": [6000], "Geriye Borç": [11500], "Geriye Borç, Uymayan": [10000], Kısmî: [6000, 5500], Bekçi: [6000, 5500], Kutusuz: [11500], Kutulu: [11500], "Geri Yüklenen": [11500], "Yalnız Kutusuz": [11500] });
    await yaz(D, x["Çıkarılan"], 1, 5500);
    await yaz(D, x.Silinen, 1, 5500);
    await yaz(D, x["Geriye Kayıt"], 0, 6000);
    for (const kim of ["Geriye Borç", "Geriye Borç, Uymayan"]) await yaz(D, x[kim], 0, 6000);
    await yaz(D, x["Kısmî"], 1, 2000);
    await yaz(D, x["Bekçi"], 0, 6000);
    const ilk = {};
    for (const [kim, ek] of [["Kutusuz", {}], ["Kutulu", kutu], ["Geri Yüklenen", {}]]) { ilk[kim] = await yaz(D, x[kim], 0, 6000, kutu); await yaz(D, x[kim], 0, 3000, ek); }
    await yaz(D, x["Yalnız Kutusuz"], 0, 7000);
    const a = id => ({ key: `inv:${id}`, invoice: id, plan: "", minor: 600000 });
    assert.deepEqual(dokum(D, x.Kutusuz.d[0]), [[a(x.Kutusuz.a)], [{ ...a(x.Kutusuz.b), minor: 300000 }]]);
    assert.deepEqual(dokum(D, x["Yalnız Kutusuz"].d[0]), [[a(x["Yalnız Kutusuz"].a), { ...a(x["Yalnız Kutusuz"].b), minor: 100000 }]]);
    assert.deepEqual(D.pay(x["Yalnız Kutusuz"].d[0]), [[700000, 0, ""]], "kutusuz satırın payı ve KDV dökümü boş");
    D.gun("2026-12-12");
    const cikar = k => D.yaz("çıkar", `accounts/${k.C}/doubtful/${k.d[0]}/release`, { date: "2026-12-12" });
    await cikar(x["Çıkarılan"]);
    await D.yaz("kaydı sil", `accounts/${x.Silinen.C}/doubtful/${x.Silinen.d[0]}`, undefined, "del");
    for (const k of [x["Çıkarılan"], x.Silinen]) k.d[0] = await D.supheliAl(k.C, 6000, "2026-12-12");
    x["Geriye Kayıt"].d.push(await D.supheliAl(x["Geriye Kayıt"].C, 5500, "2026-11-25"));
    for (const kim of ["Geriye Borç", "Geriye Borç, Uymayan"]) await D.kayit(x[kim].C, "debt", 5000, "2026-11-10", { dueDate: "2026-11-11" });
    await cikar(x["Kısmî"]);
    for (const kim of Object.keys(ilk)) await D.sil2(x[kim].C, x[kim].d[0], ilk[kim]);
    // Geri Yüklenen: kutusuz ikinci satır silinip geri gelir, dökümü aynıdır.
    const g = x["Geri Yüklenen"];
    await D.sil2(g.C, g.d[0], D.satir(g.d[0]));
    await D.geriYukle();
    assert.deepEqual(dokum(D, g.d[0]), [[{ ...a(g.b), minor: 300000 }]]);
    D.gun("2026-12-20");
    for (const [kim, i, tutar, beklenen] of [["Çıkarılan", 0, 6000, 100000], ["Silinen", 0, 6000, 100000], ["Geriye Kayıt", 1, 5500, 50000], ["Geriye Borç", 0, 5500, 50000], ["Bekçi", 1, 5500, 50000],
      ["Kutusuz", 0, 8500, 122727], ["Kutulu", 0, 8500, 122727], ["Geri Yüklenen", 0, 8500, 122727], ["Yalnız Kutusuz", 0, 4500, 40909]]) assert.deepEqual(await pay(D, x[kim], i, tutar), [beklenen, ""], kim); // 6.000'in 1.000'i + 2.500 × 500 ÷ 5.500
    // S-258-112 = A: öbür kayıt çıkarılınca kalan da kaydın kendi faturasındandır — Kısmî: 3.500 × 500 ÷ 5.500 = 318,18 (ilk 2.000 kutusuz yazılmıştı, onun payı yok).
    assert.deepEqual(await pay(D, x["Kısmî"], 1, 3500), [31818, ""], "Kısmî");
    await D.degersiz(x["Kısmî"].C, x["Kısmî"].d[1], 3500, "2026-12-20", kutu);
    assert.deepEqual(await D.acik(x["Kısmî"].a, x["Kısmî"].b), [6000, 0], "Kısmî");
    // Tutarı hiçbir faturaya uymayan kaydın borçlarının arasına borç girdiyse susma kuralı durur (11.500 iki faturanın toplamıdır: S-258-120 = A, susmaz).
    for (const [kim, i, tutar, neden] of [["Geriye Borç, Uymayan", 0, 4000, EKLENEN]]) {
      const [minor, why] = await pay(D, x[kim], i, tutar);
      assert.equal(minor, 0, kim);
      assert.match(why, neden, kim);
    }
    await D.mutabakat("son");
  });

  it("öbür kayıt yazılmadan önce çıkarılmışsa pay kaydın kendi faturasındandır; çıkarılan kayıt silinince de döküm durur (S-258-112 = A)", { timeout: 120_000 }, async () => {
    const D = await ac("2026-11-10");
    const x = await kur(D, { Önce: [6000, 5500], Üçlü: [6000, 5500], Ters: [5500, 6000], İadeli: [6000, 5500], "İadeli, Yeni Borçlu": [6000, 5500], "Kısmî, Yeniden Alınan": [6000, 5500], "Belli Olmayan": [] });
    const sakli = k => k.d.map(id => JSON.parse(D.satirlar("SELECT held_debts AS d FROM doubtful_receivables WHERE id = ?", id)[0].d || "[]").map(debt => [debt.invoice, debt.minor]));
    assert.deepEqual([sakli(x["Önce"]), sakli(x.Ters)], [[[[x["Önce"].a, 600000]], [[x["Önce"].b, 550000]]], [[[x.Ters.b, 550000]], [[x.Ters.a, 600000]]]], "kayıt alınırken");
    // İadeli: 5.500'lük faturanın 2.750'si geri gelir; kaydın tutarı artık hiçbir faturaya uymaz, borcu alındığı günden bellidir.
    // Yeni Borçlu: kaydın artan 2.750'si sonradan yazılmış, vadesi daha erken 3.000'i tutar; değersiz yazılan yine önce kendi faturasındandır.
    for (const kim of ["İadeli", "İadeli, Yeni Borçlu"]) {
      const kalem = (await D.oku(`invoices/${x[kim].b}`)).lines[0].id;
      await D.yaz("iade", "invoices", { kind: "sale_return", accountId: x[kim].C, originalId: x[kim].b, issueDate: "2026-12-10", lines: [{ originLineId: kalem, name: "Hizmet", qty: 0.5, unitPrice: 5000, discountRate: 0, vatRate: 10 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
    }
    await D.kayit(x["İadeli, Yeni Borçlu"].C, "debt", 3000, "2026-11-10", { dueDate: "2026-11-16" });
    await yaz(D, x["Kısmî, Yeniden Alınan"], 1, 2000, kutu);
    // Belli Olmayan: 2.500 üç faturanın hiçbirine uymaz; ilk 1.000'i 5.500'lük faturadandır. Çıkarılan 6.000'in borcu bellidir, kalan 1.500 yine 5.500'lük faturada durur: pay susmaz.
    const u = x["Belli Olmayan"];
    await D.fatura(u.C, "2026-12-10", { net: 4000, kdv: 1, vade: "2027-01-10" });
    for (const tutar of [6000, 2500]) u.d.push(await D.supheliAl(u.C, tutar, "2026-12-10"));
    await yaz(D, u, 1, 1000, kutu);
    assert.deepEqual([sakli(u)[1], D.paylar(u.d[1])], [[], [9091]]);
    const cikar = (k, i, gun) => D.yaz("çıkar", `accounts/${k.C}/doubtful/${k.d[i]}/release`, { date: gun });
    D.gun("2026-12-12");
    await cikar(x["Önce"], 0, "2026-12-12");
    await cikar(x.Ters, 0, "2026-12-12");
    for (const kim of ["İadeli", "İadeli, Yeni Borçlu", "Kısmî, Yeniden Alınan", "Belli Olmayan"]) await cikar(x[kim], 0, "2026-12-12");
    await D.supheliAl(x["Kısmî, Yeniden Alınan"].C, 6000, "2026-11-25"); // sırada 5.500'lük kaydın önüne girer
    // Üçlü: çıkarılan kayıt yeniden alınır, 3.000'lik yeni borç da şüpheliye girer; 5.500'lük kaydın borcu değişmez.
    await cikar(x["Üçlü"], 0, "2026-12-12");
    await D.kayit(x["Üçlü"].C, "debt", 3000, "2026-12-12", { dueDate: "2026-12-13" });
    for (const tutar of [6000, 3000]) x["Üçlü"].d.push(await D.supheliAl(x["Üçlü"].C, tutar, "2026-12-12"));
    D.gun("2026-12-20");
    assert.deepEqual(await pay(D, x["Önce"], 1, 5500), [50000, ""]);
    assert.deepEqual(await pay(D, x["Önce"], 1, 2200), [20000, ""]);
    assert.deepEqual(await pay(D, x["Üçlü"], 1, 5500), [50000, ""]);
    assert.deepEqual(await pay(D, x.Ters, 1, 6000), [100000, ""]);
    for (const kim of ["İadeli", "İadeli, Yeni Borçlu"]) assert.deepEqual(await pay(D, x[kim], 1, 2750), [25000, ""], kim);
    assert.deepEqual(await pay(D, x["Kısmî, Yeniden Alınan"], 1, 3500), [31818, ""], "ilk 2.000'le birlikte 500");
    assert.deepEqual(await pay(D, u, 1, 1500), [13636, ""], "ilk 1.000'le birlikte 227,27");
    for (const [kim, i, tutar, fatura] of [["Önce", 1, 5500, "b"], ["Üçlü", 1, 5500, "b"], ["Ters", 1, 6000, "a"], ["İadeli", 1, 2750, "b"], ["İadeli, Yeni Borçlu", 1, 2750, "b"], ["Kısmî, Yeniden Alınan", 1, 3500, "b"]]) {
      await D.degersiz(x[kim].C, x[kim].d[i], tutar, "2026-12-20", kutu);
      assert.deepEqual(dokum(D, x[kim].d[i]).slice(-1), [[{ key: `inv:${x[kim][fatura]}`, invoice: x[kim][fatura], plan: "", minor: tutar * 100 }]], kim);
    }
    await D.yaz("çıkarılan kaydı sil", `accounts/${x["Önce"].C}/doubtful/${x["Önce"].d[0]}`, undefined, "del");
    assert.deepEqual([await D.acik(x["Önce"].a, x["Önce"].b), D.paylar(x["Önce"].d[1])], [[6000, 0], [50000]]);
    for (const kim of ["İadeli", "İadeli, Yeni Borçlu", "Kısmî, Yeniden Alınan"]) assert.deepEqual(await D.acik(x[kim].a, x[kim].b), [6000, 0], kim);
    await D.mutabakat("son");
  });

  it("kutusuz satır kutulunun kuruş birikimine girmez; Serbest Meslek Kazanç Defteri'nde pay yok, döküm var; yeniden dağıtılan kartta borç kartında kalır", { timeout: 120_000 }, async () => {
    const D = await ac("2026-11-10");
    const C = await D.cari("Kuruş");
    const f = await D.fatura(C, "2026-11-10", { net: 150.02, kdv: 20 });
    const T = await D.cari("Taksitli");
    await D.kayit(T, "debt", 900, "2026-11-10", { dueDate: "2027-06-30" });
    const t = await D.taksitliFatura(T, "2026-11-10", "2026-12-15"); // 6.000: 3 × 2.000
    D.gun("2026-12-01");
    const did = await D.supheliAl(C, 180.02, "2026-12-01");
    const tid = await D.supheliAl(T, 6900, "2026-12-01");
    D.gun("2026-12-10");
    await D.degersiz(C, did, 60, "2026-12-10");
    await D.degersiz(C, did, 60.01, "2026-12-10", kutu);
    await D.degersiz(C, did, 60.01, "2026-12-10", kutu);
    assert.deepEqual(D.paylar(did), [0, 1000, 1000]);
    assert.deepEqual(dokum(D, did).flat().map(row => [row.invoice, row.minor]), [[f, 6000], [f, 6001], [f, 6001]]);
    await D.degersiz(T, tid, 2500, "2026-12-10");
    const [d] = dokum(D, tid);
    const plan = D.satirlar("SELECT id FROM plans WHERE invoice_id = ?", t)[0].id;
    assert.deepEqual(d.map(row => [row.invoice, row.plan, row.minor]), [[t, plan, 200000], [t, plan, 50000]]);
    await D.yaz("Otomatik Dağıt", `plans/${plan}/distribute`, { count: 2, firstDue: "2026-12-15", everyMonths: 1 });
    const r = await D.form(T, tid, "2026-12-10", "4400");
    assert.equal(r.vatShareMinor, 58333); // 3.500 × 1.000 ÷ 6.000
    assert.match(r.vatShareNote, /^Tutarın 900,00 TL'si faturadan doğmadığı için/);
    await D.defterTuru("professional");
    await D.degersiz(T, tid, 3500, "2026-12-10");
    assert.deepEqual(dokum(D, tid)[1].reduce((sum, row) => sum + (row.invoice === t ? row.minor : 0), 0), 350000);
    assert.deepEqual(D.paylar(tid), [0, 0]);
  });

  it("2.5.7'nin yazdığı satırda döküm yoktur: sayılar 2.5.7'deki gibi, göç hiçbir satırı doldurmaz", { timeout: 180_000, skip: tagsAvailable(["v2.5.7"]) ? false : "v2.5.7 etiketi yok" }, async () => {
    const yer = klasor();
    const E = await ac("2026-11-10", { surum: "v2.5.7", yer });
    const x = await kur(E, { Çıkarılan: [6000, 5500], Kutusuz: [11500] });
    await yaz(E, x["Çıkarılan"], 1, 5500);
    const ilk = await yaz(E, x.Kutusuz, 0, 6000, kutu);
    await yaz(E, x.Kutusuz, 0, 3000);
    E.gun("2026-12-12");
    await E.yaz("çıkar", `accounts/${x["Çıkarılan"].C}/doubtful/${x["Çıkarılan"].d[0]}/release`, { date: "2026-12-12" });
    x["Çıkarılan"].d[0] = await E.supheliAl(x["Çıkarılan"].C, 6000, "2026-12-12");
    await E.sil2(x.Kutusuz.C, x.Kutusuz.d[0], ilk);
    E.gun("2026-12-20");
    const once = [await pay(E, x["Çıkarılan"], 0, 6000), await pay(E, x.Kutusuz, 0, 8500)];
    await E.close();
    const D = await ac("2026-12-20", { yer });
    assert.equal(D.satirlar("SELECT COUNT(*) AS n FROM account_entries WHERE debt_detail <> ''")[0].n, 0);
    assert.deepEqual([await pay(D, x["Çıkarılan"], 0, 6000), await pay(D, x.Kutusuz, 0, 8500)], once);
    assert.match(once[0][1], CIKARMA);
    assert.deepEqual(once[1], [100000, ""]); // 2.5.7'nin sayısı (BİLİNEN SINIR; doğrusu 1.227,27)
    await D.mutabakat("2.5.7 dosyası");
  });
});
