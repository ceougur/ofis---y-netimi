# D4 + D5 tasarım notunun çürütme okuması (d4-tasarim.md)

Kod: `/root/destek-ortam/ana-yk/son3`. HİÇBİR ŞEY KOŞULMADI; hükümler kod okumasıdır. TYK = server/lib/obligation-queue.mjs, KART = server/routes/plans.mjs, FORM = client/assets/hof-plans.js.

## 1. Düzeltilmesi gerekenler (önem sırasıyla)

1. **Önerilen avans ölçüsü yanlış: `Σ max(0, paid − ownPaid)` avans olmayan parayı avans sayar.**
   Kesim kaydı olan kilitli iade kart tahsilatından ÖNCE yazılır (TYK 1175–1207), kart tahsilatı kalan ilk taksite kayar (1c, TYK 1372–1384). Satırın `ownPaid`'i ise iadesiz `allocate`'ten gelir
   ve `withHeld` onu güncellemez (KART 314, 563: yalnız `ownRemaining`).
   Karşı örnek: kendi kart 3 × 300, kilitli iade 300 (1. taksit), sonra kart tahsilatı 100, sonra faturasız stok iadesi 50; avans YOK. 1. satır paid 0 / ownPaid 100; 2. satır paid 100 / ownPaid 0
   → toplam 100, `covered` 50 ile sınırlı → "Carinin avansı 50,00". Doğrusu avans 0, iade 50. Hücre 4 kart tahsilatı içermediği için bunu yakalamaz.
   Aday ölçü: net fark `totals.paid − totals.ownPaid` (örnekte 100 − 100 = 0). `nextAdv` (FORM 817) aynı kusuru bugün de taşıyor: cümle 2. taksit için "₺50,00 kadarı carinin avansıyla" der.
2. **"Cümle ayrımı yapıyor" yalnız avans ↔ iade için doğru; netleşmede cümle de 'avans' diyor.** FORM 819: `returned` yoksa neden KOŞULSUZ "carinin avansıyla". Alış faturası netleşmesinde (hücre 3) not düzelse bile
   cümle, D4-b (i) ile de liste etiketi "carinin avansıyla" der. Hücre 3 yalnız notu okursa bu geçer.
3. **D4-c kapsamı girdideki karardan dar.** D BM-253-DKG1D-R EK'i "taşıma bu iki alan (ownRemaining / ownNext) için de aynı kararı verir (tek kaynak)", "tyk-tur2b1'e kilitli iadeli kendi kart verisi eklenir" ve
   "zil / Vade Takip'te önerilen tutarın kırpılması aynı işte sınanır" diyor. Not üçüncüyü ve liste / cari özeti `ownRemaining`'ini 'ÖNERİ (kapsam dışı)'na koymuş; kilitli iadeli veri hiç yazılmamış.
4. **D4-c test boşluğu.** `view` (tyk-tur2b1-250, 69. satır) yalnız state / totals / next / items karşılaştırır. Alan `totals`'tan çıkınca 'yazım yanıtı = okuma' denetimi sınırı artık GÖRMEZ; `view`'a `collectLeft` eklenmeli.
   `formu` (g1-tahsilat-siniri-253, 149–157) formun formülünün elle KOPYASI: istemci değişse de o yeşil kalabilir.
5. **D5-(2) ön koşulu eksik.** `prepaidOf` "YALNIZ kart tahsilatı olan kart" değil: TYK 591 `advance > 0 || (trim > 0 && (payments.length || previous.has))`. Avansı ölçülen kartta kart tahsilatı OLMADAN da kırpma saklanır.
   Böyle bir hücre yok (kartın taşıdığı borcu kart gününden önceki tarihle kapatan bağsız tahsilat + sınıf iadesi).
6. **D5-(2) anlatımında bir halka yanlış.** "Sınırlı geçişte iade F'yi artık kapatmaz": BAĞ kapatmaz, ama kart 600 tükettiği için F'nin 300'ü açık kalır ve iade onu BAĞSIZ kapatır (sıra vadeye göre — TYK 364–365, `arrive`).
   Sonuç aynı, fakat F'nin VADESİNE bağlı: F vadesi 15.01'den sonraysa (ör. 31.01) iade önce 1. taksitin 200'ünü kapatır → 20.01 Gecikmiş 0 → hücre 10'un 20.01 denetimi eski kodda YEŞİL kalır (20.02 yine ayırır).
   Hücre 9–12 F'nin vadesini açıkça yazmalı (01.12).
