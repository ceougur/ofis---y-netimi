# Dar kontrol — mali tablolar paketinin HESAP yarısı (t255-zemin..1a52d95f9)

HÜKÜM: YÜKSEK YOK · ORTA bulgu VAR (2: B-1, B-2). Ayrıca kapsam dışı, fark öncesinde de var olan bir DEVİR hatası (K-1): ana oturum okumalı.
Betikler /root/destek-ortam/dk-tablo-hesap/betik, çıktılar aynı klasörün *.log dosyaları.

## B-1 (ORTA; T1'e ve kullanıcı kararı S-1 = A'ya aykırı) — Devredilmiş dosyada yeni yılın Bilanço'su geçen yılın kârını "Dönem Net Kârı"na katıyor
Adımlar: v2.5.4'ün gerçek koduyla iki şirketli zengin dosya → 2026 devri → yeni kodla aç → Raporlar › Bilanço 05.01.2027.
- Bilanço "Dönem Net Kârı (Zararı)": 6.797,89 TL. Aynı günün Gelir Tablosu "Dönem Net Kârı": 1.056,80 TL. Fark 5.741,09 TL = 2026'nın kârı (hesap 590). 01.01, 05.01 ve 31.12.2027'de, iki şirkette de aynı; bu kodla yapılan devirde ve Devri Yenile'den sonra da (6.780,89 ↔ 1.056,80).
- Ekranda kalemin altında yalnız "590 Dönem Net Kârı 5.741,09" yazıyor; bu yılın 1.056,80'i hiç yazılmıyor (kalemle aynı adlı hesaplanmış satır atlanıyor): altındaki satır kalemi vermiyor.
- Eski ↔ yeni: JSON ucunun tutarı eski kodda da 679789 (fark öncesinden kalma hesap). Bulgu saymamın nedeni: tabloyu kullanıcıya ilk kez bu fark gösteriyor, T1 bunu açıkça iddia ediyor ve karar başka söylüyor. Ocak 2027'deki ilk gerçek devirden sonra HER kullanıcı görür. Aktif = Pasif ve toplamlar doğru.
- Karar AYNEN (docs/2.5.1-IS-LISTESI.md:140, S-1, kullanıcı "önerini uygula"): "590 / 591 aynen açılır, yeni yıl Bilanço'sunda "Geçmiş Yıllar" altında ayrı satırda görünür, sonraki devirde önce 570 / 580'e aktarılır … 2027 Bilanço'su Geçmiş Yıllar 100.000 + Dönem Net Kârı 80.000".
- Yer: server/lib/financial-statements.mjs `shapeItem` V.F dalı (590 / 591 + hesaplanmış satır toplanıyor); server/routes/reports-mali.mjs `sideLines` `shown.ad === itemName`.
- Öneri: tablonun yılı kapanmamışken (`currentOpen`) 590 / 591'in açılıştan gelen bakiyesi "Geçmiş Yıllar" altında ayrı satır; V.F yalnız hesaplanmış satır. Yıl içinde 590'a yazılan açılış eşleştirme fişi (2.5.2 kararı) ayrıca düşünülmeli.
- Paketin testleri görmüyor: mali-tablo-arsiv-255 devirden sonraki Bilanço'da yalnız Aktif Toplamı'na bakıyor.

