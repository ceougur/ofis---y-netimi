import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-TAM-TEST-8 ({T} UTC 25.12.2026; DÖNGÜ FRENİ'nin tam testi): UTC, 3b0ce35e9 (adayla program birebir; sonrasında yalnız bir test hücresi ve belge), 985 dosya: 9.342 / 9.342, kırmızı 0, iptal 0, atlanan 0 (00:44 – 01:57). İstanbul saatli koşu son aday kapısında. HIZ ölçümü başladı (etiket son1, boş makine; eski = yayındaki 2.5.4).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
