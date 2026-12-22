// Tek dosyalık deneme sayfası üretir (yerlesim.mjs içine gömülür). Kullanım: node deneme-uret.mjs <çıktı.html>
import fs from "node:fs";
const yer = fs.readFileSync(new URL("./yerlesim.mjs", import.meta.url), "utf8").replace("export function", "function");
const html = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>WhatsApp Resim Denemesi</title>
<style>
:root{--ink:#142b25;--soft:#2c4a40;--muted:#64766f;--border:#d9e6de;--strong:#c3d8cb;--bg:#f7f5f0;--accent:#1f6a50;--hover:#17563f;--accent-soft:#e6f3eb;--danger:#b3473a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "DM Sans",ui-sans-serif,system-ui,"Segoe UI",sans-serif}
main{max-width:880px;margin:0 auto;padding:28px 16px 48px}h1{font-size:24px;margin:0 0 4px}p{margin:0 0 18px;color:var(--soft)}
.kart{background:#fff;border:1px solid var(--border);border-radius:14px;padding:18px;margin-bottom:16px}
.liste{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:0;padding:0;list-style:none}
.liste label{display:block;border:2px solid var(--border);border-radius:10px;overflow:hidden;cursor:pointer;background:#fff}
.liste label:has(input:checked){border-color:var(--accent)}.liste label:focus-within{outline:3px solid rgba(47,132,101,.28)}
.liste img{display:block;width:100%;height:104px;object-fit:cover}.liste span{display:flex;gap:8px;align-items:center;padding:8px 10px;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.liste input{accent-color:var(--accent);width:16px;height:16px;flex:none}
button{font:inherit;font-weight:600;border-radius:10px;padding:11px 18px;cursor:pointer;border:1px solid var(--strong);background:#fff;color:var(--ink)}
button.ana{background:var(--accent);border-color:var(--accent);color:#fff;font-size:17px;padding:14px 22px}button.ana:hover{background:var(--hover)}button:disabled{opacity:.5;cursor:default}
button:focus-visible{outline:3px solid rgba(47,132,101,.4);outline-offset:2px}.satir{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:16px}
#onizleme{display:block;max-width:100%;max-height:420px;margin:0 auto;border:1px solid var(--border);border-radius:8px;background:#fff}
#sonuc{margin:14px 0 0;padding:12px 14px;border-radius:10px;background:var(--accent-soft);color:var(--ink);font-weight:600}#sonuc.hata{background:#fdeeeb;color:var(--danger)}#sonuc:empty{display:none}
.not{font-size:14px;color:var(--muted);margin:10px 0 0}iframe{position:absolute;width:1px;height:1px;border:0;opacity:0;left:0;top:0}
</style></head><body><main>
<h1>WhatsApp Resim Denemesi</h1><p>Seçili resimler tek görselde birleşir. Düğmeye basın, sonra WhatsApp'ta bir sohbette Ctrl+V yapın.</p>
<section class="kart"><ul class="liste" id="liste"></ul><div class="satir"><button type="button" id="sec">Kendi Resimlerimi Seç</button><input type="file" id="dosya" accept="image/*" multiple hidden></div>
<p class="not">Resimler bilgisayarınızdan çıkmaz. Klasörden seçmek yalnız bu denemede gerekir; programda belgelerden işaretleyeceksiniz.</p></section>
<section class="kart"><img id="onizleme" alt="WhatsApp'a gidecek görsel"><div class="satir"><button type="button" class="ana" id="kopyala" disabled>WhatsApp İçin Kopyala</button></div><div id="sonuc" role="status"></div></section>
</main><script>
${yer}
const $=id=>document.getElementById(id),yaz=(m,h)=>{$('sonuc').textContent=m;$('sonuc').className=h?'hata':''};
let resimler=[],hazir=null,cerceve=null,sira=0;
function ornek(ad,ciz,w=1600,h=1200){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');ciz(x,w,h);return new Promise(z=>c.toBlob(b=>z(new File([b],ad+'.jpg',{type:'image/jpeg'})),'image/jpeg',.92))}
const k=(x,r,a,b,w,h)=>{x.fillStyle=r;x.fillRect(a,b,w,h)};
const ORNEK=[['Salon',(x,w,h)=>{k(x,'#efe6d6',0,0,w,h);k(x,'#b98b5e',0,h*.72,w,h*.28);k(x,'#bfe0f2',w*.58,h*.12,w*.32,h*.36);k(x,'#fff',w*.735,h*.12,w*.01,h*.36);k(x,'#2f6d62',w*.08,h*.5,w*.42,h*.16);k(x,'#25584f',w*.08,h*.62,w*.42,h*.16);k(x,'#7a5233',w*.58,h*.68,w*.26,h*.05)}],
['Mutfak',(x,w,h)=>{k(x,'#f3f1ec',0,0,w,h);k(x,'#d9d2c3',0,h*.8,w,h*.2);k(x,'#3f5e74',w*.05,h*.1,w*.6,h*.2);k(x,'#3f5e74',w*.05,h*.52,w*.6,h*.3);k(x,'#e9e4da',w*.05,h*.48,w*.6,h*.04);k(x,'#c9ced2',w*.72,h*.18,w*.2,h*.64);k(x,'#8b9298',w*.735,h*.3,w*.01,h*.2)}],
['Yatak Odası',(x,w,h)=>{k(x,'#e7e2ee',0,0,w,h);k(x,'#a77f5b',0,h*.76,w,h*.24);k(x,'#6b4b35',w*.2,h*.34,w*.6,h*.16);k(x,'#fbfaf7',w*.2,h*.48,w*.6,h*.3);k(x,'#7f8fb8',w*.2,h*.58,w*.6,h*.2);k(x,'#fff',w*.25,h*.44,w*.2,h*.08);k(x,'#fff',w*.55,h*.44,w*.2,h*.08)}],
['Balkon',(x,w,h)=>{k(x,'#9fd0ee',0,0,w,h);k(x,'#6fa56a',0,h*.5,w,h*.2);k(x,'#d5cdbf',0,h*.7,w,h*.3);for(let i=0;i<14;i++)k(x,'#4c4c4c',w*(.02+i*.074),h*.42,w*.012,h*.34);k(x,'#4c4c4c',0,h*.41,w,h*.025);k(x,'#b5583c',w*.68,h*.62,w*.12,h*.14)}]];
async function ekle(dosyalar,secili){let acilmayan=0;for(const d of dosyalar){try{const b=await createImageBitmap(d);resimler.push({ad:d.name.replace(/\\.[^.]+$/,''),b,url:URL.createObjectURL(d),sec:secili})}catch{acilmayan++}}ciz();return acilmayan}
function ciz(){$('liste').replaceChildren(...resimler.map(r=>{const li=document.createElement('li'),l=document.createElement('label'),im=new Image(),s=document.createElement('span'),i=document.createElement('input');im.src=r.url;im.alt='';i.type='checkbox';i.checked=r.sec;i.onchange=()=>{r.sec=i.checked;birlestir()};s.append(i,r.ad);l.append(im,s);li.append(l);return li}));birlestir()}
async function birlestir(){const no=++sira,sec=resimler.filter(r=>r.sec);hazir=null;$('kopyala').disabled=true;yaz('');if(!sec.length){$('onizleme').hidden=true;return}
 const y=yerlestir(sec.map(r=>({w:r.b.width,h:r.b.height}))),c=document.createElement('canvas');c.width=y.w;c.height=y.h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,y.w,y.h);x.imageSmoothingQuality='high';sec.forEach((r,i)=>{const q=y.kutu[i];x.drawImage(r.b,q.x,q.y,q.w,q.h)});
 const b=await new Promise(z=>c.toBlob(z,'image/png'));if(no!==sira)return;const u=URL.createObjectURL(b);$('onizleme').hidden=false;$('onizleme').src=u;
 cerceve?.remove();const f=document.createElement('iframe');f.src=u;f.tabIndex=-1;f.setAttribute('aria-hidden','true');await new Promise(z=>{f.onload=z;f.onerror=z;document.body.append(f)});if(no!==sira){f.remove();return}
 cerceve=f;hazir=b;window.boyut=y.w+'x'+y.h;$('kopyala').disabled=false}
async function kopyala(b){if(window.isSecureContext&&navigator.clipboard?.write&&!window.zorlaCerceve){await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);return 'pano'}
 cerceve.contentWindow.focus();if(!cerceve.contentDocument.execCommand('copy'))throw Error('tarayıcı kopyalamaya izin vermedi');window.focus();return 'çerçeve'}
$('kopyala').onclick=async()=>{if(!hazir)return;const n=resimler.filter(r=>r.sec).length;try{window.yol=await kopyala(hazir);yaz((n>1?n+' resim tek görselde kopyalandı.':'Resim kopyalandı.')+" Şimdi WhatsApp'ta sohbeti açıp Ctrl+V yapın.")}catch(e){yaz('Kopyalanamadı: '+e.message,true)}};
$('sec').onclick=()=>$('dosya').click();$('dosya').onchange=async e=>{const d=[...e.target.files];e.target.value='';if(!d.length)return;resimler=[];const a=await ekle(d,true);if(a)yaz(a+' resim bu tarayıcıda açılamadı.',true)};
(async()=>{const d=[];for(const [ad,c] of ORNEK)d.push(await ornek(ad,c));await ekle(d,true);window.basladi=true})();
</script></body></html>`;
fs.writeFileSync(process.argv[2], html);
console.log(process.argv[2], html.length);
