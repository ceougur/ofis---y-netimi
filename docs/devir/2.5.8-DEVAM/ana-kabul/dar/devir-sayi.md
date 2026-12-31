# DAR KONTROL — devir-sayi: Devirden sonra ekrandaki toplamlar ve devrin kendisi

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni` (379088ebc; ortak deneme ağacı: içinde sürümün başka paketleri de var, onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur, öyle yazın)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (2.5.7)
- FARK: `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff 3f173344c 32850fc79 -- server client bulut test package.json`
- FARK (aynı paket, sonraki adım): `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar2/yeni diff 7a4e86bd3 379088ebc -- server client bulut test package.json`
- BAKILACAK YERLER (yön verir, sınırlamaz): aynı sayı bütün ekranlarda aynı mı (cari kartı, liste, ekstre, rapor, PDF, Excel, mobil) · şüpheli alacakta aynı gün ve ertesi gün tahsilat, karttan ve çekle · devir ile güncellemenin aynı açılışa gelmesi, yarıda kesilme · devri durduran nedenin cümlesi: ne oldu, neden duruyor, ne yapmalı, nereye gidilecek

Tablolarda köşeli ayraçtaki iş numarasını ana oturum ekledi. "başka pakette" yazan satırın yapılmamış olması bulgu değildir.

## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)

### S-258-13 · Yıl sonu devrinden sonra yanlış görünenler
Hepsini denedim. İlk satırda müşterinin borcu da yanlış çıkabiliyor; öbürlerinde borç doğru, ekran yanlış. Daha önce devredilmiş dosyaların çoğu güncellemeyle kendiliğinden düzelir; birkaçı için bir kez Devri Yenile gerekir.

| Ne zaman | Bugün | Düzelince |
|---|---|---|
| [ET-58; başka pakette] Devri Yenile açıkken geçen yılın satışından iade girdiniz; fatura aramada iki kez çıkıyor, ikincisini seçtiniz | İade eski bir faturadan düşüyor; iptal ettiğiniz faturaya bile yazılıyor (borç 0 iken −800) | Fatura bir kez çıkar, iade kendi faturasından düşer |
| [ET-02; başka pakette] Geçen yılın ödenmemiş 1.400 TL faturası var | Ana sayfadaki Fatura kutusu 0 yazıyor | 1.400; geçen yıldan olduğu da yazar |
| [ET-03] Şüpheli alacağı olan müşterinin ekstresi | Borç 6.100, Alacak 3.750 | 3.600 ve 1.250 (bakiye aynı) |
| [ET-01] Geçen yıl 500 TL Değersiz yazıldı | Raporda Tahsil Edilen sütununda | Değersiz sütununda |
| [ET-05; başka pakette] 4 Ocak'ta 300 TL iade yazıldı, yıl devredildi, sonra iade iptal edildi | Borç 900, taksit kartı 600 | Kart da 900 |
| [ET-06; başka pakette] Eylül kilitliydi, Kasım'da 300 TL iade alındı, yıl devredildi | Kalan 600 iken tahsilat penceresi 900 öneriyor ve alıyor | 600 önerir, fazlasında sorar |
| [ET-56] Devir ile güncelleme aynı açılışa denk geldi | Devir uygulanmıyor, baştan yapılıyor | Önce devir, sonra güncelleme |
| [ET-47; başka pakette] Yeni faturada Mahsup Et listesi açıldı | Geçen yılın faturası "Borç Yaz" adıyla; 600 TL'lik Alacak Yaz 200 | Fatura numarasıyla; 600 |
| [ET-07] Devirde "Sadece Bakiyeyi Aktar" seçildi, taksite sayılmış 200 TL'lik çek karşılıksız çıktı | Borç 600, kart 400 | Kart da 600 |
| [ET-27; başka pakette] Ocak'ta girdiğiniz iadeyi sildiniz, sonra Devri Yenile'de o malın Aralık faturasını iptal etmek istediniz | Program "önce iadeyi iptal edin" diyor; dediğini yapınca da Devri Yenile bitmiyor | Silinen iade sayılmaz, fatura iptal edilir |

- A (ÖNERİ): Hepsi düzelsin.
- B: Yalnız ilk yedisi düzelsin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-11 · Aynı gün hem ödeme hem şüpheli alacak
Müşterinin 500 TL borcu var. Sabah 100 ödedi, öğleden sonra kalan 400'ü şüpheli alacağa aldınız. Program sabahki 100'ü şüpheliden düşüyor: şüpheli 300, gecikmiş 100 görünüyor. Toplam borç 400, doğru.

- A (ÖNERİ): Şüpheli 400, gecikmiş 0 olsun. Şüpheliye aldıktan sonra gelen ödeme bugünkü gibi şüpheliden düşsün. Aynı gün taksit kartından ya da çekle alınan parada bugünkü sonuç sürer.
- B: Kural aynı kalsın; şüpheliye alırken program "bugünkü 100 TL bu tutardan düşecek" diye yazsın.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: A**

### S-258-41 · Davalık müşterinin çeki yüzünden duran devir
Davalık müşterinin faturasına bağlı bir çeki var; çekin tutarını Ocak'ta düzelttiniz, sonra yılı devrediyorsunuz. Program "devir denetimi tutmadı" deyip duruyor, ne yapacağınızı yazmıyor. Çok seyrek, ama o ofis yılı devredemiyor. Çeki "Otomatik" yapınca devir geçiyor; o zaman da müşterinin şüpheli alacağı 300 yerine 50, gecikmiş borcu 117 yerine 367 görünüyor.

- A: Devir bu durumda da doğru hesaplayıp tamamlansın: şüpheli 300 kalsın.
- B (ÖNERİ): Devir dursun ama nedenini ve çeki nasıl düzelteceğinizi yazsın; sayılar yukarıdaki gibi değişir.
- C: Uç durum, böyle kalsın.

**KULLANICININ YANITI: B**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)

- S-258-11 = A yalnız FATURASIZ girilen sabah ödemesini kapsar. Sabahki ödeme bir faturaya bağlandıysa ya da bir kısmı daha eski bir şüpheli kaydı kapattıysa bugünkü sonuç sürüyor; bu iki hâl kullanıcıya ayrıca SORULACAK, bulgu değildir. (27.11.2026'da SK-55 = C aynı günün faturaya bağlı ödemesini bilerek olduğu gibi bırakmıştı.)
- Kaynağı S-258-11 olan sayı değişikliği: aynı gün önce ödeyip sonra borcun tamamı ya da büyük kısmı şüpheliye alınan müşteride Değersiz Alacak Yaz'ın sınırı yükselir (şüpheli daha büyük kaldığı için).
- Program, şüpheliye almadan önceki aynı günün tahsilatını "Normal Cari Hesaba İşlendi" diye işaretler ve Değişiklik Geçmişi'ne yazar. O şüpheli kaydı silinince işaret kalkar (hiç şüpheliye alınmamış gibi), Silinenler'den geri yüklenince yeniden konur. Kullanıcının kendi koyduğu işarete dokunulmaz; aynı gün başka bir şüpheli kaydı da varsa işaret durur.
- Programın koyduğu bu işaret banka yetkisi istemez (tahsilat hesaba bağlı havale olsa da tutarı, günü, yolu ve hesabı değişmez); işareti cari kartından ELLE değiştirmek eskisi gibi banka yetkisi ister.
- Bilerek bırakılan uçlar: tahsilat silinmişken şüpheliye alıp sonra tahsilatı geri yüklemek; önce tahsilatı sonra şüpheli kaydını silip yalnız tahsilatı geri yüklemek; kullanıcının elle kaldırdığı işaretin sil + geri yükle ile geri gelmesi.
- Borcunun TAMAMI şüphelide olan carinin devirden sonraki ekstresi 800 / 0 ile başlar (2.5.7'de de böyle): SORULACAK, bulgu değildir.
- Devirden gelen satırların altındaki "Kalan" yazısı (550'nin altında 2.850) 2.5.7'de de yanlış: SORULACAK, bulgu değildir.
- S-258-13'ün "Devir ile güncelleme aynı açılışa denk geldi" satırı: önce çalışan sürüm devri uygular, sonra güncelleme kurulur. Bekleyen hazırlık bir açılışta denendiyse güncellemeyi bir daha bekletmez. 2.5.7'den 2.5.8'e geçişte bu koruma yoktur (eski servis çalışıyor): BİLİNEN SINIR.
- S-258-41 = B: devir yine durur; yalnız ileti değişir. Çareden sonra sayıların değişmesi (şüpheli 300 → 50) kullanıcının kabul ettiği sonuçtur.
