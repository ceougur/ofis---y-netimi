# BAĞIMSIZ KONTROL — gider-sirasi: Gider Ödemesi kutularının işaretlenme sırası; telefonda stok tarihi

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4 diff e8010c98f HEAD -- server/lib/expense-payment.mjs server/lib/obligation-queue.mjs server/routes/accounts.mjs client/assets/hof-accounts.js client/mobil/app.js`
- Aynı dosyalardaki farkın bir kısmı öbür iki paketindir; hepsi okunur, derin inceleme bu paketin konusunadır.

## BU PAKETTEKİ SATIRLAR
- 35, 136 ve 138 (bu turun yeni kodu); 137 böyle kalır

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: aynı ödemeler hangi sırayla işaretlenirse işaretlensin aynı bakiye, Gecikmiş, 770 toplamı ve gider dağılımı; ölçü 2: formun söylediği (open-payable) = kaydın yazdığı, öbür ödemeler dahil; ölçü 3: cariden para alınmamış kişide ve TEK işaretli ödemesi olan kişide ÖNCEKİ ve ESKİ ağaçla hiçbir sayı ayrılmaz; ölçü 4: ekle + sil, kutu koy + kaldır ikizi hiç yapılmamışla aynı; ölçü 5: 770 = ödemelerin karşılık satırları, Mutabakat tamam, Kasa / Banka değişmez · yollar: yeni ödeme, Düzelt (kutu, tarih, tutar, cari değişimi birlikte), sil, geri yükle (tek tek, Hepsini Geri Yükle), toplu Karşılığını Yaz, faturaya bağlama, banka / POS / kredi kartı ile ödeme, telefondan ödeme, "hep işaretli" cari, kilitli dönem, devredilmiş dosya, Devri Yenile, yedekten geri yükleme, iki kişi aynı anda, 2.5.7'de işaretlenmiş eski ödemeler (gideri 0 olan dahil), yetkisiz kullanıcı

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-35 · Size para vermiş kişiye Gider Ödemesi
24 Aralık'ta "aldığım para, Gider Ödemesi yazınca borç olarak kalsın" kararını vermiştiniz; bu, kutular ters sırada işaretlenince bozuluyor. Ortağınız ofise 10.000 TL verdi, ondan 6.000 TL'lik mal da aldınız. İki ödeme yaptınız (8.000 ve 4.000), günler sonra ikisini de Gider Ödemesi diye işaretlediniz. Önce yenisini işaretlerseniz borcunuz 10.000 yerine 6.000 görünüyor; eskiden yeniye işaretlerseniz doğru. Ödenmiş borcun tarihini ileri alınca da benzeri oluyor.

- A (ÖNERİ): İkinci adımda düzelsin: hangi sırayla işaretlerseniz işaretleyin aynı sonuç çıksın. Çözümünü yazmadan önce size gösteririm.
- B: Hesap kalsın; program ters sırayı görünce uyarsın.
- C: Uç durum, böyle kalsın (kutuları kaldırıp eskiden yeniye işaretleyince düzeliyor).

**KULLANICININ YANITI: A**

### S-258-136 · Size para vermiş kişiye Gider Ödemesi: çözüm bu, yazayım mı?
**Uç durum değil.** Kural değişmez (24.12.2026, S-255-37 = A: "aldığınız para, Gider Ödemesi yazınca borç olarak kalsın").
Ortağınızdan 10.000 aldınız, ondan 6.000'lik mal aldınız, 10 Ekim'de 8.000 ve 20 Ekim'de 4.000 ödediniz. Doğrusu: ortağınıza 10.000 borcunuz görünür.

| Ne yaptınız | Bugün borcunuz | Çözümle |
|---|---|---|
| İkisini de sonradan işaretlediniz, önce eskisini | 10.000 | 10.000 |
| İkisini de sonradan işaretlediniz, önce yenisini | 6.000 | 10.000 |
| 20 Ekim'i işaretli yazdınız, unuttuğunuz 10 Ekim'i sonradan işaretli eklediniz | 6.000 | 10.000 |
| Mal iki ödemenin ARASINDA alındı (10.000 aldınız; 10 Eylül 50.000 ödeme, 15 Eylül 30.000'lik mal, 20 Eylül 20.000 ödeme), önce eskisini işaretlediniz | 0 | 10.000 |
| Aynısı, önce yenisini işaretlediniz | 10.000 | 10.000 |

Nasıl: bir ödemenin kutusunu koyduğunuzda, kaldırdığınızda ya da geriye tarihli işaretli ödeme eklediğinizde, aynı kişinin daha yeni işaretli ödemelerinin gider tutarı da yeniden hesaplanır; eklediğinizi silerseniz eski hâline döner. Program kaydetmeden önce yazar: "20.10.2026 tarihli 4.000,00 TL ödemenin gider tutarı da 0,00 TL'den 4.000,00 TL'ye çıkar." Kasa ve banka değişmez. Kilitli günler değişmez. Güncelleme eski kayıtları değiştirmez; siz bir kutuya dokununca düzelir.

- A (ÖNERİ): Yazılsın.
- B: Hesap bugünkü gibi kalsın; program ters sırayı görünce yalnız uyarsın.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-137 · Aynı konuda iki seyrek durum
1. **Uç durum.** Ödenmiş borcun tarihini sonradan ileri aldınız (50.000 aldınız; 5 Eylül'deki 8.000 borcu, 26 Eylül'de 20.000 ödedikten sonra 27 Eylül'e taşıdınız, ekimde 20.000 daha ödediniz): borcunuz 42.000 görünür, doğrusu 50.000.
2. **Uç durum.** Ödenmiş borcu sonradan sildiniz ya da küçülttünüz (aynı örnekte 8.000 silindi): 42.000 görünür, doğrusu 50.000.
İkisinde de 26 Eylül ödemesinin kutusunu kaldırıp yeniden koyunca doğru sayı gelir (denendi: 50.000).

- A (ÖNERİ): Uç durum, böyle kalsın; kılavuza "kutuyu kaldırıp yeniden koyun" yazılsın.
- B: O kayıt kaydedilirken program bunu söylesin.
- C: Kendiliğinden yeniden hesaplansın (denendi: bir dizide doğru olan başka bir sayıyı bozdu).

DAYANAK: C'nin bozduğu dizi tohum 31, karışık 212: doğru −28.000,70 → −34.000,70 (ajan ölçtü, ana oturum yeniden koşup aynı sayıyı gördü).

**KULLANICININ YANITI: A**

### S-258-138 · Telefonda stok kartındaki tarihler ters yazıyor
**Uç durum değil. 2.5.7'de de var.** Telefonda bir ürünün kartını açınca Son Hareketler'de "2026-12-31" yazıyor; cari kartında aynı yerde "31.12.2026" yazıyor. Telefonda bu biçimde kalan başka tarih yok.

- A (ÖNERİ): Düzelsin: "31.12.2026" (tek satır; sayıya dokunmaz).
- B: Sonraki sürümde düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- GERİLEME ARAMASI en önemli ölçüdür: 2.5.7'de ya da ÖNCEKİ ağaçta doğru olan bir sayı YENİ'de yanlışsa uç durum bile olsa yazın.
- Kural değişmedi: S-255-37 = A (cariden alınan para, Gider Ödemesi yazılınca borç olarak kalır), S-PG-3 = A (ödeme önce açık borcu kapatır), S-PG-6 = A (sonradan işaretlenen ödemede yalnız kalan kısım gider), S-PG-8 = A, S-KS35-4.
- Cariden hiç para alınmamışsa sıra sonucu zaten değiştirmez: öbür ödemeye dokunulmaz. İadesi olan kişide (kullanıcının istisna saydığı 1.4) ve "Karşılığını Yaz" ile yazılmış ödemede yeniden hesap yapılmaz.
- İşaretli ödeme başka cariye taşınırsa eski cari silme, yeni cari ekleme gibi sayılır.
- Yalnız payı o güne kadar bu ölçüye uyan öbür ödeme yeniden ölçülür; arada başka kaydı değişmiş olan yerinde kalır. Baştan işaretli yazılmış iki ödemeden eskisi silinirse yenisinin gideri değişmez; yalnız bu kuralın değiştirdiği ödeme eski hâline döner.
- Kutunun konuşu, gideri 0 çıksa da işlem izi bırakır. 2.5.7 ve öncesinde gideri 0 çıkmış ödemenin izi yoktur: hiç düzeltilmemişse yazılırken işaretlenmiş sayılır.
- Form kaydetmeden önce öbür ödemenin yeni gider tutarını yazar (en çok üçü tek tek); telefonda ödeme hep bugüne yazıldığı için cümle yoktur.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 123, 129, 131 · 137'nin iki durumu · işaretli ödemenin tarihini ya da tutarını, cariden alınan parayı ya da mal borcunu SONRADAN düzeltmek öbür ödemeleri yeniden ölçmez · 240'tan çok işaretli ödemesi olan kişide hız.
