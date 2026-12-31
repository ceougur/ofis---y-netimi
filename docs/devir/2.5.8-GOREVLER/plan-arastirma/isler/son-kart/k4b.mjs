// işaretsiz alış iadesi: kilit yok / kilit VARKEN / kilit SONRADAN / varken sonra kalktı — satış iadesinin aynası
process.argv[1]="k4b"; const { s, side, api } = await import("./k1.mjs"); const { islemler } = await import(`${process.argv[2]}/test/fixtures/para-254-ortak.mjs`);
const oku=async(p,x)=>{const l=await p.ok("l",api.get(p.w(`invoices?tab=all&limit=200&account=${x.a}`))); const b=n=>{const r=l.invoices.find(z=>z.id===n.id); return `${r.open}`;}; const c=await p.ok("c",api.get(p.w(`accounts/${x.a}`))); const af=await p.rapor("acik-faturalar",`account=${x.a}`); return `F1 ${b(x.f1)} F2 ${b(x.f2)} iade ${x.i?b(x.i):"—"} | bakiye ${Math.abs(c.totals.balance)} gecikmiş ${x.k==="sale"?c.totals.overdueDebt:(c.totals.overduePay??c.totals.overdueOwed??c.totals.overdue)} | Açık Faturalar ${af.rows.map(r=>r[1].slice(-6)+"="+r[6]).join(", ")}`;};
let farkSay=0;
for (const kip of [process.argv[3]]) {
 const co=process.argv[4]==="devir"?(await api.post("/api/companies",{name:"devirli"})).data.company.id:"sirket-001"; const p=islemler(api,co); const X=[]; s.gun("2026-11-05");
 for(const od of [300,750,900,1100]) for(const k of ["sale","purchase"]) { const a=await p.cari(`${k}${od}`,k==="sale"?"customer":"supplier"); const x={k,od,a}; x.f1=await p.fatura(a,"2026-11-05",3,{rest:"open"},{kind:k,vade:"2026-11-20"}); X.push(x); }
 s.gun("2026-11-06"); for(const x of X) x.f2=await p.fatura(x.a,"2026-11-06",1,{rest:"open"},{kind:x.k,vade:"2026-11-25"});
 s.gun("2026-11-10"); for(const x of X) await p.kayit(x.a,x.k==="sale"?"in":"out",x.od,"2026-11-10");
 s.gun("2026-12-01"); if(kip.startsWith("kilit VARKEN")) await p.kilit("2026-11-30");
 s.gun("2026-12-02"); for(const x of X){ const r=await p.iade(x.a,x.f1,"2026-12-02",1); x.i={id:r.id??r}; }
 s.gun("2026-12-03"); if(kip==="kilit SONRADAN") await p.kilit("2026-11-30"); if(kip.endsWith("kalktı")) await p.kilit("");
 s.gun("2026-12-04"); for(let i=0;i<X.length;i+=2){ const [u,v]=[await oku(p,X[i]),await oku(p,X[i+1])]; const n=t=>t.replace(/\| Açık.*/,""); const same=n(u)===n(v); if(!same) farkSay++; console.log(`${kip} · ödenen ${X[i].od}, iade 300\n   satış: ${u}\n   alış : ${v}${same?"":"   <<AYNA FARKI"}`); }
 for(const x of X) await p.kayit(x.a,x.k==="sale"?"in":"out",100,"2026-12-04"); for(let i=0;i<X.length;i+=2){ const [u,v]=[await oku(p,X[i]),await oku(p,X[i+1])]; const n=t=>t.replace(/\| Açık.*/,""); if(n(u)!==n(v)){farkSay++; console.log("  +100 AYNA FARKI",X[i].od,u,"//",v);} }

 if(process.argv[4]==="devir"){ const { takas } = await import(`${process.argv[2]}/test/fixtures/devir-d4b2-ortak.mjs`); s.gun("2027-01-05"); await takas(api,{company:co}); s.gun("2027-01-08");
  const o2=async x=>{const c=await p.ok("c",api.get(p.w(`accounts/${x.a}`))); const af=await p.rapor("acik-faturalar",`account=${x.a}`); return `bakiye ${Math.abs(c.totals.balance)} açık ${af.rows.map(r=>(/Borç|Alacak/.exec(r[2])[0])+(/İade/i.test(r[2])?"-iade":"")+" "+r[4]+" "+r[6]).join(", ")}`.replace(x.k==="sale"?/Alacak /g:/Borç /g,"ANA ").replace(x.k==="sale"?/Borç-iade/g:/Alacak-iade/g,"İADE");};
  const yaz=async ad=>{for(let i=0;i<X.length;i+=2){const[u,v]=[await o2(X[i]),await o2(X[i+1])]; if(u!==v) farkSay++; console.log(`  ${ad} ${X[i].od}: ${u}${u===v?"  (alış aynı)":"  ≠ alış: "+v+"  <<AYNA FARKI"}`);}};
  await yaz("devirden sonra"); for(const x of X) await p.fatura(x.a,"2027-01-08",2,{rest:"open"},{kind:x.k,vade:"2027-01-20"}); await yaz("Ocak'ta yeni 600 fatura"); for(const x of X) await p.kayit(x.a,x.k==="sale"?"in":"out",250,"2027-01-08"); await yaz("250 ödeme"); }
 console.log(kip,"Mutabakat",(await p.ok("m",api.get(p.w("ledger/integrity")))).ok);
}
console.log("ayna farkı",farkSay); side.server.close(); process.exit(0);
