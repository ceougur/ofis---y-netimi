# Teklif / sipariş kâhini: kural dizini, yorumlar, sorular

Kaynak yalnız `docs/devir/2.5.8-GOREVLER/T2-teklif-kahin-girdi.md` (G + ilk metindeki satır; N = bölüm 8). Programın kodu, öbür testler ve öbür belgeler görülmedi; yalnız biçim için `test/bagimsiz/cari/uretici.py` ve `oz-test.py`'nin
ilk satırlarına bakıldı.

## Kural dizini
| Kural | Girdi | Özet | Senaryo |
|---|---|---|---|
| K1.1 | G8 | Alıcısı yazılmış teklif cari açmaz | e01 |
| K1.2 | G9 | Doğrudan siparişte cari zorunlu, var olan caridir | e05 |
| K1.3 | G10 | Teklif / sipariş cari borcunu değiştirmez | e01 e05 |
| K2.1 | G15 | Geçerlilik gününün kendisi geçerli; Süresi Doldu; onaysız kabul red | e01 |
| K2.2 | G16 | Ret, ret geri alma, reddedilmişte kapalı işler | e02 |
| K2.3 | G17 | Siparişe dönmüş teklif kilitli; Siparişi Yok; yeniden kabul | e03 |
| K2.4 | G18 | Kabulde azaltma, artırma reddi, boş kabul reddi, teklifin aslı | e04 |
| K3.1 K3.2 | G21 | Faturalanan, kalan, eksi kalan 0 | e06 e07 e18 |
| K3.3 | G22 | Taslak ayrı sayılır | e08 e29 |
| K3.4 | G23 | İptal / silme / geri yükleme | e11 |
| K3.5 | G24 | Fatura düzenleme, satır silme, bağsız satır | e09 e10 |
| K3.6 | G25 | İade kalanı değiştirmez | e12 |
| K3.7 K3.8 | G26 | Kopya ve tekrar; ürün / birim değişince kopma | e13 e10 |
| K3.9 | G27–29 | Fazla sorusu: fatura ve taslak | e06 e07 e08 |
| K3.10 | G30 | Düzenlemede yalnız artan satır | e09 |
| K3.11 | G31 | Geri yüklemede fazla sorusu | e11 e15 |
| K3.12 | G32 | Tek sipariş, aynı satır toplanır, cari değişmez | e07 e09 |
| K4.1 K4.2 K4.3 | G35 | Durumlar, Kalanı Kapat, Yeniden Aç | e06 e07 e14 e15 |
| K4.4 | G36 | Kapatılmış siparişte neler yapılır | e14 e15 |
| K4.5 | G37 | Sipariş düzenleme sınırları | e16 |
| K4.6 | G38 | Sipariş silme / geri yükleme | e03 e17 |
| K4.7 | G39 | Siparişte miktarı | e14 e18 |
| K5.1–K5.4 | G42 | Numara: belge yılı, silinen, geri gelen, tarih düzeltme | e19 e03 |
| K6.1 | G45 | Yıl sonu, devirsiz ikiz | e20, rastgele |
| K6.2 | G46 | Yenileme çalışması | e20, rastgele |
| K7.1 | G50 | Kapora cari alacağıdır | e21 |
| K7.2 K7.3 | G51 | Paranın sırası; açılmama; aynı gün; geriye dönük | e22 e24 e28 |
| K7.4 | G52 | Seçimin geliş değeri | e21 |
| K7.5 | G53–54 | Taksitlenecek tutar | e21 e26 |
| K7.6 | G55 | Düşen avans | e21–e26 |
| K7.7 | G56 | Düşen kısmın vadesi fatura günü | e23 e25 e29 |
| K7.8 | G57 | Taksit yoksa kart yok; bölme | e23 e27 |
| K7.9 | G58 | Fatura sonradan değişirse | e25 e29 |
| K7.10 | G59 | Cari borcu = borç − tahsilat | bütün kapora senaryoları |
Örnek tablosu: G64 e21 · G65 e21 · G66, G67 e22 · G68 e23 · G69 e24 · G70 e25.

