# DEVİR-SAYI — rapor

## 1. SONUÇ
Taban 5e0fc9d3e, dal ajan-258-devir-sayi, son kod commit'i de27df68a. Altı iş bitti (ET-03, 01, 19, 07, 56; ET-55 yalnız ileti). Göç yok. Bakiye, net, gecikmiş, defter ve şüpheli kalan hiçbirinde oynamadı; ET-19'da yalnız yeni "Şüpheliye Al" işlemi değişti.

## 2. Kabul tablosu
| Örnek | Eski | Yeni = beklenen |
|---|---|---|
| ET-03: 3.600 borç, 50 tahsilat, 3.000 şüpheli, 500 Değersiz, Ocak'ta 700 tahsilat: Borç / Alacak (kart, Cari Listesi, ekstre) | 6.100 / 3.750 | 3.600 / 1.250 |
| ET-03: ikinci devirden önce | 6.100 / 3.050 | 3.600 / 550; ikinci devirden sonra 3.050 / 900 = şüphelisiz ikiz |
| ET-01: aynı cari, Tahsil Edilen / Değersiz | 1.200 / 0 | 700 / 500 |
| ET-19: 500 borç, sabah 100 ödeme, aynı gün 400 şüpheli: Şüpheli / Gecikmiş | 300 / 100 | 400 / 0 (önce şüpheli, sonra ödeme: 300 / 100 aynen) |
| ET-07: "Sadece Bakiyeyi Aktar", 3 × 200 kart, çek karşılıksız: kart kalanı / Gecikmiş | 400 / 200 | 600 / 400 = öbür seçenek = devredilmemiş ikiz |
| ET-56: hazır güncelleme + uygulanmamış devir, açılış | önce güncelleme | önce çalışan sürüm devri uygular, sonra güncelleme |
| ET-55: çek 250 örneği | "program hatasıdır" | cari, kayıt, tutar, tarih, fatura no + çare; çareden sonra devir geçer (bakiye 1.150, şüpheli 50) |

v2.5.7 koduyla devredilmiş dosya yeni kodla açıldı (`eski258.mjs`, iki seçenek; Mutabakat her adımda yeşil): ET-01 kendiliğinden 700 / 500 (Sadece Bakiyeyi Aktar'da geçmiş olmadığından ancak Devri Yenile'den sonra); ET-03 Devri Yenile'den sonra 3.600 / 1.250; ET-07 kart kalanı 400 → Devri Yenile'den sonra 600; ikinci devir 3.050 / 900 ve 2.150 / 0.

## 3. Değişen dosyalar
- `server/lib/devir/plan.mjs`: özet satırları şüpheliye almayı / çıkarmayı saymaz (ET-03).
- `server/lib/bank/doubtful.mjs`, `server/lib/doubtful-gl.mjs`: geçen yılın Değersiz'i devir geçmişinden okunur (ET-01); `take` aynı günün önceki tahsilatını işaretler (ET-19). `server/routes/doubtful.mjs`, `server/lib/audit-log.mjs`: Değişiklik Geçmişi izi.
- `server/lib/devir/devir-worker.mjs`: geçmiş iki seçenekte de yazılır (ET-07); `bagliParalar` (ET-55, salt okunur). `server/lib/devir/iletiler.mjs`, `server/routes/devir.mjs`: ileti.
- `server/lib/update-orchestrator.mjs`, `server/supervisor.mjs`: bekleyen hazırlık işareti (ET-56). İşaret bir açılışta denendiyse artık bekletmez.
- Plan yamalarından iki sapma: (a) ET-01 yaması KDV payında geçen yılın Değersiz'ini iki kez sayardı (`vatShareOf`'ta çıkarıldı, hücre KDV3); (b) ET-19 yaması eski şüpheli kaydı kapatmış tahsilatı da işaretlerdi, artık gerçek ayırma okunur.

