// 2.5.8 (8. iş; 7-1.11 / 1 ve 5) — Değersiz Alacak satırı hangi borçlardan düştüğünü kendisi saklar (account_entries.debt_detail); KDV payı oradan okunur. Sayılar elle:
// A 6.000 (%20, KDV 1.000), B 5.500 (%10, KDV 500).
//
// NASIL BOZULUR: kutusuz satır araya girer, ilk satır silinir · öbür kayıt değersiz yazıldıktan sonra çıkarılır / silinir / geriye tarihli alınır · satır silinip geri yüklenir · kartın taksitleri
//   yeniden dağıtılır · öbür kaydın yalnız bir kısmı değersiz (susma kuralı durur) · 2.5.7'nin yazdığı satırda döküm yok · Serbest Meslek Kazanç Defteri'nde pay yok ama döküm var.
// DERS 59 (hangi yanlış kod geçerdi?): dökümü yazıp okumayan → 1.227,27 yerine 1.000 · kısmen yazılmış kaydı da sabitleyen → "1e" susmaz · dökümü vat_detail'e yazan → Kuruş 10 + 10 yerine 20 ·
//   dökümü yalnız kutu işaretliyken yazan → "5" ve Döküm hücresi · geri yüklemede taşımayan → Geri Yüklenen.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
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

describe("2.5.8 — Değersiz satırı düştüğü borcu saklar", { concurrency: false }, () => {
  it("öbür kayıt değersiz yazılmışken çıkarma, silme, geriye tarihli kayıt payı susturmaz; kutusuz satırın borcu bilinir", { timeout: 180_000 }, async () => {
    const D = await ac("2026-11-10");
    const x = await kur(D, { Çıkarılan: [6000, 5500], Silinen: [6000, 5500], "Geriye Kayıt": [6000], "Geriye Borç": [11500], Kısmî: [6000, 5500], Bekçi: [6000, 5500], Kutusuz: [11500], Kutulu: [11500], "Geri Yüklenen": [11500], "Yalnız Kutusuz": [11500] });
    await yaz(D, x["Çıkarılan"], 1, 5500);
    await yaz(D, x.Silinen, 1, 5500);
    await yaz(D, x["Geriye Kayıt"], 0, 6000);
    await yaz(D, x["Geriye Borç"], 0, 6000);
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
    await D.kayit(x["Geriye Borç"].C, "debt", 5000, "2026-11-10", { dueDate: "2026-11-11" });
    await cikar(x["Kısmî"]);
    for (const kim of Object.keys(ilk)) await D.sil2(x[kim].C, x[kim].d[0], ilk[kim]);
    // Geri Yüklenen: kutusuz ikinci satır silinip geri gelir, dökümü aynıdır.
    const g = x["Geri Yüklenen"];
    await D.sil2(g.C, g.d[0], D.satir(g.d[0]));
    await D.geriYukle();
    assert.deepEqual(dokum(D, g.d[0]), [[{ ...a(g.b), minor: 300000 }]]);
    D.gun("2026-12-20");
    for (const [kim, i, tutar, beklenen] of [["Çıkarılan", 0, 6000, 100000], ["Silinen", 0, 6000, 100000], ["Geriye Kayıt", 1, 5500, 50000], ["Bekçi", 1, 5500, 50000],
      ["Kutusuz", 0, 8500, 122727], ["Kutulu", 0, 8500, 122727], ["Geri Yüklenen", 0, 8500, 122727], ["Yalnız Kutusuz", 0, 4500, 40909]]) assert.deepEqual(await pay(D, x[kim], i, tutar), [beklenen, ""], kim); // 6.000'in 1.000'i + 2.500 × 500 ÷ 5.500
    // Öbür kaydın yalnız bir kısmı değersizse ya da kaydın kendi borçlarının arasına borç girdiyse susma kuralı durur.
    for (const [kim, i, tutar, neden] of [["Kısmî", 1, 3500, CIKARMA], ["Geriye Borç", 0, 5500, EKLENEN]]) {
      const [minor, why] = await pay(D, x[kim], i, tutar);
      assert.equal(minor, 0, kim);
      assert.match(why, neden, kim);
    }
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
