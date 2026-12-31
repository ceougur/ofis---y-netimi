process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const X = await import(`${process.argv[2]}/test/fixtures/ikiz-255-ortak.mjs`); const { taksitliFatura, iade, once, elle, kos,sorgu } = X;
const dok=(ad)=>elle(ad[0],async(p,o)=>{const f=o.dosya;});
const H={A:{adim:[taksitliFatura("01.12", 900, 3, "10.01"), once(iade("04.01", 0, 300)),elle("12.01",async(p,o)=>{const r=await p.api.post(p.w(`invoices/${o.i[0]}/cancel`),{reason:"v",force:true,cashForce:true,stockForce:true});console.log("iptal",r.status,JSON.stringify(r.data).slice(0,300),r.error||"");})]}};
await kos({devirli:true,hucreler:H,okumalar:["2027-01-20"],raporlu:false,mutabakat:false,sonra:async({p,O,dosya})=>{const f=typeof dosya==="function"?dosya():dosya;
 for(const [t,q] of [["account_entries","SELECT id,kind,amount,date,source,due_date,invoice_id,devir_role,note FROM account_entries"],["plans","SELECT id,total,status,covers_balance,invoice_id,devir_run,devir_open_minor FROM plans"],["items","SELECT seq,due_date,amount FROM plan_items"],["pe","SELECT id,kind,amount,date FROM plan_entries"],["refs","SELECT src_table,field,doc_no,archive_id,devir_run FROM archive_refs"],["inv","SELECT id,kind,status,original_id,payment_json FROM invoices"]])console.log(t,JSON.stringify(sorgu(f,q),null,0).slice(0,1500));
 console.log(JSON.stringify(await p.oku(O.A.C)),JSON.stringify(await p.hareketler(O.A.C)));const m=await p.api.get(p.w("ledger/integrity"));console.log("mutabakat",m.data.ok,JSON.stringify(m.data.checks.filter(c=>c.ok===false)).slice(0,600));}});
process.exit(0);
