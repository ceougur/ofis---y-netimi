// Kartın üstündeki Kalan = taksit satırlarının kalanları toplamı mı (S-254-KART-KALAN = B'nin amacı). Rastgele: fatura / kart (Mevcut Borç, Yeni Borç, taksitli fatura) / Alacak Yaz / alış / iade / tahsilat; aynı gün, ertesi gün, geriye tarihli.
// Kullanım: node kart-esit.mjs <kod ağacı> <v2.5.4|guncel> <tohum> <cari sayısı>
const [,, K, surum, t0, adet] = process.argv; const { bootVersion } = await import(`${K}/test/guvenilirlik/surumler.mjs`); const { saat } = await import(`${K}/test/fixtures/para-254-ortak.mjs`);
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const W="/api/workspace", s=saat("2026-09-02"), d=mkdtempSync(path.join(tmpdir(),"ke-")); const e=await bootVersion(surum,{dataDir:`${d}/v`,backupDir:`${d}/y`,now:s.now,env:{HUKUK_LICENSE_URL:"http://127.0.0.1:9"}}); const api=await e.login();
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; const r=rng(Number(t0)*7919+1); const R=(a,b)=>a+Math.floor(r()*(b-a+1));
let gn=0; const G=n=>new Date(Date.UTC(2026,8,2+n)).toISOString().slice(0,10); const ileri=()=>{ gn+=1; s.gun(G(gn)); };
const say={}; const art=k=>{say[k]=(say[k]||0)+1;}; const ornek={}; let no=0;
for (let c=0;c<Number(adet);c+=1) {
  ileri(); const bas=gn; const C=(await api.post(`${W}/accounts`,{name:`M${c}`,type:"customer",registeredOn:G(bas)})).data.id; const iz=[]; const F=[]; const g=()=>G(r()<0.25&&gn>bas?R(bas,gn):gn);
  const satir=t=>[{name:"Mal",qty:t/10,unitPrice:10,vatRate:0}]; const bos={cash:[],cheques:[],endorse:[]};
  const isler={
    fatura:async()=>{const t=R(2,9)*100,x=g(); const q=await api.post(`${W}/invoices`,{kind:"sale",accountId:C,issueDate:x,lines:satir(t),payment:{...bos,rest:"open",dueDate:G(gn+R(1,60))},force:true}); if(q.status===200) F.push({id:q.data.id,t}); return `${x} fatura ${t}`+(q.status===200?"":" RET");},
    taksitliFatura:async()=>{const t=R(3,9)*100,x=G(gn); const q=await api.post(`${W}/invoices`,{kind:"sale",accountId:C,issueDate:x,lines:satir(t),payment:{...bos,rest:"installments",installments:{mode:"auto",count:3,firstDue:G(gn+30),everyMonths:1}},force:true}); return `${x} taksitli fatura ${t}`+(q.status===200?"":" RET");},
    kart:async()=>{const a=(await api.get(`${W}/accounts/${C}`)).data; const t=Math.max(100,Math.round(a.totals.balance*(r()<0.6?1:r())/10)*10); const q=await api.post(`${W}/plans`,{name:"K",registeredOn:G(gn),total:String(t),accountId:C,mode:"auto",count:"3",firstDue:G(gn+R(20,70)),coversBalance:true}); return `${G(gn)} Mevcut Borç kartı ${t}`+(q.status===200?"":" RET");},
    yeniKart:async()=>{const t=R(3,9)*100; const q=await api.post(`${W}/plans`,{name:"Y",registeredOn:G(gn),total:String(t),accountId:C,mode:"auto",count:"3",firstDue:G(gn+R(20,70)),coversBalance:false}); return `${G(gn)} Yeni Borç kartı ${t}`+(q.status===200?"":" RET");},
    alacak:async()=>{const t=R(1,40)*10,x=g(); const q=await api.post(`${W}/accounts/${C}/entries`,{kind:"credit",amount:String(t),date:x,similarOk:true}); return `${x} Alacak Yaz ${t}`+(q.status===200?"":" RET");},
    alis:async()=>{const t=R(1,30)*10,x=g(); const q=await api.post(`${W}/invoices`,{scenario:"expense_purchase",accountId:C,number:`A${no+=1}`,issueDate:x,pricesIncludeVat:false,lines:[{name:"Gider",qty:1,unitPrice:t,vatRate:0}],payment:{rest:"open"},force:true}); return `${x} alış ${t}`+(q.status===200?"":" RET");},
    tahsilat:async()=>{const t=R(1,50)*10,x=g(); const q=await api.post(`${W}/accounts/${C}/entries`,{kind:"in",amount:String(t),date:x,method:"cash",similarOk:true}); return `${x} tahsilat ${t}`+(q.status===200?"":" RET");},
    iade:async()=>{ if(!F.length) return ""; const f=F[R(0,F.length-1)],x=G(gn); const l=(await api.get(`${W}/invoices/${f.id}`)).data.lines?.[0]; const q=await api.post(`${W}/invoices`,{kind:"sale_return",accountId:C,originalId:f.id,issueDate:x,lines:[{name:"Mal",qty:R(1,f.t/20),unitPrice:10,vatRate:0,originLineId:l?.id}],payment:{...bos,rest:"open"},force:true}); return `${x} iade`+(q.status===200?"":" RET");},
  };
  iz.push(await isler[r()<0.75?"fatura":"yeniKart"]());
  for (let k=R(3,7);k>0;k-=1) { if (r()<0.55) ileri(); const w=r(); const ad=w<0.15?"fatura":w<0.4?"kart":w<0.47?"yeniKart":w<0.52?"taksitliFatura":w<0.7?"alacak":w<0.8?"alis":w<0.92?"tahsilat":"iade"; const y=await isler[ad](); if (y) iz.push(y); }
  const a=(await api.get(`${W}/accounts/${C}`)).data; let kotu=""; let toplam=0;
  for (const p of a.plans||[]) { const q=(await api.get(`${W}/plans/${p.id}`)).data; const sum=Math.round(q.items.reduce((t,i)=>t+Number(i.remaining||0),0)*100)/100+Number(q.totals.unplannedRemaining||0); toplam+=Number(q.totals.remaining); art("kart"); if (Math.abs(sum-q.totals.remaining)>0.005) kotu+=` [${q.coversBalance?"Mevcut":q.invoiceId?"taksitli fatura":"Yeni"} ${q.totals.total}: üst ${q.totals.remaining} · satırlar ${sum} · alacak ${q.totals.nettedNote||0} alış ${q.totals.nettedBuy||0} iade ${q.totals.returned||0} tahsil ${q.totals.paid}]`; }
  if (kotu) { art("EŞİT DEĞİL cari"); const tur=iz.filter(x=>!x.endsWith("RET")).map(x=>x.slice(11).replace(/ [\d.]+$/,"")).filter(x=>!/^(fatura|Mevcut|Yeni|taksitli)/.test(x)); const an=[...new Set(tur)].sort().join("+"); art(`neden adayı: ${an}`); if (!ornek[an]||ornek[an].iz.length>iz.length) ornek[an]={iz,kotu,b:a.totals.balance}; } else art("eşit cari");
}
console.log(surum, JSON.stringify(say)); for (const [an,o] of Object.entries(ornek).sort((x,y)=>x[1].iz.length-y[1].iz.length).slice(0,Number(process.env.ORNEK||6))) console.log(`\n${an} · bakiye ${o.b}\n  ${o.iz.join("\n  ")}\n  →${o.kotu}`);
const m=(await api.get(`${W}/ledger/integrity`)).data; console.log("Mutabakat", m.ok); await e.close(); process.exit(0);
