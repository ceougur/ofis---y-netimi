# BAĞIMSIZ KONTROL — gider-sirasi: Gider Ödemesi kutusundaki beş yanlışın düzeltmesi

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4` (5a69c5bf6; içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (4c991e449; bu farktan hemen önceki ortak ağaç. Yalnız okunur ve betikle koşulur, içine hiçbir şey yazılmaz: orada tam test sürüyor.)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/rapor4 diff 4c991e449 5a69c5bf6 -- server/lib/expense-payment.mjs server/routes/accounts.mjs`
- Fark küçüktür. ÖLÇÜ: düzeltme doğru mu, eksik mi, DÜZELTİRKEN BAŞKA BİR SAYIYI BOZDU MU?

## BU PAKETTEKİ SATIRLAR
- 139 (bu turun yeni kodu). 35 ve 136 dayandığı onaylı kuraldır, 137 böyle kalır.

## BAKILACAK YERLER (yön verir, sınırlamaz)
- 139'un beş satırı, sayıları ve sırası değiştirilerek: aynı gün iki / üç ödeme, not ya da tür düzeltip sonra silme, başka cariye taşıma, kutusuz yazıp sonra işaretleme (küçük ve büyük tutarla), ikisini birden silip iki sırayla geri yükleme, aynı kişide üçüncü / dördüncü işaretli ödeme
- hiç dokunulmamış öbür ödemenin gideri değişti mi (değişmemeliyse hatadır) · payı, kendisinden sonraki ödeme yokken ölçülen paya uyan ödeme yerinde kalır: bu kural bir ödemeyi YANLIŞ payda tutuyor mu?
- ekranın kaydetmeden önce söylediği = kaydın yazdığı · 770 toplamı = karşılık satırları · Mutabakat tamam · Kasa / Banka değişmez · cariden para alınmamış ya da TEK işaretli ödemesi olan kişide ÖNCEKİ ve ESKİ ile hiçbir sayı ayrılmaz · kilitli dönem, devredilmiş dosya (programın kendi devri), 2.5.7'de işaretlenmiş eski ödemeler

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-139 — Gider Ödemesi kutusunda beş yanlış (Uç durum değil)
Ortağınızdan 10.000 TL aldınız, ondan 6.000 TL'lik mal aldınız. Aynı gün ona 4.000 ve 14.000 ödediniz, ikisinde de Gider Ödemesi kutusunu koydunuz. 6.000'i malı kapatır, 12.000'i giderdir; ortağınıza borcunuz 10.000 kalmalı.
Program 12.000 gösteriyor. 2.5.7'de doğruydu; 2.5.8'e yeni koyduğumuz "gider sırası" işi bozdu. Aynı kişide dört yanlış daha:
- Öbür ödemenin notunu düzeltip sonra geriye tarihli ödemeyi silince 16.000 (doğrusu 12.000). Bunu da biz bozduk.
- Unutulan eski ödemeyi kutusuz yazıp kutuyu sonradan koyunca 6.000 (doğrusu 10.000). 2.5.7'de de böyle.
- İki ödemeyi silip geri yükleyince 6.000 (doğrusu 10.000).
- Kişide üçüncü bir işaretli ödeme varken kutuları eskiden yeniye koyunca 0 (doğrusu 10.000). 2.5.7'de de böyle.
A (ÖNERİ) Beşi de düzelsin; düzeltme hazır. B Yalnız bizim bozduğumuz ikisi düzelsin. C "Gider sırası" işi 2.5.8'den bütünüyle çıksın.

**KULLANICININ YANITI: A**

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


## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- GERİLEME ARAMASI en önemli ölçüdür: 2.5.7'de ya da ÖNCEKİ ağaçta doğru olan bir sayı YENİ'de yanlışsa uç durum bile olsa yazın.
- Kural değişmedi: S-255-37 = A (cariden alınan para, Gider Ödemesi yazılınca borç olarak kalır), S-PG-3 = A (ödeme önce açık borcu kapatır), S-PG-6 = A (sonradan işaretlenen ödemede yalnız kalan kısım gider), S-PG-8 = A, S-KS35-4.
- Cariden hiç para alınmamışsa sıra sonucu zaten değiştirmez: öbür ödemeye dokunulmaz. İadesi olan kişide (kullanıcının istisna saydığı 1.4) ve "Karşılığını Yaz" ile yazılmış ödemede yeniden hesap yapılmaz.
- İşaretli ödeme başka cariye taşınırsa eski cari silme, yeni cari ekleme gibi sayılır.
- Yalnız payı o güne kadar bu ölçüye uyan öbür ödeme yeniden ölçülür; arada başka kaydı değişmiş olan yerinde kalır. Baştan işaretli yazılmış iki ödemeden eskisi silinirse yenisinin gideri değişmez; yalnız bu kuralın değiştirdiği ödeme eski hâline döner.
- Kutunun konuşu, gideri 0 çıksa da işlem izi bırakır. 2.5.7 ve öncesinde gideri 0 çıkmış ödemenin izi yoktur: hiç düzeltilmemişse yazılırken işaretlenmiş sayılır.
- Form kaydetmeden önce öbür ödemenin yeni gider tutarını yazar (en çok üçü tek tek); telefonda ödeme hep bugüne yazıldığı için cümle yoktur.
- 139: geri yüklenen ödeme, silinmeden önce bu kuralla yazılmışsa sıradaki yerinde yeniden ölçülür. Kutuyu koyup kaldırmak, daha önce kutusuz yazıldığı için bayat kalmış öbür ödemenin payını da sıraya uydurur (ilk hâline dönmez, doğruya gider).
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115, 119, 121'in 4. ve 5. satırı, 123, 129, 131, 135, 137 · S-258-142 (iki faturası TEK taksit kartında olan müşteride, yıl açıkken iade öbür işin taksidinden düşebilir) · S-258-143 (hem alıp hem satılan müşteride
  yıl kilitliyken malın tamamı geri gelince kartında borç kalabilir) · işaretli ödemenin tarihini ya da tutarını, cariden alınan parayı ya da mal borcunu SONRADAN düzeltmek öbür ödemeleri yeniden ölçmez · 240'tan çok işaretli ödemesi olan kişide hız.
