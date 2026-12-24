import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
yaz('2.5.5-DEVAM/DURUM.md',f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-8, BM-255-GOZ-3, BM-255-TUTAR-DOLAR, BM-255-ONERI-SUZGECI).

## Kullanıcıdan beklenen
- Karar sorusu YOK (S-255-31 = A; Tutar kutusu boş gelir; fatura seçilmeyen tahsilat vadesi en önce gelen borçtan başlar, fazlası avans).
- Yalnız iki yayın metnini GitHub'da yapıştırması (görev #130; ayrıntı özel notta).
- Bundan sonra soru: önce günlük olay, sonra TEK soru, sonra kısa şıklar; ÖNERİ SÜZGECİ (CLAUDE.md şikâyet 5) yapılmadan öneri yazılmaz.

## Süren
- Tam test 38926025f = `t255-birlesim-5` (14:34'te başladı; özet: ana-yk/para254-tmp/kapi/255-birlesim-5/ozet-255-birlesim-5.txt). Önceki tam testten bilinen: üç yük kırmızısı (e-Belge, 'fetch failed') tek başına yeşil.
- Üç ajan: `dk-son-3` (a34a2d33cee999732; t255-birlesim-4..5'in dar kontrolü) · `fatura-2` (a971564e99c374cc0; ANA YANIT HAZIR ac2d9ecf9, raporu bitmedi) · ayrı güvenlik işinin kodu (ab35b21e9f8c55e98; ÖZEL: iletisi depoya yazılmaz, `ana-yanit`e KOYULMAZ; klasörü /root/destek-ortam/guvenlik/kapi).
- Ağaçlar (/root/destek-ortam/ana-yk, hepsi commit'li ve temiz): `gunluk-255` ve `para-dar-255` = 1bc70389b (birleşim ucu; etiketten sonra yalnız prensip belgesinin bir satırı) · `tablo-255` = 22b75f375 · `aday-255` = 53343c969 · `rest-dene` = ace3aad17 (2.5.4) · `zemin-255`, `kucuk-e-255`, `nr-255`, `go2-255` işi birleşti, boş.

## Sırayla
1. `fatura-2`: kendi kabulüm (`KOK=<ağaç> bash /root/destek-ortam/255-dalga1/fatura-kabul.sh`), eski kod kırmızısı, birleşim, bağımsız göz.
2. Tam test yeşilse (kırmızının NEDENİ okunur) `para-2` ve `para-3` ajanları birlikte (görev metinleri hazır: kod-para-2-istem.txt, kod-para-3-istem.txt; taban `t255-birlesim-5`; AD sözlüğüne eklenir).
3. `dk-son-3`ün bulguları TOPLU, tek turda, ana oturumda.
4. İŞLEYİŞ SÜZGECİ: 2.5.5'in kullanıcının gördüğü HER yeni davranışı bugünkü programla karşılaştırılıp tablo olur (`isleyis-suzgeci.md`; kaynak taslak/DEGISIKLIKLER-taslak.md; eksik / tam / fazla tutar, taksitli, iadeli, davalık; 'hangi günlük işi bozar?'). Makine yükü istemeyen bölümü hemen başlar.
5. Fatura hız ölçümü (100 bin satır, boş makine) · ZEMİN: Z4 hızı, BILANCO.md · kb-1 / mb-1 koşuları · TEK kâhin bakımı (S181 = B cümlesi geri yazılır; S-255-22, S-255-28, 16. gider türü).
6. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması. `kucuk-o` ve ayrı güvenlik işi: canlıya yalnız kullanıcının o günkü onayıyla.
7. `gecmis`: kalan adım yalnız özel notta. Son aday: taslak belgeler son kodla denetlenir (taslak/), tam kapı.
""")
p='2.5.5-IS-LISTESI-KAYIT.md'; k=oku(p).rstrip('\n')
k+=f"""

- {T} UTC 24.12 — SIKIŞTIRMA HAZIRLIĞI (kullanıcı, 14:52, AYNEN: "sıkıştırma hazırlığı yap"; sayaç 0). 14:36–14:41 arasında KULLANICI (AYNEN): "FATURA SEÇMEDEN TAHSİLAT GİRİLEBİLİYORMU İLGİLİ CARİYE, O ZAMAN ESKİDEN BAŞLAYARAK BORCU KAPATSIN. ZATEN BÖYLE YAPIYOR PROGRAM DİYE BİLİYORUM" · "BELKİ FAZLA ALIP AVANSA SAYACAK MÜŞTERİ" · "PROGRAM FAZLA TAHSİLATI AVANSA SAYIYOR ZATEN DİYE BİLİYORUM" · "BİR ÖNERİ YADA YENİLİK YAPARKEN PROGRAMIN GENEL İŞLEŞİYİNİ BİLMEK GEREKİYOR AMA, BEN YAKALAYAMAM Kİ HER SEFERİNDE BÖYLE" → D BM-255-SORU-YANIT-8, BM-255-TUTAR-DOLAR, BM-255-ONERI-SUZGECI; CLAUDE.md şikâyet 5; prensip §10'a 'eksik, tam ve fazla tutar' (1bc70389b, birleşik kodla gider). Belge taslağı ajanı ve ayrı güvenlik işinin tasarımı bitti. SÜREN: tam test, `dk-son-3`, `fatura-2`, güvenlik işinin kodu.
"""
yaz(p,k); print('yazıldı',T)
