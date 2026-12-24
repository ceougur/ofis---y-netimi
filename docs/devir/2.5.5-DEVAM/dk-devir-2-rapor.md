# dk-devir-2 — rapor
HÜKÜM: YÜKSEK YOK; ORTA bulgu VAR (3: C-1 gerileme, C-2 eksik düzeltme, D-1 yanlış cümle). Taban a3a095fce, önceki kod 84b0e6e35. Betik ve ham çıktı: dk-devir-2-betik/.

## Bulgular
**C-1 ORTA, GERİLEME (iddia C; karar S-DKDV-1 = B). Şart 3:** (1) dosya bir kez devredilmiş ve geçen yıl kârlı, (2) 2027'de 519'un BORÇ bakiyesi var (ör. unutulan eski tedarikçi borcu açılış olarak girildi), (3) müşavir onu Açılış Eşleştirme'de 590 Borç'a yazdı (ekran 519 borçken satırı Borç önerir, hof-acilis-eslestirme.js:62).
2026 kârı 100.000; 2027'de 590 B 5.000 / 519 A 5.000; 2027 kârı 80.000; ikinci devir. Önceki: 570.2026 100.000, 590 75.000. Yeni: 570.2026 95.000, 590 80.000. 31.12.2027 Bilançosu Dönem Net Kârı 75.000 → 80.000. Özkaynak toplamı iki kodda da doğru.
Aynı fişin ALACAK eşi yıla yazılıyor (85.000): iki yön iki ayrı kural. Neden: financial-statements.mjs priorResultsOf, `manual` sorgusu 'opening-match' fişinin her 590 borcunu geçmiş yıldan düşüyor.
**C-2 ORTA, eksik düzeltme (iddia C). Şart 4:** (1) devirli dosya, (2) aynı yıl 590'a ALACAK eşleştirme, (3) aynı yıl 590 → 570 virmanı AYRI fişte, (4) ikinci devir.
590 A 2.000 / 519 + 590 B 100.000 / 570 A 103.000: beklenen 570 103.000, 590 82.000. Yeni: 570 103.000, 570.2026 2.000, 590 80.000. Önceki: 570.2026 100.000, 590 −18.000. Neden: aynı sorgu yılın fişlerini NETLİYOR (GROUP BY yıl).
Öneri (ikisi için): fişler tek tek okunsun; yalnız 519 dışında karşı hesabı olan (570 / 580…) 590 borcu / 591 alacağı geçmiş yıldan düşülsün, karşısı yalnız 519 olan yılın olsun.
**D-1 ORTA (yalnız ipucu cümlesi, para etkisi yok; iddia D). Şart 2:** (1) kart 900, (2) 900 cari kartından kart seçilmeden tahsil edildi (Tahsil Edilen 900, Kalan 0, kartın kendi kalanı 900).
+ Tahsilat ipucu: "Kartın kalanı tahsilat dışında kapandı…" — kalan tahsilatla kapandı. Önceki cümle de yanlıştı ("kaydederken onay sorulur"; kayıt sormadan 200). Yeni cümlenin ikinci yarısı doğru (100 → bakiye −100).
hof-plans.js:500. Öneri: "Kartın kalanı bu karta yazılmayan tahsilat ya da alacakla kapandı; girilen tutar carinin avansı olur". API sayısı + kaynak satırıyla gösterildi, tarayıcıda açılmadı.
**D-2 DÜŞÜK:** makbuzda "Alacak Yaz ile kapanan" etiketi tutara boşluksuz bitişiyor; "İade / değersiz ile kapanan" tutarın üstüne biniyor (bu önceden de vardı). plan-report.mjs receiptPdf değer kolonu V = +84.