## B-2 (ORTA, dar sınıf; T3'e ve S-C6ON-1 = A "fişin tamamıyla"ya aykırı) — Kilitsiz dosyada Kural Farkı Düzeltme Fişi'nin ayrıntısı ertesi yılın Bilanço'sunda fişte olmayan hesap ve tutarla yazılıyor
Adımlar: v2.4.9'un gerçek verisi (fixtures/c6h-v249), 2026'da fiş, kilit eski sürümün yoluyla kalkmış → Bilanço 15.01.2027.
- stok sınıfı: fiş 600 / 600.90 / 610 / 610.90 satırlı; 31.12.2026 ayrıntısı doğru (−400, 400, 100, −100), 15.01.2027 ayrıntısı "671: −500,00 TL; 681: 500,00 TL" (fişte 671 / 681 yok).
- kasa sınıfı: 31.12.2026 "671: 1.000,00; 681: −1.000,00; 770: 300,00; 770.90: −300,00", 15.01.2027 "671: 700,00; 681: −700,00", 770 satırları yok.
- Eski kod: aynı günlerde neden hiç yazılmıyordu. Tablo tutarları ve yapılacak iş (Ters Kaydedin) doğru; ters kayıttan sonra neden iki yılda da kalkıyor.
- Yer: server/lib/financial-statements.mjs `unlockedCorrection` → `day: to` (eşleme yılı = tablonun yılı). Öneri: ayrıntıyı eşlemeden geçirmeden etkin fişlerin satırlarının tersinden yazmak.
- Sınıf dar: kilitsiz + etkin fiş yalnız eski sürümden kalabilir (yeni kod kilidi açtırmıyor).

## B-3 (DÜŞÜK; T7'nin "hiçbir yerde" sözüne aykırı) — Banka Raporları yetkisi kaldırılmış kullanıcı Büyük Defter'in Açıklama sütununda banka / POS adını görüyor
- "POS Gün Sonu · Gizli Mağaza POS" (102, 102.01, 108, 108.01), "Çek verildi · No V1 · Ziraat Bankası · Gizli Ziraat Hesabı" (103, 320). Seçici, alt başlık, Hesap hücresi, iki mali tablo temiz.
- DÜŞÜK olmasının nedeni: aynı kullanıcı aynı adları eski kodda da altı raporda görüyor (Yevmiye, Cari Hareketleri, Çek / Senet Portföyü ve Hareketleri, Banka ve POS Hareketleri, Defter Mutabakatı) — yeni bilgi açılmıyor. Yer: server/routes/reports-defter.mjs `satir.aciklama`. Hepsi birlikte sonraki sürümde.

## B-4 (DÜŞÜK) — "570.2025" alt hesabının adı yok
Devredilmiş dosyanın Bilanço'sunda satır "570.2025 | 570.2025", Büyük Defter seçicisinde bu hesap yok (server/lib/gl-names.mjs). Öneri: "2025 Yılı Kârı".

## K-1 (KAPSAM DIŞI, fark öncesinde de AYNI; etkisi büyük) — Bankaya tahsile verilmiş çek devredilmişse İKİNCİ yıl devri duruyor
2.5.4 ile devredilmiş dosyada (ve bu kodla devredilmişte) 31.12.2027 devri "Devir kopyaları hazırlanırken beklenmeyen bir sorun çıktı" ile duruyor. Günlük: `CHECK constraint failed: status IN ('portfolio', 'endorsed', …)`, server/lib/devir/apply.mjs:250 (pruneArchive).
Görülen neden: devir olayı tahsildeki çeke `to_status = 'bank'` yazıyor (veri tabanından okundu: C5 portfolio / bank); ikinci devrin budaması bunu çekin durumuna kopyalıyor. t255-zemin'de aynı sonuç. İlk kez Ocak 2028'de çıkar; ama 2.5.4 ile Ocak 2027'de yazılacak veride olur. Böyle çek olmayınca devrin bittiği DENENMEDİ.

