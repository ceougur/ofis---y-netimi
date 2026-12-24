import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
assert t.count('- S-255-37 (SORULACAK 20:48 UTC;')==1
t=t.replace('- S-255-37 (SORULACAK 20:48 UTC;',f'- S-255-37 **SORULDU 20:52, YANITLANDI {T} UTC 24.12.2026 = A** (kullanıcı, AYNEN: "Önerini uygula") (kayıt 20:48 UTC;')
t+=f"""

- BM-255-SORU-YANIT-14 ({T} UTC 24.12.2026; KULLANICI KARARI, AYNEN: "Önerini uygula"): S-255-37 = A → cariden ALINMIŞ, geri verilmemiş para Gider Ödemesi'nde açık borç SAYILMAZ. Kutu görünür; işaretlenirse ödemenin tamamı (öbür açık borçları aşan kısmı) gider yazılır, alınan para borç olarak kalır; işaretlenmezse ödeme bugünkü gibi borçtan düşer. Alış faturası, Alacak Yaz, açılış ve iade borcu ESKİSİ GİBİ önce kapanır (S-PG-3 = A aynen).
  KULLANICI (20:50 UTC, AYNEN: "Bir süre ekran başında olmayacağım sorunu sor"). ÇELİŞKİ DENETİMİ: S-255-37'de; S-PG-3 = A, 28.11.2026 kutu kararı ve S-PG-8 = A aynen geçerli.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
