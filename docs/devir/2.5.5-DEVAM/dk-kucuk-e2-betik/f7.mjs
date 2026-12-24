import {readFileSync} from "node:fs";import vm from "node:vm";
const D={"2.5.4":"/root/destek-ortam/dk-kucuk-e2/v254w.js",onceki:"/root/destek-ortam/dk-kucuk-e2/eski/client/assets/hof-whatsapp.js",yeni:process.cwd()+"/client/assets/hof-whatsapp.js"};
const HOF={formatMoney:v=>v.toLocaleString("tr-TR",{minimumFractionDigits:2})+" ₺",formatDate:i=>i.split("-").reverse().join(".")};
const M=Object.fromEntries(Object.entries(D).map(([k,f])=>{const s=readFileSync(f,"utf8").replace(/\r\n/g,"\n");const a=s.indexOf("  const money ="),b=s.indexOf("  const waUrl =");return[k,vm.runInNewContext(`(()=>{const HOF=H;${s.slice(a,b)};return{render,TEMPLATES}})()`,{H:HOF})]}));
const n={dueDate:"2027-01-10",amount:500},o={count:2,amount:750},l={date:"2026-12-01",amount:100};
const K={borclu:{name:"Ali Can",balance:1500},borclu_taksit:{name:"Ali Can",balance:1500,next:n},gecikmis:{name:"Ali Can",balance:1500,next:n,overdue:o,lastPayment:l},alacakli:{name:"Ali Can",balance:-300},sifir:{name:"Ali Can",balance:0},alacakli_gecikmis:{name:"Ali Can",balance:-300,overdue:o},sifir_taksit:{name:"Ali Can",balance:0,next:n}};
for(const t of ["reminder","overdue","thanks","campaign"])for(const[k,p]of Object.entries(K)){for(const f of ["Demo Ltd.",""]){const x=M.yeni.render(M.yeni.TEMPLATES.find(i=>i.id===t).text,p,f),e=M.onceki.render(M.onceki.TEMPLATES.find(i=>i.id===t).text,p,f);if(f||t!=="campaign")console.log(x===e?"=":"*",t,k,f?"":"(firmasız)",JSON.stringify(x));}}
console.log("--- kullanıcı şablonu (2.5.4 hazır metni / kendi metni): 2.5.4 = yeni?");
const S=[...M["2.5.4"].TEMPLATES.map(t=>t.text),"Merhaba {Ad}, Vadesi: {Vadesi Geçen}. Güncel {Borç Durumu} {Bakiye}","{Ad},{Vadesi Geçen} Güncel","Sayın {Ad}, Güncel {Borç Durumu} {Bakiye} {Sıradaki Taksit} {Son Ödeme} {Firma}"];
let f=0;for(const s of S)for(const p of Object.values(K)){const a=M["2.5.4"].render(s,p,"F"),b=M.yeni.render(s,p,"F");if(a!==b){f++;console.log(JSON.stringify([s,a,b]));}}console.log("farklı",f,"/",S.length*7);
const u="Sayın {Ad},{Vadesi Geçen Cümlesi} Güncel durumunuz {Bakiye}.";console.log("yeni hazır metinden türetilmiş kayıt:",M.onceki.render(u,K.sifir,"F"),"|",M.yeni.render(u,K.sifir,"F"));
