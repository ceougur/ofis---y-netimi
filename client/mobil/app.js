// DestekOfis Mobil (2.4.7 M1): kullanıcının DestekOfis Mobil v0.3 ekranları, programın içinde (aynı kurulum ve güncelleme).
// Telefon yalnız /api/mobil/… uçlarını çağırır (server/lib/mobile.mjs): yetki, şirket erişimi ve oturum programın kendi uçlarında denetlenir.
// 2.4.7 M5: sunucu açıkken yetkili kullanıcı cari kartından tahsilat / ödeme, stok kartından stok girişi yapar (yazma.js; programın kendi uçları,
// server/lib/mobile-write.mjs). Sunucu kapalıyken (şifreli son özet) ve yetkisi olmayan kullanıcıda mobil salt okunurdur.
// 2.4.7 M2 (docs/mobil/M2-TASARIM.md): uzaktan bağlantıda cihaz karekodla eşlenir — tarayıcı dışa aktarılamaz ECDSA P-256 anahtarı üretir (IndexedDB), girişte
// sunucunun tek kullanımlık meydan okumasını imzalar. Ofis ağında (yerel adres) olağan giriş sürer.
import * as ozet from './ozet.js'; // 2.4.7 M3: sunucu kapalıyken şifreli son özet (client/mobil/ozet.js)
import * as karekod from './karekod.js'; // 2.4.8 M4: iPhone'da eşleme simgenin içinde (Karekodu Okut); iOS tarayıcı sekmesi yalnız yönlendirir
const $=id=>document.getElementById(id);
const API='/api/mobil';
const state={user:null,companies:[],company:'',page:'home',selected:null,list:null,reportCatalog:[],reportSelected:null,reportQuery:null,reportResult:null,reportAccounts:[],reportChosenAccount:null,requestGeneration:0,searchTimer:0,touched:new Map(),reading:new Map()};
const money=n=>typeof n==='number'&&Number.isFinite(n)?new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY'}).format(n):'—';
const qty=n=>typeof n==='number'&&Number.isFinite(n)?new Intl.NumberFormat('tr-TR',{maximumFractionDigits:3}).format(n):'—';
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const field=(obj,...names)=>names.map(n=>obj?.[n]).find(v=>v!==undefined&&v!==null&&v!=='');
const toast=(message,error=false)=>{const el=document.createElement('div');el.className='toast'+(error?' error':'');el.textContent=message;$('toasts').append(el);setTimeout(()=>el.remove(),5000)};
// Sunucu bağlantısının gerçek durumu (üst çubuk ve yan panel): son istek sunucuya ulaştı mı.
function serverState(reached){$('top-server-status').textContent=reached?'Sunucu Bağlı':'Bağlantı Yok';$('side-server-status').textContent=reached?'Bağlı':'Sunucuya ulaşılamıyor';document.querySelectorAll('.status-dot').forEach(dot=>dot.classList.toggle('off',!reached))}
class SessionEnded extends Error{}
async function api(path,body){
  if(ozet.aktif())return ozet.api(path,body);
  const headers={'x-requested-with':'DestekOfisMobile'};
  if(body!==undefined)headers['content-type']='application/json';
  let resp;
  try{resp=await fetch(API+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});}
  catch{serverState(false);const o=await ozet.tryOffline(path,body);if(o!==ozet.NO_OFFLINE)return o;throw Object.assign(Error('Ofis sunucusuyla bağlantı kurulamadı. Sunucunun açık olduğunu denetleyin.'),{unreachable:true})}
  serverState(true);
  let data;try{data=await resp.json()}catch{throw Error('Sunucudan beklenmeyen yanıt geldi.')}
  if(resp.status===503&&data.code==='kapi-ofis-kapali'){serverState(false);const o=await ozet.tryOffline(path,body);if(o!==ozet.NO_OFFLINE)return o;throw Object.assign(Error(data.error||'Ofis sunucusuna ulaşılamıyor.'),{status:503,code:data.code,unreachable:true})}
  if(resp.status===401&&(data.code==='remote-device'||data.code==='kapi-cihaz')){loggedOut();showUnpaired(data.error);throw new SessionEnded(data.error||'Bu cihaz eşli değil.')}
  if(resp.status===401&&state.user&&!path.startsWith('/session')){loggedOut();throw new SessionEnded(data.error||'Oturum sona erdi.')}
  if(!resp.ok||data.ok===false)throw Object.assign(Error(data.error||'İşlem başarısız.'),{status:resp.status,code:data.code});
  return data.data;
}
const path=(p)=>p+(p.includes('?')?'&':'?')+'company='+encodeURIComponent(state.company);
function setAuth(auth){state.user=auth.user;state.companies=auth.companies||[];state.company=state.companies.some(c=>c.id===state.company)?state.company:(auth.company||state.companies[0]?.id||'');$('login').classList.add('hidden');$('app').classList.remove('hidden');$('company').innerHTML=state.companies.map(c=>`<option value="${safe(c.id)}">${safe(c.name||c.code||c.id)}</option>`).join('');$('company').value=state.company;$('company').classList.toggle('hidden',!state.companies.length);const name=field(state.user,'name','username')||'Kullanıcı';$('side-username').textContent=name;$('side-avatar').textContent=String(name).slice(0,1).toLocaleUpperCase('tr-TR');$('side-role').textContent=field(state.user,'roleLabel')||'Kullanıcı';yazma?.renderPending()}
function loggedOut(){hakNotu('');ozet.leave();showPanel('login-form');state.user=null;state.requestGeneration++;state.selected=null;state.list=null;clearTimeout(state.searchTimer);state.reportCatalog=[];state.reportSelected=null;state.reportResult=null;state.reportChosenAccount=null;$('content').innerHTML='';$('app').classList.add('hidden');$('login').classList.remove('hidden');yazma?.renderPending()}
function heading(title,desc,actions=''){return `<div class="section-heading"><div><span class="eyebrow">DESTEKOFİS MOBİL</span><h1>${safe(title)}</h1><p>${safe(desc)}</p></div>${actions}</div>`}
function blank(msg){return `<div class="card empty"><span class="empty-icon">◎</span>${safe(msg)}</div>`}
const BACK='<button class="btn page-back" data-action="back">← Listeye Dön</button>';
function err(e,back=''){if(e instanceof SessionEnded)return;$('content').innerHTML=`${back}<div class="error-box">${safe(e.message)}</div>`;toast(e.message,true)}
const TITLES={home:'Genel Bakış',accounts:'Cari Hesaplar',money:'Kasa ve Banka',stock:'Stok Yönetimi',reports:'Müşteri Raporları'};
function setPage(p){state.page=p;state.selected=null;state.list=null;state.touched.clear();clearTimeout(state.searchTimer);if(p==='reports'){state.reportSelected=null;state.reportQuery=null;state.reportResult=null;state.reportChosenAccount=null;state.reportAccounts=[];}document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===p));$('crumb').textContent=TITLES[p]||p;load()}
function listOf(obj,k){return Array.isArray(obj)?obj:Array.isArray(obj?.[k])?obj[k]:Array.isArray(obj?.items)?obj.items:[]}
async function load(){
 if(!state.user)return;
 // 2.5.5 E12: yetkili olduğu şirket kalmamış hesap (şirketsiz istek sunucuda 403 company-none); ↻ oturumu yeniden okur, yetki verilince açılır.
 if(!state.companies.length){$('content').innerHTML='<div class="error-box" data-no-company>Yetkili olduğunuz şirket yok; yöneticinize başvurun.</div>';return}
 clearTimeout(state.searchTimer);const generation=++state.requestGeneration,company=state.company,page=state.page;
 const stillCurrent=()=>generation===state.requestGeneration&&company===state.company&&page===state.page&&!!state.user;
 $('content').innerHTML='<div class="center muted" style="padding:85px"><span class="spinning">◌</span>&nbsp; Bilgiler yükleniyor…</div>';
 try{
  if(LISTS[page]){const q=state.list?.q||'',marks=new Map(state.touched),d=await api(listPath(page,q.trim(),0,PAGE_ROWS));if(!stillCurrent())return;state.list=firstPage(page,q,d,state.list);settleRows(marks,state.list.rows);renderList();refreshRows()}
  else if(page==='reports'){const d=await api(path('/reports'));if(!stillCurrent())return;state.reportCatalog=Array.isArray(d?.reports)?d.reports:[];renderReportCatalog()}
  else if(page==='money'){const [c,b,ba]=await Promise.allSettled([api(path('/cash')),api(path('/bank')),api(path('/bank/accounts'))]);if(stillCurrent())renderMoney(c,b,ba)}
  else{const parts=await Promise.allSettled([api(path('/cash')),api(path('/bank')),api(path('/accounts?limit=20')),api(path('/stock?limit=20'))]);if(stillCurrent())renderHome(parts)}
 }catch(e){if(stillCurrent())err(e)}
}
const cashBalance=c=>typeof c?.totals?.balance==='number'?c.totals.balance:undefined;
const bankBalance=b=>typeof b?.realBank?.minor==='number'?b.realBank.minor/100:undefined;
// Tutar tek satırda kalır; metnin gerçek genişliği (kesirli piksel) kutusunu aşarsa yazı boyutu adım adım küçülür (en az 12 px). Her çizimden sonra ve ekran döndürülünce.
const AMOUNTS='.metric-value,.big-balance,[data-detail-balance],.stat-line strong';
const textWidth=el=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect().width};
function fitAmounts(){document.querySelectorAll(AMOUNTS).forEach(el=>{el.style.fontSize='';let size=parseFloat(getComputedStyle(el).fontSize)||16;while(textWidth(el)>el.clientWidth&&size>12){size-=1;el.style.fontSize=size+'px'}})}
window.addEventListener('resize',()=>requestAnimationFrame(fitAmounts));
function stat(label,value,icon,id){return `<div class="card" data-stat="${id}"><div class="metric-icon">${icon}</div><div class="metric-label">${safe(label)}</div><div class="metric-value">${safe(value)}</div><div class="metric-footer">Ofis Sunucusundan</div></div>`}
// 2.4.7 gezinti D4: not M5 sonrası gerçeğe uyar — sunucu açıkken (yetkiyle) telefondan kayıt girilir; sunucu kapalıyken son özet salt okunurdur.
function homeNote(){if(ozet.aktif())return 'Sunucu kapalıyken bilgiler salt okunurdur. Tahsilat, ödeme ve stok girişi ofis sunucusu açıkken cari ve stok kartından yapılır.'+(ozet.tamListe(state.company)?' Bütün cariler ve ürünler listelenir; hareketler ilk 50 cari ve ilk 30 üründe görünür.':'');if(state.mobilHak?.durum==='hosgoru')return 'Lisans bittiği için telefondan kayıt girilemez; bilgiler salt okunur. Lisans yenilenince tahsilat, ödeme ve stok girişi yeniden açılır.';return state.writesEnabled?'Tahsilat, ödeme ve stok girişi cari ve stok kartından yapılır; kayıt ofis sunucusuna yazılır. Sunucu kapalıyken kayıt girilmez.':'Bu kullanıcının telefondan kayıt girme yetkisi yok; bilgiler yalnız görüntülenir. Tahsilat, ödeme ve stok hareketi yetkili kullanıcıyla ya da masaüstü programdan girilir.'}
function renderHome(parts){const [c,b,a,s]=parts.map(x=>x.status==='fulfilled'?x.value:null);const ac=listOf(a,'accounts'),st=listOf(s,'items');const why=i=>parts[i].reason?.status===403?'Yetki Yok':'—';$('content').innerHTML=heading('Genel Bakış','Ofis sunucunuzdaki güncel bilgiler.')+`<div class="summary-grid">${stat('Nakit Kasa',c?money(cashBalance(c)):why(0),'₺','cash')}${stat('Banka',b?money(bankBalance(b)):why(1),'▤','bank')}${stat('Cari Kayıtları',a?(a.total??ac.length):why(2),'◎','accounts')}${stat('Stok Ürünleri',s?(s.total??st.length):why(3),'◫','stock')}</div><div class="content-row"><div class="card"><h2>Hızlı Erişim</h2><div class="actions-grid">${[['accounts','◎','Cari Hesaplar'],['money','▤','Kasa ve Banka'],['stock','◫','Stok Yönetimi'],['reports','▤','Müşteri Raporları']].map(([p,i,n])=>`<button class="action-tile" data-nav="${p}"><span>${i}</span><div><strong>${n}</strong><small>Detayları Görüntüle</small></div></button>`).join('')}</div></div><div class="card"><h2>Mobil Görünüm</h2><div class="notice" data-home-note>${homeNote()}</div><div class="notice">Bilgiler ofisinizdeki sunucudan okunur. Sunucu kapalıyken yalnız bu cihazda açılabilen şifreli son özet görünür.</div></div></div>`;fitAmounts()}
// Kayıt girilmiş, kartı henüz yeniden okunmamış satırda (state.touched) eski bakiye yerine "—" durur; son özetin satırları kendi zamanının bakiyesidir.
function rowAmount(o,kind){const known=state.list?.offline||!state.touched.has(o.id);return kind==='accounts'?`${money(known?field(o,'balance'):null)}<small>Bakiye</small>`:`${qty(known?field(o,'qty'):null)} ${safe(field(o,'unit')||'')}<small>Miktar</small>`}
function rowBody(o,kind){const name=field(o,'name','title','code')||'İsimsiz';const detail=kind==='accounts'?field(o,'refNo','typeLabel'):[field(o,'code'),field(o,'category')].filter(Boolean).join(' · ');return `<span class="list-avatar">${safe(String(name).slice(0,1).toLocaleUpperCase('tr-TR'))}</span><span class="list-copy"><strong>${safe(name)}</strong><small>${safe(detail||'')}</small></span><span class="list-amount">${rowAmount(o,kind)}</span><span class="right-chev">›</span>`}
function rows(items,kind){return items.map(o=>`<button class="list-item" data-detail="${safe(kind)}:${safe(field(o,'id'))}">${rowBody(o,kind)}</button>`).join('')}
const matches=(o,q,...names)=>!q||names.some(n=>String(o?.[n]??'').toLocaleLowerCase('tr-TR').includes(q.toLocaleLowerCase('tr-TR')));
// 2.5.8 iş 18: cari ve stok listesi TEK parça. Listenin bütün durumu state.list'te durur: ekrandaki arama (q), yanıtı gelmiş arama (answered), satırlar, toplam;
// base = aramasız satırlar (yazarken ekranda hemen süzülür). Yeni liste hep YENİ nesnedir: eski nesneye gelen geç yanıt yazılmaz.
// Devam sayfası öncekinin son OVERLAP satırıyla örtüşerek istenir: araya kayıt girer ya da silinirse örtüşme tutmaz, yüklenen kısım baştan okunur (satır atlanmaz, yinelenmez).
// SINIR: iki istek arasında yukarıda bir kayıt girip bir kayıt çıkarsa son satırlar kaymaz; o değişiklik ↻ ile görünür.
const PAGE_ROWS=50,OVERLAP=10,PAGE_MAX=100; // PAGE_MAX: sunucunun telefona verdiği en çok satır (server/lib/mobile.mjs listQuery)
const LISTS={
 accounts:{url:'/accounts',key:'accounts',count:'kayıt',more:'cari',search:['name','refNo','code'],desc:'Müşteri ve tedarikçi hesaplarını inceleyin.',hint:'Cari adı veya numarası',label:'Cari ara',empty:'Kayıt bulunamadı.'},
 stock:{url:'/stock',key:'items',count:'ürün',more:'ürün',search:['name','code','category'],desc:'Ürün, miktar ve hareket bilgilerini inceleyin.',hint:'Ürün adı veya stok kodu',label:'Stok ara',empty:'Ürün bulunamadı.'}};
