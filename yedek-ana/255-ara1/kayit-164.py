import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""

- BM-255-GOZ-S33-ARA-2 ({T} UTC 24.12.2026): `dk-s33-b`nin TASLAĞI (5c0f568bb; iki göz de sürüyor): Y1 ve Y2 YÜKSEK, O1 ORTA. Y1 ana oturumda ÜRETİLDİ (`o5c.mjs`): 14.01 faturaya 800 · 20.01 kilit 31.12 · 05.02 kilit 31.01 · 20.02 Şüpheliden Çıkar · 22.02'de TARİHİ 10.02 yazılan faturasız 200 → yeni kod alır ve Mutabakat kırmızı; 2.5.4 aynı kaydı anlaşılmaz bir cümleyle reddeder. Y2 (Değersiz silinince kırmızı) ve O1 (kilitten önceki çekin tutarı kilitten sonra büyütülebiliyor) ana oturumda henüz üretilmedi.
  AYNI ŞARTLARDA 2.5.4 (`o5c.mjs` C, `o5d.mjs` Z1–Z3; ana oturum): 14.01'de iadeli faturaya kalanından fazla (800 / 600) → 20.01 kilit 31.12: davalık tutar 300'den 500'e geri çıkar, Mutabakat KIRMIZI. ÇIKIŞ YOLU VAR: tahsilat 600'e indirilip 200 faturasız girilince (ya da tahsilatın faturası boşaltılınca) temiz. İADESİZ faturada 2.5.4 fazlasını baştan almaz, kusur doğmaz.
- BM-255-KACINCI ({T} UTC; KULLANICI, AYNEN: "Davalık müşteri sorunu kaçıncı denemede hata verdi, gerçek hayatta ne sıklıkla karşılaşılır bu hatayla?"): bugünkü hâl ALTINCI yazım (02cfc84d7 10.39 TSİ, fde23d203, 1abdbdbf2, 99aa113bd, b681b83bf, 4cd8fc6d6). SIKLIK ÖLÇÜLEMEZ (müşteri verisine bakılmaz); şartlar sayılır: davalık müşteri + faturasından iade + o faturaya kalanından fazla tahsilat + kaydın ardından kilit; bulunan hatalar için ayrıca bir ya da iki şart (geriye tarihli Değersiz ya da tahsilat, ikinci kilit).
SORULACAK ({T} UTC 24.12.2026; FREN SORUSU, yanıt BEKLENİR; önceki "farklı modele baştan yazdıralım mı" sorusunun yerine geçer, ÖNERİ DEĞİŞTİ):
  S-255-36 davalık müşteride kilit düzeltmesi (S-255-7 ve onun ardındaki S-255-32, S-255-33). A (ÖNERİ): 2.5.5'ten ÇIKAR; bu konuda program 2.5.4'ün aynısı kalır, kusur çıkış yoluyla birlikte BİLİNEN SINIRLAR'a yazılır, sonraki sürümde baştan ele alınır. B: farklı bir modele baştan yazdırılır, sonra bağımsız göz; 2.5.5 uzar.
  NEDEN DEĞİŞTİ: kilitten sonra eski kaydı yeniden yorumlama yolu altı yazımda kapanmadı; her düzeltme başka bir sırada fark açıyor. 2.5.4'ün aynısı kalınca 2.5.4'te temiz dosya TANIM GEREĞİ temiz kalır.
  ÇELİŞKİ DENETİMİ: A, S-255-7 = A'yı (23.12) geri çeker (soruda söylenir); S-255-31 = A ve S-255-33 = A zaten 2.5.4'ün davranışıdır, aynen kalır; S-255-32'nin konusu ortadan kalkar; DÖNGÜ FRENİ (2) ve 'SONRAKİ SÜRÜME BIRAK' ile AYNI yönde.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
