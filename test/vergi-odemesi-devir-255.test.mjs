// 2.5.5 son inceleme (s10-para2 B1) — VERGİ ÖDEMESİ DEVREDİLMİŞ DOSYADA. Yıl sonu devri geçen yılın 360 bakiyesini açılış satırıyla taşır (Mizan onu sayar); Vergi Ödemesi ekranı
// saymıyordu: Ocak'ta Aralık KDV'si ödenirken "KDV (Ödenecek 0,00)" yazıyor ve "Ödenecek Vergiyi Aşıyor" diye soruyordu (2.5.4'te de böyle). Kural (S-KD3-3 = a): devirli = devirsiz.
// KÂHİN (ders 5): (1) elle yazılmış sayılar (aşağıdaki tablo); (2) aynı adımların devredilmemiş ikizi. Tutarlar kuruş.
//   2026: kira 10.000 (stopaj 2.000) · temizlik 2.000 + 400 KDV (tevkifat 9/10 = 360) · satış KDV 2.000 − alış KDV'leri 400 + 800 → Aralık mahsubu 800 ödenecek · 26.12'de 300 stopaj ödendi
//   31.12: KDV 360 + 800 = 1.160 · Muhtasar 2.000 − 300 = 1.700 · 360 toplamı 2.860
//   2027: 15.01 kira 5.000 (stopaj 1.000) · 26.01 bankadan muhtasar 1.700 · 28.01 Kasa'dan KDV 1.160 → kalan KDV 0 · Muhtasar 1.000 · toplam 1.000
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: açılışı saymayan: 1, 2 (0 / 1.000) · hepsini KDV'ye yazan: 1 (2.860 / 0) · türü ikinci devirde yitiren: 4 · açılışı iki kez sayan: 1 ·
//   2.5.4'ün türsüz açılışını yok sayan: 5 · Devri Yenile'de ayırmayan: 6 · aşımı hiç sormayan: 3.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { dosyaAc, islemler } from "./fixtures/fatura-255-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ESKI = "v2.5.4";
const VERGI = "tax";
const acik = { rest: "open" };

/** Vergi Ödemesi penceresinin gösterdiği bakiyeler (kuruş): [KDV, Muhtasar ve Stopaj, Diğer = toplam, toplam]. */
const ekran = async D => {
  const veri = await D.oku(VERGI);
  const tur = Object.fromEntries(veri.types.map(row => [row.key, row.balanceMinor]));
  return [tur.kdv, tur.muhtasar, tur.other, veri.totalMinor];
};
const mizan360 = async D => {
  const { trial } = await D.oku("ledger");
  const row = trial.accounts.find(item => item.code === "360");
  return row ? -Math.round(Number(row.balance) * 100) : 0;
};
const kira = (D, gun, no, net) => D.yaz("kira", "invoices", { kind: "purchase", scenario: "expense_purchase", accountId: D.kimlik.kiraci, issueDate: gun, number: no, profile: "KAGIT", stoppageRate: 20, lines: [{ name: "Kira", qty: 1, unitPrice: net, vatRate: 0, exemptionCode: "351", expenseCode: "rent" }], payment: acik, force: true });
/** Yıl sonu devri ve programın yeniden açılması (yeni yıl dosyası açılışta devreye girer). */
const devirYap = async (D, gun, kesim) => {
  D.gun(gun);
  await devret(D.api, "sirket-001", kesim);
  await D.close();
  return Object.assign(await dosyaAc(gun, { yer: D.yer }), { kimlik: D.kimlik });
};
const ode = (D, govde) => D.dene(`${VERGI}/payments`, { date: D.saat().toISOString().slice(0, 10), cashForce: true, similarOk: true, ...govde });

async function kur(D) {
  D.kimlik = {};
  D.kimlik.banka = (await D.yaz("banka", "bank/accounts", { name: "Ziraat", kind: "demand", currency: "TRY", bankName: "Ziraat", opening: "50000", openingDate: "2026-09-01" })).id;
  const musteri = await D.cari("Müşteri Bir");
  D.kimlik.kiraci = await D.cari("Kiraya Veren", "supplier");
  const temizlik = await D.cari("Temizlik Ltd.", "supplier");
  const kirtasiye = await D.cari("Kırtasiyeci", "supplier");
  D.gun("2026-12-02");
  await kira(D, "2026-12-02", "KIRA-12", 10_000);
  await D.yaz("temizlik (tevkifat)", "invoices", { kind: "purchase", scenario: "expense_purchase", accountId: temizlik, issueDate: "2026-12-02", number: "PRL-33", profile: "KAGIT", lines: [{ name: "Temizlik", qty: 1, unitPrice: 2_000, vatRate: 20, withholdingCode: "612", expenseCode: "cleaning" }], payment: acik, force: true });
  D.gun("2026-12-05");
  await D.fatura(musteri, "2026-12-05", { net: 10_000, kdv: 20 });
  await D.yaz("kırtasiye", "invoices", { kind: "purchase", scenario: "expense_purchase", accountId: kirtasiye, issueDate: "2026-12-05", number: "AL-1", lines: [{ name: "Kırtasiye", qty: 1, unitPrice: 4_000, vatRate: 20, expenseCode: "office" }], payment: acik, force: true });
  D.gun("2026-12-26");
  await D.yaz("stopaj ödemesi", `${VERGI}/payments`, { way: "bank", accountId: D.kimlik.banka, date: "2026-12-26", taxType: "muhtasar", amount: "300" });
  D.gun("2026-12-31");
  await D.yaz("Aralık mahsubu", `${VERGI}/vat-offset`, { month: "2026-12" });
  return D;
}
const BEKLENEN = {
  kapanis: [116_000, 170_000, 286_000, 286_000],
  ocak: [116_000, 270_000, 386_000, 386_000],
  sonra: [0, 100_000, 100_000, 100_000],
};

