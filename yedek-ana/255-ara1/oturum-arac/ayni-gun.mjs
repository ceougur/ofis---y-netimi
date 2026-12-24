const K='/root/destek-ortam/ana-yk/aday8-255', surum=process.argv[2]; const { bootVersion } = await import(`${K}/test/guvenilirlik/surumler.mjs`); const { saat } = await import(`${K}/test/fixtures/para-254-ortak.mjs`);
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const W="/api/workspace", s=saat("2026-09-01"), d=mkdtempSync(path.join(tmpdir(),"ag-")); const e=await bootVersion(surum,{dataDir:`${d}/v`,backupDir:`${d}/y`,now:s.now,env:{HUKUK_LICENSE_URL:"http://127.0.0.1:9"}}); const api=await e.login();
const ok=async(n,p)=>{const r=await p; if(r.status!==200) throw new Error(`${n} ${r.status} ${JSON.stringify(r.data).slice(0,300)}`); return r.data;};
const fat=(C,g,t,v)=>ok("fatura",api.post(`${W}/invoices`,{kind:"sale",accountId:C,issueDate:g,lines:[{name:"Mal",qty:t/10,unitPrice:10,vatRate:0}],payment:{cash:[],cheques:[],endorse:[],rest:"open",dueDate:v},force:true}));
const kart=(C,t,g,ilk,n)=>api.post(`${W}/plans`,{name:`K${t}`,registeredOn:g,total:String(t),accountId:C,mode:"auto",count:String(n),firstDue:ilk,coversBalance:true});
const h=(C,kind,t,g)=>ok(kind,api.post(`${W}/accounts/${C}/entries`,{kind,amount:String(t),date:g,...(kind==="in"?{method:"cash"}:{}),similarOk:true}));
let g=1; const gun=()=>{ const x=`2026-09-${String(g+=1).padStart(2,"0")}`; s.gun(x); return x; };
const gor=async C=>{const a=await ok("a",api.get(`${W}/accounts/${C}`)); const p=await ok("p",api.get(`${W}/plans/${a.plans[0].id}`)); return `Kalan ${p.totals.remaining} · satırlar ${p.items.map(i=>i.remaining).join("+")} · bakiye ${a.totals.balance}`;};
for (const [ad,kind] of [["Alacak Yaz","credit"],["Tahsilat (faturasız)","in"]]) for (const ayni of [true,false]) for (const faturaGunu of ["aynı gün","önceki gün"]) {
  const C=(await ok("c",api.post(`${W}/accounts`,{name:`${ad}${g}`,type:"customer",registeredOn:"2026-09-01"}))).id; let x=gun(); await fat(C,x,900,"2026-10-20"); if (faturaGunu==="önceki gün") x=gun(); await ok("kart",kart(C,900,x,"2027-01-15",3)); if (!ayni) x=gun(); await h(C,kind,100,x);
  console.log(surum.padEnd(7),ad.padEnd(21),ayni?"kartla AYNI gün ":"ertesi gün      ",`fatura ${faturaGunu}`,"→",await gor(C)); }
await e.close(); process.exit(0);