## Netleştirmeler N1–N24 (girdi bölüm 8; tek toplu bakım, 31.12.2026)
"Model" ve "İkinci model" sütunları kuralın işlendiği yordamdır. "Mutasyon": `oz-test.py` listesinde o kuralı bozan satır.
| N | Kural | `model.py` | `ikinci_model.py` | Elle senaryo | Mutasyon |
|---|---|---|---|---|---|
| N1 | Siparişi silinmiş teklif Bekliyor gibi | `_teklif_kilidi` | `teklif_engeli` | e31 | m53 |
| N2 | Reddedilmiş teklif silinir, reddedilmiş döner | `o_teklif_sil` | `o_teklif_sil` | e31 | m54 |
| N3 | Geçerlilik bugüne göre; `gecerlilik_once` | `o_teklif_kabul`, `_yaz`, `_duzenle` | `o_teklif_kabul`, `suresi_ters` | e31, e51 | m55 m56 |
| N4 | Tamamlanmış sipariş düzenlenir | `o_siparis_duzenle` | `o_siparis_duzenle` | e32 | m57 |
| N5 | `faturali_satir_urunu`; karşılığı kalmayan satır bağsız döner | `o_siparis_duzenle`, `_karsiligi_olan` | `o_siparis_duzenle`, `kopar` | e32, e34, e40 | m58 m59 |
| N6 | Yalnız azaltılan satır faturalanana bakar | `o_siparis_duzenle` | `o_siparis_duzenle` | e33 | m60 |
| N7 | Kapatılmış siparişin taslağı | `o_fatura_duzenle`, `o_fatura_geri_yukle` | `o_fatura_duzenle`, `fazla` | e35 | m61 m62 |
| N8 | Eklenen satır bağsız, kopan bağlanmaz | `o_fatura_duzenle` (olay dilinde yolu yok) | satırın bağı düzenlemede yeniden okunur; yolu üretici kapatır | e10, e34 | yok (olay dilinin sınırı) |
| N9 | `kapanmis_yil`, `kesim_oncesi_taslak` | `_yil`, `o_yil_sonu_devri` | `gecmis`, `o_yil_sonu_devri` | e37 | m63 m64 |
| N10 | Yenilemede teklif / sipariş kapalı, geçen yılın kaydı açık | `_ts_nedenleri`, `_yil` | `yenileme_engeli` | e38, e20 | m35 m65 |
| N11 | `iptal_edilmis`, `taslak_iptal`, `iade_var`; iptalin kopyası | `o_fatura_*`, `o_fatura_kopyala` | `iade_yasiyor`, `o_fatura_kopyala` | e39, e40 | m66 m67 m68 |
| N12 | `numara_tarih_sirasi` | `_numara_tarih` | `sira_bozuk` | e41, e08 | m69 m70 m71 |
| N13 | `vade_once` | `_vade_once`, `o_borc*` | `tarih_engeli`, `degistir` | e42 | m72 m73 |
| N14 | Peşin faturayla gider | `_yukumlulukler` (net) | `borc_belgeleri` (net) | e43 | m74 |
| N15 | Pay aşağı kesilir, fark sonda | `bol` | `bol` | e44 | m75 m48 |
| N16 | Vade ay gününü korur | `ay_ekle` | `ay_ekle` | e44 | m76 |
| N17 | `odeme_sayilmis`; seçimin gelişi | `_odeme_sayilmis`, `o_fatura_duzenle` | `o_fatura_duzenle` | e45 | m77 m78 m79 |
| N18 | Yalnız tarih / geri yükleme: kart aynen; cari değişirse yeniden | `o_fatura_duzenle`, `_geri_yukle` | `o_fatura_duzenle` (imza) | e46 | m80 m81 |
| N19 | Düşen kısım ilk taksitten önce | `dagit` | `borc_belgeleri` | e47 | m82 |
| N20 | Eşitlikte önce yazılan | `dagit` | `dagit` | e48 | m83 |
| N21 | Bekleyen avans yazılış sırasıyla | `dagit` | `dagit` | e48, e28 | m84 |
| N22 | Yazılış sırası | `_sirala` | `sira`, `fatura_oldu` | e49 | m85–m88 |
| N23 | Bütün nedenler | `_red` | neden listeleri | e51, e31, e32, e37, e38 | m89 |
| N24 | Kalan SORU'da susma | `Sus` | `belirsiz` etiketi | e30 | – |

İkinci gözün bulguları: B1 (taslağın kaydında düşen avans) e47; N13 ve N19'dan sonra faturanın kendi taksitleri hiçbir hâlde kendi düşen kısmının önüne geçemez, `haric` yine de yazılıdır. B2 e51. B3a e47, B3b e32, B3c e46.
B4 e45. Yakalanmayan yanlışlar: y04, y18, y21 e50 · y09 e36 · y12 e44.