## İddialar
- T1 ÇÜRÜTÜLDÜ (yalnız B-1). Geri kalan her sayı elle toplananla aynı: devredilmemiş 6 kilit durumunda (kilitsiz; 31.12.2025, 30.06.2026, 31.12.2026; geri 31.03.2026; kalktı) 7.896 karşılaştırma 0 fark; 2.5.4 ile devredilmiş 1.695'te 6 fark (hepsi B-1); Devri Yenile 680'de 3 (B-1); Devri Geri Al 231'de 0.
- T2 DOĞRU (29.02.2028, ay sonu, yarım ay, 01.01, 31.12.2026 ve 01.01.2027; iki yıla taşan aralık 400). PDF / Excel ucunda taşan aralık denenmedi (yanlış adres yazdım, 404).
- T3 ÇÜRÜTÜLDÜ (B-2). KDV: yıl içi biten ay yalnız bilgi, önceki yılın ayı neden, mahsuptan sonra değişen ay tutarıyla (Mart 620 → 820; Nisan 825 → 0), geç kayıt iptal edilince Mart kalkıyor, KDV ekranının işaretleriyle aynı. Açılış onayı günüyle doğru. Fişin dört hâli JSON ucunda, eski kodla yan yana.
- T4 DOĞRU (bütün ana ve alt hesaplar, 5 aralık, 7 carinin süzgeci taksit kartı bağıyla; bütün hesapların toplamı 0).
- T5 DOĞRU: aynı veride 770 karşılaştırma, 38 fark; hepsi üç raporun yeni TOPLAM'ı ile İşlem Geçmişi (betiğin kendi istekleri). Boş süzgeçli Yevmiye'nin yanıtı, PDF'i, Excel'i aynı.
- T6 DOĞRU (portföyde 99 süzgeç bileşimi, çek ve stok hareketlerinde 3 dönem; yön / tür karışmıyor).
- T7 KISMEN (B-3). Personel ve Avukat 18 uçta 403; 002'nin verisi izinsiz kullanıcıya 403. Yalnız 002'yi gören kullanıcının 001'e ulaşamadığı DENENMEDİ.
- T8 DOĞRU (iki şirket; Önceki boş + neden, Cari aynı, kapalı yıl 503; yenileme oturumu sürerken de).
- T9 DOĞRU (12 yazım yarışı 0 bayat; hesap hatasından sonra program çalışıyor; kapanışta istekler 503, canlı iş parçacığı 0, dosya taşındı).
- T10: `withoutAdded` / `eskiSurumle` tutar, satır, sıra saklamıyor; c6on-bulgu1'in yeni beklentisi S-C6ON-1 = A'ya uygun, ama yalnız fişin KENDİ yılını ölçüyor (B-2 kaçıyor). rapor-cikti-taban üç değişen raporu içermiyor (onlar rapor-toplam testinde). Paketin testlerini geçen yanlış kodlar: 590'ı kâra katan, `day: to` ile eşleyen, Açıklama'da ad yazan — üçü de bugünkü kod.

## Karar çelişkisi
S-1 = A (2.5.1) ↔ bugünkü Bilanço: ÇELİŞİYOR (B-1). S-C6ON-1 = A ↔ ertesi yıl ayrıntısı: ÇELİŞİYOR (B-2). S208, EK-2 soru 34, BM-C6ON-1 (7), UX24, Defter Türü: uygun. Baş mimar kararı "hesap → satır önceden HAZIRDI, değişmez" S-1'i uygulanmamış bırakıyor.

## KULLANICIYA SORULMALI
Yok: S-1 zaten yanıtlanmış. B-1 bu sürümde düzeltilmezse kullanıcıya söylenmeli.

## SONRAKİ SÜRÜME
B-3, B-4 · "KDV Mahsubu Güncel Değil" cümlesi sonraki ayların mahsubu varken önce onların geri alınacağını söylemiyor (KDV ekranı 409 ile açıkça söylüyor) · fişten sonra başlayan dönemin Gelir Tablosu'nda (Ağustos – Aralık) düzeltilmiş fark hâlâ neden (eski kodda da aynı).

## DOĞRULANMADI
Kilit ilk kez konurken, dondurma bitmeden, eski etkin fiş varsa cümle "Dönem Kilidi yokken" diyebilir (koddan okundu, üretilmedi).

## DENENMEYEN
İki kez devredilmiş dosyanın tabloları (K-1 engelledi; çek bankadan geri alınınca ön denetim iki nedenle durdurdu, nedenleri okunmadı) · 336.90 nedeni (verimde yoktu) · alt defter yüzünden hesaplanamayan kalan (yalnız koddan) · dondurma sürerken yalnız 1 okuma oldu (fark yok) · son "yeniden kilit" turu 298 sn sınırında kesildi (BELİRSİZ; aynı sıra kısa betikte yeşil) · ikinci saat dilimi, Windows, büyük veri · PDF / Excel içindeki sayılar.
