# 2.5.8 / TEKLİF 3 — siparişten fatura: bağ, kalan, kapora

Ad: `teklif-fatura` · Dal: `ajan-258-teklif-fatura` · Taban: teklif-sunucu, KART B, DEVİR-BELGE ve STOK-BANKA birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. Fatura yazma yoluna dokunur: PARA ÇEKİRDEĞİ kuralları geçerli. GÖÇ YOK (alan 71'de açıldı).
Okunacaklar: `docs/devir/2.5.8-TEKLIF-PLANI.md` kural 3–11, 15, 16 ve bölüm 4, 5, 7 · `plan-arastirma/teklif/harita-baglar.md` (tuzak T1–T5, T9, T11) · `harita-ekran.md` (fatura formu). Para yolu DEĞİŞMEZ: dönüşüm, bugünkü fatura formunu dolu açar.

## Sıra (her adım ayrı commit)
1. **Bağ satırda** (kural 4): fatura kalemi sipariş kalemini gösterir; taşınacak beş yer T4'te. Faturayı Düzenle taşır; Kopyala, Tekrarla, iade, toplu faturalama, gelen e-Fatura ve Excel TAŞIMAZ.
2. **Kalan denetimi yazma işleminin İÇİNDE** (kural 6): `orderRemaining` ile; fazla → "Siparişte kalan 4, siz 6 yazdınız" sorusu, "Yine de Kaydet" geçirir. İki kişi aynı kalanı aynı anda faturalarsa biri 409. Düzenle'de faturanın kendi miktarı sayılmaz. Taslak kalanı düşürmez, "Taslakta 4" yazar; ikinci taslakta aynı soru (kural 3b).
3. **Reddedilenler**, nedeni ve yoluyla: siparişe bağlı faturada cari değiştirme (T5) · Kapatıldı durumundaki siparişten fatura ("Yeniden Aç") · arşiv açılamadığı için kalan hesaplanamazken dönüşüm · Devri Yenile oturumunda siparişten fatura (kural 14).
4. **Ekran**: `HOF.invoices.fromOrder(id)` formu KALANLA dolu açar (cari, kalem, fiyat, iskonto, KDV, not, Sipariş No ve Tarihi); stoklu satır varsa mal satışı (4b); dövizlide kur boş, yanında "Siparişteki kur: 40,00" (8). "Kaydet ve Hemen Faturala" buraya bağlanır. Fatura kartında "Sipariş: SIP…" bağlantısı; fatura yazılınca, iptal edilince, silinince açık sipariş ekranı yenilenir (T11).
5. **Kapora** (kural 9, 10, 11): form "Bu carinin 5.000,00 TL avansı var; fatura kaydedilince kendiliğinden düşer, Peşin'e yeniden yazmayın" der. Taksitlenecek tutar = fatura toplamı − peşin / çek − avansın BU FATURAYA gerçekten yazılacak kısmı; bu kısım SUNUCUDA, bugünkü kapama sırasıyla hesaplanır, ekranda ikinci bir hesap yazılmaz.
   | Avans | Eski borç | Fatura, taksit | Kart |
   |---|---|---|---|
   | 5.000 | 0 | 30.000, 5 taksit | 5 × 5.000 |
   | 5.000 | 3.000 | 30.000, 5 taksit | 2.000 düşer: 5 × 5.600 |
   | 5.000 | 6.000 | 30.000, 5 taksit | düşmez: 5 × 6.000 |
   | 30.000 | 0 | 30.000, 5 taksit | taksit yok; form nedenini yazar |
   Kart Kalan'ı = borç, Gecikmiş 0 (deneme: `plan-arastirma/ana/kapora.mjs`, `kapora2.mjs`). Fatura düzenlenince, iptal edilip yeniden kesilince ve avans araya giren başka borca gidince sayı yine tutar.
   **"Önce Avansı Düş" kutusu** (S-258-51 = A): yalnız bu faturaya düşecek avans varsa ve taksit seçiliyse görünür. Siparişten gelen faturada işaretli, siparişsiz faturada işaretsiz gelir; ikisinde de değiştirilebilir. Yukarıdaki tablo kutu İŞARETLİYKEN geçerlidir; işaretsizken bugünkü yol bayt bayt aynıdır:
   | Kutu | Avans | Fatura, taksit | Kart |
   |---|---|---|---|
   | işaretsiz | 5.000 | 30.000, 5 taksit | 5 × 6.000; avans ilk taksitten düşer, ilk ay 1.000 kalır |
   | işaretsiz | 500 | 12.000, 12 taksit | 12 × 1.000; ilk ay 500 kalır |
   | işaretli | 500 | 12.000, 12 taksit | taksitlenen 11.500; toplamı kuruşu kuruşuna 11.500 |
   Kutunun durumu taslakta ve Faturayı Düzenle'de korunur (dokunmadan kaydet); düzenlemede kutuya dokunulmadıkça kart yeniden bölünmez. Alış faturasında ve taksitsiz faturada kutu yoktur.
6. **Geri alınan işler**: fatura iptal, silme, geri yükleme → kalan kendiliğinden doğru; iade kalanı AÇMAZ, iade iptali değiştirmez (kural 5). Reddedilmiş e-Fatura İptal Et'e kadar sayılır, sipariş kartı nedenini yazar.

## YANITLAR (ana oturum doldurdu)
- S-258-44 = A (öneri) · Kaporalı taksitli satış: Kapora önce düşsün, kalan 25.000 taksitlensin: 5 × 5.000.
- S-258-45 = A (öneri) · Eski borcu da olan müşterinin kaporası: Bugünkü gibi: para en eski borçtan başlasın. İsterseniz tahsilatı sonradan o faturaya bağlarsınız.
- S-258-51 = A (öneri; AYNEN "a şıkkı") · Siparişsiz satışta kapora: faturada "Önce Avansı Düş" kutusu; siparişten gelende işaretli, siparişsizde işaretsiz.

## Bitti ölçüsü
- Yeni testler: `test/siparis-fatura-258.test.mjs` (parça parça, düzenle, sil, iptal, geri yükle, iade, taslak, döviz, KDV dahil, iskonto; üç parçanın kuruş toplamı), `test/siparis-fatura-yaris-258.test.mjs` (iki kişi, çift tıklama, kopan bağlantı), `test/kapora-taksit-258.test.mjs` (yukarıdaki tablo, iki kod).
- İkiz üretecine sipariş yolları (`-iptal`, `-sil`, `-iade-iptal`, `-sil-geri`) ve karşılaştırmaya "kalan"; tohumlu rastgele sipariş dizisi (en az 3 × 1.000): hiçbir an faturalanan, onaylı fazla dışında siparişi aşmaz.
- DOKUNMADAN KAYDET: siparişe bağlı taslak ve kaydedilmiş fatura (bağ düşerse kırmızı).
- e2e `senaryo-siparis-fatura-258`: mobilyacı örneği uçtan uca (teklif → kabul → kapora → yarısı faturalanır → kalanı taksitli → iade), dört yere yazılır.
- Mutasyon en az dört: denetimi işlemin dışına al · bağı Düzenle'de düşür · taslağı say · avansı eski borca bakmadan düş.
- Kılavuz metni (HTML'e DOKUNULMAZ): `docs/devir/2.5.8-DEVAM/teklif-fatura/KILAVUZ.md` — siparişten fatura, kalan, "Önce Avansı Düş" kutusu; her biri iki üç cümle, günlük örnekle.
- `test/kapora-taksit-258.test.mjs` iki kutu tablosunu da taşır; kutusuz faturanın kartı v2.5.7'nin gerçek koduyla aynı çıkar.
- Siparişi olmayan dosyada fatura yanıtları ve çıktıları önce / sonra bayt bayt aynı.
- Komşular: bütün fatura, iade, taksitli fatura, e-Belge, ikiz, mutabakat, güvenilirlik testleri; e2e senaryo-215, senaryo-217, fatura senaryoları.
