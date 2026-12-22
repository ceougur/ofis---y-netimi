// 2.5.4 D1b (S-DKKS413-1 = A, kullanıcı 22.12.2026, AYNEN: "ÖNERİNİ UYGULA"): devirden ÖNCE, Dönem Kilidi yokken yazılmış Ocak iadesi — devirli dosya devirsizle aynı sayıları gösterir.
// Eski davranış (2.5.2 ve 2.5.3): K kuyruğu Ocak iadesini görmeden kurulur; bağsız ödeme iadenin kapattığı faturayı kapatır, iadenin artanı başka borca gider (devirli Gecikmiş 700 ↔ devirsiz 1.000).
// KÂHİN (ders 5): iki dosyada AYNI adımlar — biri devredilmez, öbürü programın KENDİ devriyle devredilir; beklenen sayılar ayrıca ELLE, süren kararlardan (bağsız ödeme en eski borca; iade kendi faturasına,
// artanı en eski borca — S-KLDK-2 = A; devirli = devirsiz — S-KD3-3 = a). Satış 900 = 3 × 300 (01.12; vade 01.02 / 01.03 / 01.04), elle borç D = 1.000 (11.12, vadesi aynı gün).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Payı yalnız K kuyruğundan kesip kaleme geri koymayan ve 'mahsup yoksa' erken dönen kod: V1 kırmızı; yalnız İLK iadeyi sayan: W1; Aralık iadesini de ayıran: W2;
//   payı iadenin TUTARINDAN alan: B5'in açılış satırları (fatura 600 yerine 900); iadeyi Devir Raporu'nun mahsup ayırmalarına yazan: R1; devri düzeltip Yenile'yi unutan: Y.
// BİLİNEN SINIR (2.5.2'den beri): böyle bir iade devirden SONRA iptal edilirse bakiye ve gecikmiş doğru, tutar karta değil açık faturaya döner — burada sınanmaz.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { at, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ESKI = "v2.5.3";
const bos = { cash: [], cheques: [], endorse: [] };
const acik = { rest: "open" };
const taksit = (count, cash = []) => ({ cash, rest: "installments", installments: { count, firstDue: "2027-02-01", everyMonths: 1 } });
const kurus = value => Math.round((Number(value) || 0) * 100);

