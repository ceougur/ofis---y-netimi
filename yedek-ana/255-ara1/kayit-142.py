import os
T=os.environ['T']
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; s=open(p,encoding='utf-8').read()
i=s.index('SORULDU ('); j=s.index('FREN SORUSU:',i)
e=s[i:j]
assert 'UTC 24.12.2026' in e, e
s=s.replace(e,e+f'YANITLANDI ({T} UTC) = **B**; ',1)
s=s.rstrip('\n')+f"""
- BM-255-SORU-YANIT-8 ({T} UTC 24.12.2026; KULLANICI KARARI, AYNEN: "500 TL LİK DİĞER BORCUNDAN DÜŞSÜN KALAN 200 Ü"): S-255-31 = **B** (FREN SORUSU yanıtlandı; öneri A idi). İki faturası da davalık müşteri 800 getirir, kullanıcı 600'lük faturayı seçip 800 yazar: program kaydı ALIR, artan 200 öbür (500'lük) faturadan düşer → 300 kalır. Yöntemi baş mimar seçer; şart: 2.5.4'te yazılmış hiçbir kaydın rakamı değişmez, sonra yeni bağımsız göz.
"""
open(p,'w',encoding='utf-8').write(s); print('yazıldı',T)
