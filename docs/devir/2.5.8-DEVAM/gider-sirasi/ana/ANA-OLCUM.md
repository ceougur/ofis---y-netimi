# Gider Ödemesi sırası — ana oturumun yeniden koşusu (02.01.2027)

Ağaç: ortak uç a4e689774 + `../deneme.patch` (ajan) + `ek.patch` (ana oturum). Biçim anahtarı: ajanın önerisi `GS_YOL=1 GS_TET=kutu`; SON BİÇİM `GS_YOL=1 GS_TET=genis+kutu+para+geri`.

1. Ajanın elle örnekleri ve sayıları yeniden üretildi (fark yok).
2. AJANIN ÖNERİSİNDE EKSİK (kabul edilmedi): ölçüsü "eskiden yeniye işaretlenmiş" sonucuydu; iki ödeme arasında borç doğduysa o sonucun kendisi yanlış. `soru.mjs` 136/3: 10.000 alınmış, 50.000 ödeme, 30.000 mal, 20.000 ödeme → bugün önce eskisi 0, önce yenisi −10.000 (doğru); öneri ikisini de 0 yapıyordu.
   Neden: eski ödemenin borca giden kısmı, yenisi ölçülürken alınan parayı kapatıyordu. Çare (`ek.patch`, borç sırasında tek koşul): ölçüm sırasında o kısım alınan paraya dokunmaz; ekranların kullandığı sıra değişmez.
3. Unutulan eski ödeme sonradan işaretli yazılınca da yeniden ölçülür (ajan bunu borcun tarihiyle birlikte ölçüp elemişti; tarih dışarıda bırakılınca elenme nedeni kalkıyor).
4. Silmede yalnız bu kuralın değiştirdiği ödeme eski hâline döner (tohum 33, dizi 274: her silmede yeniden ölçmek 0'ı 2.000 yapıyordu).
5. Denendi, elendi: eski ödemeyi TAM tutarıyla ölçmek (`tam`): yalnız alım yapılan kişide 59 / 59 doğru, ama hem alınan hem satılan kişide bağımsız modelden beş bakiyede ayrıldı.

## Ölçüm (son biçim `genis+kutu+para+geri`; ajanın görmediği tohumlar 51, 53, 56, 57 + ajanın bozulan bulduğu 31, 33)
| Ölçü | Bugün | Son biçim |
|---|---|---|
| Aynı kayıtlar baştan işaretli girilseydi çıkacak sonuç (bakiye, gecikmiş, her ödemenin gideri); 3.700 dizi | | düzelen 66, **bozulan 0** |
| Yalnız işaret sırası değişen 1.400 dizide sıraya göre değişen bakiye | 84 | 1 (A 56 #213: kişiden hiç para alınmamış; orada yeniden hesap yapılmıyor) |
| Bağımsız hesap (`hesap.py`, `arasi.py`): satışsız, çeksiz, bütün ödemeleri işaretli, para alınmış 135 kişi; ödemelerden sonra para alınmamış 61 kişide tam doğru | 53 | 60 |
| … ödemelerden sonra yeniden para alınmış 74 kişide iki okumanın ("eski ödemeyi geri verdi" / "yeni borç") arasında | 63 | 74 |
| İkizler (1.361 dizi): borcun tarihini ileri al + geri al; geriye tarihli işaretli ödeme yaz + sil | 1.361 / 1.361 | 1.361 / 1.361 |
| Bağımsız cari modeli gp01–gp19 | 1.537 / 1.537 | 1.537 / 1.537 |
| Gider test dosyaları (10; `para` biçimiyle) | 108 + 1 atlanan | 108 + 1 atlanan |
Komut: `kos-son.sh B:31:600 B:33:600 A:56:400 A:51:300`, `kos-son.sh B:57:600 A:57:400 B:53:500 A:53:300`; sayım `../karsilastir.mjs`, `arasi.py`.
"Eskiden yeniye işaretleme"nin bugünkü sonucundan ayrılan 20 dizi: 20'si de "baştan işaretli" yönünde (alınan para borç kalır).

### İstisnasız biçim (`…+hep`: kişiden hiç para alınmamışsa da yeniden ölçülür) — ELENDİ
1.800 dizide (A 56, A 58, B 57, B 58) düzelen 31 (istisnalı 29), bozulan 2 (istisnalı 1). B 58 #392 gerçek hata: 7.000 borç, aynı gün işaretli 3.000 ve 11.500 ödeme, hiç para alınmamış → gider 3.000 + 7.500 yazıyor (doğrusu 0 + 7.500; `aynigun.mjs`). Kişiden para alınmamışsa bugünkü gibi yeniden ölçme YAPILMAZ.
A 58 #249 (0 ↔ −1.000,35): 19 Kasım'daki 5.000'lik ödeme, kendisinden SONRA (27 Kasım) yazılan 2.500'lük borcun 1.000,35'ini kapatmış durumda. S-PG-6 = A (sonradan işaretlenen ödemede yalnız KALAN kısım gider olur) gereği gider 3.999,65'tir; bugünkü program da kutular eskiden yeniye konunca aynı sayıyı (0) verir. Ayrılan, borç doğmadan önce işaretli girilmiş olmasıdır: kural farkı, hesap hatası değil.

### Sonradan alınan para ve aynı gün iki ödeme (`sonrapara.mjs`, `aynigun.mjs`; akan saat)
Son biçimde işaret sırası hiçbir örnekte sonucu değiştirmez. Para ödemelerden SONRA alınmışsa bugünkü kural durur: sonradan işaretlenen ödemenin, sonradan alınan parayla dönmüş kısmı gider değildir (S-PG-6); yazarken işaretlenen ödemede giderdir.
Karışık ailede (B) "arada işaretle" ile "sonda işaretle" 600 dizinin 164'ünde ayrılır (bugün 170): aynı kural farkı, sıra değil.
DERS: `bootGO` DONUK saatle açılır; donuk saatte yazım ve düzeltme anı eşit olduğundan "baştan mı, sonradan mı işaretlendi" ayrımı bozulur ve yanlış sayı görünür (−1.000 / −4.000). Rastgele diziler akan saatle koşar, sonuçları geçerlidir. Küçük örnekler akan saatle yinelendi: 136 ve 137'nin sayıları aynı.
AŞAMA 2'YE: "nasıl işaretlendi" izi, gideri 0 olan ödemede de yazılır (bugün iz kalmıyor, ayrım düzeltme anından tahmin ediliyor; baştan işaretli ödemenin notu düzeltilince "sonradan" sayılır).

## Modelin bakım listesine (T3-kahin-bakim-3-girdi 9k)
Kişiden para alınmış + mal alınmış + o da bize borçlu iken kutu SONRADAN işaretlenince model hiç gider yazmıyor: 3.500 alındı, 6.000'lik mal, o 1.000 borçlu, 10.500 ödeme → model bakiye +2.000 (gider 0); kural (S-PG-3, S-255-37) gider 4.500, bakiye −2.500. Program 2.5.7'den beri −2.500. Üç öğeden biri çıkınca model de doğru söylüyor.
