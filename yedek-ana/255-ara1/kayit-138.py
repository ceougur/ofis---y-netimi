import os
T=os.environ['T']
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; s=open(p,encoding='utf-8').read()
e='A seçilirse S-255-19 ve S-255-29 sonraki sürüme;'
assert s.count(e)==1
s=s.replace(e,f"ÖRNEĞİN SONUNA KADAR DENEMESİ ({T} UTC, 2.5.4 ve para-dar-255): 800 ilk faturaya bağlı → iki kodda da 409; 600 + 200 ayrı, ya da 800 fatura SEÇMEDEN tek kayıt → ikisinde de kabul, 600'lük kapanır, öbürü 300 kalır, davalık 300, Mutabakat temiz (`ek-tmp/soru31.mjs`). "+e)
open(p,'w',encoding='utf-8').write(s); print('yazıldı',T)