const listPath=(page,q,offset,limit)=>path(`${LISTS[page].url}?limit=${limit}${offset?'&offset='+offset:''}${q?'&q='+encodeURIComponent(q):''}`);
// from: önceki liste. Aramasız satırları ofis o arada kapandıysa kalmaz (canlı bakiye son özetinkiyle karışmasın).
function firstPage(page,q,d,from){const items=listOf(d,LISTS[page].key),answered=q.trim();return {page,company:state.company,q,answered,rows:items,base:!answered?items:from?.offline===ozet.aktif()?from.base:[],total:d?.total??items.length,hasMore:d?.hasMore===true,searching:false,failed:false,busy:false,offline:ozet.aktif(),top:0}}
// Sunucunun yanıtı yeniden süzülmez (telefon, adres, grupla da bulur); yalnız yanıt gelene dek ekrandaki satırlar adla süzülür.
function shownRows(l){if(!l.searching&&!l.failed)return l.rows;const q=l.q.trim();return (q.includes(l.answered)?l.rows:l.base).filter(o=>matches(o,q,...LISTS[l.page].search)).slice(0,PAGE_ROWS)}
function countText(l){if(l.searching)return 'Aranıyor…';if(l.failed)return '';const n=l.rows.length;return `${n<l.total?`${qty(n)} / ${qty(l.total)}`:qty(n)} ${LISTS[l.page].count}`}
const moreButton=l=>l.failed?'<button class="btn list-more" data-action="more">Yeniden Dene</button>':l.hasMore&&!l.searching?`<button class="btn list-more" data-action="more">Daha Fazla Göster · ${qty(l.total-l.rows.length)} ${LISTS[l.page].more} daha</button>`:'';
function listBody(l){const items=shownRows(l);return (items.length?rows(items,l.page):l.searching?'':blank(l.failed?'Arama tamamlanamadı.':LISTS[l.page].empty))+moreButton(l)}
function renderList(){const l=state.list,c=LISTS[l.page];$('content').innerHTML=heading(TITLES[l.page],c.desc)+`<div class="card list-card"><div class="list-bar"><input id="list-search" class="search-input" placeholder="${c.hint}" value="${safe(l.q)}" aria-label="${c.label}"/><span class="muted" data-count role="status">${countText(l)}</span></div><div class="list-items">${listBody(l)}</div></div>`;watchMore()}
// Dibe yaklaşınca devamı kendiliğinden istenir; hatadan sonra yalnız düğmeyle ya da yeniden dibe inince (kendi kendine yineleme yok).
let moreWatcher=null;
function watchMore(){moreWatcher?.disconnect();const button=document.querySelector('[data-action="more"]');if(!button||state.list.failed||typeof IntersectionObserver!=='function')return;moreWatcher=new IntersectionObserver(seen=>{if(seen.some(x=>x.isIntersecting))loadMore()},{rootMargin:'400px'});moreWatcher.observe(button)}
// Yanıt geldiğinde aynı liste mi ekranda. Ofis istek sırasında kapandıysa ve seçili şirket son özette yoksa şirket değişmiştir: eski şirketin satırları kalmaz, baştan okunur.
function listGuard(l){const generation=state.requestGeneration;return ()=>{if(state.list!==l||generation!==state.requestGeneration)return false;if(l.company===state.company)return true;setPage(state.page);return false}}
const rowOf=(kind,id)=>document.querySelector(`[data-detail="${kind}:${id}"]`);
// Satırın kendisi, listeden çıktıysa eski listede ona en yakın olan.
function nearestId(id,old,now){const left=new Set(now.map(o=>o.id)),at=old.findIndex(o=>o.id===id);for(let i=0;i<old.length;i++)for(const o of [old[at+i],old[at-i]])if(left.has(o?.id))return o.id}
// Satırlar yerinde yeniden çizilir; odak satırında (çıktıysa en yakınında) kalır.
function redrawRows(l,old){const box=document.querySelector('.list-items');if(!box)return;const row=document.activeElement?.dataset.detail;box.innerHTML=listBody(l);if(row)rowOf(l.page,nearestId(row.split(':')[1],old,l.rows))?.focus({preventScroll:true});document.querySelector('[data-count]').textContent=countText(l)}
async function loadMore(){
 const l=state.list;if(!l||state.selected||l.searching)return;
 if(l.failed)return searchList(); // yanıtı gelmeyen bir devam isteği (busy) Yeniden Dene'yi kilitlemez
 if(l.busy||!l.hasMore)return;
 l.busy=true;const marks=new Map(state.touched);
 const current=listGuard(l),old=l.rows;
 const button=document.querySelector('[data-action="more"]'),focused=!!button&&document.activeElement===button,had=old.length;
 if(button)button.disabled=true;
 try{
  let all=old,again=0,offline=l.offline,last;
  for(;;){
   const from=Math.max(0,all.length-OVERLAP);
   last=await api(listPath(l.page,l.answered,from,again?PAGE_MAX:PAGE_ROWS+OVERLAP));if(!current())return;
   // Ofis bu istekte kapandı: yüklü satırlar da son özetten okunur (iki zamanın bakiyesi bir listede durmaz).
   if(ozet.aktif()&&!offline){offline=true;all=[];again||=1;continue}
   const part=listOf(last,LISTS[l.page].key),fresh=part.slice(all.length-from),known=new Set(all.map(o=>o.id));
   if(all.slice(from).some((o,i)=>o.id!==part[i]?.id)||fresh.some(o=>known.has(o.id))){
    if(++again>3)throw Error('Kayıtlar şu anda değişiyor, listenin devamı okunamadı. Biraz sonra yeniden deneyin.');
    all=[];continue;
   }
   all=[...all,...fresh];
   if(!last.hasMore||!fresh.length||all.length>=had+PAGE_ROWS)break;
  }
  l.rows=all;l.total=last.total??all.length;l.hasMore=last.hasMore===true;if(!l.answered)l.base=all;else if(offline!==l.offline)l.base=[];
  l.offline=offline;
  settleRows(marks,again?all:all.slice(had));
  const box=document.querySelector('.list-items');
  if(again)redrawRows(l,old);else{button?.remove();box.insertAdjacentHTML('beforeend',rows(all.slice(had),l.page)+moreButton(l))}
  document.querySelector('[data-count]').textContent=countText(l);
  if(focused)box.querySelectorAll('.list-item')[Math.min(had,all.length-1)]?.focus({preventScroll:true});
  l.busy=false;watchMore();
 }catch(e){if(current()&&!(e instanceof SessionEnded))toast(e.message,true)}
 finally{l.busy=false;if(button)button.disabled=false}
 refreshRows();
}
// Liste araması: yazarken ekrandaki satırlar hemen süzülür, 350 ms sonra sunucuda bütün kayıtlarda aranır.
function keepFocus(sel){const input=$('list-search');if(input){input.focus();input.setSelectionRange(sel,sel)}}
function listSearch(value,sel){const l=state.list;if(!l)return;state.requestGeneration++;l.q=value;l.searching=true;l.failed=false;renderList();keepFocus(sel);clearTimeout(state.searchTimer);state.searchTimer=setTimeout(searchList,350)}
async function searchList(){
 const l=state.list;if(!l)return;
 state.requestGeneration++;const current=listGuard(l);
 if(l.failed){l.failed=false;l.searching=true;renderList()}
 const draw=()=>{const input=$('list-search'),caret=input&&document.activeElement===input?input.selectionStart:null;renderList();if(caret!==null)keepFocus(caret)};
 try{const marks=new Map(state.touched),d=await api(listPath(l.page,l.q.trim(),0,PAGE_ROWS));if(!current())return;state.list=firstPage(l.page,l.q,d,l);settleRows(marks,state.list.rows);draw();refreshRows()}
 catch(e){if(!current()||e instanceof SessionEnded)return;l.searching=false;l.failed=true;draw();toast(e.message,true)}
}
// 2.5.8 iş 18/3 (S-258-17 = A): karttan dönüş listeyi baştan açmaz — yüklü satırlar, arama ve yer (list.top) durur; ↻ ve alt menü baştan okur.
const cardOf=(kind,id)=>path(`/${kind}/${encodeURIComponent(id)}`);
const cardValue=(kind,d)=>{const o=d?.account||d?.item||d;return kind==='accounts'?{balance:typeof o?.balance==='number'?o.balance:o?.totals?.balance}:{qty:field(o,'qty')}};
// Kartın yanıtındaki bakiye / miktar ve ad listedeki satıra da yazılır: telefondan girilen tahsilattan sonra listede eski bakiye durmaz.
// mark: isteğin gönderildiği andaki işaret. Yanıt yoldayken yeni kayıt girildiyse işaret değişmiştir, o yanıt kaldırmaz.
const ROW_FIELDS=['name','refNo','typeLabel','code','category','unit'];
function writeRow(kind,id,d,mark){const l=state.list,card=d?.account||d?.item||d;if(l?.page===kind)for(const o of [...l.rows,...l.base])if(o.id===id){Object.assign(o,cardValue(kind,d));for(const k of ROW_FIELDS)if(k in o&&k in card)o[k]=card[k]}if(state.touched.get(id)===mark)state.touched.delete(id)}
// marks: liste isteği gönderilirken duran işaretler. O istekle gelen satır (fresh) işaretten sonra okunmuştur: işareti kalkar, aramasız satırlardaki eşi de yazılır.
function settleRows(marks,fresh){for(const o of fresh)if(marks.has(o.id)&&state.touched.get(o.id)===marks.get(o.id)){state.touched.delete(o.id);for(const b of state.list.base)if(b.id===o.id)Object.assign(b,o)}}
// Programın "bulunamadı" yanıtında kod yoktur; kapıcının (kapi-…) ve adres denetiminin 404'ü kaydın silindiğini göstermez.
const missing=e=>e.status===404&&!e.code;
// Kaydı silinmiş satır listeden çıkar; odak için en yakın satır (near) hatırlanır.
function dropRow(kind,id){state.touched.delete(id);const l=state.list;if(l?.page!==kind)return;const left=l.rows.filter(o=>o.id!==id);if(left.length<l.rows.length){l.near=nearestId(id,l.rows,left);l.rows=left;l.total-=1}l.base=l.base.filter(o=>o.id!==id)}
// Kart yeniden okunmadan listeye dönüldüyse (kaydın yanıtı kopmuş, liste ya da başka kart açıkken gelmiş) yalnız o satırlar sunucudan tazelenir.
// Tazelenemeyen satır işaretini korur; sonraki başarılı liste isteğinde ve dönüşte yeniden denenir. Liste isteği yoldayken beklenir: eski sayfa üstüne yazmasın.
// Bir satır aynı anda bir kez istenir (state.reading); o sırada liste ya da işaret değiştiyse yanıttan sonra yeniden istenir. Askıda kalan istek karttan dönüşte beklenmez.
function refreshRows(){for(const id of [...state.touched.keys()])refreshRow(id)}
// Öbür sekmede yazılan kayıt (yazma.js): açık kart ve toplam ekranları yeniden, listede yalnız o satır okunur; rapor ekranında yazılan süzgeç silinmesin diye dokunulmaz.
function recordChanged(kind,id){if(state.selected?.kind===kind&&state.selected.id===id)detail(kind,id,true);else if(!state.selected&&(state.page==='home'||state.page==='money'))load();else refreshRows()}
async function refreshRow(id){
 const l=state.list,mark=state.touched.get(id);
 if(!mark||state.selected||!l||l.offline)return;
 const item=()=>[...l.rows,...l.base].find(o=>o.id===id),draw=()=>{const row=rowOf(l.page,id),o=item();if(row&&o)row.innerHTML=rowBody(o,l.page)};
 draw();
 if(l.searching||l.busy||!item()||state.reading.has(id))return;
 state.reading.set(id,mark);
 let d,gone=false;
 try{d=await api(cardOf(l.page,id))}catch(e){if(e instanceof SessionEnded)return;gone=missing(e)}
 finally{if(state.reading.get(id)===mark)state.reading.delete(id)}
 if(state.list!==l)return refreshRow(id);
 if(ozet.aktif()){if(!state.selected){const input=$('list-search');l.top=window.scrollY;showList(id,input&&document.activeElement===input?input.selectionStart:null)}return}
 if(d){writeRow(l.page,id,d,mark);draw()}
 else if(gone&&!l.busy){const old=l.rows;dropRow(l.page,id);if(!state.selected){redrawRows(l,old);watchMore()}}
 if(state.touched.get(id)!==mark)refreshRow(id);
}
// caret: arama kutusunda yazılıyorsa imlecin yeri (odak kutuda kalır).
async function showList(id,caret=null){
 let l=state.list;if(l?.page!==state.page||l.company!==state.company)return setPage(state.page);
 state.selected=null;state.reading.clear();const generation=++state.requestGeneration,top=l.top;
 // Liste canlı okunmuş, ofis kart açıkken kapanmışsa aynı uzunlukta son özetten okunur: iki zamanın bakiyesi bir listede durmaz.
 if(ozet.aktif()&&!l.offline){try{const d=await api(listPath(l.page,l.q.trim(),0,Math.max(PAGE_ROWS,l.rows.length)));if(generation!==state.requestGeneration)return;l=firstPage(l.page,l.q,d)}catch(e){if(generation===state.requestGeneration)err(e);return}}
 state.list={...l,busy:false};renderList();window.scrollTo(0,top);
 if(caret===null)(rowOf(l.page,id)||rowOf(l.page,l.near))?.focus({preventScroll:true});else keepFocus(caret);
 if(l.searching)searchList();else refreshRows();
}
function renderMoney(c,b,bankAccounts){const cash=c.status==='fulfilled'?c.value:null,bank=b.status==='fulfilled'?b.value:null;const banks=bankAccounts?.status==='fulfilled'?listOf(bankAccounts.value,'accounts'):[];$('content').innerHTML=heading('Kasa ve Banka','Bakiyeler ve hesapların salt okunur görünümü.')+`<div class="money-cols"><div class="card" data-money="cash"><h2>Nakit Kasa</h2><div class="big-balance">${money(cashBalance(cash))}</div>${cash?'<div class="notice">Kasa bilgisi ofis sunucusundan alındı.</div>':`<div class="error-box">${safe(c.reason?.message||'Kasa bilgisi alınamadı.')}</div>`}</div><div class="card" data-money="bank"><h2>Banka</h2><div class="big-balance">${money(bankBalance(bank))}</div>${bank?banks.map(o=>`<div class="stat-line" data-bank-account="${safe(o.id)}"><span>${safe(field(o,'name','accountName')||'Banka Hesabı')}</span><strong>${money(typeof o?.balanceMinor==='number'?o.balanceMinor/100:field(o,'balance','currentBalance'))}</strong></div>`).join(''):`<div class="error-box">${safe(b.reason?.message||'Banka bilgisi alınamadı.')}</div>`}</div></div>`;fitAmounts()}
// 2.4.7 gezinti B2: cari hareketleri masaüstü ekstresiyle AYNI kaynaktan (yanıtın ledger satırları: elle hareket + taksit tahsilatı + fatura + çek; Borç / Alacak);
// ledger yoksa (eski yanıt) entries. Tarih gg.aa.yyyy.
const dayTr=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||''));return m?`${m[3]}.${m[2]}.${m[1]}`:String(v||'')};
function accountEvent(e){const ledger='debit'in e||'credit'in e;const label=(ledger?[e.label,e.note].filter(Boolean).join(' · '):field(e,'note','label','kindLabel'))||'Hareket';const debit=Number(e.debit)||0,credit=Number(e.credit)||0;const tutar=ledger?`<span class="small-label">${credit&&!debit?'Alacak':'Borç'}</span> ${money(credit&&!debit?credit:debit)}`:money(field(e,'amount','total'));return `<div class="entry-row"><div><strong>${safe(label)}</strong><small>${safe(dayTr(field(e,'date','createdAt')))}</small></div><strong>${tutar}</strong></div>`}
function stockEvent(e,unit){const label=field(e,'note','accountName','invoiceNumber')||(e.kind==='in'?'Giriş':'Çıkış');return `<div class="entry-row"><div><strong>${safe(label)}</strong><small>${safe(dayTr(field(e,'date','createdAt')))}</small></div><strong class="${e.kind==='in'?'in':'out'}">${e.kind==='in'?'+':'−'}${qty(field(e,'qty'))} ${safe(unit||'')}</strong></div>`}
// arkada: öbür sekmenin haberiyle yeniden okuma (recordChanged); okunmuş kart yeni yanıt gelene dek durur, bağlantı koparsa yerinde kalır.
async function detail(kind,id,arkada=false){const kartDurur=arkada&&Boolean($('content').querySelector('[data-detail-balance]'));clearTimeout(state.searchTimer);if(!state.selected&&state.list)state.list.top=window.scrollY;const generation=++state.requestGeneration,company=state.company;state.selected={kind,id};const mark=state.touched.get(id);if(!kartDurur)$('content').innerHTML='<div class="center muted" style="padding:75px">Kayıt açılıyor…</div>';try{const d=await api(cardOf(kind,id));if(generation!==state.requestGeneration||company!==state.company||state.selected?.id!==id)return;writeRow(kind,id,d,mark);const obj=d?.account||d?.item||d;const label=field(obj,'name','title','code')||'Kayıt';const events=kind==='accounts'&&Array.isArray(d?.ledger)?d.ledger:listOf(d,kind==='accounts'?'entries':'moves');const recent=events.slice(-30).reverse();const value=cardValue(kind,d),balance=kind==='accounts'?money(value.balance):`${qty(value.qty)} ${safe(field(obj,'unit')||'')}`;$('content').innerHTML=BACK+heading(label,kind==='accounts'?'Cari hesap detayları':'Stok kartı detayları')+`<div class="split-detail"><div class="card"><h2>${safe(label)}</h2><div class="small-label">${kind==='accounts'?'Cari Bakiye':'Mevcut Miktar'}</div><div class="big-balance" data-detail-balance>${balance}</div>${kind==='accounts'?`<div class="detail-actions"><button class="btn" data-account-statement="${safe(id)}">Cari Ekstre PDF</button></div>`:''}</div><div class="card"><h2>Son Hareketler</h2>${recent.length?recent.map(e=>kind==='accounts'?accountEvent(e):stockEvent(e,field(obj,'unit'))).join(''):'<div class="empty">Gösterilecek hareket yok.</div>'}</div></div>`;fitAmounts();const yz=yazma||await yazmaYukle();if(generation===state.requestGeneration&&company===state.company&&state.selected?.id===id)yz?.decorateDetail(kind,id,d)}catch(e){if(generation===state.requestGeneration&&company===state.company){if(missing(e))dropRow(kind,id);else if(kartDurur)return;err(e,BACK)}}}

