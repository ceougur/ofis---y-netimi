<!-- dk-tablo-hesap ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T07:08:05 UTC) -->

HÜKÜM: YÜKSEK YOK. ORTA VAR (B-1, B-2). Ayrıca kapsam dışında, fark öncesinden kalma bir DEVİR hatası buldum (K-1); lütfen okuyun.

**B-1 (ORTA; T1'e ve kullanıcı kararı S-1 = A'ya aykırı).** Devredilmiş dosyada yeni yılın Bilanço'su geçen yılın kârını "Dönem Net Kârı"na katıyor.
- Üretim: 2.5.4'ün gerçek koduyla 2026 devri yapıldı, yeni kodla Bilanço 05.01.2027 açıldı. Bilanço 6.797,89, Gelir Tablosu 1.056,80 diyor. Fark 5.741,09, yani 2026'nın kârı (590).
- İki şirkette, bu kodla yapılan devirde ve Devri Yenile'den sonra da aynı. Kalemin altında yalnız 590 satırı görünüyor, bu yılın tutarı hiç yazılmıyor. Aktif = Pasif doğru.
- Karar AYNEN (docs/2.5.1-IS-LISTESI.md:140): "yeni yıl Bilanço'sunda "Geçmiş Yıllar" altında ayrı satırda görünür".
- Eski kodun JSON ucu da aynı tutarı veriyor. Yine de bulgu sayıyorum: tablo kullanıcıya ilk kez bu farkla görünüyor ve Ocak 2027 devrinden sonra kârı ya da zararı olan her şirkette çıkar.
- Yer: financial-statements.mjs:848, reports-mali.mjs:233. Öneri: 590 / 591'in açılıştan gelen bakiyesi "Geçmiş Yıllar" altında ayrı satır olsun.

**B-2 (ORTA, dar sınıf; T3'e ve S-C6ON-1 = A'ya aykırı).** Kilitsiz dosyada duran Kural Farkı Düzeltme Fişi'nin ayrıntısı ertesi yılın Bilanço'sunda yanlış.
- Fiş 600 / 610 satırlı. 31.12.2026'da ayrıntı doğru; 15.01.2027'de "671: −500; 681: 500" yazıyor, bu hesaplar fişte yok.
- Eski kod bu durumda neden yazmıyordu. Tablo tutarları ve "Ters Kaydedin" yönlendirmesi doğru. Durum yalnız eski sürümden kalan veride olabilir.
- Yer: financial-statements.mjs:417 (`day: to`). Öneri: ayrıntı fiş satırlarının tersinden yazılsın.

**B-3 (DÜŞÜK, T7).** Banka Raporları yetkisi olmayan kullanıcı Büyük Defter'in Açıklama sütununda banka / POS adını görüyor (reports-defter.mjs:117). Aynı adları eski kodda da altı raporda görüyor.
**B-4 (DÜŞÜK).** "570.2025" alt hesabının adı yok, hesap seçicisinde de çıkmıyor.

**K-1 (KAPSAM DIŞI; t255-zemin'de de aynı).** Tahsildeki çeki olan devredilmiş dosyada ikinci yıl devri (31.12.2027) "beklenmeyen bir sorun" ile duruyor.
- Günlük: `CHECK constraint failed: status IN (…)`, devir/apply.mjs:250. Görülen neden: devir olayı bankadaki çeke `to_status = 'bank'` yazıyor, ikinci devrin budaması bunu çekin durumuna kopyalıyor.
- İlk kez Ocak 2028'de çıkar, ama veri Ocak 2027 devrinde yazılır. Böyle çek olmayınca devrin bittiği denenmedi.

**İddialar**
- T1 ÇÜRÜTÜLDÜ, yalnız B-1. Devredilmemiş dosyada 6 kilit durumunda 7.896 karşılaştırma, 0 fark. 2.5.4 devrinde 1.695'te 6 fark, hepsi B-1. Devri Geri Al'da 231'de 0.
- T2, T4, T5, T6, T8, T9 DOĞRU. T5'te 770 karşılaştırmanın 38'i farklı: beklenen TOPLAM satırları ve betiğimin İşlem Geçmişi kayıtları.
- T3 ÇÜRÜTÜLDÜ (B-2); KDV ve açılış onayı nedenleri doğru. T7 KISMEN (B-3).
- T10: `withoutAdded` / `eskiSurumle` tutar saklamıyor; c6on-bulgu1'in yeni beklentisi karara uygun. Ama paketin testleri B-1'i ve B-2'yi yakalamıyor.

**Karar çelişkisi:** S-1 = A ile B-1, S-C6ON-1 = A ile B-2 çelişiyor. Öbür kararlarda çelişki görmedim.
**KULLANICIYA SORULMALI:** yok, S-1 yanıtlanmış. B-1 düzeltilmezse kullanıcıya söylenmeli.
**SONRAKİ SÜRÜME:** B-3, B-4; "KDV Mahsubu Güncel Değil" cümlesi sonraki ayların mahsubunun önce geri alınacağını söylemiyor; fişten sonraki dönemin Gelir Tablosu'nda düzeltilmiş fark hâlâ neden (eskiden de aynı).
**DOĞRULANMADI:** kilit ilk konup dondurma sürerken etkin fiş varsa "Dönem Kilidi yokken" cümlesi çıkabilir; yalnız koddan okudum.

**DENENMEYEN**
- İki kez devredilmiş dosyanın tabloları (K-1 engelledi), 336.90 nedeni, alt defter yüzünden hesaplanamayan kalan.
- Yalnız 002'yi gören kullanıcının 001'e erişimi (tersi 403), iki yıla taşan aralığın PDF / Excel ucu, PDF / Excel içindeki sayılar.
- İkinci saat dilimi, Windows, büyük veri. Dondurma sürerken yalnız 1 okuma yapılabildi.
- "Yeniden kilit" turu 298 sn sınırında kesildi: BELİRSİZ. Aynı sıra kısa betikte farksız.

Rapor: /home/user/ofis---y-netimi/.claude/worktrees/agent-a55da884421807389/docs/devir/2.5.5-DEVAM/dk-tablo-hesap-rapor.md. Betikler ve günlükler: /root/destek-ortam/dk-tablo-hesap. Yedek dalının ucu: claude/ajan-255-dk-tablo-hesap = 6de25e65f. Süren koşum yok. Disk boş 8,5 GB.
