import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- BM-255-SON-1 ({T} UTC 25.12.2026; son adayın inceleme bulguları, tek turda toplanıyor): **B1** (s10-ekran1, ORTA, yayındaki 2.5.4'te de var): kapatılmış kartta taksitin ✎ penceresi kapanış günüyle açılıyor, dokunmadan kaydetmek gerçek vadeyi siliyordu → ana oturum üretti (dokunmadan kaydet taramasına yeni hücre: 4 kırmızı), düzeltti (hof-plans.js tek satır; 32 / 32).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
