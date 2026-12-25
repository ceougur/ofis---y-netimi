const [,, KOK]=process.argv;
const { bootGO, must } = await import(`${KOK}/test/gider-odemesi-255-ortak.mjs`);
const yaz=(ad,o)=>console.log(`${ad} | ${typeof o==="string"?o:JSON.stringify(o)}`);
let go,api; let kotu=[]; const I="/api/workspace/invoices"; let no=0; const ids={};
const bos={cash:[],cheques:[],endorse:[],rest:"open"};
const yeni=async ad=>(ids[ad]=await go.cari(ad,"supplier"));
const alis=(id,brut,gun,pay={})=>must("alis",api.post(I,{kind:"purchase",accountId:id,number:`N${++no}`,issueDate:gun,lines:[{name:"Mal",qty:1000,unitPrice:brut/1200,discountRate:0,vatRate:20,expenseCode:"other"}],payment:{...bos,...pay},force:true,cashForce:true}));
const iade=async(f,brut,gun,cash=[])=>{const {lines,tryPayable,payable}=await must("f",api.get(`${I}/${f.id}`));const top=Number(tryPayable??payable);return must("iade",api.post(I,{kind:"purchase_return",originalId:f.id,issueDate:gun,lines:[{originLineId:lines[0].id,qty:Math.round(1000*brut/top)}],payment:{...bos,cash},force:true}));};
const den=async(ad,fn)=>{go=await bootGO();api=go.api;try{const C=await yeni(ad);await fn(C);const L=await go.adaylar();const r=L.items.filter(x=>x.accountId===C);const tek=[];for(const x of r){const [y]=(await go.adaylar(`?entryId=${x.entryId}`)).items;tek.push(y&&y.returnDue===x.returnDue&&y.amount===x.amount);}
 yaz(ad,[r.map(x=>`${x.date.slice(8)}:${x.amount}${x.returnDue?` UYARI ${x.returnDue}`:""}${x.code?` [${x.code}]`:""}`).join(" · "),`Tümünü Seç ${r.filter(x=>!x.code&&!x.returnDue).reduce((a,x)=>a+x.amount,0)}`,`tek=toplu ${tek.every(Boolean)}`,await go.bakiye(C)]);
 const s=await must("m",api.get("/api/workspace/ledger/integrity"));if(!s.ok)kotu.push([ad,s.checks.filter(x=>x.ok===false).map(x=>x.name)]);}catch(e){yaz(ad+" HATA",String(e.message).slice(0,300));}await go.server.close();};
const G=n=>`2026-10-${String(n).padStart(2,"0")}`;

const son=async(ad,C)=>{const L=(await go.adaylar()).items.filter(x=>x.accountId===C);const sec=L.filter(x=>!x.code&&!x.returnDue);const once=await go.bakiye(C);const r=await go.karsiliginiYaz(sec.map(x=>({entryId:x.entryId,amount:x.amount,expenseCode:"rent"})));yaz(ad+" yazinca",[`aday ${L.map(x=>x.amount+"/"+(x.returnDue||0)).join(",")}`,`secilen ${sec.length}`,r.status,`bakiye ${once} -> ${await go.bakiye(C)}`,`770 ${await go.hesap("770")}`,`320 ${await go.hesap("320")}`]);};
await den("J1 iki acik fatura",async C=>{const f=await alis(C,1200,G(1));await alis(C,600,G(2));await go.odeme(C,1200,G(5));await iade(f,360,G(10));await go.odeme(C,600,G(14));yaz("J1 kart",(await go.kart(C)).entries.map(e=>[e.date.slice(8),e.kind,e.amount,e.avansLeft??""].join(" ")));await son("J1",C);});
await den("J2 sonraki alis tam odenir",async C=>{const f=await alis(C,1200,G(1));await go.odeme(C,1200,G(5));await iade(f,360,G(10));await alis(C,600,G(15));await go.odeme(C,600,G(20));await son("J2",C);});
await den("J3 sonraki iki alis tam odenir",async C=>{const f=await alis(C,1200,G(1));await go.odeme(C,1200,G(5));await iade(f,360,G(10));await alis(C,600,G(15));await go.odeme(C,600,G(16));await alis(C,900,G(20));await go.odeme(C,900,G(25));await son("J3",C);});
await den("J4 iade yok (kontrol)",async C=>{await alis(C,600,G(15));await go.odeme(C,960,G(20));await son("J4",C);});
yaz("KOTU MUTABAKAT",kotu);process.exit(0);
