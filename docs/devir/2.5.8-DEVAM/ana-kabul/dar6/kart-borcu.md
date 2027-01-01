# BAĞIMSIZ KONTROL — kart-borcu: Kartın hangi borcun kartı olduğu; geri alınan kayıttan sonraki iadenin eksik yolları

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h ea08c8925 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h d3552367d -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 9321946c2 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 81 ve 77'nin eksik kalan yolları, 107 (62 dayandıkları onaylı kuraldır)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1–3 (Kalan toplamı = borç · Ödenen ≤ alınan para · geri alınan işlem hiç yapılmamış gibi) ve ölçü 4 (devirli = devirsiz) · 81: kart açıldıktan sonra faturayı büyüt / küçült / vadesini, carisini, günü değiştir / iptal + yeniden; kartı büyüt / küçült / kapat / aç / sil + geri yükle / yedekten dön; eşit iki borç; dövizli, KDV'li, alış; 2.5.7'de açılmış kart ve 2.5.7 ile devredilmiş dosya (gerçek kodla üretin); ilk açılışta iki şirket; doldurma yarıda kesilirse; ikinci açılışta yeniden yazmıyor mu · 77: her yeni yol için yaz + sil, yaz + düzelt, sil + geri yükle; POS iptali komisyonlu / taksitli; iki iade; iade aynı gün; kilitten önce / sonra · yavaşlama: yüzlerce iadesi olan müşteride bir kaydı silmek

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-81 · Eski faturası açık müşteriye yeni iş için taksit kartı açılınca eski borcun gecikmesi görünmüyor
Uç durum değil. Müşterinin 100'lük faturasının vadesi 2 Ekim'de doldu, ödemedi. 10 Eylül'de 600'lük yeni fatura kesildi (vade 1 Kasım); ertesi gün Taksitler'den bu 600 için kart açılıp 1 Kasım 300, 1 Şubat 300 diye bölündü. Borç 700, doğru.

