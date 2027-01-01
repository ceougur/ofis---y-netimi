# BAĞIMSIZ KONTROL — iki-kart: Bir işin iki taksit kartı tek kart gibi; kilit kalkınca iadenin baştan paylaştırılması

Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.

- YENİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y8` (içinde sürümün öbür paketleri de var; onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur.)
- ÖNCEKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/y4k` (bu farklardan hemen önceki ortak ağaç: "bugün" yazan örnekler burada üretilir)
- ESKİ ağaç: `/tmp/claude-0/s/464153500745/scratchpad/kabul258/teklif-sunucu/eski` (müşterideki 2.5.7)

## FARK (bu paketin bütün kodu; test dosyalarını da aynı aralıkta `-- test` ile okuyun)
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 0cc1838cb -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 7725f8ccf -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 1b3c3ab6d -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 99f7cd836 -- server client bulut`
- `git -C /tmp/claude-0/s/464153500745/scratchpad/kabul258/y8 show --format=%h 314e96602 -- server client bulut`

## BU PAKETTEKİ SATIRLAR
- 100'ün altı satırı (76, 87 ve 62, aynı kuralın önceden onaylanmış hâlleridir)

## BAKILACAK YERLER (yön verir, sınırlamaz)
- ölçü 1: açık kartların Kalan toplamı = borç; ölçü 2: Ödenen'lerin toplamı alınan parayı aşmaz; ölçü 3: iki kart = tek kart; ölçü 4: devirli = kilitli = (kilit kalkınca) açık yıl; ölçü 5: TEK KARTLI müşteride hiçbir sayı ÖNCEKİ ağaçtan farklı çıkmaz (gerileme araması: en önemli ölçü) · tek kartlı iade, Mahsup Et, kısmen bölünmüş kart, faturanın kendi kartı, kaporalı, indirimli, kapatılmış kart, üç kart, iki iş × iki kart, alış kartı (tedarikçi) · iade: kısmi, tam, iki iade, nakit geri ödemeli, faturasız stok iadesi; iptal, küçült, sil + geri yükle · Mahsup Et: fatura, çek, tedarikçi faturası; geri al; kartlardan önce / sonra, iki kartın arasında; alış kartlardan önce kesilmiş · kilit: konma, kalkma, yeniden konma, başka güne alma; devir, Devri Yenile, ikinci devir · çok iadeli müşteride kilidi kaldırmanın süresi

## KULLANICININ YANITLADIĞI SORULAR (kullanıcının gördüğü hâliyle AYNEN)

### S-258-100 · İade ve Mahsup Et iki taksit kartına bölünmüş işte yanlış taksitten düşüyor (FREN SORUSU)
Uç durum: bir işin borcunu iki ayrı karta bölmek ya da yıl kilidini sonradan kaldırmak gerekir. Borç altısında da doğru; 1. ve 4. satırı 2.5.8'in kendi değişikliği bozdu.

| | Bugün | Doğrusu | 2.5.7 |
|---|---|---|---|
| 1. 600'lük fatura iki kartta (400 · 7 Mart, 200 · 5 Şubat); yıl kilitliyken 300 iade; sonra kilit kaldırıldı: kartların Kalan toplamı | 100 | 300 | 300 |
| 2. Aynı müşteri, yıl açıkken 300 iade: 20 Şubat Gecikmiş | 200 | 0 | 200 |
| 3. Birinci iş 600; 500'lük ikinci iş iki kartta; 250 Mahsup Et: 26 Ekim Gecikmiş | 550 | 350 | 550 |
| 4. Yanlış girilen 300'lük ödeme silindi, sonra kilit kaldırıldı: 20 Şubat Gecikmiş | 400 | 300 | 300 |
| 5. İadeden sonra yanlışlıkla silinen 100'lük kart tahsilatı Silinenler'den | geri gelmiyor | geri gelsin | geliyor, Gecikmiş yanlış (200; doğrusu 300) |
| 6. Kilitli yılda 300'lük ikinci işin iadesi: iki karttaki Ödenen toplamı (alınan 150) | 300 | 150 | 350 |

- A (ÖNERİ): Son bir tur. Bir işin iki kartı tek kart gibi çalışsın (önce vadesi gelen taksitten düşsün); kilit kalkınca iade kartlara baştan paylaştırılsın. Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır.
- B: Yalnız 1 ve 4 düzelsin (2.5.7'deki doğru hâle dönsün); kalanı uç durum, böyle kalsın.
- C: S-258-76 geri alınsın: yıl kapandıktan sonraki iade 2.5.7'deki gibi en eski borcu kapatsın.

**KULLANICININ YANITI: A**

### S-258-76 · Yıl devrinden (ya da dönem kilidinden) sonra gelen iade hangi karttan düşsün
Uç durum değil. Müşterinin iki taksitli işi var. 1. iş 600: 10 Şubat 300, 10 Nisan 300. 2. iş 500: 5 Şubat 300 (alınmış), 7 Mart 200. Yıl devredildi; 10 Ocak'ta 2. işten 400'lük mal geri geldi. Borcu 400, doğru.

| | 1. kart Kalan | 2. kart Kalan | 20 Şubat Gecikmiş |
|---|---|---|---|
| Bugün (2.5.7'de de böyle) | 300 | 100 | 0 |
| İade kendi işinin kartından düşseydi | 400 | 0 | 100 |

- A (ÖNERİ): Yeni yılda da kendi işinin kartından düşsün; yıl içindeki iadeyle (S-258-62 = A) aynı olsun.
- B: Bugünkü gibi kalsın: önce en eski borcu kapatır.
- C: Uç durum, böyle kalsın; kılavuza bir cümle yazılsın.

**KULLANICININ YANITI: A**

### S-258-87 · Bir işte iptal ya da iade olunca öbür işin taksit kartı da değişiyor (FREN SORUSU: S-258-62 ailesi iki kez düzeltildi)
Uç durum. Dört hâli var.

(a) Taksitleri daha yazılmamış iş. Müşterinin iki işi var. Birincisi 500 TL: kartı açıldı, taksitleri daha yazılmadı. İkincisi 600 TL: kartı 10 Ekim, 10 Kasım, 10 Aralık 200'er taksit. Birinci işin faturası iptal edildi.

| | Borç | İkinci işin kartı | 15 Ekim Gecikmiş | 15 Kasım Gecikmiş |
|---|---|---|---|---|
| Bugün | 600 | kapandı | 600 | 600 |
| Birinci işin taksitleri yazılmış olsaydı | 600 | duruyor (kalan 600) | 200 | 400 |

(b) Mahsup Et ile tamamı kapatılmış iş. Aynı iki iş (500 ve 600); müşteriden 500 TL'lik mal alıp Mahsup Et'le birinci faturayı kapattınız, sonra o faturayı iptal ettiniz.

| | Borç | Birinci işin kartı | İkinci işin kartı | Kartların toplamı |
|---|---|---|---|---|
| Bugün | 100 | açık, kalan 100 | Toplam 500, kalan 100 | 200 |
| Mahsup Et'e basmasaydınız | 100 | kapandı | Toplam 600, kalan 100 | 100 |

(c) Mahsup Et ve iade aynı işte. Birinci iş 900 (10 Kasım, 10 Aralık, 10 Ocak 300'er taksit), ikinci iş 500 (1 Kasım 250, 10 Şubat 250). Birinci işe 250 TL Mahsup Et yaptınız, aynı işten 300 TL'lik iade geldi. Sıraları değişse de olur.

| | Borç | Birinci işin kartı | İkinci işin kartı |
|---|---|---|---|
| Bugün | 850 | kalan 600 | kalan 250 |
| Olması gereken | 850 | kalan 350 | kalan 500 |

Kartta da 250 "Tahsil Edilen" görünüyor; oysa para alınmadı, Mahsup Et yapıldı.

(d) Bir işin borcu iki karta bölünmüşse. Birinci iş 600 (21 Ekim 300, 22 Kasım 300). İkinci iş 500, iki ayrı kartta: 300 (5 Ekim) ve 200 (7 Kasım). İkinci işin ilk kartından 100 alındı, sonra o işten 400 TL'lik mal geri geldi.

| | Borç | Birinci işin kartı | İkinci işin kartları | 26 Ekim Gecikmiş |
|---|---|---|---|---|
| Bugün | 600 | kalan 500 | kalan 0 ve 100 | 200 |
| İkinci iş tek kartta olsaydı | 600 | kalan 600 | kalan 0 | 300 |

- A (ÖNERİ): Bir işte yapılan iptal ya da iade yalnız o işin kartını değiştirsin (a: 200 / 400 · b: kartların toplamı 100 · c: 350 ve 500 · d: 600 ve 0).
- B: Program iptalden ve iadeden önce hangi kartların değişeceğini yazıp sorsun; siz karar verin.
- C: Uç durum, böyle kalsın.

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
- KULLANICI bu aile için AYNEN şunu kabul etti: "Son bir tur … Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır." → yeni bir uç durum bulursanız yine yazın (sınıfı ve `ucDurum: true`); günlük işte çıkan yanlış sayı ya da 2.5.7'de doğru olanın bozulması ise uç durum değildir, açıkça söyleyin.
- 100: bir işin borcu iki karta bölünmüşse iade, Mahsup Et ve kart seçilmeden alınan para iki kartın taksitlerine TEK LİSTEYMİŞ gibi vade sırasıyla yazılır; ölçü: aynı işlemler tek kartta yapılsaydı taksit taksit kalan, kartların Kalan toplamı ve her günün Gecikmiş'i aynı çıkar. Kartların açılış sırası sonucu değiştirmez.
- İki kartın aynı işin kartı sayılması, kart açılırken borcu belliyse olur; hangi borcun kartı olduğu belli olmayan kartlarda 2.5.7'deki davranış kalır (S-258-66 = A).
- Kilit (Dönem Kilidi ya da yıl sonu devri) DURURKEN kartın Tutar'ı küçülmez (KS41-2 = B), yalnız Kalan'ı kendi işinden düşer. Kilit kalkınca işin bütün kartları, iade hiç kilitli yazılmamış gibi baştan paylaştırılır (KS42-4 = A); kilit yeniden konunca eski hâline döner. Kilitliyken yazılan iadede işin bütün kartları nota alınır.
- İadeden sonra taksitleri elle yeniden bölünmüş karta dokunulmaz. Silinen ödemenin geri yüklenmesinde sonraki iadeler yok sayılarak ölçülür, sonra yeniden kesilir.
- BİLİNEN SINIR ya da yanıtı verilmiş konu, bulgu değildir: 75 (karttan kalanından fazla para) · 78 · 79 (çok işli dizide serbest kalan paranın hangi öbür karta yazıldığı) · 86 (dört satır) · 90 · 104 · 105 · kilit dururken aynı işte Mahsup Et ve iade varsa Ödenen / İade sütunlarının bölünüşü (kalanlar doğru) · kilitliyken önce stoktan, sonra faturadan yazılan iki iade · silinen "Mevcut Borç" kartından sonraki iadenin yeri (2.5.7'de de böyle) · güncellemeden önce kilidi kalkmış kartın kendiliğinden değişmemesi · kilit kalkınca iki karttan hangisinin küçüldüğünün açılış sırasına bağlı olması (toplam aynı).
