S.M='.hof-modal-backdrop.is-visible';
S.top=(p)=>p.locator(`${S.M}:nth-last-child(1 of ${S.M})`);
S.form=(p)=>S.top(p).evaluate(m=>{const o=[];const lab=e=>{const l=e.labels&&e.labels[0];return (l?l.innerText:e.getAttribute('aria-label')||e.placeholder||'').replace(/\s+/g,' ').slice(0,90)};
 for(const e of m.querySelectorAll('input,select,textarea')){if(!e.offsetParent)continue;o.push(`${e.tagName}[${e.type}] name=${e.name} id=${e.id} "${lab(e)}" = ${e.type=='checkbox'||e.type=='radio'?e.checked+'/'+e.value:e.tagName=='SELECT'?JSON.stringify([...e.options].map(x=>(x.selected?'*':'')+x.value.slice(0,24)+':'+x.text.slice(0,80)).slice(0,25)):e.value}`)}
 return o.join('\n')});
S.txt=async(p,n=4000)=>(await S.top(p).innerText()).replace(/\n{2,}/g,'\n').slice(0,n);
S.btn=(p,ad)=>S.top(p).getByRole('button',{name:ad});
S.res=(p,ad)=>p.screenshot({path:S.klasor+'/resim/'+ad+'.png'});


S.btns=(p)=>S.top(p).evaluate(m=>[...m.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>(b.disabled?'(pasif)':'')+b.innerText.replace(/\s+/g,' ')+(b.title?' {'+b.title.slice(0,140)+'}':'')).join(' | '));
S.giris=async(ad,url,saat)=>{const o=await ac(ad,url,saat);const p=o.page;await p.locator('input').first().fill('admin');await p.locator('input[type=password]').first().fill(S.parola||'Ms-Ux-2026!');await p.getByRole('button',{name:'Giriş Yap'}).click();await p.waitForTimeout(2500);return o;};
S.kapa=async(p)=>{const x=S.btn(p,/^Vazgeç/).last(); if(await x.count()) await x.click(); else await p.keyboard.press("Escape"); await p.waitForTimeout(600);};
S.tikla=async(p,n,ms=900)=>{const l=S.top(p).locator('button,[role=tab],a').filter({hasText:n}).filter({visible:true});await l.first().click();await p.waitForTimeout(ms);};
S.cari=async(p,ad)=>{ // cari kartını ekrandan aç
 for(let i=0;i<6;i++){ if(!(await p.locator(S.M).count()))break; await p.keyboard.press('Escape'); await p.waitForTimeout(300);}
 await p.locator('nav button, aside button').filter({hasText:/Cari$/}).first().click(); await p.waitForTimeout(900);
 const q=S.top(p).locator('input[type=search],input[type=text]').first(); await q.fill(ad); await p.waitForTimeout(1000);
 await S.top(p).getByText(ad,{exact:true}).first().click(); await p.waitForTimeout(1200);};

S.P=(net)=>{const x=net.filter(x=>x.startsWith('P')||x.startsWith('D')).join('\n');net.length=0;return x};
S.son=async(page)=>{for(let i=0;i<3;i++){const z=S.top(page).locator('button').last(); const t=await z.innerText(); if(/Kapat|Listeye/.test(t)&&t!=='Kartı Kapat')break; await z.click(); await page.waitForTimeout(1100);} };
S.menu=async(p,ad)=>{for(let i=0;i<6;i++){ if(!(await p.locator(S.M).count()))break; await p.keyboard.press('Escape'); await p.waitForTimeout(300);} await p.locator('button.hof-side-item').filter({hasText:ad}).first().click(); await p.waitForTimeout(1300);};

S.devir=async(p)=>{ await p.goto(S.m.url+'/admin.html#devir'); await p.waitForTimeout(2000); S.o.push((await p.locator('body').innerText()).match(/ŞİRKET: .*/)?.[0]);
 await p.getByRole('button',{name:'Yıl Sonu Devrini Başlat'}).click(); await p.waitForTimeout(1500);
 await S.b(p,'İleri',2500); await S.b(p,'İleri',1500); await S.b(p,'İleri',3500); await S.b(p,'İleri',1500); S.o.push('ONAY',(await S.kis(p)).slice(60)); };
S.b=async(p,n,ms=1500)=>{await p.getByRole('button',{name:n,exact:true}).last().click(); await p.waitForTimeout(ms);};
S.kis=async(p,n=9000)=>{const t=(await p.locator('body').innerText()).replace(/\n{2,}/g,'\n'); return t.slice(t.indexOf('yalnız görüntülenir.')+20).slice(0,n)};
S.sirket=async(p,ad)=>{for(let i=0;i<6;i++){ if(!(await p.locator(S.M).count()))break; await p.keyboard.press('Escape'); await p.waitForTimeout(300);} await p.locator('.hof-session-current').click(); await p.waitForTimeout(500); await p.locator('.hof-session-pick').filter({hasText:ad}).first().click(); await p.waitForTimeout(2500);};
S.rapor=async(p,r,ms=1300)=>{ if(!(await p.locator(S.M).count())||!(await S.txt(p,400)).includes('Tüm Raporlar')){await S.menu(p,'Raporlar'); await S.tikla(p,/^Tüm Raporlar/,1500);} await S.top(p).getByText(r,{exact:true}).first().click(); await p.waitForTimeout(ms); const t=await S.txt(p,60000); return t.slice(t.indexOf('denetim kaydı')+15);};
return 'ok';
