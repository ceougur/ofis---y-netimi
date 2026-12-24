import os
T=os.environ['T']
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; s=open(p,encoding='utf-8').read()
i=s.index('- BM-255-TUTAR-DOLAR ('); j=s.index('\n',i)
s=s[:i]+f"""- BM-255-TUTAR-DOLAR ({T} UTC 24.12.2026; **VAZGEÇİLDİ**): fatura seçilince Tutar'ın kendiliğinden dolması önerilmiş, kodu ayrı ağaçta yazılmıştı; KULLANICI (AYNEN: "BELKİ FAZLA ALIP AVANSA SAYACAK MÜŞTERİ" ve "PROGRAM FAZLA TAHSİLATI AVANSA SAYIYOR ZATEN DİYE BİLİYORUM") → kod silindi, birleşmedi; Tutar kutusu bugünkü gibi boş gelir. DENENDİ (v2.5.4 ve t255-birlesim-5, ikisi aynı): davalık olmayan müşteride 600'lük fatura seçilip 800 yazılınca fatura kapanır, 200 avans kalır; sonraki 500'lük faturadan kendiliğinden düşer (açık 300). Davalık müşteride fatura seçilmeden 800 → 200 avans; fatura seçilip 800 → 409 (S-255-31 = A)."""+s[j:]
open(p,'w',encoding='utf-8').write(s); print('yazıldı',T)
