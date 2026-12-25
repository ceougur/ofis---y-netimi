import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-HAKEM-SAYIM ({T} UTC 25.12.2026): 2.376 karşılaştırma (tek dosya 1.450 + ikiz 926; betik hakem/say.py): önceki kod (9232e1cd3) 194, bugünkü kod (dd73af69f) 56 yerde modelden ayrılıyor; düzelen 138, BOZULAN 0. DENENDİ, ALINMADI (deneme kopyasında; ölçüt önceden yazılmıştı: "doğru diziyi bozarsa alınmaz"): iade borcunu gün sırasıyla yürüten sürüm 1.165 dizide 13 düzeltip 32 bozdu; yalnız üst sınır ekleyen sürüm 44 zor dizide 4 düzeltti (yeni kod ve yeni test turu etmez). Aile burada KAPANDI: kalan sapmalar bilinen sınırda (c4afc1595). Son dar kontrol `dk-iade-2` (rastgele sınavda olmayan kayıt türleri ve ekran).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
