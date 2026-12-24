// Y2: oturumda yapılan iş × yeni yılda iptal edilmiş iade. Her sınıf AYRI şirkette değil, AYRI caride; tek oturumda hepsi. İkizde aynı iş canlıda (kilit açılıp konarak DEĞİL: kart işleri kilitsizdir).
import { A, yurut, fark, yenile, iste, sorgu } from "./surucu.mjs";
import { writeFileSync } from "node:fs";
const tf = (gun, tutar, n, ilk, ek = {}) => A.fatura(gun, tutar, "", { taksit: n, ilk, ...ek });
const taban = [tf("10.11", 600, 3, "10.01"), A.iade("03.01", 0, 200), A.iadeIptal("08.01", 0)];
const H = {
  U1: [...taban], U2: [...taban], U3: [...taban, A.karttan("09.01", 0, 1, 50)], U4: [...taban, A.karttan("09.01", 0, 3, 50)], U5: [...taban, A.cek("09.01", 80, "20.02", { plan: 0, no: 3 })], U6: [...taban],
  U7: [tf("10.11", 600, 3, "10.01"), tf("11.11", 300, 3, "10.01"), A.iade("03.01", 0, 200), A.iade("04.01", 1, 90), A.iadeIptal("08.01", 0), A.iadeIptal("08.01", 1)],
  U8: [...taban],
};
const kartAl = (q, id) => iste(q, "get", `plans/${id}`);
const isler = {
  U1: async (q, o) => { const k = await kartAl(q, o.k[0]); await iste(q, "put", `plans/${o.k[0]}/items/${k.items[1].id}`, { dueDate: "2027-05-05" }); },
  U2: (q, o) => iste(q, "post", `plans/${o.k[0]}/distribute`, { count: 4, firstDue: "2027-02-01", everyMonths: 1 }),
  U3: async (q, o) => { const k = await kartAl(q, o.k[0]); await iste(q, "put", `plans/${o.k[0]}/items/${k.items[2].id}`, { dueDate: "2027-06-06" }); },
  U6: async (q, o) => { await iste(q, "post", `plans/${o.k[0]}/entries`, { kind: "in", amount: "70", method: "cash", date: "2026-12-20", similarOk: true, cashForce: true }); },
  U7: async (q, o) => { const k = await kartAl(q, o.k[1]); await iste(q, "put", `plans/${o.k[1]}`, { name: "İkinci", note: "n", groupId: k.groupId || "" }); },
  U8: (q, o) => iste(q, "post", `invoices/${o.f[0].id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true }),
};
const hepsi = Object.keys(isler);
const dag = Object.fromEntries(["U4", "U5"].map(no => [no, (q, o) => iste(q, "post", `plans/${o.k[0]}/distribute`, { count: 4, firstDue: "2027-02-01", everyMonths: 1 })]));
const yap = async (q, O, liste, tablo) => { const h = []; for (const no of liste) try { await tablo[no](q, O[no]); } catch (e) { h.push(`${no}: ${e.message} ${e.ileti}`); } if (h.length) throw new Error(h.join(" || ")); };
const say = ({ dosya }) => Object.fromEntries(["plan_items", "plan_entries", "account_entries", "cash_entries", "cheques", "invoices"].map(t => [t, sorgu(dosya, `SELECT COUNT(*) n FROM ${t}`)[0].n]));
const bagsiz = ({ dosya }) => sorgu(dosya, "SELECT COUNT(*) n FROM plan_entries WHERE item_id <> '' AND item_id NOT IN (SELECT id FROM plan_items)")[0].n;
const yn = {
  "12.01": Object.assign(async x => { const once = say(x); const r = await yenile(x.side, x.company, { isler: q => yap(q, x.O, hepsi, isler) }); return { r, once, sonra: say(x), bagsiz: bagsiz(x) }; }, { ikiz: async x => { await x.p.kilit("2026-09-30").catch(() => {}); await x.p.ok("ac", x.side.api.put(`/api/admin/period-lock?hofCompany=${x.company}`, { lockedUntil: "", force: true })); try { await yap(x.p, x.O, hepsi, isler); return "tamam"; } catch (e) { return e.message; } finally { await x.p.kilit("2026-12-31"); } } }),
  // tahsilat / çek bağlı taksiti olan kartın yeniden dağıtılması: durmalı ya da ikizdeki gibi olmalı
  "14.01": async x => { const once = say(x); const out = {}; for (const no of ["U4", "U5"]) out[no] = await yenile(x.side, x.company, { isler: q => yap(q, x.O, [no], dag) }); return { out, once, sonra: say(x), bagsiz: bagsiz(x) }; },
};
const okumalar = ["10.01", "12.01", "14.01"];
const i = await yurut({ devirli: false, hucreler: H, okumalar, yenileler: yn }); const d = await yurut({ devirli: true, hucreler: H, okumalar, yenileler: yn });
writeFileSync(`/root/destek-ortam/dk-para-3/${process.env.CIKTI || "sabit3"}.json`, JSON.stringify({ i, d }, null, 1));
console.log(JSON.stringify(i.yenile)); console.log(JSON.stringify(d.yenile, null, 1).slice(0, 7000)); console.log(JSON.stringify(i.mutabakat), JSON.stringify(d.mutabakat), JSON.stringify(d.uyarilar).slice(0, 1500));
for (const no in H) {
  i.yanit[no].forEach((x, n) => { if (x !== d.yanit[no][n]) console.log(`YANIT ${no}: ikiz ${x} | devirli ${d.yanit[no][n]}`); else if (!/tamam/.test(x)) console.log(`RET ${no} ${x}`); });
  for (const gu of Object.keys(i.okuma)) { const f = fark(i.okuma[gu][no], d.okuma[gu][no]); if (f.length) console.log(`${gu} ${no}\n   ${f.slice(0, 5).join("\n   ")}`); }
}
