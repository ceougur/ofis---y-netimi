// 2.5.4 D1b (S-DKKS413-1 = A, kullanıcı 22.12.2026, AYNEN: "ÖNERİNİ UYGULA"): devirden ÖNCE, Dönem Kilidi yokken yazılmış Ocak iadesi — devirli dosya devirsizle aynı sayıları gösterir.
// Eski davranış (2.5.2 ve 2.5.3): K kuyruğu Ocak iadesini görmeden kurulur; bağsız ödeme iadenin kapattığı faturayı kapatır, iadenin artanı başka borca gider (devirli Gecikmiş 700 ↔ devirsiz 1.000).
// KÂHİN (ders 5): iki dosyada AYNI adımlar — biri devredilmez, öbürü programın KENDİ devriyle devredilir; beklenen sayılar ayrıca ELLE, süren kararlardan (bağsız ödeme en eski borca; iade kendi faturasına,
// artanı en eski borca — S-KLDK-2 = A; devirli = devirsiz — S-KD3-3 = a). Satış 900 = 3 × 300 (01.12; vade 01.02 / 01.03 / 01.04), elle borç D = 1.000 (11.12, vadesi aynı gün).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Payı yalnız K kuyruğundan kesip kaleme geri koymayan ve 'mahsup yoksa' erken dönen kod: V1 kırmızı; yalnız İLK iadeyi sayan: W1; Aralık iadesini de ayıran: W2;
//   payı iadenin TUTARINDAN alan: B5'in açılış satırları (fatura 600 yerine 900); iadeyi Devir Raporu'nun mahsup ayırmalarına yazan: R1; devri düzeltip Yenile'yi unutan: Y.
// İKİNCİ TUR (bağımsız kontrolün bulguları): iadenin asıl fatura künyesini yazmayan kod: M1, M2 (Açık Faturalar'da fazladan 'Borç (Satıştan İade)' satırı); kalemi sürüm farkıyla azalan / kalkan cariyi
//   kullanıcı düzeltmesi sayan: Z1, Z2, Z9 / Z5, Z6, Z8 (Devri Yenile durur); kalkan kalemin bağını olduğu gibi bırakan: Z6, Z8 (Mutabakat kırmızı); iadenin başvurusunu iki kez yazan: Z5;
//   Mahsup Et'in tek arşiv tarafını tanımayan Mutabakat: MH1 (karşı fatura), MH2 (fatura), MH3 (Alacak Yaz); başvurusuz boş bağı da doğru sayan Mutabakat: MH'nin son adımı.
// ÜÇÜNCÜ TUR (bağımsız kontrolün bulgusu; kullanıcı kararı S-254-D1B-FREN = A): çevrilen bağın künyesini devrin satırı olarak yazan kod İLK yenilemeyi geçer, İKİNCİSİNDE künyeyi siler — Z8 (Mutabakat kırmızı,
//   yenileme durur), Z7, Z10, Z11 (künye sessizce kaybolur). Bu yüzden yenileme ÜST ÜSTE ÜÇ KEZ koşar ve her birinden sonra bütün sayılar + künyeler okunur.
// 2.5.8 (S-258-13 = A, ET-05): böyle bir iade devirden SONRA iptal edilir ya da düzeltilirse kesilen taksit eski yerine döner — son bölüm. Hangi yanlış kod geçerdi? Büyümeyi son taksite yazan: A
//   (20.01'de Gecikmiş 0); değiştirilmeden kaydedilen iadeyi hem kesilmiş hem tutulan sayan: N (sınır 300); kesim kaydını silmeyen: C (kart 1.200); düzeltilen iadeyi kartta tutmayan: B ve W'nun sınırı (900 tahsilat geçer, müşteri 100 alacaklı görünür); bölünmemiş kısmı unutan: P.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { DEVIR_GUNU as IKIZ_GUNU, OCAK, SUBAT, dagit, devret, elle, gorunum, iade as ikizIadesi, karttan, kartiKapat, kos as ikizKos, once as devirdenOnce, parcaliFatura, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { acik, hucreKurus, islemler, saat, taksit } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ESKI = "v2.5.3";

