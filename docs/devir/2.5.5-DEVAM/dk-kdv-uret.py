# 2.5.5 Değersiz Alacak'ta KDV payı düzeltmesinin bağımsız DAR KONTROL metni (docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §9). Çıktı: dk-kdv-istem.txt. Kurallar dk-son-4'ün metninden.
# Kullanım: python3 -I dk-kdv-uret.py <düzeltmenin commit'i>   (göndermeden önce okunur — ders 56)
import os
import sys

C = sys.argv[1]
B = os.path.dirname(os.path.abspath(__file__))
s4 = open(os.path.join(B, "dk-son-4-istem.txt"), encoding="utf-8").read()
KURAL = s4[s4.index("## Kurallar\n"):s4.index("## Rapor (")].rstrip("\n").replace("dk-son-4", "dk-kdv")
RAPOR = s4[s4.index("## Rapor ("):].rstrip("\n").replace("dk-son-4", "dk-kdv")
SUZGEC = next(x for x in s4.split("\n") if x.startswith("İŞLEYİŞ SÜZGECİ"))
METIN = f"""Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. TEK bir düzeltmeyi incelersin: Değersiz Alacak Yaz'daki "KDV Payını İndirilecek KDV'ye Al" kutusunun payı hangi faturadan, ne kadar ayrılır. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
Kendi ağacın: `git fetch origin claude/ajan-255-kdv-ana`, `git reset --hard {C}`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK).
FARK: `git diff t255-birlesim-7..{C} -- server client test`. Önceki kod: `t255-birlesim-7` (ayrı kopyada). Yayındaki sürüm: etiket `v2.5.4` (`test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.4", …)` gerçek kodunu açar); onda bu kutu YOKTUR.

## Kararlar (AYNEN / baş mimar)
- S-MMI-5 = A (kullanıcı, onaylı metin): "Kutu varsayılan İŞARETSİZ; işaretlenince pay faturadan orantılı (değersiz tutar × faturanın KDV'si / KDV dahil toplamı), yalnız faturalı alacakta. … Borç Yaz / açılıştan doğan alacakta pay 0 (KDV beyan edilmemiş)."
- S-254-IKI-SUPHELI = A (kullanıcı 23.12.2026) ve M13: şüpheli kaydın tuttuğu borç, kayıt gününe kadar doğmuş açık borçlardan kapama sırasıyla (vadesi önce gelen), yetmezse sonrakilerden; devreden borç kendi belge günüyle sayılır.
- S270 = A (kullanıcı, AYNEN): "hiçbir sırada bir şüpheli kaydın Değersiz toplamı, o kayda şüpheliye alınan tutardan kayda düşmüş tahsilatlar çıkınca kalanı aşamaz; Değersiz yazımı cariyi alacaklıya (eksi bakiyeye) düşürmez."
- BAŞ MİMAR KARARLARI (değerlendir): (1) pay, değersiz yazılan kaydın KENDİ borçlarından ve henüz değersiz yazılmamış kısımdan ayrılır; yazılmış satır kendi saklı dökümündeki faturadan, kutusu işaretsiz satır sırayla düşer. (2) Pay satır yazılırken hesaplanır ve saklanır, sonradan değişmez. (3) Birikimli yuvarlama: aynı faturaya bugüne kadar yazılan toplam × KDV ÷ KDV dahil toplam − önceki paylar.
  (4) Carinin Mevcut Borcu'ndan açılmış taksit kartındaki faturada pay 0, nedeni söylenir. (5) Tutar yazılırken oluşan ara değer kutunun işaretini kaldırmaz; alandan çıkınca payı olmayan tutar kaldırır, kutu kapanır ve işaret kendiliğinden geri gelmez.

## Elle hesaplanmış hücreler (tutarlar TL)
| No | Adım | Beklenen | Önceki kod |
|---|---|---|---|
| 1 | İki fatura (her biri 8.400 + 1.680), tek kayıt 20.160; kutulu 10.080 ve 10.080; ilk satır silinir, aynısı yeniden yazılır | toplam pay 3.360; her faturaya 10.080 / 1.680; 659 16.800 | 400 "bir kuruşun altında" |
| 2 | Fatura A 5.000 + 1.000, B 5.000 + 500 (vadesi sonra); aynı gün iki kayıt 6.000 ve 5.500; önce ikincisi, sonra birincisi yazılır | 500 ve 1.000 | 500 ve 83,33 |
| 3 | 2'nin faturaları, tek kayıt 11.500; 6.000 kutusuz, 5.500 kutulu; ilki silinip kutulu yazılır | 500 ve 1.000 | 500 ve 83,33 |
| 4 | 03.08 Borç Yaz 3.000 (vade 31.12), 01.09 kayıt 3.000; 15.09 fatura 8.400 + 1.680 (vade 20.09), 01.10 kayıt 10.080 | ilk kayıt: kutu kapalı, "faturadan doğmadığı"; ikinci kayıt 1.680 | 500 ve 1.180 |
| 5 | A 5.000 + 1.000 (vade 30.06), aynı gün kayıt 6.000; sonra B 5.000 + 500 (vade 20.02), kayıt 5.500; yalnız ikinci kayıt yazılır | 500 | 916,67 |
| 6 | Üç fatura (%20, %10, %20; her biri 5.000 + KDV), tek kayıt 17.500; ilki kutulu yazılır; sonra faturasız 5.500 tahsilat; sonra 6.000 kutulu | 1.000 ve 1.000 | aynı (bozulmamalı) |

## İddialar (her birine hüküm ver)
(K1) Bir faturadan alınan payların toplamı o faturanın beyan edilen KDV'sini (tevkifat ve iade düşülmüş) hiçbir sırada aşmaz; alacağın tamamı kutulu yazılınca toplam TAM olarak o KDV'dir. Sıra: yazma, silme, yeniden yazma, Silinenler'den geri yükleme, kayıtların ters sırayla yazılması, arada tahsilat (bağlı, bağsız), karşılık, iade.
(K2) Kutusu işaretlenmeyen yazımda 2.5.4'e göre defterde, Mizan'da, KDV Özeti'nde, cari kartında ve ekstrede hiçbir sayı değişmez; 2.5.4'ün yazdığı satırlar aynı okunur.
(K3) Yıl sonu devriyle gelen dosyada (bu kodun devri, 2.5.4'ün devri, iki yıl üst üste devir, Devri Yenile) aynı alacak devredilmemiş ikiziyle aynı payı verir (yıl aşan kısmi yazımda en çok 1 kuruş fark BİLİNEN).
(K4) Kapalı kutunun cümlesi her durumda GERÇEK nedeni söyler; sunucunun reddiyle ekrandaki cümle aynıdır.
(K5) Formda insan hızıyla yazma, silip yeniden yazma, Tab, Enter, tarih değiştirme ve yavaş ağda: kullanıcının koyduğu işaret sessizce kaybolmaz, koymadığı işaret oluşmaz; onayda görünen pay yazılan paydır.
(K6) Kalabalık caride (binlerce satır) form okuması ve yazım fark edilir yavaşlamaz (en az 1 saniye VE en az %20 bulgudur).
(T1) Farktaki yeni testlerin dişi: hangi yanlış kodu geçirirlerdi?

## Bilinenler (bulgu sayma)
- Bir kısmı değersiz yazılmış, iki ayrı KDV oranlı faturadan yüksek oranlı mal geri gelirse alınmış pay faturada kalan KDV'yi aşabilir (152,17 örneği); kullanıcıya soruluyor.
- Yıl aşan kısmi yazımda en çok 1 kuruş. Karşılık KDV ayrılmadan ayrılır; payı aşan karşılık 644'e gelir (S-MMI-5).
- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR; '2.5.4 ile devredilmiş dosya' GERÇEK sınıftır. Milisaniye farkı bulgu değildir.

## Ne ara (öncelik sırasıyla)
(a) K1 ve K3: KENDİ tohumlu üretecin ve kendi modelin. ANA OTURUM KOŞTU (yeniden koşma): aynı gün kesilmiş 1–4 borç, tek gün şüpheli, 14 tohum. SEN onun BAKMADIĞI yönlere git: farklı günlerde kesilmiş faturalar ve kayıtlar, normal borcu da olan müşteri, çek ve POS tahsilatı, taksitli fatura, iade, Şüpheliden Çıkar, düzeltilen ve iptal edilen fatura, Dönem Kilidi, devir. (b) K2. (c) K4 ve K5 ekrandan. (d) K6.
{SUZGEC}
ANA OTURUM KOŞTU ya da KOŞACAK (yeniden koşma): paketin kendi testleri ve eski kod kırmızısı, davalık konusundaki komşu testler, tam `npm test`.

{KURAL}

{RAPOR}
"""
yol = os.path.join(B, "dk-kdv-istem.txt")
open(yol, "w", encoding="utf-8").write(METIN)
print("dk-kdv", len(METIN))
