// Y6 / Y1 / Y2 ekleri: Ocak'ta çekle tahsilat (karta, taksite, bağsız), Ocak çekinin dönmesi / iadesi, eski çekin ciro ve iadesi, tedarikçiye çek, bağlı taksiti olan kartın oturumda yeniden dağıtılması (durmalı).
import { A, yurut, yenile, iste, sorgu } from "./surucu.mjs"; import { writeFileSync } from "node:fs";
const tf = (gun, tutar, n, ilk, ek = {}) => A.fatura(gun, tutar, "", { taksit: n, ilk, ...ek });
const H = {
  Q1: [tf("10.11", 600, 3, "10.12"), A.karttan("15.12", 0, 0, 150), A.cek("07.01", 100, "20.02", { plan: 0, no: 2 }), A.iade("09.01", 0, 50), A.cekIs("20.01", 0, "bounce")],
  Q2: [tf("10.11", 600, 3, "10.12"), A.karttan("15.12", 0, 3, 150), A.cek("07.01", 100, "20.02", { plan: 0, no: 0 }), A.karttan("09.01", 0, 1, 60), A.cekIs("20.01", 0, "collect")],
  Q3: [A.fatura("10.11", 400, "10.12"), A.fatura("12.11", 300, "20.01"), A.kayit("20.12", "in", 150), A.cek("07.01", 200, "20.02"), A.faturaya("09.01", 1, 100), A.cekIs("20.01", 0, "bounce"), A.kayit("28.01", "in", 90)],
  Q4: [A.fatura("10.11", 400, "10.12"), A.cek("12.12", 200, "15.01"), A.kart("13.12", 2, 100, "10.01"), A.cekIs("08.01", 0, "return"), A.karttan("20.01", 0, 1, 50)],
  Q5: { tip: "supplier", adim: [A.fatura("10.11", 400, "10.12", { tur: "purchase" }), A.cek("12.12", 200, "15.01", { dir: "out" }), A.iade("20.12", 0, 50), A.fatura("08.01", 200, "10.02", { tur: "purchase" }), A.iade("09.01", 0, 50), A.cekIs("20.01", 0, "bounce"), A.faturaya("28.01", 1, 70)] },
  Q6: [tf("10.11", 600, 2, "10.12", { pesin: 200 }), A.karttan("15.12", 0, 0, 400), A.fatura("20.12", 300, "05.01"), A.iade("08.01", 0, 200), A.iade("09.01", 0, 100), A.iadeIptal("20.01", 0), A.kayit("28.01", "in", 60)],
  Q7: [A.fatura("10.11", 500, "10.12", { pesin: 100 }), A.supheli("20.12", 200), A.kayit("08.01", "in", 150), A.iade("09.01", 0, 100), A.supheliCoz("20.01"), A.faturaya("28.01", 0, 50)],
  Q8: [A.kart("10.11", 3, 200, "10.12"), A.fatura("12.11", 200, "20.12"), A.kayit("20.12", "in", 300), A.karttan("08.01", 0, 2, 200), A.kpSil("09.01", 0), A.karttan("20.01", 0, 1, 80), A.kpDuzenle("28.01", 1, 60, "20.01")],
  R1: [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0), A.karttan("09.01", 0, 1, 50)],
};
const kos = is => async x => { const say = () => Object.fromEntries(["plan_items", "plan_entries", "account_entries", "cash_entries", "cheques"].map(t => [t, sorgu(x.dosya, `SELECT COUNT(*) n FROM ${t}`)[0].n])); const once = say(); const r = await yenile(x.side, x.company, { isler: is ? q => is(q, x.O) : null }); return { r: { durum: r.durum, hata: r.hata, neden: (r.nedenler || []).map(n => `[${n.kod}] ${n.neOldu} YAP ${(n.neYapmali || []).join(" / ")}`) }, once, sonra: say(), bagsiz: sorgu(x.dosya, "SELECT COUNT(*) n FROM plan_entries WHERE item_id <> '' AND item_id NOT IN (SELECT id FROM plan_items)")[0].n }; };
const yn = { "14.01": kos((q, O) => iste(q, "post", `plans/${O.R1.k[0]}/distribute`, { count: 4, firstDue: "2027-02-01", everyMonths: 1 })), "16.01": kos(null), "26.01": kos(null) };
const okumalar = ["06.01", "07.01", "08.01", "09.01", "13.01", "14.01", "16.01", "20.01", "26.01", "28.01", "15.03"];
const i = await yurut({ devirli: false, hucreler: H, okumalar }); const d = await yurut({ devirli: true, hucreler: H, okumalar, yenileler: yn });
writeFileSync(`/root/destek-ortam/dk-para-3/${process.env.CIKTI || "sabit4"}.json`, JSON.stringify({ i, d }, null, 1)); console.log(JSON.stringify(d.yenile, null, 1)); console.log(JSON.stringify(i.mutabakat), JSON.stringify(d.mutabakat));
