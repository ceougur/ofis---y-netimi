# 2.5.8 / teklif-okuma — planın bağımsız okuması
Taban 5e0fc9d3e. Ürün koduna dokunulmadı. Betik ve çıktılar: `/tmp/claude-0/s/464153500745/scratchpad/kod258/teklif-okuma/` (kurus, avans, duzenle, arsiv, kart25; `.mjs` + `.txt`). INV = `server/routes/invoices.mjs`, ACC = `server/routes/accounts.mjs`.

## SONUÇ
Planın omurgası (satırda bağ, saklanmayan kalan, para yazmayan teklif / sipariş) çürütülemedi. Kod yazılmadan önce **5 kural eksik** (kullanıcıya sorulacak) ve **8 cümle düzeltilecek**. Hiçbiri ilk dalganın (sunucu, ekran) başlamasını durdurmaz; C1, C5, C6 ve C7 T1'e değer, öbürleri T2 başlamadan kapanmalı.

## A. KURAL İSTEYENLER (kullanıcıya)
**A1 · Parçaların toplamı siparişi tutmuyor (para, kuruş).** Kural 2 "kuruş farkı çıkmaz" diyor; yalnız sipariş TEK faturada kesilirse doğru. Koşuldu: 10 × 33,33, %7 iskonto, KDV %20 → sipariş 371,96; 3 + 3 + 4 adet = 111,59 + 111,59 + 148,79 = **371,97**. Rastgele 20.000 siparişin 13.257'sinde fark var, en çok 7 kuruş. Neden: her satır ayrı yuvarlanır (`server/lib/invoice-math.mjs:190`).
- A (ÖNERİ): Her fatura bugünkü gibi kendi hesabıyla kesilir; fark düzeltilmez, kılavuza yazılır.
- B: Son parçada program farkı kapatır (birim fiyat siparişten ayrılır).
- C: Uç nokta, böyle kalsın (A ile aynı davranış, kılavuza yazılmaz).

**A2 · "Önce Avansı Düş" işaretli fatura sonradan düzeltilirse (para).** 5.000 kapora, 30.000 / 5 taksit → 5 × 5.000. Müşteri ilk ay 5.000'i cari kartından ödedi, sonra fatura 36.000'e düzeltildi. Program bu düzeltmeye izin veriyor (koşuldu; engel yalnız karttan girilen tahsilata bakıyor, INV:1279). "Faturaya düşen avans" yeniden hesaplanırsa 10.000 çıkar: 26.000 / 5 = 5.200; ay ödemesi kapora sayılır, ödenmiş ilk taksit yeniden borç görünür. Doğrusu 31.000 / 5 = 6.200.
- A (ÖNERİ): Düşülen kapora faturayla saklanır (5.000); düzeltmede aynı tutar düşülür, sonraki ödemeler kapora sayılmaz.
- B: Her düzeltmede yeniden hesaplanır.
- C: Böyle fatura düzeltilirken program tutarı sorar.

**A3 · Süren taksiti olan müşterinin kaporası (para).** S-258-45 vadesi GEÇMİŞ borçla soruldu. Koşuldu: müşterinin süren 5 × 1.000 taksiti var, hiçbiri gecikmiş değil; yeni mutfak için 5.000 kapora verdi → beş taksitin beşi de ödendi görünüyor, yeni 30.000'lik kart 5 × 6.000 kalıyor (borç 30.000, doğru). Avans kalmadığı için formdaki "5.000 avansı var" cümlesi de çıkmaz; Peşin'e yeniden yazılırsa Kasa'ya iki kez girer.
- A (ÖNERİ): Para kuralı aynı kalsın; siparişten gelen formda "Bu carinin 5.000,00 TL'si önceki borç ve taksitlerine sayıldı, avansı yok; Peşin'e yeniden yazmayın" yazsın.
- B: Kapora, vadesi gelmemiş taksitlere değil yeni faturaya kalsın (yeni para kuralı, büyük iş).
- C: Uç nokta, böyle kalsın.

