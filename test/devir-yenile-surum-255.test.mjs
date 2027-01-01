// 2.5.5 ORTAK ZEMİN Z2 (docs/devir/2.5.5-DEVAM/zemin-girdi.md): 2.5.4 İLE DEVREDİLMİŞ dosya 2.5.5'te Devri Yenile ile düzeltilir. Kaynağın (devir öncesi yedeğin) KOPYASI programın şemasına
// çıkarılır; yedeğin kendisi, canlı dosya ve arşiv oturum boyunca değişmez.
// ESKİ SÜRÜM: 2.5.4'ün GERÇEK koduyla, kendi API'sinden iki şirket (001 ve 002) kurulur ve İKİSİ de o kodla devredilir (001'in devri 2.5.4'ün kendi yeniden açılışında uygulanır).
// KÂHİN (ders 5): aynı işlemler + aynı Aralık düzeltmeleri HİÇ devredilmemiş dosyada; sayılar ayrıca elle hesaplandı (BEKLENEN).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Kapıyı açıp kopyayı göç ettirmeyen kod: oturum kendi dosyasını açılışta göç ettirir, taban eski kalır → Bitir 'şema farkı' ile durur (kırmızı).
// Yalnız tabanı ya da yedeğin kendisini göç ettiren kod: özet denetimi kırmızı. Düzeltmeyi uygulamayan yenileme: BEKLENEN ≠ önceki sayılar (her caride en az bir sayı değişir).
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { acik, islemler, saat, taksit } from "./fixtures/para-254-ortak.mjs";
import { ROOT, dataDigest, fileSha, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { YIL, bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { oturumOf } from "./fixtures/d4c3-ortak.mjs";
import { workRootOf } from "../server/lib/devir/apply.mjs";
import { archiveDirOf, archiveFileOf } from "../server/lib/devir/archives.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { DEVIR_SOURCE_FILE } from "../server/lib/devir/renew.mjs";
import { removeTestDir } from "./helpers.mjs";

const { __devirUygulamaTest: kanca } = await import("../server/routes/devir.mjs");
const ESKI = tagsAvailable(["v2.5.4"]) ? "v2.5.4" : "ace3aad17"; // etiket yayınla konur; o zamana kadar yayımlanan kodun kendisi (ana dalda)
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const DEVIR = "2027-01-05";
const BUGUN = "2027-01-06";

// ---------- Yılın işleri (tutarlar TL) ----------
async function yil(p, s) {
  const o = { ayse: await p.cari("Ayşe Yenileme"), berk: await p.cari("Berk Yenileme"), cem: await p.cari("Cem Yenileme"), toptanci: await p.cari("Yenileme Toptancı", "supplier") };
  s.gun("2026-10-05");
  o.fatura = await p.fatura(o.ayse, "2026-10-05", 4, acik); // 1.200, vadesi belge günü
  await p.kayit(o.ayse, "in", 200, "2026-10-05");
  s.gun("2026-11-10");
  o.kart = await p.kart(o.berk, "2026-11-10", 900, 3, "2026-12-10"); // 300 · 10.12 · 10.01 · 10.02
  o.cemA = await p.fatura(o.cem, "2026-11-10", 2, acik); // 600
  s.gun("2026-11-20");
  o.cemB = await p.fatura(o.cem, "2026-11-20", 1, acik, { fiyat: 500 }); // 500
  return o;
}
async function yilSonu(p, s, o) {
  s.gun("2026-12-10");
  await p.karttan(o.berk, 300, "2026-12-10", o.kart);
  await p.fatura(o.toptanci, "2026-12-10", 2, acik, { fiyat: 250, kind: "purchase" });
  await p.kayit(o.toptanci, "out", 120, "2026-12-10");
  await p.supheli(o.cem, 700, "2026-12-10");
}
/** Unutulan Aralık kayıtları: devredilmemiş dosyada kendi gününde, devirli dosyada düzeltme oturumunda. */
const duzeltmeler = [
  ["2026-12-15", (p, o) => p.fatura(o.ayse, "2026-12-15", 1, acik, { fiyat: 250 })],
  ["2026-12-20", (p, o) => p.kayit(o.cem, "in", 150, "2026-12-20")],
  ["2026-12-28", (p, o) => p.karttan(o.berk, 100, "2026-12-28", o.kart)],
];
// Elle: Ayşe 1.200 − 200 = 1.000 (düzeltmeyle + 250) · Berk 900 − 300 = 600 (düzeltmeyle − 100; Ocak taksidinden) · Cem 1.100, 700'ü şüpheli (düzeltmenin 150'si önce şüpheliyi düşer) · Toptancı 500 − 120 (Gecikmiş yalnız müşterinin borcudur).
const ONCE = { ayse: [100000, "100000/0", 0], berk: [60000, "0/0", 0], cem: [110000, "40000/0", 70000], toptanci: [-38000, "0/0", 0] };
const BEKLENEN = { ayse: [125000, "125000/0", 0], berk: [50000, "0/0", 0], cem: [95000, "40000/0", 55000], toptanci: [-38000, "0/0", 0] };
const TAKSIT_ONCE = ["30000→0", "0→30000", "0→30000"];
const TAKSIT = ["30000→0", "10000→20000", "0→30000"];

const sema = file => {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return db.prepare("PRAGMA user_version").get().user_version;
  } finally {
    db.close();
  }
};
const oku = async (p, o) => {
  const out = {};
  for (const ad of Object.keys(ONCE)) {
    const { bakiye, gecikmis, supheli } = await p.oku(o[ad]);
    out[ad] = [bakiye, gecikmis, supheli];
  }
  return out;
};
const taksitleri = async (p, o) => (await p.taksitler(o.kart)).satirlar;
/** Klasördeki her dosyanın özeti (yedek klasörü değişti mi). */
const klasor = dir => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter(item => item.isFile()).map(item => path.join(item.parentPath, item.name)).sort().map(file => [path.relative(dir, file), fileSha(file)]));