/** Akan sahte saat (yerel 10:00 — her saat diliminde aynı gün): gün değişir, gün içinde gerçek süre akar (aynı günün kayıtları yazım sırasını korur). */
function saat(ilk) {
  let gun = ilk;
  let t0 = Date.now();
  return { now: () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0)), gun: yeni => { gun = yeni; t0 = Date.now(); } };
}
/** Bir dosyanın işlemleri (yalnız program API'si). */
function islemler(api, company) {
  const ok = async (ad, promise) => {
    const res = await promise;
    assert.ok(res.status >= 200 && res.status < 300, `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    return res.data;
  };
  const w = url => at(`/api/workspace/${url}`, company);
  const satir = (qty, unitPrice = 300) => ({ name: "Hizmet", qty, unitPrice, discountRate: 0, vatRate: 0 });
  return {
    api, company, ok, w,
    cari: async (name, type = "customer") => (await ok("cari", api.post(w("accounts"), { name, type }))).id,
    fatura: async (C, issueDate, qty, payment, { fiyat = 300, kind = "sale", vade = "" } = {}) => {
      const f = await ok(`fatura ${issueDate}`, api.post(w("invoices"), { kind, accountId: C, issueDate, ...(kind === "purchase" ? { number: `ALIS-${C}` } : {}), lines: [satir(qty, fiyat)], payment: { ...bos, ...payment, ...(vade ? { dueDate: vade } : {}) }, force: true, cashForce: true }));
      const okunan = await ok("fatura oku", api.get(w(`invoices/${f.id}`)));
      return { id: f.id, line: okunan.lines[0].id, kind };
    },
    iade: async (C, f, issueDate, qty) => (await ok(`iade ${issueDate}`, api.post(w("invoices"), { kind: `${f.kind}_return`, accountId: C, originalId: f.id, issueDate, lines: [{ originLineId: f.line, ...satir(qty) }], payment: { ...bos, rest: "open" }, force: true, cashForce: true }))).id,
    kayit: (C, kind, amount, date) => ok(`${kind} ${date}`, api.post(w(`accounts/${C}/entries`), { kind, amount: String(amount), date, note: `${kind} ${amount}`, method: "cash", similarOk: true, cashForce: true })),
    supheli: (C, amount, date) => ok("şüpheli", api.post(w(`accounts/${C}/doubtful`), { amount: String(amount), date, reason: "other" })),
    karttan: async (C, amount, date) => {
      const [kart] = (await ok("cari oku", api.get(w(`accounts/${C}`)))).plans;
      return ok(`karttan ${date}`, api.post(w(`plans/${kart.id}/entries`), { kind: "in", amount: String(amount), method: "cash", date, similarOk: true, cashForce: true }));
    },
    oku: async C => {
      const cari = await ok("cari oku", api.get(w(`accounts/${C}`)));
      const kartlar = [];
      for (const kart of cari.plans || []) {
        const { totals } = await ok("kart oku", api.get(w(`plans/${kart.id}`)));
        kartlar.push([kurus(totals.total), kurus(totals.paid), kurus(totals.returned), kurus(totals.remaining)].join("/"));
      }
      const t = cari.totals;
      return { bakiye: kurus(t.balance), gecikmis: [kurus(t.overdueDebt), kurus(t.overdueCredit ?? t.overduePayable)].join("/"), supheli: kurus(t.doubtfulQueue), kart: kartlar.join(" ") || "yok" };
    },
    mutabakat: async ad => {
      const sonuc = await ok("Mutabakat Testi", api.get(w("ledger/integrity")));
      assert.ok(sonuc.checks.length > 10, `${ad}: denetim listesi dolu (${sonuc.checks.length})`);
      assert.equal(sonuc.ok, true, `${ad}: mutabakat bozuk ${JSON.stringify(sonuc.checks.filter(item => item.ok === false)).slice(0, 900)}`);
    },
  };
}

// Hücreler: adım günleri + elle beklenen { gün: [bakiye, gecikmiş (alacak yönü), kart toplam / tahsil edilen / iade ile kapanan / kalan] }. Kuruş.
const D = async (p, o) => p.kayit(o.C, "debt", 1000, "2026-12-11");
const GUNLER = ["2027-01-12", "2027-02-05", "2027-05-05"];
const ayni = (bakiye, gecikmis, kart) => Object.fromEntries(GUNLER.map(g => [g, [bakiye, gecikmis, kart]]));
const satisHucresi = (ad, { ode = 300, odeme = taksit(3), borc = true, once = {}, sonra = {}, beklenen }) => ({
  ad,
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
    borc: false, once: { ...ikinciFatura, ...iadeAdimi("2027-01-03", 2) },
    beklenen: { "2027-01-12": [100000, 0, "30000/30000/0/0"], "2027-02-05": [100000, 100000, "30000/30000/0/0"], "2027-05-05": [100000, 100000, "30000/30000/0/0"] },
  }),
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
    for (const g of GUNLER) {
      s.gun(g);
      for (const no in HUCRELER) (sonuc[no] ??= {})[g] = await p.oku(O[no].C);
    }
    await p.mutabakat(devret ? "devirli" : "devirsiz");
    const kalemler = no => read(liveOf(side, company), "SELECT id, CAST(ROUND(amount * 100) AS INTEGER) AS tutar FROM account_entries WHERE account_id = ? AND id LIKE 'devir-____-kalem-%'", O[no].C)
      .map(row => [row.id.endsWith(`-kalem-inv:${O[no].f.id}`) ? "fatura" : "borç", row.tutar]).sort();
    return { sonuc, plan, kalemler: devret ? Object.fromEntries(Object.keys(HUCRELER).map(no => [no, kalemler(no)])) : null };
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
