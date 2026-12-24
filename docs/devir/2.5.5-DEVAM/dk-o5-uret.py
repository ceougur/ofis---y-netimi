# 2.5.5 S-255-32 = A ve S-255-33 = A'nın bağımsız DAR KONTROL metni (docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §9). Çıktı: dk-o5-istem.txt. Kurallar dk-son-4'ün metninden.
# Kullanım: python3 -I dk-o5-uret.py   (göndermeden önce okunur — ders 56)
import os

B = os.path.dirname(os.path.abspath(__file__))
s4 = open(os.path.join(B, "dk-son-4-istem.txt"), encoding="utf-8").read()
KURAL = s4[s4.index("## Kurallar\n"):s4.index("## Rapor (")].rstrip("\n").replace("dk-son-4", "dk-o5")
RAPOR = s4[s4.index("## Rapor ("):].rstrip("\n").replace("dk-son-4", "dk-o5")
SUZGEC = next(x for x in s4.split("\n") if x.startswith("İŞLEYİŞ SÜZGECİ"))
METIN = f"""Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. Aynı konudaki İKİ düzeltmeyi incelersin: şüpheli (davalık) müşteride, Dönem Kilidi'nin faturaya yazdırmadığı tahsilat kısmı şüpheli tutardan ne zaman düşer ve kilitliyken hangi tahsilat alınır. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın. Bu konuda önceki üç düzeltmenin üçünde de bağımsız göz yeni bir hata buldu: kolay sıralarla yetinme.

## Kapsam (yalnız bu fark)
Kendi ağacın: `git fetch origin claude/ajan-255-s33-ana`, `git reset --hard f1c49b805`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
FARK: `git diff 25a09cc5f..f1c49b805 -- server client test` (üç program dosyası, iki test dosyası). Önceki kod: 25a09cc5f (ayrı kopyada). Yayındaki sürüm: etiket `v2.5.4` (`test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.4", …)` gerçek kodunu açar).

## Kararlar (AYNEN / baş mimar)
- S-255-7 = A (kullanıcı 23.12.2026, "Hepsinde öneri"): şüpheli müşteride faturanın açığını aşan bağlı tahsilat kilitli dönemde de kilitsizdeki gibi sıradaki borçtan düşer. Neden: 2.5.4'te Ocak'ta yazılan böyle bir tahsilattan sonra 31 Aralık kilitlenince (devirde hep böyle olur) şüpheli tutar 300'den 500'e geri çıkıyor, Mutabakat Testi kırmızı oluyordu.
- S-255-31 = A (kullanıcı 24.12.2026, AYNEN: "600 TL LİK FATURAYI SEÇİP NEDEN 800 YAZALIMKİ, FATURA NEYSE O YAZILSIN" ve "FATURA SEÇMEDEN TAHSİLAT GİRİLEBİLİYORMU İLGİLİ CARİYE, O ZAMAN ESKİDEN BAŞLAYARAK BORCU KAPATSIN"): faturayı düpedüz aşan kısımda 2.5.4'ün davranışı AYNEN (S181 = B, S155 = A, S168 = B).
- S270 = A (kullanıcı, AYNEN): "hiçbir sırada bir şüpheli kaydın Değersiz toplamı, o kayda şüpheliye alınan tutardan kayda düşmüş tahsilatlar çıkınca kalanı aşamaz; Değersiz yazımı cariyi alacaklıya (eksi bakiyeye) düşürmez."
- S-255-32 = A (kullanıcı 24.12.2026, AYNEN: "Önerini uygula"; gösterilen öneri: "Düzeltilsin"). Olay: 2.5.4'te Mutabakat Testi'ni tutan dosya 2.5.5'te açılınca borç doğru, ama Mutabakat Testi boş yere kırmızı.
- S-255-33 = A (kullanıcı 24.12.2026, AYNEN: "Önerini uygula"; gösterilen öneri: "Fazlasını almasın. 2.5.5 de 2.5.4 gibi 'Tutarı 600'e indirin' desin; 600'ü faturaya, 200'ü fatura seçmeden girersiniz"): Dönem Kilidi yürürlükteyken yazılan, seçilen faturanın kalanını aşan tahsilat 2.5.4'teki gibi ALINMAZ. S-255-7 = A bununla DARALDI: yalnız kilitten ÖNCE yazılmış kaydın kilitlenince bozulmaması kalır. Neden: kayıt alınınca Ocak ayı da kilitlenip yapılan yıl sonu devri duruyordu.
- BAŞ MİMAR KARARLARI (değerlendir): "kilitten önce mi yazıldı" bağın yazım anından okunur (bağı değiştiren son düzeltme, yoksa kaydın yazım anı; devrin koyduğu kilit de sayılır) · kilitten önce yazılmış kayıt dokunulmadan kaydedilir, küçültülür, silinip geri yüklenir ama büyütülemez · önerilen tutar düzeltmede kaydın önceki tutarını sayar.
- BAŞ MİMAR KARARI (değerlendir): kilidin kestiği kısım, carinin YAZILI tutarlarıyla (Şüpheliden Çıkar başlığı, Değersiz satırları) bağdaşmıyorsa o caride hiç uygulanmaz, 2.5.4'ün hesabı kalır. Karar cari başınadır ve saklanmaz: o anki veriden her okumada yeniden verilir.

## Elle hesaplanmış hücreler (bugün denenmiş; tutarlar TL)
Ortak başlangıç: 01.10.2026 Borç Yaz 500; 02.10 satış faturası A 1.000; 05.10 A'dan iade 400; 06.10 Şüpheliye Al 500. "bağlı 800" = 14.01.2027 tarihli, A'ya bağlı nakit tahsilat. "kilit" = Dönem Kilidi 31.12.2026.
| No | Sıra (yazım günüyle) | 2.5.4 | Bu kod, 2.5.4'ün dosyası | Bu kodla baştan yazınca |
|---|---|---|---|---|
| 1 | 14.01 bağlı 800 → 20.01 kilit → 21.01 Şüpheliden Çıkar | bakiye 300, şüpheli 0, temiz | aynı, temiz (önceki kod kırmızı) | aynı, temiz |
| 2 | kilit → 15.01 Şüpheliden Çıkar → 20.01'de bağlı 800 | bakiye 300, şüpheli 0, temiz | aynı, temiz (önceki kod kırmızı) | kabul; aynı, temiz (önceki kod reddeder) |
| 3 | 14.01 bağlı 800 → 20.01 kilit | bakiye 300, şüpheli 500, KIRMIZI | bakiye 300, şüpheli 300, temiz | aynı |
| 4 | 14.01 bağlı 800 → 15.01 Şüpheliden Çıkar → 20.01 kilit | KIRMIZI | bakiye 300, şüpheli 0, temiz | aynı |
| 5 | 14.01 bağlı 800 → 15.01 Değersiz 300 → 20.01 kilit | KIRMIZI | bakiye 0, şüpheli 0, temiz | aynı |
| 6 | kilit → 14.01 bağlı 800 (nakit; çek) | reddeder ("Tutarı 600,00 TL'ye indirin …") | — | aynı cümleyle reddeder (S-255-33 = A); hiçbir şey yazılmaz |
| 7 | kilit → 14.01 bağlı 600 + bağsız 200 | bakiye 300, şüpheli 300, temiz | aynı | aynı |
| 8 | 14.01 bağlı 800 → 20.01 kilit → yalnız açıklaması değişir; sonra 900 yapılır | — | — | açıklama yazılır, sayılar aynı; 900 reddedilir ("Tutarı 800,00 TL'ye indirin …") |
| 9 | kilit 31.12 → 06.01 bağlı 600 + bağsız 200 → 05.02'de kilit 31.01 → 10.02'de 2026 devri | devir tamam, şüpheli 300 | — | aynı |

## İddialar (her birine hüküm ver)
(X1) 2.5.4'ün gerçek koduyla yazılmış ve orada Mutabakat Testi TEMİZ olan HİÇBİR dosya bu kodda kırmızıya dönmez; hiçbir carinin bakiyesi değişmez.
(X2) 2.5.4'te yalnız kilit yüzünden kırmızı olan cari bu kodda temizdir; şüpheli tutarı ve 120 / 128 ayrımı hiç kilitlenmemiş ikizininkidir.
(X3) KABUL VE RET 2.5.4 İLE AYNI: aynı istekler 2.5.4'ün gerçek koduna ve bu koda sırayla verilince, tahsilat / çek / POS / havale / düzeltme / silme / geri yükleme isteklerinin her birinin sonucu aynıdır (tek beklenen fark: 2.5.4'te kilitle bozulmuş caride bu kodun KABUL etmesi). Bu kodla yazılan hiçbir sırada Mutabakat Testi kırmızı kalmaz; ret cümlesinin önerdiği tutar gerçekten alınır.
(X4) Kararın saklanmaması sessiz sıçrama yaratmaz: sonradan yazılan, düzeltilen, silinen ya da geri yüklenen BAŞKA bir kayıt yüzünden geçmiş günlerin 120 / 128 / 129 / 644 / 659 sayıları, kilitli dönemin mizanı, Gelir Tablosu ya da Değersiz sınırı kendiliğinden değişmez. Değişiyorsa en kısa sırayı, günü ve sayıları yaz; kilitli dönemin sayısı değişiyorsa YÜKSEK.
(X5) Kilidi yıl sonu devri koyunca, Devri Yenile'de, Devri Geri Al'da ve 2.5.4 ile devredilmiş dosyada sonuç aynıdır; Ön Denetim gereksiz durmaz.
(X6) Şüpheli kaydı olmayan ya da kilidin hiçbir tahsilatı kesmediği caride hiçbir sayı değişmez; büyük dosyada cari kartı, Mizan ve Mutabakat Testi yavaşlamaz.
(X7) Çek / senet, POS, havale, kurumsal kart, taksit kartı tahsilatı, birden çok fatura, birden çok şüpheli kayıt ve karşılık (129 / 644) ile de X1 – X4 tutar.
(T1) Farktaki yeni testin dişi: hangi yanlış kodu geçirirdi?

## Bilinenler (bulgu sayma)
- Kilitten ÖNCE yazılmış böyle bir tahsilattan sonra HEM 31 Aralık HEM 31 Ocak kilitlenirse 2026 devri durur (2.5.4'te de durur); yol: Ocak kilidi geri alınıp devir yapılır. Bilinen sınır olarak yazılacak.
- Normal borcu da olan şüpheli müşteride, faturanın açığını aşan Ocak tahsilatının fazlası 31.12 kilitliyken normal borçtan, kilitsizken sıradaki borçtan düşer (2.5.4'te de öyle; toplam aynı).
- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir; en az 1 saniye VE en az %20 yavaşlama bulgudur.

## Ne ara (öncelik sırasıyla)
(a) X1, X2, X7: KENDİ tohumlu üretecin; dosyayı 2.5.4 yazar, aynı dosya bu kodda ve 25a09cc5f'te açılır. ANA OTURUM KOŞTU (yeniden koşma): cari başına bir iadeli fatura, yalnız nakit tahsilat, tek kilit günü, karşılıksız kayıtlar, 3.900 müşteri: kırmızı 0. SEN onun BAKMADIĞI yönlere git: iki / üç fatura, kısmi ve birden çok şüpheli kayıt, karşılık, çek ve POS, kilidin ileri ve geri alınması, düzeltme, silme ve Silinenler'den geri yükleme, taksit kartı, yıl sonu devri. (b) X4: aynı dosyada her adımdan ÖNCE ve SONRA bütün geçmiş ay sonlarının mizanı karşılaştırılır. (c) X3: iki sürüme aynı istekler, adım adım. (d) X5. (e) X6.
{SUZGEC}
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri ve eski kod kırmızısı, davalık ve kilit konusundaki komşu testler, tam `npm test`.

{KURAL}

{RAPOR}
"""
open(os.path.join(B, "dk-o5-istem.txt"), "w", encoding="utf-8").write(METIN)
print("dk-o5", len(METIN))
