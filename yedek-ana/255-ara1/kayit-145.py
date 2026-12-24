import os
T=os.environ['T']
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; s=open(p,encoding='utf-8').read()
e='Kullanıcıya böyle söylendi; "program kendisi bölsün" istiyorsa yazması istendi.'
assert s.count(e)==1
s=s.replace(e,f'Kullanıcıya böyle söylendi; "program kendisi bölsün" istiyorsa yazması istendi → YANIT ({T} UTC, AYNEN: "FATURA SEÇMEDEN TAHSİLAT GİRİLEBİLİYORMU İLGİLİ CARİYE, O ZAMAN ESKİDEN BAŞLAYARAK BORCU KAPATSIN. ZATEN BÖYLE YAPIYOR PROGRAM DİYE BİLİYORUM"): karar A KESİN; fatura seçilmeden girilen tahsilat bugünkü gibi vadesi en önce gelen borçtan başlar (S1; değişmez).')
s=s.rstrip('\n')+f"""
- BM-255-TUTAR-DOLAR ({T} UTC 24.12.2026; KULLANICI, AYNEN: "FATURA NEYSE O YAZILSIN"): cari kartının + Tahsilat / − Ödeme formunda YENİ kayıtta Kapatılacak Fatura seçilince Tutar boşsa faturanın açık kalanı kendiliğinden yazılır (iade seçilirse kalanı); başka fatura seçilince yenilenir, Otomatik'e dönünce silinir; elle yazılan tutara ve Düzelt'e dokunulmaz. Kapama kuralı ve kayıt değişmez. ÇELİŞKİ DENETİMİ: S-255-17 = A ve S118 = B (önerilen tutar belgenin KENDİ kalanından) ile uyumlu; aykırı karar bulunmadı.
"""
open(p,'w',encoding='utf-8').write(s); print('yazıldı',T)
