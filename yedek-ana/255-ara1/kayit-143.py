import os
T=os.environ['T']
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; s=open(p,encoding='utf-8').read()
e='YANITLANDI (14:30 UTC) = **B**; '
assert s.count(e)==1
s=s.replace(e,f'YANITLANDI ({T} UTC) = **A** (D BM-255-SORU-YANIT-8); ')
i=s.index('- BM-255-SORU-YANIT-8 ('); j=s.index('\n',i)
s=s[:i]+f"""- BM-255-SORU-YANIT-8 ({T} UTC 24.12.2026; KULLANICI KARARI, iki iletide, AYNEN: "500 TL LİK DİĞER BORCUNDAN DÜŞSÜN KALAN 200 Ü" (14:29) ve "600 TL LİK FATURAYI SEÇİP NEDEN 800 YAZALIMKİ, FATURA NEYSE O YAZILSIN" ({T})): S-255-31 = **A** (FREN SORUSU yanıtlandı). İlk ileti tek başına B gibi okunup 14:30'da öyle yazılmıştı; ikincisi açıklıyor: seçilen faturaya faturanın kendisinden fazlası yazılmaz, artan 200 ayrı girilir (ya da 800 fatura seçilmeden) ve öbür borçtan düşer. Kullanıcıya böyle söylendi; "program kendisi bölsün" istiyorsa yazması istendi. S-255-19 ve S-255-29'un kolaylığı 2.5.5'ten ÇIKTI; S-255-7'nin düzeltmesi KALIR.
  ÇELİŞKİ DENETİMİ: S181 = B, S155 = A, S168 = B (2.5.4'ün davranışı) AYNEN; S-255-7 = A aynen; S-255-19 = A bu yanıtla değişti. Şüpheli alacağı OLMAYAN müşteride faturayı aşan tahsilat kuralı sorulmadı, değişmez."""+s[j:]
open(p,'w',encoding='utf-8').write(s); print('yazıldı',T)
