import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-SON-3 ({T} UTC 25.12.2026): SON-2'nin dört düzeltmesi testli (iki kodda): V1 10 / 10 (v2.5.4'ün gerçek koduyla devredilmiş dosya ve Devri Yenile dahil) · P1 ekran 94 / 94 (eski kodda 4 kırmızı) · L1 yeşil (eski kodda liste 1.000, elle borcun kalanı kayıp) · K1 8 / 8 (eski kodda kart silinmiş). Dokunmadan kaydet'in yeni satırı koşuyor. V1'in komşuları (77 dosya) makine boşalınca.
  KUŞKU (ms-255, araştırılıyor): devredilmiş dosyada, geçen yıl KDV payıyla değersiz yazılmış faturaya yeni yılda iade kabul ediliyor, KDV iki kez iner (devredilmemiş dosya reddeder). Dört seyrek şart; KDV payı ailesinin tur hakkı bitti → hüküm inceleme raporu gelince (BİLİNEN SINIR adayı; çıkış yolu: iadeyi iptal etmek).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
