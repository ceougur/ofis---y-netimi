import "../fixtures/surec-saati-sabah.mjs";
import { dosyaAc } from "../fixtures/fatura-255-ortak.mjs";
import { devret } from "../fixtures/ikiz-255-ortak.mjs";
let D = await dosyaAc("2026-09-01"); const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
const banka = (await D.yaz("banka", "bank/accounts", { name: "Ziraat", kind: "demand", currency: "TRY", bankName: "Ziraat", opening: "50000", openingDate: "2026-09-01" })).id;
const m = await D.cari("Müşteri"), t = await D.cari("Hizmetçi", "supplier");
D.gun("2026-12-05"); await D.fatura(m, "2026-12-05", { net: 5000, kdv: 20 });
await D.yaz("alış", "invoices", { kind: "purchase", scenario: "expense_purchase", accountId: t, issueDate: "2026-12-05", number: "H-1", profile: "KAGIT", stoppageRate: 20, lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, vatRate: 20, expenseCode: "office" }], payment: bos, force: true });
D.gun("2026-12-31"); await D.mahsup("2026-12");
D.gun("2027-01-05"); await devret(D.api, "sirket-001", "2026-12-31"); await D.close(); D = await dosyaAc("2027-01-05", { yer: D.yer });
for (const [gun, taxType, amount] of [["2027-01-25", "kdv", "800"], ["2027-01-26", "muhtasar", "200"]]) { D.gun(gun); const r = await D.dene("tax/payments", { way: "bank", accountId: banka, date: gun, taxType, amount, exceedOk: true, similarOk: true }); console.log(taxType, r.status); }
D.gun("2027-01-28"); await D.fatura(m, "2027-01-28", { net: 2000, kdv: 20 }); D.gun("2027-01-31"); await D.mahsup("2027-01"); D.gun("2027-02-10");
const yaz = async ad => { for (const [k, v] of [["mizan", await D.mizan()], ["yevmiye", await D.yevmiye("2027-01-01", "2027-12-31")], ...(await Promise.all(["kdv-ozeti", "bilanco", "gelir-tablosu", "buyuk-defter"].map(async id => [id, await D.rapor(id, "from=2027-01-01&to=2027-12-31").then(r => ({ rows: r.rows, footer: r.footer, summary: r.summary, sections: r.sections }), e => "HATA " + String(e.message).slice(0, 120))])))]) console.log(ad, k, JSON.stringify(v)); };
await yaz("2027");
D.gun("2028-01-05"); await devret(D.api, "sirket-001", "2027-12-31"); await D.close(); D = await dosyaAc("2028-01-05", { yer: D.yer }); console.log("2028 mizan", JSON.stringify(await D.mizan())); console.log(JSON.stringify(await D.yevmiye("2028-01-01", "2028-12-31"))); console.log(JSON.stringify(D.satirlar("SELECT account, period, SUM(minor) n FROM vat_openings GROUP BY 1,2 ORDER BY 1,2"))); await D.mutabakat("k1"); await D.close(); process.exit(0);
