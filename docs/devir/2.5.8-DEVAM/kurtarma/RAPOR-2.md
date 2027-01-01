# 2.5.8 / KURTARMA — rapor, 2–5. ADIM (15/1, 15/6, 15/2, 15/3)

Dal `ajan-258-kurtarma2` (yedek `claude/ajan-258-kurtarma2`), taban `4f43716fd`. Göç yok.

## 1. Sonuç
- **15/1 (S-258-31 = A):** silinen kaydedilmiş fatura kendi numarası, tarihi ve bütün etkileriyle (stok, cari, Kasa, çek, taksit kartı, iadenin kart payı, sipariş kalanı, bağlar) hiç silinmemiş gibi döner. Engel varsa (planın yedi engeli ve aşağıdaki) hiçbir şey yazılmaz; ileti ne olduğunu, nedenini ve ne yapılacağını yazar. 2.5.7 ve öncesinin silmesi bugünkü gibi "İptal Edildi" döner.
- **15/6 (S-258-33 = A):** carisi silinmiş stok satışı: "Önce cariyi geri yükleyin."
- **15/2 (S-258-32 = A):** birlikte silinen faturalar tek satır, "Hepsini Geri Yükle"; dönemeyenin nedeni yazar, o belge tek başına listede kalır.
- **15/3 (S-258-34 = A):** tek taksit, mahsup, banka hesabı (açılışıyla), POS tanımı, boş taksit grubu Silinenler'e girer ve döner. Personel kartı 30 gün durur, yalnız personel yetkisi görür; adı ve sayısı geçmişe ve Destek Dosyası'na yazılmaz.

## 2. Kabul tablosu (ikiz: biri silinip geri yüklendi, öbürü hiç silinmedi)
| Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|
| Açık, peşin, taksitli, çekli, alış, bağlı tahsilatlı, iade faturası: sil → geri yükle | "İptal Edildi", 6–9 sayı eksik | bütün sayılar aynı | aynı |
| Borç 600 (kartlı) + fatura 400 silinir; arada 500 iade; fatura döner | kart 100 | kart 500 | 500 |
| Borç 600 + kart 900 + fatura 400, iade 500; fatura silinmişken 600 borç silinir; fatura döner | fatura etkisiz | kart 800 | 800 |
| Devredilmiş dosya, 2027 faturası; araya Devri Yenile girer | etkisiz | ikiziyle aynı | aynı |
| 3 × 300 kartın taksidi silinmişken 200 iade; taksit döner | taksit dönmez | taksitler ikiziyle aynı | aynı |
| 5.000 silinmiş satırda liste | – | 0,42–0,51 sn | ≤ 1 sn |

## 3. Değişen dosyalar
- Yeni: `server/lib/invoice-restore.mjs` (silmenin değiştirdiği satırları saklar, yerine koyar).
- Sunucu: `routes/{invoices,trash,plans,staff,stock,cheques}.mjs`, `lib/{trash,trash-list,return-recut,period,stock-price,db,support-file,audit-catalog,audit-log}.mjs`, `lib/bank/{accounts,pos}.mjs`, `app.mjs`.
- İstemci: `admin.html`, `admin.js`, `admin.css`; silme pencerelerinde "Silinenler'den geri yüklenebilir" cümlesi (`hof-{core,invoices,plans,bank,bank-pos,staff}.js`).
- Komşu ajanların dosyası olabilecekler: `invoices.mjs`, `plans.mjs`, `stock.mjs`, `return-recut.mjs`. `return-recut.mjs`'te üç ek: geri gelen kart ölçüye alınır; silinip dönen taksit kartı "elle değiştirilmiş" saydırmaz; taksit Silinenler'deyken yapılamayan yeniden paylaştırma taksit dönünce yapılır.
- Testler: yeni `fatura-geri-yukle-258` (33), `fatura-geri-yukle-devir-258` (2), `birlikte-geri-yukle-258` (6), `silinenler-yeni-turler-258` (17); genişleyen `silinenler-arama-258`, e2e `senaryo-silinenler-258`, ikiz üretecine 8 yol; `bank-post-izinli.json` +5. package.json / ci.yml / release.yml satırı gerekmedi.

## 4. Beklentisi değişen test
Hepsi S-258-31 = A (fatura "İptal Edildi" değil etkileriyle döner): `silinenler-donem-kilidi-244` (2), `numara-silinen-244` (1), `numara-silinen-tarih-244` (1), `fatura-217` (1), `silme-kaydi-257` (1).
Görev listesinde OLMAYAN, aynı karar: `iptal-ters-kayit-255` madde 21, `buyuk-defter-255` B18, `ertelenen-224` (2), `iade-oturum-tek-satir-258` ET-27 (1). Yapısal: `kapi-para-245` izinli uç listesine `restore-batch`; e2e `senaryo-217`'de birlikte silinen 3 belge tek satır (S-258-32 = A).