for (const devirli of [false, true]) {
  describe(`Vergi Ödemesi: ${devirli ? "devredilmiş dosya" : "devredilmemiş ikizi"}`, () => {
    let D;
    before(async () => {
      D = await kur(await dosyaAc("2026-09-01"));
      assert.deepEqual(await ekran(D), BEKLENEN.kapanis, "ön koşul: 31.12.2026");
      if (devirli) D = await devirYap(D, "2027-01-05", "2026-12-31");
      else D.gun("2027-01-05");
    });
    after(async () => {
      await D?.close();
      removeTestDir(D?.yer.root);
    });

    it("1) Ocak'ta pencere geçen yılın KDV ve stopaj borcunu türüyle gösterir (KDV 1.160 · Muhtasar 1.700 · toplam 2.860)", async () => {
      assert.deepEqual(await ekran(D), BEKLENEN.kapanis);
      if (devirli) {
        const satir = D.satirlar("SELECT id, minor FROM vat_openings WHERE account = '360' ORDER BY id").map(row => [row.id, row.minor]);
        assert.deepEqual(satir, [["devir-2026-vergi-360-kdv", -116_000], ["devir-2026-vergi-360-muhtasar", -170_000]], "ön koşul: açılış satırları türüyle");
      }
    });

    it("2) yeni yılın stopajı eklenir; geçen yılın stopajı ve KDV'si soru çıkmadan ödenir; kalan 1.000", async () => {
      D.gun("2027-01-15");
      await kira(D, "2027-01-15", "KIRA-01", 5_000);
      assert.deepEqual(await ekran(D), BEKLENEN.ocak);
      D.gun("2027-01-26");
      const stopaj = await ode(D, { way: "bank", accountId: D.kimlik.banka, taxType: "muhtasar", amount: "1.700" });
      assert.deepEqual([stopaj.status, stopaj.code], [200, undefined], JSON.stringify(stopaj.error));
      D.gun("2027-01-28");
      const kdv = await ode(D, { way: "cash", taxType: "kdv", amount: "1.160" });
      assert.deepEqual([kdv.status, kdv.code], [200, undefined], JSON.stringify(kdv.error));
      assert.deepEqual(await ekran(D), BEKLENEN.sonra);
      assert.equal(await mizan360(D), 100_000, "Mizan'daki 360 = penceredeki toplam");
    });

    it("3) borcu aşan ödeme yine sorar (409 tax-exceeds), iletideki bakiye kalan stopaj; kayıt yazılmaz", async () => {
      const fazla = await ode(D, { way: "cash", taxType: "muhtasar", amount: "1.000,01" });
      assert.deepEqual([fazla.status, fazla.code], [409, "tax-exceeds"]);
      assert.match(fazla.error, /\(360\) 1\.000,00 TL; ödenen 1\.000,01 TL/);
      const kdv = await ode(D, { way: "cash", taxType: "kdv", amount: "0,01" });
      assert.deepEqual([kdv.status, kdv.code], [409, "tax-exceeds"], "ödenmiş KDV'ye yeni ödeme sorulur");
      assert.deepEqual(await ekran(D), BEKLENEN.sonra);
    });

    it("4) ikinci yıl devrinden sonra da türüyle durur (Muhtasar 1.000)", async () => {
      if (devirli) D = await devirYap(D, "2028-01-05", "2027-12-31");
      else D.gun("2028-01-05");
      assert.deepEqual(await ekran(D), BEKLENEN.sonra);
      assert.equal(await mizan360(D), 100_000);
      const odeme = await ode(D, { way: "cash", taxType: "muhtasar", amount: "1.000" });
      assert.deepEqual([odeme.status, odeme.code], [200, undefined], JSON.stringify(odeme.error));
      assert.deepEqual(await ekran(D), [0, 0, 0, 0]);
    });
  });
}

