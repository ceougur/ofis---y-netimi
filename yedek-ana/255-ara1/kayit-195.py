import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- S-255-39 = A (KULLANICI {T} UTC 25.12.2026, AYNEN: "A"; sorulan: "Gider Ödemesi'ndeki iki hatayı şimdi düzelteyim mi: A mı, B mi?" — A: "İkisini de düzelteyim, yaklaşık 2 saat ekler."): Gider Ödemesi ailesinde kullanıcı izniyle SON düzeltme turu açıldı; kapsam YALNIZ B-1 ve B-2. Kabul: hücre 15 (iki yeni alt hücre), 17, 18; dört mutant; komşu testler; bir tam `npm test`; yalnız bu farka bir dar kontrol. ÇELİŞKİ DENETİMİ: S-255-37 = A, S95 = A, S-PG-3 = A, S-KD3-3 = a — aykırılık yok (B-2 sonuncusunu yerine getirir; S95 işaretsiz ödemede aynen). S-255-38 yanıtı ayrıca gelmedi: öneri A (2.5.6) duruyor.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
