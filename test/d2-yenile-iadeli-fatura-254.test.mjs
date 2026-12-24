// 2.5.4 (S-KD3-3 = a, KULLANICI: devirli = devirsiz): önceki yılın faturasına yeni yılda iade kesilmişse Devri Yenile'nin düzeltme oturumunda o fatura iptal edilemez, düzenlenemez, miktarından çok
// iade edilemez — oturum yeni yılı göremez, Bitir nedenini yazıp durur. Devirsiz dosya bu üç işi zaten reddeder. Sığan iade, dokunulmamış fatura ve iptal edilmiş iade durdurmaz.
// Eski davranış: Bitir ya sessizce geçiyordu (cari −300 / −100: iade karşılıksız) ya da 'Aynı Kayıt İki Yerde Değişti' gibi yanlış nedenle duruyordu.
// KÂHİN (ders 5): devirsiz ikiz (aynı kurulumun kök şirketi) aynı adımlarla — ret kodları ve bakiyeler; sayılar ayrıca elle.
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: yalnız açık kaleme bağlı iadeye bakan: taksitli, kapalı; yalnız satışa bakan: alış; faturanın toplam adedine bakan: iki satırlı; Ocak iadesini iki
//   dosyada da sayan: Ocak iadesi; iptal edilmiş iadeyi sayan: iptalli; onun ya da silinmiş çekin BAĞINI sayan (ölü bağ): beş türün ölü bağ hücresi, silinmiş çek; geri yüklenen kaydın bağını yalnız bu yılın faturalarında arayan
//   ("silindiği için"): silinenCek, silinenTahsilat; kalemin durup durmadığına bakmayan: tasinanCek, tasinanTahsilat; yeni yılda iadesi olan her faturada duran: sığan iade, dokunulmamış; çeki iki kez yazan: çek hücreleri; tabanda da tutmayan
//   miktarda duran: 2.5.3'ün dosyası.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, afterEach, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { K, takas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { acik, islemler, kurus, saat } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [FATURA, OCAK_IADESI, DEVIR, YENI_IADE] = ["2026-12-01", "2027-01-03", "2027-01-05", "2027-01-08"];
const IADE_GUNU = "08.01.2027";
const vadeli = { cash: [], rest: "installments", installments: { count: 2, firstDue: "2027-01-15", everyMonths: 1 } };
const tur = (odeme, ek = {}) => ({ odeme, ek, kind: "sale", ...ek });
/** 10 × 100 TL fatura. sonuc: 3 + 7 iadeden sonraki bakiye (elle). */
const TURLER = {
  taksitli: tur(vadeli, { sonuc: 0 }),
  acik: tur(acik, { vade: "2027-01-15", sonuc: 0 }),
  borcKarti: tur(acik, { vade: FATURA, kart: true, sonuc: 0 }),
  kapali: tur(acik, { vade: "2027-01-15", tahsil: 1000, sonuc: -1000 }),
  alis: tur(acik, { vade: "2027-01-15", kind: "purchase", sonuc: 0 }),
};
const ISLER = ["iptal", "duzenle", "fazla", "sigan"];
const bos = { cash: [], cheques: [], endorse: [] };

