import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/'
c=open(R+'CLAUDE.md',encoding='utf-8').read()
a="""  SIKIŞTIRMADAN SONRA: bu dosya, sürümün iş listesi ve KAYIT'ı (uzunsa: açık kalemler + en yeni kayıtlar) ile `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` okunmadan, ORTAM DENETİMİ yapılmadan
  iş sürdürülmez; okunmadıysa kullanıcıya açıkça söylenir."""
assert c.count(a)==1
b="""  SIKIŞTIRMADAN SONRA (kullanıcı 24.12.2026, AYNEN: "zorunlu okumaları her sıkıştırma sonu okuma önce bunu oku, 3 sıkıştırmada dönüşünde 1 oku"): dönüşte ÖNCE bu satır; zorunlu okuma
  (sürümün iş listesi ve KAYIT'ı — uzunsa açık kalemler + en yeni kayıtlar — ile `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`) ÜÇ SIKIŞTIRMADA BİR yapılır. Sayaç
  `/root/destek-ortam/sikistirma-sayaci.txt`: dönüşte bir artırılır, 3 olunca okuma yapılıp 0'lanır; dosya yoksa okuma yapılır. Aradaki dönüşlerde iş kaldığı yerden sürer; ORTAM DENETİMİ
  yine yapılır, karar gerektiren şey yine belgeden / koddan doğrulanır."""
c=c.replace(a,b); open(R+'CLAUDE.md','w',encoding='utf-8').write(c)
P=R+'docs/devir/2.5.5-IS-LISTESI.md'
s=open(P,encoding='utf-8').read().rstrip('\n')+'\n\n'
s+=f"- BM-255-OKUMA-SIKLIGI ({T} UTC 24.12.2026; kullanıcı, AYNEN: \"zorunlu okumaları her sıkıştırma sonu okuma önce bunu oku, 3 sıkıştırmada dönüşünde 1 oku\"): sıkıştırmadan sonraki zorunlu okuma üç sıkıştırmada bir yapılır; CLAUDE.md 'SIKIŞTIRMADAN SONRA' satırı değişti, sayaç `/root/destek-ortam/sikistirma-sayaci.txt` (son okuma 08:21 UTC, sayaç 0). ÇELİŞKİ DENETİMİ: 'SIKIŞTIRMADAN SONRA … okunmadan iş sürdürülmez' (süren esas) → kullanıcının bu sözüyle DEĞİŞTİ; ORTAM DENETİMİ (10.11.2026) ve 'karar belgeden doğrulanır' (21.10.2026) aynen.\n"
open(P,'w',encoding='utf-8').write(s)
print('tamam')
