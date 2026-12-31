import { writeFileSync } from "node:fs";
const A=process.env.AGAC; const { kur, T, W } = await import(`${A}/test/fixtures/teklif-258.mjs`); const { pdfText } = await import(`${A}/test/banka-210-ortak.mjs`);
const k=await kur({time:"2027-01-10T09:00:00"}); const a=k.admin; const D=r=>r.data.data??r.data;
const L=[{name:"Mutfak dolabı",qty:1,unit:"Adet",unitPrice:30000,vatRate:20}];
// 1) var olan carinin adresi dolu, il/ilçesi boş; teklifte başka şubenin adresi
const c=await k.cari("Ahmet Yılmaz",{phone:"0532 111 22 33",address:"Kızılay Cad. 5 Çankaya Ankara"});
const t=D(await a.post(T,{kind:"offer",party:{name:"Ahmet Yılmaz",phone:"0532 111 22 33",address:"Bağdat Cad. 10",district:"Kadıköy",city:"İstanbul"},lines:L}));
const r=D(await a.post(`${T}/${t.id}/accept`,{updatedAt:t.updatedAt,accountId:c.id}));
console.log("1 sipariş alıcısı",JSON.stringify(r.order.party));
const p=await a.raw("GET",`${T}/${r.order.id}/belge.pdf`); writeFileSync("b6-siparis.pdf",p.buffer);
console.log("1 PDF", pdfText(p.buffer).split("\n").filter(x=>/Kızılay|Kadıköy|Bağdat/.test(x)).join(" | ").slice(0,400));
console.log("cari kartı", JSON.stringify((({address,city,district})=>({address,city,district}))(D(await a.get(`${W}/accounts/${c.id}`)).account??D(await a.get(`${W}/accounts/${c.id}`)))));
// 2) telefonla bulunan başka kişi: vergi no firmadan gelir
const c2=await k.cari("Hasan Demir",{phone:"0533 444 55 66"});
const t2=D(await a.post(T,{kind:"offer",party:{name:"Demir Yapı Ltd. Şti.",phone:"0533 444 55 66",taxNo:"1234567890",taxOffice:"Kadıköy"},lines:L}));
const r2=D(await a.post(`${T}/${t2.id}/accept`,{updatedAt:t2.updatedAt,accountId:c2.id})); console.log("2",JSON.stringify(r2.order.party));
// 3) reddedildi → cari silinir → ret geri alınır → kabul
const c3=await k.cari("Veli Kaya",{taxNo:"1234567890",address:"Eski Cad. 1",city:"İzmir"}); const c4=await k.cari("Selim Ak",{address:"Yeni Cad. 9"});
let t3=D(await a.post(T,{kind:"offer",accountId:c3.id,lines:L})); console.log("3 cari sil (bekliyor)",(await a.del(`${W}/accounts/${c3.id}`)).status);
t3=D(await a.post(`${T}/${t3.id}/reject`,{updatedAt:t3.updatedAt})); console.log("cari sil",(await a.del(`${W}/accounts/${c3.id}`)).status); t3=D(await a.post(`${T}/${t3.id}/reopen`,{updatedAt:t3.updatedAt})); console.log(t3.state,t3.accountDeleted);
const r3=await a.post(`${T}/${t3.id}/accept`,{updatedAt:t3.updatedAt,accountId:c4.id}); console.log("3",r3.status,JSON.stringify(D(r3).order?.party));
// 4) KDV dahil + iskonto + döviz PDF
const t4=D(await a.post(T,{kind:"offer",party:{name:"Dolar Müşterisi"},currency:"USD",rate:"41,25",pricesIncludeVat:true,discountRate:"7,5",paymentTerms:"Yarısı peşin",note:"Satır 1\nSatır 2",lines:[{name:"Kapı",qty:"2,5",unit:"M²",unitPrice:"1.234,56",vatRate:20,discountRate:10},{name:"Montaj",qty:1,unitPrice:100,vatRate:10}]}));
console.log("4",JSON.stringify(t4.totals)); const p4=await a.raw("GET",`${T}/${t4.id}/belge.pdf`); writeFileSync("b6-usd.pdf",p4.buffer); console.log(pdfText(p4.buffer));
await k.server.close();