/** Aynı kayıtlar, yayındaki sürümün gerçek koduyla devredilmiş; dosya bugünkü kodla açılır. */
async function eskiDevir() {
  const eski = await dosyaAc("2026-09-01", { surum: ESKI });
  const company = (await eski.ok("şirket", eski.api.post("/api/companies", { name: "İkinci", select: false }))).company.id;
  const sirket = o => islemler(o.srv.app, o.api, { adres: url => at(url, company) });
  const { kimlik } = await kur(sirket(eski));
  eski.gun("2027-01-05");
  await devret(eski.api, company, "2026-12-31");
  await eski.close();
  const ortam = await dosyaAc("2027-01-05", { yer: eski.yer });
  return { ortam, company, D: Object.assign(sirket(ortam), { kimlik }) };
}

describe(`${ESKI}'ün gerçek koduyla devredilmiş dosya: açılış satırı türsüz`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  let ortam;
  let D;
  let company;
  before(async () => {
    ({ ortam, D, company } = await eskiDevir());
  });
  after(async () => {
    await ortam?.close();
    removeTestDir(ortam?.yer.root);
  });

  it("5) toplam doğru; devreden KDV satırında görünür (pencere bunu söyler); geçen yılın stopajı soru çıkmadan ödenir; toplamı aşan sorar", async () => {
    const veri = await D.oku(VERGI);
    assert.deepEqual([await ekran(D), veri.unsplitMinor], [[286_000, 0, 286_000, 286_000], 286_000]);
    D.gun("2027-01-26");
    const stopaj = await ode(D, { way: "cash", taxType: "muhtasar", amount: "1.700" });
    assert.deepEqual([stopaj.status, stopaj.code], [200, undefined], JSON.stringify(stopaj.error));
    assert.deepEqual(await ekran(D), [116_000, 0, 116_000, 116_000]);
    const fazla = await ode(D, { way: "cash", taxType: "muhtasar", amount: "1.160,01" });
    assert.deepEqual([fazla.status, fazla.code], [409, "tax-exceeds"]);
  });

  it("6) Devri Yenile türlere ayırır; ardından KDV soru çıkmadan ödenir, ödenmiş stopaja yeni ödeme sorulur", async () => {
    const is = await yenileBaslat(ortam.api, company);
    const son = await bitir(ortam.api, is);
    assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
    const veri = await D.oku(VERGI);
    assert.deepEqual([await ekran(D), veri.unsplitMinor], [[116_000, 0, 116_000, 116_000], 0]);
    const stopaj = await ode(D, { way: "cash", taxType: "muhtasar", amount: "1" });
    assert.deepEqual([stopaj.status, stopaj.code], [409, "tax-exceeds"], "ayrılınca stopajın payı yalnız kendi borcudur");
    const kdv = await ode(D, { way: "cash", taxType: "kdv", amount: "1.160" });
    assert.deepEqual([kdv.status, kdv.code], [200, undefined], JSON.stringify(kdv.error));
    assert.equal((await D.oku(VERGI)).totalMinor, 0);
  });

  // dk-inceleme-2 V-1: türü bilinmeyen devreden, her ay stopajlı kira ödeyen ofiste stopaj ödemesinin önüne soru çıkarmaz. Geçen yılın vergisi bittikten sonra da "ayrılmadı" yazabilir
  // (BİLİNEN SINIR; çıkışı Devri Yenile, hücre 6). Toplam: 2.860 + 2 × 1.000 stopaj + 2 × 400 KDV − ödenenler = 0.
  it("7) Devri Yenile yapılmadan her ayın stopajı ve KDV'si soru çıkmadan ödenir; toplam ve Mizan 0'a iner", async () => {
    const { ortam: ikinci, D: E } = await eskiDevir();
    try {
      const musteri = await E.cari("Müşteri İki");
      const odenir = async (gun, taxType, amount) => {
        E.gun(gun);
        const odeme = await ode(E, { way: "cash", taxType, amount });
        assert.deepEqual([odeme.status, odeme.code], [200, undefined], `${gun} ${taxType} ${amount}: ${JSON.stringify(odeme.error)}`);
      };
      const ayinBelgeleri = async gun => {
        E.gun(gun);
        await kira(E, gun, `KIRA-${gun}`, 5_000);
        await E.fatura(musteri, gun, { net: 2_000, kdv: 20 });
      };
      const mahsup = async (gun, month) => {
        E.gun(gun);
        await E.yaz(`${month} mahsubu`, `${VERGI}/vat-offset`, { month });
      };
      await odenir("2027-01-26", "muhtasar", "1.700");
      await odenir("2027-01-28", "kdv", "1.160");
      await ayinBelgeleri("2027-01-30");
      await mahsup("2027-02-05", "2027-01");
      await odenir("2027-02-26", "muhtasar", "1.000");
      await ayinBelgeleri("2027-02-27");
      await odenir("2027-02-28", "kdv", "400");
      await mahsup("2027-03-05", "2027-02");
      await odenir("2027-03-26", "muhtasar", "1.000");
      await odenir("2027-03-28", "kdv", "400");
      assert.deepEqual([(await E.oku(VERGI)).totalMinor, Math.abs(await mizan360(E))], [0, 0]);
    } finally {
      await ikinci.close();
      removeTestDir(ikinci.yer.root);
    }
  });
});
