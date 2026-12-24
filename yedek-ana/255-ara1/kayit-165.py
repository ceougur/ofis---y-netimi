import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
a='SORULACAK (17:15 UTC 24.12.2026; FREN SORUSU, yanıt BEKLENİR;'
assert t.count(a)==1,t.count(a)
t=t.replace(a,f'SORULDU (17:16 UTC 24.12.2026, turun son iletisinde; YANITLANDI {T} UTC (D BM-255-SORU-YANIT-12): uç durum BİLİNEN SINIR, kod değişmez; FREN SORUSU;')
t+=f"""
- BM-255-SORU-YANIT-12 ({T} UTC 24.12.2026; KULLANICI KARARI, AYNEN: "Bu üç durum bilinen sınır olarak kabul edilsin, zorlamak anlamsız"; ekinde B1'in örneğinin ekran görüntüsü): S-255-36 = **uç durum böyle kalır** (SORU DÜZENİ'nin hazır seçeneği: BİLİNEN SINIR yazılır, kod ve kâhin DEĞİŞMEZ). SONUÇ: S-255-32 ve S-255-33'ün düzeltmesi (f1c49b805) olduğu gibi birleşir; yeni düzeltme turu YOK, farklı modele yazdırma YOK, düzeltmenin 2.5.5'ten çıkarılması YOK. İki gözün aynı sınıftaki bulguları (B1, Y1, Y2, O1) sürüm belgesinin BİLİNEN SINIRLAR'ına çıkış yoluyla yazılır; kılavuza cümle EKLENMEZ (S-255-35'te söylendiği gibi).
  BAŞ MİMAR YORUMU (kullanıcıya gösterildi): söz 'uç durum' diye de okunabilir; iki okunuşun sonucu aynıdır. Karar yalnız bu sınıf içindir (davalık müşteri + iadeli fatura + o faturaya kalanından fazla tahsilat + ardından kilit). Gözler bu sınıfın DIŞINDA bir müşteriyi bozan bulgu yazarsa o ayrı bulgudur, ayrıca değerlendirilir.
  ÇELİŞKİ DENETİMİ: S-255-7 = A, S-255-31 = A, S-255-32 = A, S-255-33 = A aynen; D BM-255-FARKLI-MODEL'in koşulu bu yanıtla kapandı; 'SONRAKİ SÜRÜME BIRAK' ve DÖNGÜ FRENİ (2) ile AYNI yönde.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