// Hücreler: adım günleri + elle beklenen { gün: [bakiye, gecikmiş (alacak yönü), kart toplam / tahsil edilen / iade ile kapanan / kalan] }. Kuruş.
const D = async (p, o) => p.kayit(o.C, "debt", 1000, "2026-12-11");
const GUNLER = ["2027-01-12", "2027-02-05", "2027-05-05"];
const ayni = (bakiye, gecikmis, kart) => Object.fromEntries(GUNLER.map(g => [g, [bakiye, gecikmis, kart]]));
/** acik: Açık Faturalar raporunun beklenen satırları [taraf, kalan] — her okuma gününde aynı (taksitli fatura kendi kartındadır, elle borç fatura değildir: ikisi de raporda yer almaz). */
const satisHucresi = (ad, { ode = 300, odeme = taksit(3), borc = true, once = {}, sonra = {}, acik: acikSatir = [], beklenen }) => ({
  ad,
  acik: acikSatir,
  adimlar: {
    "2026-12-01": [async (p, o) => { o.C = await p.cari(o.ad); o.f = await p.fatura(o.C, "2026-12-01", 3, odeme); }],
    ...(ode ? { "2026-12-10": [async (p, o) => p.kayit(o.C, "in", ode, "2026-12-10")] } : {}),
    ...(borc ? { "2026-12-11": [D] } : {}),
    ...once,
    ...sonra,
  },
  beklenen,
});
const iadeAdimi = (gun, qty) => ({ [gun]: [async (p, o) => p.iade(o.C, o.f, gun, qty)] });
const ikinciFatura = { "2026-12-11": [async (p, o) => p.fatura(o.C, "2026-12-11", 4, acik, { fiyat: 250, vade: "2027-01-20" })] };
const HUCRELER = {
  V1: satisHucresi("ödeme 300, Ocak iadesi 600: iade faturanın kalanını kapatır, D'ye dokunmaz", { once: iadeAdimi("2027-01-03", 2), beklenen: ayni(100000, 100000, "30000/30000/0/0") }),
  V7: satisHucresi("ödeme 600, Ocak iadesi 300", { ode: 600, once: iadeAdimi("2027-01-03", 1), beklenen: ayni(100000, 100000, "60000/60000/0/0") }),
  S1: satisHucresi("V1 + 15.12'de 500 Şüpheli Alacaklar'a: iade faturayı kapatınca şüpheli pay da kapanır", {
    once: { "2026-12-15": [async (p, o) => p.supheli(o.C, 500, "2026-12-15")], ...iadeAdimi("2027-01-03", 2) }, beklenen: ayni(100000, 100000, "30000/30000/0/0"),
  }),
  A1: satisHucresi("taksitsiz açık fatura (kart yok): ödeme 300, Ocak iadesi 600", { odeme: acik, once: iadeAdimi("2027-01-03", 2), beklenen: ayni(100000, 100000, "yok") }),
  B5: satisHucresi("300 peşin + 2 × 300; Ocak iadesi 900: 600'ü kartı, artan 300'ü D'yi kapatır", { ode: 0, odeme: taksit(2, [{ amount: 300, method: "cash" }]), once: iadeAdimi("2027-01-03", 3), beklenen: ayni(70000, 70000, "0/0/0/0") }),
  W1: satisHucresi("iki ayrı Ocak iadesi (300 + 300)", { once: { ...iadeAdimi("2027-01-03", 1), ...iadeAdimi("2027-01-04", 1) }, beklenen: ayni(100000, 100000, "30000/30000/0/0") }),
  W2: satisHucresi("Aralık iadesi 300 + Ocak iadesi 300: yalnız Ocak'taki ayrılır", { once: { ...iadeAdimi("2026-12-20", 1), ...iadeAdimi("2027-01-03", 1) }, beklenen: ayni(100000, 100000, "30000/30000/0/0") }),
  W13: satisHucresi("ödeme 1.200 (15.12): 1.000'i D'yi, 200'ü ilk taksiti kapatır; Ocak iadesi 600", {
    ode: 0, once: { "2026-12-15": [async (p, o) => p.kayit(o.C, "in", 1200, "2026-12-15")], ...iadeAdimi("2027-01-03", 2) },
    beklenen: { "2027-01-12": [10000, 0, "30000/20000/0/10000"], "2027-02-05": [10000, 0, "30000/20000/0/10000"], "2027-05-05": [10000, 10000, "30000/20000/0/10000"] },
  }),
  W14: satisHucresi("V1 + devirden SONRA kart seçilmeden 400 tahsilat: D'den düşer", {
    once: iadeAdimi("2027-01-03", 2), sonra: { "2027-01-08": [async (p, o) => p.kayit(o.C, "in", 400, "2027-01-08")] }, beklenen: ayni(60000, 60000, "30000/30000/0/0"),
  }),
  W15: satisHucresi("ödeme 300, Ocak iadesi 300 + devirden SONRA karttan 150 tahsilat", {
    once: iadeAdimi("2027-01-03", 1), sonra: { "2027-01-08": [async (p, o) => p.karttan(o.C, 150, "2027-01-08")] },
    beklenen: { "2027-01-12": [115000, 100000, "60000/45000/0/15000"], "2027-02-05": [115000, 100000, "60000/45000/0/15000"], "2027-05-05": [115000, 115000, "60000/45000/0/15000"] },
  }),
  W16: satisHucresi("D yerine 1.000'lik ikinci fatura (vade 20.01): Ocak iadesi 600", {
    borc: false, once: { ...ikinciFatura, ...iadeAdimi("2027-01-03", 2) }, acik: [["Alacak (Satış)", 100000]],
    beklenen: { "2027-01-12": [100000, 0, "30000/30000/0/0"], "2027-02-05": [100000, 100000, "30000/30000/0/0"], "2027-05-05": [100000, 100000, "30000/30000/0/0"] },
  }),
  // M1, M2: iade faturanın açığını AŞAR — artan müşterinin avansıdır (KS42-2 = A), iade belgesi açık kalmaz: Açık Faturalar boş. M1'de kart kendi tahsilatının (600) altına inmez.
  M1: satisHucresi("bağsız 600 + karttan 600 (fazlası avans), Ocak iadesi 600: iadenin artanı avans, açık belge kalmaz", {
    ode: 0, borc: false, once: { "2026-12-23": [async (p, o) => p.kayit(o.C, "in", 600, "2026-12-23")], "2026-12-26": [async (p, o) => p.karttan(o.C, 600, "2026-12-26")], ...iadeAdimi("2027-01-03", 2) },
    beklenen: ayni(-90000, 0, "60000/60000/0/0"),
  }),
  M2: satisHucresi("300 peşin + kart 600; Aralık iadesi 300, bağsız 1.200, Ocak iadesi 600: kart biter, artan avans", {
    ode: 0, borc: false, odeme: taksit(3, [{ amount: 300, method: "cash" }]), once: { ...iadeAdimi("2026-12-18", 1), "2026-12-28": [async (p, o) => p.kayit(o.C, "in", 1200, "2026-12-28")], ...iadeAdimi("2027-01-03", 2) },
    beklenen: ayni(-150000, 0, "0/0/0/0"),
  }),
};
/** Açık Faturalar raporunun BÜTÜN satırları (alış ve iade dahil), raporun kendi sütunlarıyla. */
const acikRapor = async (p, C) => (await p.rapor("acik-faturalar", `account=${C}`)).rows.map(row => row.map(String));
const acikOzet = async (p, C) => {
  const { headers, rows } = await p.rapor("acik-faturalar", `account=${C}`);
  return rows.map(row => [row[headers.indexOf("Taraf")], hucreKurus(row[headers.indexOf("Kalan")])]);
};
const hucreGunleri = [...new Set(Object.values(HUCRELER).flatMap(h => Object.keys(h.adimlar)))].sort();
const DEVIR_GUNU = "2027-01-05"; // K = 31.12.2026
const okunan = r => [r.bakiye, Number(r.gecikmis.split("/")[0]), r.kart];

/** Aynı adımlar; devret = programın kendi devri 05.01'de. Dönüş: günlük okumalar, ön izleme, devrin yazdığı açık kalemler. */
async function kos(devret) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "D1b Şirketi" })).data.company.id;
    const p = islemler(side.api, company);
    const O = Object.fromEntries(Object.entries(HUCRELER).map(([no]) => [no, { ad: `Cari ${no}` }]));
    const gun = async g => { s.gun(g); for (const no in HUCRELER) for (const adim of HUCRELER[no].adimlar[g] || []) await adim(p, O[no]); };
    for (const g of hucreGunleri.filter(x => x < DEVIR_GUNU)) await gun(g);
    s.gun(DEVIR_GUNU);
    let plan = null;
    if (devret) {
      const { preview, job } = await takas(side.api, { company });
      assert.equal(job.state, "done", `devir: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 900)}`);
      plan = preview;
    }
    for (const g of hucreGunleri.filter(x => x >= DEVIR_GUNU)) await gun(g);
    const sonuc = {};
    const acikRaporlar = {};
    const acikOzetler = {};
    for (const g of GUNLER) {
      s.gun(g);
      for (const no in HUCRELER) {
        (sonuc[no] ??= {})[g] = await p.oku(O[no].C);
        (acikRaporlar[no] ??= {})[g] = await acikRapor(p, O[no].C);
        (acikOzetler[no] ??= {})[g] = await acikOzet(p, O[no].C);
      }
    }
    await p.mutabakat(devret ? "devirli" : "devirsiz");
    const kalemler = no => read(liveOf(side, company), "SELECT id, CAST(ROUND(amount * 100) AS INTEGER) AS tutar FROM account_entries WHERE account_id = ? AND id LIKE 'devir-____-kalem-%'", O[no].C)
      .map(row => [row.id.endsWith(`-kalem-inv:${O[no].f.id}`) ? "fatura" : "borç", row.tutar]).sort();
    return { sonuc, acikRaporlar, acikOzetler, plan, kalemler: devret ? Object.fromEntries(Object.keys(HUCRELER).map(no => [no, kalemler(no)])) : null };
  } finally {
    await side.server.close();
  }
}