## 4. Beklentisi değişen testler
| Test | Eski → yeni | Karar |
|---|---|---|
| devir-d3-supheli (BM-1), devir-d3-plan (M13) | Borç / Alacak Toplamı satırları → yalnız açık kalem | S-258-13 = A |
| devir-gecmis-255 P26 | "hiç yazılmaz" → yazılır; iki seçenek = ikiz | S-258-13 = A |
| supheli-degersiz-siniri-m2-251 A12, A15, A16 | ikinci Değersiz 50: kapalı → kabul; bakiye 423,55 → 373,55 | S-258-11 = A |
| aynı test A19 | 100: ret (sınır 73,55) → kabul (sınır 123,55) | S-258-11 = A; bkz. §7 (2) |
| mutabakat/motor.mjs modeli | aynı günün önceki tahsilatı şüpheliden düşmez | S-258-11 = A |

KÂHİN (değiştirilmedi): kahin-defter 187 denetim, 0 fark. kahin-cari 43.038 / 43.055: 17 fark, hepsi d62'nin A12, A15, A16 hücreleri (`a12d2`, `a15d2`, `a16d2`: doubtful-closed → kabul; bakiye 423,55 → 373,55 ve ona bağlı kalan / takvim / projeksiyon / Vade Takip satırları), S-258-11. CI'nin kahin-cari adımı bakıma kadar KIRMIZI kalır. muhasebe-surucu (şüphelili senaryolar, UTC): S-258-13 → s27, s50, s204a, s232 C1'in `ekstre_toplam / satirlar / aciklama`'sı (Borç / Alacak Toplamı satırları kalkar, yalnız açık kalem); S-258-11 → s52 (10.10: 500 tahsilat, sonra 2.000 şüpheli: 128 2.100 → 2.600, 120 13.000 → 12.500). rastgele-1, 2, 7'nin 153 / 590 farkı ve rastgele-3'ün "İ22-5" kâhin hatası eski kodda da AYNI (benim işim değil).

