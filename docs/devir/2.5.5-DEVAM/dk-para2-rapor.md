YÜKSEK bulgu YOK; ORTA bulgu VAR (3: biri bu paketin getirdiği gerileme, ikisi önceden de var ama Y4 / Y5'e aykırı). Kapsam dışı ama ağır bir eski hata da çıktı (aşağıda E1).

Dar kontrol dk-para2 · inceleme ucu 84b0e6e35 · fark t255-birlesim-6..aaa74fe77 · betikler ve ham çıktılar /root/destek-ortam/dk-para2 (kos.sh ile koşulur).

## Bulgular

### B-1 (ORTA, GERİLEME — Y3, S-255-21'in sınırı, B1): müşavirin 590 → 570 aktarımı ikinci devirde bir kez daha yapılıyor
- Şartlar (3): (1) ilk devirden gelen 590 bakiyesi; (2) 2027'de Açılış Eşleştirme fişiyle 590 borç / 570 alacak yazılması (519'da bakiye kalmış olmalı: 519'u değiştirmeyen fişi program reddeder); (3) ikinci devir. Defter yanlış olduğu için uç durum elemesine girmez.
- Adımlar: 2026 kârı 100.000; devir; 01.03.2027 Açılış Eşleştirme 590 B 100.000, 570 A 105.000 (519 B 5.000); 2027 kârı 80.000; 05.01.2028 devri.
- 01.01.2028 açılışı ESKİ kod: 570 A 105.000, 590 A 80.000. YENİ kod: 570.2026 A 100.000 + 570 A 105.000 = 205.000 ve 590 B 20.000. Bilanço 31.01.2028: "Önceki Yıl Kârı — Dağıtılmamış (2027) -20.000". Özkaynak toplamı ve Aktif = Pasif doğru, Mutabakat yeşil: program uyarmıyor.
- Kısmi (40.000) ve zarar (591 → 580) eşleri de aynı biçimde yanlış (defter-aday.log ↔ defter-eski.log).
- Neden: server/lib/financial-statements.mjs `priorResultsOf`, payı yalnız type = 'manual' fişle azaltıyor. Programda 'manual' fiş yazan yol YOK (vouchers.post çağıranları: apply.mjs:795, ledger.mjs:1058, 1139; 2.5.2-IS-LISTESI.md:191 de "bugün yazan uç yok" diyor). Tek kullanıcı yolu 'opening-match'.
- En küçük düzeltme: aynı sorguda IN ('manual', 'opening-match'). Kendi kopyamda denendi: 570 A 105.000 / 590 A 80.000; kısmide 570.2026 A 60.000 / 570 A 45.000 / 590 A 80.000. H23 (590'a ALACAK) yönü etkilenmez (koddan okundu, H23 bu yamayla koşulmadı).
- KARAR ÇATIŞMASI: S-DKDV-1 = B ("Açılış Eşleştirme ile yıl içinde 590'a yazılan tutar YILIN kârının parçası") harfiyle uygulanınca bugünkü sonuç çıkıyor; baş mimar sınırı ("fişle 590 / 591'den 570 / 580'e aldığı tutar ikinci kez aktarılmaz") tersini söylüyor. Aşağıda soru var.

### B-2 (ORTA, önceden de var — Y4): 2027'nin Devri Yenile oturumunda 2026 faturasına fazla iade geçiyor
- Şartlar (4): 2026 faturası; 2028'de iadesi yazılmış; 2027 Devri Yenile; oturumda kalandan çok iade. Bakiye bozulduğu için elemeye girmez.
- Adımlar: 2026'da 3 Adet × 300; 2027'de iade 2; 2028'de iade 1; 2027 oturumunda iade 1 daha → 200, Bitir → tamam. Toplam iade 4 (faturada 3), cari -300,00. ESKİ kodda da aynı (y4.log, y4-eski.log).
- İlk yılın eşi (2026 faturası, 2026 oturumu) doğru duruyor: "iadelerin toplamı faturayı aşıyor".
- Neden: server/lib/devir/renew.mjs:434-444 `brokenReturns` yalnız yenilenen yılın faturalarına bakıyor (JOIN b.invoice_lines); daha eski yılın faturası arşivde olduğu için hiç denetlenmiyor.
- En küçük düzeltme: aynı denetime, kaynağı daha eski arşivde olan iadeleri de katmak (arşivdeki miktar − bütün yılların iadeleri < 0 ise aynı durma cümlesi).

### B-3 (ORTA, önceden de var, para-1'in bilinçli seçimi — Y5, Y2, B1, S-KD3-3 = a): ilk devri 2.5.4 ile yapılmış dosyada ikinci devir taksitin yerini değiştiriyor
- Şartlar (4): ilk devir 2.5.4 ile; carinin 2026'dan gelen açık borcu; en eski olmayan bir taksite yazılmış tahsilat; ikinci devir (arada Devri Yenile yapılmamış).
- Adımlar: 01.11.2026 fatura 500; 2.5.4 devri; 08.10.2027 kart 3 × 100 (ilki 01.02.2028); 13.12.2027'de 3. taksite 100. 30.12.2027: 100 · 100 · 0 (ikiz aynı). İkinci devirden sonra ikiz 100 · 100 · 0, devirli 0 · 100 · 100. 20.02.2028 Gecikmiş: ikiz 100, devirli 0. Bakiye aynı. t255-birlesim-6'da da aynı.
- Neden: history.mjs:587-588 geçmişsiz carinin geçmişini ikinci devirde de yazmıyor (devir_history boş). İlk devir bu kodla yapılırsa fark yok.
- Çıkış yolu denendi: 22.02.2027'de 2026'nın Devri Yenile'si yapılınca sonuç ikizle aynı. 30.04.2027'den sonra Yenile ikinci onay istiyor.
- 'Bilinenler'deki "yeniden üretilemedi" maddesinin akrabasıdır; tohumlu koşuda ayrıca Alacak Yaşlandırma'da 443 ↔ 546 gün farkı görüldü (tohum 31, küçültülemedi).

### B-4 (DÜŞÜK — Y1): ilk devir bir sınıfta bayt bayt aynı DEĞİL
- Şartlar (3): dosyada 2025 kayıtları var; 2025 tarihli Açılış Eşleştirme 590'a yazılmış; 2025 sonu devredilmemiş.
- 01.03.2025 590 A 10.000; 31.12.2026 devri. ESKİ: açılış 590 A 10.000, Bilanço "(2026)". YENİ: 570.2025 A 10.000, arşivde ek "Önceki Yıl Sonucu Fişi (2025)", Devir Raporu'nda yeni satırlar. Yeni sayı doğru yılı gösteriyor; toplam aynı. Düzeltme önermiyorum: iddia ve belge bu ayrığı yazmalı.

## E1 — KAPSAM DIŞI, ÖNCEDEN VAR, ama ilk devirde (Ocak 2027) herkesi etkiler
Tedarikçiye ciro edilmiş müşteri çeki devirden sonra karşılıksız çıkınca program kaydı REDDEDİYOR: 409 "İşlem geri alındı: kayıt defterler arasında sapma oluşturacaktı (101 Alınan Çekler: -810,00 TL fark) … yöneticinize bildirin."
- Şartlar (3, hepsi günlük iş): alınan çek; 31 Aralık'tan önce ciro; Ocak'ta karşılıksız. v2.5.4'ün GERÇEK kodunda, tek devirle üretildi (v254.mjs); devredilmemiş dosyada 200. t255-birlesim-6, aaa74fe77 ve 84b0e6e35'te de aynı.
- Sonuç: müşteri 90,00 borçlu görünüyor (olması gereken 900,00), tedarikçi 810,00 borçlu görünüyor (olması gereken 0).
- Olası neden (koddan okundu, düzeltme denenmedi): cheques.mjs:766 karşılıksızda cironun etkisini son 'endorse' olayından okuyor; devir olayları tek 'devir' olayına indiriyor ve effects_json '[]' yazıyor (apply.mjs:718), tedarikçi tarafı geri alınamıyor.
- Görev kuralı gereği bu paketin bulgusu sayılmadı; önemini ana oturum belirlesin.

## İddialar
- Y1: TUTMUYOR (yalnız B-4 sınıfı). İki veri takımı, toplam 10 şirket, 2025-02 → 2027-01: 27.248 + 25.821 değer / satır (bütün tablolar, arşiv, Devir Raporu, ön izleme, 9 rapor, Bilanço, Gelir Tablosu, mizan; bir kısmında Geri Al ve Devri Yenile). B-4 dışında rastgele kimlik ve zaman dışı fark 0. H27 / H28 ayrıca koşulmadı.
- Y2: ilk devri de bu kodla yapılmış dosyada TUTUYOR; istisna E1. 16 tohum (1, 2, 5, 6, 11-14, 21-25, 31-33) + 13 elle vaka; iade edilen taksitli kartın dağılımı bilinen sınır. H hücrelerinin tamamı tek tek koşulmadı (paketin testleri ana oturumda).
- Y3: B-1 dışında TUTUYOR. Elle 6 kâr / zarar dizisi üç devirle; ikizlerde Bilanço kalemleri aynı, Aktif = Pasif, Mutabakat yeşil. Büyük Defter = Mizan ayrıca koşulmadı (Mutabakat'ın kapsadığı kadar).
- Y4: B-2 dışında TUTUYOR. Kesim gününden sonra iptal, 3 Ocak iadesi, alıştan iade, Geri Al sonrası, Silinenler'den geri yükleme (belge iptal edilmiş döner) denendi. Arşiv ulaşılmazlığı (H10) koşulmadı.
- Y5: TUTMUYOR (B-3; 7 tohum: 3, 4, 7, 31-34 + elle vakalar). Devir her denemede bitti; bakiyeler aynı.
- Y6: TUTUYOR. Dört yazım yerinde zorlanan hata: devir durdu, dosya öncekiyle aynı, cümle Türkçe. On ayrı anda süreç öldürme: altısında dosya aynı ve yeniden devir bitti, dördünde devir zaten tamamlanmıştı; takas anının tam ortası yakalanmadı. Beklenmeyen hatanın cümlesi genel ("beklenmeyen bir sorun"), nedeni söylemiyor; bu pakette değişmedi.
- B1: iki satır da eksik: birincisi B-3 ve E1'de, ikincisi B-1'de doğru değil.
- T1: "(H23) Mahsup Fişi'yle 590'dan alınmış kâr" testi elle yazılmış tabloda, programın hiç üretmediği 'manual' fişle çalışıyor; B-1'deki yanlış kodu geçiriyor. Oturumda fazla iade (B-2) ve 2.5.4 dosyasında taksite özel tahsilat (B-3) hücresi yok. Mutasyon koşulmadı.
- Ekran / PDF / Excel: Açık Faturalar ekran görüntüsüne, Bilanço ve Devir Raporu PDF görüntüsüne bakıldı; Bilanço'nun ekranı metin olarak okundu (görüntüde Defter Türü penceresi üstteydi). Sayılar elle hesapla aynı, sayfa hatası 0.

## Karar çelişkisi
Bakılan: GECMIS-KARARLAR, 2.*-IS-LISTESI (590 / 591, S-DKDV-1, S-1), DEVIR-PLANI §11; öbür belgeler taranmadı ya da eşleşme vermedi. (1) S-DKDV-1 = B ↔ baş mimar sınırı (B-1). (2) GECMIS-KARARLAR.md:2051 "590/591 aynen açılır (570/580 mali müşavirde)": S-255-21 bunu ikinci devir için kaldırdı; B-4'te ilk devirde de uygulanıyor.

## KULLANICIYA SORULMALI
1. (B-1, defter kuralı) 2026 kârınız 100.000; müşaviriniz 2027'de bunu Açılış Eşleştirme ile Geçmiş Yıllar Kârları'na aldı. 2028'e geçerken: A) program yeniden aktarmasın, 2027 kârı 80.000 kendi satırında kalsın (ÖNERİ; eski sürüm de böyle sonuç veriyordu). B) bugünkü gibi: Geçmiş Yıllar 205.000, 2027 -20.000.
2. (B-3) 2.5.4 ile devredilmiş dosyada müşteri 3. taksiti önden ödemişse ikinci devirden sonra para 1. taksitte görünür: A) kılavuza "2026 için bir kez Devri Yenile yapın" yazılsın, BİLİNEN SINIR olsun (ÖNERİ; bakiye doğru, çıkış yolu denendi, en erken Ocak 2028). B) program geçmişi 2026 arşivinden kendisi kursun (para sırası çekirdeğine yeni kod).

## SONRAKİ SÜRÜME
Devri Yenile oturumunda aynı fatura iade aramasında iki kez listeleniyor (2026 oturumunda "3" ve "3"; eski kodda da).

## DOĞRULANMADI
Oturumdaki bu ikinci (arşiv) satır seçilerek miktarın aşılıp aşılamadığı. Tohum 31'deki 443 ↔ 546 gün farkının en küçük örneği.

## DENENMEYEN
H hücrelerinin tek tek koşusu; H10, H27, H28; büyük veri hızı; Windows; TZ=UTC; tam npm test ve paketin kendi testleri (ana oturumda).