describe(`2.5.5 ZEMİN Z2 — 2.5.4'ün gerçek koduyla (${ESKI}) devredilmiş dosyada Devri Yenile`, () => {
  const roots = [];
  const O = {};
  const once = {};
  const s = saat("2026-10-05");
  let dizin;
  let side;
  let iki;
  let ikiz;
  const sirketler = () => [[ROOT, "001"], [iki, "002"]];
  const dosyalar = company => {
    const dataDir = dataDirOf(side, company);
    const yedek = side.server.app.backups.listDevirBackupsFor(side.server.app.companies.get(company)).find(item => String(item.name).includes("devir-oncesi"));
    return { live: liveOf(side, company), arsiv: archiveFileOf(dataDir, YIL), arsivDir: archiveDirOf(dataDir, YIL), calisma: workRootOf(dataDir), yedek: yedek.dir, yedekDosyasi: path.join(yedek.dir, yedek.database) };
  };
  const degismezler = company => {
    const d = dosyalar(company);
    return { canli: dataDigest(d.live), arsiv: fileSha(d.arsiv), yedek: klasor(d.yedek) };
  };
  const baslat = (company, ek = {}) => side.api.post("/api/admin/devir/yenile", { company, uyari: true, gerekce: "Aralık düzeltmesi", ...ek });

  before(async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "yenile-surum-"));
    roots.push(kok);
    dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    let eski = await bootVersion(ESKI, { ...dizin, now: s.now, env: ENV });
    try {
      let api = await eski.login();
      const kur = await api.post("/api/companies", { name: "Yenileme İki" });
      iki = kur.data.company.id;
      for (const [company, ad] of sirketler()) {
        s.gun("2026-10-05");
        const p = islemler(api, company);
        O[ad] = await yil(p, s);
      }
      for (const [company, ad] of sirketler()) await yilSonu(islemler(api, company), s, O[ad]);
      s.gun(DEVIR);
      for (const [company, ad] of [[iki, "002"], [ROOT, "001"]]) {
        const { job } = await takas(api, { company });
        assert.equal(job.state, "done", `${ad} devri (${ESKI}): ${JSON.stringify(job.nedenler || job.error || {}).slice(0, 900)}`);
      }
      // 001'in devri 2.5.4 yeniden açılınca uygulanır; ikisi de 2.5.4'ün kendi koduyla okunur.
      await eski.close();
      eski = await bootVersion(ESKI, { ...dizin, now: s.now, env: ENV });
      api = await eski.login();
      for (const [company, ad] of sirketler()) assert.deepEqual(await oku(islemler(api, company), O[ad]), ONCE, `ön koşul: ${ad} 2.5.4'te devredildi`);
    } finally {
      await eski.close();
    }
    s.gun(BUGUN);
    side = await boot({ ...dizin, now: s.now, env: ENV });
    // Hiç devredilmemiş ikiz: aynı işler, unutulan kayıtlar kendi gününde.
    const t = saat("2026-10-05");
    ikiz = await boot({ now: t.now, env: ENV });
    roots.push(ikiz.server.root);
    const p = islemler(ikiz.api, ROOT);
    O.ikiz = await yil(p, t);
    await yilSonu(p, t, O.ikiz);
    for (const [gun, f] of duzeltmeler) {
      t.gun(gun);
      await f(p, O.ikiz);
    }
    t.gun(BUGUN);
  });
  after(async () => {
    Object.assign(kanca, { bosBayt: null, diskDolu: "" });
    for (const taraf of [side, ikiz]) await taraf?.server.app.close().catch(() => {});
    for (const kok of roots) removeTestDir(kok);
  });

  it("ön koşul: canlı dosya 73'e göç etti, devrin kaynağı 68'de; sayılar 2.5.4'ün okuduğuyla aynı", async () => {
    for (const [company, ad] of sirketler()) {
      const p = islemler(side.api, company);
      assert.deepEqual(await oku(p, O[ad]), ONCE, ad);
      assert.deepEqual(await taksitleri(p, O[ad]), TAKSIT_ONCE, ad);
      const d = dosyalar(company); // 002'nin dosyası ilk istekte açılır ve o an göç eder → şema okumadan sonra bakılır
      assert.deepEqual([sema(d.live), sema(d.yedekDosyasi)], [73, 68], ad); // 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
      once[ad] = degismezler(company);
    }
  });

  it("boş yer yetmezse nedeni açıkça yazılır ('Beklenmeyen Hata' değil); şirket açık kalır, hiçbir dosya değişmez", async () => {
    for (const [ayar, sayi] of [[{ bosBayt: 1024 }, true], [{ diskDolu: "oturum-kopyasi" }, false]]) {
      Object.assign(kanca, ayar);
      let red;
      try {
        red = await baslat(iki);
      } finally {
        Object.assign(kanca, { bosBayt: null, diskDolu: "" });
      }
      const { ileti } = red.data;
      assert.equal(red.data.code, "yenile:disk-dolu", JSON.stringify(red.data).slice(0, 400));
      assert.deepEqual(iletiDenetimi(ileti), []);
      assert.equal(ileti.baslik, "Diskte Yer Yok");
      if (sayi) assert.match(ileti.neOldu, /^Devri yenilemek için diskte en az .+ boş yer gerekiyor, .+ var\.$/);
      else assert.equal(ileti.neOldu, "Düzeltme oturumunun kopyası hazırlanırken diskte yer kalmadı.");
      assert.deepEqual(ileti.neYapmali, ["Programın kurulu olduğu diskte yer açın.", "Devri Yenile'yi yeniden başlatın."]);
      assert.equal(ileti.guvence, "Şirketin verisi ve arşivi değişmedi.");
    }
    assert.deepEqual(degismezler(iki), once["002"]);
    await islemler(side.api, iki).cari("Bakımda Değil"); // şirket kayda açık
    once["002"] = degismezler(iki);
  });

  it("Vazgeç: kopya göç etmiştir (taban ve oturum 73), yedek 68'de ve bayt bayt aynıdır; canlı ve arşiv değişmez, çalışma klasörü silinir", async () => {
    const job = await yenileBaslat(side.api, iki);
    const d = dosyalar(iki);
    const [klasorAdi] = readdirSync(d.calisma);
    assert.deepEqual(["yenile-taban.sqlite", "yenile-kaynak.sqlite"].map(name => sema(path.join(d.calisma, klasorAdi, name))), [73, 73]); // 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    assert.deepEqual(readdirSync(path.join(d.calisma, klasorAdi)).filter(name => name.startsWith("yenile-taban")), ["yenile-taban.sqlite"], "tabanın yanında günlük dosyası kalmaz");
    const son = await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
    assert.equal(son.status, 200, JSON.stringify(son.data).slice(0, 300));
    assert.deepEqual(degismezler(iki), once["002"]);
    assert.equal(sema(d.yedekDosyasi), 68);
    assert.deepEqual(existsSync(d.calisma) ? readdirSync(d.calisma) : [], []);
  });

  it("oturum açıkken program kapanırsa: yeniden açılışta çalışma klasörü silinir, yedek / canlı / arşiv aynıdır; Devri Yenile yeniden başlar", async () => {
    await yenileBaslat(side.api, iki);
    await side.server.app.close();
    side = await boot({ ...dizin, now: s.now, env: ENV });
    const d = dosyalar(iki);
    assert.deepEqual(degismezler(iki), once["002"]);
    const yeniden = await yenileBaslat(side.api, iki);
    assert.equal(readdirSync(d.calisma).length, 1, "yarım kalan oturumun klasörü duruyor olamaz");
    assert.equal((await side.api.post(`/api/admin/devir/yenile/${yeniden.id}/vazgec`, {})).status, 200);
  });

  it("Aralık düzeltmeleri + Bitir: 001 ve 002'de bütün sayılar hiç devredilmemiş dosyayla aynı; Mutabakat yeşil; yedek değişmedi", async () => {
    const q = islemler(ikiz.api, ROOT);
    assert.deepEqual(await oku(q, O.ikiz), BEKLENEN, "devredilmemiş dosya elle hesaplananla aynı");
    assert.deepEqual(await taksitleri(q, O.ikiz), TAKSIT);
    for (const [company, ad] of [[iki, "002"], [ROOT, "001"]]) {
      const job = await yenileBaslat(side.api, company);
      const p = islemler(side.api, company, url => oturumOf(url, company, job));
      for (const [, f] of duzeltmeler) await f(p, O[ad]);
      const son = await bitir(side.api, job);
      assert.equal(son.state, "done", `${ad}: ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
    }
    // 001'in yenilemesi program yeniden açılınca uygulanır.
    await side.server.app.close();
    side = await boot({ ...dizin, now: s.now, env: ENV });
    for (const [company, ad] of sirketler()) {
      const p = islemler(side.api, company);
      assert.deepEqual(await oku(p, O[ad]), BEKLENEN, ad);
      assert.deepEqual(await taksitleri(p, O[ad]), TAKSIT, ad);
      await p.mutabakat(`${ad}: yenilemeden sonra`);
      const d = dosyalar(company);
      const kayit = side.server.app.companies.archiveOf(company, YIL);
      assert.deepEqual([sema(d.live), sema(d.arsiv), kayit.schemaVersion, sema(d.yedekDosyasi)], [73, 73, 73, 68], ad); //2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
      assert.deepEqual(klasor(d.yedek), once[ad].yedek, `${ad}: devir öncesi yedek bayt bayt aynı`);
      assert.equal(kayit.sourceSha256, fileSha(path.join(d.arsivDir, DEVIR_SOURCE_FILE)), `${ad}: saklanan kaynağın özeti`);
    }
  });

  it("ikinci yenileme saklanan (göç etmiş) kaynaktan başlar", async () => {
    for (const [company, ad] of sirketler()) {
      const job = await yenileBaslat(side.api, company);
      assert.equal(job.kaynak, "önceki yenilemenin kaynağı", ad);
      assert.equal((await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {})).status, 200);
      assert.deepEqual(await oku(islemler(side.api, company), O[ad]), BEKLENEN, ad);
    }
  });

  // 2.5.8 dar kontrol (31.12.2026): yedekte Teklif ve Sipariş tablosu yoktu, sayım onu atlıyordu → "Devirden sonra girilen kayıt yok" deniyor, belgeler gidiyordu.
  it("Devri Geri Al: eski sürümle devredilmiş dosyada yazılan teklif ve sipariş devirden sonra girilen kayıttır", async () => {
    const say = async () => {
      const { data } = await side.api.get(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(iki)}`);
      return [data.sonrakiKayit.toplam, data.sonrakiKayit.tablolar.find(row => row.tablo === "trade_docs")];
    };
    const [once258, yok] = await say();
    assert.equal(yok, undefined);
    const yaz = async body => {
      const son = await side.api.post(`/api/workspace/offers?hofCompany=${iki}`, { lines: [{ name: "Mutfak dolabı", qty: 1, unit: "Adet", unitPrice: 30000, vatRate: 20 }], ...body });
      assert.equal(son.status, 200, JSON.stringify(son.data).slice(0, 300));
    };
    await yaz({ kind: "offer", party: { name: "Yıldız İnşaat" } });
    await yaz({ kind: "order", accountId: O["002"].ayse });
    assert.deepEqual(await say(), [once258 + 2, { tablo: "trade_docs", ad: "Teklif ve Siparişler", eklenen: 2, degisen: 0, silinen: 0 }]);
  });
});