function dosya(api, company, adres) {
  const p = islemler(api, company, adres);
  const satir = (qty, ek = {}) => ({ name: "Hizmet", qty, unitPrice: 100, discountRate: 0, vatRate: 0, ...ek });
  const govde = (h, qty) => ({ kind: h.f.kind, accountId: h.C, issueDate: FATURA, ...(h.f.kind === "purchase" ? { number: h.f.no } : {}), lines: [satir(qty)], payment: { ...bos, ...h.odeme, ...(h.vade ? { dueDate: h.vade } : {}) }, force: true, cashForce: true });
  return {
    ...p,
    bakiye: async C => kurus((await p.ok("cari", api.get(p.w(`accounts/${C}`)))).totals.balance) / 100,
    kes: async h => {
      const { id } = await p.ok("fatura", api.post(p.w("invoices"), govde(h, 10)));
      const { lines, number } = await p.ok("fatura oku", api.get(p.w(`invoices/${id}`)));
      return { ...h.f, id, no: number, line: lines[0].id };
    },
    duzenle: (h, qty) => api.post(p.w(`invoices/${h.f.id}/edit`), govde(h, qty)),
    iptalEt: h => api.post(p.w(`invoices/${h.f.id}/cancel`), { reason: "yanlış belge", force: true, cashForce: true, stockForce: true }),
    iadeEt: (h, qty, issueDate = K) => api.post(p.w("invoices"), { kind: `${h.f.kind}_return`, accountId: h.C, originalId: h.f.arsiv || h.f.id, issueDate, lines: [satir(qty, { originLineId: h.f.line })], payment: { ...bos, ...acik }, force: true, cashForce: true }),
    cek: (h, amount, ek = {}) => p.ok("karta çek", api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: h.C, planId: h.plan, amount: String(amount), issueDate: YENI_IADE, dueDate: "2027-02-20", serialNo: `CEK-${amount}`, bank: "Ziraat", ...ek })),
  };
}
async function kur(p, ad, t) {
  const C = await p.cari(ad, t.kind === "purchase" ? "supplier" : "customer");
  const f = await p.kes({ C, f: { kind: t.kind, no: `ALIS ${ad}` }, odeme: t.odeme, vade: t.vade });
  if (t.kart) await p.borcKarti(C, "2026-12-02", 1000, 2, "2027-01-15");
  if (t.tahsil) await p.kayit(C, "in", t.tahsil, "2026-12-03");
  const plan = (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).plans[0]?.id || "";
  return { C, f, plan, odeme: t.odeme, vade: t.vade || "" };
}