// Salt okunur rapor ekranları: programın Raporlar penceresinin (report-center) aynı hesabı; telefonda yalnız izinli rapor listesi.
const reportPeriods=[['thisYear','Bu Yıl'],['thisMonth','Bu Ay'],['lastMonth','Geçen Ay'],['last30','Son 30 Gün'],['all','Tüm Zamanlar'],['custom','Tarih Aralığı']];
const reportGroups={Cari:'Cari Hesaplar',Taksit:'Taksit ve Vadeler'};
const reportNumber=(str)=>safe(str==null?'':String(str));
function renderReportCatalog(){
  if(state.page!=='reports')return;
  state.reportSelected=null;state.reportResult=null;
  const list=state.reportCatalog;
  $('content').innerHTML=heading('Müşteri Raporları','Cari hesap, tahsilat, borç/alacak ve taksit raporları. Sonuçlar ofis sunucunuzdan alınır.')+
    `<div class="report-message">Raporlar yalnız görüntülenir. Hangi raporu görebileceğiniz DestekOfis'teki kullanıcı yetkilerinize bağlıdır. PDF ve Excel dosyaları programın kendi rapor motorundan üretilir.</div>`+
    (list.length?Object.entries(reportGroups).map(([group,title])=>{
      const entries=list.filter(r=>r.group===group);
      return entries.length?`<h2 class="section-sub">${safe(title)}</h2><div class="report-catalog">${entries.map(r=>`<button class="report-choice" data-report-pick="${safe(r.id)}"><strong>${safe(r.title)}</strong><small>${safe(r.description||'')}</small><span class="pill neutral">İncele →</span></button>`).join('')}</div>`:'';
    }).join(''):blank('Bu kullanıcıya tanımlı müşteri raporu yok. Yönetici Finans Raporları yetkisini verebilir.'));
}
function reportField(name,title,content,wide=false){return `<label${wide?' class="wide"':''}>${safe(title)}${content}</label>`}
function reportFilterForm(r){
  const inputs=new Set(r.params||[]);
  const old=state.reportQuery||{};
  const form=[];
  if(inputs.has('range')){
    form.push(reportField('preset','Dönem',`<select name="preset">${reportPeriods.map(([v,n])=>`<option value="${v}" ${old.preset===(v)||(!old.preset&&(r.preset||'thisYear')===v)?'selected':''}>${n}</option>`).join('')}</select>`));
    form.push(reportField('from','Başlangıç',`<input name="from" type="date" value="${safe(old.from||'')}">`));
    form.push(reportField('to','Bitiş',`<input name="to" type="date" value="${safe(old.to||'')}">`));
  }
  if(inputs.has('type'))form.push(reportField('type','Cari Türü',`<select name="type"><option value="">Tüm Cariler</option>${[['customer','Müşteri'],['supplier','Tedarikçi'],['other','Diğer']].map(([v,n])=>`<option value="${v}" ${old.type===v?'selected':''}>${n}</option>`).join('')}</select>`));
  if(inputs.has('side'))form.push(reportField('side','Bakiye',`<select name="side"><option value="">Tümü</option>${[['debtor','Borçlular'],['creditor','Alacaklılar'],['nonzero','Bakiyesi Olanlar'],['zero','Sıfır Bakiyeler'],['overdue','Gecikenler']].map(([v,n])=>`<option value="${v}" ${old.side===v?'selected':''}>${n}</option>`).join('')}</select>`));
  if(inputs.has('planStatus'))form.push(reportField('planStatus','Kart Durumu',`<select name="planStatus">${[['active','Açık'],['closed','Kapalı'],['all','Tümü']].map(([v,n])=>`<option value="${v}" ${old.planStatus===v?'selected':''}>${n}</option>`).join('')}</select>`));
  if(r.accountRequired){
    form.push(reportField('account','Cari Seçimi',`<input type="search" id="report-account-search" placeholder="Ad ya da cari no (en az 2 harf)" autocomplete="off" value="${safe(state.reportChosenAccount?.name||'')}"><button class="btn" type="button" data-report-search="1">Cari Ara</button><select id="report-account-select" name="account" required><option value="">${state.reportChosenAccount?'Cari Seçin':'Cari Arayın ve Seçin'}</option>${state.reportAccounts.map(a=>`<option value="${safe(a.id)}" ${state.reportChosenAccount?.id===a.id?'selected':''}>${safe(a.name)} ${a.refNo?'· '+safe(a.refNo):''}</option>`).join('')}</select>`,true));
  }
  if(inputs.has('items'))form.push(reportField('items','Ayrıntı',`<select name="items"><option value="">Özet Hareketler</option><option value="1" ${old.items==='1'?'selected':''}>Fatura Kalemlerini Göster</option></select>`));
  return `<form class="card" id="report-filter-form"><div class="report-filters">${form.join('')}<button class="btn primary" type="submit">Raporu Getir</button></div></form>`;
}
function reportScreenBase(r){
  $('content').innerHTML=`<button class="btn page-back" data-report-back="1">← Raporlara Dön</button>`+
    heading(r.title,r.description||'Rapor ofis sunucunuzda hesaplanır.')+
    reportFilterForm(r)+`<div id="report-preview">${r.accountRequired?'<div class="report-message">Önce cari arayıp seçin, sonra raporu getirin.</div>':'<div class="report-message">Raporu getirerek sonuçları görüntüleyebilirsiniz.</div>'}</div>`;
}
function selectReport(id){
  if(state.page!=='reports')return;
  const r=state.reportCatalog.find(item=>item.id===id);
  if(!r)return toast('Bu rapor için yetkiniz yok.',true);
  ++state.requestGeneration;
  state.reportSelected=r;state.reportResult=null;state.reportQuery=null;state.reportAccounts=[];state.reportChosenAccount=null;
  reportScreenBase(r);
  if(!(r.params||[]).length&&!r.accountRequired)loadReportPreview({});
}
async function searchReportAccounts(){
  if(!state.reportSelected?.accountRequired)return;
  const query=($('report-account-search')?.value||'').trim();
  if(query.length<2)return toast('En az iki harf yazın.',true);
  const generation=++state.requestGeneration,company=state.company,id=state.reportSelected.id;
  const button=document.querySelector('[data-report-search]');if(button)button.disabled=true;
  try{
    const rows=await api(path('/accounts/search?q='+encodeURIComponent(query)));
    if(state.requestGeneration!==generation||state.company!==company||state.reportSelected?.id!==id)return;
    state.reportAccounts=Array.isArray(rows)?rows:[];
    state.reportChosenAccount=null;
    const select=$('report-account-select');
    select.innerHTML='<option value="">Cari Seçin</option>'+state.reportAccounts.map(a=>`<option value="${safe(a.id)}">${safe(a.name)} ${a.refNo?'· '+safe(a.refNo):''}</option>`).join('');
    if(state.reportAccounts.length===1)select.value=state.reportAccounts[0].id;
    toast(state.reportAccounts.length?`${state.reportAccounts.length} cari bulundu.`:'Cari bulunamadı.');
  }catch(e){if(!(e instanceof SessionEnded))toast(e.message,true)}finally{if(button)button.disabled=false}
}
function reportQueryFrom(form){
  const r=state.reportSelected;const input=new FormData(form);const q={};
  for(const key of ['preset','from','to','type','side','planStatus','account','items']){
    const val=String(input.get(key)||'').trim();if(val)q[key]=val;
  }
  if((r.params||[]).includes('range')&&q.preset!=='custom'){delete q.from;delete q.to;}
  if(q.preset==='custom'&&!q.from&&!q.to)throw Error('Tarih aralığı için tarih girin.');
  if(q.from&&q.to&&q.from>q.to)throw Error('Başlangıç tarihi bitişten sonra olamaz.');
  if(r.accountRequired&&!q.account)throw Error('Bu rapor için cari seçin.');
  return q;
}
async function submitReportFilters(form){
  try{
    const q=reportQueryFrom(form);
    const a=state.reportAccounts.find(item=>item.id===q.account);
    if(a)state.reportChosenAccount={id:a.id,name:a.name};
    state.reportQuery=q;
    await loadReportPreview(q);
  }catch(e){toast(e.message,true)}
}
const reportUrl=(id,query={},suffix='')=>path(`/reports/${encodeURIComponent(id)}${suffix}?`+new URLSearchParams(query).toString());
async function loadReportPreview(query){
  const r=state.reportSelected;if(!r)return;
  const generation=++state.requestGeneration,company=state.company;
  const root=$('report-preview');if(root)root.innerHTML='<div class="center muted" style="padding:40px">Rapor hesaplanıyor…</div>';
  try{
    const data=await api(reportUrl(r.id,query));
    if(generation!==state.requestGeneration||company!==state.company||state.reportSelected?.id!==r.id)return;
    state.reportResult=data;state.reportQuery=query;
    renderReportPreview(data);
  }catch(e){if(!(e instanceof SessionEnded)&&generation===state.requestGeneration&&state.reportSelected?.id===r.id){$('report-preview').innerHTML=`<div class="error-box">${safe(e.message)}</div>`;toast(e.message,true)}}
}
function renderReportPreview(data){
  const root=$('report-preview');if(!root)return;
  const headers=Array.isArray(data?.headers)?data.headers:[];
  const types=Array.isArray(data?.types)?data.types:[];
  const rows=Array.isArray(data?.rows)?data.rows:[];
  const footerRows=Array.isArray(data?.footers)?data.footers:(Array.isArray(data?.footer)?[data.footer]:[]);
  const summary=Array.isArray(data?.summary)?data.summary:[];
  const total=Number(data?.total)||0;
  const cell=(v,j,tag='td')=>`<${tag} class="${types[j]==='money'||types[j]==='number'?'numeric':''}">${reportNumber(v)}</${tag}>`;
  root.innerHTML=`<div class="report-toolbar"><button class="btn primary" data-report-download="pdf" title="Raporu PDF olarak indir">PDF</button><button class="btn" data-report-download="xlsx" title="Raporu Excel olarak indir">Excel</button><span class="report-muted">${Math.min(rows.length,200)} / ${total} satır önizleme · Salt Okunur</span></div>`+
    (data.subtitle?`<div class="report-message">${safe(data.subtitle)}</div>`:'')+
    (summary.length?`<div class="report-summary">${summary.slice(0,12).map(line=>`<div class="report-chip"><small>${reportNumber(line[0])}</small><strong>${reportNumber(line[1])}</strong></div>`).join('')}</div>`:'')+
    (headers.length?`<div class="report-scroll" tabindex="0" aria-label="Rapor tablosu yatay kaydırılabilir"><table class="report-table"><thead><tr>${headers.map((x,j)=>cell(x,j,'th')).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${headers.map((_,j)=>cell(Array.isArray(row)?row[j]:'',j)).join('')}</tr>`).join('')}</tbody>${footerRows.length?`<tfoot>${footerRows.map(row=>`<tr>${headers.map((_,j)=>cell(Array.isArray(row)?row[j]:'',j)).join('')}</tr>`).join('')}</tfoot>`:''}</table></div>`:blank('Rapor tablosu boş.'))+
    (rows.length<total?`<p class="report-muted">İlk 200 satır görüntüleniyor. PDF ve Excel dosyası bütün satırları içerir.</p>`:'');
}
async function reportDownloadFetch(url,format,stem){
  ozet.assertOnline();
  const response=await fetch(API+url,{credentials:'same-origin',cache:'no-store',headers:{'x-requested-with':'DestekOfisMobile'}});
  if(!response.ok){let message='Dosya alınamadı.';try{message=(await response.json()).error||message}catch{}throw Error(message)}
  const mime=format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if(!String(response.headers.get('content-type')||'').includes(mime))throw Error('Beklenmeyen dosya türü.');
  const blob=await response.blob();if(blob.size>25*1024*1024)throw Error('Dosya çok büyük.');
  const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=`${stem}.${format}`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000);
}
async function downloadReport(format){
  if(!['pdf','xlsx'].includes(format)||!state.reportSelected||!state.reportResult)return;
  const report=state.reportSelected,company=state.company,query=state.reportQuery||{};
  const buttons=document.querySelectorAll('[data-report-download]');buttons.forEach(b=>b.disabled=true);
  try{await reportDownloadFetch(reportUrl(report.id,query,`/${format}`),format,`DestekOfis-${report.id}`);if(company!==state.company)toast('Şirket değişti; dosyanın şirket başlığını denetleyin.',true)}catch(e){toast(e.message,true)}finally{buttons.forEach(b=>b.disabled=false)}
}
async function downloadAccountStatement(id){
  try{await reportDownloadFetch(path(`/accounts/${encodeURIComponent(id)}/statement.pdf`),'pdf','Cari-Ekstre')}catch(e){toast(e.message,true)}
}
// 2.4.8 L1: mobil kullanım hakkının uyarısı her girişte (bitişe 7 gün kala "Lisansınız N gün sonra bitiyor." / hoşgörüde "Lisansınız bitti; mobil kullanım hakkınız N gün sonra sona erecek.").
function hakNotu(ileti){const el=$('license-banner');if(!el)return;el.textContent=ileti||'';el.classList.toggle('hidden',!ileti)}
async function startSession(){const auth=await api('/session');setAuth(auth);hakNotu(auth.mobilHak?.ileti||'');state.mobilHak=auth.mobilHak||null;state.writesEnabled=auth.writesEnabled===true&&!ozet.aktif();state.writes=auth.writes||{};setPage('home')}
// ---------- 2.4.7 M2: cihaz anahtarı, eşleme ve imzalı giriş ----------
const KEY_DB='destekofis-mobil',KEY_STORE='cihaz';
function keyDb(){return new Promise((resolve,reject)=>{const r=indexedDB.open(KEY_DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(KEY_STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function keyOp(mode,fn){const db=await keyDb();return new Promise((resolve,reject)=>{const tx=db.transaction(KEY_STORE,mode);const req=fn(tx.objectStore(KEY_STORE));tx.oncomplete=()=>{db.close();resolve(req.result)};tx.onerror=()=>{db.close();reject(tx.error)}})}
const b64url=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const secure=()=>window.isSecureContext&&!!window.crypto?.subtle&&!!window.indexedDB;
// 2.4.7 gezinti D6: mobil imzalı tarayıcıda tür ekranın kısa kenarından da okunur (yaygın eşik: dokunmatik + kısa kenar ≥ 600 CSS px → Tablet; telefon
// döndürülünce de kısa kenarı < 600). Masaüstü imzası (dokunmatik dizüstü dahil) Uzak Tarayıcı kalır. Tür yalnız Yönetim → Mobil Cihazlar'da gösterilir.
function deviceKind(){const ua=navigator.userAgent||'';if(/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1))return 'tablet';if(/iPhone|iPod|Android.*Mobile|Windows Phone|Mobile/i.test(ua)){const touch=navigator.maxTouchPoints>0||'ontouchstart' in window;const side=Math.min(Number(screen?.width)||0,Number(screen?.height)||0);return touch&&side>=600?'tablet':'telefon'}return 'tarayici'}
function deviceNameGuess(){const ua=navigator.userAgent||'';if(/iPad/.test(ua))return 'iPad';const kind=deviceKind();if(kind==='tablet')return 'Tablet';if(/iPhone/.test(ua))return 'iPhone';return kind==='telefon'?'Android Telefon':'Uzak Tarayıcı'}
const scanState={stop:true,gen:0}; // 2.4.8 M4: simgedeki kamera taraması (Vazgeç / başka panel → durur, kamera kapanır)
function showPanel(id){if(id!=='scan')scanState.stop=true;for(const p of ['login-form','pair-form','unpaired','ios-guide','scan'])$(p).classList.toggle('hidden',p!==id);$('login').classList.remove('hidden');$('app').classList.add('hidden')}
// 2.4.8 M4: iOS simgesinde eşli değilse "Karekodu Okut" (simgenin deposuna eşleme) + yeni karekod notu; iOS tarayıcı sekmesinde eşleme yapılmaz → yönlendirme.
const UNPAIRED_DEFAULT=$('unpaired-text').textContent;
const UNPAIRED_ICON='Bu simge eşli değil ya da eşlemesi kaldırıldı. Karekodu Okut\'a dokunup bilgisayardaki DestekOfis karekodunu okutun.';
function showUnpaired(message){state.user=null;if(karekod.iosTarayici()){showIosGuide(message);return}const icon=karekod.iosSimge();$('unpaired-text').textContent=icon?UNPAIRED_ICON:(message||UNPAIRED_DEFAULT);for(const id of ['scan-open','unpaired-icon-note'])$(id).classList.toggle('hidden',!icon);$('scan-error').classList.add('hidden');showPanel('unpaired')}
function showIosGuide(message){state.user=null;$('ios-guide-reason').textContent=message||'';$('ios-guide-reason').classList.toggle('hidden',!message);showPanel('ios-guide')}
// Simgede kamera: karekod çözülür, adres bu ofisin eşleme adresi mi denetlenir (başka köke gidilmez), kod bugünkü eşleme formuna verilir.
async function startScan(){const err=$('scan-error');err.classList.add('hidden');const gen=++scanState.gen;scanState.stop=false;showPanel('scan');$('scan-status').textContent='Kamera açılıyor…';
  const iptal=()=>scanState.stop||gen!==scanState.gen;let text=null;try{text=await karekod.karekodOku($('scan-video'),{iptal,durum:t=>{if(!iptal())$('scan-status').textContent=t}})}catch(e){if(!iptal())unpairedError(e.message);return}
  if(text===null||iptal())return;const r=karekod.eslesmeKodu(text,location);if(r.hata){unpairedError(r.hata);return}showPair(r.kod)}
function unpairedError(message){showUnpaired();$('scan-error').textContent=message;$('scan-error').classList.remove('hidden')}
$('scan-open').addEventListener('click',()=>{startScan()});
$('scan-cancel').addEventListener('click',()=>{scanState.stop=true;showUnpaired()});
const pairing={code:''};
function showPair(code){pairing.code=code;$('device-name').value=deviceNameGuess();showPanel('pair-form')}
// Uzak bağlantıda girişin cihaz kanıtı: meydan okuma + cihaz anahtarıyla imza. Ofis ağında uç yoktur (404) → olağan giriş.
async function loginProof(){let ch;try{ch=await api('/session/challenge')}catch(e){if(e.status===404)return null;throw e}
  if(!secure())throw Error('Bu bağlantı güvenli değil (https gerekli); cihaz doğrulanamadı.');
  const stored=await keyOp('readonly',s=>s.get('anahtar'));if(!stored?.privateKey)throw Error('Bu tarayıcıda cihaz anahtarı yok; karekodu yeniden okutun.');
  const signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},stored.privateKey,new TextEncoder().encode(`DestekOfis-mobil-giris\n${ch.device}\n${ch.nonce}`));
  return {nonce:ch.nonce,signature:b64url(signature)}}
$('pair-form').addEventListener('submit',async e=>{e.preventDefault();const button=$('pair-submit');button.disabled=true;$('pair-error').classList.add('hidden');try{
  if(!secure())throw Error('Eşleme için güvenli bağlantı (https) gerekir; karekoddaki adresi açın.');
  const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);const publicJwk=await crypto.subtle.exportKey('jwk',keys.publicKey);
  const enc=await ozet.sifreAnahtari();
  const paired=await api('/eslesme',{kod:pairing.code,ad:$('device-name').value,tur:deviceKind(),anahtar:{kty:publicJwk.kty,crv:publicJwk.crv,x:publicJwk.x,y:publicJwk.y},sifre:enc.acik});
  await keyOp('readwrite',s=>s.put({privateKey:keys.privateKey,publicJwk},'anahtar'));
  await ozet.eslesmeKaydet(paired,enc);
  pairing.code='';toast('Cihaz eşlendi. Kullanıcı adınız ve parolanızla girin.');showPanel('login-form')
}catch(err){if(err instanceof SessionEnded)return;$('pair-error').textContent=err.message;$('pair-error').classList.remove('hidden')}finally{button.disabled=false}});

$('login-form').addEventListener('submit',async e=>{e.preventDefault();const button=$('login-submit');button.disabled=true;$('login-error').classList.add('hidden');try{const proof=await loginProof();await api('/session/login',{username:$('username').value,password:$('password').value,...(proof||{})});$('password').value='';await startSession()}catch(err){$('login-error').textContent=err.message;$('login-error').classList.remove('hidden');if(err.unreachable)ozet.offer().then(has=>{if(has)$('login-error').textContent=`${err.message} ${ozet.OFFLINE_HINT}`})}finally{button.disabled=false}});
$('company').addEventListener('change',e=>{state.company=e.target.value;state.reportSelected=null;state.reportQuery=null;state.reportResult=null;state.reportChosenAccount=null;state.reportCatalog=[];setPage('home')});
document.addEventListener('click',async e=>{const reportPick=e.target.closest('[data-report-pick]');if(reportPick){selectReport(reportPick.dataset.reportPick);return}const reportBack=e.target.closest('[data-report-back]');if(reportBack){renderReportCatalog();return}const reportSearch=e.target.closest('[data-report-search]');if(reportSearch){searchReportAccounts();return}const reportDownload=e.target.closest('[data-report-download]');if(reportDownload){downloadReport(reportDownload.dataset.reportDownload);return}const reportStatement=e.target.closest('[data-account-statement]');if(reportStatement){downloadAccountStatement(reportStatement.dataset.accountStatement);return}const nav=e.target.closest('[data-nav]');if(nav){setPage(nav.dataset.nav);return}const row=e.target.closest('[data-detail]');if(row){const [kind,id]=row.dataset.detail.split(':');if(id)detail(kind,id);return}const act=e.target.closest('[data-action]')?.dataset.action;if(!act)return;if(act==='refresh'){if(ozet.aktif())return ozet.refresh(startSession);if(!state.companies.length)return startSession().catch(err);state.selected?detail(state.selected.kind,state.selected.id):load()}if(act==='more')loadMore();if(act==='back')showList(state.selected?.id);if(act==='logout'){if(!ozet.aktif()){try{await api('/session/logout',{})}catch{}}loggedOut()}});
$('content').addEventListener('input',e=>{if(e.target.id==='list-search')listSearch(e.target.value,e.target.selectionStart)});
$('content').addEventListener('submit',e=>{if(e.target.id==='report-filter-form'){e.preventDefault();submitReportFilters(e.target)}});
// Karekoddan açılış: #eslesme=<kod> (kod sunucuya adres satırıyla gitmez); adres çubuğundan hemen silinir.
ozet.bagla({keyOp,b64url,secure,setAuth,serverState,loggedOut,showUnpaired,setPage,state,SessionEnded,hakNotu}); // 2.4.7 M3 (2.4.8 L1: hakNotu)
// 2.4.7 gezinti D9: sayfa açılırken lisans kapısı (programın remote-license'ı ya da kapıcının kapi-lisans / kapi-lisans-dogrulanamadi yanıtı) giriş ekranında
// gerekçesiyle yazılır — önceden ileti yutuluyor, boş giriş ekranı geliyordu (açık oturumda ↻ iletiyi zaten gösteriyordu).
const LICENSE_CODES=new Set(['remote-license','kapi-lisans','kapi-lisans-dogrulanamadi']);
// 2.4.8 M4: iPhone / iPad tarayıcı sekmesinde (simge değil) karekod sayfası EŞLEMEZ ve kodu sunucuya göndermez (tüketmez; karekod 5 dk geçerli kalır): yalnız
// "Ana Ekrana Ekle → simgede Karekodu Okut" yönlendirmesi. Simge Safari'den ayrı depoyla açılır; Safari'de yapılan eşleme simgeye geçmezdi (B1).
(async()=>{const m=karekod.KOD_KALIBI.exec(location.hash);if(m){history.replaceState(null,'',location.pathname+location.search);if(karekod.iosTarayici()){showIosGuide();return}showPair(m[1]);return}try{await startSession()}catch(e){if(!(e instanceof SessionEnded)){loggedOut();if(LICENSE_CODES.has(e.code)){$('login-error').textContent=e.message;$('login-error').classList.remove('hidden')}else if(e.unreachable)ozet.offer()}}})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
// 2.4.7 M5: kayıt girişi (yazma.js — tahsilat, ödeme, taksit tahsilatı, stok girişi); modül yüklenemezse mobil salt okunur kalır.
// 2.4.7 gezinti B1: sunucu kapalıyken açılan sayfada modül yüklenemezse sonraki kayıt açılışında yeniden denenir (sunucu dönünce düğmeler gelir; sw.js modülleri de önbellekte tutar).
// Tarayıcı başarısız modül isteğini belge boyunca hatırlar → yeniden denemede adres sorgu ekiyle değişir.
let yazma=null,yazmaSozu=null,yazmaDeneme=0;const yazmaYukle=()=>yazmaSozu||(yazmaSozu=import(yazmaDeneme++?`./yazma.js?r=${yazmaDeneme}`:'./yazma.js').then(m=>{yazma=m;m.initYazma({state,path,safe,money,toast,detail,refreshRows,recordChanged,loggedOut,serverState});return m}).catch(()=>{yazmaSozu=null;return null}));yazmaYukle();
