# Dar kontrol — Gider Ödemesi, HESAP yarısı (t255-zemin..3b2a12b9a)
**YÜKSEK / ORTA bulgu YOK.** DÜŞÜK bulgu da yok; üç test boşluğu ve bir eski davranış SONRAKİ SÜRÜME yazıldı.

Betikler `docs/devir/2.5.5-DEVAM/dk-go-hesap-betik/` (koşum: `kos.sh <ad> <sn> <betik>`, `TREE` = denenen ağaç). Bütün sayılar gerçek programın API'sinden ve veri tabanından.

## İddialar
| | Hüküm | Kanıt |
|---|---|---|
| G1 | Çürütülemedi | hedef1 (58 denetim, UTC + İstanbul), iade, bosluk: vadesi 2027 olan alış 5.000 + ödeme 8.000 → 5.000 / 3.000; çek 2.000 verilmiş → 3.000 / 1.000; avanslı → 0 / 500; 0,01 ve 9.999.999.999,99 → bakiye 0. Rastgele üreteçte açık borç payı elle hesapla karşılaştırıldı |
| G2 | Çürütülemedi | tutar / tarih / tür / cari / yöntem / kutu birleşimleri; dokunmadan kaydet: hareket ve cari satırı aynı; Kasa sorusu, banka benzer işlem, eski sürüm, kilit reddinde veri aynı |
| G3 | Çürütülemedi | sil + geri al sonrası satırlar kimlik, tutar, tür, yazım anıyla aynı; karşılık tek başına 409 expense-linked; v2.5.4'te silinmiş 5 kayıt işaretsiz (−1) döndü |
| G4 | Çürütülemedi | 500 kalem 624.750 kuruş yazıldı; biri bayatsa 0 yazım; 501 → 400; dört eşzamanlı istekte tek yazım; düzelt + yaz + sil yarışında artık satır yok |
| G5 | Çürütülemedi | 16 tohumda her 10 adımda Mutabakat Testi ve cari toplamı = defter; v2.5.4 verisi kilitli (30.06.2026) hâliyle yeni kodda uyarısız |
| G6 | Çürütülemedi | cari ekstre (ekran, PDF, Excel), hareketler, mizan, Gider Raporu, Gelir Tablosu, Kasa, Vade Takip, zil, yaşlandırma aynı veride tutarlı (4 ödeme → Gider Raporu 19.840, defter 770 + 760 = 22.840; aradaki 3.000 = Alacak Yaz 770.90) |
| G7 | Çürütülemedi | wa: altı cari sınıfı; 500 avans + 1.400 borç → kart 1.900, ekstre iletisi 1.400; yalnız avans → satır yok. Ödeme Hatırlatma'nın kuyruğu ayrıca koşulmadı (alanı kartta okundu) |
| G8 | Çürütülemedi | bakiyeyi sıfırlayan 600 sorusuz, 600,01 → 409; neden: indirim B 611 / A 120, diğer B 770.90 / A 120, 409'dan sonra onayla aynı hesaplar; şüpheli kaydı olan carinin işaretli ödemesinde 120 / 128 doğru (hedef3 T1) |
| G9 | Çürütülemedi | personel 403 (masaüstü + mobil istek), oturumsuz 401, ikinci şirketten 404 / expense-stale; mobil istekte expenseDefault 400 |
| G10 | Çürütülemedi | v2.5.4'ün gerçek koduyla kurulan veri (24 cari, ~420 işlem) iki kodla açıldı, 340 yanıt alan alan karşılaştırıldı: fark yalnız yeni alanlar, 'Verilen Avans' adı, Gider Raporu'nun yeni sütunu (92 satırın eski sütunları aynı) ve S-255-14 satırı |
| G11 | Kısmen | 12 mutanttan 8'i yakalandı, 4'ü yaşadı (aşağıda). `supheli-degersiz-m2t5-251` S-MMI-7'ye uygun: soru + onaydan sonra eski sayılar aynen. `odeme-hatirlatma-254` yalnız okunamayan alanın adını genişletiyor. İkisi de fark gizlemiyor |

Devir: bu kodla devredilen dosya, hiç devredilmemiş ikiziyle aynı bakiye / gecikmiş / hatırlatma; v2.5.4 ile devredilmiş dosyada yeni kayıt ve düzeltme doğru. Devri Yenile (Aralık'a gider ödemesi, tutar düzeltme, Karşılığını Yaz) + yeniden açılış ikisinde de tamam, Mutabakat yeşil; bu kodla devredilende sonuç = ikiz.

## Karar çelişkisi
Yok. S96 = A ('Tahsil Edilecek Borç' adı) sonraki S-PG-6 ile yalnız adca değişti; tutar, gün, gecikmiş aynı. BM-M2T4-3 ('YENİ Alacak Yaz avans — KABUL') S-MMI-7'de reddedilmiyor, soruluyor. Arama anahtar sözcükle yapıldı; belgeler baştan sona okunmadı, sürüm iş listelerinin C / D'si taranmadı.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
1. Test boşluğu (program doğru, elle denendi): kilit gününün KENDİSİNDEKİ ödeme (`expense-payment.mjs` blockOf `<=` → `<` yaşıyor); POS İadesi'nin avans sayılmaması (advancesOf süzgeci kalkınca yaşıyor); openPayableAt'in mahsup tarih süzgeci (farkını gösteren örnek bulamadım). Dördüncü yaşayan mutant (exceptId'nin karşılık koşulu) bana göre eşdeğer.
2. ESKİDEN VAR: faturası Mahsup Et'li caride Dönem Kilidi konunca Vade Takip toplamı bakiyeden ayrılıyor (bakiye −6.369,05 / Vade Takip −6.134,51). t255-zemin'de, gider ödemesi hiç yokken aynı sayılar (`k21b.mjs`). Bu paketin işi değil; nedeni araştırılmadı.

## DOĞRULANMADI
Yok.

## DENENMEYEN
Ekran; eşleşmiş gerçek telefon oturumu (mobil uç yönetici / personel oturumuyla denendi); Ödeme Hatırlatma kuyruğunun gönderimi; yedek geri yükleme, Şirket Verisini Sıfırla, Devri Geri Al; hız; Gider Raporu PDF / Excel. Rastgele üreteçte alış iadesi, çek ve banka yolu yok (bunlar tek tek hedefli denendi). Mutantlar yalnız dört paket test dosyasıyla koşuldu; `gider-kilit-izi-255` ve komşular koşulmadı.

## Koşu notu
Üreteç tohumları: 11–15, 21–26, 31–34 (UTC), 41 (İstanbul); her biri 150–230 adım, sonuç 'fark yok'. Tohum 21 ve 23 ilk koşuda SONRAKİ SÜRÜME 2'ye takıldı; Vade Takip denetimi yalnız 'mahsup + kilit' caride kapatılıp yeniden koşuldu. `hedef2` ÇIKIŞ 1 verir: S1–S5 şüpheli kaydını Diğer türlü caride denedi, program buna izin vermiyor (409 doubtful-customer-only / account-doubtful-open); yerine hedef3 T1 kullanıldı. `hedef4` ve `bosluk` ÇIKIŞ 1 verir: kalan üç satır benim yanlış beklentimdir (kaynağı seçilmiş POS iadesi açık kalem değildir, bu yüzden aday listesinde yoktur; karşılıklı satış / alış faturası mahsupsuz da netleşir). Bir kez `YER` adlı değişkenim yük sırası betiğininkiyle çakıştı; o koşular yer sınırının dışında kalmış olabilir, sonuçları atıldı.