**A4 · Siparişli fatura iptal edilip yeniden kesilirse (miktar).** 10 masanın 6'sı e-Fatura oldu, yanlış; gönderilmiş belge düzenlenmez, program "iptal edip yeniden kesin" yolunu gösterir. Kullanıcı kartta Kopyala'ya basar (iptal edilmiş belgede de açık, `client/assets/hof-invoices.js:2916`). Kural 4'e göre kopya bağı taşımaz → 6 masa faturalı ama sipariş "Kalan 10" yazar, 6 masa ikinci kez faturalanabilir.
- A (ÖNERİ): İPTAL EDİLMİŞ siparişli faturanın kopyası bağı taşır; yaşayan faturanın kopyası taşımaz.
- B: Kopyala bağı hiç taşımaz; iptal penceresi "yeniden kesmek için Siparişler › Faturaya Dönüştür" yazar.
- C: Uç nokta, böyle kalsın.

**A5 · Silinen fatura geri yüklenince sipariş aşılırsa (miktar).** 10 masalık fatura silindi, sipariş yeniden 10 faturalandı, ilk fatura geri yüklendi. S-258-31 ile fatura artık ETKİSİYLE dönüyor → 10'luk siparişte 20 masa faturalı, stok ve borç iki kat. Kural 6 yalnız kaydetmede soruyor; T2-fatura 6. adım "kalan kendiliğinden doğru" diyor.
- A (ÖNERİ): Geri yükleme de aynı soruyu sorar: "Siparişte kalan 0, bu fatura 10. Yine de geri yüklensin mi?"
- B: Geri yüklenmez, yolu yazılır.
- C: Uç nokta, sormadan dönsün.

## B. YANLIŞ İDDİA
**B1 (para, söz).** Kural 11 ve S-258-45'in A şıkkı: "isterseniz tahsilatı sonradan o faturaya bağlarsınız". Koşuldu: taksitsiz faturada oluyor (200; eski borç 3.000 yeniden açılıyor, fatura 15.000 kalıyor), TAKSİTLİ faturada 409: "Bu fatura taksitli; kendi taksit kartıyla kapanır." (ACC:1392). Plana: "Bu yol yalnız taksitsiz faturada vardır; taksitlide tahsilat silinip karttan yazılır." Kullanıcıya söz verildi, A3 ile birlikte söylenmeli. (Silip karttan yazma yolu koşulmadı.)

## C. PLANA YAZILACAK CÜMLELER (kullanıcı kararı gerekmez)
| No | Çelişki / boşluk | Günlük işte | Yazılacak | Ağırlık |
|---|---|---|---|---|
| C1 | Kural 8 "Siparişteki kur: 40,00" ve `trade_docs.rate` ↔ T1-ekran 4 "kur İSTENMEZ" | 1.000 USD siparişte gösterilecek kur yok; listenin alt TOPLAM'ında USD ile TL toplanamaz | "Kur isteğe bağlı kutudur, boşsa 'Siparişteki kur' yazmaz; alt toplam para birimi başına ayrı satırdır" | para (görünen toplam) |
| C2 | Kart Toplam'ı 25.000 mi 30.000 mi yazmıyor | İki yol da denendi, borç aynı. 10.000 iadeden sonra 25.000'de kart 4 × 5.000 (ilki ödenmiş), 30.000'de 3 × 5.000. Düzenle, kart toplamı ile faturanın kalanını eşit bekliyor (INV:3598, 3603) → 25.000'de kart her kayıtta yeniden kurulur (okundu) | "Kart toplamı 30.000 kalır, 25.000'i taksitlere bölünür" | para |
| C3 | T2-fatura 5: "fatura düzenlenince sayı tutar" ↔ "kutuya dokunulmadıkça kart yeniden bölünmez" | 30.000 → 36.000 düzeltmesinde hangisi? | "Tutar, peşin, taksit planı ya da kutu değiştiyse yeniden bölünür; hiçbiri değişmediyse kart aynen kalır" | para |
| C4 | Fazla sorusunun onayı ayrı yazılmamış; bugün `force` eksi stok onayıdır (INV:4325) | "Stok eksiye düşecek" sorusuna evet diyen, sipariş fazlasını görmeden onaylar; Seçilenleri Kaydet'te tek onay bütün taslaklara gider | "Sipariş fazlasının onayı ayrı alandır; toplu kayıtta belge belge reddedilir" | miktar |
| C5 | Tekliften iki sipariş: sipariş silindi → teklif yeniden kabul edildi → eski sipariş Silinenler'den döndü | 10 masa için iki açık sipariş, "Siparişte 20" | "Teklifin yaşayan siparişi varsa eskisi geri yüklenmez, nedeni yazılır; carisi silinmişse önce cari" | miktar |
| C6 | Teklifte tevkifat ve istisna kodu yok; kâhin girdisi 1 "toplam faturayla kuruşu kuruşuna aynı" | Tevkifatlı işte faturanın ödenecek tutarı teklif toplamından düşük çıkar | "Eşitlik tevkifatsız ve tek faturada geçerlidir; kod faturada seçilir" | para |
| C7 | Kural 15 "faturası olan sipariş silinmez": taslak ve Silinenler'deki fatura sayılıyor mu? | Taslağı olan sipariş silinirse taslak ölü siparişe bağlı kaydedilir | "Taslak da engeldir. Siparişi silinmiş fatura geri yüklenirse önce sipariş istenir" | veri |
| C8 | Bağlı satırda ürün ya da birim değişirse bağ kalır mı? | 10 adet Masa, formda 10 adet Sandalye yapıldı → Masa teslim edilmiş sayılır, 10 sandalye "Siparişte"den düşmez | "Ürünü ya da birimi değişen satır siparişten kopar, form bunu yazar; stoksuz satıra ürün seçmek koparmaz" | miktar |

