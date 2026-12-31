# DAR KONTROL — teklif: Teklif ve sipariş, sunucu ve ekran

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif` (6b9488a6c)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (2.5.7)
- FARK: `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif diff 5e0fc9d3e 6b9488a6c8038a67ba42ff725eb5e2149e8cb694 -- server client bulut test package.json`
- BAKILACAK YERLER (yön verir, sınırlamaz): kayıttan önce ve sonra bütün dosyayı karşılaştırın · iki kişi aynı anda kabul · istek yinelenmesi · numara sırası ve yıl · silme ve geri yükleme · Şirket Verisini Sıfırla · yedek, eski yedek, yıl sonu devri, Devri Yenile · yetki ve lisansı bitmiş ofis · fatura, fiş ve makbuz çıktısı bayt bayt aynı mı · başka caride kayıtlı bilgiyi yetkisiz kişiye gösterme · ekran: formu dolu kayıtla açıp dokunmadan kaydetmek hiçbir şeyi değiştirmemeli; klavye ve insan hızı; yavaş ağda çift kayıt; ekrandaki toplam = kaydedilen toplam = PDF = Excel; dövizli belge; dar ekran · sol menü: yeni Teklif simgesi, her ekran boyunda sığma, adını değiştirme, yetkisiz kullanıcı, Hızlı Arama, klavyeyle gezinme

## SORUSU OLMAYAN İŞLER (kararı önceki sürümde verildi)

- S-258-47 önce A idi; kullanıcı 31.12.2026'da C yaptı (AYNEN: "teklif modülü için sol menüde bir ikon olacaksa, banka ikonunun altına koyalım" · "fatura penceresinin üstünden de yapılabilsin. orda da kalsın buton").
- Teklif ve sipariş hiçbir para, stok, defter, KDV kaydı YAZMAZ (kullanıcının ilkesi: cariye borç yazmaz, para kaydı oluşturmaz).
- S-258-3 (AYNEN): "teklif kabul edilirse cari oluşturulsun. cari de olan kişiye zaten teklif verilebilsin" · "teklifte tabela adı da olsun" · "Kendi tabelamız" · "şirketin hazırladığı teklifi pdf ve excel olarak da alabilmesini sağla".
- "Faturaya Dönüştür", "Kaydet ve Hemen Faturala" ve faturadaki kapora kutusu (S-258-44, 45, 51, 54, 55, 56) SONRAKİ pakettedir; bu pakette kapalı ve nedeni yazılıdır, eksik olmaları bulgu değildir.

## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)

### S-258-44 · Kaporalı taksitli satış
Müşteri 30.000 TL'lik mutfak için 5.000 TL kapora verdi. Teslimde faturayı 5 taksit yapıyorsunuz. Bugünkü programla kart 5 × 6.000 oluyor, kapora ilk taksitten düşüyor: ilk ay 1.000, sonra 6.000'er.

- A (ÖNERİ): Kapora önce düşsün, kalan 25.000 taksitlensin: 5 × 5.000.
- B: Bugünkü gibi: 5 × 6.000, kapora ilk taksitten düşer.
- C: Her faturada program sorsun.

**KULLANICININ YANITI: A**

### S-258-45 · Eski borcu da olan müşterinin kaporası
Müşterinin geçen aydan 3.000 TL borcu var. Yeni siparişi için 5.000 TL kapora verdi, sonra 20.000 TL'lik fatura kestiniz. Bugün para önce eski borcu kapatıyor: eski borç 0, faturada 18.000 kalıyor. Toplam borç her şıkta 18.000.

- A (ÖNERİ): Bugünkü gibi: para en eski borçtan başlasın. İsterseniz tahsilatı sonradan o faturaya bağlarsınız.
- B: Kapora o siparişin faturasına yazılsın: eski borç 3.000 açık kalır, faturada 15.000 kalır. Daha büyük iş.
- C: Kapora alırken program sorsun.

**KULLANICININ YANITI: A**

### S-258-46 · Siparişteki mal stokta nasıl görünsün?
Stokta 10 masa var, 8'i siparişte. Tezgâhta başka birine 5 masa satıyorsunuz.

- A (ÖNERİ): Ürünün yanında "Elde 10 · Siparişte 8 · Kalır 2" yazsın; satış durmaz.
- B: Yazsın, ayrıca 2'den fazlasını satarken program sorsun.
- C: Hiçbir şey yazmasın.

**KULLANICININ YANITI: A**

### S-258-47 · Teklifler nerede açılsın?
Sol menüde bugün 14 başlık var; Fatura penceresinde yer var.

- A (ÖNERİ): Fatura penceresinin üstünde: Faturalar · Teklifler · Siparişler. + Yeni menüsünde de Teklif olur.
- B: Sol menüde ayrı bir Teklif ve Sipariş başlığı.
- C: İkisi de.

**KULLANICININ YANITI: C**

### S-258-52 · Teklif yazmadan sipariş — YANITLANDI: A (31.12.2026, AYNEN "a şıkkı")
Siparişler'de "+ Yeni Sipariş" de olur. 2.5.8-TEKLIF-PLANI.md bölüm 8b.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)

- "Bu Müşteri Kayıtlı Olabilir" listesinde bakiye yazılmaz (cari yetkisi olmayan da görebilir).
- Siparişi silinen teklif yeniden düzenlenebilir, reddedilebilir, silinebilir ve kabul edilebilir; silinen sipariş geri yüklenince teklifi yeniden Kabul Edildi olur. Teklif bu arada yeniden kabul edilmişse eski sipariş geri yüklenmez, nedeni yazılır.
- Geçerlilik, işlemin yapıldığı güne bakılarak denetlenir (siparişe yazılan tarihe değil); süresi dolmuş teklif sorulup kabul edilebilir.
- Numara belge yılına göre sayılır; silinen numara yeniden verilmez; belge tarihi başka yıla düzeltilirse numara değişmez.
- Stok kartı sonradan silinmiş satır, kabulde siparişe stoksuz satır olarak geçer ve bu söylenir.
- Bekleyen teklifi ya da açık siparişi olan cari silinmez; süresi dolmuş ve reddedilmiş teklif engel değildir.
- Çıktıda müşteri imza kutusu basılmaz.
- Teklifler / Siparişler penceresinin başlığı ve arama yolu sol menüdeki adı gösterir ("Teklif"; kullanıcı kalemle değiştirebilir); Faturalar'ınki "Fatura" kalır. Hızlı Arama'da Teklifler bir kez çıkar.
- Sol menüde 14. kalem alçak ekranda da kaydırmadan sığsın diye bütün simgeler ekran yüksekliğine göre biraz küçülür (1536 × 864'te 32 → 29 piksel; 1366 × 768'de değişmez).
