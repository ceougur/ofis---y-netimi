import { ac } from "./duzen.mjs";
const p = await ac(process.argv[2]); const { go } = p;
const hepsi = async c => { const q = async s => (await go.api.get(`/api/workspace/overview/vade-takip?${s}`)).data.rows; const ids = go.store.all("SELECT id, issue_date AS d, try_payable AS t FROM invoices WHERE account_id = ? ORDER BY issue_date", c);
  const f = []; for (const x of ids) { const v = (await go.api.get(`/api/workspace/invoices/${x.id}`)).data; f.push(`${x.d} ${x.t} kalan ${v.open} ${v.status ?? ""}/${v.paymentStatus ?? v.payState ?? ""}`); }
  const ad = go.store.get("SELECT name FROM accounts WHERE id = ?", c).name; const satir = (await q("preset=open")).filter(r => JSON.stringify(r).includes(`"${ad}"`)).map(r => [r.source, r.date || r.due, r.kindLabel || r.label || r.kind, r.direction, r.amount ?? r.remaining]);
  return `bakiye ${await go.bakiye(c)} | fatura [${f.join("; ")}] | vade ${JSON.stringify(satir)}`; };
const M = [["mal",6000,"2026-10-01"],["al",10000,"2026-10-05"]];
const S = {
 "B1 a8000 b4000 aynı gün, b kalkar": [...M,["gid","a",8000,"2026-10-10"],["gid","b",4000,"2026-10-10"],["kaldir","b"]],
 "B1 sonra b yeniden konur": [...M,["gid","a",8000,"2026-10-10"],["gid","b",4000,"2026-10-10"],["kaldir","b"],["kutu","b"]],
 "B1 a4000 b3000: gideri 0 olan": [...M,["gid","a",4000,"2026-10-10"],["gid","b",3000,"2026-10-10"],["kaldir","b"]],
 "B1 ikiz a4000 b3000 kutusuz": [...M,["gid","a",4000,"2026-10-10"],["ode","b",3000,"2026-10-10"]],
 "B1 b ertesi gün, b kalkar": [...M,["gid","a",8000,"2026-10-10"],["gid","b",4000,"2026-10-11"],["kaldir","b"]],
 "B1 para önce, mal sonra": [["al",10000,"2026-10-01"],["mal",6000,"2026-10-05"],["gid","a",8000,"2026-10-10"],["gid","b",4000,"2026-10-10"],["kaldir","b"]],
 "B1 para önce, b > para": [["al",3000,"2026-10-01"],["mal",6000,"2026-10-05"],["gid","a",8000,"2026-10-10"],["gid","b",5000,"2026-10-10"],["kaldir","b"]],
 "B1 a silinen/kalkan a": [...M,["gid","a",8000,"2026-10-10"],["gid","b",4000,"2026-10-10"],["kaldir","a"]],
 "146-2 son": [["al",7000,"2026-09-02"],["ode","a",9000,"2026-09-08"],["mal",2000,"2026-09-12"],["kutu","a"],["gid","b",11000,"2026-09-26"]],
 "146-2 son + b kaldır koy": [["al",7000,"2026-09-02"],["ode","a",9000,"2026-09-08"],["mal",2000,"2026-09-12"],["kutu","a"],["gid","b",11000,"2026-09-26"],["kaldir","b"],["kutu","b"]],
 "136 arada önce eski": [["al",10000,"2026-09-01"],["ode","a",50000,"2026-09-10"],["mal",30000,"2026-09-15"],["ode","b",20000,"2026-09-20"],["kutu","a"],["kutu","b"]],
 "136 arada önce yeni": [["al",10000,"2026-09-01"],["ode","a",50000,"2026-09-10"],["mal",30000,"2026-09-15"],["ode","b",20000,"2026-09-20"],["kutu","b"],["kutu","a"]],
};
for (const [ad, s] of Object.entries(S)) { const r = await p.yur(s); console.log(ad, JSON.stringify(r.son[1]), await hepsi(r.c), r.soz.join("/")); }
p.kapat(); process.exit(0);
