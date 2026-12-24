import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
p='2.5.5-IS-LISTESI.md'; s=oku(p)
bas='AÇIK OLAN SORU YOK (12:49 UTC 24.12.2026).'
assert s.count(bas)==1
s=s.replace(bas,f"""SORULACAK ({T} UTC 24.12.2026; FREN SORUSU: `para` iki düzeltme hakkını kullandı, bağımsız göz yine YÜKSEK buldu; yanıt BEKLENİR, 5 dk yetkisi uygulanmaz):
  S-255-31 davalık (şüpheli) müşteriden, faturasından fazla gelen para. ÖRNEK (yayındaki 2.5.4'te ve yeni kodda denendi): faturaları 600 ve 500 TL, ikisi de davalık; 800 TL gelir, hepsi ilkine yazılır. S-255-19 = A ile kayıt alınıyor, fazla 200 öbür faturadan düşüyordu; ama 2.5.4'te yazılmış bir kayıt türünde (20 Ekim'de girilip tarihi 10 Ekim yapılan tahsilat) davalık tutar yeni kodda kendiliğinden 500'den 300'e iniyor, Değersiz yazılmışsa Mutabakat Testi kırmızı. A (ÖNERİ): kolaylık bu sürümden çıkar; program 2.5.4'teki gibi 800'ü tek kayıtta almaz ve "Tutarı 600'e indirin" der, kullanıcı 600 + 200 girer. İşin içindeki gerçek hata düzeltmesi KALIR (S-255-7): Ocak'ta yazılan böyle bir tahsilattan sonra 31 Aralık kilitlenince (ya da devredilince) davalık tutar bugün 300'den 500'e geri çıkıyor, Mutabakat kırmızı; 2.5.5'te çıkmaz. DENENDİ (ayrı ağaç para-dar-255, birleşmedi): yedi örneğin yedisi, 2.5.4 dosyası aynen. B: kolaylık kalır, üçüncü ve son kez başka yöntemle düzeltilir (karar, kaydın yazıldığı anda satıra yazılır; kilit ve geri yükleme yolları da yazılır), sonra yeniden bağımsız göz. A seçilirse S-255-19 ve S-255-29 sonraki sürüme; iki kâhinin tek bakımına S181 = B geri yazılır. ÇELİŞKİ DENETİMİ: S-255-7, S-255-19, S-255-29, S181 = B, S155 = A, S168 = B, S-T4-1-K = A, DÖNGÜ FRENİ (21.12.2026).

12:49 UTC'de AÇIK SORU KALMAMIŞTI.""")
yaz(p,s); print('yazıldı',T)