describe("2.5.4 — Devri Yenile: yeni yılda iadesi olan önceki yıl faturası", { concurrency: false }, () => {
  let side, company, saatim, p, kok;
  /** h[iş][tür]: devirli dosyanın faturaları; ikiz[iş][tür]: devirsiz dosyanınkiler. */
  const h = {};
  const ikiz = {};
  let acikIs = null;
  before(async () => {
    saatim = saat("2027-01-04");
    side = await boot({ now: saatim.now });
    company = (await islemler(side.api, "").ok("şirket", side.api.post("/api/companies", { name: "İadeli Şirket" }))).company.id;
    p = dosya(side.api, company);
    kok = dosya(side.api, "sirket-001");
    for (const is of ISLER) for (const [ad, t] of Object.entries(TURLER)) {
      (h[is] ||= {})[ad] = await kur(p, `${is} ${ad}`, t);
      (ikiz[is] ||= {})[ad] = await kur(kok, `${is} ${ad}`, t);
    }
    for (const ad of ["yol", "iptalli", "ocakIadesi", "dokunulmamis", "cek", "cekTaksit"]) h[ad] = await kur(p, ad, TURLER.taksitli);
    for (const [ad, t] of Object.entries(TURLER)) {
      (h.olu ||= {})[ad] = await kur(p, `olu ${ad}`, t);
      (ikiz.olu ||= {})[ad] = await kur(kok, `olu ${ad}`, t);
    }
    for (const ad of ["karma", "silinenCek", "silinenTahsilat", "tasinanCek", "tasinanTahsilat", "duranCek"]) h[ad] = await kur(p, ad, TURLER.acik);
    h.alici = { C: await p.cari("alıcı") };
    h.komsu = await kur(p, "komsu", TURLER.acik);
    // İki satırlı fatura: Masa 10 × 100 + Sandalye 5 × 40.
    const satirlar = [["Masa", 10, 100], ["Sandalye", 5, 40]].map(([name, qty, unitPrice]) => ({ name, qty, unitPrice, discountRate: 0, vatRate: 0 }));
    const C = await p.cari("iki satırlı");
    const { id } = await p.ok("iki satırlı", p.api.post(p.w("invoices"), { kind: "sale", accountId: C, issueDate: FATURA, lines: satirlar, payment: { ...bos, ...acik, dueDate: "2027-01-15" }, force: true, cashForce: true }));
    h.ikiSatir = { C, id, lines: (await p.ok("oku", p.api.get(p.w(`invoices/${id}`)))).lines };
    await p.ok("Ocak iadesi", p.iadeEt(h.ocakIadesi, 3, OCAK_IADESI));
    saatim.gun(DEVIR);
    const { job } = await takas(side.api, { company });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 900));
    saatim.gun(YENI_IADE);
    const hepsi = [...ISLER.flatMap(is => Object.values(h[is])), ...Object.values(h.olu), h.yol, h.iptalli, h.dokunulmamis, h.karma];
    for (const x of hepsi) x.iade = (await p.ok("yeni yıl iadesi", p.iadeEt({ ...x, f: { ...x.f, arsiv: `arsiv:2026:${x.f.id}` } }, 3, YENI_IADE))).id;
    for (const x of [...ISLER, "olu"].flatMap(is => Object.values(ikiz[is]))) x.iade = (await kok.ok("ikizde iade", kok.iadeEt(x, 3, YENI_IADE))).id;
    for (const qty of [3, 2]) await p.ok("Masa iadesi", ikiSatirIade(p, qty, 0, YENI_IADE, true));
    for (const x of [h.iptalli, ...Object.values(h.olu)]) await p.iptal(x.iade);
    for (const x of Object.values(ikiz.olu)) await kok.iptal(x.iade);
    const kaleme = x => ({ planId: "", invoiceId: `devir-2026-kalem-inv:${x.f.id}` });
    for (const [x, tutar] of [[h.silinenCek, 400], [h.tasinanCek, 350]]) await p.ok("çeki sil", p.api.del(p.w(`cheques/${(await p.cek(x, tutar, kaleme(x))).id}`)));
    for (const x of [h.silinenTahsilat, h.tasinanTahsilat]) {
      const cari = `accounts/${x.C}/entries`;
      const { entryId } = await p.ok("tahsilat", p.api.post(p.w(cari), { kind: "in", amount: 400, method: "bank", date: YENI_IADE, similarOk: true, ...kaleme(x) }));
      await p.ok("tahsilatı sil", p.api.del(p.w(`${cari}/${entryId}`)));
    }
    await p.cek(h.duranCek, 600, kaleme(h.duranCek));
    await p.kayit(h.karma.C, "in", 200, YENI_IADE, { invoiceId: `devir-2026-kalem-inv:${h.karma.f.id}` });
    await p.cek(h.cek, 300);
    const { items } = await p.ok("kart", p.api.get(p.w(`plans/${h.cekTaksit.plan}`)));
    await p.cek(h.cekTaksit, 50, { itemId: items[0].id });
  }, { timeout: 600_000 });
  after(async () => {
    await side?.server.app.close().catch(() => {});
    if (side) removeTestDir(side.server.root);
  });
  afterEach(async () => {
    if (acikIs) await side.api.post(`/api/admin/devir/yenile/${acikIs.id}/vazgec`, {});
    acikIs = null;
  });

  const ikiSatirIade = (q, qty, sira, issueDate, arsiv = false) => {
    const { C, id, lines } = h.ikiSatir;
    const { id: originLineId, name, unitPrice } = lines[sira];
    return q.api.post(q.w("invoices"), { kind: "sale_return", accountId: C, originalId: arsiv ? `arsiv:2026:${id}` : id, issueDate, lines: [{ originLineId, name, qty, unitPrice, discountRate: 0, vatRate: 0 }], payment: { ...bos, ...acik }, force: true, cashForce: true });
  };
  const ac = async () => {
    const job = (acikIs = await yenileBaslat(side.api, company));
    return { job, o: dosya(side.api, company, url => oturum(url, company, job)) };
  };
  const gecer = async (job, ad) => {
    const done = await bitir(side.api, job);
    assert.equal(done.state, "done", `${ad}: Bitir durdu — ${JSON.stringify((done.nedenler || []).map(row => row.metin)).slice(0, 1500)}`);
    acikIs = null;
    await p.mutabakat(ad);
  };
  const durur = async (job, ad, kodlar) => {
    const done = await bitir(side.api, job);
    assert.equal(done.state, "oturum", `${ad}: durmalıydı (${done.state})`);
    assert.deepEqual(done.nedenler.map(row => row.kod), kodlar.map(kod => `yenile:${kod}`), JSON.stringify(done.nedenler.map(row => row.metin)).slice(0, 1500));
    for (const row of done.nedenler) assert.deepEqual(iletiDenetimi(row), [], row.metin);
    assert.equal(done.canli.ayni, true, `${ad}: canlı dosya değişmedi`);
    return done.nedenler;
  };
  const bakiyeler = async (q, grup) => Object.fromEntries(await Promise.all(Object.entries(grup).map(async ([ad, x]) => [ad, await q.bakiye(x.C)])));
  const ONCE = { taksitli: 700, acik: 700, borcKarti: 700, kapali: -300, alis: -700 };
  const SONRA = Object.fromEntries(Object.entries(TURLER).map(([ad, t]) => [ad, t.sonuc]));
  const ret = async (promise, status, code) => {
    const res = await promise;
    assert.deepEqual([res.status, res.data.code], [status, code], JSON.stringify(res.data).slice(0, 300));
  };

  it("devirsiz ikiz: iadesi olan fatura iptal edilmez, düzenlenmez, miktarından çok iade edilmez; kalan 7 adet iade edilir", async () => {
    for (const x of Object.values(ikiz.iptal)) await ret(kok.iptalEt(x), 409, "invoice-has-returns");
    for (const x of Object.values(ikiz.duzenle)) await ret(kok.duzenle(x, 5), 409, "invoice-locked");
    for (const x of Object.values(ikiz.fazla)) await ret(kok.iadeEt(x, 8), 400, "return-exceeds");
    for (const x of Object.values(ikiz.sigan)) await kok.ok("sığan iade", kok.iadeEt(x, 7));
    for (const is of ISLER) assert.deepEqual(await bakiyeler(kok, ikiz[is]), is === "sigan" ? SONRA : ONCE, is);
  });
  for (const [is, desen, yap] of [
    ["iptal", "düzeltme oturumunda iptal edilmiş, ama bu faturanın yeni yılda iadesi var", (o, x) => o.iptalEt(x)],
    ["duzenle", "düzeltme oturumunda düzenlenmiş, ama bu faturanın yeni yılda iadesi var", (o, x) => o.duzenle(x, 5)],
  ]) {
    it(`${is}: beş fatura türünde de Bitir durur; ileti faturayı, cariyi ve yeni yıldaki iadeyi yazar; canlı bakiyeler aynı`, async () => {
      const { job, o } = await ac();
      for (const [ad, x] of Object.entries(h[is])) await o.ok(ad, yap(o, x));
      const [ileti] = await durur(job, is, ["iadeli-fatura"]);
      for (const [ad, x] of Object.entries(h[is])) assert.ok(ileti.neOldu.includes(`01.12.2026 tarihli ${x.f.no} numaralı fatura (cari “${is} ${ad}”) ${desen}: ${IADE_GUNU} tarihli `), `${ad}: ${ileti.neOldu}`);
      assert.match(ileti.neOldu, /iade \(3 Adet “Hizmet”\)/);
      assert.match(ileti.neYapmali.join(" "), /oturumu Vazgeç ile kapatın.*yeni yıldaki iadeyi iptal edin; yenileme bitince iadeyi yeniden girin/);
      assert.deepEqual(await bakiyeler(p, h[is]), ONCE);
    });
  }
  it("fazla: oturumda 8 iade (yeni yıldaki 3 ile 11 > 10) → durur, üç miktarı yazar; iadeler oturumda iptal edilince Bitir geçer, hiçbir sayı değişmez", async () => {
    const { job, o } = await ac();
    const iadeler = [];
    for (const x of Object.values(h.fazla)) iadeler.push((await o.ok("fazla iade", o.iadeEt(x, 8))).id);
    const [ileti] = await durur(job, "fazla", ["iadeli-fatura"]);
    for (const [ad, x] of Object.entries(h.fazla)) {
      assert.ok(ileti.neOldu.includes(`${x.f.no} numaralı fatura (cari “fazla ${ad}”): “Hizmet” faturada 10 Adet, önceki yılda iade edilen 8 Adet (oturumda girdikleriniz dahil), yeni yılda iade edilen 3 Adet — iadelerin toplamı faturayı aşıyor: ${IADE_GUNU} tarihli `), `${ad}: ${ileti.neOldu}`);
    }
    for (const id of iadeler) await o.iptal(id);
    await gecer(job, "fazla geri alındı");
    assert.deepEqual(await bakiyeler(p, h.fazla), ONCE);
  });
  it("sığan: oturumda 7 iade → Bitir geçer; bakiyeler devirsiz ikizle ve elle sayıyla aynı", async () => {
    const { job, o } = await ac();
    for (const x of Object.values(h.sigan)) await o.ok("sığan iade", o.iadeEt(x, 7));
    await gecer(job, "sığan");
    assert.deepEqual(await bakiyeler(p, h.sigan), SONRA);
  });
  it("iki satırlı fatura, yeni yılda iki iade (Masa 3 + 2): oturumda Masa 6 → durur, yalnız Masa'yı ve iki iadeyi yazar; Masa 5 + Sandalye 5 → geçer, bakiye 0", async () => {
    const { job, o } = await ac();
    const fazla = await o.ok("Masa 6", ikiSatirIade(o, 6, 0, K));
    const [ileti] = await durur(job, "iki satırlı", ["iadeli-fatura"]);
    assert.match(ileti.neOldu, /“Masa” faturada 10 Adet, önceki yılda iade edilen 6 Adet \(oturumda girdikleriniz dahil\), yeni yılda iade edilen 5 Adet — .*iade \(3 Adet “Masa”\) ve 08\.01\.2027 tarihli .*iade \(2 Adet “Masa”\)/);
    assert.doesNotMatch(ileti.neOldu, /Sandalye/);
    await o.iptal(fazla.id);
    await o.ok("Masa 5", ikiSatirIade(o, 5, 0, K));
    await o.ok("Sandalye 5", ikiSatirIade(o, 5, 1, K));
    await gecer(job, "iki satırlı");
    assert.equal(await p.bakiye(h.ikiSatir.C), 0);
  });
  it("durdurmayanlar bir oturumda: devirden önce yazılmış Ocak iadesi (3) + 7 iade; iadesi yeni yılda iptal edilmiş faturanın düzenlenmesi; dokunulmamış fatura + başka carinin düzeltmesi", async () => {
    const { job, o } = await ac();
    await ret(o.iadeEt(h.ocakIadesi, 8), 400, "return-exceeds");
    await o.ok("Ocak iadesinin üstüne 7", o.iadeEt(h.ocakIadesi, 7));
    await o.ok("iptalli faturayı düzenle", o.duzenle(h.iptalli, 5));
    await o.ok("komşu faturayı düzenle", o.duzenle(h.komsu, 8));
    await o.karttan(h.dokunulmamis.C, 100, K);
    await gecer(job, "durdurmayanlar");
    assert.deepEqual(await bakiyeler(p, { ocakIadesi: h.ocakIadesi, iptalli: h.iptalli, komsu: h.komsu, dokunulmamis: h.dokunulmamis }), { ocakIadesi: 0, iptalli: 500, komsu: 800, dokunulmamis: 600 });
    const kunye = read(liveOf(side, company), "SELECT archive_id AS id FROM archive_refs WHERE src_table = 'invoices' AND src_id = ? AND field = 'original_id'", h.dokunulmamis.iade);
    assert.deepEqual(kunye, [{ id: h.dokunulmamis.f.id }], "iadenin asıl fatura künyesi duruyor");
  });
  it("geçerliliği kalmamış bağ durdurmaz: yeni yıldaki iadesi iptal edilmiş beş tür fatura ve silinmiş çekin / tahsilatın faturası oturumda iptal edilir ya da başka cariye taşınır → Bitir geçer; bakiyeler devirsiz ikizle ve elle sayıyla aynı; Silinenler'den dönen kayıt bağlanmama nedenini doğru yazar", async () => {
    const { job, o } = await ac();
    for (const x of [...Object.values(h.olu), h.silinenCek, h.silinenTahsilat]) await o.ok("iptal", o.iptalEt(x));
    for (const x of [h.tasinanCek, h.tasinanTahsilat]) await o.ok("başka cariye taşı", o.duzenle({ ...x, C: h.alici.C }, 10));
    await gecer(job, "ölü bağ");
    for (const x of Object.values(ikiz.olu)) await kok.ok("ikizde iptal", kok.iptalEt(x));
    const elle = { taksitli: 0, acik: 0, borcKarti: 0, kapali: -1000, alis: 0 };
    assert.deepEqual(await bakiyeler(kok, ikiz.olu), elle, "ikiz");
    assert.deepEqual(await bakiyeler(p, h.olu), elle, "devirli");
    const besli = async () => Promise.all([h.silinenCek, h.silinenTahsilat, h.tasinanCek, h.tasinanTahsilat, h.alici].map(x => p.bakiye(x.C)));
    assert.deepEqual(await besli(), [0, 0, 0, 0, 2000]);
    // Silinenler'den dönünce neden: önceki yılın faturası bu dosyada satır değildir ama silinmedi. İptal edilen 31.12.2026'da artık açık değildir (kalemi yok); taşınan açıktır (kalemi öbür caride).
    const cop = await p.ok("Silinenler", side.api.get(`/api/admin/trash?hofCompany=${company}`));
    const don = async ara => {
      const kayit = (cop.items || cop.rows || cop).filter(row => JSON.stringify(row).includes(ara));
      assert.equal(kayit.length, 1, ara);
      const res = await side.api.post(`/api/admin/trash/restore?hofCompany=${company}`, { id: kayit[0].id, force: true, cashForce: true });
      assert.equal(res.status, 200, JSON.stringify(res.data));
      return res.data.message;
    };
    const SON = "faturaya bağlanmadı; otomatik kapamaya girer.";
    assert.equal(await don("CEK-400"), `Çek No CEK-400 geri geldi. Kapatacağı fatura 31.12.2026 itibarıyla artık açık olmadığı için ${SON}`);
    assert.equal(await don("silinenTahsilat"), `Cari hareketi geri eklendi. Bağlı olduğu fatura 31.12.2026 itibarıyla artık açık olmadığı için ${SON}`);
    assert.equal(await don("CEK-350"), `Çek No CEK-350 geri geldi. Kapatacağı fatura artık bu evrakla kapatılamadığı için ${SON}`);
    assert.equal(await don("tasinanTahsilat"), `Cari hareketi geri eklendi. Bağlı olduğu fatura artık bu hareketle kapatılamadığı için ${SON}`);
    assert.deepEqual(await besli(), [-400, -400, -350, -400, 2000]);
    await p.mutabakat("geri yüklemeden sonra");
    const iade = await p.ok("iptal edilmiş iadenin sayfası", p.api.get(p.w(`invoices/${h.olu.acik.iade}`)));
    assert.deepEqual([iade.status, iade.originalNumber], ["cancelled", h.olu.acik.f.no]);
  });
  it("duran çekin bağı durdurur; ileti kaydı çek / senet diye yazar, '0,00 TL kayıt' demez", async () => {
    const { job, o } = await ac();
    await o.ok("iptal", o.iptalEt(h.duranCek));
    const [bag] = await durur(job, "duran çek", ["cakisma"]);
    assert.match(bag.neOldu, /duranCek, .* numaralı belge — 08\.01\.2027 tarihli çek \/ senet: bağlı olduğu devir kalemi düzeltmeden sonra kalmıyor \(önceki tutar 1\.000,00 TL\)/);
    assert.equal(await p.bakiye(h.duranCek.C), 400);
  });
  it("iletinin yolu yürünür: durur → Vazgeç → yeni yıldaki iade iptal → yenileme 10'u 5 yapar → iade yeniden girilir: 500 − 300 = 200", async () => {
    const ilk = await ac();
    await ilk.o.ok("düzenle", ilk.o.duzenle(h.yol, 5));
    await durur(ilk.job, "yol", ["iadeli-fatura"]);
    await p.ok("Vazgeç", side.api.post(`/api/admin/devir/yenile/${ilk.job.id}/vazgec`, {}));
    await p.iptal(h.yol.iade);
    const { job, o } = await ac();
    await o.ok("düzenle", o.duzenle(h.yol, 5));
    await gecer(job, "yol");
    assert.equal(await p.bakiye(h.yol.C), 500);
    const { lines } = await p.ok("arşiv faturası", p.api.get(p.w(`invoices/arsiv:2026:${h.yol.f.id}`)));
    await p.ok("iade yeniden", p.iadeEt({ ...h.yol, f: { ...h.yol.f, line: lines[0].id, arsiv: `arsiv:2026:${h.yol.f.id}` } }, 3, YENI_IADE));
    assert.equal(await p.bakiye(h.yol.C), 200);
    await p.mutabakat("yol sonu");
  });
  it("birden çok neden birlikte: iptal edilen faturaya yeni yılda hem 200 tahsilat bağlanmış hem iade kesilmiş → iki ileti; bağın iletisi tahsilatı yazar", async () => {
    const { job, o } = await ac();
    await o.ok("iptal", o.iptalEt(h.karma));
    const [bag, iade] = await durur(job, "karma", ["cakisma", "iadeli-fatura"]);
    assert.match(bag.neOldu, /karma, .* numaralı belge — 08\.01\.2027 tarihli tahsilat 200,00 TL: bağlı olduğu devir kalemi düzeltmeden sonra kalmıyor \(önceki tutar 1\.000,00 TL\)/);
    assert.match(iade.neOldu, /\(cari “karma”\) düzeltme oturumunda iptal edilmiş/);
  });
  it("yeni yılda karta alınan çek iletide BİR kez ve çek olarak yazılır (kaldırılan kart; kalkan taksit)", async () => {
    const { job, o } = await ac();
    await o.ok("iptal", o.iptalEt(h.cek));
    await o.ok("ilk taksiti bitiren iade", o.iadeEt(h.cekTaksit, 5));
    const [ileti] = await durur(job, "çek", ["taksit-tahsilati"]);
    assert.equal(ileti.neOldu.split("300,00 TL").length - 1, 1, ileti.neOldu);
    assert.match(ileti.neOldu, /cari “cek”\) düzeltme oturumunda kaldırılıyor, ama bu karta yeni yılda 08\.01\.2027 günü 300,00 TL çek/);
    assert.match(ileti.neOldu, /cari “cekTaksit”\): 15\.01\.2027 vadeli 500,00 TL taksit düzeltme oturumunda kalkıyor, ama bu taksite yeni yılda 08\.01\.2027 günü 50,00 TL çek/);
  });
});

