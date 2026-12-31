process.argv[1]="k5b"; const { s, side, p, api, w } = await import("./k1.mjs");
const say=async(x,ad)=>{const c=await p.ok("c",api.get(w(`accounts/${x.a}`))); const af=await p.rapor("acik-faturalar",`account=${x.a}`); const l=await p.ok("l",api.get(w(`invoices?tab=all&limit=200&account=${x.a}`))); const t=(await p.ok("wa",api.post(w("whatsapp/targets"),{ids:[x.a]}))).recipients[0]; const du=await p.ok("d",api.get(w("dues"))); const v=du.items.filter(i=>i.person===x.n).map(i=>`${i.label} ${i.amount}`).join(", "); console.log(`   ${ad}: bakiye ${c.totals.balance} gecikmiş ${c.totals.overdueDebt} hatırlatma ${t.overdue.amount} takvim [${v}] | RAPOR ${af.rows.map(r=>`${x.ad[r[1]]||r[1]} ${/Borç/.test(r[2])?"Borç":"Alacak"} ${r[6]}`).join(" ; ")||"boş"} | LİSTE ${l.invoices.map(r=>`${x.ad[r.displayNo||r.number]} ${r.open} ${r.payStateLabel}`).join(" ; ")}`);};
const son=async(x,n)=>{const l=await p.ok("l",api.get(w(`invoices?tab=all&limit=200&account=${x.a}`))); for(const r of l.invoices){const no=r.displayNo||r.number; if(!x.ad[no]) x.ad[no]=n;}};
const KIP=["bağsız","bağlı","peşin","tekYönSatış","tekYönAlış","kapalıDeğil"]; const X={}; s.gun("2026-11-02");
const kasa=async(x,k,m,g,f)=>p.kayit(x.a,k,m,g,f?{invoiceId:f}:{});
for(const k of KIP) X[k]={n:k,a:await p.cari(k),ad:{}};
for(const k of KIP){const x=X[k]; x.S=await p.fatura(x.a,"2026-11-02",10,k==="peşin"?{cash:[{amount:"1000",method:"cash"}],rest:"open"}:{rest:"open"},{kind:"sale",fiyat:100}); await son(x,"SATIŞ1000");}
s.gun("2026-11-03"); for(const k of KIP){const x=X[k]; if(k==="tekYönSatış") continue; x.A=await p.fatura(x.a,"2026-11-03",8,k==="peşin"?{cash:[{amount:"800",method:"cash"}],rest:"open"}:{rest:"open"},{kind:"purchase",fiyat:100}); await son(x,"ALIŞ800");}
s.gun("2026-11-05"); for(const k of KIP){const x=X[k]; if(k==="peşin") continue; const b=k==="bağlı"; await kasa(x,"in",k==="kapalıDeğil"?600:1000,"2026-11-05",b?x.S.id:""); if(x.A) await kasa(x,"out",k==="kapalıDeğil"?500:800,"2026-11-05",b?x.A.id:"");}
for(const k of KIP){console.log(k); await say(X[k],"ödemelerden sonra");}
s.gun("2026-11-10"); for(const k of KIP) if(k!=="tekYönAlış"){ await p.iade(X[k].a,X[k].S,"2026-11-10",3); await son(X[k],"SATIŞ İADESİ300"); }
for(const k of KIP){console.log(k); await say(X[k],"satış iadesi 300");}
s.gun("2026-11-11"); for(const k of KIP) if(X[k].A){ await p.iade(X[k].a,X[k].A,"2026-11-11",2); await son(X[k],"ALIŞ İADESİ200"); }
for(const k of KIP){console.log(k); await say(X[k],"alış iadesi 200");}
s.gun("2026-11-15"); for(const k of KIP) await kasa(X[k],"out",100,"2026-11-15"); for(const k of KIP){console.log(k); await say(X[k],"Ödeme 100 (iade bedelinden)");}
s.gun("2026-11-16"); for(const k of KIP) await kasa(X[k],"in",50,"2026-11-16"); for(const k of KIP){console.log(k); await say(X[k],"Tahsilat 50");}
console.log("Mutabakat",(await p.ok("m",api.get(w("ledger/integrity")))).ok); side.server.close(); process.exit(0);
