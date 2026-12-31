# DAR KONTROL — duzeltme-2: Bulgu düzeltmeleri 2: kabulde cari önerisi ve seçimi, yurt dışı numaranın boyu

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni` (379088ebc; ortak deneme ağacı: içinde sürümün başka paketleri de var, onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur, öyle yazın)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/duzeltme1/yeni` (düzeltmeden önceki hâl, 1af48b506)
- FARK: `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff 1af48b506 b051b4481 -- server client bulut test package.json`
- 2.5.7 ağacı (müşterideki sürüm; "ikisinde de" ayrımı için): `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski`
- BAKILACAK YERLER (yön verir, sınırlamaz): numaranın üç okuyucusu (sunucu, Belge Paylaş kutusu, cari kartı) her örnekte aynı sonucu vermeli · bir hücrede iki numara · ülke kodsuz ve sıfırsız yazım · kabulde aday işaretli + kutu dolu + kutu temizlenmiş · aynı numaralı iki cari · yetkisiz kullanıcının gördüğü öneri

## SORUSU OLMAYAN İŞLER (kararı önceki sürümde verildi)

- Aşağıdaki üç hata düzeltildi. Her biri için iki soru: düzeltme gerçekten tam mı, yanında başka bir şeyi bozdu mu?
- HATA 1 (teklifin kabulü): carinin telefonu "0532/1112233" ya da "0532 - 111 22 33" biçiminde yazılıysa aynı numaralı müşteri önerilmiyor, ikinci cari açılıyordu; yalnız alan kodu ayrı iki numara birbirine öneriliyordu. Beklenen: aynı numara hangi biçimde yazılırsa yazılsın önerilir, başka numara önerilmez.
- HATA 2 (teklifin kabulü): bir aday işaretliyken cari kutusuna yazılıp listeden seçilmeyen ad sessizce yok sayılıyor, sipariş işaretli müşteriye gidiyordu. Beklenen: kaydetmez, ne yapılacağını söyler.
- HATA 3 (WhatsApp ve cari kartı): tireyle yazılmış Meksika ve Finlandiya numarasının son iki hanesi kesiliyordu. Beklenen: numara tam okunur, S-258-22 = A'nın ek kuralı bozulmaz; Türk numaralarının okunuşu hiç değişmez.

## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)

### S-258-22 · Yurt dışı telefonun sonundaki ek
Almanya'daki müşterinin telefonunu "+49 1512 3456789 (2)" diye yazdınız. Program sondaki 2'yi de numaraya katıyor; WhatsApp iletisi yanlış numaraya gidiyor.

- A (ÖNERİ): Sondaki "(2)" ya da "-12" numaraya katılmasın, ileti doğru kişiye gitsin.
- B: Böyle numara geçersiz sayılsın, ileti gitmesin; siz düzeltin.
- C: Uç durum, böyle kalsın.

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

- Yurt dışı numaraya SÖZCÜKLE ya da "/ 12" ile yazılan not ("+33 6 12 34 56 78 dahili 12") ve "+7 912 345 - 67 - 89" 2.5.7'de de yanlış okunuyor: SORULACAK, bulgu değildir.
- Kabul penceresinde müşteri kutusuna yazılıp listeden seçilmeyen ad belirsizdir: program hangi müşteri olduğunu sormadan kaydetmez.