// 2.5.3'ün Bitir'i fazla iadeyi sessizce geçirir (aşağıda kendi koduyla): o dosyada her yenileme durursa kullanıcı hiçbir düzeltmeyi bitiremez → yalnız daha kötüleşince durur.
const ESKI = "v2.5.3";
describe(`2.5.4 — Devri Yenile: ${ESKI} ile fazla iade edilmiş fatura`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const kok = mkdtempSync(path.join(tmpdir(), "yenile-iadeli-eski-"));
  const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  after(() => removeTestDir(kok));
  it("başka faturanın düzeltmesi geçer; aynı faturaya bir iade daha durdurur", { timeout: 600_000 }, async () => {
    const saatim = saat("2027-01-04");
    const x = {};
    let company = "";
    const yenile = async (api, yap) => {
      const job = await yenileBaslat(api, company);
      await yap(dosya(api, company, url => oturum(url, company, job)));
      return bitir(api, job);
    };
    const eski = await bootVersion(ESKI, { ...dizin, now: saatim.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      const api = await eski.login();
      company = (await api.post("/api/companies", { name: "Eski Yenileme" })).data.company.id;
      const p = dosya(api, company);
      x.fazla = await kur(p, "fazla", TURLER.borcKarti);
      x.komsu = await kur(p, "komsu", TURLER.acik);
      saatim.gun(DEVIR);
      const govde = { company, cutoff: K, option: "borc-alacak" };
      const { id: previewId } = await previewOf(api, govde);
      const is = await waitJob(api, (await p.ok("devir", api.post("/api/admin/devir/uygula", { ...govde, previewId }))).id);
      assert.equal(is.state, "done", JSON.stringify(is.nedenler || is).slice(0, 600));
      saatim.gun(YENI_IADE);
      await p.ok("yeni yıl iadesi", p.iadeEt({ ...x.fazla, f: { ...x.fazla.f, arsiv: `arsiv:2026:${x.fazla.f.id}` } }, 3, YENI_IADE));
      const son = await yenile(api, o => o.ok("8 iade", o.iadeEt(x.fazla, 8)));
      assert.equal(son.state, "done", `ön koşul: ${ESKI} 8 + 3 = 11 iadeyi sessizce geçirir`);
    } finally {
      await eski.close();
    }
    const side = await boot({ ...dizin, now: saatim.now });
    try {
      const p = dosya(side.api, company);
      const ONCE = await p.bakiye(x.fazla.C);
      const gecen = await yenile(side.api, o => o.ok("komşuyu düzenle", o.duzenle(x.komsu, 8)));
      assert.equal(gecen.state, "done", JSON.stringify((gecen.nedenler || []).map(row => row.metin)).slice(0, 900));
      assert.deepEqual([await p.bakiye(x.fazla.C), await p.bakiye(x.komsu.C)], [ONCE, 800]);
      const duran = await yenile(side.api, o => o.ok("1 iade daha", o.iadeEt(x.fazla, 1)));
      assert.deepEqual([duran.state, (duran.nedenler || []).map(row => row.kod)], ["oturum", ["yenile:iadeli-fatura"]]);
      assert.match(duran.nedenler[0].neOldu, /“Hizmet” faturada 10 Adet, önceki yılda iade edilen 9 Adet \(oturumda girdikleriniz dahil\), yeni yılda iade edilen 3 Adet/);
      await p.ok("Vazgeç", side.api.post(`/api/admin/devir/yenile/${duran.id}/vazgec`, {}));
    } finally {
      await side.server.app.close();
    }
  });
});
