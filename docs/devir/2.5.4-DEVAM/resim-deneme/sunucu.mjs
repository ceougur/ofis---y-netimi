// Deneme sunucusu: "program" sayfası (güvenli olmayan LAN adresi de denenir) + "sohbet" sayfası (WhatsApp Web yerine; yapıştırmada gelen dosyaları yazar).
import http from "node:http";
import zlib from "node:zlib";
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const parca = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); const u = Buffer.alloc(4); u.writeUInt32BE(d.length); const s = Buffer.alloc(4); s.writeUInt32BE(crc(b)); return Buffer.concat([u, b, s]); };
export const png = (r, g, b, w = 1600, h = 1200) => { const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; const satir = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [r, g, b]).flat())]); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parca("IHDR", ih), parca("IDAT", zlib.deflateSync(Buffer.concat(Array.from({ length: h }, () => satir)))), parca("IEND", Buffer.alloc(0))]); };
export const RESIM = { 1: png(200, 40, 40), 2: png(40, 160, 60), 3: png(40, 70, 200) };
const PROGRAM = `<!doctype html><meta charset=utf-8><title>program</title><style>body{margin:20px;font:16px sans-serif}img{width:160px;height:120px}</style>
<div id=secim><img src=/resim/1.png><img src=/resim/2.png><img src=/resim/3.png></div>
<div id=dugmeler></div><pre id=log></pre>
<script>
const NO=[1,2,3];let dosya=[],data=[],tekBlob=null,cerceve=null;window.sonuc={};
const oku=b=>new Promise(c=>{const r=new FileReader();r.onload=()=>c(r.result);r.readAsDataURL(b)});
(async()=>{for(const n of NO){const b=await(await fetch('/resim/'+n+'.png')).blob();dosya.push(new File([b],'foto-'+n+'.png',{type:'image/png'}));data.push(await oku(b));}
 const im=await Promise.all(dosya.map(f=>createImageBitmap(f)));const c=document.createElement('canvas');c.width=1600*2;c.height=1200*2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);im.forEach((m,i)=>x.drawImage(m,(i%2)*1600,Math.floor(i/2)*1200));
 tekBlob=await new Promise(z=>c.toBlob(z,'image/png'));
 cerceve=document.createElement('iframe');cerceve.style.cssText='width:200px;height:150px';cerceve.src=URL.createObjectURL(tekBlob);await new Promise(z=>{cerceve.onload=z;document.body.append(cerceve)});
 document.title='hazir';})().catch(e=>{document.title='HATA '+e.message});
const olayla=dolum=>{let k=null;const h=e=>{e.preventDefault();dolum(e.clipboardData);k={turler:[...e.clipboardData.types],dosya:e.clipboardData.files.length};};document.addEventListener('copy',h,{once:true});const ok=document.execCommand('copy');document.removeEventListener('copy',h);return{ok,yazilirken:k}};
const YOL={
 'coklu-dosya':()=>olayla(d=>{for(const f of dosya)d.items.add(f)}),
 'coklu-dosya-html':()=>olayla(d=>{for(const f of dosya)d.items.add(f);d.setData('text/html',data.map(u=>'<img src="'+u+'">').join(''))}),
 'html3':()=>olayla(d=>d.setData('text/html',data.map(u=>'<img src="'+u+'">').join(''))),
 'secili-uc-resim':()=>{const s=getSelection();s.removeAllRanges();const r=document.createRange();r.selectNodeContents(document.getElementById('secim'));s.addRange(r);const ok=document.execCommand('copy');s.removeAllRanges();return{ok}},
 'coklu-item':async()=>{if(!navigator.clipboard)return{ok:false,neden:'navigator.clipboard yok (güvenli olmayan adres)'};await navigator.clipboard.write(dosya.map(f=>new ClipboardItem({'image/png':f})));return{ok:true}},
 'tek-gorsel-api':async()=>{if(!navigator.clipboard)return{ok:false,neden:'navigator.clipboard yok (güvenli olmayan adres)'};await navigator.clipboard.write([new ClipboardItem({'image/png':tekBlob})]);return{ok:true}},
 'tek-gorsel-cerceve':()=>{cerceve.contentWindow.focus();const ok=cerceve.contentDocument.execCommand('copy');return{ok,turu:cerceve.contentDocument.contentType}},
 'temizle':()=>olayla(d=>d.setData('text/plain','bos')),
};
for(const ad of Object.keys(YOL)){const b=document.createElement('button');b.id='y-'+ad;b.textContent=ad;b.onclick=async()=>{let s;try{s=await YOL[ad]()}catch(e){s={ok:false,neden:e.name+': '+e.message}}window.sonuc[ad]=s;document.getElementById('log').textContent=JSON.stringify(window.sonuc)};document.getElementById('dugmeler').append(b);}
</script>`;
const SOHBET = `<!doctype html><meta charset=utf-8><title>sohbet</title><style>body{margin:0;font:16px sans-serif}#alan{height:80vh;border:4px dashed #888;padding:20px}</style><div id=alan contenteditable></div>
<script>window.gelen=[];document.addEventListener('paste',async e=>{e.preventDefault();const d=e.clipboardData,html=d.getData('text/html'),f=[...d.files],k={turler:[...d.types],htmlResim:html.split('<img').length-1,dosya:[]};
for(const x of f){let boy='';try{const m=await createImageBitmap(x);boy=m.width+'x'+m.height}catch(h){boy='açılamadı'}k.dosya.push({ad:x.name,tur:x.type,bayt:x.size,boy})}gelen.push(k)});</script>`;
export const baslat = port => new Promise(coz => { const s = http.createServer((q, y) => { const m = /^\/resim\/(\d)\.png/.exec(q.url); if (m) { y.writeHead(200, { "content-type": "image/png", "cache-control": "no-store" }); return y.end(RESIM[m[1]]); } y.writeHead(200, { "content-type": "text/html; charset=utf-8" }); y.end(q.url.startsWith("/sohbet") ? SOHBET : PROGRAM); }).listen(port, "0.0.0.0", () => coz(s)); });