describe("2.5.4 D1b — devirden önce yazılmış Ocak iadesi: devirli = devirsiz", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await kos(false);
    devirli = await kos(true);
  }, { timeout: 600_000 });
  for (const [no, hucre] of Object.entries(HUCRELER)) {
    it(`(${no}) ${hucre.ad}`, () => {
      const gorulen = kaynak => Object.fromEntries(GUNLER.map(g => [g, okunan(kaynak.sonuc[no][g])]));
      assert.deepEqual(gorulen(devirsiz), hucre.beklenen, `devirsiz ↔ elle: ${JSON.stringify(devirsiz.sonuc[no])}`);
      assert.deepEqual(gorulen(devirli), hucre.beklenen, `devirli ↔ elle: ${JSON.stringify(devirli.sonuc[no])}`);
      assert.deepEqual(devirli.sonuc[no], devirsiz.sonuc[no], "devirli = devirsiz (borç yönü ve şüpheli dahil)");
      for (const [ad, kaynak] of [["devirsiz", devirsiz], ["devirli", devirli]]) assert.deepEqual(kaynak.acikOzetler[no], Object.fromEntries(GUNLER.map(g => [g, hucre.acik])), `Açık Faturalar ↔ elle: ${ad}`);
      assert.deepEqual(devirli.acikRaporlar[no], devirsiz.acikRaporlar[no], "Açık Faturalar: devirli = devirsiz (vade, no, taraf, gün, tutar, kalan)");
    });
  }
  it("(B5 açılış) devrin yazdığı fatura kalemi iadenin KAPATTIĞI 600; peşin ödenen 300 kaleme girmez, D 1.000 tam", () => {
    assert.deepEqual(devirli.kalemler.B5, [["borç", 100000], ["fatura", 60000]]);
  });
  it("(R1) iade, Devir Raporu'nun mahsup ayırmalarına YAZILMAZ (o liste yalnız Mahsup Et)", () => {
    assert.deepEqual(devirli.plan.result.plan.newYear.mahsupAyirmalari, []);
  });
});