| | 15 Ekim Gecikmiş | 5 Kasım Gecikmiş |
|---|---|---|
| Bugün (kart önce eski 100'ü içine alıyor) | 0 | 400 |
| Yeni iş fatura değil "Borç Yaz" ile girilseydi | 100 | 400 |
| Taksitler fatura formundan yapılsaydı | 100 | 400 |

- A (ÖNERİ): Kartın tutarı açık faturalardan yalnız birine eşitse kart o faturanın kartı olsun; eski fatura kendi vadesiyle dursun. ("Borç Yaz"da bugün zaten böyle.)
- B: Bugünkü gibi kalsın: kart önce en eski borcu içine alsın.
- C: Kart açılırken program sorsun: "Bu taksitler hangi borcun?"

**KULLANICININ YANITI: A**

### S-258-107 · Eski borç "Borç Yaz" ile girilmişse taksit kartı hangi borcun olsun (İKİ KARARINIZ ÇELİŞİYOR)
Uç durum değil. Müşterinin Borç Yaz ile girilmiş 900 TL eski borcu var, vadesi 2 Ekim'de doldu. 10 Eylül'de 600'lük fatura kesildi, ertesi gün bu 600 için taksit kartı açıldı (1 Kasım 300, 1 Şubat 300). Borç 1.500, doğru.

| | 15 Ekim Gecikmiş | 5 Kasım Gecikmiş |
|---|---|---|
| 2.5.7 (kart eski borcun 600'ünü içine alıyor; 11.11.2026 kararınız S120 = A, örnek b) | 300 | 1.200 |
| Yeni kod (kart 600'lük faturanın kartı; 01.01.2027 kararınız S-258-81 = A) | 900 | 1.200 |
| Eski borç fatura olsaydı (S-258-81 = A) | 900 | 1.200 |

- A (ÖNERİ): Yeni kod kalsın; 2 Ekim'de dolan 900'ün tamamı gecikmiş görünsün.
- B: 2.5.0'daki karar kalsın: eski borç Borç Yaz ise kart ondan alsın (Gecikmiş 300).
- C: Kart açılırken program sorsun: "Bu taksitler hangi borcun?"

**KULLANICININ YANITI: A**

### S-258-77 · Yanlış girilen ödeme silinince, sonra gelen mal iadesi taksitlerde nerede kalsın
Uç durum. Müşterinin 710 borcu üç taksit: 3 Kasım 230, 1 Aralık 230, 7 Ocak 250. 5 Eylül'de başkasının 230 ödemesi yanlışlıkla bu müşteriye
girilir. 9 Eylül'de faturasız 100'lük mal geri alınır. 12 Eylül'de yanlış ödeme silinir. Borç iki durumda da 610, doğru.

| | Taksitler | 10 Kasım Gecikmiş |
|---|---|---|
| Bugün (2.5.7'de de böyle) | 230 · 130 · 250 | 230 |
| Yanlış ödeme hiç girilmemiş olsaydı | 130 · 230 · 250 | 130 |

Ödeme silinmeyip 230'dan 30'a düzeltilirse de aynı: 200 yazar, 100 olmalı. Fatura üzerinden yapılan iadede sorun yok.

- A (ÖNERİ): Yanlış ödeme silinince ya da düzeltilince sonraki iade de taksitlere yeniden paylaştırılsın (silinen iadeyle, S-258-68 = A, aynı kural).
- B: Uç durum, böyle kalsın.
- C: Program değiştirmesin; ödeme silinirken "bu müşterinin sonradan girilmiş mal iadesi var, taksitlerini kontrol edin" diye uyarsın.

**KULLANICININ YANITI: A**

### S-258-62 · İki işi olan müşteride iade, taksit kartını yanlış küçültüyor
UÇ DURUM DEĞİL: iki taksitli işi olan müşteride her iadede çıkabilir.
Üç örnekte de müşterinin borcu doğru; taksit kartındaki kalan ve bazı günlerin Gecikmiş Borç'u yanlış. 2.5.7'de de böyle.

| Ne oldu | Bugün | Doğrusu |
|---|---|---|
| Müşterinin 600'lük işi iki taksitte (21 Ekim 300, 22 Kasım 300), 100 ödedi. Sonra 500'lük ikinci iş, o da taksitli (5 Ekim 300, 7 Kasım 200). İkinci işten 400'lük mal geri geldi, borcu 600 | İlk kartta kalan 400, ikinci kartta 200; 26 Ekim'de gecikmiş 100 | 500 ve 100; gecikmiş 200 |
| 300'lük eski faturası vardı, 200 ödedi. Sonra 600'lük iş yaptınız (vadesi 1 Haziran), yalnız 300'ünü 1 Aralık'a taksitlediniz. Eski faturanın malı geri geldi (ya da eski borcu sildiniz), borcu 400 | İlgisi olmayan kartın taksiti 300'den 100'e iniyor; 15 Temmuz'da gecikmiş 300 | Taksit 300 kalır; gecikmiş 100 |
| İki işi de taksitli. İkinci işin kartının içinden 300 aldınız, sonra o işin malının tamamı geri geldi | Aynı 300 iki kartta da "Alınan" görünüyor | Bir kez, borcu süren kartta görünür |

- A (ÖNERİ): Düzelsin: iade yalnız kendi işinin kartını küçültsün, ödenen para önce vadesi gelenden düşsün.
- B: Sayı böyle kalsın; iade ederken program "müşterinin öbür taksit kartı da değişecek" desin.
- C: Böyle kalsın.

**KULLANICININ YANITI: A**

## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)
- 81: kartın borcu, kart AÇILIRKEN belliyse o anda bir kez yazılır; borcun ya da kartın tutarı sonradan değişse de kart o borcun kartı kalır. 2.5.8'den önce açılmış kartlar güncellemeden sonraki ilk açılışta bir kez doldurulur (2.5.8'den ÖNCE yapılmış fatura değişikliği bilinemez: bilinen sınır). Borç değişmez, yalnız Gecikmiş ve dağılım değişir.
- 81'in yazılmadığı yerler (bilinen sınır): tek borçtan küçük kart ve iki kartlı işin ilk kartı açılırken borcu belli değilse.
- 107: eski borç Borç Yaz ile girilmiş olsa da kartın tutarı tek bir açık faturaya eşitse kart o faturanındır (S120 = A'nın yalnız (b) örneği değişti; kartın tutarı hiçbir borca eşit değilse S120 ve S123 = C aynen).
- 77'nin eksik yolları: geri alınan POS tahsilatı, Değersiz Alacak satırı, Yeni Borç kartı, karttaki tutar / dağıtım / taşıma değişikliği ve faturanın çekinin çıkarılması; bunlardan sonra yazılmış mal iadesi yeniden paylaştırılır. Kilitli ya da devredilmiş yılın kartı yeniden kesilmez; elle yeniden bölünmüş karta dokunulmaz.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 104 · 105 · Son Aktarımlar › Geri Al bu kurala bağlanmadı (yazıldı) · faturasız stok iadesinin yazıldığı andaki duruma göre kesilmesi (S162 = B, S166 = B) · karttaki faturaya sonradan BAĞLI tahsilatın fazlasının eski borca gitmesi (S255 = A, S230 = A).
