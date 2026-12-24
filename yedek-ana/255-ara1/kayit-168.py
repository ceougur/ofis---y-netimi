import os
T=os.environ['T']
Z='/root/destek-ortam/ana-yk/zemin-255/docs/2.5.5-DEGISIKLIKLER.md'; t=open(Z,encoding='utf-8').read()
i=t.index('- Aynı müşteride (davalık, iadeli faturasına kalanından fazla tahsilat yazılmış, dönem ondan sonra kilitlenmiş)'); j=t.index('- Davalık müşteride faturaya bağlı çek 31 Aralık kilitlenmeden önce yazıldıysa',i)
t=t[:i]+"""- Aynı müşteride (davalık, iadeli faturasına kalanından fazla tahsilat yazılmış, dönem ondan sonra kilitlenmiş) üç seyrek sırada Mutabakat Testi boş yere uyarır; müşterinin borcu doğrudur:
  - Değersiz Alacak geriye tarihle yazılmışsa kırmızı “Şüpheli Alacak Kayıtları” uyarısı çıkar: Değersiz satırını silin, tahsilatı ikiye bölün (faturanın kalanı kadarını faturaya, artanını fatura seçmeden), kalan varsa Değersiz'i yeniden yazın.
  - Ocak da kilitlenip Şüpheliden Çıkar dendikten sonra geriye tarihli tahsilat girilirse ya da önceki sürümde yazılmış Değersiz satırı silinirse sarı “Kural Değişikliği Farkı” uyarısı çıkar: Dönem Kilidi'ni 31 Aralık'a alıp yeniden 31 Ocak'a getirin (Kilidi Kaldır'ı kullanmayın).
"""+t[j:]
open(Z,'w',encoding='utf-8').write(t)
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; t=open(p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-UYARI-METNI ({T} UTC 24.12.2026; KULLANICI, AYNEN: "Hatayı ve çıkış yolunu program söylüyor mu kullanıcıya"): dört uç durum yeni kodda EKRANDA açıldı (`ekran-uc.mjs`, `yol.mjs`; Yönetim › Sistem ve Defter Mutabakatı raporu). B1: KIRMIZI, yalnız denetimin adı yazar; hangi müşteri, hangi satır, ne yapmalı YOK (raporda da "1 satır · Fark Var"). Y1 ve Y2: KIRMIZI DEĞİL, SARI ("yeni işlemleri engellemez … Kural Değişikliği Farkı … Kural Farkı Düzeltme ile ilk açık güne alınır"); pencere ise "Düzeltilecek kural farkı yok … Kilidi Aç → Yeniden Kilitle" der. O1: uyarı yok. DÜZELTME: önceki kayıtlarda Y1 / Y2 için 'kırmızı' denmesi yalnız API'nin `ok` alanıdır; ekranda sarı. Sürüm belgesinin satırları buna göre düzeltildi.
  DAHA KOLAY ÇIKIŞ (denendi): Y1 ve Y2'de kilidi 31.12'ye alıp yeniden 31.01'e getirmek yeter. Y1'de Kilidi KALDIRIP yeniden kilitlemek kırmızıya düşürür → pencerenin "Kilidi Aç → Yeniden Kilitle" sözü bu durumda yanıltır.
  İŞ (BAŞ MİMAR ÖNERİSİ, 'önerini uygula' yetkisiyle 2.5.5'e alındı; kullanıcıya yazıldı): yalnız YAZI, hesap değişmez. (1) Şüpheli Alacak Kayıtları uyarısı müşterinin adını, satırı (gün, tutar) ve ne yapmalıyı yazar (Yönetim › Sistem ve Defter Mutabakatı). (2) Kural Değişikliği Farkı yalnız alt defter hesabındaysa (fişle düzeltilmez) uyarı doğrudan çalışan yolu söyler: Son Kapalı Gün bir önceki dönem sonuna alınır, sonra eski güne getirilir. Son birleşimde, ana oturumda; test: ekranda metin + eski kodda kırmızı.
  ÇELİŞKİ DENETİMİ: DEVİR NEDEN DURDU (27.11.2026; aynı ilke), S145 = A / S155 = A / S270 = A (anlaşılır ret iletisi), S20 = A (uyarı ≠ sapma) okundu; aykırı yok. ÖNERİ SÜZGECİ: günlük işi bozmaz, yalnız uyarı çıktığında görünür.
"""
open(p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
