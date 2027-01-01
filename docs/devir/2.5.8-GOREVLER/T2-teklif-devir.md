# 2.5.8 / TEKLİF 4 — yıl sonu devri, yedek ve güncellemede teklif ile sipariş

Ad: `teklif-devir` · Dal: `ajan-258-teklif-devir` · Taban: teklif-fatura, DEVİR-BELGE, DEVİR-SAYI ve DEVİR-FATURA birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. Kural 14 ve 3 (`2.5.8-TEKLIF-PLANI.md`). GÖÇ YOK.

## İş
1. **Devir**: bütün teklif ve siparişler kendi numarasıyla iki dosyada da durur. 100 sandalyenin 60'ı Aralık'ta faturalandıysa yeni yılda kalan 40 (arşivden okunur). 31 Aralık / 1 Ocak sınırı, ikinci devir (iki arşiv), Aralık'ta tamamı faturalanan sipariş (Tamamlandı kalır), Aralık'ta kapatılan sipariş.
2. **Devri Yenile oturumu**: teklif / sipariş yazılmaz (hiçbir değişiklik: düzenleme, silme, geri yükleme, kabul, ret, Kalanı Kapat, Yeniden Aç dahil), siparişten fatura ve taslak yazılmaz, siparişli taslak faturaya çevrilmez; ileti nedeni ve yolu yazar. Oturumda Aralık faturası iptal edilirse ya da miktarı değişirse, uygulanınca yeni yılda kalan ona uyar. **Devri Geri Al**: sipariş ve bağ devirden önceki hâlinde.
3. **Arşiv yok ya da bozuk**: kalan "hesaplanamıyor", dönüşüm durur, liste açılır; arşiv yerine konunca kendiliğinden düzelir.
4. **Güncelleme ve yedek**: v2.5.7'nin ve bir önceki iki sürümün gerçek koduyla üretilmiş dosya açılır (eski arşivlerde sütun yok → 0 sayılır); 2.5.7 ile devredilmiş dosya; yedekten geri yükleme; Şirket Verisini Sıfırla sonrası iki tablo boş, numara 1'den.
5. Numara: yeni yılda `TKF2027000001`; eski yılın belgesi numarasını korur; silinen numara yeniden verilmez.
6. Devir Raporu ve ön denetim sipariş yüzünden DURMAZ; Devir Raporu'nun "ne geçti" satırında teklif ve sipariş sayısı yazar.
7. Siparişten kesilmiş faturanın kaporası (S-258-45 = A; kural 9 ve 11): kapora Aralık'ta, fatura Ocak'ta; fatura Aralık'ta, iadesi ya da iptali Ocak'ta → borç, taksitler, Gecikmiş ve kartlar devredilmemiş dosyadakiyle aynı. Bağımsız kontrol 13 hücrede aynı buldu; sizin rastgele diziniz de bu işlemleri içerir. Kaporayla ilgili ekran yazıları ana oturumdadır.

## Bitti ölçüsü
- `test/siparis-devir-258.test.mjs`: devirli = devirsiz (ikiz) her hücrede; `test/devir-d4b1-sinif`, `devir-d4a13-sifirla-kapsam` ve bütün `devir-*` yeşil; tohumlu rastgele dizi: sipariş + parça fatura + iptal + devir + Devri Yenile (en az 3 × 300).
- Kapanış iletileri ekrandan okunur (DEVİR NEDEN DURDU kuralı): iç kod ve İngilizce yok.
- Mutasyon en az üç: arşivi okuma · 31 Aralık yerine 1 Ocak · Devri Yenile oturumunda yazmaya izin ver.