7. **Komşu atlandı: şüpheli alacak defteri.** `runQueue`'yu `doubtfulBefore` da çağırır (TYK 1754) → server/lib/bank/doubtful.mjs 321. D5-(2) şüpheli payın kalem dağılımını değiştirebilir; 'bakiye ve Kasa değil' cümlesi 128 / 129'u
   söylemiyor. Not bu dosyayı `ownRemaining` okuyucusu diye OKUNMADI'ya yazmış; dosyada o alan geçmiyor.

## 2. Seçenek A'nın (boş ön ödemeyle başlama) sınaması

- Hücre 10 izi (kodla): iade bağı sınırı 900 − 900 = 0 (linkCap) → bağsız; tahsilat 1. taksite 100; kart 900 tüketir; kırpma 0 → kararlı; iade 1. taksite 200, 2. taksite 100. Beklenen sonuç çıkıyor.
- Hücre 15 / p1c K5: `keptSplits` 700'ün 600'ünü bağlar, 100'ü doğrudan fazla yapar (TYK 1362–1373) → 300 / 300, iade 3. taksite. Notun 'DOĞRULANMADI' dediği yol kodda karşılanıyor görünüyor; koşu yine şart.
- YAZILMAMIŞ RİSK: sınır daraltma döngüsü (TYK 673–686; `caps` yalnız AZALIR) yakınsama döngüsünden ÖNCE koşar. A ile o döngü ön ödemesiz durumu ölçer; avanslı kartta `advance` kapanışları henüz yokken
  sınır KALICI küçülebilir. İzlediğim basit düzende sonuç değişmiyor (taksitin Kalan'ı ayrıca sınırlıyor); genel zararı GÖSTERİLEMEDİ.
- Daha dar aday (ölçülmedi): `capped`'te yalnız `trim` sıfırlanır, `advance` korunur. S101 ölçümüne dokunmaz. Notun A / B'si arasında yok.

## 3. Kabul hücreleri

- 10–12: 'Beklenen' sütununda karar dayanağı yazılmamış. 'Tahsilat 1. taksite, iade kalana' yerleşimi kâhinin k42-02 M2 / k42-03 M5 / k43-02 A1 yerleşimiyle uyumlu; dayanak olarak o yazılmalı.
- 1: karar metni "not YALNIZ gerçek avans payını söyler". 'İade / değersiz 300,00' yazan not (Seçenek 1) karardan değil notun önerisinden; karara en yakın ve en küçük olan Seçenek 2. Seçenek 1 istenirse kullanıcıya gösterilmeli.
- 17: beklenen (Gecikmiş 300) programın bugünkü çıktısı; istemin yasakladığı kaynak ve 2B-S3 = A'nın tersi. Kabul hücresi değil, açıklamalı belge olmalı.
- 14: taksit taksit sayı yok; bu hâliyle ayırt edici değil.
- 6: sonuç notta yazılandan ağır: kayıt sayfasında 1. taksitin 'Tahsil Et'i açık kalır (hof-workspace 77–81), sunucu ise `own.ledger` ile 409 'installment-paid' verir (assertRoom). Hücreye bu düğme eklenmeli.
- 2, 3, 4, 5, 7, 8, 9, 11, 13, 15, 16: beklenende karar metnine aykırılık görmedim.

## 4. Çürütülemeyenler
D4-a not formülü ve üç pay; Tuzak 1–2; `collectLeft` iki yazan / iki okuyan; mobil, bulut, kâhin okumuyor; `forCase`'in `withHeld` çağırmaması; D5-(1) kayıt anı eşitliği; D5-(3) v2.5.2'de `trimCovers`'ın kuyruk açığından kesmesi;
devirli kartın `covers: false` oluşu; KS41-2 örneğinin (vadeler 01.02 / 01.03 / 01.04; gün 15.03) 'iade ilk taksite' sonucunu desteklemesi.

GÖSTERİLEMEDİ: geriye alınmış saat, geri yükleme ve devirde kayıt anı; toplu işlemde kart + iadenin aynı ana düşmesi; v2.5.2'de D5-(2)'nin sayısı.
