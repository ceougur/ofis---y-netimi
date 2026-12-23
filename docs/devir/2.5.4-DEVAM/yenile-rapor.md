ANA YANIT HAZIR: 63afe8652 (18:51 UTC)

# 2.5.4 `yenile` — rapor

Taban t254-birlesik4 (7ad1981a7). Yedek dalı claude/ajan-254-yenile. Kod son commit: 63afe8652.

## Değişen davranış (önce → sonra)
1. Taksitli faturaya oturumda iade / iptal: Bitir "1 kart … iki yerde" diye duruyordu → geçer. 1.200'lük fatura (3 × 400, 400 tahsil), 300 iade → kart 900, kalan 500. 700 + 300'lük kartta 700 iade → yeni yılda tek taksit 300.
2. Oturumda girilip silinen Ocak kaydı (gider, çek, POS, Şüpheliye Al, planlı banka işlemi): "kesim gününden sonra" diye duruyordu → geçer. Silinmezse durur; sayı işlem başına yazılır (gider: 2 kayıt → 1 kayıt).
3. Düzeltip geri alınca (25 → 35 → 25; iade → iptal): yine duruyordu → geçer.
4. Yeni yılda 50 tahsilat bağlanmış taksit oturumda kalkıyorsa: "iki yerde" → kendi nedeni, "Kalkan Taksite Yeni Yılda Tahsilat Bağlı".
5. Valörü Ocak'a düşen Aralık POS'u: "kesim gününden sonra N kayıt" → "taşınan kalem", satışın günü, tutarı, carisi, bankaya geçiş günü.
6. Birden çok neden birlikte yazılır (önce yalnız ilki).
7. Oturumda 30.11'e alınan Dönem Kilidi geri konmadan Bitir: saklanan oturum kaynağı 30.11'de kalıyor, 10.12 tarihli iadeli Bitir duruyordu → Bitir kilidi 31.12'ye kendisi koyar; sonuç elle konmuş hâlle aynı. Konamazsa Bitir başlamaz (409), oturum açık kalır.
8. Bitir sırasında bekleyen kilit isteği → 409 "Düzeltme oturumu bitirildiği için Dönem Kilidi değiştirilmedi." Kilidi yazılmış istek 200 alır.
9. Program kapanınca açık düzeltme oturumunun dosyası serbest kalır.
10. Bitir onayı: "bitirmeden önce … almanız önerilir" → "Bitir, kilidi yeniden 31.12.2026 gününe alır."

## Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1 | renew.mjs DEVIR_TOUCHED.plans += invoice_id | Y1, Y2, Y6, Y22 | bitti |
| 2 | plan_items: silinen / değişen kuralı, heldInstallments | Y3–Y6c, Y14, Y17, Y23 | bitti |
| 2b | contentCols: damga farkı değişiklik değil | Y4, Y19–Y21, Y23, D1 | bitti |
| 3 | splitLate, DEAD_TRACE | Y7–Y11, Y24 | bitti |
| 4 | iletiler.mjs, routes/devir.mjs ek nedenler | iletiDenetimi her durakta | bitti |
| 5 | ledger.mjs restoreSessionLock, devir.mjs restoreJobLock | Y12 a/b, Y13, kilit-konamadi | bitti; "elle konmuş" ile aynı |
| 6 | ledger.mjs changeLock ended() | Y15 (iki bekleme noktası) | bitti |
| 7 | app.mjs close | Y16 | bitti (Windows'ta koşulmadı) |

## Kırmızı / yeşil
- Yeni kod, 8 dosya: UTC 111/111, Europe/Istanbul 111/111, çıkış 0 (kanıt yenile-son-*).
- Eski kod, iki yeni dosya: 30 testte 29 kırmızı, çıkış 1 (yenile-eski-kod-kirmizi). Geçen tek test Y24: eski davranışın korunduğunu tutar (M8'i yakalar).
- Nedenler: Y1, Y3, Y6, Y22, D1 "1 kart … iki yerde"; Y4, Y14, Y23 iletide kart adı yok; Y7, Y21 "kesim gününden sonra"; Y11 yanlış neden; Y12a kaynağın kilidi 30.11; Y12b Bitir durdu; Y15 istek 200 aldı (409 değil); Y16 dosya açık kaldı.
- Y17 ve Y18 eski kodda ikiz karşılaştırmasında düşer (silinen taksit yeni yılda kalıyordu; Y18 önceki düzeltmeler uygulanmadığı için). Y13 eski kodda kendi konusuyla değil, Y12a'nın bıraktığı 30.11 kilidi yüzünden kırmızıdır; dişi M11.
- Eski kodda Y15'in zorlaması 500 değil 200 verdi: iş emrindeki genel 500 bu zorlamayla yeniden üretilemedi.
- Değişen alanın 25 dosyası (commit 844485b29): 330/330, iki TZ, çıkış 0. Sonraki iki commit'te bunlardan 8'i yeniden koşuldu.

## DERS 59
Yanlış yollar iki yeni test dosyasının başında yazılı. Taksitler 700 + 300 seçildi: "tutarı kıs", "taksiti sil", "son taksitten düş" yolları farklı sayı verir. Y1'de vadeler 15.12 / 15.01 / 15.02 (iş emrinde 15.02 / 15.03); iadeler K gününde, çünkü iade serisi tarih sırası ister.

## Mutantlar (14; kanıt yenile-mutant.txt)
| Mutant | Yakalayan |
|---|---|
| M1 invoice_id listede yok | Y1, Y3, Y5, Y6, Y6c, Y18, Y22 |
| M2 damga listesi boş | Y4, Y9, D1 |
| M3 taksitin açılış damgası sayılır | ilk turda YAŞADI → Y23 eklendi |
| M4 silinen taksit yeni yılda kalır | Y3, Y6, Y17 |
| M5 bağlı tahsilat denetimi yok | Y5, birlikte |
| M6 silinen taksitte aynılık denetimi yok | ilk turda YAŞADI → Y23 |
| M7 "yeni yılda yok" durağı yok | Y14 |
| M8 ölü izde taban denetimi yok | ilk turda YAŞADI → Y24 |
| M9 kaldırılan karta bağlı tahsilat denetimi yok | Y6c |
| M10 kilit geri konmaz | Y12, Y13, Y15, kilit-konamadi |
| M11 kilit her Bitir'de yazılır | Y13 |
| M12 bekleyen istek denetimi yok | Y15 |
| M13 kapanışta örnek açık | Y16 |
| M14 kilit konamazsa Bitir sürer | kilit-konamadi |

## İLETİ TABLOSU (oturum açıkken; Nereye: Yönetim › Yıl Sonu Devri › Düzeltme Oturumuna Dön)
| Neden | Önce | Sonra |
|---|---|---|
| iki-yerde · Aynı Kayıt İki Yerde Değişti | Ne oldu: "1 kart (cari, ürün, banka hesabı ya da taksit kartı) hem … değiştirilmiş" | "“Kart” taksit kartı (cari “Ad”) hem düzeltme oturumunda hem devirden sonra yeni yılda değiştirilmiş" (en çok 5 ad, sonra "ve N kart daha"). Adım 1'e "(kart düzeltmesi, iade)"; adım 3 "Kartın bilgisini ya da iadeyi …"; YENİ adım 4 "Değişiklik geri alınamıyorsa (ör. iptal edilmiş fatura) oturumu Vazgeç ile kapatıp Devri Yenile'yi yeniden başlatın" |
| taksit-tahsilati · Kalkan Taksite Yeni Yılda Tahsilat Bağlı | yoktu (iki-yerde) | Ne oldu: "“Kart” taksit kartı (cari “Ad”): 15.01.2027 vadeli 700,00 TL taksit düzeltme oturumunda kalkıyor, ama bu taksite yeni yılda 04.01.2027 günü 50,00 TL tahsilat bağlanmış". Neden: "Taksit ya da kart kalkarsa ona bağlı tahsilat karşılıksız kalır; hangi taksiti kapatacağına program karar veremez". Adımlar: düzeltmeyi geri al → Bitir → düzeltmeyi yeni yılda gir → geri alınamıyorsa Vazgeç |
| tasinan-kalem | "… bankaya geçmemiş POS satışı kümesini değiştiriyor" | sonuna ": 30.12.2026 tarihli 150,00 TL POS satışı (cari “Ad”, bankaya geçiş günü 04.01.2027)"; son adıma "ya da geri alınamıyorsa (ör. bankaya geçiş fişi yazılmış POS satışı)" |
| k-sonrasi | "tarihli N kayıt" (satır sayısı) | N = işlem sayısı; adım 4'e "ya da kaydı sildiğiniz hâlde bu ileti sürüyorsa (ters kaydedilmiş fiş, iptal edilmiş fatura)" |
| kilit-konamadi · Dönem Kilidi Geri Konamadı | yoktu | "Düzeltme oturumunda geriye alınan Dönem Kilidi 31.12.2026 gününe geri konamadı[: engel]". Neden: "Geçen yıl kilitli devredilmişti; kilit geri konmadan düzeltmeler uygulanmaz". Adımlar: oturumda şeritten elle koy → Bitir → sürerse Vazgeç ve destek. Nereye: Devir Düzeltme Oturumu şeridi › Dönem Kilidi |

## Ekran
senaryo-msux-253 (6 yeni denetim) 24/24; senaryo-d5t2-yenile (değişmedi) 75/75. Görüntüler okundu: yenile-ekran-07 (onay cümlesi), -09 (durma kartı, kart ve cari adıyla), -10 (iade geri alınınca Devir Yenilendi). Yeni senaryo dosyası yok; CI listesine eklenecek bir şey yok.

## KOMŞU LİSTESİ (ana oturum için)
Geniş desen (period-lock dahil) 200'ü aşkın dosya verir. Asıl komşular: test/devir-*.test.mjs, test/donmus-defter-*.test.mjs, test/kilit*.test.mjs, test/msux-oturum-kilidi-253, test/son-mm1-*, test/kta2-*, test/donem-213, test/silinenler-donem-kilidi-244; e2e: senaryo-d5t2-yenile, -d5t2-v251, -devir-254, -kilit-bekleme-254, -donem-kilidi-ilerleme-250, -kilit-iletileri-253, -msux-253. Komut:
`git grep -lE "renewNewYear|sessionDiff|yenile-k-sonrasi|yenile-iki-yerde|DEVIR_TOUCHED|yenile/bitir|period-lock" -- test server client`

## ALAN DIŞI
- app.mjs: kapanışın yanında restoreRenewLock bağlama satırı da değişti (Bitir'in oturum örneğine ulaşması için gerekli).
- test/son-mm1-ileti.test.mjs: yeni ileti kodu açık listeye eklendi. test/e2e/senaryo-msux-253.mjs: yeni adımlar, bir cümle beklentisi.

## İŞ EMRİNDE OLMAYAN EKLEME (değerlendirilsin)
- Y6c: oturumda iptal edilen faturanın kartına yeni yılda tahsilat ya da çek bağlanmışsa Bitir durur. Madde 1'den sonra bu kart sessizce kaldırılacak, tahsilat karşılıksız kalacaktı; S-254-D2-1 = A'nın aynı gerekçesiyle durduruldu.

## Tek seferlik inceleme (kalıcı test değil)
700'lük taksite yeni yılda 50 bağlı, oturumda 680 iade (taksit 20'ye iner, kalkmaz): Bitir geçer; 50'nin 20'si ilk taksiti kapatır, 30'u sonraki taksite geçer; kart 320, kalan 270, cari 270, mutabakat tamam. Para kaybı yok, durak gerekmiyor.

## KULLANICIYA SORULMALI / BAŞ MİMAR KARARI GEREKİYOR
Yok.

## Kılavuz cümlesi (yazılmadı)
"Düzeltme oturumunda Dönem Kilidi'ni geriye aldıysanız Bitir, kilidi eski gününe kendisi alır." Kılavuzdaki "Düzeltmeden sonra aynı yerden kilidi yeniden yıl sonuna alın." cümlesinin yerine geçebilir (o yol da çalışmayı sürdürüyor).

## BİLİNEN SINIR
- Bankaya geçiş fişi yazılmış POS satışı oturumda silinse de fişin ters kaydı kalır; Bitir durur, ileti Vazgeç yolunu yazar (Y11a). İptal edilmiş Ocak faturası da böyledir.

## DENENMEYEN / DOĞRULANMADI
- Windows (Y16 dosya serbestliği yalnız Linux'ta; CI'de görülmeli). Tam npm test, e2e yığını, kâhin, hız, büyük veri: ana oturumda.
- Genel 500'ün eski kodda yeniden üretimi (yukarıda).
- Eski sürüm (2.5.1–2.5.3) dosyasında Devri Yenile; 001 şirketinde bu hücreler (yalnız devir-ktapos2 001'de koştu).
- Mutantlar son iki commit'te yeniden koşulmadı (o commit'ler yalnız test ve bir ileti cümlesi).

## SONRAKİ SÜRÜME
Yok.

## Commit'ler
2290b19e4 (a, b) · 0026cb823 (c) · 844485b29 (testler, ekran) · 6bf1ece16 (Y23, Y24) · 63afe8652 (ileti cümlesi) · ardından rapor ve kanıt.
