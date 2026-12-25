import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-ADAY-1 ({T} UTC 25.12.2026): son birleşim etiketi t255-birlesim-8 = 400441c28 (dal claude/ajan-255-aday-ana). Yerel son aday t255-aday = onun üstüne üç küçük yetki / yazı maddesi; GitHub'a son aday kapısı temiz bitince gider. Son kodda koşan kapılar (400441c28): Gider Ödemesi'nin gizli kabulü 143 / 143 (para 68, defter 28, ekran 30 + 17) · modeller: defter 187 / 187, tutar 3.559 / 3.559, muhasebe öz testi 516 / 516, e-belge 114 + 27, maliyet 41.306 / 41.306, mobil yazma 56 / 56 (iki senaryo eskiden beri hariç: E02 havale / POS, bekleyen karar), cari 43.055 (afd22f5a7), muhasebe 19.571 satır (c4afc1595). Tam `npm test` UTC (3b0ce35e9; adayla program birebir) KOŞUYOR: ilk iki parça 4.594 / 4.594.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
