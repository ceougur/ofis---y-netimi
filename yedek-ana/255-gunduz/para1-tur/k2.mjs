// ikinci devirden sonra Açık Faturalar: iadenin satırı (ikiz ↔ devirli) + kuyruk kalemleri
import path from "node:path"; import { pathToFileURL } from "node:url"; import { DatabaseSync } from "node:sqlite";
const A = process.env.AGAC; const al = f => import(pathToFileURL(path.join(A, f)).href);
const ik = await al("test/fixtures/ikiz-255-ortak.mjs"); const { createObligationInput } = await al("server/lib/obligation-input.mjs"); const Q = await al("server/lib/obligation-queue.mjs");
const { fatura, faturaya, iade, parcaliFatura, tahsilat, taksitliFatura, borcYaz, kos, devret } = ik;
const { karttan } = ik;
const HS = {
  D7: [taksitliFatura("17.11", 600, 3, "10.01"), karttan("18.12", 0, 600), iade("20.12", 0, 50)],
  D8: [taksitliFatura("17.11", 600, 3, "10.01"), karttan("18.12", 0, 600), iade("17.03", 0, 50)],
  D9: [taksitliFatura("17.11", 600, 3, "10.01"), karttan("18.12", 0, 400), iade("20.12", 0, 300)],
};
const H = process.env.IKINCI ? HS : {
  D1: [taksitliFatura("17.11", 600, 3, "10.01"), tahsilat("18.12", 600), iade("17.03", 0, 50)],
  D2: [parcaliFatura("17.11", 600, "10.01"), tahsilat("18.12", 600), iade("17.03", 0, 50)],
  D3: [parcaliFatura("17.11", 600, "10.01"), faturaya("18.12", 0, 600), iade("17.03", 0, 50)],
  D4: [taksitliFatura("17.11", 600, 3, "10.01"), tahsilat("18.12", 600), iade("20.12", 0, 50)],
  D5: [parcaliFatura("17.11", 600, "10.01"), faturaya("18.12", 0, 600), iade("20.12", 0, 50)],
  D6: [parcaliFatura("17.11", 600, "10.01"), tahsilat("18.12", 600), iade("20.12", 0, 50)],
};
const hucreler = Object.fromEntries(Object.entries(H).map(([no, adim]) => [no, { adim }]));
const af = async (p, o) => { const r = await p.ok("AF", p.api.get(p.w(`report-center/acik-faturalar?account=${o.C}`))); const i = ad => r.headers.indexOf(ad); return r.rows.map(row => `${row[i("Taraf")]} ${row[i("Kalan")]}`).join(" + ") || "-"; };
const kalem = (dosya, C, gun) => { const db = new DatabaseSync(dosya, { readOnly: true }); try { const store = { inTransaction: false, all: (s, ...a) => db.prepare(s).all(...a), get: (s, ...a) => db.prepare(s).get(...a) }; const r = Q.buildObligations(createObligationInput({ store }).accountInput(C, gun)); return JSON.stringify({ items: r.items.map(x => [x.kind, x.side, x.due, x.lineId.slice(0, 24), x.remaining]), entries: [...r.entries].map(([k, v]) => [k.slice(0, 24), v.remaining]), side: [...(Q.devirSideOf(r) || [])].map(([k, v]) => [k.slice(0, 24), v.remaining]) }); } finally { db.close(); } };
const oku = devirli => kos({ devirli, hucreler, raporlu: false, okumalar: ["2027-01-20", "2027-03-20"], devirdenSonra: null, sonra: async ({ p, O, side, dosya, company, s }) => {
  const out = {}; for (const no in O) out[no] = [await af(p, O[no])]; if (process.env.DOK) for (const no in O) out[no].push(kalem(dosya, O[no].C, "2027-03-20"));
  s.gun("2028-01-05"); if (devirli) await devret(side.api, company, "2027-12-31"); else await p.kilit("2027-12-31"); s.gun("2028-01-20"); for (const no in O) out[no].splice(1, 0, await af(p, O[no])); if (process.env.DOK) for (const no in O) out[no].push(kalem(dosya, O[no].C, "2028-01-20")); return out; } });
const [i, d] = [(await oku(false)).ek, (await oku(true)).ek];
for (const no in H) { console.log(no, "2027 ikiz", i[no][0], "| devirli", d[no][0], "·· 2028 ikiz", i[no][1], "| devirli", d[no][1], i[no][0] === d[no][0] && i[no][1] === d[no][1] ? "" : "  <<< AYRI"); if (process.env.DOK) for (const x of [i, d]) console.log("    ", x === i ? "ikiz" : "devirli", x[no].slice(2).join("\n          ")); }
process.exit(0);
