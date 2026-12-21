ANA YANIT HAZIR: 08602f8b5 (07:29 UTC 21.12.2026; kanıt commit'i bunun üstünde)

# P1e raporu (2.5.3; ajan p1e; taban t253-p1e-taban = 71360f6f6)

SÜREN KOŞU: yok (mutantlar ve komşu listesi aşağıda, ANA YANIT'tan sonra).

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
  yardımcı `keptByMoney(p, m)`: kilit dışı (lockKept olmayan) etkin iadesi olan faturanın kendi kartında programın Toplam'ı modelin hedefinden YUKARIDA olabilir — en çok kartın kart
  tahsilatı DIŞINDA ödenmiş görünen kısmı kadar (Toplam − görünen Kalan − kartın kendi tahsilatı) ve taksite kalanı aşmadan. Üç denetimde tanınır: kart karşılaştırması (Toplam), "taksitli
  faturanın açığı = kartın kalanı" değişmezi (yalnız yukarı yönde, aynı payla), Taksit Kartları raporunun Toplam'ı (kart kart aynı ölçüyle). Model durumu (hedef, planLeft, kapsayan kart
  hesabı) DEĞİŞMEZ — pay yalnız karşılaştırmada.
- SINIR (DOĞRULANMADI başlığında da): pay programın görünen Ödenen'iyle sınırlanır; görünen Ödenen'in doğruluğu motorda değil cari kâhininde (KS41-3, k40-02 AB2). Bu motor değişikliği
  mutabakat / güvenilirlik testlerinin hepsini etkiler → ders 60: ana oturum koşar.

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
