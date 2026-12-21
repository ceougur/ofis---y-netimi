ANA YANIT HAZIR: 08602f8b5 (07:29 UTC 21.12.2026; kanıt commit'i bunun üstünde)

# P1e raporu (2.5.3; ajan p1e; taban t253-p1e-taban = 71360f6f6)

SÜREN KOŞU: YOK (bütün koşular bitti; sonuçlar 'Koşu sonuçları' bölümünde, kanıt docs/kanit/2026-12-21/p1e-*).

## Değişen gözlenebilir davranış (önce → sonra)
1. HIZ (madde 1) — kapının süzgeç yolu (cari havale tahsilatı, Bu Hesaba Ata, Banka Fişi, Bankaya Tahsile Ver ve Cari Listesi'nin cari kimlikli her okuması): "kilit varken yazılmış iadenin
   kartta tuttuğu payı olan kartlar" kümesi önce bütün şirketin etkin satış iadelerini dolaşıyordu (SEARCH r USING INDEX idx_invoices_status — tam tarama); sonra yalnız istenen carilerin
   faturalarından okunur (idx_invoices_account → idx_invoices_original). Sonuç kümesi aynı (eşdeğerlik hücresi). Ekranda sayı değişmez. Yeni indeks / göç YOK.
2. İADE BELGESİNİN AÇIĞI (madde 2, sınıf b) — kilit YOKKEN yazılmış satış iadesi, taksitli faturanın kendi kartının açığını aşarsa artan alacak yeniden iade belgesinin açığıdır (P1b2'den
   önceki ve 2.5.0 karar (4) / K1 hâli): Fatura kartı, Faturalar listesi, Açık Faturalar raporu.
   Örnek P2o: fatura 900 (3 × 300 kendi kartı), kart tahsilatı 600, iade 600 → iade belgesi açığı P1b2 ile 0 → P1e ile 300; kart 600 / 600 / 0 ve bakiye −300 değişmez.
   Örnek N15: R1 açık 0 → 1.000, R2 açık 0 → 700; bakiye −2.200, fatura açığı 0, kart kalanı 0 değişmez.
   Kilit VARKEN yazılmış iade (KS41-1 = B) aynen: artan carinin avansı, iade belgesinde açık 0 (test/p1b-iade-taksit-253 yeşil).
3. Program değil, test: mutabakat motoru (programın tutarlılık denetimi) KS41-3 = A'yı tanır (aşağıda MODEL DEĞİŞİKLİĞİ); birlesik-tur2 sınaması KS41-5 = A ile kurulur.

## Değişen dosyalar
- server/routes/invoices.mjs (keptPlanIds — cari listeli dar sorgu), server/routes/accounts.mjs (ids'li çağrı listeyi verir)
- server/lib/obligation-queue.mjs (assemble: iade belgesinin açık gösterimi yalnız kilit varken yazılmış iadede sıfırlanır)
- test/mutabakat/motor.mjs (KS41-3 = A payı — üç denetim noktası), test/birlesik-tur2-yaris-250.test.mjs (KS41-5 = A), YENİ test/p1e-kapi-plan-esdegerlik-253.test.mjs

## Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1 HIZ — banka-210-kapi-plan 4 alt test | keptPlanIds(accountsJson): ids'li çağrıda carinin faturası → iadesi (CROSS JOIN, +status / +kind); listesiz çağrı AYNEN | banka-210-kapi-plan 4/4; p1e-kapi-plan-esdegerlik-253 2/2 (devirsiz 5 cari × 16 alt küme, devirli 2 cari × 3) | YEŞİL iki TZ |
| 2 banka-210-gg2-hiz | sınıf (a) — motor modeli KS41-3 = A metninden | gg2 5/5 | YEŞİL iki TZ |
| 2 banka-210-hiz-esdegerlik tohum 21 | sınıf (a) — aynı model değişikliği | 11/11 | YEŞİL iki TZ |
| 2 birlesik-tur2-yaris-250 | sınıf (a) — KS41-5 = A; tahsilat kart açıkken, kapanış günü eski veri | 6/6 | YEŞİL iki TZ |
| 2 iade-kapama-k1 N15 | sınıf (b) — program düzeltildi (obligation-queue) | iki dosya 34/34 (k1 + izt) | YEŞİL iki TZ |
| 2 izt-izleyen-tur-250 P2o | sınıf (b) — aynı düzeltme | (yukarıda, aynı koşu) | YEŞİL iki TZ |

Kanıt: docs/kanit/2026-12-21/p1e-yedi-UTC.* ve p1e-yedi-Europe-Istanbul.* (7 dosya, 62/62, 0 başarısız / iptal / atlanan; commit 08602f8).

## Madde 2 — sınıflama tablosu
| Dosya · alt test | Eski beklenti | Gelen (taban) | Sınıf | Dayanak | Hangi yanlış kod yeni beklentiyi geçerdi (ders 59) |
|---|---|---|---|---|---|
| banka-210-gg2-hiz (motor, işlem 150) | motor: kart FIS…05 Toplam 154,40 (hedef), kartın kendi kalanı = fatura hedefi | kart Toplam 870,23 / kendi tahsilatı 0; görünen Ödenen 870,23 (taksitler 06.19 bağsız Tahsilat ile kapalı), fatura açığı 0 | a (motor modeli) | KS41-3 = A AYNEN: "kilit yokken küçültme kartın açığını aşarsa ödenmiş taksit kartta kalır: Toplam 300 / Ödenen 300 / Kalan 0"; sorunun örneği "10.12 BAĞSIZ tahsilat 300 TL (1. taksit kapanır) … A: ödenmiş 1. taksit kartta kalır — kart Toplam 300, Ödenen 300". Bu veride: kartın taksitlerinin tamamı (870,23) iadeden önce bağsız tahsilatla ödenmiş → kart küçülmez, Toplam 870,23 = program. Kanıt: tabanda KS41-3 tabanı kaldırılınca (mutant kopyası, keep = 0) gg2 5/5 yeşil — kırmızının TEK nedeni bu kural. | Kartı hiç küçültmeyen kod: pay görünen bağsız Ödenen'le sınırlı → kartın ödenmemiş kısmı küçülmezse motor kırmızı (mutant M6 aşağıda). |
| banka-210-hiz-esdegerlik tohum 21 (işlem 100) | motor: kapalı kart T21 Toplam 109,72 | 784,13 / 0 (taksitler 06.16 bağsız Tahsilat 392,06 + 392,07 ile kapalı) | a (motor modeli) | KS41-3 = A (aynı cümle); kart 784,13'ün tamamı bağsız parayla ödenmiş → kartta kalır = program | aynı |
| birlesik-tur2-yaris-250 (b) taksit | kapalı karta 10.10 tahsilat 200 | 409 plan-closed | a | KS41-5 = A AYNEN: "kapalı karta Taksit Tahsilatı girilemez; düzenlenmiş kartta sınır düzenlenmiş tutar". Kararın sayısı: 409 plan-closed, karta satır eklenmez (yeni hücre: status / code + satır sayısı 1). Sınamanın asıl konusu (kapalı karttaki VAR OLAN tahsilatın düzeltmesi yoldayken kilit → 409 period-locked, "Bu kart 08.10.2026 tarihinde kapatıldı", tutar 100) AYNEN; tahsilat kart açıkken yazılır, kapanış günü eski veri gibi 08.10 (close_rule '2.4.9' ile aynı yol). P1b2 öncesi kopyada (t253-p1b-taban2) yeni hücre 200 ile kırmızı (docs/kanit/2026-12-21/p1e-eski-p1b2once-birlesik.txt). | Kapalı karta tahsilatı 200 ile kabul eden kod → kırmızı (eski kod); satırı yazıp 409 dönen kod → satır sayısı 2 → kırmızı. |
| iade-kapama-k1 N15 | iade açıkları 1.000 / 700 | 0 / 0 | b | KS41-1 = B YALNIZ "kilit VARKEN yazılmış" iadeyi söyler; bu veride kilit yok. Kilitsiz hâlde kural K1 (2.1.0; testin başı) + karar (4) 2B-S3 = A. KS41-3 = A metni sayıların iki okumada AYNI olduğunu söyler: "Her okumada AYNI: cari bakiye 700 …, F açık 0, D açık 700, kart Kalan 0 … AYIRAN: kartın Toplam / Ödenen sütunları" — B sütunu 2.5.1 programı; 2.5.1'de (ve P1b2 öncesi kopyada) N15 1.000 / 700 → KS41-3 = A'nın bu verideki sayısı da 1.000 / 700. P1b2 assemble'daki iade gösterimini "kilitli ya da kilitsiz" uyguladı → hiçbir karar 0 / 0 vermiyor. Kök: obligation-queue assemble ownCardReturn kilit işaretine bakmıyordu. | Kilit işaretini okumayan gösterim (P1b2 hâli) → N15 / P2o kırmızı; hiç sıfırlamayan gösterim → p1b-iade-taksit KS41-1 kırmızı (mutant M5). |
| izt-izleyen-tur-250 P2o | iade belgesi açığı 300 | 0 | b | Aynı: kilit yok; karar (4) 2B-S3 = A ("küçülme kartın açık kalanını aşarsa fazlası carinin avansı" — 2.5.0'da iade belgesinin açığı 300 olarak; aynı kararın kapsayan kart eşi P2a / P2k bugün de 300, d55 B2); KS41-3 = A yalnız kart sütunlarını değiştirir (kart 600 / 600 / 0 testte zaten yeşil). | aynı |

Sınıf c: YOK.

## Madde 2 — MODEL DEĞİŞİKLİĞİ (test/mutabakat/motor.mjs; ayrı satır, gerekçe)
- Dayanak yalnız KS41-3 = A'nın metni ve sorunun örneği (yukarıda AYNEN). Model tek borç sırasını kurmaz (motorun S99 notu) → kartın taksitlerine düşen bağsız parayı bilemez. Yeni
  yardımcı `keptByMoney(p, m)` (async): kilit dışı (lockKept olmayan) etkin iadesi olan faturanın kendi kartında programın Toplam'ı modelin hedefinden YUKARIDA olabilir — en çok kartın
  taksitlerine düşen BAĞSIZ paranın payı kadar (kart penceresinin taksit satırlarındaki accountPaid toplamı — tek borç sırasında kart seçilmeden alınan tahsilatın / avansın payı; iadenin
  kapattığı pay HARİÇ) ve taksite kalanı aşmadan. Üç denetimde tanınır: kart karşılaştırması (Toplam; kart tahsilatı aynı olmalı), "taksitli faturanın açığı = kartın kalanı" değişmezi
  (yalnız yukarı yönde, aynı payla), Taksit Kartları raporunun Toplam'ı (kart kart aynı ölçüyle). Model durumu (hedef, planLeft, kapsayan kart hesabı) DEĞİŞMEZ — pay yalnız
  karşılaştırmada; aday kartta bir kart penceresi okuması (yalnız Toplam modelden büyükse).
- İlk sürüm (08602f8) payı "Toplam − görünen Kalan − kart tahsilatı" ile sınırlıyordu; görünen Ödenen iadenin kapattığı payı da içerdiği için gevşekti → cf813ba97'de accountPaid'e daraltıldı.
- SINIR (DOĞRULANMADI başlığında da): pay programın accountPaid'iyle sınırlanır; o sayının doğruluğu motorda değil cari kâhininde (KS41-3, k40-02 AB2). Bu motor değişikliği mutabakat /
  güvenilirlik testlerinin hepsini etkiler → ders 60: ana oturum koşar.

## EXPLAIN önce / sonra (docs/kanit/2026-12-21/p1e-explain-once-sonra.txt)
- ÖNCE ana: SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?) → SEARCH i USING INDEX sqlite_autoindex_invoices_1 (id=?)
- ÖNCE arşiv: SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?) → SEARCH a USING INDEX idx_archive_refs_src (src_table=? AND src_id=?)
- SONRA ana (listeli): SEARCH i USING INDEX idx_invoices_account (account_id=?) [LIST SUBQUERY json_each] → SEARCH r USING INDEX idx_invoices_original (original_id=?)
- SONRA arşiv (listeli): SEARCH r USING INDEX idx_invoices_account (account_id=?) → SEARCH a USING INDEX idx_archive_refs_src (src_table=? AND src_id=?)

## Eski kodda kırmızı (nedeni okundu) / yeni kodda yeşil
- t253-p1e-taban (ayrı kopya /root/destek-ortam/p1e/eski-taban): kapi-plan 4/4 kırmızı "süzgeç yolunda tam tarama" (idx_invoices_status); p1e-kapi-plan-esdegerlik 2/2 kırmızı "listeli okuma (B)
  = listesiz ∩ carilerin kartları" (taban listeyi yok sayar → A'nın kartı B'de) — docs/kanit/2026-12-21/p1e-eski-taban-madde1.txt. N15 "iade açıkları 1.000 ve 700" [0,0], P2o "0 !== 300" —
  p1e-eski-taban-n15-p2o.txt. gg2 / hiz-esdegerlik: girdi §2'deki motor iletileri (aynı taban).
- t253-p1b-taban2 (P1b2 öncesi; /root/destek-ortam/p1e/eski-p1b2once): yeni birlesik hücresi "kapalı karta yeni tahsilat: 200" ile kırmızı (5/6).
- Tabanda yeni birlesik dosyası 6/6 yeşil (değişiklik yalnız testte; KS41-5 tabanda var).
- Yeni kodda 7 dosya iki TZ 62/62.

## Mutantlar (ayrı kopya /root/destek-ortam/p1e/mutant; ham çıktı /root/destek-ortam/p1e/mutant-*.txt, mutant2-*.txt)
| Mutant | Değişiklik | Koşulan | Sonuç |
|---|---|---|---|
| M1 | keptPlanIds listeli dalı kapalı (eski tam sorgu) | kapi-plan + eşdeğerlik | ÖLDÜ 0/6 ("süzgeç yolunda tam tarama"; "listeli okuma (B)") |
| M2 | listeli ana sorguda +r.status = 'issued' yok | eşdeğerlik | ÖLDÜ 1/2 (devirsiz: C'nin iptal iadesi) |
| M3 | listeli arşiv kolu boş | eşdeğerlik | ÖLDÜ 1/2 (devirli: "listeli okuma (A)"); ilk denemedeki mutant yanlış yazılmıştı ([] && x → x), düzeltilip yeniden koşuldu |
| M4 | iade gösterimi kilit işaretine bakmaz (P1b2 hâli) | k1 + izt | ÖLDÜ 32/34 (N15, P2o) |
| M5 | iade gösterimi hiç sıfırlanmaz | p1b-iade-taksit | ÖLDÜ 6/7 ((B) KS41-1 = B) |
| M6 | kendi kart iadede hiç küçülmez (ownCard shrink yok) | gg2 + hiz-esdegerlik | YAŞADI 16/16 — EŞDEĞER bu veride: tabanın motoru + M6 da aynı tek kaydı veriyor (mutant-M6-eskimotor.txt: yalnız KS41-3 kartı) → bu 300 işlemlik verilerde kartın ÖDENMEMİŞ kısmını kesen kilitsiz iade yok. Aynı mutant izt + p1b'de ÖLDÜ 18/23 (P2o, P1o …) |
| M7 | Cari Listesi kimlikli çağrısı boş liste verir | eşdeğerlik (yeni uçtan uca hücre) | ÖLDÜ 1/2 ("A: kimlikli çağrı = listesiz çağrı") — ilk koşuda (hücre yokken) YAŞADI → hücre eklendi |

## DERS 59 TABLOSU
| Test | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| p1e-kapi-plan-esdegerlik devirsiz | listesiz küme = {A}; her alt küme listeli = kesişim; A 600 · B 600 · D 900 | kilit işaretsiz (B girer), durumsuz (C girer), kartsız fatura (E boş kimlik), listeyi yok sayan (A başka listede), kimlikli çağrıya boş liste (A 900) | iade ile asıl faturanın carisi farklı veri (program kurmaz) |
| p1e-kapi-plan-esdegerlik devirli | listesiz = {A}; listeli = kesişim | arşiv kolu boş | aynı |
| banka-210-kapi-plan | planda büyük tablo taraması yok | eski tam sorgu (M1) | — (sorgu planı ölçüsü) |
| birlesik-tur2 (b) taksit | yeni tahsilat 409 plan-closed, satır 1; var olanın düzeltmesi 409 period-locked, 100 | kapalı karta kabul (eski kod 200), yazıp 409 dönen (satır 2) | — |
| iade-kapama-k1 N15 / izt P2o | iade açıkları 1.000 / 700; 300; bakiye −2.200 / −300 | kilit işaretsiz gösterim (0 / 0, 0), alacağı düşüren kod (bakiye ayrıca denetlenir) | — |
| motor (gg2, hiz-esdegerlik) | KS41-3 kartı tanınır | bağsız para dışında tutulan Toplam (accountPaid sınırı) | M6 bu veride eşdeğer (yukarıda) |

## KOMŞU LİSTESİ (ana oturum koşar; ders 10 / 60)
- Madde 1 (keptPlanIds / planOwnRemaining): `git grep -l -E "keptPlanIds|planOwnRemaining" -- test ':!test/bagimsiz'` → 4 (test/guvenilirlik/onarim-dokum.mjs, p1-komsu-hucre-253, p1c-b259-devirli-253,
  p1e-kapi-plan-esdegerlik-253). Kapının süzgeç yolu: `git grep -l "scopedGate\|kapi-plan\|integrity" -- 'test/*.test.mjs'`.
- Madde 2 (iade belgesinin açığı — lib/obligation-queue assemble): `git grep -l -E "sale_return" -- 'test/*.test.mjs' | xargs grep -l -E "\.open\b"` → 41 dosya.
- Motor: bütün mutabakat ve güvenilirlik testleri (`git grep -l -E "mutabakat/motor" -- 'test/*.mjs'`), `npm run test:mutabakat`, `npm run test:guvenilirlik` (ders 60).
- Cari kâhini (`npm run test:kahin-cari`): madde 2 kilitsiz iade belgesinin açığını değiştirir — kâhinde iade belgesi açığı okuyan senaryolar (d55 B2 eşi vb.) karşılaştırılmalı.

## Koşu sonuçları (ajanın kendi koşuları; tam test / mutabakat / güvenilirlik / kâhin / e2e ana oturumda)
| Koşu | Commit | UTC | Europe/Istanbul | Kanıt |
|---|---|---|---|---|
| 7 kırmızı dosya (kapi-plan, eşdeğerlik, gg2, hiz-esdegerlik, birlesik, k1, izt) | 08602f8 | 62/62 | 62/62 | p1e-yedi-{UTC,Europe-Istanbul} |
| aynı 7 dosya, son kod | 50a6614 (kod = cf813ba97) | 62/62 | 62/62 | p1e-yedi-son-* |
| kabul komşuları (t253-d3d..t253-p1e-taban'da değişen 50 test dosyası; bagimsiz / e2e / fixtures hariç) parça 1 | cf813ba / 50a6614 | 268/268 | 268/268 | p1e-komsu-*-p1 |
| aynı, parça 2 | 50a6614 | 171/171 | 171/171 | p1e-komsu-*-p2 |
| kaynak tarayanlar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci; ders 58) | 50a6614 | 78/78 | — | p1e-kaynak-tarayan |
Bütün koşularda başarısız / iptal / atlanan / todo = 0. Mutant ham çıktıları: p1e-mutant-sonuc-1/2, p1e-mutant-M6-eskimotor, p1e-mutant-M6-izt-p1b.

## Ekranda değişen cümle / sayı
- Yeni cümle yok. Değişen sayı: kilitsiz yazılmış ve kendi kartının açığını aşan satış iadesinin "Açık" değeri (Fatura kartı, Faturalar listesi, Açık Faturalar raporu) P1b2'nin 0'ından 2.5.2 / karar (4) değerine döner (P2o: 300; N15: 1.000 / 700). Cari bakiye, fatura açığı, kart sütunları değişmez.

## KULLANICIYA SORULMALI
- YOK. (Sınıf c bulunmadı; N15 / P2o sayısı KS41-1 = B'nin kapsamı dışında kalan kilitsiz hâlde K1 + karar (4) + KS41-3 = A'nın "her okumada AYNI" cümlesiyle belirli.)

## BAŞ MİMAR KARARI GEREKİYOR
- YOK. Yeni indeks / göç gerekmedi (var olan idx_invoices_account, idx_invoices_original, idx_archive_refs_src). Test bütçesi gevşetilmedi.
- DEĞERLENDİR (karar değil, bilgi): madde 2'deki motor değişikliği (KS41-3 = A payı) testin modelini değiştirir; ders 40 gereği dayanak yalnız karar metnidir (AYNEN alıntılandı). Dar kontrolün bu satırı ayrıca okuması önerilir.

## SONRAKİ SÜRÜME
- M6 (kendi kart iadede hiç küçülmez) gg2 / hiz-esdegerlik verisinde eşdeğer kaldı: 300 işlemlik bu verilerde kartın ÖDENMEMİŞ kısmını kesen kilitsiz iade oluşmuyor. Mutant izt + p1b'de öldüğü için program açığı yok; mutabakat verisine bu durumu üreten işlem ağırlığı eklemek test düzeni işidir (20.11 kuralı).
- Motorun keptByMoney okuması aday kartta bir kart penceresi isteği yapar (yalnız Toplam modelden büyükse); uzun koşuda süre etkisi ölçülmedi — test aracı nüansı.

## DOĞRULANMADI
- Motorun KS41-3 payı programın accountPaid sayısıyla sınırlanır; o sayının doğruluğu motorda değil cari kâhininde — kâhin karşılaştırması (`npm run test:kahin-cari`) koşulmadı.
- Madde 2'nin kâhin-cari / kâhin-defter etkisi koşulmadı (iade belgesi açığını okuyan kâhin senaryoları).
- Madde 1'in büyük veride süresi (hız ABBA ölçümü, ders 53) ölçülmedi; yalnız sorgu planı (EXPLAIN) ve kapi-plan bütçe testi.

## DENENMEYEN (ana oturumun işi; görev metni gereği)
- Tam `npm test`, `npm run test:mutabakat`, `npm run test:guvenilirlik` (motor değişti → ders 60 ZORUNLU), kâhin-cari / kâhin-defter, e2e, hız kabul ölçümü, ekran yürüyüşü (Açık Faturalar / Fatura kartı iade açığı), Windows CI.
- Şema kapısı / geri yükleme: şema / ayar / yedek değişmedi → komşu değil.

## CI listesine eklenecek
- Yeni e2e YOK. Yeni birim testi test/p1e-kapi-plan-esdegerlik-253.test.mjs (npm test kapsamına `test/*.test.mjs` ile girer; ci-kapi-listesi yeşil, 78/78 içinde).

## Kılavuz metni önerisi
- YOK (gözlenebilir davranış 2.5.2 hâline döner; kılavuza dokunulmadı).

## Commit listesi (yedek dalı claude/ajan-253-p1e)
- aada04430 madde 1 (keptPlanIds listeli dar sorgu + eşdeğerlik hücresi)
- 08602f8b5 madde 2 (obligation-queue kilit işareti, motor KS41-3 = A, birlesik KS41-5 = A) — ANA YANIT
- 2b56d6000 Kanıt (7 dosya iki TZ, EXPLAIN, eski kod kırmızıları)
- bf0998703 rapor taslağı
- cf813ba97 motor payı accountPaid'e daraltıldı + kimlikli çağrı uçtan uca hücresi (M7)
- 50a6614f5 rapor: mutantlar / ders 59 / komşular
- f63f6a4ac Kanıt (komşular, son koşular, kaynak tarayanlar, mutantlar)
- (bu rapor commit'i — uç aşağıda değil, ls-remote ile okunur)

## Ana oturum için komutlar
```
cd /home/user/ofis---y-netimi && git fetch origin claude/ajan-253-p1e && git diff t253-p1e-taban..FETCH_HEAD --stat
# sınama ağacında (ayrı worktree), iki TZ:
for TZ in UTC Europe/Istanbul; do TZ=$TZ HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh node --test \
  test/banka-210-kapi-plan.test.mjs test/p1e-kapi-plan-esdegerlik-253.test.mjs test/banka-210-gg2-hiz.test.mjs test/banka-210-hiz-esdegerlik.test.mjs \
  test/birlesik-tur2-yaris-250.test.mjs test/iade-kapama-k1.test.mjs test/izt-izleyen-tur-250.test.mjs test/p1b-iade-taksit-253.test.mjs; done
# eski kod kırmızısı: git worktree add --detach <yol> t253-p1e-taban, yeni test dosyasını kopyala, aynı komut
# ders 60: npm run test:mutabakat, npm run test:guvenilirlik; kâhin: npm run test:kahin-cari, npm run test:kahin-defter; tam npm test (DÖNGÜ FRENİ (1))
```