## Önceden de var olan (gerileme değil), SONRAKİ SÜRÜME — ama ilk ikisi için ana oturum karar versin
**S-1 (iddia B, B2 hücresi; 2.5.4 ile devredilmiş dosya = Ocak 2027'nin gerçek sınıfı). Şart 3:** (1) ilk devir 2.5.4 ile, (2) çek taksite sayılmış, (3) çek 2027'de karşılıksız.
Müşteri 3.000 borçlu, kart Kalan 2.000 ve taksit "ödendi" görünür; karttan 2.500 → 409. İkizde Kalan 3.000, tahsilat 200. Portföydeki çekte yayındaki 2.5.4 de aynı; ciro edilmiş çekte eskiden karşılıksız reddediliyordu (409), şimdi bu yanlış karta varıyor. Devri Yenile düzeltiyor. "Sadece Bakiye" seçeneğinde de var, orada Devri Yenile DÜZELTMİYOR.
**S-2 (iddia B). Şart 4:** taksite sayılmış çek + 2027'de karşılıksız + ikinci devir + tek seferde kendi kalanından çok tahsilat: kart Kalan 3.000, karttan 2.500 → 409 "kalan 2.000,00 TL". Çıkış: Fazlasını Avans Yaz ya da bölerek yazmak. Önceki kodda portföydeki çekte aynı.
**S-3 (iddia E). Şart 2:** eski sürümden bozuk veri + aynı caride iki bozuk Değersiz satırı: yazı "önce bu satırı silin" der; 600'ü sil → "önce 700'ü silin", 700'ü sil → "önce 600'ü silin" (ikisi 409): çıkmaz. Önceki kodda aynı. Aynı gün + aynı tutarlı iki satır tek satır görünür. Öneri: birden çok satırda da destek yolu yazılsın.

## İddialar
- A TUTTU: 12 alınan + 4 verilen Excel evrakı + 2 cariye işlenmiş (çek / senet, tahsilde, ciro, karşılıksız, tahsil edilmiş, ödenmiş); iki seçenek, geri al + yeniden devir, Devri Yenile, ikinci devir; ikizle bakiye ve mizan aynı, Mutabakat yeşil.
- B: bakiye, hesap ve carisiz / faturaya ödeme / geri al + yeniden / yeni yıl cirosu TUTTU; 2.5.5 ile devredilende taksit de TUTTU; 2.5.4 ile devredilende taksit TUTMADI (S-1), ikinci devirde sınır TUTMADI (S-2).
- C: C1, C2, zarar, ters kayıt, alacak hücreleri ve Aktif = Pasif TUTTU; "her satır doğru" ÇÜRÜDÜ (C-1, C-2).
- D: Toplam = parçalar beş makbuzda TUTTU (dört neden birden, kapalı kart dahil); satır yoksa çıkmıyor; sayfaya sığıyor; ipucu ÇÜRÜDÜ (D-1).
- E: tek satır ve çok cari yolu doğru (çok cari ana oturumun testinden); tek cari iki satır ÇÜRÜDÜ (S-3).
- T1: H23b, fişleri netleyen ve 519 karşılıklı borcu geçmiş yıldan düşen kodu geçirir; devir-evrak-255'te taksite sayılmış çek, ikinci devir ve 2.5.4 dosyası hücresi yok; ipucu cümlesinin testi yok.

## Karar çelişkisi
C-1 ile S-DKDV-1 = B, AYNEN: "Açılış Eşleştirme ile yıl içinde 590'a yazılan tutar YILIN kârının parçası". Başka çelişki bulunmadı; S74 = C (carisiz evrakın cirodan dönüşü) bilinen sınır, değişmedi.

## KULLANICIYA SORULMALI (defter kuralı, ders 43)
2027'de unuttuğunuz 5.000 TL'lik eski borcu girdiniz, müşaviriniz karşılığını 590 Dönem Net Kârı'ndan düştü. Yıl sonunda bu 5.000: A) 2027'nin kârından düşsün (75.000; bugüne kadarki karar, ÖNERİ) · B) 2026'nın kârından düşsün (95.000).

## DOĞRULANMADI
- Yok.
## DENENMEYEN
- Üçüncü devir (yalnız iki devir koşuldu); Devri Yenile oturumunda evrak düzeltmesi; silinen / Silinenler'den dönen evrak; Excel kartı ve devirli kartın kâğıdı; tarayıcı; TZ=UTC; hız ölçümü; "iki cari" hücresi (betiğim saat hatasıyla durdu).