const BAGLI = { kind: "in", amount: "200", method: "cash", note: "faturaya bağlı", similarOk: true, cashForce: true };
describe("2.5.4 D1b — eski sürümle devredilmiş dosya: Devri Yenile düzeltir", { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const kok = mkdtempSync(path.join(tmpdir(), "d1b-yenile-"));
  const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  after(() => removeTestDir(kok));
  it(`${ESKI}'ün gerçek koduyla devredilir, yeni sürümle açılır; Yenile'den sonra devirsizle aynı`, { timeout: 600_000 }, async () => {
    // V1, V7, S1: yukarıdaki hücreler. K1: V1 + devirli dosyada, yenilemeden ÖNCE Ocak'ta 100 tahsilat (D'den düşer; yenileme kaydı korur).
    // K2: devirden önce faturaya bağlı yazılmış Ocak tahsilatının bağını kullanıcı devirden SONRA kaldırır → yenileme bağı geri getirmez.
    const nolar = { V1: [300, 2], V7: [600, 1], S1: [300, 2], K1: [300, 2] };
    const O = {};
    const s = saat("2026-01-02");
    const eski = await bootVersion(ESKI, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    let company = "";
    try {
      const api = await eski.login();
      company = (await api.post("/api/companies", { name: "Eski Devir" })).data.company.id;
      const p = islemler(api, company);
      for (const no in nolar) O[no] = { ad: `Cari ${no}` };
      const her = async (g, f) => { s.gun(g); for (const no in nolar) await f(O[no], nolar[no], no); };
      await her("2026-12-01", async o => { o.C = await p.cari(o.ad); o.f = await p.fatura(o.C, "2026-12-01", 3, taksit(3)); });
      await her("2026-12-10", (o, [ode]) => p.kayit(o.C, "in", ode, "2026-12-10"));
      await her("2026-12-11", o => D(p, o));
      s.gun("2026-12-15");
      await p.supheli(O.S1.C, 500, "2026-12-15");
      await her("2027-01-03", (o, [, qty]) => p.iade(o.C, o.f, "2027-01-03", qty));
      s.gun("2026-12-01");
      const C2 = await p.cari("Cari K2");
      const f2 = await p.fatura(C2, "2026-12-01", 3, acik);
      s.gun("2027-01-03");
      await p.ok("bağlı tahsilat", api.post(p.w(`accounts/${C2}/entries`), { ...BAGLI, date: "2027-01-03", invoiceId: f2.id }));
      O.K2 = { C: C2, f: f2 };
      s.gun(DEVIR_GUNU);
      const { job } = await takas(api, { company });
      assert.equal(job.state, "done", `eski sürümün devri: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 600)}`);
    } finally {
      await eski.close();
    }
    const yeni = saat("2027-01-06");
    const side = await boot({ ...dizin, now: yeni.now });
    try {
      const p = islemler(side.api, company);
      await p.kayit(O.K1.C, "in", 100, "2027-01-06");
      const tahsilat = () => read(liveOf(side, company), "SELECT id, invoice_id AS bag FROM account_entries WHERE account_id = ? AND note = ?", O.K2.C, BAGLI.note)[0];
      const odemeBagi = () => tahsilat().bag;
      assert.equal(odemeBagi(), `devir-2026-kalem-inv:${O.K2.f.id}`, "ön koşul: devir tahsilatın bağını faturanın devir kalemine çevirdi");
      await p.ok("bağı kaldır", side.api.put(p.w(`accounts/${O.K2.C}/entries/${tahsilat().id}`), { ...BAGLI, date: "2027-01-03", invoiceId: "" }));
      assert.equal(odemeBagi(), "", "ön koşul: kullanıcı bağı kaldırdı");
      const kartBagi = () => read(liveOf(side, company), "SELECT src_id, field, year, doc_no FROM archive_refs WHERE src_table = 'plans' ORDER BY src_id");
      const once = {};
      for (const no in nolar) once[no] = okunan(await p.oku(O[no].C));
      const kartOnce = kartBagi();
      assert.equal(kartOnce.length, Object.keys(nolar).length, "ön koşul: her kart arşivdeki faturasını gösteriyor");
      assert.notDeepEqual(once.V1, [100000, 100000, "30000/30000/0/0"], "ön koşul: eski sürümün devri bu dosyada yanlış sayı bırakmış olmalı (yoksa Yenile'nin düzelttiği görülmez)");
      const is = await yenileBaslat(side.api, company);
      const son = await bitir(side.api, is);
      assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 600)}`);
      const sonra = {};
      for (const no in nolar) sonra[no] = okunan(await p.oku(O[no].C));
      assert.deepEqual(sonra, { V1: [100000, 100000, "30000/30000/0/0"], V7: [100000, 100000, "60000/60000/0/0"], S1: [100000, 100000, "30000/30000/0/0"], K1: [90000, 90000, "30000/30000/0/0"] }, `yenilemeden önce: ${JSON.stringify(once)}`);
      assert.deepEqual(kartBagi(), kartOnce, "kartın arşivdeki faturası (Arşiv 2026 · Fatura No) yenilemeden sonra da yerinde");
      assert.equal(odemeBagi(), "", "kullanıcının kaldırdığı bağ yenilemeyle geri gelmez");
      await p.mutabakat("yenilemeden sonra");
    } finally {
      await side.server.app.close();
    }
  });
});

// Devri Yenile, düzeltme yapılmasa da: eski sürümün devri açık kalemi iadenin payını saymadan yazdı → yeni sürümün planında kalem azalır ya da kalkar. Bu fark kullanıcının düzeltmesi değildir.
describe("2.5.4 D1b — kalemi sürüm farkıyla azalan / kalkan caride Devri Yenile durmaz, kullanıcının bağı kopmaz", { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const kokler = [];
  after(() => { for (const kok of kokler) removeTestDir(kok); });
  // Ortak: satış 900 = 3 × 300 (01.12), bağsız 900 (10.12), ikinci fatura f2 (11.12; vade 20.01), f'den Ocak iadesi 300 → kart 600 / 600, serbest kalan 300 f2'ye gider.
  // f2 = 1.000: eski kalem 1.000, yenisi 700. f2 = 300: eski kalem 300, yenisi yok. (kalem: [eski, yeni] kuruş; kalkar: bağın durduğu [tablo, alan] çiftleri.)
  const alis = (p, o, fiyat) => p.fatura(o.C, "2027-01-06", 1, acik, { fiyat, kind: "purchase" });
  const bagliOdeme = (p, o, tutar, gun, hedef) => p.kayit(o.C, "in", tutar, gun, { note: "faturaya bağlı", invoiceId: hedef });
  const kalkanKalem = { f2: [1, 300], kalem: [30000, null] };
  const Z6 = { ad: "kalkan kaleme bağlı 300 tahsilat", ...kalkanKalem, sonra: (p, o) => bagliOdeme(p, o, 300, "2027-01-06", o.kalem), beklenen: [-30000, 0], acik: [], kalkar: [["account_entries", "invoice_id"]] };
  const ayrinti = {
    Z1: { ad: "devirden sonra kaleme bağlı 1.000 tahsilat", f2: [4, 250], kalem: [100000, 70000], sonra: (p, o) => bagliOdeme(p, o, 1000, "2027-01-06", o.kalem), beklenen: [-30000, 0], acik: [] },
    Z2: { ad: "devirden önce faturaya bağlı 1.000 Ocak tahsilatı", f2: [4, 250], kalem: [100000, 70000], once: (p, o) => bagliOdeme(p, o, 1000, "2027-01-04", o.f2.id), beklenen: [-30000, 0], acik: [] },
    Z9: {
      ad: "1.000'lik alışla 700 Mahsup Et + kaleme bağlı 300 tahsilat", f2: [4, 250], kalem: [100000, 70000],
      sonra: async (p, o) => { await p.mahsup((await alis(p, o, 1000)).id, "entry", o.kalem, 700, "2027-01-06"); await bagliOdeme(p, o, 300, "2027-01-06", o.kalem); },
      beklenen: [-60000, 0], acik: [["Borç (Alış)", 30000]],
    },
    Z6,
    // Z8'in mahsubu ESKİ sürümde yazılır: D1'den beri kalemin açığı tek borç sırasından okunur, bu kalemin açığı yeni sürümde 0'dır ve Mahsup Et devirsizdeki gibi reddedilir.
    Z8: { ad: "kalkan kalemle 300 Mahsup Et", ...kalkanKalem, eskide: async (p, o) => p.mahsup((await alis(p, o, 300)).id, "entry", o.kalem, 300, "2027-01-06"), beklenen: [-30000, 0], acik: [], kalkar: [["invoice_offsets", "counter_id"]] },
    // Z5'te Açık Faturalar OKUNMAZ: devirden SONRA yazılan, asıl faturası arşivde kapanmış iadenin kendi satırıyla görünmesi 2.5.3'ten beri var olan AYRI bir konudur (2.5.4 iş listesi B).
    Z5: { ad: "kalkan kalemin faturasına devirden sonra 300 iade", ...kalkanKalem, sonra: (p, o) => p.iade(o.C, { ...o.f2, arsiv: `arsiv:2026:${o.f2.id}` }, "2027-01-06", 1), beklenen: [-30000, 0], kalkar: [["invoices", "original_id"]] },
  };
  // Künyesi eksik boş bağı Mutabakat yalnız mahsupta görür; öbür bağlarda kayıp sessizdir → mahsupsuz AYRI şirket (Z8'in kırmızısı bunları örtmesin).
  const kunye = {
    Z7: { ...Z6, ad: "Z6 tek başına" },
    Z10: {
      ad: "kalkan kaleme bağlı 300 çek", ...kalkanKalem, beklenen: [-30000, 0], acik: [], kalkar: [["cheque_events", "invoice_id"]],
      sonra: (p, o) => p.ok("çek al", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", serialNo: "CK-1", bank: "Örnek Bankası", drawer: "Keşideci", accountId: o.C, amount: "300", issueDate: "2027-01-06", dueDate: "2027-03-15", invoiceId: o.kalem, allowDuplicate: true })),
    },
    Z11: {
      ad: "devirden ÖNCE bağsız yazılmış 300 tahsilatı kullanıcı devirden SONRA kalkan kaleme bağlar", ...kalkanKalem, beklenen: [-30000, 0], acik: [], kalkar: [["account_entries", "invoice_id"]],
      once: async (p, o) => { o.kayit = (await p.kayit(o.C, "in", 300, "2027-01-04", { note: "sonradan bağlanan" })).entryId; },
      sonra: (p, o) => p.ok("bağı değiştir", p.api.put(p.w(`accounts/${o.C}/entries/${o.kayit}`), { kind: "in", amount: "300", method: "cash", note: "sonradan bağlanan", similarOk: true, cashForce: true, date: "2027-01-04", invoiceId: o.kalem })),
    },
  };
  const ustUsteYenile = async (ayrinti, kez = 3) => {
    const kok = mkdtempSync(path.join(tmpdir(), "d1b-cakisma-"));
    kokler.push(kok);
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    const O = {};
    const s = saat("2026-01-02");
    const eski = await bootVersion(ESKI, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    let company = "";
    try {
      const api = await eski.login();
      company = (await api.post("/api/companies", { name: "Yenile Durmaz" })).data.company.id;
      const p = islemler(api, company);
      const her = async (g, f) => { s.gun(g); for (const [no, h] of Object.entries(ayrinti)) await f((O[no] ??= {}), h, no); };
      await her("2026-12-01", async (o, _h, no) => { o.C = await p.cari(`Cari ${no}`); o.f = await p.fatura(o.C, "2026-12-01", 3, taksit(3)); });
      await her("2026-12-10", o => p.kayit(o.C, "in", 900, "2026-12-10"));
      await her("2026-12-11", async (o, h) => { o.f2 = await p.fatura(o.C, "2026-12-11", h.f2[0], acik, { fiyat: h.f2[1], vade: "2027-01-20" }); o.kalem = `devir-2026-kalem-inv:${o.f2.id}`; });
      await her("2027-01-03", o => p.iade(o.C, o.f, "2027-01-03", 1));
      await her("2027-01-04", (o, h) => h.once?.(p, o));
      s.gun(DEVIR_GUNU);
      const { job } = await takas(api, { company });
      assert.equal(job.state, "done", `eski sürümün devri: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 600)}`);
      await her("2027-01-06", (o, h) => h.eskide?.(p, o));
    } finally {
      await eski.close();
    }
    const yeni = saat("2027-01-06");
    const side = await boot({ ...dizin, now: yeni.now });
    try {
      const p = islemler(side.api, company);
      const oku = (sql, ...params) => read(liveOf(side, company), sql, ...params);
      const kalemTutari = no => oku("SELECT CAST(ROUND(amount * 100) AS INTEGER) AS tutar FROM account_entries WHERE id = ?", O[no].kalem)[0]?.tutar ?? null;
      const kalemler = () => Object.fromEntries(Object.keys(ayrinti).map(no => [no, kalemTutari(no)]));
      const beklenenKalem = sira => Object.fromEntries(Object.entries(ayrinti).map(([no, h]) => [no, h.kalem[sira]]));
      assert.deepEqual(kalemler(), beklenenKalem(0), "ön koşul: eski sürüm kalemi iadenin payını saymadan yazdı");
      for (const [no, h] of Object.entries(ayrinti)) await h.sonra?.(p, O[no]);
      for (const [no, { kalkar = [] }] of Object.entries(ayrinti)) for (const [tablo, alan] of kalkar.filter(([ad]) => ad !== "invoices")) {
        assert.equal(oku(`SELECT COUNT(*) AS n FROM ${tablo} WHERE account_id = ? AND ${alan} = ?`, O[no].C, O[no].kalem)[0].n, 1, `ön koşul ${no}: ${tablo}.${alan} kaleme bağlı`);
      }
      yeni.gun("2027-02-05");
      for (let sira = 1; sira <= kez; sira += 1) {
        const son = await bitir(side.api, await yenileBaslat(side.api, company));
        assert.equal(son.state, "done", `${sira}. Devri Yenile (düzeltme yok): ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
        assert.deepEqual(kalemler(), beklenenKalem(1), `${sira}. yenileme: serbest kalan 300 ikinci faturaya gitti`);
        const gorulen = {};
        for (const no in ayrinti) gorulen[no] = { sayilar: okunan(await p.oku(O[no].C)), ...(ayrinti[no].acik && { acik: await acikOzet(p, O[no].C) }) };
        assert.deepEqual(gorulen, Object.fromEntries(Object.entries(ayrinti).map(([no, h]) => [no, { sayilar: [...h.beklenen, "60000/60000/0/0"], ...(h.acik && { acik: h.acik }) }])), `${sira}. yenilemeden sonra sayılar`);
        const baglar = {}, beklenenBag = {};
        for (const [no, { kalkar = [] }] of Object.entries(ayrinti)) for (const [tablo, alan] of kalkar) {
          const satirlar = oku(`SELECT t.${alan} AS bag, r.doc_no AS belge, r.archive_id AS arsiv FROM ${tablo} t LEFT JOIN archive_refs r ON r.src_table = ? AND r.src_id = t.id AND r.field = ? WHERE t.account_id = ? AND r.archive_id = ?`, tablo, alan, O[no].C, O[no].f2.id);
          baglar[`${no} ${tablo}.${alan}`] = satirlar.map(row => ({ ...row }));
          beklenenBag[`${no} ${tablo}.${alan}`] = [{ bag: "", belge: O[no].f2.no, arsiv: O[no].f2.id }];
        }
        assert.deepEqual(baglar, beklenenBag, `${sira}. yenilemeden sonra: bağ arşivdeki faturanın künyesini TEK satırla gösterir`);
        await p.mutabakat(`${sira}. yenilemeden sonra`);
      }
    } finally {
      await side.server.app.close();
    }
  };
  it("üst üste üç yenileme tamamlanır, sayılar elle beklenen; kalkan kalemin bağı arşivdeki belgenin künyesini gösterir", { timeout: 600_000 }, () => ustUsteYenile(ayrinti));
  it("(Z7, Z10, Z11) mahsupsuz dosyada da künye kalır: tahsilat, çek, devirden sonra bağlanan eski kayıt", { timeout: 600_000 }, () => ustUsteYenile(kunye));
});

