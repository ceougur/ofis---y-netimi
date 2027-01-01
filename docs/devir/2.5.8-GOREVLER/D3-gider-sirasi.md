# 2.5.8 / GİDER ÖDEMESİ SIRASI (ET-12) — önce çözüm, sonra kod

Ad: `gider-sirasi` · Dal: `ajan-258-gider-sirasi` · Taban: **e913e63f7** (`claude/ajan-258-iki-yonlu-iade-2`). Önce `ORTAK-KOD.md` okunur. PARA ÇEKİRDEĞİ. GÖÇ YOK.
Kullanıcı kararı S-258-35 = A: hangi sırayla işaretlenirse işaretlensin aynı sonuç çıksın; **çözüm yazılmadan önce kullanıcıya gösterilir.** Bu yüzden iki aşama:

## Aşama 1 (bu görev): YALNIZ inceleme, ürün kodu commit edilmez
1. Üç örneği yeniden üretin (`plan-arastirma/ana/gider-uc.mjs`): ters sırada işaretlenen iki ödeme (−10.000 / −6.000) · ödenmiş borcun tarihi ileri alınınca (−50.000 / −42.000) · alış 10.000, tahsilat 16.000, aynı gün satış 7.000 (Gecikmiş 3.000).
2. Kural S-255-37 = A (2.5.5-IS-LISTESI.md:385): alınmış, geri verilmemiş para Gider Ödemesi'nde açık borç sayılmaz; alış, Alacak Yaz, açılış ve iade borcu eskisi gibi önce kapanır. Bu kural DEĞİŞMEZ; yalnız sıra bağımsızlığı aranır.
3. En çok iki yol, deneme kopyasında: her yol için tohumlu rastgele dizi (en az 3 × 1.000), düzelen ve BOZULAN ayrı; işaret sırası karıştırılır, aynı sonuç beklenir. Bozulan 0 olmayan yol önerilmez.
4. Eski dosyada güncellemeyle değişecek sayılar: kaç kişi, hangi alan, örnek (2.5.7'nin gerçek verisiyle).
5. Gider Ödemesi penceresinde artık uyarı yazısı var (S-258-15 = A; `gider-fatura-uyari-258`): o yalnız yazıdır, sayıyı değiştirmez; yolunuz onu da doğru bırakmalı.
KAPALI: 1.4 (iadeli müşterinin kalan sapmaları; kullanıcı istisna saydı) ve S-257-6a / 6b.

## Bugünkü durum (ana oturum ölçtü, 01.01.2027 22.43 TSİ)
- Taban, ortak ağaca (`claude/ajan-258-kurtarma-birlesim`, 18372c489) ek olarak borç sırasının bir düzeltmesini içerir: hem alınan hem satılan kişide satışı önce kişinin kendi verdiği para kapatır. Bu düzeltme kullanıcının yanıtını bekliyor (S-258-122); SİZİN İŞİNİZ DEĞİL, dokunulmaz. Yolunuz iki kodda da (taban ve 18372c489) sıradan bağımsız olmalı; sonuçlar iki kod için ayrı yazılır.
- Üç örnek, 2.5.7 = ortak ağaç → taban: eskiden yeniye işaretlenince bakiye −10.000 → −10.000 · yeniden eskiye −6.000 → −6.000 · borcun tarihi değişmeyince −50.000 → −50.000 · sonraya alınınca −42.000 → −42.000 · aynı gün satış: bakiye −10.000, Gecikmiş 3.000 → bakiye −3.000, Gecikmiş 0.
- Gider Ödemesi'nin borca giden payı YAZILIRKEN ölçülüp saklanır (`server/lib/expense-payment.mjs`: `payableAt`, `markableOf`, `writePair`, `mark`); eski kayıt kendiliğinden değişmez.
- Kıyasın doğrusu: aynı ödemeler işaretli olarak tarih sırasıyla baştan girilseydi çıkacak sonuç (iki yol yan yana, ders 63).
- Rastgele dizinin karışımı: satış, alış, Alacak Yaz, açılış, alınan para, çekle ödeme, işaretli ve işaretsiz ödeme; işareti sonradan koyma ve kaldırma (karışık sırada); ödemenin ve borcun tutarını / tarihini düzeltme; ödemeyi ve borcu silme, Silinenler'den geri yükleme; alış iadesi; Karşılığını Yaz; Kapatılacak Fatura; Dönem Kilidi'nden sonra işaretleme.
- Bağımsız modelin gider senaryoları (`test/bagimsiz/cari/senaryolar/gp01 … gp09`) iki kodda da modelle aynı (819 denetim, fark 0); deneme kopyanızda da öyle kalmalı: `KAHIN_PROGRAM_KOKU=<kopya> node test/bagimsiz/cari/kos.mjs <senaryo.json> --mutasyonsuz --cikti <kendi klasörünüz>`.
- Raporda ayrıca: bir kişinin ödemesi işaretlenince başka hangi kayıtların tutarı değişir, kullanıcı bunu nerede görür (kaydetmeden önce bir cümle gerekir mi), kilitli dönemdeki ya da devredilmiş ödemede ne olur.

## Çıktı
`docs/devir/2.5.8-DEVAM/gider-sirasi/RAPOR.md`: günlük örnekle "bugün / olacak" tablosu, seçilen yol, bozulan sayısı, bedeli. Ana oturum kullanıcıya gösterir; onaydan sonra Aşama 2 ayrı görevle yazılır. Tutan yol yoksa bu yazılır, zorlanmaz.

## YANITLAR (ana oturum doldurdu)
- S-258-35 = A (öneri) · Size para vermiş kişiye Gider Ödemesi: İkinci adımda düzelsin: hangi sırayla işaretlerseniz işaretleyin aynı sonuç çıksın. Çözümünü yazmadan önce size gösteririm.