## 5. Kırmızı / mutasyon / rastgele
- Eski kod (`4f43716fd` ayrı kopyası): `fatura-geri-yukle` 33'ün 32'si, `birlikte` 6 / 6, `yeni-turler` 15 / 15 (sonra eklenen 2'si eski kodda koşulmadı), `fatura-geri-yukle-devir` 2'nin 1'i kırmızı (oturum reddi eskiden de vardı).
- Elle mutasyon 21: 18 yakalandı (17'si testle, 1'i yalnız rastgele ikizle). Yaşayan 3 (`invoices.mjs` restoreEffects: `keepFreed`, `past` ayrımı, `settleGrown`) 31 testte ve 420 dizide fark vermedi → SONRAKİ SÜRÜME (eksik test).
- Rastgele ikiz: fatura yolları tohum 41, 43 (240'ar): aynı 437, FARKLI 0, karşılaştırılmayan 43. Taksit + mahsup tohum 21–26 (300'er): aynı 1.156, FARKLI 0, karşılaştırılmayan 644. Son kodda 22, 41, 43 yeniden koşuldu, sayılar aynı. Karşılaştırılmayanın nedeni: geri yükleme ya da dizinin bir adımı reddedildi (hiçbir şey yazılmaz): mahsup açık tutara sığmıyor 374, mahsubun belgesi değişmiş 43, taksidin kartı bu arada değişmiş 226, kurulamayan mahsup 1; faturada aslı silinmiş, miktar kalmamış, kilitli.
- Rastgele ikizin bulduğu, bu işte düzelen: silinmiş kartı geri getiren faturada 500; aynı taksidin ikinci kez yazılması; taksit Silinenler'deyken yazılan iade; silinip dönen taksitten sonra silinen iade; taksit silinmişken silinen tahsilat / borç / fatura. Komşu testin bulduğu: iade silinmişken devir yenilenince iade 2026 dosyasında iptal sayılıyordu; geri yükleme artık nedeniyle reddedilir (yoksa iki yıl ayrışırdı).

## 6. Denenen / denenmeyen / sınırlar
(Komşu testlerin çoğu son üç küçük düzeltmeden önceki kopyada koşuldu; düzeltmelerin dokunduğu testler, yeni testler ve ikiz son kodda.)
DENENEN: "Nasıl bozulur?" listesi (devredilmiş dosya, Devri Yenile oturumu, iki kişi, iki kez, yarıda kesilme, yetkisiz). Yeni testler UTC ve Europe/Istanbul. Komşu 439 test dosyası (bütün `*-258`, mutabakat, güvenilirlik, devir, Silinenler'e dokunanlar). Ekran: `silinenler-258` 128 / 128 (görüntülere bakıldı), `217` 69 / 69, `banka-210b` 90 / 90.
TABANDA DA KIRMIZI, aynı ileti (dokunulmadı): `toplu-200-258` taban 7, benim 7 ("isOwn is not defined"); `kart-iki-kismen-258` 2 / 2; `kilit4b2-iade-mahsup-252` 1 / 1; `t3hiz-esdegerlik-250` 2 / 2; e2e `izt3-250` 3 / 3 (test "kayıt" arıyor, ekran "borç" yazıyor), e2e `toplu-200-258` 2 / 2.
Kâhin-cari (`--mutasyonsuz`, 262 senaryo): taban 475 fark, benim 475 fark; çıktılar satır satır aynı. Kâhinin silinip dönen fatura / taksit / mahsubu kapsayıp kapsamadığı okunmadı; aynılık yalnız "bozulmadı" demektir.
DENENMEYEN: tam `npm test`, bütün e2e yığını, Windows, 100 binlik ölçüm, kâhin-defter.
BİLİNEN SINIR:
- Arada mahsubun yerini başka tahsilat aldıysa mahsup, kartı bu arada yeniden kurulduysa taksit geri yüklenmez; neden yazar.
- Silinmişken devri yenilenen Ocak iadesi geri yüklenmez; iade asıl faturadan yeniden girilir.
- Silinen personel kartı, silinmeden önce alınmış yedeklerde ve devredilmiş yılın arşivinde durur.
- Açılış kaydı dosyada bulunmayan banka hesabı açılışsız döner.
- Carisiyle silinen stok hareketinin cari satırı yeni kimlikle döner; sayı değişmez.

## 7. Yeni bulgu
Sorulacak yeni bulgu yok. Tabanın altı kırmızısı ana oturumun bilgisine (6. bölüm).

## 8. Kılavuz ve sürüm notu
Ekranda yeni: Silinenler'de Tür "Banka Hesabı ve POS", "Personel Kartları", "Faturalar ve Mahsuplar", "Tahsilat, Taksit ve Kasa"; birlikte silinenlerde "Hepsini Geri Yükle". Kılavuz: "Silinen fatura Yönetim › Silinenler'den kendi numarası ve tarihiyle geri yüklenir. Birlikte sildiklerinizi Hepsini Geri Yükle ile getirin. Silinen personel kartı 30 gün saklanır."
Sürüm notu: "Silinen fatura, taksit, mahsup, banka hesabı, POS ve personel kartı Silinenler'den geri yüklenir; birlikte silinen faturalar tek tuşla döner."
