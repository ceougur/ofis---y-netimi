// Y2 / Y3: yeni yılda iptal edilmiş iade + Devri Yenile. Her hücre AYRI cari, tek dosya; yenile sırası günlere bağlı. Oturumdaki işlem ikizde aynı gün canlı yapılır.
import { A, yurut, fark, yenile, iste, sorgu, liveOf, g } from "./surucu.mjs";
import { writeFileSync } from "node:fs";
const tf = (gun, tutar, n, ilk, ek = {}) => A.fatura(gun, tutar, "", { taksit: n, ilk, ...ek });
const H = {
  T0: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0)],
  T1: [tf("10.11", 600, 3, "10.01"), A.karttan("15.12", 0, 1, 100), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.oneriyle("09.01", 0)],
  T2: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 100), A.iade("04.01", 0, 200), A.iadeIptal("08.01", 1), A.iadeIptal("09.01", 0)],
  T3: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 100), A.iade("04.01", 0, 200), A.iadeIptal("08.01", 1), A.karttan("09.01", 0, 2, 50)],
  T3b: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 100), A.iade("04.01", 0, 200), A.iadeIptal("08.01", 0)],
  T4: [tf("10.11", 600, 3, "10.01"), A.kart("20.11", 3, 100, "10.12"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.karttan("09.01", 1, 0, 120), A.kayit("10.01", "in", 80)],
  T5: [tf("10.11", 600, 2, "10.01"), tf("12.11", 300, 3, "15.01"), A.iade("03.01", 0, 200), A.iade("04.01", 1, 100), A.iadeIptal("08.01", 0), A.iadeIptal("09.01", 1), A.kayit("10.01", "in", 250)],
  T6: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.cek("06.01", 100, "20.02", { plan: 0, no: 1 }), A.iadeIptal("08.01", 0)],
  T7: [tf("10.11", 600, 3, "10.12"), A.karttan("15.12", 0, 0, 500), A.iade("03.01", 0, 300), A.iadeIptal("08.01", 0)],
  T8: [tf("10.11", 600, 3, "10.01", { pesin: 150 }), A.iade("03.01", 0, 450), A.iadeIptal("08.01", 0), A.oneriyle("10.01", 0)],
  T9: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 600), A.iadeIptal("08.01", 0)],
  TA: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.iade("09.01", 0, 100)],
  TB: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.kartAd("09.01", 0, "Canlıda Ad")],
  // tahsilat (yeni yılda) son taksite bağlı; iptalle taksit büyür
  TC: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 150), A.karttan("06.01", 0, 3, 50), A.iadeIptal("08.01", 0)],
  TF: [A.fatura("10.11", 600, "20.12"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.kayit("09.01", "in", 100)],
};
const okumalar = ["04.01", "06.01", "10.01", "12.01", "13.01", "16.01", "17.01", "20.03"];
const tam = (no, f) => f;
// oturumda (devirli) / canlıda (ikiz) yapılan iş
const oturumda = isler => Object.assign(async ({ side, company, p, O }) => yenile(side, company, { isler: q => isler(q, O) }), { ikiz: null });
const satirSay = ({ dosya }) => Object.fromEntries(["plans", "plan_items", "plan_entries", "account_entries", "cash_entries", "stock_moves", "cheques", "invoices", "bank_lines"].map(t => { try { return [t, sorgu(dosya, `SELECT COUNT(*) n FROM ${t}`)[0].n]; } catch { return [t, "-"]; } }));
const kartOz = async (p, o) => Promise.all(o.k.map(async k => { const d = await iste(p, "get", `plans/${k}`); return `${d.name}|${d.note || ""}|${d.totals.total}|${d.items.map(i => `${i.dueDate} ${i.amount}/${i.remaining}`).join(";")}`; }));
const yn = {
  "12.01": async x => { const once = satirSay(x); const v = await yenile(x.side, x.company, { vazgec: true, isler: q => iste(q, "put", `plans/${x.O.T0.k[0]}`, { name: "VAZGEÇİLEN", note: "x", groupId: "" }) }); const ara = [satirSay(x), await kartOz(x.p, x.O.T0)]; return { once, vazgec: v, ara }; },
  "13.01": async x => { const once = satirSay(x); const r = await yenile(x.side, x.company); return { r, once, sonra: satirSay(x) }; },
  "17.01": async x => { const r1 = await yenile(x.side, x.company); return { r1, son: satirSay(x) }; },
};
const i = await yurut({ devirli: false, hucreler: H, okumalar }); const d = await yurut({ devirli: true, hucreler: H, okumalar, yenileler: yn });
writeFileSync(`/root/destek-ortam/dk-para-3/${process.env.CIKTI || "sabit2"}.json`, JSON.stringify({ i, d }, null, 1));
console.log(JSON.stringify(d.yenile).slice(0, 4000)); console.log(JSON.stringify(i.mutabakat), JSON.stringify(d.mutabakat), JSON.stringify(d.uyarilar).slice(0, 1500));
for (const no in H) {
  i.yanit[no].forEach((x, n) => { if (x !== d.yanit[no][n]) console.log(`YANIT ${no}: ikiz ${x} | devirli ${d.yanit[no][n]}`); else if (!/tamam/.test(x)) console.log(`RET ${no} ${x}`); });
  for (const gu of Object.keys(i.okuma)) { const f = fark(i.okuma[gu][no], d.okuma[gu][no]); if (f.length) console.log(`${gu} ${no}\n   ${f.slice(0, 5).join("\n   ")}`); }
}