## Yorumlar (girdiden çıkarıldı, ayrıca yazılı değil; ana oturum onaylamalı)
- Y1 Bağlı satırlarının hepsi silinen ya da kopan fatura artık siparişin faturası değildir: sipariş Açık'a döner (e10).
- Y2 Taslak her kaydedilişinde G29'daki soruya girer; miktarı artmasa, yalnız tarihi değişse de (e08). "Yalnız artan satır" istisnası G30'da kaydedilmiş fatura için yazılı.
- Y3 Reddedilen olay numara harcamaz.
- Y4 Sipariş silinip geri yüklenince kapalıysa kapalı döner (e36). İptal Edildi durumundaki sipariş silinebilir.
- Y5 Süresi dolmuş teklif düzenlenir, silinir, reddedilir (G15'te Bekliyor'un görünüşüdür).
- Y6 Siparişten faturada siparişinkinden başka cari seçilemez (G32'nin yazılışa uygulanması).
- Y7 Taslağın düşen avansı taslak yazılırken değil faturaya çevrilirken, taslağın kendi tarihiyle bulunur.
- Y8 İptal edilen / silinen fatura para hesabında hiç yokmuş gibidir; bağsız tahsilat sıraya göre öbür borçlara gider ya da avans olur.
- Y10 Fatura ile aynı gün alınan para, o gün yazılış sırasına bakılmadan faturaya da gider (G51 "borç önce sayılır"; e24 M3).
- Y12 Borcun tarihi vadesinin ötesine çekilirse de `vade_once` (N13'te yalnız fatura için yazılı; borcun vadesi kendi gününden önce olamaz kuralının sonucu; e42).
- Y13 `kapanmis_yil` silinmiş taslağın geri yüklenmesini ve geçen yıl tarihli taslak yazmayı da kapsar (N9'daki "fatura"; e37).
(Y9 N11'de, Y11 N10'da yazılı kural oldu.)

## SORU listesi (model yalnız buralarda SUSAR)
1. N5, N11: Siparişli fatura silindi, sonra siparişin carisi başka müşteriye çevrildi (M1 → M2). Fatura geri yüklenince ne olur? N11 bunu yalnız iptalin KOPYASI için söylüyor (bağsız olur).
2. §4, N1: Siparişi silinmiş teklif reddedildi ya da silindi. Sonra eski sipariş Silinenler'den geri yüklenmek istenirse kabul mü, red mi; kabulse teklif ne görünür?
3. §2, N1: Siparişi silinmiş teklif reddedildi, sonra ret geri alındı. Durumu "Kabul Edildi, Siparişi Yok" mu, "Bekliyor" / "Süresi Doldu" mu görünür? (Yalnız görünen ad; işlemleri iki okumada da aynı ve karşılaştırılıyor.)
4. N17: Siparişten kesilmiş ama bütün satırları siparişten kopmuş taksitsiz fatura sonradan taksitlenirse "Önce Avansı Düş" işaretli mi gelir?

### Susulan sayımı (31.12.2026; 5 tohum × 1.000 dizi, 383.129 olay; ham: `docs/devir/2.5.8-DEVAM/teklif-kahin/duzeltme-*.txt`)
- Dizide `sus` olayı 0. Diziye alınmayan deneme 395 (önce 9.072): iadeli cari (kapsam dışı) 188 · SORU 2 150 · SORU 4 35 · SORU 1 22.
- `null` değer 358.173 (önce 555.635). Nedeni 1.000 dizide ayrıca sayıldı: 64.892'si iadeli cari M3, 45'i SORU 3; M1, M2 ve Y… carilerinde 0. Yenileme aralığında durum 41.707 kez okunmadı.
- İki model bu turda aynı elden güncellendi (hesap yolları ayrı): fark 0, kuralın iki yerde aynı OKUNDUĞUNU değil iki yazımın tuttuğunu gösterir. Okumanın kanıtı girdinin örnekleri ve elle senaryolardır.

## Kapsam dışı (girdi)
Kalemden toplama kuruş hesabı (G12); iade, değersiz alacak, çek / senet, karttan alınan tahsilat, taksitleri elle değiştirilmiş kart (G49): iade girilen carinin borcu ve taksitleri `null` olur, siparişi karşılaştırılır;
böyle carinin faturasına para sayılıp sayılmadığı da bilinmez, sonradan taksitleme üretilmez (N17). Yenilemede bağlı satırın miktarını artırma (N10). Kartın ilk vadesinin kartın gününden önce olması (N13 yalnız fatura ve borç der).
Stok miktarı, Kasa, KDV, defter: model yalnız "teklif ve sipariş cari borcunu değiştirmez" der; ötekilerin değişmediğini koşucu ayrıca okumalıdır.
Bu öz testte devirli dizi ile devirsiz ikizi modelde yapı gereği aynıdır (model tek kayıt tutar); asıl kanıt iki dizinin PROGRAMDA yürütülmesidir (`uretici.py --devirsiz`).
