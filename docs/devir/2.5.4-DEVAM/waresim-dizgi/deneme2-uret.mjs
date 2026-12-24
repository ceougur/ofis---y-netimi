// İkinci deneme sayfası: resimler tek görselde + kart bilgileri (mesaj yazısı olarak ya da görselin içinde) + sohbeti açma. Kullanım: node deneme2-uret.mjs <çıktı.html> [foto.json]
import fs from "node:fs";
const yer = fs.readFileSync(new URL("./yerlesim.mjs", import.meta.url), "utf8").replaceAll("export function", "function");
const foto = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], "utf8")) : [];
const html = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>WhatsApp Resim ve Bilgi Denemesi</title>
<style>
:root{--ink:#142b25;--soft:#2c4a40;--muted:#5b6d66;--border:#d9e6de;--strong:#c3d8cb;--bg:#f7f5f0;--accent:#1f6a50;--hover:#17563f;--accent-soft:#e6f3eb;--danger:#b3473a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "DM Sans",ui-sans-serif,system-ui,"Segoe UI",sans-serif}
main{max-width:980px;margin:0 auto;padding:28px 16px 48px}h1{font-size:24px;margin:0 0 4px}h2{font-size:17px;margin:0 0 12px}p{margin:0 0 18px;color:var(--soft)}
.kart{background:#fff;border:1px solid var(--border);border-radius:14px;padding:18px;margin-bottom:16px}
.liste{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:0;padding:0;list-style:none}
.liste label{display:block;border:2px solid var(--border);border-radius:10px;overflow:hidden;cursor:pointer;background:#fff}
.liste label:has(input:checked){border-color:var(--accent)}.liste label:focus-within{outline:3px solid rgba(47,132,101,.28)}
.liste img{display:block;width:100%;height:104px;object-fit:cover}.liste span{display:flex;gap:8px;align-items:center;padding:8px 10px;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
input[type=checkbox],input[type=radio]{accent-color:var(--accent);width:16px;height:16px;flex:none;margin:0}
.alanlar{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:2px 20px;margin:0;padding:0;list-style:none}
.alanlar label,.yol label{display:flex;gap:9px;align-items:center;padding:6px 0;font-size:15px;cursor:pointer}.alanlar b{font-weight:600}
.tik{display:flex;gap:9px;align-items:center;font-size:15px;font-weight:600;cursor:pointer}.tik .not{margin:0;font-weight:400}
fieldset.yol{border:0;border-top:1px solid var(--border);margin:14px 0 0;padding:14px 0 0;display:flex;flex-wrap:wrap;gap:0 26px}.yol legend{float:left;width:100%;padding:0;font-weight:600;font-size:15px}
button{font:inherit;font-weight:600;border-radius:10px;padding:11px 18px;cursor:pointer;border:1px solid var(--strong);background:#fff;color:var(--ink)}
button.ana{background:var(--accent);border-color:var(--accent);color:#fff;font-size:17px;padding:13px 22px}button.ana:hover{background:var(--hover)}button:disabled{opacity:.5;cursor:default}
button:focus-visible,input[type=tel]:focus-visible{outline:3px solid rgba(47,132,101,.4);outline-offset:2px}.satir{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:16px}
.son{display:grid;grid-template-columns:auto minmax(0,1fr);gap:36px;align-items:start}@media(max-width:760px){.son{grid-template-columns:1fr}}
.telefon{width:340px;max-width:100%;height:716px;border:9px solid #1c1f1e;border-radius:42px;overflow:hidden;background:#efe7de;display:flex;flex-direction:column;margin:0 auto}
.telefon .ust{height:50px;flex:none;background:#fff;border-bottom:1px solid #ddd;display:flex;align-items:center;gap:10px;padding:0 16px;font-weight:600;font-size:14px}.telefon .ust i{width:30px;height:30px;border-radius:50%;background:#c3d8cb}
.telefon .sohbet{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:7px 8px}.telefon .alt{height:44px;flex:none;padding:5px 8px 8px}.telefon .alt div{height:100%;border-radius:18px;background:#fff;color:#8a9691;font-size:13px;display:flex;align-items:center;padding:0 14px}
.balon{background:#fff;border-radius:10px;padding:3px;width:78%;box-shadow:0 1px 1px rgba(0,0,0,.12)}.balon img{display:block;width:100%;border-radius:8px;background:#fff}.balon .yazi{padding:5px 6px 4px;font-size:13.5px;line-height:1.36;white-space:pre-wrap;overflow-wrap:anywhere}.balon .yazi:empty{display:none}
.telefon.acik{background:#000}.telefon.acik .ust,.telefon.acik .alt,.telefon.acik .yazi{display:none}.telefon.acik .sohbet{padding:0}.telefon.acik .balon{width:100%;height:100%;padding:0;background:none;box-shadow:none}.telefon.acik img{height:100%;object-fit:contain;border-radius:0;background:#000}
#gorunum{display:block;margin:12px auto 0;padding:8px 14px;font-size:14px}
.ikinci{border-top:1px solid var(--border);margin:22px 0 12px;padding-top:20px}
label.no{display:block;font-weight:600;margin-bottom:6px}input[type=tel]{font:inherit;font-size:17px;width:100%;max-width:300px;padding:11px 13px;border:1px solid var(--strong);border-radius:10px;color:var(--ink);background:#fff}
#sonuc{margin:16px 0 0;padding:12px 14px;border-radius:10px;background:var(--accent-soft);color:var(--ink);font-weight:600}#sonuc.hata{background:#fdeeeb;color:var(--danger)}#sonuc:empty{display:none}
.not{font-size:14px;color:var(--muted);margin:8px 0 0}iframe{position:absolute;width:1px;height:1px;border:0;opacity:0;left:0;top:0}
</style></head><body><main>
<h1>WhatsApp Resim ve Bilgi Denemesi</h1><p>Resimleri ve bilgileri seçin, düğmeye basın, WhatsApp sohbetinde Ctrl+V yapın.</p>
<section class="kart"><h2>Resimler</h2><ul class="liste" id="liste"></ul><div class="satir"><button type="button" id="sec">Kendi Resimlerimi Seç</button><input type="file" id="dosya" accept="image/*" multiple hidden><label class="tik"><input type="checkbox" id="doldur" checked> Ekranı Doldur <span class="not">(gerekirse her kenardan en çok %10 kırpar)</span></label></div></section>
<section class="kart"><h2>Kart Bilgileri</h2><ul class="alanlar" id="alanlar"></ul>
<fieldset class="yol"><legend>Bilgiler Nasıl Gitsin?</legend><label><input type="radio" name="yol" value="yazi" checked> Resmin Altında Yazı Olarak</label><label><input type="radio" name="yol" value="icinde"> Resmin İçinde</label></fieldset></section>
<section class="kart son"><div><div class="telefon"><div class="ust"><i></i>Emlak Ofisi</div><div class="sohbet"><div class="balon"><img id="onizleme" alt="WhatsApp'a gidecek görsel"><div class="yazi" id="yazi"></div></div></div><div class="alt"><div>Mesaj</div></div></div><button type="button" id="gorunum">Resme Dokununca</button><p class="not" style="max-width:340px">Alıcının telefonundaki yaklaşık görünüm. WhatsApp uzun resmi sohbette kısaltarak gösterebilir; dokununca tamamı açılır.</p></div>
<div><h2>Sohbeti Ben Açacağım</h2><button type="button" class="ana" id="kopya" disabled>WhatsApp İçin Kopyala</button><p class="not">Numara gerekmez. Sonra WhatsApp'ta istediğiniz sohbeti açıp Ctrl+V yapın. Bilgiler resmin içinde gider.</p>
<h2 class="ikinci">Sohbeti Program Açsın</h2><label class="no" for="no">Kime?</label><input type="tel" id="no" inputmode="tel" autocomplete="off" placeholder="05xx xxx xx xx"><p class="not">Denemede kendi numaranızı yazın. Bu sayfa kendiliğinden bir şey göndermez; göndermeye WhatsApp'ta siz basarsınız.</p>
<div class="satir"><button type="button" id="ac" disabled>WhatsApp'ta Aç</button></div><div id="sonuc" role="status"></div></div></section>
</main><script>
${yer}
const $=id=>document.getElementById(id),yaz=(m,h)=>{$('sonuc').textContent=m;$('sonuc').className=h?'hata':''};
const ALAN=[['Emlak Tipi','Satılık Daire',1],['Oda Sayısı','3+1',1],['Brüt / Net m²','145 / 125',1],['Bulunduğu Kat','3',1],['Isıtma','Kombi (Doğalgaz)',1],['Semt','Örnek Mahallesi',1],['Fiyat','4.750.000 TL',1],['İlan Tarihi','22.12.2026',0],['Ev Sahibi','Ad Soyad (örnek)',0],['Ev Sahibi Telefonu','0500 000 00 00',0]].map(([ad,deger,sec])=>({ad,deger,sec:!!sec}));
const FOTO=${JSON.stringify(foto)};
let resimler=[],hazir=null,bilgili=null,cerceveler=[],sira=0;
const kip=()=>document.querySelector('input[name=yol]:checked').value,secilen=()=>ALAN.filter(a=>a.sec),metin=()=>secilen().map(a=>'*'+a.ad+':* '+a.deger).join('\\n');
function sar(x,yazi,en){const s=[];let c='';for(const k of String(yazi).split(' ')){const d=c?c+' '+k:k;if(c&&x.measureText(d).width>en){s.push(c);c=k}else c=d}s.push(c);return s}
// Görselin altına yazılan bilgi bölümü; ciz=false iken yalnız yüksekliği döner. Punto genişliğe bağlıdır: telefonda tam ekran açılınca okunur.
function bilgi(x,alan,W,y0,ciz){const p=Math.round(W*.045),f=Math.round(W*.046),s=Math.round(f*1.32),e=Math.round(W*.39);let y=y0+p;alan.forEach((a,i)=>{x.font='600 '+f+'px "DM Sans",system-ui,"Segoe UI",sans-serif';const ad=sar(x,a.ad,e-f);x.font='400 '+f+'px "DM Sans",system-ui,"Segoe UI",sans-serif';const dg=sar(x,a.deger,W-2*p-e),n=Math.max(ad.length,dg.length);
 if(ciz){x.textBaseline='top';x.fillStyle='#142b25';dg.forEach((t,j)=>x.fillText(t,p+e,y+j*s));x.font='600 '+f+'px "DM Sans",system-ui,"Segoe UI",sans-serif';x.fillStyle='#1f6a50';ad.forEach((t,j)=>x.fillText(t,p,y+j*s));if(i<alan.length-1){x.fillStyle='#d9e6de';x.fillRect(p,Math.round(y+n*s+f*.16),W-2*p,Math.max(2,Math.round(W*.0012)))}}
 y+=n*s+Math.round(f*.5)});return y-y0+p-Math.round(f*.5)}
async function ekle(dosyalar,secili){let acilmayan=0;for(const d of dosyalar){try{const b=await createImageBitmap(d);resimler.push({ad:d.name.replace(/\\.[^.]+$/,''),b,url:URL.createObjectURL(d),sec:secili})}catch{acilmayan++}}ciz();return acilmayan}
function kutu(yazi,isaretli,degisti){const l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.checked=isaretli;i.onchange=()=>{degisti(i.checked);birlestir()};return [l,i]}
function ciz(){$('liste').replaceChildren(...resimler.map(r=>{const li=document.createElement('li'),im=new Image(),s=document.createElement('span'),[l,i]=kutu(r.ad,r.sec,v=>r.sec=v);im.src=r.url;im.alt='';s.append(i,r.ad);l.append(im,s);li.append(l);return li}));birlestir()}
$('alanlar').replaceChildren(...ALAN.map(a=>{const li=document.createElement('li'),[l,i]=kutu(a.ad,a.sec,v=>a.sec=v),t=document.createElement('span'),b=document.createElement('b');b.textContent=a.ad+': ';t.append(b,a.deger);l.append(i,t);li.append(l);return li}));
document.querySelectorAll('input[name=yol],#doldur').forEach(i=>i.onchange=()=>birlestir());
// Tek görsel + kopyalama çerçevesi. Çerçeve DÜĞMEYE BASILMADAN hazır olmalı: ofis ağında (http) tarayıcı, basıştan sonra açılan çerçevede kopyalamaya izin vermez.
async function gorsel(sec,alan,no){const c=document.createElement('canvas'),x=c.getContext('2d'),olc=sec.map(r=>({w:r.b.width,h:r.b.height})),pay=alan.length?bilgi(x,alan,1000,0,false)/1000:0,ekran=pay?Math.max(.9,2.05-pay):1.9,kirp=sec.length>1&&$('doldur').checked?.2:0;
 let y=yerlestir(olc,{uzun:3200,ekran,kirp}),ek=pay?bilgi(x,alan,y.w,0,false):0;if(y.h+ek>3600){y=yerlestir(olc,{uzun:Math.floor(3200*3600/(y.h+ek)),ekran,kirp});ek=bilgi(x,alan,y.w,0,false)}
 c.width=y.w;c.height=y.h+ek;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';sec.forEach((r,i)=>{const q=y.kutu[i];x.drawImage(r.b,...kaynak(r.b.width,r.b.height,q),q.x,q.y,q.w,q.h)});if(ek)bilgi(x,alan,y.w,y.h,true);
 const b=await new Promise(z=>c.toBlob(z,'image/png'));if(no!==sira)return null;const u=URL.createObjectURL(b),f=document.createElement('iframe');f.src=u;f.tabIndex=-1;f.setAttribute('aria-hidden','true');await new Promise(z=>{f.onload=z;f.onerror=z;document.body.append(f)});
 if(no!==sira){f.remove();return null}return {b,u,f,boyut:c.width+'x'+c.height}}
function goster(v,yaziyla){hazir=v;window.boyut=v.boyut;$('onizleme').src=v.u;$('yazi').replaceChildren(...(yaziyla?secilen():[]).flatMap((a,i)=>{const b=document.createElement('b');b.textContent=a.ad+':';return [...(i?['\\n']:[]),b,' '+a.deger]}))}
async function birlestir(){const no=++sira,sec=resimler.filter(r=>r.sec),alan=secilen(),yaziyla=kip()==='yazi'&&alan.length>0;hazir=bilgili=null;$('ac').disabled=$('kopya').disabled=true;yaz('');$('onizleme').hidden=!sec.length;if(!sec.length){$('yazi').replaceChildren();return}
 const esas=await gorsel(sec,yaziyla?[]:alan,no);if(!esas)return;goster(esas,yaziyla);hazir=null;const ikinci=yaziyla?await gorsel(sec,alan,no):esas;if(!ikinci){esas.f.remove();return}
 cerceveler.forEach(f=>f.remove());cerceveler=[esas.f,ikinci.f];hazir=esas;bilgili=ikinci;$('ac').disabled=$('kopya').disabled=false}
async function kopyala(v){if(window.isSecureContext&&navigator.clipboard?.write){await navigator.clipboard.write([new ClipboardItem({'image/png':v.b})]);return 'pano'}
 v.f.contentWindow.focus();if(!v.f.contentDocument.execCommand('copy'))throw Error('tarayıcı kopyalamaya izin vermedi');window.focus();return 'çerçeve'}
const numara=()=>{const d=$('no').value.replace(/\\D/g,'').replace(/^00/,''),n=d.startsWith('90')?d:d.startsWith('0')?'9'+d:'90'+d;return /^905\\d{9}$/.test(n)?n:''};
$('kopya').onclick=async()=>{const v=bilgili;if(!v)return;try{window.yol=await kopyala(v)}catch(e){yaz('Kopyalanamadı: '+e.message,true);return}
 const icine=kip()==='yazi'&&secilen().length;if(icine){document.querySelector('input[value=icinde]').checked=true;goster(v,false)}yaz('Kopyalandı'+(icine?', bilgiler resmin içine alındı':'')+'. WhatsApp’ta istediğiniz sohbeti açıp Ctrl+V yapın.')};
$('ac').onclick=async()=>{if(!hazir)return;const no=numara(),t=kip()==='yazi'?metin():'';if(!no){yaz('Cep telefonunu 05xx xxx xx xx biçiminde yazın.',true);$('no').focus();return}
 try{window.yol=await kopyala(hazir)}catch(e){yaz('Kopyalanamadı: '+e.message,true);return}
 const w=window.open('https://web.whatsapp.com/send?phone='+no+(t?'&text='+encodeURIComponent(t):''),'destekofis-whatsapp');
 if(!w){yaz('Tarayıcı yeni sekmeyi engelledi. Adres çubuğundaki uyarıdan izin verip yeniden basın.',true);return}
 yaz(t?'Resim kopyalandı, sohbet açılıyor. Bilgiler mesaj kutusunda görününce Ctrl+V yapın.':'Resim kopyalandı, sohbet açılıyor. Açılınca Ctrl+V yapın.')};
$('gorunum').onclick=()=>{const a=document.querySelector('.telefon').classList.toggle('acik');$('gorunum').textContent=a?'Sohbetteki Hâli':'Resme Dokununca'};
$('sec').onclick=()=>$('dosya').click();$('dosya').onchange=async e=>{const d=[...e.target.files];e.target.value='';if(!d.length)return;resimler=[];const a=await ekle(d,true);if(a)yaz(a+' resim bu tarayıcıda açılamadı.',true)};
function cizilmis(ad,r1,r2){const c=document.createElement('canvas');c.width=1600;c.height=1200;const x=c.getContext('2d');x.fillStyle=r1;x.fillRect(0,0,1600,1200);x.fillStyle=r2;x.fillRect(200,500,1200,500);return new Promise(z=>c.toBlob(b=>z(new File([b],ad+'.jpg',{type:'image/jpeg'})),'image/jpeg',.92))}
(async()=>{const d=[];if(FOTO.length)for(const [ad,u] of FOTO){const h=atob(u),b=new Uint8Array(h.length);for(let i=0;i<h.length;i++)b[i]=h.charCodeAt(i);d.push(new File([b],ad+'.jpg',{type:'image/jpeg'}))}
 else for(const [ad,a,b] of [['Dış Cephe','#9fd0ee','#b5583c'],['Salon','#efe6d6','#2f6d62'],['Mutfak','#f3f1ec','#3f5e74'],['Yatak Odası','#e7e2ee','#7f8fb8']])d.push(await cizilmis(ad,a,b));await ekle(d,true);window.basladi=true})();
</script></body></html>`;
fs.writeFileSync(process.argv[2], html);
console.log(process.argv[2], html.length);
