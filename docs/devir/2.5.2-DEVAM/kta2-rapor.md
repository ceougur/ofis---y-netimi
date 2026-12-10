# KTA-2 raporu — DEVİR KOD TURU A'nın kalanı (2.5.2, 10.12.2026)

SÜREN KOŞU: YOK (kâhin / sürücü §16 ve hız §15 bitti).

Yedek dalı: `claude/ajan-252-kta2` · taban `t252-kta2-taban` (2b5262568) · kod ucu 79e266bd8 (sonrası yalnız test + kanıt + rapor; (a)'ya eksik test a3781b829, e2e acd214aaa).

## 1. Gözlenebilir davranış değişiklikleri (önce → sonra)

1. **(a) d81 — Cari kartı / Açık Faturalar / Gecikmiş Borç (borç sırası)**: kilit YOKKEN yazılmış satış iadesi, Dönem Kilidi SONRADAN konunca artık kilit kuralına girmez (S-K4B3-2 = B). Örnek (cari S: SKF 900, KS kartı 600, 10.12 tahsilat 300, SKF2 300, 10.01 SKF'ye 1 adet iade, kilit sonra 31.12): ÖNCE SKF2 açık 0 / gecikmiş 0 / kart 600-600-0 → SONRA SKF2 açık 300 / gecikmiş 300 / kart 600-300-300 (= 2.5.1'in kendi sonucu ve kilitsiz eşi). Kilit VARKEN yazılmış iade (d79) DEĞİŞMEDİ (SKF2 0, gecikmiş 0, kart 600-600-0).
2. **(b) Yıl Sonu Devri › Ön Denetim**: 'Mahsuptan Sonra Değişen KDV Ayı Var' DURDURUR (devredilen yılın ayı), önceki yılın ayı 'Önceki Yıl KDV Mahsubundan Sonra Değişiklik Var' UYARIR — **yalnız olgu üretilince**: olgunun üretileceği yer KTA-POS'un dosyası (plan-reader.mjs) olduğu için bu dalda ön denetimin tüketicisi + iletisi var, olgu YOK → bugünkü programda gözlenebilir değişiklik YOK (BAŞ MİMAR KARARI GEREKİYOR #1).
3. **(d) Devri Yenile**: Bitir, takastan ÖNCE yeni yılın devir satırlarını devrin denetlenmiş yeni yılıyla (hesap + alt hesap + cari başına) karşılaştırır; fark varsa 'Yenilenen Yeni Yıl Devirle Tutmadı' dört alanlı iletisiyle DURUR, veri değişmez. Örnek: yazma adımında bir carinin açılışına +1,00 TL → ÖNCE 'done' (yanlış açılış 601 yazıldı) → SONRA durdu ('“Faturalı Cari” carisinin devir açılışı: beklenen 1.800,00, bulunan 1.801,00'). Ayrıca POS izli dosyada Yenile ÖNCE 'yenile:mutabakat' ile duruyordu → SONRA tamamlanır (YENİ BULGU X.4 #6, program hatası, tabanda da; renew.mjs adım 3b: 4. adım K'de bekleyen POS'un iz satırlarını devrin yazdığı sanıp siliyordu).
4. **(f) 'Devir Denetimi Tutmadı'** (Ön İzleme › Denetle ve Devri Başlat): Ne Oldu teknik değişmez adı yerine kullanıcı cümlesi; fark satırı yeriyle ('Arşivde' / 'Yeni yılda'), cari / ürün ADIYLA; sıfır tutar yönsüz ('0,00 TL'); Mutabakat maddesi kayıt sayısıyla; canlı Mutabakat yeşilse 'bu bir program hatasıdır' + Devir Raporu'nu destek ekibine iletin; kırmızıysa kırmızı maddeyi düzeltme adımları (önce / sonra AYNEN §13).
5. **(g) Cari kartı › Sil** (devirli dosya): 2026'da hareketi olup bakiyesi sıfır devreden (yeni yılda satırı olmayan) cari ÖNCE silinebiliyordu (200) → SONRA Sil pasif ve nedeni devrin cümlesi, sunucu 409 `account-has-movements` + `devirYillari`. Devirsiz dosyada ve yeni yılda hareketi olan caride ileti AYNEN.
6. (c) G1 ve (e) S-KC37-1: program DEĞİŞMEDİ ((c) BAŞ MİMAR KARARI GEREKİYOR #2; (e) ölçüldü, zaten B).

## 2. Değişen dosyalar (taban..HEAD: 28 dosya, +1.498 / −43 kanıt hariç)
Ürün: `server/lib/obligation-queue.mjs` ((a) returnBondGate / returnWrittenLocked — iade bağının kilit dalı), `server/lib/obligation-input.mjs` ((a) lockMark sütunu), `server/lib/devir/preflight.mjs` ((b) tüketici + ileti), `server/lib/devir/renew.mjs` ((d) renewDevirDiff + adım 3b), `server/lib/devir/iletiler.mjs` ((d) 'yenile-denetim'; (f) 'degismez' girişi, degismezFarklari, degismezKisaAdi / degismezKisaListesi), `server/lib/devir/devir-worker.mjs` ((f) degismezAdlariEkle — yalnız ileti verisi), `server/lib/account-movements.mjs` ((g) archive_refs sayımı), `server/routes/accounts.mjs` ((g) cari silme reddi). Göç YOK.
Testler: yeni `test/kta2-d81-iade-bag-252`, `kta2-kdv-mahsup-sonrasi-252`, `kta2-yenile-denetim-252`, `kta2-kc37-pos-iade-252`, `kta2-devir-denetimi-ileti-252`, `kta2-devirli-cari-silme-252`, `test/e2e/senaryo-kta2-ileti-252.mjs`, `test/fixtures/kta2-g1/` (öneri testinin fikstürleri, 2.5.1 / taban gerçek koduyla üretildi). BEKLENTİ BİLEREK DEĞİŞTİ: devir-d3-ileti, devir-d3-ileti-tum, devir-d4a6-iletiler, devir-d4b1-durma, devir-d4b1-sinif, devir-d4b2-takas, devir-d5-saf (yalnız ileti cümlesi / katalog), t3hiz-esdegerlik-250 (hakem lockMark sütununu da okur — coverCuts / editCuts emsali; tabanda kırmızıydı değil, BU DALDA H1 + H3 kırmızı çıktı → hakem düzeltildi).

## 3. TARAMA tablosu (ders 10 — komşular `git grep` ile; listeler docs/kanit/2026-12-10/kta2-komsu/)
| tarama | desen | dosya | sonuç |
|---|---|---|---|
| borç sırası | obligation-input / obligation-queue / createObligationInput / buildObligations | 24 test (komsu-borc.txt) | komşu listesinde |
| iade işareti | lockAwareReturn / coverCuts / editCuts / S-KLDK-2 / returnBond | +5 test (iade-kesinti-tarama-249, izt2-izleyen-tur-250, kilit4b2/4b3/4b4) + t3hiz-esdegerlik-250 | ilk listede YOKTU → ek koşu |
| devir / Yenile / ileti | devir-*, d4c*, d5* | 63 test (komsu-devir.txt) | listede |
| ders 60 | bütün mutabakat + güvenilirlik | 10 test (komsu-mutabakat.txt) | listede |
| ders 58 | beş kaynak tarayıcı | 5 test | son ağaçta yeniden (yeni e2e dahil) |

## 4. Yeni / değişen testlerin kırmızı nedeni + yeşili (iki TZ)
| test | taban (neden) | ben UTC | ben İstanbul |
|---|---|---|---|
| kta2-d81-iade-bag-252 | ilk sürüm 5 / 11 kırmızı (d81 SKF2 0 ≠ 300, 'ileri taşındı', 'öne çekilir', iki birim 'returnBondGate yok'); eklenen describe 'iade lockMark undefined' | 16 / 16 (etiketli ağaç) | 16 / 16 |
| kta2-kdv-mahsup-sonrasi-252 | kırmızı: tüketici / ileti yok | 4 / 4 | 4 / 4 |
| kta2-yenile-denetim-252 | kırmızı: renewDevirDiff yok; POS izli Yenile 'yenile:mutabakat' | 2 / 2 | 2 / 2 |
| kta2-kc37-pos-iade-252 | YEŞİL 7 / 7 (davranış zaten B — ölçüm maddesi; dişi mutantla) | 7 / 7 | 7 / 7 |
| kta2-devir-denetimi-ileti-252 | 0 / 5: kısa ad / ad ekleyici yok; 'teknik ad iletide: Hesap Bazında Devirli = Devirsiz (…)' | 5 / 5 | 5 / 5 |
| kta2-devirli-cari-silme-252 | 2 / 3: Sıfırlanan Cari devirli 200 (silindi) | 3 / 3 | 3 / 3 |
| e2e senaryo-kta2-ileti-252 | 8 / 13: teknik ad iletide; cari silindi | 13 / 13 | 13 / 13 |
| kta2-g1-252 (YALNIZ öneri kopyasında) | 6 / 7: 'ikisi de içeride' 30.06 cari Alacak 600 ↔ beklenen 0 | 7 / 7 (öneri) | 7 / 7 (öneri) |

## 5. Kabul koşulları
- Her madde tabanda beklenen nedenle kırmızı, bende yeşil, iki TZ: yukarıdaki tablo ((e) ölçüm maddesi: tabanda yeşil = bulgu yok, dişi mutantla).
- Devirsiz + kilitsiz dosyada gözlenebilir değişiklik yok: d81 kilitsiz eşi taban = ben; kc37 kilitsiz satırı taban = ben; (g) devirsiz ileti aynen (SİLME TABLOSU); (b) temiz dosyada durdurma / uyarı yok; (f) yalnız durma iletisinde.
- d79 DEĞİŞMEDİ: SKF2 0, gecikmiş 0, kart 600 / 600 / 0 (taban = ben, iki TZ).

## 6. D81 TEK TABLOSU ((a); TL; kaynak docs/kanit/2026-12-10/kta2-a/ + kalıcı test)
| sınıf | TZ | kod | kart toplam / kalan / ödenen | SKF2 açık | gecikmiş | bakiye |
|---|---|---|---|---|---|---|
| d81 (kilitsiz yazıldı, kilit sonra 31.12) | UTC / İst | taban | 600 / 600 / 0 | 0 | 0 | 600 |
| d81 | UTC / İst | ben | 600 / 300 / 300 | 300 | 300 | 600 |
| d81 | — | 2.5.1 (gerçek kod, kalıcı testin v2.5.1 describe'ı) | 600 / 300 / 300 | 300 | 300 | 600 |
| d81 kilitsiz eşi | UTC / İst | taban = ben | 600 / 300 / 300 | 300 | 300 | 600 |
| d79 (kilitliyken yazıldı) | UTC / İst | taban = ben | 600 / 600 / 0 | 0 | 0 | 600 |
| 2.5.1 kilitliyken yazdı (işaretsiz) | — | ben | 600 / 600 / 0 (bugünkü kural AYNEN) | 0 | 0 | 600 |
| 2.5.1 kilitliyken yazdı | — | 2.5.1 | 600 / 300 / 300 | 300 | 300 | 600 → KULLANICIYA SORULMALI #1 |
Kart tarafı ↔ borç sırası her satırda AYNI (kalıcı test ikisini birlikte okur). Açık Faturalar SKF2 satırı borç sırasıyla aynı.

## 7. KDV DURDURMA TABLOSU ((b); docs/kanit/2026-12-10/kta2-b/ — öneri yamalı ölçüm; BU DALDA olgu üretilmiyor)
| durum | beklenen | gelen (öneri yamasıyla, UTC = İst) | taban |
|---|---|---|---|
| Aralık 2026 mahsuptan sonra satış (100→120) | DURDURUR | DURDURUR 'kdv-mahsup-sonrasi-degisti' — 'Hesaplanan KDV 100,00 TL iken 120,00 TL oldu (20,00 TL arttı)' | devir done, 391 −20,00 yeni yıla geçti |
| alış iadesi eşi (100→160) | DURDURUR | DURDURUR (60,00 TL arttı) | done, 391 −60,00 |
| önceki yıl Aralık 2025 (20→30) | UYARIR | UYARIR 'onceki-yil-kdv-mahsup-sonrasi'; devir done | done |
| temiz | — | yok; devir done | done |

## 8. G1 TABLOSU ((c); kod DEĞİŞMEDİ — öneri yaması; docs/kanit/2026-12-10/kta2-c/)
| sınıf | devir | Cari Mizanı 30.06 (B / A / Bakiye) | Hesap 120 | ekstre satırı — 2.5.1 · taban · öneri |
|---|---|---|---|---|
| 'ikisi de içeride' (G1) | devirsiz | 2.5.1 2.400/0/2.400 · taban 2.400/600/1.800 · öneri 2.400/0/2.400 | 2.400/0/2.400 | 20.11 · 15.06 · 20.11 |
| (a) yalnız yükleme içeride | devirsiz | üç kodda aynı | aynı | aynı |
| (b) | devirsiz | taban = öneri (Kayıt Tarihi — S-SUR7-2 = A); 2.5.1 farklı (beklenen) | | |
| kilitsiz | devirsiz | taban = öneri; 2.5.1 farklı (beklenen) | | |
| 'ikisi de içeride' | devirli | devir 'Kural Değişikliği Farkı' ile durur (409; sınıf (a) ile aynı — D4a TUR 13 YENİ BULGU) | | |
| (b), kilitsiz | devirli | devirli = devirsiz | | |

## 9. YENİLE TABLOSU ((d); docs/kanit/2026-12-10/kta2-d/)
| kod | TZ | mutasyon | sonuç | ileti / sayılar |
|---|---|---|---|---|
| ben | UTC | var (DKD2_MUT=plan) | DURDU | 'Yenilenen Yeni Yıl Devirle Tutmadı' — “Faturalı Cari”: beklenen 1.800,00, bulunan 1.801,00; veri değişmedi |
| ben | İst | var | DURDU | “Düzeltilecek Cari”: beklenen 900,00, bulunan 901,00 |
| ben | iki TZ | yok | done | açılışlar 900 / 600 (+1.200); Mutabakat kırmızı yok |
| taban | iki TZ | var | done (HATA) | açılış 900 / 601 yazıldı; Mutabakat yakalamıyor |
| taban | iki TZ | yok | done | 900 / 600 |
| ben | iki TZ | POS izli | done | 108 aynı, iz 3, 519 aynı, Mutabakat yeşil (kalıcı test) |
| taban | UTC | POS izli | DURDU 'yenile:mutabakat' (program hatası — X.4 #6) | adım 4 iz satırlarını siliyordu |

## 10. S-KC37-1 ÖLÇÜM TABLOSU ((e); iki TZ ve taban = ben; docs/kanit/2026-12-10/kta2-e/)
| düzen | POS K'de | Açık Faturalar | 20.01 kalemleri (vade) | F1 | gecikmiş 08.01 / 20.01 | bakiye |
|---|---|---|---|---|---|---|
| i kilitli, geçmiş | bankaya geçti | F0 100 | POS İadesi 08.01 200 + F0 25.01 100 | kapalı | 0 / 200 | 300 |
| ii kilitli, bekleyen | bekleyen | F0 100 | aynı | kapalı | 0 / 200 | 300 |
| iii devirli, geçmiş | geçti | F0 100 | POS İadesi 200 + F0 (devir kalemi) 100 | arşivde | 0 / 200 | 300 |
| iv devirli, bekleyen, BAĞLI | bekleyen | — | DEVİR DURDU 'Devir Denetimi Tutmadı' (yeni yıl Mutabakat 'Fatura kapama bağı ve mahsup fişleri' 1) — taban da | — | — | — |
| ivB devirli, bekleyen, bağsız | bekleyen | F0 100 | POS İadesi 200 + F0 100 | yeni yılda yok | 0 / 200 | 300 |
| kilitsiz (S-SUR-1 = B) | bekleyen | F1 200 + F0 100 | F1 30.12 200 + F0 100 | 200 açık | 200 / 200 | 300 |

## 11. SİLME TABLOSU ((g); docs/kanit/2026-12-10/kta2-g/silme-tablosu.txt; iki TZ aynı)
| cari | devirsiz | devirli taban | devirli ben |
|---|---|---|---|
| Sıfırlanan (2026 borç + tahsilat, bakiye 0) | 409 'Bu carinin 2 cari hareketi var…' | **200 silindi** | 409 devrin cümlesi |
| Sıfırlanan tedarikçi | 409 | **200** | 409 devrin cümlesi |
| bakiyeli (devir satırı var) | 409 | 409 | 409 (aynı ileti) |
| Ocak'ta hareketli | 409 | 409 | 409 (aynı ileti) |
| hareketsiz | 200 | 200 | 200 |
| Ocak'ta açılan, hareketsiz | 200 | 200 | 200 |
Ekranda: Sil PASİF, neden kutusu devrin cümlesi (docs/kanit/2026-12-10/kta2-ekran/yeni-*/02-devirli-cari-sil-pasif.png); Silinenler'den geri yükleme kalıcı testte.

## 12. DERS 59 TABLOSU (hangi yanlış kod geçerdi?)
| madde | yanlış kod | neden geçemez |
|---|---|---|
| (a) | dal yalnız güncel kilide bakar (taban) | d81 satırı SKF2 0 ≠ 300 |
| (a) | kural hiç uygulanmaz | d79 SKF2 300 ≠ 0 |
| (a) | öne çekilmiş / ileri taşınmış kilit yazım anı sayılır | 'kilit öne çekilir' ve 'ileri taşındı' satırları |
| (a) | işaret girdiye gelmez / satıştan okunmaz | yeni describe lockMark 1 / 0 (mutant a-satis-alis öldü) |
| (b) | yalnız mahsupsuz ay denetlenir / önceki yıl da durdurur | birim testi iki satırı ayrı |
| (d) | yalnız toplam karşılaştırılır | cari başına ±1,00 TL (toplam aynı) satırı |
| (e) | S-KD3-1 = a dalı kaldırılır | (i), (ii) 20.01 kalemlerinde F1 çıkar |
| (f) | teknik ad gösterilir / yer yazılmaz / sıfır yönlü | kaynak taraması her değişmez adını arar; 'Yeni yılda 100 Kasa'; '0,00 TL' yönsüz |
| (g) | sayım arşivi okumaz | Sıfırlanan Cari devirli 200 |

## 13. DEVİR NEDEN DURDU — önce / sonra AYNEN
**(f) 'Devir Denetimi Tutmadı'** (programın kendi takası, test kancası boz = "kasa"; canlı yeşil):
- ÖNCE — Ne Oldu: Hazırlanan kopyalarda devrin denetimi tutmadı: Hesap Bazında Devirli = Devirsiz (Tek Borç Sırasına Bağlı Olmayan Hesaplar), Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı) ve Mutabakat Testi (Yeni Yıl). İlk 2 fark: 100 Kasa (Nakit): beklenen borç yönünde 50,00 TL, bulunan borç yönünde 51,00 TL; 519 Eşleştirilecek Açılış Bakiyeleri: beklenen borç yönünde 0,00 TL, bulunan alacak yönünde 1,00 TL. Neden: Denetimi tutmayan devir arşivin ve yeni yılın bakiyelerini bozar; devir uygulanmadı. Canlı dosyanızın Mutabakat Testi yeşil; fark devrin hesabında. Ne Yapmalı: (1) Ön İzleme'yi yeniden başlatıp Devir Raporu'nu inceleyin. (2) Devir Raporu'nu (PDF) destek ekibine iletin; verilerinizde düzeltilecek kayıt görünmüyor. Nereye: Devir Raporu
- SONRA — Ne Oldu: Devrin hazırladığı arşiv ve yeni yıl kopyaları son denetimden geçmedi: yeni yılın hesap bakiyeleri devir yapılmamış hâliyle tutmadı, yeni yılın cari, açılış, KDV ya da gelir / gider bakiyeleri devir yapılmamış hâliyle tutmadı ve yeni yılın Mutabakat Testi kırmızı çıktı. İlk 3 fark: Yeni yılda 100 Kasa (Nakit): beklenen borç yönünde 50,00 TL, bulunan borç yönünde 51,00 TL; Yeni yılda 519 Eşleştirilecek Açılış Bakiyeleri: beklenen 0,00 TL, bulunan alacak yönünde 1,00 TL; Yeni yılda Mutabakat Testi'nin “İşlem Başlığı (kopya = satır)” maddesi 1 kayıtta tutmadı. Neden: Denetimden geçmeyen devir arşivin ve yeni yılın bakiyelerini bozardı; devir uygulanmadı. Canlı dosyanızın Mutabakat Testi yeşil: verilerinizde düzeltilecek bir tutarsızlık yok, fark devrin kendi hesabında — bu bir program hatasıdır. Ne Yapmalı: (1) Devir Raporu'nu (PDF) indirip destek ekibine iletin; program hatası düzeltilmeden devir yeniden denense de aynı yerde durur. (2) Bu arada programı her zamanki gibi kullanabilirsiniz; devir yapılmadı, verileriniz yerinde. Nereye: Devir Raporu
- SONRA, canlı KIRMIZI: … Yeni yılda 120 Alıcılar — “Deneme Ltd” carisi: beklenen borç yönünde 1.800,00 TL, bulunan borç yönünde 4.200,00 TL (ve 1 fark daha). … Canlı dosyanızın Mutabakat Testi'nde de kırmızı madde var (“Cari bakiye ↔ Ana Defter”); fark büyük olasılıkla bu kayıtlardan geliyor. Yapılacaklar: (1) Mutabakat Testi'nde kırmızı maddeyi (“Cari bakiye ↔ Ana Defter”) açın ve gösterdiği kayıtları düzeltin. (2) Mutabakat Testi'ni yeniden çalıştırın; kırmızı madde kalmasın. (3) Ön İzleme'yi yeniden başlatıp devri yeniden deneyin. (4) Mutabakat Testi yeşilken devir yine durursa Devir Raporu'nu (PDF) destek ekibine iletin. Gidilecek yer: Yönetim › Sistem › Mutabakat Testi.
- SONRA, canlı ÖLÇÜLEMEDİ: … Yapılacaklar: (1) Mutabakat Testi'ni çalıştırın; kırmızı madde varsa gösterdiği kayıtları düzeltin. (2) Ön İzleme'yi yeniden başlatıp devri yeniden deneyin. (3) Mutabakat Testi yeşilken devir yine durursa Devir Raporu'nu (PDF) destek ekibine iletin.
**(d) YENİ 'Yenilenen Yeni Yıl Devirle Tutmadı'** (Ne Oldu başı): 'Yeni yıla yazılan devir açılışları, Devri Yenile'nin denetlediği tutarlarla tutmadı: “Faturalı Cari” carisinin devir açılışı: beklenen 1.800,00, bulunan 1.801,00 …' — veri değişmedi.
**(b) YENİ 'Mahsuptan Sonra Değişen KDV Ayı Var'**: 'Aralık 2026 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: Hesaplanan KDV 100,00 TL iken 120,00 TL oldu (20,00 TL arttı).' Neden: 'Devredilen yılın ayları yeni yıl dosyasında kapalıdır; mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz, bu yüzden devir duruyor.' (olgu üretilince).
**(g) YENİ cari silme reddi**: 'Silinemez: Sıfırlanan Cari carisinin 2026 yılında kaydı var; o yılın kayıtları yıl sonu devriyle arşive taşındığı ve bakiyesi sıfır devrettiği için yeni yılda hareketi görünmüyor. Hareketi olan cari silinmez; devir yapılmamış olsaydı bu cari o yılın hareketleri yüzünden yine silinmezdi. Yapılacak: Kullanmayacaksanız Pasife Al ile pasife alın (geçmişi ve bakiyesi korunur, cari listede Pasif altında durur). Gidilecek yer: Cari. Verileriniz değişmedi.'

## 14. MUTANT TABLOSU (docs/kanit/2026-12-10/kta2-mut/ozet-tablo.txt; iki TZ)
| mutant | hedef test | UTC | İst | sonuç |
|---|---|---|---|---|
| a-isaret (işaret okunmaz) | d81 | 13/14 | 13/14 | ÖLDÜ (birim testi) |
| a-guncel-kilit (dal güncel kilit) | d81 (etiketli ağaç) | 12/14 | 12/14 | ÖLDÜ (v2.5.1 describe) |
| a-satis-alis (işaret satıştan okunmaz) | d81 | önce 14/14 YAŞADI → eksik test eklendi (a3781b829) → 14/16 | aynı | ÖLDÜ |
| b-yalniz-mahsupsuz | kdv-mahsup-sonrasi | 3/4 | 3/4 | ÖLDÜ |
| b-onceki-durdurur | kdv-mahsup-sonrasi | 3/4 | 3/4 | ÖLDÜ |
| c-ikisi-iceride (öneri kopyası) | kta2-g1 | 6/7 | 6/7 | ÖLDÜ |
| d-yalniz-toplam | yenile-denetim | 1/2 | 1/2 | ÖLDÜ |
| e-skd3 | kc37 | 5/7 | 5/7 | ÖLDÜ |
| f-teknik-ad | devir-denetimi-ileti | 2/5 | 2/5 | ÖLDÜ |
| g-arsiv-yok | devirli-cari-silme | 2/3 | 2/3 | ÖLDÜ |
Yaşayan mutant: YOK. NOT: arşiv (git archive) kopyasında etiket yok → v2.5.1 describe'ı atlanır ('# skipped' sayısı describe atlamasını SAYMAZ) — (a) mutantları etiketli ağaçta yeniden koşuldu.

## 15. HIZ TABLOSU (ders 53; temiz-100k kopyası, her koşu ayrı kopya; `flock -x` ölçüm kilidi; kanıt docs/kanit/2026-12-10/kta2-hiz/ — tablo.txt, *.json, *.log, betikler)
Dört geçerli çift (başta 1 dk yükü ≤ 2: 1,02–1,44; sonda 1,10–1,31): **utc2** (UTC, eski önce, 3 tekrar), **ist** (İstanbul, yeni önce, 3 tekrar), **oku1** (UTC, eski önce, 9 tekrar, yalnız okuma), **oku2** (UTC, yeni önce, 9 tekrar, yalnız okuma). Yanıt özeti (zaman alanları hariç karma) her okumada eski = yeni (AYNI).
| ölçüm (medyan ms, eski → yeni) | utc2 | ist | oku1 | oku2 | okuma |
|---|---|---|---|---|---|
| kilitsiz Cari Listesi | 467 → 511 | 554 → 686 | 585 → 506 | 561 → 598 | karışık (sıraya bağlı gürültü) |
| kilitsiz cari kartı | 95 → 105 | 135 → 153 | 141 → 109 | 157 → 127 | karışık |
| kilitsiz Açık Faturalar | 546 → 607 | 704 → 810 | 612 → 504 | 799 → 728 | karışık |
| kilitsiz Alacak Yaşlandırma | 1.432 → 1.349 | 1.562 → 1.789 | 1.628 → 1.597 | 1.906 → 1.645 | karışık |
| kilitli Cari Listesi | 1.314 → 1.175 | 1.334 → 1.412 | 1.439 → 1.320 | 1.323 → 1.464 | karışık |
| kilitli Açık Faturalar | 1.251 → 1.271 | 1.300 → 1.382 | 1.360 → 1.365 | 1.383 → 1.458 | **+0 … +6 % (dördünde de ≥)** |
| kilitli Alacak Yaşlandırma | 2.227 → 2.094 | 2.433 → 2.525 | 2.443 → 2.693 | 2.642 → 2.694 | +2 … +10 % (üçünde) |
| kilitli Genel Bakış | 110 → 116 | 152 → 158 | 116 → 124 | 129 → 183 | **+4 … +42 % (dördünde de ≥; 54 ms en çok)** |
| kilitli Genel Bakış ilk çağrı (kilit sonrası soğuk) | 2.706 → 2.412 | 2.862 → 3.051 | 2.564 → 3.929 | 2.832 → 3.741 | üçünde yeni yavaş (+0,2 … +1,4 sn) |
| cari silme reddi (g) devirsiz / devirli | 22 → 29 / 6 → 8 | 31 → 31 / 6 → 8 | 26 → 30 | 30 → 31 | +0 … +7 ms (arşiv başvurusu sayımı) |
| devir ön izleme 1 / 2 | 14.181 → 13.994 / 12.766 → 14.635 | 15.408 → 18.617 / 16.669 → 15.409 | — | — | karışık |
| kuru koşu / takas | 43.215 → 43.552 / 45.397 → 45.423 | 52.339 → 52.110 / 51.875 → 48.920 | — | — | aynı |
| Devri Yenile Bitir (d) | 61.252 → 66.805 | 73.261 → 71.593 | — | — | +9 % / −2 % (karışık) |
| devirli okumalar | hepsi yeni ≤ eski ya da ±10 ms | aynı | — | — | aynı |
Olay döngüsü en çok: yeni kod yeni bir uzun blok getirmiyor (kilitli ilk çağrılar iki kodda 9–11 sn — taban davranışı; Yenile Bitir 50 / 193 ms ve 241 / 196 ms).
**OKUMA**: kilitsiz okumalarda tutarlı fark YOK (sıra değişince yön değişiyor). Kilitli borç sırası okumalarında (Açık Faturalar, Alacak Yaşlandırma, Genel Bakış) KÜÇÜK ama dört koşuda da aynı yönde yavaşlama: +2 … +10 % (Genel Bakış bir koşuda +42 % = +54 ms); kilit konduktan sonraki İLK Genel Bakış üç koşuda +0,2 … +1,4 sn. Muhtemel kaynak (a): kilitli dosyada her satış iadesi için yazım anı denetimi (returnWrittenLocked) — DOĞRULANMADI (profil alınmadı). BM-HIZ-D1 / D2 ölçeğinde 'bu civarda' sayılabilir; karar ana oturumun / kullanıcının (§24 #5).
Ölçüm düzeni notları: ilk koşu (ilk/) KDV mahsubunu kilitli aylarda denediği için devir 'kdv-mahsup-yapilmamis' ile durdu (betik hatası — kilit kaldırılıp yeniden); ikinci koşuda Yenile yanıtı sarmallı okunmadı, eski kodun koşusu kesildi (yalnız kendi süreci), yeni kodunki Bitir'i ölçmedi — ikisi de ölçüme sayılmadı. Eski kodun etiketli ağacı (`git worktree add`, ~10 sn dosya yazımı) ikinci koşunun yeni kod kısmı sürerken açıldı — o koşu zaten sayılmadı.

## 16. KÂHİN / SÜRÜCÜ (taban 2b5262568 ↔ ben (sunucu kodu 79e266bd8), iki TZ; kanıt docs/kanit/2026-12-10/kta2-kahin/)
| koşu | TZ | taban | ben | taban ↔ ben |
|---|---|---|---|---|
| kâhin cari | UTC | 129 senaryo, 30.417 denetim, 0 fark (BULGU 0), 7 bilinen sınır, 611 yapım aşaması, 0 yakalanmayan mutasyon, 12 atlanan (2.4.5 kararı, --legacy) | AYNI sayılar | program çıktısı (258 dosya, zaman / kimlik hariç) **farksız** |
| kâhin cari | İst | aynı | aynı | **farksız** (258 dosya) |
| kâhin defter | UTC / İst | 187 denetim, 0 fark, 0 atlanan, 0 reddedilen, 0 yakalanmayan mutasyon | aynı | özet aynı |
| muhasebe sürücüsü (ETİKETLİ ağaçlar) | UTC | 10.742 test, 10.449 geçti, 77 kaldı, 216 atlandı; sınıflar AYNI 9.952 · U 497 · P 9 · K 47 · R 1 · SINIFLANMADI 8 · ÖLÇÜLEMEDİ 205 · SUSMA 11; 1 KOŞU HATASI (s165-b16-kdv-sirayla-mahsup — kâhin modelinde, Sırayla Mahsup Et sonraki sürümde) | birebir aynı sayılar | 193 fark dosyası (UUID / sıra normalleştirilerek) **içerik farkı 0** |
| muhasebe sürücüsü | İst | aynı | aynı | **içerik farkı 0** |
Sonuç: bu dalın değişiklikleri kâhinlerin / sürücünün hiçbir senaryosunda programın çıktısını değiştirmedi; 77 kalan ve KOŞU HATASI tabanda da aynı (bu dalın getirdiği değil). Kâhin senaryolarında d81 sınıfı (kilit sonradan konmuş, kilitsiz yazılmış iade), devirli cari silme ve Yenile denetimi YOK — kalıcı testlerle sınandı (§4); kâhin bakımına girdi (§30).
Koşu notu: ilk düzende (arşiv kopyaları, süre sınırı kilit beklemesini de sayıyordu) iki cari ve iki sürücü koşusu 900 sn sınırında kesildi (BELİRSİZ, sayılmadı), sürücünün 97 eski sürüm senaryosu etiket olmadığı için koşamadı; ikinci düzen (kahin2.sh: etiketli ağaçlar — taban için `git worktree add --detach`; sınır yalnız komutu sayar) yukarıdaki tabloyu verdi. İlk düzenin geçerli koşuları (cari taban UTC / ben İst, defter ×4) ikinci düzenle aynı sayıları verdi (ilk/).

## 17. KOMŞU tablosu (docs/kanit/2026-12-10/kta2-komsu/)
| parça | kapsam | TZ | dosya | test | geçti | kaldı |
|---|---|---|---|---|---|---|
| son-UTC-00..03 | borç 24 + devir 63 + mutabakat/güvenilirlik 10 + KTA-2 + tarayıcı 5 = 102 | UTC | 102 | 1.231 | 1.229 | 2 (t3hiz H1 + H3 — bu dalın lockMark sütunu → f2d51fc7a; sonra 4/4) |
| ek-UTC / ek-UTC-2 | tarama eki 5 + t3hiz | UTC | 6 | 59 | 59 | 0 (kilit4b3 ilk koşuda SIGKILL — bellek, BELİRSİZ; yeniden 9/9) |
| son-IST | borç + mutabakat/güvenilirlik + KTA-2 + ek 5 + t3hiz | İst | 43 | 431 | 431 | 0 |
| etiketli-UTC / -İst | arşivde atlanan eski sürüm describe'ları (cari-hareket-249, ebelge-244-gonderim-izi, kilit4b1-tablo, kta2-d81, kilit4b3, kilit4b4) | iki TZ | 6 | 176 | 176 | 0 |
| tarayici-son | beş tarayıcı, son ağaç (yeni e2e dahil) | UTC | 5 | 73 | 73 | 0 |
DERS 60 (bütün mutabakat ve güvenilirlik, iki TZ yeşil): banka-210-mutabakat-araci, guvenilirlik-221-ariza / bulgular / goc / rastgele / tatbikat, mutabakat-213, mutabakat-araci-uyari-250, mutabakat-cekirdek, mutabakat-yil-donumu.

## 18. GÖÇ
Yok.

## 19. KURU BİRLEŞİM (docs/kanit/2026-12-10/kta2-kuru/; HEAD c03daada6, uçlar 10.12 ~05:18 UTC)
| hedef | uç | sonuç | aynı dosya |
|---|---|---|---|
| claude/epic-thompson-w0lc2l | 6576db1ba | çakışmasız | — |
| origin/claude/ajan-252-ktb | 171c5ccf7 | çakışmasız | preflight.mjs (KTB kdvMahsupsuzIletisi — ayrı işlev) |
| origin/claude/ajan-252-ktapos | 5ea6d43b4 | çakışmasız | iletiler.mjs (KTA-POS POS_KISMI_NEDEN / pos-bekleyen-kismi — ayrı giriş) |
| origin/claude/ajan-252-ktaiade | 775370473 | çakışmasız | obligation-queue.mjs (KTA-IADE devirSide — ayrı işlev) |
Dört dalın BİRLİKTE birleşimi denenmedi (ana oturumda).

## 20. CI LİSTESİ
CI listesine eklenecek: `test/e2e/senaryo-kta2-ileti-252.mjs` (ci.yml'ye eklenmedi). Yeni birim testleri `test/*.test.mjs` deseniyle zaten koşar.

## 21. EKRAN GÖRÜNTÜLERİ (bakıldı)
- docs/kanit/2026-12-10/kta2-ekran/yeni-IST/01-devir-denetimi-tutmadi.png, yeni-UTC/01-… — Ön İzleme › Denetle, dört alanlı neden; teknik ad yok.
- …/yeni-IST/02-devirli-cari-sil-pasif.png, yeni-UTC/02-… — Cari kartı: Sil pasif, neden kutusu devrin cümlesi.
- …/taban-UTC/01-…, 02-devirli-cari-silinmez.png — taban: teknik adlar; cari silindi.
Görünüm: neden kutusu mevcut Sil-neden kutusunun aynı bileşeni (yeni denetim yok — ders 57 karşılaştırması gerekmedi).

## 22. EKRAN YÜRÜYÜŞÜ İÇİN (ana oturum)
1. Devirsiz dosya: cari S (SKF 900, KS 600 / 3 taksit, 10.12 nakit 300, SKF2 05.01 300), 10.01 SKF'ye 1 adet iade, SONRA Dönem Kilidi 31.12 → Cari kartı: Gecikmiş Borç 300,00; SKF2 açık 300,00; KS kartı Kalan 300 / Ödenen 300. (Kilit iadeden ÖNCE konursa: 0 / 0 / Kalan 600.)
2. Yıl Sonu Devri › Ön İzleme › Denetle (test kancası olmadan 'Denetim Tamam'); ileti cümlesi için senaryo-kta2-ileti-252 ekran görüntüsü.
3. Devirden sonra 2026'da hareketi olup bakiyesi 0 devreden cari → Cari kartı: Sil PASİF, neden '… 2026 yılında kaydı var …'; Pasife Al çalışır.
4. Devri Yenile → Bitir (değişiklik yapmadan) 'done'; açılışlar devirle aynı.

## 23. KULLANICIYA SORULMALI
1. **(a) 2.5.1'in Dönem Kilidi VARKEN yazdığı (işaretsiz) satış iadesi**: 2.5.1'in kendi sonucu SKF2 açık 300 / gecikmiş 300 / kart 600-300-300; bugünkü kural (S-KLDK-2 = A) SKF2 0 / gecikmiş 0 / kart 600-600-0. **A (öneri)**: bugünkü kural sürer (kilit varken yazılan iade kilit kuralına girer — 2.5.2'nin yazdığıyla aynı). **B**: 2.5.1 gibi (SKF2 300 açık). **C (uç durum)**: böyle kalsın — BİLİNEN SINIR. Bu dalda A'nın davranışı korundu. Yaygın programlar için doğrulanmış belge okunmadı (hafızadan dayanak yazılmadı).

## 24. BAŞ MİMAR KARARI GEREKİYOR
1. **(b) olgunun üretildiği yer**: 'mahsuptan sonra değişen ay' olgusu canlı satırların okunduğu `server/lib/devir/plan-reader.mjs`'te üretilmeli (KTA-POS'un dosyası). Öneri yaması `docs/kanit/2026-12-10/kta2-b/plan-reader-kdv.diff`; yamalı ölçümde bayat ve alış iadesi DURDURUR, önceki yıl UYARIR, temiz dosyada değişiklik yok (iki TZ). Yama olmadan (b)'nin tüketicisi etkisiz.
2. **(c) G1**: kök neden `server/lib/ledger-opening.mjs` oldRulePinnedPlans. Öneri yaması `docs/kanit/2026-12-10/kta2-c/g1-oneri.diff` (frozenInside — yalnız cari tarafı çağrıları; Ana Defter değişmez); kalıcı test önerisi `kta2-g1-252.test.mjs.txt` (öneride 7/7 iki TZ, tabanda 6/7). ledger-opening.mjs bu turda yazılmaz dosya.
3. **(e)-iv KTA-POS alanı**: F1'e BAĞLI ve K'de bekleyen POS tahsilatlı dosyada devir 'Devir Denetimi Tutmadı' ile duruyor — tabanda da. Muhtemel neden (DOĞRULANMADI): apply.mjs keepPosTrace'in yeni yılda tuttuğu POS izi arşive giden F1'e bağlı kalıyor. Yeniden üretim: docs/kanit/2026-12-10/kta2-e/ düzen iv.
4. **(d) iletinin yeri**: 'yenile-denetim' iletisi DEVIR_UYGULAMA_NEDENLERI kataloğuna kondu (routes/devir.mjs yazılmaz).
5. **Hız (§15)**: kilitli borç sırası okumalarında dört koşuda da aynı yönde +2 … +10 % (bir koşuda Genel Bakış +54 ms), kilit sonrası ilk Genel Bakış +0,2 … +1,4 sn; kilitsizde tutarlı fark yok. Kabul mü (BM-HIZ-D1 / D2 'bu civarda') yoksa hızlandırma mı — ana oturum / kullanıcı.

## 25. SONRAKİ SÜRÜME
- (a) alış iadesine yazım anı işareti (invoices.mjs — KTA-IADE alanı); şimdilik kilit geçmişinden okunuyor.

## 26. DOĞRULANMADI
- (e)-iv durmasının kök nedeni (§24 #3).
- Kilitli okumalardaki küçük yavaşlamanın kaynağı (§15; profil alınmadı).

## 27. DENENMEYEN
- Devirli caride YALNIZ taslak / iptal ≤K faturası olan cari (arşiv başvurusu yazılmaz → silinebilir; uç durum).
- Alış iadesinde işaretli yol (yalnız birim testi).
- Dört dalın birlikte birleşimi; Windows koşusu (ana oturum CI ile); tam npm test (ana oturum).
- (b) yamasız programda ekrandan KDV durdurması (olgu yok).

## 28. KILAVUZ önerisi
- 'Devir neden durdu?': 'Devir Denetimi Tutmadı' ve 'bu bir program hatasıdır' görürseniz Devir Raporu'nu (PDF) destek ekibine iletin; verileriniz değişmez.
- 'Devirden sonra cari silinmiyor': geçen yıl hareketi olan cari bakiyesi sıfırlansa da silinmez; Pasife Al kullanın.

## 29. SONRAKİ DEVİR TURUNA
- (b) plan-reader olgusu (BM #1'den sonra); (c) G1 öneri yaması (BM #2'den sonra) + kalıcı test; (e)-iv devir durması (KTA-POS).

## 30. KÂHİN BAKIMINA GİRDİ
- d81 sınıfı: kilit sonra konmuş, kilitsiz yazılmış iade → S-K4B3-2 = B (2.5.1 gibi).
- (g) devirli dosyada silme reddi (S-KTAH-2 = A); (d) Yenile denetimi (S-DKD2-1 = A); (b) mahsuptan sonra değişmiş ay (S-DKD2-2 = A).

## 31. Commit listesi (taban t252-kta2-taban 2b5262568 → yedek dalı ucu = bu raporun commit'i)
Kod / test: 3b1b39f6b (a) · a3781b829 (a eksik test) · f2d51fc7a (a komşu: t3hiz hakemi) · 2701e96ec (b) · 8646e9be1 + e604e7c0f (d) · ddaf2357b (b/d komşu) · a3af4c1a7 (e testi) · b4802475d (f) · 79e266bd8 (g) · acd214aaa (e2e).
Tasarım / rapor: 0514ace2e · 001ef07d6 · 3bc7cc82a · 6b6acf755 · c03daada6 · 2898e2593 · 7bd6b3ce7 · (son rapor commit'i).
Kanıt: 5edfc8b06 (a) · f73525311 (b) · 36b736b2d (c) · 03f4dcbeb (d) · 96213ec91 (f) · 0e5606646 (komşu UTC + kuru) · 4ce9b02a9 (mutant + komşu İst + etiketli) · 281d814db (ekran) · 0d59c1449 (hız) · 820598361 (kâhin / sürücü). (e) ve (g) kanıtı kod commit'lerinde (a3af4c1a7, c03daada6).
Temizlik: bütün kopyalar (taban arşivi, ben arşivi, öneri kopyası, etiketli taban ağacı — `git worktree remove`, geçici klasörler, ölçüm veri kopyaları, /dev/shm) tam yollarıyla silindi; not defterinde yalnız /root/destek-ortam/kta2 (betikler + ham çıktılar) kaldı.

## 32. Ana oturumun yeniden koşacağı komutlar
- `TZ=UTC node --test test/kta2-*.test.mjs` ve `TZ=Europe/Istanbul …` (ETİKETLİ ağaçta — v2.5.1 describe'ı için).
- `TZ=Europe/Istanbul node test/e2e/senaryo-kta2-ileti-252.mjs` (EKRAN_DIR=…).
- Eski kod kırmızısı: taban kopyasına yalnız yeni test dosyaları.
- Mutasyon: `python3 -I mutasyon.py <kök> <ad>` (kanıtta kta2-mut/).
- Hız: `bash calistir.sh <TZ> "<sıra>" <etiket>` (kanıtta kta2-hiz/).
