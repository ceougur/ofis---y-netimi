process.argv[1]="k5"; const { s, side, p, api, w } = await import("./k1.mjs");
const say=async(x,ad)=>{const c=await p.ok("c",api.get(w(`accounts/${x.a}`))); const af=await p.rapor("acik-faturalar",`account=${x.a}`); const l=await p.ok("l",api.get(w(`invoices?tab=all&limit=200&account=${x.a}`))); console.log(`${ad}\n   bakiye ${c.totals.balance} | Açık Faturalar: ${af.rows.map(r=>`${x.ad[r[1]]||r[1]} (${r[2]}) ${r[6]}`).join(" ; ")||"boş"} | ${af.summary.map(z=>z.join(" ")).join(", ")} | Fatura listesi: ${l.invoices.map(r=>`${x.ad[r.displayNo||r.number]||r.number} ${r.open} ${r.payStateLabel}`).join(" ; ")}`);};
const son=async(x,n)=>{const l=await p.ok("l",api.get(w(`invoices?tab=all&limit=200&account=${x.a}`))); for(const r of l.invoices){ const no=r.displayNo||r.number; if(!x.ad[no]) x.ad[no]=n; } };
const F=async(x,n,gun,qty,k)=>{ s.gun(gun); x[n]=await p.fatura(x.a,gun,qty,{rest:"open"},{kind:k,fiyat:100,vade:""}); await son(x,n); };
const I=async(x,n,kay,gun,qty)=>{ s.gun(gun); await p.iade(x.a,x[kay],gun,qty); await son(x,n); };
const O=async(x,k,m,gun)=>{ s.gun(gun); await p.kayit(x.a,k,m,gun); };
const yeni=async n=>({a:await p.cari(n),ad:{}});
// Aynı günlerde yürüyen diziler: her biri ayrı cari
const D={
 "A: satış 1000 alındı, iade 300; alış 800 ödendi, alış iadesi 200; Ödeme 100, Tahsilat 50":[["O","out",100],["O","in",50]],
 "B: aynı; Tahsilat 200, Ödeme 300 (hepsi kapanır)":[["O","in",200],["O","out",300]],
 "C: aynı; Ödeme 400 (iade 300 + 100 artık)":[["O","out",400]],
 "D: aynı; Tahsilat 500":[["O","in",500]],
 "E: aynı + yeni alış 250; Ödeme 300":[["F","A2",2.5,"purchase"],["O","out",300]],
 "F: aynı + yeni satış 250; Tahsilat 200":[["F","S2",2.5,"sale"],["O","in",200]],
 "G: aynı + yeni alış 250 + yeni satış 400; Tahsilat 300, Ödeme 350":[["F","A2",2.5,"purchase"],["F","S2",4,"sale"],["O","in",300],["O","out",350]],
 "H: Ödeme 350, Tahsilat 300 (iki yönde fazla)":[["O","out",350],["O","in",300]],
 "I: yeni satış 400 + Ödeme 350, Tahsilat 300":[["F","S2",4,"sale"],["O","out",350],["O","in",300]],
};
s.gun("2026-11-02"); const X={}; for(const n of Object.keys(D)) X[n]=await yeni(n.slice(0,1)+" Ticaret");
for(const x of Object.values(X)) await F(x,"S1","2026-11-02",10,"sale");
for(const x of Object.values(X)) await F(x,"A1","2026-11-03",8,"purchase");
for(const x of Object.values(X)) await O(x,"in",1000,"2026-11-04"); for(const x of Object.values(X)) await O(x,"out",800,"2026-11-05");
for(const x of Object.values(X)) await I(x,"Sİade","S1","2026-11-10",3); for(const x of Object.values(X)) await I(x,"Aİade","A1","2026-11-11",2);
await say(Object.values(X)[0],"BAŞLANGIÇ (bütün diziler)");
for(let k=0;k<4;k++){ const g=`2026-11-${15+k}`; for(const [n,ad] of Object.entries(D)){ const q=ad[k]; if(!q) continue; if(q[0]==="O") await O(X[n],q[1],q[2],g); else await F(X[n],q[1],g,q[2],q[3]); } }
for(const n of Object.keys(D)) await say(X[n],n);
console.log("Mutabakat",(await p.ok("m",api.get(w("ledger/integrity")))).ok); side.server.close(); process.exit(0);