// Dönem Kilidi varken Mahsup Et: yıl sonunda netleşmiş belge açılmaz, mahsubun tamamı kilitsiz belgeye yazılır (S-KS35-6 = A; devirli dosyada S-K4B2-4 = A). Bu mahsubun bir tarafı devirde boş bağ +
// arşiv başvurusudur; Mutabakat onu bozuk bağ sayıyor, devir 'Devir Denetimi Tutmadı … program hatasıdır' diye duruyordu (2.5.3'te de).
describe("2.5.4 D1b — kilitli Aralık belgesiyle Ocak'ta yapılan Mahsup Et: devir durmaz", () => {
  const satis = fiyat => ({ fiyat }), alis = fiyat => ({ fiyat, kind: "purchase" });
  // S1 400 (20.11), karşı belge (10.12), S2 300 (03.01), Dönem Kilidi 31.12, Mahsup Et (03.01). Beklenen: bakiye = gecikmiş (vadeler belge günü); açık: iki dosyada da S1 tam
  // (S-256-1 = A: devirden sonra satış ve alış ayrı durur; önceden devirli S1 net 250 idi).
  const hucreler = {
    MH1: { ad: "S2'den, Aralık alış faturasıyla 150", karsi: (p, o) => p.fatura(o.C, "2026-12-10", 1, acik, alis(150)), mahsup: (p, o) => p.mahsup(o.s2.id, "invoice", o.k.id, 150, "2027-01-03"), bakiye: 55000, devirsiz: [["Alacak (Satış)", 40000], ["Alacak (Satış)", 15000]], devirli: [["Alacak (Satış)", 40000], ["Alacak (Satış)", 15000]] },
    MH2: { ad: "aynı mahsup alış faturasından girilir", karsi: (p, o) => p.fatura(o.C, "2026-12-10", 1, acik, alis(150)), mahsup: (p, o) => p.mahsup(o.k.id, "invoice", o.s2.id, 150, "2027-01-03"), bakiye: 55000, devirsiz: [["Alacak (Satış)", 40000], ["Alacak (Satış)", 15000]], devirli: [["Alacak (Satış)", 40000], ["Alacak (Satış)", 15000]] },
    MH3: { ad: "karşı belge Alacak Yaz satırı", karsi: async (p, o) => ({ id: (await p.kayit(o.C, "credit", 150, "2026-12-10")).entryId }), mahsup: (p, o) => p.mahsup(o.s2.id, "entry", o.k.id, 150, "2027-01-03"), bakiye: 55000, devirsiz: [["Alacak (Satış)", 40000], ["Alacak (Satış)", 15000]], devirli: [["Alacak (Satış)", 40000], ["Alacak (Satış)", 15000]] },
  };
  const kosMahsup = async devret => {
    const s = saat("2026-01-02");
    const side = await boot({ now: s.now });
    try {
      const company = (await side.api.post("/api/companies", { name: "Mahsup Şirketi" })).data.company.id;
      const p = islemler(side.api, company);
      const O = {};
      const her = async (g, f) => { s.gun(g); for (const [no, h] of Object.entries(hucreler)) await f((O[no] ??= {}), h, no); };
      await her("2026-11-20", async (o, _h, no) => { o.C = await p.cari(`Cari ${no}`); o.s1 = await p.fatura(o.C, "2026-11-20", 1, acik, satis(400)); });
      await her("2026-12-10", async (o, h) => { o.k = await h.karsi(p, o); });
      await her("2027-01-03", async o => { o.s2 = await p.fatura(o.C, "2027-01-03", 1, acik, satis(300)); });
      await p.kilit("2026-12-31");
      await her("2027-01-03", (o, h) => h.mahsup(p, o));
      s.gun(DEVIR_GUNU);
      if (devret) {
        const { job } = await takas(side.api, { company });
        assert.equal(job.state, "done", `devir: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 900)}`);
      }
      const gorulen = async () => {
        const out = {};
        for (const no in hucreler) { const r = await p.oku(O[no].C); out[no] = { bakiye: r.bakiye, gecikmis: r.gecikmis, acik: await acikOzet(p, O[no].C) }; }
        return out;
      };
      s.gun("2027-02-05");
      const ilk = await gorulen();
      await p.mutabakat(devret ? "devirli" : "devirsiz");
      if (!devret) return { ilk };
      s.gun("2027-02-06");
      const son = await bitir(side.api, await yenileBaslat(side.api, company));
      assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
      const sonra = await gorulen();
      await p.mutabakat("yenilemeden sonra");
      // Başvurusuz boş bağ BOZUK veridir: Mutabakat onu yakalamayı sürdürür (devrin yazdığı biçim başvurusuyla tanınır).
      const dosya = new DatabaseSync(liveOf(side, company));
      let silinen = 0;
      try {
        silinen = Number(dosya.prepare("DELETE FROM archive_refs WHERE src_table = 'invoice_offsets' AND src_id = (SELECT id FROM invoice_offsets WHERE account_id = ?)").run(O.MH1.C).changes);
      } finally {
        dosya.close();
      }
      const { checks } = await p.ok("Mutabakat Testi", side.api.get(p.w("ledger/integrity")));
      return { ilk, sonra, silinen, kirmizi: checks.filter(row => row.ok === false).map(row => row.id || row.label) };
    } finally {
      await side.server.close();
    }
  };
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await kosMahsup(false);
    devirli = await kosMahsup(true);
  }, { timeout: 600_000 });
  for (const [no, h] of Object.entries(hucreler)) {
    it(`(${no}) ${h.ad}`, () => {
      const beklenen = satirlar => ({ bakiye: h.bakiye, gecikmis: `${h.bakiye}/0`, acik: satirlar });
      assert.deepEqual(devirsiz.ilk[no], beklenen(h.devirsiz), "devirsiz ↔ elle");
      assert.deepEqual(devirli.ilk[no], beklenen(h.devirli), "devirli ↔ elle (S-K4B2-4 = A)");
      assert.deepEqual(devirli.sonra[no], devirli.ilk[no], "Devri Yenile sayıları değiştirmez");
    });
  }
  it("başvurusu silinmiş boş bağ Mutabakat'ta kırmızı kalır", () => {
    assert.equal(devirli.silinen, 1, "ön koşul: mahsubun tek arşiv başvurusu vardı");
    assert.equal(devirli.kirmizi.length, 1, JSON.stringify(devirli.kirmizi));
  });
});

