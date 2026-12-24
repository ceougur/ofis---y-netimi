import os
import re
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
bir('YANIT BEKLENİR; `dk-son-4` O1;',f'YANITLANDI {T} UTC = **A**, kılavuza ekleme YAPILMAZ (D BM-255-SORU-YANIT-11); `dk-son-4` O1;')
bir('S-255-35 (iade; seyrek) SORULUYOR','S-255-35 = A (kullanıcı; böyle kalır, BİLİNEN SINIR)')
t+=f"""

- BM-255-SORU-YANIT-11 ({T} UTC 24.12.2026; KULLANICI KARARI, AYNEN: "Önerini uygula, klavuza ekleme yapma ama"): S-255-35 = **A**: bir kısmı değersiz yazılmış, iki ayrı KDV oranlı faturadan yüksek oranlı mal geri gelirse program bugünkü gibi iadeyi alır; indirilmiş KDV payı değişmez, uyarı yazılmaz. Kod ve kâhin DEĞİŞMEZ. Kılavuza cümle EKLENMEZ (önerinin o yarısı kullanıcı sözüyle kalktı); yalnız sürüm belgesinin BİLİNEN SINIRLAR'ında bir satır.
  ÇELİŞKİ DENETİMİ: S-MMI-5 = A, S-DKM2-2 = A okundu; aykırı yok.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n')
p='2.5.5-DEVAM/taslak/PARA-BELGE.md'; t=open(K+p,encoding='utf-8').read()
bir("## BİLİNEN SINIRLAR (KDV payı; S-255-35'in yanıtına göre)","## BİLİNEN SINIRLAR (KDV payı; S-255-35 = A) — yalnız sürüm belgesine; kılavuza GİRMEZ (kullanıcı, AYNEN: \"klavuza ekleme yapma ama\")")
bir('- (A seçilirse) İki ayrı','- İki ayrı')
open(K+p,'w',encoding='utf-8').write(t)
p='2.5.5-DEVAM/DURUM.md'; t=open(K+p,encoding='utf-8').read()
i=t.index('- S-255-35 (iş listesi C;'); j=t.index('\n',i)
t=t[:i]+"- Bekleyen karar sorusu YOK. S-255-35 = A (böyle kalır; kılavuza EKLENMEZ, yalnız sürüm belgesinin BİLİNEN SINIRLAR'ında). S-255-34 SORULMADI: cevabı eski kararda (D BM-255-KDV-PAYI)."+t[j:]
t=re.sub(r'\(ana oturum; \d\d:\d\d UTC 24\.12\.2026',f'(ana oturum; {T} UTC 24.12.2026',t,count=1)
open(K+p,'w',encoding='utf-8').write(t); print('yazıldı',T)
