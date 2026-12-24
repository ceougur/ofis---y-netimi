import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""

- BM-255-DK-KDV ({T} UTC 24.12.2026): `dk-kdv` BİTTİ (rapor dalı claude/ajan-255-dk-kdv, e94cdec02; ileti `ana-yanit/dk-kdv.md`): B1–B3 yukarıda düzeltildi; 5 DÜŞÜK. B4 (faturasız borçta "hangi faturadan geldiği ayrılamıyor" cümlesi yanıltıyor; farkla geldi) DÜZELTİLDİ (46e427aef, 32 / 32). B5 (ilk şüpheli kayıt silinip geç günle yeniden alınırsa pay eksik; 5 şart), B7 (onay açıkken başka kullanıcı yazarsa onaydaki pay eski), B8 (hemen tıklanan kutu) → SONRAKİ SÜRÜME. B6 (payı alınmış faturanın KDV'si düzenlemeyle düşerse pay kendiliğinden küçülmez) = S-255-35'in başka yolu, aynı BİLİNEN SINIR satırına.
  TEK DAR KONTROL: KDV'nin son turu (151fa3e44..46e427aef) ve uyarı yazısı (f1c49b805..05b38aaab) birlikte, yeni göz `dk-son-5` (metin `dk-son-5-istem.txt`; ağaç claude/ajan-255-deneme-ana). KDV ailesinin düzeltme hakkı BİTTİ: yeni YÜKSEK / ORTA çıkarsa kullanıcıya sorulur (DÖNGÜ FRENİ (2)), uç durum süzgecinden geçerek.
- BM-255-TAM-TEST ({T} UTC): birleşik ağacın (697c36613; bütün paketler) BİR tam `npm test`i 17:52'de başladı (UTC saatiyle; ~1,5 saat). Stok kabulü (S-255-28 = A, elle yazılmış dört sayı) 5 / 5.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
