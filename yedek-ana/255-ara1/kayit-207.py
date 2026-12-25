import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
t+=f"""
- S-255-40 = A (KULLANICI {T} UTC 25.12.2026, AYNEN: "Önerinş uygula"; sorulan: "KDV Payı işareti, tarih düzeltilince geri gelsin mi: A (önerim, geri gelsin) mı, B (böyle kalsın) mı?"): Değersiz Alacak penceresinde kullanıcının KDV Payı işareti, yanlış yazılan tarih (ya da tutar) düzelip pay yeniden doğunca geri gelir. KDV payı ailesinde kullanıcı izniyle ve YALNIZ bu davranış için. ÇELİŞKİ DENETİMİ: S-MMI-5 = A (kutu isteğe bağlı, işareti kullanıcı koyar), S-255-36 = A (yavaş yazımda işaret durur) ile aynı yönde; koddaki "geri gelmez" cümlesi baş mimar yorumuydu, kullanıcı kararı değil. Pay hesabı DEĞİŞMEZ.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
