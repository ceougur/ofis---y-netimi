// 2.5.4 yenile (S-254-D2-1 = A, S-254-D2-2 = A, S-YEN-1 = A, S-KD3-3 = a): Devri Yenile'nin Bitir'i taksitli faturaya iade / iptal girilince ve oturumda girilip silinen Ocak kaydında gereksiz yere
// durmaz; durması gereken yerde kaydın adıyla doğru nedeni yazar; "geri alın, Bitir'e basın" denen durakta geri alınca Bitir geçer.
// KÂHİN (ders 5): AYNI düzeltmeler devirden ÖNCE yapılmış ikiz kurulumun programın KENDİ devriyle ürettiği kart / cari / kasa (düzeltilen kod o yolda koşmaz) + elle sayı. Dosyalar kilitsiz.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız kart toplamını okuyan: Y1, Y3 (taksit satırları); bağı yazmada bırakan: Y2 (künye + Mutabakat); silinen taksiti bırakan: Y3, Y17 (300 yanında 700);
//   karşılaştırmayı kaldıran: Y4; bağa bakmadan silen: Y5; yalnız iadeyi tanıyan: Y6; izi taşıyan: Y7; durağı kaldıran: Y8; tabana bakmayan: Y9; yalnız kasa başlığını tanıyan: Y10; tarih sayan: Y11;
//   yalnız silineni ele alan: Y14; damgayı değişiklik sayan: Y19, Y21, D1; geri gelen satırı yeni sayan: Y20; her yeni yıl tahsilatında duran: Y22; kaldırılan karta bağlı tahsilata bakmayan: Y6c.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { after, afterEach, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { K, at, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { acik, islemler, kurus, saat } from "./fixtures/para-254-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const YIL = K.slice(0, 4);
const vadeli = (count, firstDue) => ({ cash: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } });

const sides = [];
after(async () => {
  for (const side of sides) {
    await side.server.app.close().catch(() => {});
    removeTestDir(side.server.root);
  }
});

/** Bir dosyanın ek işlemleri (para-254-ortak'ın üstüne). adres: düzeltme oturumunda arşiv adresi. */
function dosya(side, adres) {
  const p = islemler(side.api, side.company, adres);
  const { api, ok, w } = p;
  const id = r => r.entry?.id || r.entryId || r.id;
  return {
    ...p,
    kartOku: async planId => {
      const { items, totals } = await ok("kart oku", api.get(w(`plans/${planId}`)));
      return { taksitler: items.map(item => `${item.dueDate}:${kurus(item.amount) / 100}`), toplam: kurus(totals.total) / 100, kalan: kurus(totals.remaining) / 100, items };
    },
    bakiye: async C => kurus((await ok("cari", api.get(w(`accounts/${C}`)))).totals.balance) / 100,
    kartOf: async C => (await ok("cari", api.get(w(`accounts/${C}`)))).plans[0]?.id || "",
    gider: async (amount, date) => id(await ok("gider", api.post(w("cash"), { kind: "out", amount: String(amount), date, description: "gider", cashForce: true }))),
    giderDuzelt: (gid, amount, date) => ok("gider düzelt", api.put(w(`cash/${gid}`), { kind: "out", amount: String(amount), date, description: "gider", cashForce: true })),
    giderSil: gid => ok("gider sil", api.del(w(`cash/${gid}`))),
    tahsilat: async (C, amount, date, ek) => id(await p.kayit(C, "in", amount, date, ek)),
    tahsilatSil: (C, eid) => ok("tahsilat sil", api.del(w(`accounts/${C}/entries/${eid}`))),
    taksitDuzelt: (planId, item, dueDate) => ok("taksit düzelt", api.put(w(`plans/${planId}/items/${item.id}`), { dueDate, amount: String(item.amount), rowVersion: item.rowVersion })),
    taksitBol: async (planId, ...tutarlar) => {
      const { items } = await ok("kart oku", api.get(w(`plans/${planId}`)));
      for (const [i, amount] of tutarlar.entries()) await ok("taksit tutarı", api.put(w(`plans/${planId}/items/${items[i].id}`), { dueDate: items[i].dueDate, amount: String(amount), rowVersion: items[i].rowVersion }));
    },
    dagit: (planId, count, firstDue) => ok("Otomatik Dağıt", api.post(w(`plans/${planId}/distribute`), { count: String(count), firstDue, everyMonths: "1" })),
    hangiTaksit: (planId, itemId, amount, date) => ok("Hangi Taksite", api.post(w(`plans/${planId}/entries`), { kind: "in", amount: String(amount), method: "cash", date, itemId, similarOk: true, cashForce: true })),
  };
}

