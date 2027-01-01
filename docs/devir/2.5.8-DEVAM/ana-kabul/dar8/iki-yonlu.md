# BAĞIMSIZ KONTROL — iki-yonlu: Hem alınan hem satılan carinin ödenmiş faturası gecikmiş görünmez

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/hazir/u76` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac diff 940d6394a 9678dfb48 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/dar7-agac show --format=%h c0201ca85 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 37'nin birinci satırı ve 122

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: fatura listesi = kart = takvim = Vade Takip = hatırlatma (kalem kalem); ölçü 2: kalemlerin toplamı = bakiye; ölçü 3: TEK YÖNLÜ caride ÖNCEKİ ağaçla hiçbir sayı ayrılmaz (gerileme araması: en önemli ölçü); ölçü 4: devirli = kilitli = açık yıl · iki satış + bir alış, üç belge, aynı gün, vadeli, Borç / Alacak Yaz, avans, kaporalı taksit, çek, kart, Mahsup Et, Gider Ödemesi, şüpheli alacak, iade (bir / iki yönde, stoktan), silme, düzeltme, geri yükleme, iptal · 5.000 hareketli caride süre

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-37 · Seyrek altı durum
Bunlar ancak birkaç seyrek işlem üst üste gelince oluyor. Müşterinin borcu hepsinde doğru.

| Ne zaman | Ne görünüyor | Önerim |
|---|---|---|
| Karşılıklı alıp sattığınız esnafla iki taraf da ödedi; sonra o size, siz ona mal iade ettiniz | Ödenmiş iki fatura "Vadesi Geçti" görünüyor | Düzelsin |
| İki taksit kartı olan, kendisinden mal da aldığınız müşteride iki borcu silip geri yüklediniz | İkinci kart 200 yerine 0, gecikmiş 0 yerine 200 | Düzelsin |
| Taksit kartının borcunu, sonra o karttan düşen iadeyi de sildiniz | Borç 0; kapalı kartta Kalan 400 | Düzelsin |
| KDV dahil bir faturayı üç ayrı iadeyle geri aldınız | İadelerin KDV'si toplamda 1 kuruş fazla; her belge kendi içinde doğru | Kalsın |
| Geçen yıl kartla aldığınız parayı devirden sonra iade ettiniz; banka komisyonu da geri verdi | Komisyonu program yazmıyor, banka hareketi olarak siz yazıyorsunuz | Kalsın |
| Taksitli satışın iadesini Ocak'ta iptal ettiniz, bir taksitin gününü de değiştirdiniz; sonra Devri Yenile'yi iki kez çalıştırdınız | Borç 600, kart 400. İlkinde program söylüyor, ikincisinde söylemiyor | Kalsın; eksik 200'e ek kart açılıyor |

- A (ÖNERİ): İlk üçü düzelsin, son üçü böyle kalsın.
- B: Altısı da düzelsin.
- C: Hiçbirine dokunulmasın.

**KULLANICININ YANITI: A**

### S-258-122 · Hem alıp hem sattığınız esnafta ödenmiş fatura ya da taksit gecikmiş görünüyor
FREN SORUSU (iki yönlü iade ailesinin ikinci turu). Birinci ve üçüncü örnek iadeyle ilgisiz, eski hatalardır.

1. **İade yok. Uç durum değil.** 1 Eylül'de esnaf komşunuza 10.000 TL'lik mal sattınız (vade 1 Ekim). 5 Eylül'de ondan 12.000'lik mal aldınız (vade 30 Ekim). 10 Eylül'de ona 8.000'lik daha sattınız (vade 30 Kasım). O 15 Eylül'de 10.000 ödedi, siz 15 Ekim'de 12.000 ödediniz. Geriye yalnız 30 Kasım'da alacağınız 8.000 kaldı. Fatura listesi doğru: ilk fatura "Ödendi", ikincisi 8.000, vadesi gelmemiş. Ama müşteri kartı "Gecikmiş 8.000" diyor, Vade Takip ve takvim ödenmiş ilk faturayı gecikmiş gösteriyor; ödeme hatırlatması da 8.000 yazar. Bu, 10.11.2026'daki S95 = A kararının programda eksik kalmış yanıdır: tek satış + tek alışta doğru, iki satışta yanlış.
2. **İade var. Uç durum değil.** 16 Eylül'de ona 10.000'lik mal sattınız (vade 30 Eylül), 28 Eylül'de ondan 12.000'lik mal aldınız (vade 28 Ekim). O 3 Ekim'de, siz 4 Ekim'de (vadesinden önce) ödediniz. 11 Kasım'da 6.000'lik mal iade etti. Ödediğiniz alış faturası "Vadesi Geçti, 6.000 açık" oluyor; takvim, Vade Takip ve Açık Faturalar'da da çıkıyor. Siz iade ederseniz aynısı onun ödediği satış faturasında oluyor.
3. **Kaporalı taksit. Uç durum; 10.11.2026'da S109 = C ("böyle kalsın").** 1 Eylül'de ondan 6.000'lik mal aldınız. 5 Eylül'de o size 3.000 kapora verdi, 10 Eylül'de ona üç taksitle 9.000'lik mal sattınız (ilk taksit 10 Ekim). 20 Ekim'de 6.000 borcunuzu ödediniz. İlk taksit kaporayla ödenmiş; fatura listesi 6.000 açık diyor, doğru. Ama müşteri kartı "Gecikmiş 3.000" yazıyor, hatırlatma da 3.000 ister. S109 sorulurken örnekte yalnız hangi kalemin açık göründüğü vardı; müşteriden yanlış para istendiği yazılmamıştı.

- A (ÖNERİ): Üçü de düzelsin. Ödenmiş fatura ya da taksit hiçbir ekranda yeniden açılmasın; kart, takvim, Vade Takip ve hatırlatma fatura listesiyle aynı sayıyı versin. Güncellemeden sonra eski kayıtlarda da düzelir. İkinci örnekte ona olan 6.000 TL borcunuz bakiyede durur, takvimde ayrı satır olarak çıkmaz (bugün bütün müşterilerde böyle).
- B: İlk ikisi düzelsin, üçüncüsü uç durum, böyle kalsın.
- C: Üçü de böyle kalsın.

DENENDİ (ayrı kopya; bugünkü kodla yan yana):
- Bağımsız model (test/bagimsiz/cari; kodu görmeden, kararlardan yazılmış): 640 rastgele iki yönlü müşteri (16 tohum × 40; vadeli, faturasız iadeli, aynı gün çok hareketli), 25.392 denetim. Bugünkü program 30 müşteride ayrılıyor, düzeltilmişte ayrılık 0. Model üçüncü örneğin sınıfında (S109) susar; onun ölçüsü aşağıdaki ekran eşitliğidir.
- Fatura durumu (aynı işler üç müşteride: biri hem alır hem satar, biri yalnız alır, biri yalnız satar): 1.300 geçmiş, 14.988 okuma; düzelen 282, bozulan 0.
- Ekranlar arası eşitlik (fatura listesi ile takvim, kalem kalem; kartlı ve şüphelili geçmişler dahil): 14.805 okuma. Takvimin listeden fazla açık gösterdiği okuma 2.607'den 141'e iner; bozulan 0. Kalan 141'in hepsi S105 = A'nın sonucudur (gelen alış önce açık alış iadesinden, kalanı verilen avans dahil vade sırasıyla düşer). Üçüncü örnek düzelmezse (B) bu sayı 330 kalır ve bir okuma bugünkünden kötüleşir.
- Hız: 5.000 hareketli tek iki yönlü müşteride 0,2 → 0,3 sn.

**KULLANICININ YANITI: A**

### S-258-123 · Müşterinin elinizde iade alacağı dururken ikinci bir iade gelirse
**Uç durum.** 15 Eylül'de ona 10.000'lik mal sattınız, 5 Ekim'de parasını aldınız; 25 Eylül'de ondan 6.000'lik mal aldınız (vade 20 Kasım). 14 Ekim'de 9.000'lik peşin sattınız, 21 Ekim'de bunun 5.000'ini geri getirdi, parasını vermediniz. 6 Kasım'da 12.000'lik daha aldı, 5.000 alacağı ondan düştü. 10 Kasım'da siz ona 6.000 borcunuzu ödediniz. 25 Kasım'da ilk satıştan 9.000'lik mal daha iade etti. Ödediğiniz alış faturası yine "Vadesi Geçti, 2.000 açık" görünüyor; doğrusu "Ödendi". Bakiye doğru (−2.000). 2.5.7'de de böyle; 780 rastgele geçmişte iki kez çıktı.

- A: Bu da düzelsin (bir tur daha; ödeme penceresinin hesabı da birlikte değişir).
- B: Sonraki sürümde düzelsin.
- C (ÖNERİ): Uç durum, böyle kalsın.

**KULLANICININ YANITI: C**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- S95 = A (kullanıcı): karşı yönlü kalemler netleştikten sonra gelen bağsız ödeme önce KENDİ tarafının kalemini kapatır, netleşme kalanlar arasındadır. S102 = A: önceki günlerin netleşmesi en yenisinden başlayarak geri alınır. S97 = A: ödemenin kendi gününde yapılmış netleşme yerinde kalır. S105 = A: gelen alış önce açık alış iadesi alacağından, kalanı verilen avans dahil tek vade sırasıyla düşer.
- Satışı önce müşterinin kendi avansı kapatır (122'nin üçüncü örneği); alışta bu, yalnız iadesi olan iki yönlü caride uygulanır (S105 = A ile çelişmesin diye).
- Gider Ödemesi'nin borca giden payı yazılırken ölçülür ve saklanır; yeni sıraya göre yalnız güncellemeden sonra yazılanlar hesaplanır.
- Karşı yönlü iki fatura, fatura durumunda birbirini YALNIZ Mahsup Et ile kapatır.
- İkinci fark (c0201ca85): yıl kilitliyken gelen iadenin kapatacağı taksit ölçülürken, iadeden önce karşı tarafla (alış, Alacak Yaz) netleşmiş tutar kapanmış sayılır; açık yıldaki sonuçla aynı olmalıdır.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 61, 69, 70, 75, 78, 79, 86, 90, 104, 105, 115 (aynı gün iki taksitli satış, iki kapora), 119 (kartla aynı gün Alacak Yaz + borcu büyütme), 121'in 4. ve 5. satırı · 123, 129, 131 · aynı caride Gider Ödemesi işaretleme sırası (S-258-35, ayrı iş) · 123 (uç durum) · S106, S107, S108 = C · borcu başka parayla kapanmış Mevcut Borç kartlı iki yönlü caride eski görünüm · takvimde ayrı satır olarak çıkmayan iade borcumuz.