## 5. Kırmızılar, mutasyon, rastgele
- Eski kodda kırmızı, nedeni okundu: devir-toplamlar-258 (6100/3750 ↔ 3600/1250; 1200/0 ↔ 700/500), banka-230-supheli-ayni-gun (300 ↔ 400), devir-gecmis-255 P26 ("geçmiş satırı 0 ↔ 5"), devir-gecmis-rastgele-255 Sadece Bakiyeyi Aktar tohum 1 (19 sayı farkı), guncelleme-217 ("kurulum | aç, devri uygula"), supheli-kart-bag-devir-258 ("program hatasıdır"), guncelleme-hazir (n): açılışta yalnız "app/9.0.1", 9.0.0 hiç açılmadı.
- Mutasyon 15 / 15 yakalandı (ET-03 4, ET-01 3, ET-19 3, ET-56 4, ET-55 1); ikisi ilk koşuda yaşadı, hücre eklenip yeniden koşuldu. Bir de eşdeğer mutant çıktı, yerine yenisi kondu.
- Rastgele dizi (`rastgele.mjs`, tohum 1–8, 80 cari × 2 seçenek, şüpheli / Değersiz / tahsilat / çıkar): toplam farkı 72 → 3, Tahsil Edilen / Değersiz farkı 14 + 14 → 0, BOZULAN 0. Bakiye, gecikmiş, kalan, yanıt kodu farkı iki kodda da 0. Kalan 3 cari eski kodda da aynı sayıyı veriyor (§6 sınır 1).
- devir-gecmis-rastgele-255 iki seçenekle TAM: 16 / 16 (724 sn). Kalıcı testte Sadece Bakiyeyi Aktar 3 tohum.
- Mutabakat motoru: 1.500 işlem × 6 tohum yeşil ama aynı gün sırası hiç oluşmadı; şüphelisi yoğunlaştırılmış kopyada (800 işlem, tohum 1–3) 8 kez oluştu: yeni model üçünde yeşil, eski model tohum 1 ve 3'te kırmızı (128: 76,02 ↔ 0).

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN: her adımın kabul ve komşu testleri (UTC): devir-d3 (bag, uzman, tarih, stok, ileti, ileti-tum, supheli, plan), d4a (1, 3, 5, 6, 9, 10, 11), d4b1 (uygula, durma, sinif), d4b2, d4c1, d4c4, ktb-tur11, cek-taksit-255, p5-ikinci-devir-253, ikinci-yil-257, d1-supheli-fatura-254, d2-bakim; bütün banka-230-supheli*, supheli-230/240/250/251*, degersiz-*; donmus-defter, defter-kaynak-iz, kta2, soz-dogru-yol; mutabakat testleri (9), guvenilirlik-221 (5), ders 58 tarayıcıları (5): kırmızı 0. TZ=Europe/Istanbul: 14 para testi yeşil. Görevdeki "devir-d4b1-ileti" adında dosya yok; öbür ileti testleri koşuldu.
DENENMEYEN: tam `npm test`, e2e ve ekran yürüyüşü (senaryo-kucuk-255 dahil), 100 binlik ölçüm (devir-d3-hacim dahil; hazır büyük veri ve özel kilit ister), Windows (ET-56 ve guncelleme-hazir için CI'de iki yeşil ana oturumda), Devri Yenile'nin Bitir'i ET-55 nedeniyle durursa çare (yalnız devrin kendi iletisi değişti).
SINIRLAR: (1) Borcunun tamamı şüphelide olan caride özet satır yazılmaz (M12, önceden de böyle): bakiye doğru, Borç / Alacak toplamı geçen yılı içermez. (2) Şüpheli kaydı iptal edilince tahsilattaki işaret kalır. (3) Bir kısmı eski şüpheli kaydı kapatmış ödemenin artanı işaretlenmez. (4) 2.5.7'den 2.5.8'e geçişte ET-56 önlemi yok (eski servis yöneticisi çalışıyor).

## 7. Bulgular ve sorular
1. Müşterinin 500 borcu var. Sabah 100 ödedi, tahsilatta Kapatılacak Fatura'yı seçtiniz; öğleden sonra kalan 400'ü şüpheliye aldınız. Program yine 100'ü şüpheliden düşüyor: Şüpheli 300, Gecikmiş 100. Fatura seçilmeseydi artık 400 / 0 olurdu (yanıtınız yalnız elle tahsilat içindi). A) (ÖNERİ) Faturalı ödeme de aynı kurala uysun: 400 / 0. B) Uç nokta, böyle kalsın. C) Şüpheliye alırken "bugünkü 100 bu tutardan düşecek" diye yazsın.
2. ÇELİŞKİ DENETİMİ (A19): 27.11'deki SK-55 = C "aynı gün faturaya bağlı tahsilat → faturasız tahsilat → Şüpheliye Al" sırasını olduğu gibi bırakmıştı. Orada tartışılan faturalı ödemenin payı AYNEN duruyor (2.876,45); yalnız faturasız 50, S-258-11 gereği düşmüyor. Ana oturum onaylamalı.

## 8. Ekranda değişen sözler (kılavuz / sürüm notu)
- Kılavuz HTML:271 "sonradan gelen tahsilat önce şüpheli tutardan düşer": doğru kalıyor; eklenebilir: "Şüpheliye almadan önce aynı gün girdiğiniz tahsilat düşmez."
- Değişiklik Geçmişi: "Aynı gün önce girilen tahsilat (₺100,00) Normal Cari Hesaba İşlendi".
- Güncelleme: "İlk şirketin hazırlanan yıl sonu devri ya da geri yüklemesi programın yeniden açılmasını bekliyor; güncelleme o uygulandıktan sonra kurulabilir. Programı kapatıp açın, sonra yeniden deneyin."
- "Devir Denetimi Tutmadı": şüpheli carideki faturaya bağlı çek / tahsilat ve çaresi.
