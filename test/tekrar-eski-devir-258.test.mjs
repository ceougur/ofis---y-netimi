// 2.5.8 (S-258-98 = A) — yıl sonu devri 2.5.7'nin GERÇEK koduyla yapılmış dosya: tekrar durmuş, ofis aynı işi yeni yılda elle kesip Tekrarla'ya yeniden basmış. 2.5.8'de eskisi çalışmaz (her ay tek
// taslak), program bir kez söyler. Yenisi kurulmamış, adı, aralığı, ürünü ya da açıklaması başka olan iş durmaz; hangisi olduğu belli değilse de durmaz.
// DERS 59: eskiyi hep durduran kod → "Yalnız Kira", "İki Daire", "Dokunulmayan"; yalnız cariye bakan → "Ad Başka", "İki Araç"; fiyata bakan → "Zam"; yalnız son taslağa bakan → "Zam".
// Dar kontrol (01.01.2027): kayıt sayısını iş sayısı sanan → "İki Daire Yeniden", "İki Daire Zincir"; yeni kayıtlardan yalnız açık olanı sayan → "İki Daire Biri Kapalı"; yalnız sayıya bakıp eşleştirmeyen →
// "Depo ve Dükkân", "Araç Açıklamasız"; iptal edilmiş belgeyi atlayan → "Yenisi İptal", "Eskisi İptal", "Eskisi İptal Yeniden"; yıl / ay yazımını tanımayan → "Yıl Ay", "Sayıyla Ay", "Kısa Yıl", "Yalnız Dönem".
import assert from "node:assert/strict";
import { renameSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { dosyaAc, islemler, klasor } from "./fixtures/fatura-255-ortak.mjs";
import { devret, sorgu } from "./fixtures/ikiz-255-ortak.mjs";
import { CURRENT, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { ADMIN_PASSWORD, removeTestDir } from "./helpers.mjs";

const ESKI = "v2.5.7";
const AYAR = "invoice.repeatNotice";
const k = (name, unitPrice, ek = {}) => ({ name, qty: 1, unitPrice, discountRate: 0, vatRate: 0, ...ek });
/** Cari → { eski: 10 Aralık'ın belgeleri, yeni: 2027'de elle kesilenler, beklenen: 10 Mart'taki taslaklar, durur: [kalemler, yenisi sürüyor mu] }. eskiIs / yeniIs: belge başına adımlar — T Tekrarla,
 *  D Tekrarı Durdur, İ iptal edilip aynısı yeniden kesilir (sonraki adımlar yenisinde). */
const ISLER = {
  Zam: { eski: [[k("Kira", 5000)]], yeni: [[k("Kira", 6000)]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Kira"], true]] },
  "Ay Adı": { eski: [[k("Aralık 2026 Kira Bedeli (12/2026)", 5000)]], yeni: [[k("OCAK 2027 KİRA BEDELİ (01/2027)", 6000)]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Aralık 2026 Kira Bedeli (12/2026)"], true]] },
  Açıklama: { eski: [[k("Kira", 5000)]], yeni: [[k("Kira", 6000, { description: "Ocak ödemesi" })]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Kira"], true]] },
  "Yalnız Kira": { eski: [[k("Kira", 5000)], [k("Aidat", 500)]], yeni: [[k("Kira", 6000)]], beklenen: ["01-10 500", "02-10 500", "02-10 6000", "03-10 500", "03-10 6000"], durur: [[["Kira"], true]] },
  "İki Daire": { eski: [[k("Kira Daire 1", 5000)], [k("Kira Daire 2", 7000)]], yeni: [[k("Kira Daire 1", 6000)]], beklenen: ["01-10 7000", "02-10 6000", "02-10 7000", "03-10 6000", "03-10 7000"], durur: [[["Kira Daire 1"], true]] },
  "Aynı Ad Biri": { eski: [[k("Kira", 5000)], [k("Kira", 7000)]], yeni: [[k("Kira", 6000)]], beklenen: ["01-10 5000", "01-10 7000", "02-10 5000", "02-10 6000", "02-10 7000", "03-10 5000", "03-10 6000", "03-10 7000"] },
  "Aynı Ad İkisi": { eski: [[k("Kira", 5000)], [k("Kira", 7000)]], yeni: [[k("Kira", 6000)], [k("Kira", 8000)]], beklenen: ["02-10 6000", "02-10 8000", "03-10 6000", "03-10 8000"], durur: [[["Kira"], true], [["Kira"], true]] },
  "İki Araç": { eski: [[k("Araç Kirası", 5000, { description: "Plaka 1" })], [k("Araç Kirası", 5500, { description: "Plaka 2" })]], yeni: [[k("Araç Kirası", 6000, { description: "Plaka 1" })]], beklenen: ["01-10 5500", "02-10 5500", "02-10 6000", "03-10 5500", "03-10 6000"], durur: [[["Araç Kirası"], true]] },
  "Eksik Kalem": { eski: [[k("Kira", 5000), k("Aidat", 500)]], yeni: [[k("Kira", 6000)]], beklenen: ["01-10 5500", "02-10 5500", "02-10 6000", "03-10 5500", "03-10 6000"] },
  "Fazla Kalem": { eski: [[k("Kira", 5000), k("Aidat", 500)]], yeni: [[k("Aidat", 600), k("Yakıt", 200), k("Kira", 6000)]], beklenen: ["02-10 6800", "03-10 6800"], durur: [[["Kira", "Aidat"], true]] },
  "Aralık Başka": { eski: [[k("Bakım", 5000)]], yeni: [[k("Bakım", 900)]], ay: 3, beklenen: ["01-10 5000", "02-10 5000", "03-10 5000"] },
  "Tekrarla Yok": { eski: [[k("Kira", 5000)]], yeni: [[k("Kira", 6000)]], ay: 0, beklenen: ["01-10 5000", "02-10 5000", "03-10 5000"] },
  Durdurulan: { eski: [[k("Kira", 5000)]], yeni: [[k("Kira", 6000)]], durdur: true, beklenen: [], durur: [[["Kira"], false]] },
  Alış: { kind: "purchase", eski: [[k("Büro Kirası", 5000)]], yeni: [[k("Büro Kirası", 6000)]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Büro Kirası"], true]] },
  Dokunulmayan: { eski: [[k("Kira", 5000)]], yeni: [], beklenen: ["01-10 5000", "02-10 5000", "03-10 5000"] },
  "Ad Başka": { eski: [[k("Kira", 5000)]], yeni: [[k("Depo Bedeli", 6000)]], beklenen: ["01-10 5000", "02-10 5000", "02-10 6000", "03-10 5000", "03-10 6000"] },
  "Ürün Başka": { eski: [[k("Paket", 5000, { itemId: "A" })]], yeni: [[k("Paket", 6000, { itemId: "B" })]], beklenen: ["01-10 5000", "02-10 5000", "02-10 6000", "03-10 5000", "03-10 6000"] },
  "Depo ve Dükkân": { eski: [[k("Kira", 3000)], [k("Kira", 5000), k("Aidat", 500)]], yeni: [[k("Kira", 3500)], [k("Kira", 6000), k("Aidat", 600)]], beklenen: ["02-10 3500", "02-10 6600", "03-10 3500", "03-10 6600"], durur: [[["Kira"], true], [["Kira", "Aidat"], true]] },
  "Yalnız Dükkân": { eski: [[k("Kira", 3000)], [k("Kira", 5000), k("Aidat", 500)]], yeni: [[k("Kira", 6000), k("Aidat", 600)]], beklenen: ["01-10 3000", "02-10 3000", "02-10 6600", "03-10 3000", "03-10 6600"], durur: [[["Kira", "Aidat"], true]] },
  "İki Daire Yeniden": { eski: [[k("Kira", 5000)], [k("Kira", 7000)]], yeni: [[k("Kira", 6000)]], yeniIs: ["TDT"], beklenen: ["01-10 5000", "01-10 7000", "02-10 5000", "02-10 6000", "02-10 7000", "03-10 5000", "03-10 6000", "03-10 7000"] },
  "İki Daire Zincir": { eski: [[k("Kira", 5000)], [k("Kira", 7000)]], yeni: [[k("Kira", 6000)], [k("Kira", 6500)]], yeniIs: ["TD", "T"], beklenen: ["01-10 5000", "01-10 7000", "02-10 5000", "02-10 6500", "02-10 7000", "03-10 5000", "03-10 6500", "03-10 7000"] },
  "İki Daire Biri Kapalı": { eski: [[k("Kira", 5000)], [k("Kira", 7000)]], yeni: [[k("Kira", 6000)], [k("Kira", 8000)]], yeniIs: ["T", "TD"], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Kira"], true], [["Kira"], false]] },
  "Araç Açıklamasız": { eski: [[k("Araç Kirası", 5000, { description: "Plaka 1" })], [k("Araç Kirası", 5500, { description: "Plaka 2" })]], yeni: [[k("Araç Kirası", 6000)], [k("Araç Kirası", 6600, { description: "Plaka 2" })]], beklenen: ["02-10 6000", "02-10 6600", "03-10 6000", "03-10 6600"], durur: [[["Araç Kirası"], true], [["Araç Kirası"], true]] },
  // S-258-130 = A: iki iş tek faturada birleşmiş; açıklaması bire bir aynı olan; ikisi de "Kira" olan iki işin yalnız biri birleşik faturada (öbürü bellidir).
  Birleşik: { eski: [[k("Kira", 5000)], [k("Aidat", 500)]], yeni: [[k("Kira", 6000), k("Aidat", 600)]], beklenen: ["02-10 6600", "03-10 6600"], durur: [[["Kira"], true], [["Aidat"], true]] },
  "Birleşik İki Kira": { eski: [[k("Kira", 5000)], [k("Kira", 7000)]], yeni: [[k("Kira", 6000), k("Kira", 8000)]], beklenen: ["02-10 14000", "03-10 14000"], durur: [[["Kira"], true], [["Kira"], true]] },
  "Birleşik Belirsiz": { eski: [[k("Kira", 5000)], [k("Kira", 7000)], [k("Aidat", 500)]], yeni: [[k("Kira", 6000), k("Aidat", 600)]], beklenen: ["01-10 5000", "01-10 7000", "02-10 5000", "02-10 6600", "02-10 7000", "03-10 5000", "03-10 6600", "03-10 7000"], durur: [[["Aidat"], true]] },
  "Plaka Belli": { eski: [[k("Araç Kirası", 5000)], [k("Araç Kirası", 5500, { description: "Plaka 2" })]], yeni: [[k("Araç Kirası", 6000, { description: "Plaka 2" })]], beklenen: ["01-10 5000", "02-10 5000", "02-10 6000", "03-10 5000", "03-10 6000"], durur: [[["Araç Kirası"], true]] },
  "Plaka Birleşik": { eski: [[k("Araç Kirası", 5000)], [k("Araç Kirası", 5500, { description: "Plaka 2" })]], yeni: [[k("Araç Kirası", 6000, { description: "Plaka 2" }), k("Sigorta", 400)]], beklenen: ["01-10 5000", "02-10 5000", "02-10 6400", "03-10 5000", "03-10 6400"], durur: [[["Araç Kirası"], true]] },
  "Yenisi İptal": { eski: [[k("Kira", 5000)]], yeni: [[k("Kira", 6000)]], yeniIs: ["Tİ"], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Kira"], true]] },
  "Eskisi İptal": { eski: [[k("Kira", 5000)]], eskiIs: ["Tİ"], yeni: [[k("Kira", 6000)]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Kira"], true]] },
  "Eskisi İptal Yeniden": { eski: [[k("Kira", 5000)]], eskiIs: ["TİT"], yeni: [[k("Kira", 6000)]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Kira"], true]] },
  "Yıl Ay": { eski: [[k("2026/12 Dönem Muhasebe Ücreti", 5000)]], yeni: [[k("2027/01 Dönem Muhasebe Ücreti", 6000)]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["2026/12 Dönem Muhasebe Ücreti"], true]] },
  "Sayıyla Ay": { eski: [[k("12. Ay Kira Bedeli", 5000)]], yeni: [[k("1. AYI KİRA BEDELİ", 6000)]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["12. Ay Kira Bedeli"], true]] },
  "Kısa Yıl": { eski: [[k("Kira 12/26", 5000), k("Aidat Aralık'26", 500)]], yeni: [[k("Kira 01/27", 6000), k("Aidat Ocak'27", 600)]], beklenen: ["02-10 6600", "03-10 6600"], durur: [[["Kira 12/26", "Aidat Aralık'26"], true]] },
  "Yalnız Dönem": { eski: [[k("Aralık 2026", 5000)]], yeni: [[k("Ocak 2027", 6000)]], beklenen: ["02-10 6000", "03-10 6000"], durur: [[["Aralık 2026"], true]] },
  "Ada Parsel": { eski: [[k("Ada 3/27 Kira", 5000)]], yeni: [[k("Ada 4/27 Kira", 6000)]], beklenen: ["01-10 5000", "02-10 5000", "02-10 6000", "03-10 5000", "03-10 6000"] },
  "8 Ocak": { eski: [[k("Kira", 5000)]], yeni: [[k("Kira", 6000)]], gun: "2027-01-08", beklenen: ["02-08 6000", "03-08 6000"], durur: [[["Kira"], true]] },
};
const bilinen = isler => Object.entries(isler).flatMap(([ad, is]) => (is.durur || []).map(([lines, running]) => `${ad} | ${lines.join(", ")} | ${running}`)).sort();

describe("Devri 2.5.7 ile yapılmış dosyada elle yeniden kurulan tekrar (S-258-98)", { concurrency: false, skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  const acilan = [];
  after(async () => { for (const o of acilan) { await o.D.close().catch(() => {}); removeTestDir(o.yer.root); } });
  /** Bir ofis: 10 Aralık'ta eski işler, devir günü devir, sonra elle kesilenler; program eski sürümde açık kalır. */
  async function ofis(isler, { devirSurumu = ESKI, devirGunu = "2027-01-05", taslaktan = false } = {}) {
    const yer = klasor();
    const o = { yer, cariler: {} };
    acilan.push(o);
    const baglan = () => { o.p = islemler(o.D.srv.app, o.D.api, { adres: url => at(url, o.sirket) }); };
    o.ac = async (gun, surum = CURRENT) => { if (o.D) await o.D.close(); o.D = await dosyaAc(gun, { yer, surum }); baglan(); };
    o.dosya = () => liveOf({ server: { app: o.D.srv.app }, api: o.D.api }, o.sirket);
    o.tekrarla = (id, ay = 1) => o.p.yaz("Tekrarla", `invoices/${id}/repeat`, { everyMonths: ay });
    o.kes = (ad, lines, gun, kind = "sale") => o.p.fatura(o.cariler[ad], gun, { kind, lines: lines.map(line => ({ ...line, itemId: line.itemId ? o.urun[line.itemId] : "" })), stockForce: true });
    o.meta = (acilis = true) => o.p.oku(`invoices/meta${acilis ? "?open=1" : ""}`);
    o.liste = async () => o.p.oku("invoices?status=draft&limit=500");
    o.taslaklar = async () => { const out = Object.fromEntries(Object.keys(isler).map(ad => [ad, []])); for (const row of (await o.liste()).invoices) out[row.accountName].push(`${row.issueDate.slice(5)} ${row.tryPayable}`); for (const list of Object.values(out)) list.sort(); return out; };
    o.soylenen = async () => ((await o.liste()).repeatNotice?.rows || []).map(row => `${row.name} | ${row.lines.join(", ")} | ${row.running}`).sort();
    o.ayar = () => sorgu(o.dosya(), "SELECT value FROM settings WHERE key = ?", AYAR).map(row => row.value);
    o.arsiv = () => path.join(o.D.srv.app.context.companies.archiveDirFor(o.D.srv.app.context.companies.get(o.sirket), "2026"), "destekofis.sqlite");
    /** Belgeyi keser, adımlarını yürütür (T Tekrarla, D Tekrarı Durdur, İ iptal + aynısı yeniden). */
    o.yurut = async (ad, lines, gun, kind, adimlar, ay) => {
      let id = await o.kes(ad, lines, gun, kind);
      for (const adim of adimlar) {
        if (adim === "T") await o.tekrarla(id, ay);
        else if (adim === "D") await o.p.yaz("durdur", `invoices/${id}/repeat-stop`);
        else { await o.p.iptal(id); id = await o.kes(ad, lines, gun, kind); }
      }
    };
    o.yeniden = async gun => { for (const [ad, is] of Object.entries(isler)) if ((is.gun || "2027-01-10") === gun) for (const [no, lines] of is.yeni.entries()) await o.yurut(ad, lines, gun, is.kind, is.ay === 0 ? "" : is.durdur ? "TD" : is.yeniIs?.[no] || "T", is.ay); };
    await o.ac("2026-12-10", ESKI);
    o.sirket = (await o.D.ok("şirket", o.D.api.post("/api/companies", { name: "Kira", select: false }))).company.id;
    baglan();
    o.urun = { A: (await o.p.urun("Paket", { openingQty: "100", openingCash: false, openingDate: "2026-12-01" })), B: (await o.p.urun("Paket Yeni", { openingQty: "100", openingCash: false, openingDate: "2026-12-01" })) };
    for (const [ad, is] of Object.entries(isler)) {
      o.cariler[ad] = await o.p.cari(ad, is.kind === "purchase" ? "supplier" : "customer");
      for (const [no, lines] of is.eski.entries()) await o.yurut(ad, lines, "2026-12-10", is.kind, is.eskiIs?.[no] || "T", 1);
    }
    if (devirSurumu !== ESKI) await o.ac(devirGunu, devirSurumu);
    o.D.gun(devirGunu);
    if (taslaktan) await o.meta();
    await devret(o.D.api, o.sirket);
    for (const gun of ["2027-01-08", "2027-01-10"]) if (gun > devirGunu) { o.D.gun(gun); await o.yeniden(gun); }
    return o;
  }

  it("zam, ay adı, açıklama, iki daire, iki araç, alış: yenisi kurulan durur; öbürleri kaçan aylarıyla sürer. Bir kez söylenir, kapatılınca bir daha çıkmaz", { timeout: 240_000 }, async () => {
    const o = await ofis(ISLER);
    await o.ac("2027-02-15");
    await o.p.oku("accounts"); // şirketin dosyası ilk istekte açılır ve göç eder
    assert.deepEqual(o.ayar(), ['{"check":true}'], "ön koşul: göç işareti");
    await o.meta(false); // sayfanın açılıştaki okuması: karar verilir, söylenen kaybolmaz
    assert.deepEqual(await o.soylenen(), bilinen(ISLER));
    const izler = sorgu(o.dosya(), "SELECT payload_json AS p FROM audit_events WHERE type = 'invoice.repeat.stop' AND actor_name = 'Tekrarlayan Fatura'").map(row => JSON.parse(row.p));
    assert.deepEqual(izler.map(row => row.accountName).sort(), [...bilinen(ISLER).map(row => row.split(" | ")[0]), "Eskisi İptal Yeniden"].sort()); // iptal edilenin de yeniden kesilenin de tekrarı durur
    o.D.gun("2027-03-10");
    assert.deepEqual(await o.taslaklar(), Object.fromEntries(Object.entries(ISLER).map(([ad, is]) => [ad, is.beklenen])));
    // Gören kullanıcı okur, kapatamaz; kapatınca herkesten gider.
    const { id } = await o.D.ok("gören", o.D.api.post("/api/admin/users", { username: "goren", name: "goren", role: "avukat", password: "Personel-2026!", mustChangePassword: false }));
    const goren = await o.D.srv.login("goren", "Personel-2026!");
    await o.D.ok("şirket izni", o.D.api.put(`/api/companies/access/${id}`, { companies: [o.sirket] }));
    assert.equal((await o.D.api.client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove: ["invoices.manage"] } })).status, 200);
    const gorunen = await o.D.ok("gören", goren.get(at("/api/workspace/invoices?limit=1", o.sirket)));
    assert.deepEqual([gorunen.repeatNotice.rows.length, gorunen.repeatNotice.canDismiss, (await o.liste()).repeatNotice.canDismiss], [bilinen(ISLER).length, false, true]);
    assert.equal((await goren.post(at("/api/workspace/invoices/repeat-notice/dismiss", o.sirket), {})).status, 403);
    await o.p.yaz("kapat", "invoices/repeat-notice/dismiss");
    assert.deepEqual([(await o.liste()).repeatNotice, o.ayar()], [undefined, []]);
    // Yanlışlıkla durduysa: o iş için bu yıl bir fatura, Tekrarla. İkisi de sürer, uyarı dönmez.
    await o.tekrarla(await o.kes("Zam", [k("Kira", 5200)], "2027-03-10"));
    await o.ac("2027-04-10");
    assert.deepEqual([(await o.taslaklar()).Zam, await o.soylenen(), o.ayar()], [["02-10 6000", "03-10 6000", "04-10 5200", "04-10 6000"], [], []]);
  });

  it("devir 15 Ocak'ta: eskinin hazırladığı Ocak taslağı zamla kesilip Tekrarla denmişse, adı değişse de, eskisi durur", { timeout: 240_000 }, async () => {
    const isler = { Kiracı: { eski: [[k("Kira", 5000)]], yeni: [] }, Komşu: { eski: [[k("Kira", 4000)]], yeni: [] } };
    const o = await ofis(isler, { devirGunu: "2027-01-15", taslaktan: true });
    const ocak = (await o.liste()).invoices.find(row => row.accountName === "Kiracı");
    assert.equal(ocak.issueDate, "2027-01-10");
    await o.p.yaz("taslağı kes", `invoices/${ocak.id}/issue`, { kind: "sale", accountId: o.cariler.Kiracı, issueDate: "2027-01-10", lines: [k("Dükkân Bedeli", 6000)], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
    await o.tekrarla(ocak.id);
    await o.ac("2027-03-10");
    assert.deepEqual(await o.taslaklar(), { Kiracı: ["02-10 6000", "03-10 6000"], Komşu: ["01-10 4000", "02-10 4000", "03-10 4000"] });
    assert.deepEqual(await o.soylenen(), ["Kiracı | Kira | true"]);
  });

  // Zincir: yenisinin taslağı kesilip ona da Tekrarla denmiş (kayıt iki, iş bir). Zincir Geç: arada yenisi bir taslak daha hazırlamış. Ahmet: eskinin taslağı başka carinin faturası yapılmış.
  it("süren yenisinin taslağına yeniden Tekrarla denmesi ikinci bir iş değildir; taslağı başka carinin faturasına çevrilen iş sürer", { timeout: 300_000 }, async () => {
    const kira = [[k("Kira", 5000)], [k("Kira", 7000)]];
    const isler = { Zincir: { eski: kira, yeni: [[k("Kira", 6000)]] }, "Zincir Geç": { eski: kira, yeni: [[k("Kira", 6000)]] }, "Zincir Tek": { eski: [[k("Kira", 5000)]], yeni: [[k("Kira", 6000)]] }, Ahmet: { eski: [[k("Kira", 5000)]], yeni: [] }, Mehmet: { eski: [], yeni: [] }, "İki Taslak": { eski: kira, yeni: [] }, Katma: { eski: [[k("Kira", 5000)], [k("Aidat", 500)]], yeni: [] } };
    const o = await ofis(isler, { devirGunu: "2027-01-15", taslaktan: true });
    const cevir = async (ad, tutar, lines, gun, yeni = ad) => {
      const taslak = (await o.liste()).invoices.find(row => row.accountName === ad && row.tryPayable === tutar && row.issueDate === gun);
      assert.ok(taslak, `${ad} ${gun} ${tutar}`);
      await o.p.yaz("taslağı kes", `invoices/${taslak.id}/issue`, { kind: "sale", accountId: o.cariler[yeni], issueDate: gun, lines, payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
      return taslak.id;
    };
    await o.tekrarla(await cevir("Ahmet", 5000, [k("Danışmanlık", 9000)], "2027-01-10", "Mehmet"));
    for (const [tutar, yeni] of [[5000, 6000], [7000, 8000]]) await o.tekrarla(await cevir("İki Taslak", tutar, [k("Kira", yeni)], "2027-01-10"));
    await o.tekrarla(await cevir("Katma", 5000, [k("Kira", 6000), k("Aidat", 600)], "2027-01-10"));
    for (const ad of ["Zincir", "Zincir Geç", "Zincir Tek"]) await o.tekrarla(await o.kes(ad, [k("Kira", 6000)], "2027-01-15"));
    o.D.gun("2027-02-15");
    await o.meta();
    const gec = await cevir("Zincir Geç", 6000, [k("Kira", 6500)], "2027-02-15");
    for (const ad of ["Zincir", "Zincir Tek"]) await o.tekrarla(await cevir(ad, 6000, [k("Kira", 6500)], "2027-02-15"));
    o.D.gun("2027-03-16");
    await o.meta();
    await o.tekrarla(gec);
    await o.ac("2027-03-20");
    const taslaklar = await o.taslaklar();
    const ikisi = ["01-10 5000", "01-10 7000", "02-10 5000", "02-10 7000", "03-10 5000", "03-10 7000", "03-15 6000", "03-15 6500"];
    assert.deepEqual(taslaklar, { Zincir: ikisi, "Zincir Geç": ikisi, "Zincir Tek": ["01-10 5000", "03-15 6000", "03-15 6500"], Ahmet: ["02-10 5000", "03-10 5000"], Mehmet: ["02-10 9000", "03-10 9000"], "İki Taslak": ["02-10 6000", "02-10 8000", "03-10 6000", "03-10 8000"], Katma: ["01-10 500", "02-10 6600", "03-10 6600"] });
    assert.deepEqual(await o.soylenen(), ["Katma | Aidat | true", "Katma | Kira | true", "Zincir Tek | Kira | true", "İki Taslak | Kira | true", "İki Taslak | Kira | true"].sort());
  });

  it("2025 yılı 2.5.5 ile, 2026 yılı 2.5.7 ile devredilmiş: ilk devirden sonra yeniden kurulan tekrar, faturası da arşive geçse, 2025'inkinin yenisidir", { timeout: 300_000, skip: tagsAvailable(["v2.5.5"]) ? false : "v2.5.5 etiketi yok" }, async () => {
    const isler = { Kiracı: {}, "Yine Zam": {}, Dokunulmayan: {} };
    const yer = klasor();
    const o = { yer };
    acilan.push(o);
    const ac = async (gun, surum = CURRENT) => { if (o.D) await o.D.close(); o.D = await dosyaAc(gun, { yer, surum }); o.p = islemler(o.D.srv.app, o.D.api, { adres: url => (o.sirket ? at(url, o.sirket) : url) }); };
    const kira = (id, tutar, gun) => o.p.fatura(id, gun, { lines: [k("Kira", tutar)] });
    const tekrarla = (id, ek = {}) => o.p.yaz("Tekrarla", `invoices/${id}/repeat`, { everyMonths: 1, ...ek });
    await ac("2025-12-10", "v2.5.5");
    o.sirket = (await o.D.ok("şirket", o.D.api.post("/api/companies", { name: "Kira", select: false }))).company.id;
    o.p = islemler(o.D.srv.app, o.D.api, { adres: url => at(url, o.sirket) });
    const cariler = {};
    for (const ad of Object.keys(isler)) cariler[ad] = await o.p.cari(ad);
    for (const ad of Object.keys(isler)) await tekrarla(await kira(cariler[ad], 5000, "2025-12-10"), { nextDate: "2027-01-10" }); // 2026'nın taslakları kesilmiş
    o.D.gun("2026-12-26");
    await devret(o.D.api, o.sirket, "2025-12-31");
    o.D.gun("2026-12-28");
    for (const ad of ["Kiracı", "Yine Zam"]) await tekrarla(await kira(cariler[ad], 6000, "2026-12-28"));
    await ac("2027-01-05", ESKI);
    await devret(o.D.api, o.sirket, "2026-12-31");
    o.D.gun("2027-01-12");
    await tekrarla(await kira(cariler["Yine Zam"], 6600, "2027-01-12"));
    await ac("2027-03-28");
    const liste = await o.p.oku("invoices/meta?open=1").then(() => o.p.oku("invoices?status=draft&limit=500"));
    const taslaklar = ad => liste.invoices.filter(row => row.accountName === ad).map(row => `${row.issueDate.slice(5)} ${row.tryPayable}`).sort();
    assert.deepEqual(Object.fromEntries(Object.keys(isler).map(ad => [ad, taslaklar(ad)])), { Kiracı: ["01-28 6000", "02-28 6000", "03-28 6000"], "Yine Zam": ["02-12 6600", "03-12 6600"], Dokunulmayan: ["01-10 5000", "02-10 5000", "03-10 5000"] });
    assert.deepEqual(liste.repeatNotice.rows.map(row => `${row.name} | ${row.running}`).sort(), ["Kiracı | true", "Yine Zam | true", "Yine Zam | true"]);
  });

  it("devir 2.5.8 ile yapılmışsa tekrar hiç durmamıştır: işaret, durdurma ve uyarı yok", { timeout: 240_000 }, async () => {
    const isler = { Zam: ISLER.Zam, Dokunulmayan: ISLER.Dokunulmayan };
    const o = await ofis(isler, { devirSurumu: CURRENT });
    await o.ac("2027-03-10");
    assert.deepEqual(await o.taslaklar(), { Zam: ["01-10 5000", "02-10 5000", "02-10 6000", "03-10 5000", "03-10 6000"], Dokunulmayan: ISLER.Dokunulmayan.beklenen });
    assert.deepEqual([await o.soylenen(), o.ayar()], [[], []]);
  });

  it("arşiv yerinde değilken karar bekler, yenisi sürer; arşiv gelince eskisi durur. Yedekten dönünce karar yeniden verilir; Devri Yenile eskisini uyandırmaz; sıfırlanan şirkette uyarı kalmaz", { timeout: 300_000 }, async () => {
    const isler = { Zam: ISLER.Zam, Dokunulmayan: ISLER.Dokunulmayan };
    const o = await ofis(isler);
    await o.D.ok("yedek", o.D.api.post("/api/admin/backups", { company: o.sirket }));
    const yedek = JSON.stringify(await o.D.ok("yedekler", o.D.api.get(`/api/admin/backups?company=${o.sirket}`))).match(/destekofis-002-[^"\\/]*?\.sqlite/)[0];
    const dosya = o.arsiv();
    await o.ac("2027-02-15");
    renameSync(dosya, `${dosya}.kenar`);
    try {
      assert.equal((await o.meta()).repeatUnread, "2026");
      assert.deepEqual([await o.taslaklar(), await o.soylenen(), o.ayar()], [{ Zam: ["02-10 6000"], Dokunulmayan: [] }, [], ['{"check":true}']]);
    } finally {
      renameSync(`${dosya}.kenar`, dosya);
    }
    const son = { Zam: ISLER.Zam.beklenen, Dokunulmayan: ISLER.Dokunulmayan.beklenen };
    o.D.gun("2027-03-10");
    assert.deepEqual([await o.taslaklar(), await o.soylenen()], [son, ["Zam | Kira | true"]]);
    await o.p.yaz("kapat", "invoices/repeat-notice/dismiss");
    await o.D.ok("geri yükle", o.D.api.post("/api/admin/backups/restore", { name: yedek, company: o.sirket, confirm: "002", password: ADMIN_PASSWORD }));
    assert.deepEqual([await o.taslaklar(), await o.soylenen()], [son, ["Zam | Kira | true"]], "2.5.7 yedeği");
    // Devri Yenile: Aralık'a bir gider faturası eklenir; eski tekrar kapalı, uyarı yerinde kalır.
    const is = await yenileBaslat(o.D.api, o.sirket);
    const q = islemler(o.D.srv.app, o.D.api, { adres: url => oturum(url, o.sirket, is) });
    await q.fatura(o.cariler.Dokunulmayan, "2026-12-20", { net: 300 });
    const bitti = await bitir(o.D.api, is);
    assert.equal(bitti.state, "done", JSON.stringify(bitti.nedenler || bitti.error || "").slice(0, 400));
    o.D.gun("2027-04-10");
    assert.deepEqual([await o.taslaklar(), await o.soylenen()], [{ Zam: [...son.Zam, "04-10 6000"], Dokunulmayan: [...son.Dokunulmayan, "04-10 5000"] }, ["Zam | Kira | true"]], "Devri Yenile");
    await o.D.ok("sıfırla", o.D.api.post(`/api/companies/${o.sirket}/reset`, { mode: "movements", confirm: "002", password: ADMIN_PASSWORD }));
    assert.deepEqual([await o.soylenen(), o.ayar()], [[], []], "Tüm Hareketleri Sil");
  });
});