İki türlü okunan küçükler: Süresi dolmuş teklif cari silmeyi engeller mi (öneri: hayır) · belge tarihi başka yıla düzeltilirse numara değişir mi (öneri: değişmez) · "Geçerlilik ayardan değişir": ayarın yeri T1'de yok · serbest meslek makbuzu siparişten açılır mı (plan susuyor; bugün makbuzda stoklu ürün reddediliyor).

## D. PROGRAMDA DENENEN BEŞ İDDİA
| İddia | Sonuç |
|---|---|
| Parça hesabı kuruşu tutar | YANLIŞ (A1). KDV dahil 10 × 99,99, genel %5 örneği tuttu (949,90); 40,1234 kurlu USD örneğinde 0,01 USD = 0,40 TL fark |
| Avans yeni faturaya kendiliğinden düşer | Borçsuzda DOĞRU (5 × 6.000, ilk ay 1.000 kalır; 500 avans, 12 × 1.000'de ilk ay 500). Eski 3.000 borçta 2.000 düşer (fatura 18.000 kalır). Süren taksitte hiç düşmez (A3) |
| Düzenle kalem kimliğini değiştirir | DOĞRU; numara aynı kalıyor |
| Silinen numara yeniden verilmez | Çelişen bulunmadı: 006 silindi, sonraki 008 (007 arada kesilmişti); SON numaranın silinmesi koşulmadı |
| Geçen yılın faturası arşivden okunur | DOĞRU: devirden sonra 60'lık Aralık faturası yalnız arşivde, 40'lık Ocak faturası yalnız yeni dosyada; çift sayım yok |
Ek: 25.000'i bölünmüş kartta kapora silinirse borç 30.000, gecikmiş 5.000 (doğru).

## E. MEVCUT YOLLAR
Boşluk bulunanlar: Kopyala (A4), Silinenler'den dönüş (A5, C5), Seçilenleri Kaydet (C4), Kapatılacak Fatura (B1). "Toplu Faturala" adlı bir yol ekran ve sunucu kodunda bulunamadı. Yalnız plan metninde bakılan, çelişki bulunamayan: Tekrarla, gelen e-Fatura, İşlem Geçmişi, Sıfırla, arşiv yılı, daha yeni dosya, Hızlı Arama, mobil, Destek Dosyası, lisansı bitmiş ofis. Ayrıca incelenmedi: zil, Excel yükleme, Mahsup Et, iki şirket.

## F. DENENMEYEN
İki kişinin aynı anda faturalaması · Devri Yenile oturumu ve ikinci devir (birleştirme kodu okundu) · eski sürüm yedeğinin geri yüklenmesi · e-Fatura ret / iptal yolu · ekran açılmadı. A4, A5, C4, C5, C7 ve C8 henüz yazılmamış koda ait; plan ve bugünkü koddan okundu, KOŞULMADI. A2'deki 5.200 kâğıt hesabıdır; koşulan yalnız düzeltmenin kabul edildiği ve 10.000'in karta sayıldığıdır.
