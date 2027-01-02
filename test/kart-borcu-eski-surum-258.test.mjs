// 2.5.8 (S-258-81 = A) — 2.5.7'nin GERÇEK koduyla açılmış Mevcut Borç kartları: programın ilk açılışında her kartın borcu bir kez bulunup kartın açılış izine yazılır; fatura sonradan büyüse, karttan
// önceki ödeme silinse de kart o borcun kartı kalır, eski borç kendi vadesiyle durur. Güncellemeden önce tutarı değişmiş kartın borcu bilinemez: boş yazılır, 2.5.7'deki sayı sürer.
// Borç, 2.5.7'de silinmiş kart Silinenler'den dönünce ve Devri Yenile oturumunun dosyası açılınca da yazılır.
// DERS 59: borcu yazmayan kod "Büyür", "Ödeme Silinir" ve "Yeni Yılda"da Gecikmiş Borç'u 0 verir; en yeni borcu kartın borcu sayan kod "İki Borç Bir Kartta"nın izini dolu yazar.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { dosyaAc, islemler, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { devret, sorgu } from "./fixtures/ikiz-255-ortak.mjs";
import { CURRENT, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

const ESKI = "v2.5.7";
const satir = tutar => [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }];

describe("2.5.7 ile açılmış taksit kartının borcu ilk açılışta yazılır (S-258-81)", { concurrency: false, skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const acilan = [];
  after(async () => { for (const o of acilan) { await o.D?.close().catch(() => {}); removeTestDir(o.yer.root); } });
  /** 2.5.7 ile açılmış bir şirket: her cariye bir eski (eskiler'de yoksa 100'lük; vade 2 Ekim) ve bir yeni fatura. */
  async function ofis(yeniler, vade, eskiler = {}) {
    const o = { yer: klasor(), C: {}, F: {}, K: {} };
    acilan.push(o);
    o.ac = async (gun, surum = CURRENT) => { await o.D?.close(); o.D = await dosyaAc(gun, { yer: o.yer, surum }); if (o.sirket) o.p = islemler(o.D.srv.app, o.D.api, { adres: url => at(url, o.sirket) }); };
    o.gecikmis = async () => Object.fromEntries(await Promise.all(Object.entries(o.C).map(async ([ad, id]) => [ad, Number((await o.p.oku(`accounts/${id}`)).totals.overdueDebt)])));
    /** Kart → açılış izinde yazılı borcu (alan yoksa null). */
    o.izler = async () => {
      await o.p.oku("accounts"); // şirketin dosyası ilk istekte açılır
      const dosya = liveOf({ server: { app: o.D.srv.app }, api: o.D.api }, o.sirket);
      return Object.fromEntries(Object.entries(o.K).map(([ad, id]) => [ad, JSON.parse(sorgu(dosya, "SELECT payload_json AS j FROM audit_events WHERE type = 'plan.created' AND entity_id = ?", id)[0].j).coverDebt ?? null]));
    };
    o.kart = async (ad, gun, taksitler) => {
      o.K[ad] = (await o.p.yaz("kart", "plans", { name: ad, registeredOn: gun, total: String(taksitler.reduce((sum, row) => sum + row[1], 0)), accountId: o.C[ad], mode: "manual", coversBalance: true })).id;
      for (const [dueDate, amount] of taksitler) await o.p.yaz("taksit", `plans/${o.K[ad]}/items`, { dueDate, amount: String(amount) });
    };
    o.buyut = async (id, tutar) => {
      const d = await o.p.oku(`invoices/${id}`);
      await o.p.yaz("düzenle", `invoices/${id}/edit`, { kind: d.kind, accountId: d.accountId, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: satir(tutar), payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: d.dueDate }, force: true, cashForce: true });
    };
    o.iade = async (id, tutar, gun) => {
      const d = await o.p.oku(`invoices/${id}`);
      await o.p.yaz("iade", "invoices", { kind: "sale_return", accountId: d.accountId, originalId: id, issueDate: gun, lines: [{ originLineId: d.lines[0].id, name: "Hizmet", qty: tutar / d.lines[0].unitPrice, unitPrice: d.lines[0].unitPrice, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
    };
    o.ode = async (ad, gun, invoiceId) => { o.odeme = (await o.p.yaz("bağlı ödeme", `accounts/${o.C[ad]}/entries`, { kind: "in", amount: "100", date: gun, method: "cash", note: "peşinat", invoiceId, similarOk: true })).entryId; };
    o.odemeSil = ad => o.p.yaz("ödeme sil", `accounts/${o.C[ad]}/entries/${o.odeme}?cashForce=1`, undefined, "del");
    await o.ac("2026-09-01", ESKI);
    o.sirket = (await o.D.ok("şirket", o.D.api.post("/api/companies", { name: "Örnek Servis", select: false }))).company.id;
    o.p = islemler(o.D.srv.app, o.D.api, { adres: url => at(url, o.sirket) });
    for (const ad of Object.keys(yeniler)) { o.C[ad] = await o.p.cari(ad); await o.p.fatura(o.C[ad], "2026-09-01", { lines: satir(eskiler[ad] || 100), vade: "2026-10-02" }); }
    o.D.gun("2026-09-10");
    for (const [ad, tutar] of Object.entries(yeniler)) o.F[ad] = await o.p.fatura(o.C[ad], "2026-09-10", { lines: satir(tutar), vade });
    return o;
  }

  it("devredilmemiş dosya: borç ilk açılışta yazılır, hiçbir sayı değişmez; sonra fatura büyür, önceki ödeme silinir, eski 100 gecikmiş kalır", async () => {
    const o = await ofis({ Büyür: 600, "Ödeme Silinir": 700, "Önceden Büyümüş": 600, "İki Borç Bir Kartta": 600, "Sonraki İş Küçüldü": 600 }, "2026-11-01");
    await o.ode("Ödeme Silinir", "2026-09-10", o.F["Ödeme Silinir"]);
    o.D.gun("2026-09-11");
    for (const ad of ["Büyür", "Ödeme Silinir", "Önceden Büyümüş", "Sonraki İş Küçüldü"]) await o.kart(ad, "2026-09-11", [["2026-11-01", 300], ["2027-02-01", 300]]);
    await o.kart("İki Borç Bir Kartta", "2026-09-11", [["2026-11-01", 350], ["2027-02-01", 350]]);
    o.D.gun("2026-09-20");
    await o.buyut(o.F["Önceden Büyümüş"], 700);
    await o.buyut(await o.p.fatura(o.C["Sonraki İş Küçüldü"], "2026-09-20", { lines: satir(500), vade: "2027-01-08" }), 400); // karttan sonraki fatura kartın borcunu bilinmez yapmaz
    await o.ac("2026-10-26");
    const izler = await o.izler();
    assert.deepEqual(izler, { Büyür: o.F["Büyür"], "Ödeme Silinir": o.F["Ödeme Silinir"], "Önceden Büyümüş": "", "İki Borç Bir Kartta": "", "Sonraki İş Küçüldü": o.F["Sonraki İş Küçüldü"] });
    const sayilar = { Büyür: 100, "Ödeme Silinir": 100, "Önceden Büyümüş": 0, "İki Borç Bir Kartta": 0, "Sonraki İş Küçüldü": 100 };
    assert.deepEqual(await o.gecikmis(), sayilar);
    await o.buyut(o.F["Büyür"], 700);
    await o.odemeSil("Ödeme Silinir");
    assert.deepEqual(await o.gecikmis(), sayilar);
    await o.ac("2026-11-25");
    assert.deepEqual([await o.izler(), await o.gecikmis()], [izler, { Büyür: 500, "Ödeme Silinir": 500, "Önceden Büyümüş": 500, "İki Borç Bir Kartta": 350, "Sonraki İş Küçüldü": 400 }]);
  });
  it("2.5.7'de silinmiş kart Silinenler'den dönünce borcu yazılır: sonra fatura büyür, eski 100 gecikmiş kalır", async () => {
    const o = await ofis({ Dönen: 600 }, "2026-11-01");
    o.D.gun("2026-09-11");
    await o.kart("Dönen", "2026-09-11", [["2026-11-01", 300], ["2027-02-01", 300]]);
    await o.p.yaz("kart sil", `plans/${o.K["Dönen"]}`, undefined, "del");
    await o.ac("2026-10-26");
    assert.deepEqual(await o.izler(), { Dönen: null });
    const cop = at("/api/admin/trash", o.sirket);
    const { id } = (await o.D.ok("Silinenler", o.D.api.get(cop))).find(row => row.id.endsWith(`:${o.K["Dönen"]}`) || row.ref === o.K["Dönen"]);
    await o.D.ok("geri yükle", o.D.api.post(at("/api/admin/trash/restore", o.sirket), { id, cashForce: true }));
    assert.deepEqual([await o.izler(), await o.gecikmis()], [{ Dönen: o.F["Dönen"] }, { Dönen: 100 }]);
    await o.buyut(o.F["Dönen"], 700);
    assert.deepEqual(await o.gecikmis(), { Dönen: 100 });
  });
  it("yıl 2.5.7 ile devredilmiş; fatura Devri Yenile oturumunda büyür: eski 100 gecikmiş (devredilmemiş dosyadaki gibi)", async () => {
    const o = await ofis({ Oturumda: 600 }, "2027-03-01");
    o.D.gun("2026-09-11");
    await o.kart("Oturumda", "2026-09-11", [["2027-03-01", 300], ["2027-04-01", 300]]);
    o.D.gun("2027-01-05");
    await devret(o.D.api, o.sirket);
    await o.ac("2027-01-10");
    assert.deepEqual(await o.gecikmis(), { Oturumda: 0 }); // S-258-105 = A: payı 2.5.7 devirde yazmıştır, Devri Yenile'ye kadar böyle kalır
    const job = await yenileBaslat(o.D.api, o.sirket);
    const yeniYil = o.p;
    o.p = islemler(o.D.srv.app, o.D.api, { adres: url => oturum(url, o.sirket, job) });
    await o.D.ok("kilit", o.D.api.put(oturum("/api/admin/period-lock", o.sirket, job), { lockedUntil: "", force: true }));
    await o.buyut(o.F["Oturumda"], 700);
    await bitir(o.D.api, job);
    o.p = yeniYil;
    assert.deepEqual(await o.gecikmis(), { Oturumda: 100 });
  });
  // Sekizinci bağımsız kontrol: kart borcunu bilip iadeyi bilmeyince 700'lük kartın müşterisinde Gecikmiş Borç ilk açılışta 300 fazla görünüyordu; iki karttan yalnız biri bilinince öbürünün payı karışıyordu.
  it("kartın faturasından güncellemeden önce iade yazılmış ya da fatura düşürülmüş: o müşterinin bütün eski kartları boş yazılır, 2.5.7'nin sayısı sürer", async () => {
    const o = await ofis({ "Tek Kart": 1200, "İki Kart": 900, "İki Kart, Düzenle": 900, Dokunulmamış: 1200 }, "2026-11-20");
    o.D.gun("2026-10-02");
    const iki = ["İki Kart", "İki Kart, Düzenle"];
    const F2 = {};
    for (const ad of iki) F2[ad] = await o.p.fatura(o.C[ad], "2026-10-02", { lines: satir(600), vade: "2026-11-09" });
    o.D.gun("2026-10-11");
    for (const ad of ["Tek Kart", "Dokunulmamış"]) await o.kart(ad, "2026-10-11", [["2026-11-11", 400], ["2026-12-11", 400], ["2027-01-11", 400]]);
    const ilk = {};
    for (const ad of iki) { await o.kart(ad, "2026-10-11", [["2026-11-05", 300], ["2026-12-05", 300], ["2027-01-05", 300]]); ilk[ad] = o.K[ad]; }
    o.D.gun("2026-10-12");
    for (const ad of iki) { await o.kart(ad, "2026-10-12", [["2026-12-11", 300], ["2027-01-11", 300]]); o.K[`${ad} (ilk)`] = ilk[ad]; }
    o.D.gun("2026-10-20");
    await o.iade(o.F["Tek Kart"], 300, "2026-10-20");
    await o.iade(F2["İki Kart"], 150, "2026-10-20");
    await o.buyut(F2["İki Kart, Düzenle"], 400);
    const gunler = ["2026-10-26", "2026-11-25", "2026-12-20", "2027-01-20"];
    const oku = async () => { const sonuc = {}; for (const gun of gunler) { o.D.gun(gun); sonuc[gun] = await o.gecikmis(); } return sonuc; };
    await o.ac("2026-10-26", ESKI);
    const once = await oku();
    assert.deepEqual([once["2026-11-25"]["Tek Kart"], once["2026-11-25"].Dokunulmamış], [200, 500], "2.5.7'nin sayısı");
    await o.ac("2026-10-26");
    const izler = await o.izler();
    once["2026-10-26"].Dokunulmamış = 100; // S-258-81 = A: kartı başka işin olan müşteride vadesi 2 Ekim'de geçmiş eski 100 görünür
    assert.deepEqual(await oku(), once, "öbürlerinde her gün 2.5.7'deki Gecikmiş Borç");
    for (const [ad, iz] of Object.entries(izler)) assert.equal(iz, ad === "Dokunulmamış" ? o.F[ad] : "", ad);
  });

  // Dokuzuncu bağımsız kontrol: değişiklik yalnız kartın kendi tutarından ya da bulunan borcunun iadesinden okununca iki kartlı müşteride kartlardan biri borcunu biliyor, öbürü bilmiyordu (Gecikmiş Borç 300 fazla).
  it("iki kartlı müşteride kart açıldıktan sonra bir fatura düşürülmüş, tamamı iade edilmiş ya da eşit tutarlı borcu olanın malı geri gelmişse 2.5.7'nin sayısı sürer", async () => {
    const o = await ofis({ Düşürülmüş: 900, "Tam İade": 900, "Eşit Borç": 300 }, "2026-12-15", { Düşürülmüş: 600, "Tam İade": 600, "Eşit Borç": 300 });
    const ikinci = { Düşürülmüş: 300, "Tam İade": 300, "Eşit Borç": 600 };
    const F2 = {};
    const ilk = {};
    const ilkKart = async (gun, ad, tutar) => { o.D.gun(gun); await o.kart(ad, gun, ["2026-11-05", "2026-12-05", "2027-01-05"].map(vade => [vade, tutar / 3])); ilk[ad] = o.K[ad]; };
    await ilkKart("2026-09-11", "Düşürülmüş", 900);
    await ilkKart("2026-09-11", "Tam İade", 900);
    o.D.gun("2026-09-12");
    for (const [ad, tutar] of Object.entries(ikinci)) F2[ad] = await o.p.fatura(o.C[ad], "2026-09-12", { lines: satir(tutar), vade: "2027-01-08" });
    await ilkKart("2026-09-13", "Eşit Borç", 300); // iki iş de kartlardan önce: eski 300 ile yeni 300 ayırt edilemez
    o.D.gun("2026-09-14");
    for (const [ad, tutar] of Object.entries(ikinci)) { await o.kart(ad, "2026-09-14", ["2026-11-11", "2026-12-11"].map(gun => [gun, tutar / 2])); o.K[`${ad} (ilk)`] = ilk[ad]; }
    o.D.gun("2026-10-20");
    await o.buyut(F2["Düşürülmüş"], 220);
    await o.iade(F2["Tam İade"], 300, "2026-10-20");
    await o.iade(F2["Eşit Borç"], 200, "2026-10-20");
    const gunler = ["2026-10-26", "2026-11-15", "2026-11-25", "2026-12-20", "2027-01-20"];
    const oku = async () => { const sonuc = {}; for (const gun of gunler) { o.D.gun(gun); sonuc[gun] = await o.gecikmis(); } return sonuc; };
    await o.ac("2026-10-26", ESKI);
    const once = await oku();
    assert.deepEqual([once["2026-11-15"], once["2026-11-25"]["Eşit Borç"]], [{ Düşürülmüş: 450, "Tam İade": 450, "Eşit Borç": 400 }, 400], "2.5.7'nin sayısı");
    await o.ac("2026-10-26");
    assert.deepEqual(await oku(), once);
  });

  it("yıl sonu 2.5.7 ile devredilmiş dosya: yeni yılda devreden faturaya açılan kartın borcu yazılır; devirle gelen kart aranmaz", async () => {
    const o = await ofis({ "Yeni Yılda": 700, Devreden: 600 }, "2027-03-01");
    o.D.gun("2026-09-11");
    await o.kart("Devreden", "2026-09-11", [["2026-11-01", 300], ["2027-02-01", 300]]);
    o.D.gun("2027-01-05");
    await devret(o.D.api, o.sirket);
    o.D.gun("2027-01-08");
    await o.ode("Yeni Yılda", "2027-01-08", (await o.p.oku(`invoices?tab=all&status=issued&pay=open&side=sale&account=${o.C["Yeni Yılda"]}&limit=200`)).devirKalemleri.find(row => Number(row.remaining ?? row.open) === 700).id);
    o.D.gun("2027-01-10");
    await o.kart("Yeni Yılda", "2027-01-10", [["2027-03-01", 300], ["2027-04-01", 300]]);
    await o.ac("2027-01-12");
    assert.deepEqual(await o.izler(), { "Yeni Yılda": o.F["Yeni Yılda"], Devreden: null });
    // S-258-105 = A: devreden kartın payını 2.5.7 devirde yazmıştır (eski 100 kartın içinde); Devri Yenile'ye kadar böyle kalır.
    assert.deepEqual(await o.gecikmis(), { "Yeni Yılda": 100, Devreden: 300 });
    await o.odemeSil("Yeni Yılda");
    o.D.gun("2027-01-20");
    assert.deepEqual(await o.gecikmis(), { "Yeni Yılda": 100, Devreden: 300 });
  });
});