// 2.5.8 ET-05: iki dosyada aynı adımlar — biri 05.01'de 31.12'ye kilitlenir (ikiz), öbürü devredilir. Satış 900 = 3 × 300 (01.12; vade 10.01 / 10.02 / 10.03), iade Ocak'ın ilk günlerinde.
describe("2.5.8 ET-05 — devirden önce yazılmış Ocak iadesi devirden sonra iptal edilir ya da düzeltilir: devirli = kilitli ikiz", () => {
  const satis = taksitliFatura("01.12", 900, 3, "10.01");
  const iadeAl = (gun, tutar) => devirdenOnce(ikizIadesi(gun, 0, tutar));
  const iptal = (gun, sira = 0) => elle(gun, (p, o) => p.iptal(o.i[sira]));
  const duzelt = (gun, tutar) => elle(gun, (p, o) => p.ok("iade düzenle", p.api.post(p.w(`invoices/${o.i[0]}/edit`), {
    kind: "sale_return", accountId: o.C, originalId: o.f[0].arsiv || o.f[0].id, issueDate: "2027-01-04", lines: [{ originLineId: o.f[0].line, name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }],
    payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true,
  })));
  const taksitSil = no => devirdenOnce(elle("20.12", async (p, o) => {
    const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    await p.ok("taksit sil", p.api.del(p.w(`plans/${o.k[0]}/items/${items[no - 1].id}`)));
  }));
  const borcKarti = devirdenOnce(elle("02.12", async (p, o) => { o.k.push(await p.borcKarti(o.C, "2026-12-02", 900, 3, "2027-01-10")); }));
  /** Karttan tahsilat dener; yanıt o.yanit'a yazılır. */
  const dene = (gun, tutar) => elle(gun, async (p, o) => {
    const res = await p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: "2027-01-14", similarOk: true, cashForce: true });
    (o.yanit ||= []).push(res.status === 200 ? "alındı" : `${res.status} ${res.code} ${/kalan[^\d]*([\d.,]+)/i.exec(res.error || "")?.[1] || res.error}`);
  });
  // bekle: [20.01, 20.02] → [bakiye, Gecikmiş, kart kalanı, açık fatura adedi] (TL, elle).
  const TAM = [[900, 300, 900, 0], [900, 600, 900, 0]];
  const YUZ = [[800, 200, 800, 0], [800, 500, 800, 0]];
  const H = {
    A: { ad: "300 iade, iptal", adim: [satis, iadeAl("04.01", 300), iptal("12.01")], bekle: TAM },
    G: { ad: "malın tamamı iade, iptal", adim: [satis, iadeAl("04.01", 900), iptal("12.01")], bekle: TAM },
    B: { ad: "300 iade 100'e düzeltilir", adim: [satis, iadeAl("04.01", 300), duzelt("12.01", 100)], bekle: YUZ },
    C: { ad: "düzelt, sonra iptal: kart bir kez büyür", adim: [satis, iadeAl("04.01", 300), duzelt("12.01", 100), iptal("13.01")], bekle: TAM },
    D: { ad: "iki iade, yazılış sırasıyla iptal", adim: [satis, iadeAl("03.01", 200), iadeAl("04.01", 300), iptal("12.01", 0), iptal("13.01", 1)], bekle: TAM },
    E: { ad: "iki iade, ters sırada iptal", adim: [satis, iadeAl("03.01", 200), iadeAl("04.01", 300), iptal("12.01", 1), iptal("13.01", 0)], bekle: TAM },
    E1: { ad: "iki iadenin yalnız biri iptal", adim: [satis, iadeAl("03.01", 200), iadeAl("04.01", 300), iptal("12.01", 1)], bekle: [[700, 100, 700, 0], [700, 400, 700, 0]] },
    L: { ad: "karttan 400 alınmıştı", adim: [satis, devirdenOnce(karttan("20.12", 0, 400)), iadeAl("04.01", 300), iptal("12.01")], bekle: [[500, 0, 500, 0], [500, 200, 500, 0]] },
    K: { ad: "kart arada kapatılmış (Borçta Kalsın)", adim: [satis, iadeAl("04.01", 300), kartiKapat("08.01", 0), iptal("12.01")], bekle: [[900, 900, 900, 0], [900, 900, 900, 0]] },
    M: { ad: "kart arada yeniden dağıtılmış (2 × 300; 20.01, 20.02): 300 eski vadesiyle geri gelir", adim: [satis, iadeAl("04.01", 300), dagit("08.01", 0, 2, "20.01"), iptal("12.01")], bekle: TAM },
    T: { ad: "devirden sonra 200'lük ikinci iade; ilki iptal", adim: [satis, iadeAl("04.01", 300), ikizIadesi("08.01", 0, 200), iptal("12.01", 0)], bekle: [[700, 300, 700, 0], [700, 400, 700, 0]] },
    // İadeden önceki kart: 300 (10.01), 300 (10.02), bölünmemiş 300 (faturanın gününden beri açık) → 20.01'de 600; iadenin bölünmemiş kısımdan kestiği 100 de oraya döner.
    P: { ad: "son taksit silinmiş (300 bölünmemiş), 700 iade, iptal", adim: [satis, taksitSil(3), iadeAl("04.01", 700), iptal("12.01")], bekle: [[900, 600, 900, 0], [900, 900, 900, 0]] },
    W: { ad: "Mevcut Borç kartında 300 iade 100'e düzeltilir", adim: [parcaliFatura("01.12", 900), borcKarti, iadeAl("04.01", 300), duzelt("12.01", 100)], bekle: YUZ },
    W1: { ad: "Mevcut Borç kartında iptal", adim: [parcaliFatura("01.12", 900), borcKarti, iadeAl("04.01", 300), iptal("12.01")], bekle: TAM },
    S: { ad: "düzeltilen iadeden sonra karttan 900 alınmaz, 800 alınır", adim: [satis, iadeAl("04.01", 300), duzelt("12.01", 100), dene("14.01", 900), dene("14.01", 800)], bekle: [[0, 0, 0, 0], [0, 0, 0, 0]], yanit: ["409 plan-overpay 800,00", "alındı"] },
    N: { ad: "iade değiştirilmeden kaydedilir: kart 600 kalır, 700 alınmaz, 600 alınır", adim: [satis, iadeAl("04.01", 300), duzelt("12.01", 300), dene("14.01", 700), dene("14.01", 600)], bekle: [[0, 0, 0, 0], [0, 0, 0, 0]], yanit: ["409 plan-overpay 600,00", "alındı"] },
    N1: { ad: "değiştirilmeden kaydedilen iade iptal edilir", adim: [satis, iadeAl("04.01", 300), duzelt("12.01", 300), iptal("13.01")], bekle: TAM },
    // Karttan 500 alınmış, iki 400'lük iade: ikincisi karta sığmaz (kart 500'de dolu); ilki geri alınınca açılan yeri ikincisi alır — müşterinin borcu yokken karttan tahsilat alınmaz.
    R1: { ad: "karta sığmayan ikinci iade varken ilki 300'e düzeltilir: karttan 100 alınmaz", adim: [satis, devirdenOnce(karttan("20.12", 0, 500)), iadeAl("04.01", 400), iadeAl("04.01", 400), duzelt("12.01", 300), dene("14.01", 100)], bekle: [[-300, 0, 0, 0], [-300, 0, 0, 0]], yanit: ["409 plan-paid 0,00"] },
    R2: { ad: "aynısı, ilki iptal", adim: [satis, devirdenOnce(karttan("20.12", 0, 500)), iadeAl("04.01", 400), iadeAl("04.01", 400), iptal("12.01", 0), dene("14.01", 100)], bekle: [[0, 0, 0, 0], [0, 0, 0, 0]], yanit: ["409 plan-paid 0,00"] },
    R3: { ad: "aynısı, ikisi de iptal: kart 900, kalan 400 son taksitte (10.02)", adim: [satis, devirdenOnce(karttan("20.12", 0, 500)), iadeAl("04.01", 400), iadeAl("04.01", 400), iptal("12.01", 0), iptal("13.01", 1)], bekle: [[400, 0, 400, 0], [400, 400, 400, 0]] },
    R4: { ad: "aynısı, önce sığmayan iptal: ilkinin iptalinde her taksit eski yerine", adim: [satis, devirdenOnce(karttan("20.12", 0, 500)), iadeAl("04.01", 400), iadeAl("04.01", 400), iptal("12.01", 1), iptal("13.01", 0)], bekle: [[400, 0, 400, 0], [400, 100, 400, 0]] },
    SW: { ad: "Mevcut Borç kartında 100'e düzeltilen iadeden sonra karttan 900 alınmaz, 800 alınır", adim: [parcaliFatura("01.12", 900), borcKarti, iadeAl("04.01", 300), duzelt("12.01", 100), dene("14.01", 900), dene("14.01", 800)], bekle: [[0, 0, 0, 0], [0, 0, 0, 0]], yanit: ["409 plan-overpay 800,00", "alındı"] },
  };
  const okunur = v => [v.bakiye / 100, v.gecikmis / 100, v.kartlar.reduce((sum, kart) => sum + kart.kalan, 0) / 100, v.acikFaturalar.length];
  const hepsi = (gorulen, nolar = Object.keys(H)) => Object.fromEntries(nolar.map(no => [no, okunur(gorulen[no])]));
  // İkinci bölüm: Devri Yenile iki kez; sonra 2027'nin taksitli satışı ve Ocak 2028'in iadesi, ikinci devir, iptal, 2027'nin yenilenmesi.
  const surdur = devirli => async ({ p, O, side, company, s }) => {
    const out = { yanit: Object.fromEntries(Object.entries(O).map(([no, o]) => [no, o.yanit])) };
    const oku = async ad => { out[ad] = hepsi(await gorunum(p, O, { raporlu: false })); await p.mutabakat(ad); };
    const yenile = async (yil = undefined) => { const son = await bitir(side.api, await yenileBaslat(side.api, company, yil)); assert.equal(son.state, "done", `Devri Yenile: ${JSON.stringify(son.nedenler || son).slice(0, 600)}`); };
    await oku("önce");
    for (const ad of ["yenile 1", "yenile 2"]) { if (devirli) await yenile(); await oku(ad); }
    s.gun("2027-12-01");
    for (const o of Object.values(O)) o.yeni = await p.fatura(o.C, "2027-12-01", 90, { cash: [], rest: "installments", installments: { count: 3, firstDue: "2028-01-10", everyMonths: 1 } }, { fiyat: 10 });
    for (const o of Object.values(O)) o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${o.yeni.id}`)))).planId);
    s.gun("2028-01-04");
    for (const o of Object.values(O)) o.sonIade = await p.iade(o.C, o.yeni, "2028-01-04", 30);
    s.gun("2028-01-05");
    if (devirli) await devret(side.api, company, "2027-12-31");
    else await p.kilit("2027-12-31");
    s.gun("2028-01-12");
    for (const o of Object.values(O)) await p.iptal(o.sonIade);
    s.gun("2028-01-20");
    await oku("ikinci devir");
    if (devirli) await yenile(2027);
    await oku("ikinci devir yenilendi");
    return out;
  };
  let ikiz;
  let devirli;
  before(async () => {
    const kosu = secim => ikizKos({ devirli: secim, hucreler: H, okumalar: [OCAK, SUBAT], raporlu: false, sonra: surdur(secim) });
    ikiz = await kosu(false);
    devirli = await kosu(true);
  }, { timeout: 900_000 });
  assert.equal(IKIZ_GUNU, DEVIR_GUNU);
  for (const [no, h] of Object.entries(H)) {
    it(`(${no}) ${h.ad}`, () => {
      for (const [ad, r] of [["ikiz", ikiz], ["devirli", devirli]]) {
        assert.deepEqual([OCAK, SUBAT].map(gun => okunur(r[gun][no])), h.bekle, `${ad} ↔ elle: ${JSON.stringify(r[OCAK][no].kartlar)}`);
        assert.deepEqual(r.ek.yanit[no], h.yanit, `${ad}: karttan tahsilatın yanıtı`);
      }
      // Mevcut Borç kartında düzeltilen iade kartta "iade" olarak durur (devirden sonra yazılan iade gibi): Toplam 900, Kalan aynı. Faturanın kendi kartında Toplam da aynıdır.
      if (!["W", "SW"].includes(no)) assert.deepEqual([OCAK, SUBAT].map(gun => devirli[gun][no].kartlar.map(kart => kart.toplam)), [OCAK, SUBAT].map(gun => ikiz[gun][no].kartlar.map(kart => kart.toplam)), "kartın Toplam'ı");
      assert.deepEqual([OCAK, SUBAT].map(gun => devirli[gun][no].kartlar.map(kart => kart.satirlar.map(satir => satir.split("→")[1]).filter(Number))), [OCAK, SUBAT].map(gun => ikiz[gun][no].kartlar.map(kart => kart.satirlar.map(satir => satir.split("→")[1]).filter(Number))), "taksitlerin kalanı");
    });
  }
  it("Devri Yenile iki kez, ikinci devir ve onun Ocak iadesinin iptali: her sayı ikizle aynı", () => {
    for (const ad of ["önce", "yenile 1", "yenile 2", "ikinci devir", "ikinci devir yenilendi"]) assert.deepEqual(devirli.ek[ad], ikiz.ek[ad], ad);
    assert.deepEqual(devirli.ek["yenile 2"].A, [900, 600, 900, 0]);
    // İki satış da 900; 2028'inkinin yalnız 10.01.2028 taksiti geldi.
    assert.deepEqual(devirli.ek["ikinci devir yenilendi"].A, [1800, 1200, 1800, 0]);
  });
});
