YÜKSEK / ORTA bulgu VAR (YÜKSEK 2: Y-1 gerileme, Y-2 dar şartlı)

Kod: afd22f5a7 (yeni) ↔ 9232e1cd3 (önceki, ayrı kopya). Betik: /root/destek-ortam/dk-iade-1/betik/ikiz.mjs (`kucuk` · `sabit` · `rastgele:<tohum>:<adet>`), çıktılar aynı klasörde. Bakiye eksi = biz borçluyuz.

## Y-1 — YÜKSEK, GERİLEME (H2; S-PG-3 ve S-255-39'a aykırı): iadeden sonra yapılan her ödeme ölçüde unutuluyor, geri verilmiş para ikinci ödemede yeniden borç sayılıyor
Şart (3): (1) satışın iadesi alınan paradan büyük (kısmi tahsilat ya da birden çok satış / iade); (2) iadeden sonra bir ödeme (kutulu ya da kutusuz); (3) ardından bir kutulu ödeme. Seyrek değil: her ay ödenen kira / maaş yeter.
- M6 (elle tablonun 3. hücresi, ikinci ay eklenmiş): satış 10.000 · Tahsilat 6.000 · tam iade · kutulu Ödeme 12.000 · bir kutulu Ödeme 12.000 daha.
  Önceki: gider 6.000, sonra 12.000; bakiye 0. YENİ: gider 6.000, sonra 8.000; bakiye +4.000 (cari bize 4.000 borçlu görünür, 4.000 gider eksik).
- M7 (4. hücre, iki kez 20.000): ikinci gider önceki 20.000 / bakiye 0; YENİ 13.000 / +7.000.
- G1 (arada KUTUSUZ ödeme): satış 10.000 · Tahsilat 6.000 · tam iade · kutusuz Ödeme 4.000 (borcumuz 2.000) · kutulu Ödeme 12.000. Önceki: açık borç 2.000, gider 10.000, bakiye 0. YENİ: açık borç 6.000 (toplam borcumuzdan fazla), gider 6.000, bakiye +4.000.
Devirli ve devirsiz dosyada, 2028'de ve Devri Yenile'den sonra aynı. Mutabakat Testi yeşil kalır: hata hiçbir denetimde görünmez.
Yer: server/lib/obligation-queue.mjs:620 — `own` yalnız ölçüm satırında dolu; önceki kod `idle`'ı HER ödemenin payıyla azaltıyordu, yeni kod azaltmıyor.
Öneri (kopyada sınandı): iade borcu döngüden önce bir kez hesaplanır (`owed` = iadeler eskiden yeniye, her birine kendi gününe kadar alınmış boş para, en çok cap kadar); döngüde ölçüm satırı en çok `owed` alır, HER ödemenin payı `owed`'dan düşülür. Tam yama: /root/destek-ortam/dk-iade-1/oneri.patch.
Yalnız `own`'ı her ödemede doldurmak YETMEZ (iki iadeli I1'de ikinci ödeme yine yanlış). Yama yalnız ölçümü değiştirir; kutusuz dağıtım aynı kalır.

## Y-2 — YÜKSEK (gider tutarı; dar şart) (H3 "baştan = sonradan"): devredilmiş dosyada iki yol artık farklı gider yazar
Şart (4): (1) devredilmiş dosya; (2) geçen yıldan hem alınan para hem açık alış; (3) Ocak'ta kutusuz bir ödeme (ya da satış / iade); (4) kutunun SONRADAN işaretlenmesi. Rastgele 220 devirli caride 6.
- M3: 02.11 Tahsilat 9.000 · 15.11 alış 2.000 · devir · 10.01 kutusuz Ödeme 1.000 · 20.01 Ödeme 7.000.
  Devredilmemiş: gider 5.000, bakiye -8.000 (iki yol, iki kod). Devirli önceki kod: iki yol da 6.000 / -9.000. Devirli YENİ: baştan 5.000 / -8.000 (doğru), sonradan 6.000 / -9.000.
Sonradan yolunun sayısı önceki kodla aynı; yeni olan iki yolun ayrışması. Yalnız farkın dışı sayılırsa SONRAKİ SÜRÜME gider, ama defterdeki gider yanlıştır.
Yer: server/lib/expense-payment.mjs:79 geçmişi hep açar (`history: "all"`), :92 markableOf → accountInput "needed" okur. Öneri: markableOf da `history: "all"` ile okusun (aynı yamada).
Yama ikisini de kapatır: 25 sabit hücre + 240 rastgele cari (tohum 2, 4, 5), iki dosyada: açık + alınan ≠ bakiye 0, baştan ≠ sonradan 0, cümle ≠ kayıt 0, devirli ≠ devirsiz 0 (Açık Faturalar satırı dışında; bilinen sınır). Kalan 2 / 240 (R4-45, R5-60): ilk ödemeden sonra 1.000 açık borç kalıyor; ikisinde de aynı gün iade + satış ya da önceki yılın alıştan iadesi var, incelenmedi.

