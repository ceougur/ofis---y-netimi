import { ac } from "./duzen.mjs";
const p = await ac(process.argv[2]); const { go } = p;
const S = {
 "146-2": [["al",7000,"2026-09-02"],["ode","a",9000,"2026-09-08"],["mal",2000,"2026-09-12"],["kutu","a"],["gid","b",11000,"2026-09-26"]],
 "146-2 ikiz: baştan sırayla": [["al",7000,"2026-09-02"],["gid","a",9000,"2026-09-08"],["mal",2000,"2026-09-12"],["gid","b",11000,"2026-09-26"]],
 "mal silindi yeni mal": [["al",50000,"2026-09-02"],["gid","x",1000,"2026-09-03"],["mal",8000,"2026-09-05"],["gid","a",20000,"2026-09-26"],["tutar","a",5000],["mal",6000,"2026-10-01"],["gid","b",9000,"2026-10-10"]],
 "1. örnek kaldır": [["al",10000,"2026-09-01"],["gid","a",8000,"2026-09-05"],["ode","b",6000,"2026-09-10"],["kutu","b"],["mal",4000,"2026-09-15"],["gid","c",4000,"2026-09-20"],["kaldir","a"]],
 "4. örnek kaldır": [["al",10000,"2026-09-01"],["gid","a",12000,"2026-09-05"],["mal",4000,"2026-09-15"],["gid","b",4000,"2026-09-20"],["kaldir","a"]],
 "4. ikiz": [["al",10000,"2026-09-01"],["ode","a",12000,"2026-09-05"],["mal",4000,"2026-09-15"],["gid","b",4000,"2026-09-20"]],
};
const bak = async c => { const k = await go.kart(c); const f = go.store.all("SELECT id, issue_date AS d, try_payable AS t FROM invoices WHERE account_id = ? ORDER BY issue_date", c); const o = []; for (const x of f) o.push(`${x.d} ${x.t} kalan ${await go.faturaKalan(x.id)}`); return `bakiye ${k.totals.balance} gecikmiş ${k.totals.overdueDebt ?? "-"} ödenecek ${k.totals.overduePayable ?? "-"} fatura [${o.join("; ")}] vade ${JSON.stringify((await go.vade(c)).map(r => [r.date || r.due, r.kind || r.label, r.amount ?? r.remaining]))}`; };
for (const [ad, s] of Object.entries(S)) for (const n of [s.length - 1, s.length]) { const r = await p.yur(s.slice(0, n)); console.log(ad, n === s.length ? "SON" : "önce", JSON.stringify(r.son[1]), await bak(r.c)); }
// borç silindi, sonra yeni mal + yeni ödeme
for (const ileri of [false, true]) {
  const c = await go.cari("S" + ileri, "other"); await go.yaz(c, { kind: "in", amount: 50000, date: "2026-09-02" });
  const b = (await go.alacak(c, 8000, "2026-09-05")).entryId; await go.gider(c, 20000, "2026-09-26");
  if (ileri) await go.duzelt(c, b, { kind: "credit", amount: 8000, date: "2026-09-27", note: "x" }); else { await go.sil(c, b); await go.alis(c, 8000, "2026-10-05"); }
  console.log(ileri ? "borç ileri" : "borç silindi + yeni mal", "ödemeden önce", await bak(c));
  const y = (await go.gider(c, 20000, "2026-10-10")).entryId; console.log("  ödeme 20.000 gideri", go.tutar(y), await bak(c));
}
p.kapat(); process.exit(0);
