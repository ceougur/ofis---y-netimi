import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""

- BM-255-GOZ-S33-ARA ({T} UTC 24.12.2026): `dk-s33-a`nın TASLAĞINDA bir bulgu (B1; 24c214d4e; göz sürüyor), ana oturumda ÜRETİLDİ (`o5b.mjs` N). 2.5.4'te temiz dosya yeni kodda Mutabakat KIRMIZI açılıyor: borç 500, fatura 1.000, iade 400, davalık 500 · 14.01 faturaya 800 · 15.01 yeni borç 1.000 · 20.01 kilit 31.12 · 22.01 faturasız 300 · 25.01'de TARİHİ 21.01 yazılan Değersiz 200. Bakiye 800 ve şüpheli 0 iki sürümde aynı; yalnız uyarı boş yere çıkıyor ("yazıldığı andaki sınırı (0,00 TL) aşıyor"). Değersiz bugünün tarihiyle (O) ya da tahsilattan önce doğal sırayla (P) yazılınca TEMİZ → çok seyrek (geriye tarihli Değersiz + kilitten önce fazla tahsilat + araya giren yeni borç).
  KÖK: kesintinin uygulanıp uygulanmayacağı iki yazılı tutara bakarak karar veriyor (Şüpheliden Çıkar başlığı, taşan Değersiz); Mutabakat Testi'nin kendi bütün denetimlerine bakmıyor. YENİ TUR AÇILMADI (D BM-255-FARKLI-MODEL): kullanıcıya yazılıyor. Aday yön (kod yazılmadı): karar, Mutabakat Testi'nin kendi denetim işlevini kesintili hesapla çalıştırıp temizse kesintiyi uygular; o zaman "temiz dosya kırmızıya dönmez" tanım gereği olur.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