/** 700 (15.01) + 300 (15.02) taksitli fatura. */
async function yediYuz(p, ad) {
  const C = await p.cari(ad);
  const f = await p.fatura(C, "2026-12-01", 10, vadeli(2, "2027-01-15"), { fiyat: 100 });
  const plan = await p.kartOf(C);
  await p.taksitBol(plan, 700, 300);
  return { C, f, plan };
}
/** Devirden önceki veri (iki kurulumda aynı). */
async function veri(p) {
  const { api, ok, w } = p;
  const d = {};
  await ok("kasa", api.post(w("cash/opening"), { amount: "50000", date: "2026-01-01" }));
  await ok("banka kurulumu", api.post(w("bank/setup/dismiss"), {}));
  d.banka = (await ok("banka", api.post(w("bank/accounts"), { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const pos = async (name, valorDays) => (await ok("POS", api.post(w("bank/pos"), { name, bankAccountId: d.banka, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }))).pos.id;
  d.posKisa = await pos("Kısa Valör", 2);
  d.posUzun = await pos("Uzun Valör", 15);
  // Y1 / Y2, Y22: 1.200 = 3 × 400 (15.12 · 15.01 · 15.02), 15.12'de 400 tahsil.
  for (const ad of ["Y1", "Y22"]) {
    const C = await p.cari(`${ad} Carisi`);
    const f = await p.fatura(C, "2026-12-01", 4, vadeli(3, "2026-12-15"));
    d[ad] = { C, f, plan: await p.kartOf(C) };
    await p.karttan(C, 400, "2026-12-15");
  }
  for (const ad of ["Y3", "Y4", "Y5", "Y6a", "Y6c", "Y23"]) d[ad] = await yediYuz(p, `${ad} Carisi`);
  d.Y6b = await yediYuz(p, "Y6b Carisi");
  await p.karttan(d.Y6b.C, 400, "2026-12-20");
  // Y14: 1.000 = 2 × 500.
  d.Y14 = { C: await p.cari("Y14 Carisi") };
  d.Y14.f = await p.fatura(d.Y14.C, "2026-12-01", 10, vadeli(2, "2027-01-15"), { fiyat: 100 });
  d.Y14.plan = await p.kartOf(d.Y14.C);
  // Y17: taksitsiz açık faturanın borcunu taksitlendiren kart (700 + 300).
  d.Y17 = { C: await p.cari("Y17 Carisi") };
  d.Y17.f = await p.fatura(d.Y17.C, "2026-12-01", 10, acik, { fiyat: 100, vade: "2026-12-01" });
  d.Y17.plan = await p.borcKarti(d.Y17.C, "2026-12-02", 1000, 2, "2027-01-15");
  await p.taksitBol(d.Y17.plan, 700, 300);
  d.genel = await p.cari("Genel Cari");
  await p.kayit(d.genel, "debt", 5000, "2026-12-05");
  d.tabanGider = await p.gider(25, "2027-01-05");
  const plan = await ok("planlı işlem", api.post(w("bank/plans"), { kind: "other_out", accountId: d.banka, amount: "80", plannedDate: "2027-01-22", description: "Kira" }));
  d.tabanPlan = plan.id || plan.plan.id;
  return d;
}
/** Bitir'den geçen düzeltmeler (ikizde devirden önce, asılda her biri kendi oturumunda). */
const DUZELTME = {
  Y1: (o, d) => o.iade(d.Y1.C, d.Y1.f, K, 1),
  Y3: (o, d) => o.iade(d.Y3.C, d.Y3.f, K, 7),
  Y6a: (o, d) => o.iptal(d.Y6a.f.id),
  Y6b: (o, d) => o.iptal(d.Y6b.f.id),
  Y17: (o, d) => o.iade(d.Y17.C, d.Y17.f, K, 7),
  Y22: (o, d) => o.iade(d.Y22.C, d.Y22.f, K, 1),
};
/** Devirden sonra yeni yılda yapılanlar (iki kurulumda aynı). */
async function ocak(p, d) {
  await p.karttan(d.Y22.C, 60, "2027-01-04");
  await p.kayit(d.Y22.C, "in", 70, "2027-01-05");
}

describe("2.5.4 — Devri Yenile'nin Bitir'i: gereksiz iki durak ve çıkış yolu", { concurrency: false }, () => {
  let asil, ikiz, p, q, d, e;
  const ac = async () => {
    const s = saat("2027-01-05");
    const side = await boot({ now: s.now });
    sides.push(side);
    side.company = (await islemler(side.api, "").ok("şirket", side.api.post("/api/companies", { name: "Yenile Şirketi" }))).company.id;
    return side;
  };
  const devret = async side => {
    const { job } = await takas(side.api, { company: side.company });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 900));
  };
  before(async () => {
    asil = await ac();
    ikiz = await ac();
    p = dosya(asil);
    q = dosya(ikiz);
    d = await veri(p);
    e = await veri(q);
    for (const adim of Object.values(DUZELTME)) await adim(q, e);
    await devret(asil);
    await devret(ikiz);
    await ocak(p, d);
    await ocak(q, e);
    // Yalnız asılda: yeni yılda yapılan ve durağı doğuran değişiklikler.
    d.Y4.subat = (await p.kartOku(d.Y4.plan)).items[1];
    await p.taksitDuzelt(d.Y4.plan, d.Y4.subat, "2027-02-28");
    await p.taksitDuzelt(d.Y23.plan, (await p.kartOku(d.Y23.plan)).items[0], "2027-01-20");
    await p.hangiTaksit(d.Y5.plan, (await p.kartOku(d.Y5.plan)).items[0].id, 50, "2027-01-04");
    await p.karttan(d.Y6c.C, 50, "2027-01-04");
    await p.dagit(d.Y14.plan, 4, "2027-01-15");
  });

  const file = () => liveOf(asil, asil.company);
  /** Düzeltme oturumunun kopyası (çalışma klasöründe; yalnız okunur). */
  const oturumDosyasi = () => {
    const kok = dataDirOf(asil, asil.company);
    return path.join(kok, readdirSync(kok, { recursive: true }).map(String).find(ad => ad.endsWith("yenile-kaynak.sqlite")));
  };
  const ac2 = async () => {
    const job = (acikIs = await yenileBaslat(asil.api, asil.company));
    return { job, o: dosya(asil, url => oturum(url, asil.company, job)) };
  };
  // Kırmızı hücrenin oturumu kapatılır: öbür hücreler kendi nedeniyle sınanır (ders 38).
  let acikIs = null;
  afterEach(() => (acikIs ? asil.api.post(`/api/admin/devir/yenile/${acikIs.id}/vazgec`, {}) : null));
  const gecer = async (job, ad) => {
    const done = await bitir(asil.api, job);
    assert.equal(done.state, "done", `${ad}: Bitir durdu — ${JSON.stringify((done.nedenler || []).map(row => row.metin)).slice(0, 1200)}`);
    await p.mutabakat(ad);
    return done;
  };
  const durur = async (job, ad, kodlar) => {
    const done = await bitir(asil.api, job);
    assert.equal(done.state, "oturum", `${ad}: durmalıydı (${done.state}) ${JSON.stringify(done.nedenler || []).slice(0, 600)}`);
    assert.deepEqual(done.nedenler.map(row => row.kod), kodlar.map(kod => `yenile:${kod}`), JSON.stringify(done.nedenler.map(row => row.metin)).slice(0, 1200));
    for (const row of done.nedenler) assert.deepEqual(iletiDenetimi(row), [], row.metin);
    assert.equal(done.canli.ayni, true, `${ad}: canlı dosya değişmedi`);
    return done.nedenler;
  };
  const vazgec = job => p.ok("Vazgeç", asil.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}));
  /** Kart ve cari ikizle aynı; elle beklenen de verilir. */
  const ikizle = async (ad, beklenen) => {
    const oku = async (x, dd) => {
      const kart = await x.kartOku(dd[ad].plan).then(({ items: _, ...kalan }) => kalan, () => "yok");
      return { bakiye: await x.bakiye(dd[ad].C), kart };
    };
    const [a, b] = [await oku(p, d), await oku(q, e)];
    assert.deepEqual(a, b, `${ad}: ikizle aynı`);
    assert.deepEqual(a, beklenen, `${ad}: elle sayı`);
  };
  const Y1 = { bakiye: 500, kart: { taksitler: ["2026-12-15:400", "2027-01-15:100", "2027-02-15:400"], toplam: 900, kalan: 500 } };

  it("Y1, Y2: 1.200'lük taksitli faturaya oturumda 300 iade → Bitir geçer; kart 900, kalan 500; kartın fatura bağı boş, künyesi tek satır", async () => {
    const { job, o } = await ac2();
    await DUZELTME.Y1(o, d);
    await gecer(job, "Y1");
    await ikizle("Y1", Y1);
    assert.deepEqual(read(file(), "SELECT invoice_id AS bag FROM plans WHERE id = ?", d.Y1.plan), [{ bag: "" }]);
    assert.equal(read(file(), "SELECT id FROM archive_refs WHERE src_table = 'plans' AND src_id = ? AND field = 'invoice_id'", d.Y1.plan).length, 1);
  });
  it("Y3: iade 700'lük taksiti bitirir → yeni yılda TEK taksit 300 (Şubat)", async () => {
    const { job, o } = await ac2();
    await DUZELTME.Y3(o, d);
    await gecer(job, "Y3");
    await ikizle("Y3", { bakiye: 300, kart: { taksitler: ["2027-02-15:300"], toplam: 300, kalan: 300 } });
  });
  it("Y17: Mevcut Borcu Taksitlendir kartının oturumda silinen taksiti yeni yılda da silinir", async () => {
    const { job, o } = await ac2();
    await DUZELTME.Y17(o, d);
    await gecer(job, "Y17");
    await ikizle("Y17", { bakiye: 300, kart: { taksitler: ["2027-02-15:300"], toplam: 300, kalan: 300 } });
  });
  it("Y6: faturanın oturumda iptali — (a) tahsilatsız: kart kalkar; (b) 400 tahsilatlı: kart kapanır, 400 carinin avansı", async () => {
    const { job, o } = await ac2();
    await DUZELTME.Y6a(o, d);
    await DUZELTME.Y6b(o, d);
    await gecer(job, "Y6");
    assert.deepEqual([await p.bakiye(d.Y6a.C), await q.bakiye(e.Y6a.C)], [0, 0]);
    assert.deepEqual([await p.kartOf(d.Y6a.C), await q.kartOf(e.Y6a.C)], ["", ""]);
    await ikizle("Y6b", { bakiye: -400, kart: { taksitler: [], toplam: 0, kalan: 0 } });
  });
  it("Y6c: oturumda iptal edilen faturanın kartına yeni yılda 50 tahsilat alınmış → durur, kartı ve tahsilatı yazar", async () => {
    const { job, o } = await ac2();
    await o.iptal(d.Y6c.f.id);
    const [ileti] = await durur(job, "Y6c", ["taksit-tahsilati"]);
    assert.match(ileti.neOldu, /“Y6c Carisi[^”]*” taksit kartı \(cari “Y6c Carisi”\) düzeltme oturumunda kaldırılıyor, ama bu karta yeni yılda 04\.01\.2027 günü 50,00 TL tahsilat bağlanmış/);
    assert.match(ileti.neYapmali.join(" "), /Vazgeç/);
    await vazgec(job);
    assert.equal(await p.bakiye(d.Y6c.C), 950);
  });
  it("Y22: yeni yılda karttan ve kart seçilmeden alınmış tahsilat (taksite bağlanmamış) durdurmaz", async () => {
    const { job, o } = await ac2();
    await DUZELTME.Y22(o, d);
    await gecer(job, "Y22");
    const { items: _, ...kart } = await q.kartOku(e.Y22.plan);
    await ikizle("Y22", { bakiye: 370, kart: { ...kart, toplam: 900 } });
  });
  it("Y4, Y19: Şubat taksiti yeni yılda 28.02'ye alınmış, oturumda 800 iade → 'iki yerde' (kart adıyla); iade iptal edilince Bitir geçer, 28.02 durur", async () => {
    const { job, o } = await ac2();
    const iade = await o.iade(d.Y4.C, d.Y4.f, K, 8);
    const [ileti] = await durur(job, "Y4", ["iki-yerde"]);
    assert.match(ileti.neOldu, /^“Y4 Carisi[^”]*” taksit kartı \(cari “Y4 Carisi”\) hem düzeltme oturumunda hem devirden sonra yeni yılda değiştirilmiş/);
    await o.iptal(iade);
    await gecer(job, "Y19");
    const { items: _, ...kart } = await p.kartOku(d.Y4.plan);
    assert.deepEqual(kart, { taksitler: ["2027-01-15:700", "2027-02-28:300"], toplam: 1000, kalan: 1000 });
  });
  it("Y5, Y20: 700'lük taksite yeni yılda 50 bağlanmış, iade o taksiti bitirir → 'taksit-tahsilati'; iade iptal edilince Bitir geçer, taksit + tahsilat + bağ durur", async () => {
    const oku = () => read(file(), "SELECT i.amount AS taksit, x.amount AS tahsilat FROM plan_items i LEFT JOIN plan_entries x ON x.item_id = i.id WHERE i.plan_id = ? ORDER BY i.due_date", d.Y5.plan);
    const beklenen = [{ taksit: 700, tahsilat: 50 }, { taksit: 300, tahsilat: null }];
    const { job, o } = await ac2();
    const iade = await o.iade(d.Y5.C, d.Y5.f, K, 7);
    const [ileti] = await durur(job, "Y5", ["taksit-tahsilati"]);
    assert.match(ileti.neOldu, /“Y5 Carisi[^”]*” taksit kartı \(cari “Y5 Carisi”\): 15\.01\.2027 vadeli 700,00 TL taksit düzeltme oturumunda kalkıyor, ama bu taksite yeni yılda 04\.01\.2027 günü 50,00 TL tahsilat bağlanmış/);
    assert.deepEqual(oku(), beklenen);
    await o.iptal(iade);
    await gecer(job, "Y20");
    assert.deepEqual(oku(), beklenen);
    assert.equal(await p.bakiye(d.Y5.C), 950);
  });
  it("Y14: kart yeni yılda 4 × 250 dağıtılmış, oturumda bir taksiti yalnız küçülten 300 iade → 'iki yerde'; 4 × 250 aynen", async () => {
    const { job, o } = await ac2();
    await o.iade(d.Y14.C, d.Y14.f, K, 3);
    const [ileti] = await durur(job, "Y14", ["iki-yerde"]);
    assert.match(ileti.neOldu, /“Y14 Carisi/);
    await vazgec(job);
    assert.deepEqual((await p.kartOku(d.Y14.plan)).items.map(item => kurus(item.amount)), [25000, 25000, 25000, 25000]);
  });
  it("Y23: yeni yılda 20.01'e alınmış 700'lük taksiti oturumdaki iade bütünüyle kaldırıyor → 'iki yerde'; iade iptal edilince (taksit yeniden açılır) Bitir geçer, 20.01 durur", async () => {
    const { job, o } = await ac2();
    const iade = await o.iade(d.Y23.C, d.Y23.f, K, 7);
    const [ileti] = await durur(job, "Y23", ["iki-yerde"]);
    assert.match(ileti.neOldu, /“Y23 Carisi/);
    await o.iptal(iade);
    await gecer(job, "Y23 iptal");
    assert.deepEqual((await p.kartOku(d.Y23.plan)).taksitler, ["2027-01-20:700", "2027-02-15:300"]);
  });
  it("Birden çok neden BİRLİKTE: Y4 ve Y5'in düzeltmeleri aynı oturumda → iki ileti", async () => {
    const { job, o } = await ac2();
    await o.iade(d.Y4.C, d.Y4.f, K, 8);
    await o.iade(d.Y5.C, d.Y5.f, K, 7);
    await durur(job, "birlikte", ["iki-yerde", "taksit-tahsilati"]);
    await vazgec(job);
  });

  it("Y7: oturumda girilip silinen Ocak gideri → Bitir geçer; yeni yıl kasası aynı, iz ne yeni yılda ne arşivde", async () => {
    const kasa = () => read(file(), "SELECT kind, ROUND(SUM(amount), 2) AS toplam FROM cash_entries GROUP BY kind ORDER BY kind");
    const once = kasa();
    const { job, o } = await ac2();
    const gid = await o.gider(10, "2027-01-05");
    const [iz] = read(oturumDosyasi(), "SELECT event_id AS id FROM cash_entries WHERE id = ?", gid);
    await o.giderSil(gid);
    assert.deepEqual(read(oturumDosyasi(), "SELECT status FROM fin_events WHERE id = ?", iz.id), [{ status: "cancelled" }], "ön koşul: ölü iz oturumda duruyor");
    await gecer(job, "Y7");
    assert.deepEqual(kasa(), once);
    for (const yer of [file(), archiveFileOf(dataDirOf(asil, asil.company), YIL)]) assert.deepEqual(read(yer, "SELECT id FROM fin_events WHERE id = ?", iz.id), [], yer);
  });
  it("Y8: silinmezse durur ('kesim gününden sonra', 1 kayıt)", async () => {
    const { job, o } = await ac2();
    await o.gider(10, "2027-01-05");
    const [ileti] = await durur(job, "Y8", ["k-sonrasi"]);
    assert.match(ileti.neOldu, /31\.12\.2026 tarihinden sonra tarihli 1 kayıt/);
    await vazgec(job);
  });
  it("Y9, Y21: devirden önce girilmiş Ocak gideri (25) oturumda 35 yapılır → durur; 25'e dönünce geçer; silinirse durur; yeni yılda hep 25", async () => {
    const yeni = () => read(file(), "SELECT amount FROM cash_entries WHERE id = ?", d.tabanGider);
    const { job, o } = await ac2();
    await o.giderDuzelt(d.tabanGider, 35, "2027-01-05");
    await durur(job, "Y9a", ["k-sonrasi"]);
    await o.giderDuzelt(d.tabanGider, 25, "2027-01-05");
    await gecer(job, "Y21");
    assert.deepEqual(yeni(), [{ amount: 25 }]);
    const iki = await ac2();
    await iki.o.giderSil(d.tabanGider);
    await durur(iki.job, "Y9b", ["k-sonrasi"]);
    await vazgec(iki.job);
    assert.deepEqual(yeni(), [{ amount: 25 }]);
  });
  it("Y24: devirden önce girilmiş Ocak planlı banka işlemi oturumda silinir → durur (ölü iz değil, devredilmiş kayıt)", async () => {
    const { job, o } = await ac2();
    await o.ok("plan sil", asil.api.del(o.w(`bank/plans/${d.tabanPlan}`)));
    const [ileti] = await durur(job, "Y24", ["k-sonrasi"]);
    assert.match(ileti.neOldu, /tarihli 1 kayıt/);
    await vazgec(job);
    assert.equal(read(file(), "SELECT status FROM bank_plans WHERE id = ?", d.tabanPlan)[0]?.status, "planned");
  });
  const OCAK = {
    "çek": async o => { const c = await o.ok("çek", asil.api.post(o.w("cheques"), { direction: "in", instrument: "cheque", accountId: d.genel, amount: "300", issueDate: "2027-01-04", dueDate: "2027-02-15", serialNo: "Y10-1", bank: "Ziraat" })); return () => o.ok("çek sil", asil.api.del(o.w(`cheques/${c.id}`))); },
    "POS (valör ileride)": async o => { const id = await o.tahsilat(d.genel, 200, "2027-01-05", { method: "card", posId: d.posUzun, posInstallments: 1 }); return () => o.tahsilatSil(d.genel, id); },
    "Şüpheliye Al": async o => { const s = await o.supheli(d.genel, 100, "2027-01-04"); return () => o.ok("şüpheli sil", asil.api.del(o.w(`accounts/${d.genel}/doubtful/${s.record.id}`))); },
    "planlı banka işlemi": async o => { const b = await o.ok("plan", asil.api.post(o.w("bank/plans"), { kind: "other_out", accountId: d.banka, amount: "500", plannedDate: "2027-01-20", description: "Kira" })); return () => o.ok("plan sil", asil.api.del(o.w(`bank/plans/${b.id || b.plan.id}`))); },
  };
  for (const [ad, gir] of Object.entries(OCAK)) {
    it(`Y10: oturumda girilip silinen Ocak kaydı — ${ad} → silinmeden durur (1 kayıt), silinince geçer`, async () => {
      const { job, o } = await ac2();
      const sil = await gir(o);
      const [ileti] = await durur(job, ad, ["k-sonrasi"]);
      await sil();
      await gecer(job, `Y10 ${ad}`);
      assert.match(ileti.neOldu, /tarihli 1 kayıt/);
    });
  }
  for (const [ad, pos, tutar, desen, geriAlinir] of [["(a) valör geçmiş, gün fişi yazılmış", "posKisa", 150, "04.01.2027", false], ["(b) valör bugünden sonra", "posUzun", 160, "21.01.2027", true]]) {
    it(`Y11 ${ad}: Aralık POS'u → 'taşınan kalem' nedeni (satışın günü, tutarı, carisi, valörü)${geriAlinir ? "; silinince Bitir geçer" : "; silinince gün fişinin ters kaydı kalır → durur, ileti Vazgeç yolunu yazar"}`, async () => {
      const { job, o } = await ac2();
      const id = await o.tahsilat(d.genel, tutar, "2026-12-30", { method: "card", posId: d[pos], posInstallments: 1 });
      const [ileti] = await durur(job, "Y11", ["tasinan-kalem"]);
      assert.match(ileti.neYapmali.join(" "), /geri alınamıyorsa \(ör\. bankaya geçiş fişi yazılmış POS satışı\) oturumu Vazgeç ile kapatın/);
      assert.ok(ileti.neOldu.includes(`30.12.2026 tarihli ${tutar},00 TL POS satışı (cari “Genel Cari”, bankaya geçiş günü ${desen})`), ileti.neOldu);
      const gider = await o.gider(10, "2027-01-05");
      const iki = await durur(job, "Y11c", ["k-sonrasi", "tasinan-kalem"]);
      assert.match(iki[0].neOldu, /tarihli 1 kayıt/);
      await o.giderSil(gider);
      await o.tahsilatSil(d.genel, id);
      if (geriAlinir) return void (await gecer(job, "Y11 geri alındı"));
      const [ters] = await durur(job, "Y11 silindi", ["k-sonrasi"]);
      assert.match(ters.neYapmali.join(" "), /sildiğiniz hâlde bu ileti sürüyorsa \(ters kaydedilmiş fiş[^)]*\) oturumu Vazgeç ile kapatıp/);
      await vazgec(job);
    });
  }
  it("D1: yeni yılda açılıp değiştirilmeden kaydedilen cari kartı 'iki yerde' sayılmaz; oturumdaki not yeni yıla geçer", async () => {
    const kaydet = async (x, note) => {
      const c = await x.ok("cari", asil.api.get(x.w(`accounts/${d.genel}`)));
      return x.ok("cari kaydet", asil.api.put(x.w(`accounts/${d.genel}`), { name: c.name, type: c.type, note, rowVersion: c.rowVersion }));
    };
    const damga = read(file(), "SELECT updated_at AS a FROM accounts WHERE id = ?", d.genel)[0].a;
    await kaydet(p, "");
    assert.notEqual(read(file(), "SELECT updated_at AS a FROM accounts WHERE id = ?", d.genel)[0].a, damga, "ön koşul: kayıt yalnız damgayı yeniledi");
    const { job, o } = await ac2();
    await kaydet(o, "oturum notu");
    await gecer(job, "D1");
    assert.deepEqual(read(file(), "SELECT note FROM accounts WHERE id = ?", d.genel), [{ note: "oturum notu" }]);
  });
  it("Y18: bütün düzeltmelerden sonra düzeltmesiz Devri Yenile → geçer; bütün sayılar aynı", async () => {
    const hal = async () => {
      const out = {};
      for (const [ad, row] of Object.entries(d)) if (row?.plan) out[ad] = [await p.bakiye(row.C), await p.kartOku(row.plan).then(({ items: _, ...kart }) => kart, () => "yok")];
      out.kasa = read(file(), "SELECT kind, COUNT(*) AS n, ROUND(SUM(amount), 2) AS toplam FROM cash_entries GROUP BY kind ORDER BY kind");
      out.kunye = read(file(), "SELECT src_table AS t, src_id AS id, field AS f, COUNT(*) AS n FROM archive_refs GROUP BY 1, 2, 3 ORDER BY 1, 2, 3");
      return out;
    };
    const once = await hal();
    const { job } = await ac2();
    await gecer(job, "Y18");
    assert.deepEqual(await hal(), once);
    await ikizle("Y1", Y1);
  });
});
