import "../fixtures/surec-saati-sabah.mjs";
import { dosyaAc, islemler } from "../fixtures/fatura-255-ortak.mjs";
import { devret } from "../fixtures/ikiz-255-ortak.mjs";
import { at } from "../fixtures/devir-d4b2-ortak.mjs";
import { bitir, yenileBaslat } from "../fixtures/d4c2-yenile-ortak.mjs";
const log = (...a) => console.log(...a.map(x => typeof x === "string" ? x : JSON.stringify(x)));
const ekran = async D => { const v = await D.oku("tax"); const t = Object.fromEntries(v.types.map(r => [r.key, r.balanceMinor / 100])); const m = -((await D.mizan())["360"] || 0); return `KDV ${t.kdv} Muh ${t.muhtasar} toplam ${v.totalMinor / 100} unsplit ${(v.unsplitMinor || 0) / 100} | Mizan360 ${m}`; };
const hizmet = (D, C, gun, no, net, ek = {}, satir = {}) => D.yaz(`alış ${no}`, "invoices", { kind: "purchase", scenario: "expense_purchase", accountId: C, issueDate: gun, number: no, profile: "KAGIT", lines: [{ name: "Hizmet", qty: 1, unitPrice: net, vatRate: 20, expenseCode: "office", ...satir }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...ek });
const ode = async (D, gun, taxType, amount, ek = {}) => { D.gun(gun); const r = await D.dene("tax/payments", { way: "bank", accountId: D.k.banka, date: gun, taxType, amount: String(amount), cashForce: true, similarOk: true, ...ek }); return `${taxType} ${amount} → ${r.status} ${r.code || ""} ${r.status === 409 ? r.error : ""}`; };
async function kur(D, ek = "") {
  const k = D.k = {};
  k.banka = (await D.yaz("banka", "bank/accounts", { name: "Ziraat", kind: "demand", currency: "TRY", bankName: "Ziraat", opening: "50000", openingDate: "2026-09-01" })).id;
  k.m = await D.cari("Müşteri"); k.t = await D.cari("Hizmetçi", "supplier");
  D.gun("2026-12-05");
  await D.fatura(k.m, "2026-12-05", { net: 5000, kdv: 20 });
  k.alis = (await hizmet(D, k.t, "2026-12-05", "H-1", 1000, { stoppageRate: 20 })).id;
  if (ek.endsWith("-iptal")) D.gun("2026-12-08");
  if (ek === "ocakta-iptal" || ek === "tevkifat-iptal") k.iptal = (await hizmet(D, k.t, "2026-12-08", "H-2", 2000, ek === "tevkifat-iptal" ? {} : { stoppageRate: 20 }, ek === "tevkifat-iptal" ? { withholdingCode: "612" } : { vatRate: 0, exemptionCode: "351" })).id;
  if (ek === "kasa") { D.gun("2026-12-20"); log("kasa", (await D.dene("tax/payments", { way: "cash", date: "2026-12-20", taxType: "other", amount: "50", lateFee: "10", cashForce: true })).status); }
  if (ek === "ters") { D.gun("2026-12-26"); const r = await D.dene("tax/payments", { way: "bank", accountId: k.banka, date: "2026-12-26", taxType: "muhtasar", amount: "200" }); k.ters = r.data; }
  D.gun("2026-12-31");
  await D.mahsup("2026-12");
  if (ek === "ocakta-iptal" || ek === "tevkifat-iptal") { D.gun("2027-01-03"); await D.iptal(k.iptal); }
  if (ek === "mahsup-yeniden") { D.gun("2027-01-03"); await D.fisGeriAl("2026-12"); await D.mahsup("2026-12"); }
  if (ek === "mahsup-geri") { D.gun("2027-01-03"); await D.fisGeriAl("2026-12"); }
  if (ek === "ters") { D.gun("2027-01-03"); const id = D.satirlar("SELECT event_id AS id FROM bank_lines WHERE gl = '360'")[0].id; const r = await D.dene(`bank/events/${id}/reverse`, { date: "2027-01-03", reason: "x" }); log("ters", r.status, r.error || "", Object.keys(k.ters).join()); }
  return D;
}
const devirYap = async (D, gun, kesim, opt) => { D.gun(gun); await devret(D.api, "sirket-001", kesim, opt); await D.close(); return Object.assign(await dosyaAc(gun, { yer: D.yer }), { k: D.k }); };
async function kosu(ad, ek, devirli, opt) {
  try {
    let D = await kur(await dosyaAc("2026-09-01"), ek);
    log(`\n## ${ad} ${devirli ? "DEVİRLİ " + (opt || "") : "DEVİRSİZ"}`);
    if (devirli) D = await devirYap(D, "2027-01-05", "2026-12-31", opt); else D.gun("2027-01-05");
    log("05.01", await ekran(D));
    if (!ek) {
      log(await ode(D, "2027-01-25", "kdv", 800)); log(await ode(D, "2027-01-26", "muhtasar", 200)); log("26.01", await ekran(D));
      D.gun("2027-01-28"); await D.fatura(D.k.m, "2027-01-28", { net: 2000, kdv: 20 }); D.gun("2027-01-31"); await D.mahsup("2027-01");
      D.gun("2027-02-10"); log("Şubat", await ekran(D));
      if (devirli) D = await devirYap(D, "2028-01-05", "2027-12-31", opt); else D.gun("2028-01-05");
      log("Ocak 2028", await ekran(D));
    }
    await D.mutabakat(ad); log("mutabakat tamam");
    await D.close();
  } catch (e) { log(`HATA ${ad} devirli=${devirli}: ${String(e.message).slice(0, 700)}`); }
}
const sec = process.argv[2] || "hepsi"; const suz = process.argv[3] || "";
if (sec !== "254") for (const [ad, ek] of [["V1/V2", ""], ["Ocakta iptal edilen Aralık alışı (stopaj 400)", "ocakta-iptal"], ["Ocakta iptal edilen tevkifatlı alış", "tevkifat-iptal"], ["Aralık mahsubu Ocak'ta geri alınıp yeniden", "mahsup-yeniden"], ["Aralık mahsubu Ocak'ta geri alındı", "mahsup-geri"], ["Kasa diğer vergi", "kasa"], ["Aralık ödemesi Ocak'ta ters", "ters"]]) if (!suz || ek.match(suz)) for (const d of [false, true]) await kosu(ad, ek, d);
if (sec !== "254") await kosu("Sadece bakiye", "", true, "sadece-bakiye");
if (sec !== "yeni") {
  log("\n## V3 v2.5.4 ile devredilmiş");
  try {
    const eski = await dosyaAc("2026-09-01", { surum: "v2.5.4" });
    const company = (await eski.ok("şirket", eski.api.post("/api/companies", { name: "İkinci", select: false }))).company.id;
    const sar = o => islemler(o.srv.app, o.api, { adres: u => at(u, company) });
    const E = await kur(sar(eski)); eski.gun("2027-01-05"); await devret(eski.api, company, "2026-12-31"); await eski.close();
    const o = await dosyaAc("2027-01-05", { yer: eski.yer }); const D = Object.assign(sar(o), { k: E.k });
    log("05.01", await ekran(D)); log(await ode(D, "2027-01-26", "muhtasar", 200)); log(await ode(D, "2027-01-26", "kdv", 800)); log("ödendikten sonra", await ekran(D));
    D.gun("2027-01-28"); await D.fatura(D.k.m, "2027-01-28", { net: 2000, kdv: 20 }); D.gun("2027-01-31"); await D.mahsup("2027-01");
    D.gun("2027-02-10"); log("Şubat (yalnız Ocak KDV'si 400)", await ekran(D));
    log("yanlışlıkla stopaj:", await ode(D, "2027-02-10", "muhtasar", 400, { dryRun: true }));
    log("sonra", await ekran(D));
    const son = await bitir(o.api, await yenileBaslat(o.api, company)); log("Devri Yenile", son.state, await ekran(D));
    await D.mutabakat("V3"); await o.close();
  } catch (e) { log("HATA V3", String(e.stack).slice(0, 900)); }
}
process.exit(0);
