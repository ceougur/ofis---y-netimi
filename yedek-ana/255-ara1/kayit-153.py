import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-KAHIN-2 (BAŞ MİMAR KARARI, {T} UTC 24.12.2026): ikinci ve SON kâhin bakımı kod birleşmeden başladı (`kb-2` tabanı 2b390193d, `mb-2` tabanı ff0b53021; girdi `kahin-2-girdi.md` 28f4b2c90). Neden: kâhin kodu görmez, kural kullanıcının kararlarında yazılı; beklemenin kazancı yok, son aday erkene gelir. Yeni kod kuralı doğarsa (S-255-32 = kural değil, okuma) kâhinde SUS yazılı. Yeni kartın sınırında "yeni borç" kartının da sayılması baş mimar yorumudur (SK-57 = A'nın gerekçesi), kâhine DEĞERLENDİR diye verildi. `kb-1` ve `mb-1`in ana oturum koşuları ikinci bakımla birlikte bir kez yapılır.
  ÇELİŞKİ DENETİMİ: S-C5C-4 = A, SK-57 = A, SK-58 = A, SK-59 = A, S118 = B, S140 = A, S151 = B, S-255-9 = A, S-254-KART-KALAN = B, S-255-21 = A, S-255-22 = A, S-255-31 = A okundu; aykırı karar yok.
"""
open(K+p,'w',encoding='utf-8').write(t); print('yazıldı',T)