## D-1 — DÜŞÜK (H7): uzun ad '…' konmadan kesiliyor
Şart (2): kapanan tutarı olan kart + 3 satıra sığmayan ad. Büyük harfli 100 – 160 harflik unvan 78. harfte ("… LOJİSTİK HİZMETLERİ"), küçük harfli 120 – 160 harflik 109. harfte işaretsiz biter; okuyan eksik olduğunu anlamaz. Önceki kodda da vardı (43 / 67. harfte), fark iyileştirdi ama iddia tutmuyor.
Yer: server/lib/plan-report.mjs:202-203 (`slice` kalanı atar, `fit` yalnız sığan satırı görür). Öneri: son satıra kalan metnin tamamı verilsin, `fit` '…' koysun.

## İddialar
- H1 TUTUYOR: 85 cari × 2 dosya; bakiye, cari kartı, taksit, Cari Listesi, Açık Faturalar, yaşlandırma ve taksit raporları önceki kodla aynı (2 caride yalnız aynı günlü iki faturanın sırası farklı: rastgele kimlik; yama ↔ yeni koşusunda da oynar). Kodda da farkın iki parçası yalnız ölçüm satırında çalışır. Vade Takip ekranı ayrıca okunmadı.
- H2 TUTMUYOR (Y-1). Sonradan alınan paranın sayılmaması ve tek paranın iki iadeye sayılmaması İLK ödemede doğru.
- H3 devirli = devirsiz: ölçü, baştan yolu, taksitli kart, Devri Yenile ve 2028'de 25 / 25 hücrede aynı; sonradan yolu TUTMUYOR (Y-2). 'Sadece Bakiyeyi Aktar'da geçmiş yoktur: alacaklı bakiyenin tamamı alınan para sayılır, hücre 5'te gider 12.000 ve bakiye -10.000 kalır (iki yolda da).
- H4 TUTUYOR: ilk ödemede cümle = kayıt, bütün koşularda (yanlış ölçüyü de aynen söyler: G1'de formda 6.000 açık borç yazar). Sayı API'den okundu.
- H5 TUTUYOR: 2.400 hareketli devirli caride ön okuma 262 ms ilk, sonra 37 – 77 ms (önceki 108 ms, sonra 3 – 13 ms); 1 saniyenin altında. Makine yükü ~4, kesin ölçüm değil.
- H6 TUTUYOR: bütün koşularda Mutabakat Testi yeşil, Mizan farkı 0 (Y-1'i yakalamaz).
- H7 KISMEN: 90 makbuzda üst üste binme 0, tek sayfa, imza satırı var, en alt yazı 553 / 595; kapananı olmayan 30 makbuz yazı yazı aynı; '…' eksik (D-1).
- T1 DİŞ EKSİK: 15 ve 18 tek ödeme yapar; 17'nin ikinci ödemesi yalnız iade borcu 0 olan hücrede → "önceki ödemeyi unutan" kod (bugünkü) üçünü de geçer. 18'in sonradan yolu Ocak'ta kutusuz hareket içermez → Y-2'yi geçirir. Uzun ad testi 3 satıra sığan tek adı dener → işaretsiz kesen kodu geçirir. Eklenecek: M6, M7, G1, I1 (iki iade), M3.

## İşleyiş süzgeci
Y-1 aylık kira / maaş ödemesini bozar: gider eksik yazılır, kişi bize borçlu görünür, Vade Takip'te olmayan bir alacak çıkar. Farkın amacı (sonradan alınan paranın gider sayılması) günlük işi bozmuyor.
## Karar çelişkisi
Aranan: GECMIS-KARARLAR, 2.*-IS-LISTESI, BANKA-MODULU-PLAN, C7B. Aykırı eski karar bulunmadı. Bağsız paranın dağıtım sırası (docs/2.4.6-IS-LISTESI.md:60, önce açık iadeler, artanı kapatıcı iadenin geri ödemesi) farkta da öneride de değişmiyor.
## KULLANICIYA SORULMALI
Yok; beklenen sayılar var olan kararlardan çıkıyor (S-PG-3, S-255-39).
## SONRAKİ SÜRÜME
Kapananı olmayan makbuzda da ad işaretsiz kesiliyor (67 – 78. harf; önceki kodla aynı).
## DOĞRULANMADI
R4-45 ve R5-60'ta kalan 1.000'in doğru olup olmadığı.
## DENENMEYEN
Ekran (tarayıcı); v2.5.4'ün gerçek koduyla devredilmiş dosya; alıştan iadenin taksitli hâli; dövizli / çekli hücre; öneri yamasıyla komşu testler ve tam `npm test`; hız ölçümü kilitli koşulda. Süren koşu yok.
