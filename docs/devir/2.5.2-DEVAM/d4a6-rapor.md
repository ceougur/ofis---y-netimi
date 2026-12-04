# D4a TUR 6 — RAPOR (2.5.2; devir yerinde; efor high)

Taban `t252-d4a6-taban` = 85ca5a7b9 · son kod commit'i (ürün) cd4e7b08e, son test commit'i 67e65fc7f, kanıt ucu 3f81a1554 + bu rapor · yedek dalı `claude/ajan-252-d4a6` (ucu §24'te `git ls-remote` ile).
Çalışma ağacı: `.claude/worktrees/agent-a5ef2261ea6bdb5e8` (worktree yalıtımı). Model adı yazılmadı. Ortam (bitişte): 4 çekirdek, yük 3–4 (başka oturumlar), bellek boş ~6 GB, disk boş 5,3 GB.

ÖZET: İş 1–7 YAPILDI (göç 60–63), kanıt 10–13 TAMAM (hız ölçümü yük yüzünden GEÇERSİZ → DOĞRULANMADI, §16). İş 8 YAPILMADI, İş 9 yalnız etki listesi + KULLANICIYA SORULMALI (S-SUR7-2).
100 bin veride takaslı devir KANCASIZ iki TZ'de 'done', yeni yıl Mutabakat 91 / 91, 'bekleyen' 0. Devirsiz dosyada hiçbir sayı değişmedi (31 yol × 2 TZ sha aynı). Kâhin eski ↔ yeni birebir.
Mutasyon 27: 25 öldü + 2 eşdeğer (iki yaşayan için test eklendi / liste düzeltildi). Tam `npm test` 6970 / 6971 → tek kırmızı (şema sürümü sabiti) düzeltildi, iki TZ yeşil. Kuru birleşim iki etiketle çakışmasız.

## §1 DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)

DEVİRSİZ DOSYADA HİÇBİR SAYI DEĞİŞMEDİ (eşdeğerlik §9). S-SUR7-1 = A bu turda KODLANMADI (§6) — Excel / Sheets kartının "Excel'de ödenmiş" satırının günü hiçbir ekranda değişmedi.
Değişen her şey DEVİRLİ (yıl sonu devri yapılmış) dosyada ya da devrin kendisinde:

| # | Nerede | Önce (taban 85ca5a7b9) | Sonra (bu tur) | İş / karar |
|---|---|---|---|---|
| 1 | Yeni yılda Sınıflandırılmamış Tahsilatlar (336.90) | devirde ≤K kayıt tahsilatları budanıyor, bakiye yeni yıla geçmiyordu → 100 bin veride 336.90 +38.675.590,36 / 519 −38.675.590,36 fark, takas "Devir Denetimi Tutmadı" | K+1 tarihli "Devir · Kayıt Tahsilatı Açılışı" maddesi (B/A 336.90 ↔ 519); bakiye devirli = devirsiz; Kayıt Tahsilatları / Kasa raporları bu satırı Ocak hareketi SAYMAZ | İş 1, BM-D4A4-1 (3), göç 60 |
| 2 | Yeni yılda stok açılış değeri (Ana Defter 153, stok raporları, Mutabakat stock:opening, 519) | miktar × birim fiyat (kuruş yuvarlaması) → 903 ürün kırmızı, 519 −7,97 | devir açılışının değeri = arşivin kapanış değeri (kuruşu kuruşuna); birim fiyat yalnız gösterim | İş 2, S-D4A4-1 = A |
| 3 | Faturasız girişli ürünün K değeri | bugünkü kart fiyatıyla | K günü sonundaki kart fiyatıyla (göç 61 fiyat geçmişi; göçten ÖNCEKİ fiyat değişiklikleri geçmişte yok — §8-2 BİLİNEN SINIR) | İş 2, S-D4B1-1 = A |
| 4 | Yeni yılın tek borç sırası: devrin ÖDEME rolündeki açık kalem | ayrı işaret yoktu (BM-6) | `account_entries.devir_role = 'odeme'`; kuyruk girdisinde ödeme satırı (vadesi K'deki asıl vadesi) — devirli = devirsiz Vade Takip | İş 3, BM-D4A3-1 (2), göç 62 |
| 5 | Yeni yılın KDV Özeti — K'de kesilmiş, KDV dönemi Ocak olan alış faturası | devirde fatura satırları arşive gidiyordu, Ocak KDV Özeti'nde satır detayı yoktu | devir satır detayını saklar (fatura × oran); KDV Özeti birleşik okur — devirli = devirsiz | İş 3, BM-D4A3-1 (3), göç 63 |
| 6 | 'Hesabı Atanmamış Banka Bakiyesi Var' iletisi | "hesabı atanmamış eski hareketler" anlatımı (S-D4B2-1 = A'dan beri 102.00 / 108.00 artık taşınıyor — ileti gerçeği söylemiyordu) | yalnız TANIMI BULUNAMAYAN alt hesabın gerçeği; gidilecek yer Banka › Hesaplar (§11'de AYNEN) | İş 4 (a) |
| 7 | 'Devir Denetimi Tutmadı' iletisi | NE OLDU'da yalnız denetim adı; her zaman "Mutabakat Testi'ni çalıştırın" | NE OLDU'da hesap + beklenen + bulunan (ilk 3 fark); "Mutabakat Testi'ni çalıştırın" yalnız canlı dosyada da kırmızı varsa; canlı yeşilse "fark devrin hesabında" + Devir Raporu (§11) | İş 4 (b) |
| 8 | Devirli dosyada şüpheli alacaklı carinin Vade Takip'i (v2.5.1 zincirinde BULUNDU) | şüpheli DIŞI kalan borç K+1 (01.01.2027) gününde görünüyordu (gecikme günü yanlış) | şüpheli satırı kaydın gününde doğmuş sayılır; kalan borç K'deki asıl vadesinde — devirli = devirsiz (örnek: "Şüpheli Müşteri" 500, 2027-01-01 → 2026-09-01) | İş 5 (bulgu) |
| 9 | Devirle gelen, K'de bakiyesi 0 olan banka hesabı (devir test yardımcısı programın devrine geçince BULUNDU) | yeni yılda "Açılış Bakiyesi Gir" K+1 gününe arşivde olmayan açılış yazabiliyordu (200) | 409 — açık Türkçe ileti (§11) | İş 6 (bulgu) |
| 10 | Devir ölçüm şartı | test kancası `olcumSartAtla` (ürün kodunda) takas şartını / DURDURUR maddelerini atlayabiliyordu | kanca ürün kodundan ve testlerden KALKTI; hiçbir yoldan atlanmaz | İş 6, BM-D4A3-1 (4) |
| 11 | K'de bankada tahsildeki evrağın kartı / listesi | "Bankada Tahsilde · Ziraat Bankası · 01.01.2027" (devrin günü) | "… · 15.12.2026" (asıl verilme günü; devirsizle aynı); beklenen tahsil günü (zil / takvim) da bu günden — sayılar aynı | İş 7, BM-D4A5-1 (5) |

## §2 DEĞİŞEN DOSYALAR

Ürün kodu (17 dosya; `git diff --stat t252-d4a6-taban -- server client`): `server/lib/migrations.mjs` (göç 60–63), `server/lib/devir/{apply,plan-reader,devir-worker,iletiler,kurallar}.mjs`,
`server/routes/devir.mjs` (kanca kalktı), `server/lib/ledger-opening.mjs`, `server/routes/ledger.mjs`, `server/lib/integrity.mjs`, `server/lib/general-ledger.mjs`, `server/lib/stock-valuation.mjs`,
`server/routes/report-center.mjs` (KDV Özeti, Stok Hareketleri), `server/lib/obligation-input.mjs` (BM-6 + şüpheli günü), `server/lib/bank/accounts.mjs` (banka açılışı), `server/lib/bank/collections.mjs`
ve `server/routes/cheques.mjs` (evrak etiketi). `client/**` DEĞİŞMEDİ. Görev metninin DEĞİŞTİRME listesi (Dönem Kilidi / Kural Farkı blokları, `server/routes/accounts.mjs`, BKT-2 satırları, Devri Geri Al / Yenile,
S-D4A2-1, KS35-6, `obligation-queue.mjs`, kılavuz, `.github`, `package.json`, `tools`) DOKUNULMADI. Göç dosyası (migrations.mjs) görev metninin açık izniyle (göç 60–64).

Testler: yeni 7 dosya (`test/devir-d4a6-*.test.mjs`) + fikstür `test/fixtures/d4a6-v251/` (v2.5.1 gerçek koduyla üretilmiş SQLite + üretici betik `uret.mjs.txt`); değişen 18 dosya (fikstür dahil) — göç
sürümünü sabitleyen testler BİLEREK 63 (`devir-d4a1-goc`, `devir-d4a2-goc`, `donmus-defter-*`, `kural-farki-kapi-disi-250` — tam testte bulundu, §15), kanca blokları kalktı (`devir-d4a2-defter`, `devir-d4a3-kuyruk`, `devir-d4a4-is-parcacigi`, `devir-d4a4-kapi`,
`devir-d4a4-kilit-istisna`), BEKLENTİ BİLEREK DEĞİŞTİ (`devir-d4b2-ileti` atanmamış iletisi; `devir-d4a5-evrak` etiket 01.01.2027 → 15.12.2026), kaynak tarayan testlere yeni tablo / sütun istisnası
(`defter-kaynak-iz-250`, `devir-d3-damga-kaynak`), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (programın kendi devri), hız betikleri kancasız (`devir-d4b1-hiz-olcum`, `devir-d4b2-hiz-olcum`, `devir-d4c1-hiz-olcum`).

## §3 TARAMA (ders 10 — komşular `git grep` ile, tahminle değil)

| İş | Komşu listesi | UTC | İstanbul | Kanıt |
|---|---|---|---|---|
| 1 | 336 / payments / ledger-opening / göç okuyucuları | 129 / 129 | 130 / 130 | `d4a6-is1/` |
| 2 | stok açılışı / stock-valuation / göç | 10 / 10 (son hâl) | 225 / 225 | `d4a6-is2/` |
| 3–4 | obligation-input okuyucuları, KDV Özeti, devir iletileri, göç (57 dosya) | 453 / 454 (tek kırmızı: `devir-d4b2-ileti` — beklentisi bilerek değişen atanmamış iletisi, eski metni arıyordu; beklenti güncellendikten sonra `is345` 92 / 92 yeşil) | 453 / 454 (aynı tek kırmızı, aynı neden; `is345` 92 / 92) | `d4a6-is345/` |
| 6 | kancayı / yardımcıyı kullanan + banka açılışı (32 dosya + modül / uzman) | 361 / 361 | 361 / 361 | `d4a6-is67/` |
| 7 | cheque_collections / tahsile ver / evrak kartı (33 dosya) | 347 / 347 | 347 / 347 | `d4a6-is67/` |

## §4 KIRMIZI / YEŞİL (ders 7, 38, 51 — eski kod AYRI kopyada: `git worktree add --detach /dev/shm/d4a6-eski/eski t252-d4a6-taban` (85ca5a7b9); yeni testler eski koda kopyalandı; NEDEN okundu)

| İş | Test | Taban UTC | Taban İstanbul | Kırmızının nedeni (iletiden okundu) | Yeni kod |
|---|---|---|---|---|---|
| 1 | `devir-d4a6-kayit-tahsilati` | 1 / 7 geçti | 1 / 7 | kuru koşuda 'bekleyen' değişmezi kırmızı (336.90 / 519), takas "Devir Denetimi Tutmadı"; sonraki adımlar devirli dosya olmadığı için düşer | 7 / 7 iki TZ (komşu 129 / 129, 130 / 130) |
| 2 | `devir-d4a6-stok-degeri` | 1 / 8 | 1 / 8 | "no such table: stock_price_history" (göç 61 yok); kuru koşuda Mutabakat (Yeni Yıl) stock:opening kırmızı; takas durur | 8 / 8 iki TZ |
| 3 | `devir-d4a6-kdv-ozeti` + `devir-d4a6-odeme-rolu` | 6 / 13 | 6 / 13 | KDV Özeti (Ocak / Şubat / Yıl / ay ortası) devirli ≠ devirsiz (satır detayı yok); devir_role sütunu yok, Vade Takip / faturalar devirli ≠ devirsiz | 13 / 13 iki TZ (`is345` 92 / 92) |
| 4 | `devir-d4a6-iletiler` (+ `devir-d4b2-ileti` beklentisi) | 0 / 4 (alt testlerle 7 kırmızı) | 0 / 4 | eski ileti: 'POS' / 'Eski Hareketler' anlatımı; fark ve canlının yeşili yazılmıyor, Mutabakat adımı her zaman var | 9 / 9 iki TZ (M25 testi dahil; `m25-iletiler-*`) |
| 5 | `devir-d4a6-v251-zincir` | (göç 60–63 yok — şema 63'e ulaşamaz) | — | ilk YENİ kod koşusu 2 / 3 (bulgu: şüpheli satırın günü) | 3 / 3 |
| 6 | `devir-d4a1-uzman` (banka açılışı) | yardımcı programın devrine geçince 16 / 17 (`is6-yardimci-UTC`) | — | devirle gelen 0 bakiyeli banka hesabına "Açılış Bakiyesi Gir" 200 döndü (409 beklenen) | yeşil (komşu 361 / 361 iki TZ) |
| 6 | kanca blokları kalkan 7 dosya (`is6-ilk`) | kanca kalkınca ilk koşu kırmızı | — | testler takası şart atlatarak yapıyordu; programın kendi devrine geçirildi | yeşil (komşu 361 / 361) |
| 7 | `devir-d4a5-evrak` (etiket beklentisi) | 7 / 8 | 7 / 8 | etiket "· 01.01.2027" (devrin günü) — beklenen "· 15.12.2026" | 8 / 8 (komşu 347 / 347 iki TZ) |
| 8–9 | — | — | — | (İş 8 yapılmadı; İş 9 yalnız etki listesi — kod yok) | — |
| M25 | `devir-d4a6-iletiler` kuru koşu testi (c0ceb26ab) | mutant M25'te 10 / 11 (kırmızı: "KURU KOŞU da aynı nedenle durur") | öldü | işçi değişmezde durmayınca kuru koşu 'done' döndü | 9 / 9 iki TZ |

Kanıt: `docs/kanit/2026-12-03/d4a6-is1/`, `d4a6-is2/`, `d4a6-is345/`, `d4a6-is67/` (taban ve komşu koşularının kanıt kayıtları + ham çıktı).

## §5 KABUL (görev metni)

| Kabul | Sonuç | Kanıt |
|---|---|---|
| 100 bin veride takaslı devir KANCASIZ 'done', yeni yıl Mutabakat yeşil, devirli-devirsiz-bekleyen 0 — iki TZ | **TUTTU** — UTC ve İstanbul: ön izleme / kuru koşu / takas done, 16 / 16 değişmez, Mutabakat 91 / 91, DURDURUR yok (§12) | `d4a6-sinif-son/` (109732b38); hız koşusunda ikinci kez iki TZ done (§16) |
| Devirsiz dosyada sha eşdeğerliği (100 bin, eski ↔ yeni) | **TUTTU** — 31 okuma yolu × 2 TZ yanıt sha'sı aynı (§9) | `d4a6-hiz/` (3f81a1554) |
| Kuru birleşim (`t252-k4b1-uc`, `t252-bkt2-uc`) | **ÇAKIŞMASIZ** (§17) | bu rapor |

## §6 S-SUR7-1 = A — ETKİ TABLOSU (İş 9; bu turda YALNIZ etki listesi + soru, KOD YOK)

Konu: Excel / Sheets'ten yüklenen taksit kartının "Excel'de ödenmiş" satırı (`plan_entries.opening = 1`). Bugün tarihi YÜKLEME GÜNÜ (`routes/plans.mjs` içe aktarma: `openingDate: today()`);
kartın borç satırı Kayıt Tarihi'nde (`lib/accounts.mjs` `opened = plan.registeredOn`). Karar S-SUR7-1 = A: cari defterde ödenmiş kısım Kayıt Tarihi'nde.
Örnek (aşağıdaki bütün sütunlar bu örnekle): kart Kayıt Tarihi 15.06.2026, kart tutarı 12.000,00, Excel'de ödenmiş 4.000,00, yükleme 03.12.2026; carinin başka hareketi yok.

| Okuyucu (dosya:satır) | Ekran / rapor | Açılış satırının tarihini okuyor mu | A uygulanınca (örnek) |
|---|---|---|---|
| `lib/accounts.mjs:150–170` cari defter satırı (`date: entry.date`) | Cari Ekstre, carinin tarihli bakiyesi, Cari Mizanı | evet | 30.11.2026 tarihli bakiye 12.000,00 → 8.000,00; ekstrede alacak satırı 03.12 → 15.06; 03.12'den sonraki bakiye aynı (8.000,00) |
| aynı satırlar → tek borç sırası (`lib/obligation-input.mjs` → `obligation-queue.mjs` M13) | Vade Takip, Geciken Taksit, Ödeme Hatırlatma, Gecikmiş Borç | evet (olay sırası) | ödenmiş kısmın kuyruk günü 03.12 → 15.06 (bugünkü bakiye aynı; arada geçen günlerde "gecikmiş" görünen tutar değişir) |
| `routes/report-center.mjs` "Cari Bazında Tahsilat" (`cari-tahsilat`; cari defter satırlarını okur, sütun "Önceden Ödenen (Açılış)", Toplam'a DAHİL — 03.10.2026 / v2.0.20 kararı) | **Tahsilat raporu** | evet (dönem süzgeci) | "Bu Ay (Aralık)": Önceden Ödenen 4.000,00 → 0, Toplam 4.000,00 → 0; "Haziran": 0 → 4.000,00 — **DÖNEM TOPLAMI DEĞİŞİR** |
| `routes/report-center.mjs` "Taksit Tahsilatları" (`taksit-tahsilatlari`; `plan_entries.date` süzgeci, özet "Toplam Tahsil Edilen" açılışı içerir) | **Tahsilat raporu** | evet (kendi sorgusu) | yalnız cari defter değişirse DEĞİŞMEZ (Aralık 4.000,00) — o zaman iki Tahsilat raporu aynı ödemeyi farklı ayda gösterir; satırın kendisi değişirse Aralık 4.000,00 → 0, Haziran 0 → 4.000,00 |
| `lib/account-collections.mjs:105` (Cari ekranının "Tahsilat" kartı / sütunu ve Grup Özeti; açılış AYRI kalem "Önceden Ödenen (Açılış)", bu tabanda dönem toplamına KARIŞMIYOR; S-GRT-1 = A / S-BKT2-1 = A'nın kodu BKT-2 dalında) | Tahsilat sütunu / raporu | evet (`e.date` süzgeci) | Taksit Tahsilatları ile aynı ikilem; BKT-2 birleşince toplam da değişir |
| `routes/plans.mjs:244` kart penceresi, `lib/plan-report.mjs:153` kart PDF'i | Taksit kartı | evet (gösterim) | yalnız cari defter değişirse aynı (kart 03.12 "Açılış (devir)" gösterir) |
| `lib/ledger-opening.mjs:70 / 199`, `routes/ledger.mjs:184 / 199`, `lib/ledger-rule-249/ledger-rows.mjs:100` | Ana Defter (120 / 127 ↔ 500 açılış), 519 beklenen | yevmiye Kayıt Tarihi'ni zaten kullanıyor (S-KD-3 = B; `planDate`) | değişmez |
| `lib/insight/case-collections.mjs:28` | kayıt tahsilatı göstergesi | açılışı DIŞLIYOR | değişmez |
| `lib/bank/collections.mjs:478` | evrak tahsil denetimi | `opening = 0` süzgeci | değişmez |

SONUÇ: Cari Bazında Tahsilat cari defterin satırlarını okuduğu için cari defterin tarihi değişince dönem toplamı değişir; Taksit Tahsilatları ve Cari ekranının Tahsilat'ı ayrı sorguyla
okuduğu için ya aynı kalır (o zaman iki rapor çelişir) ya da onlar da değişir. Görev metnindeki DİKKAT gereği → §7 KULLANICIYA SORULMALI; o raporlar için KOD YOK. Cari defterin
(ekstre / Cari Mizanı / kuyruk) değişikliği de aynı satırı iki tarihle okutmayı gerektirdiği için (cari defter satırı = Cari Bazında Tahsilat'ın satırı) sorunun yanıtıyla birlikte
tasarlanır → SONRAKİ DEVİR TURUNA (gerekçe: dosya sınırı — `lib/accounts.mjs` bu turun YAZAR listesinde yok, `obligation-queue.mjs` yalnız oku; yanıt gelmeden yarım kodlama iki
Tahsilat raporunu çelişkiye sokar). Devirsiz dosyada bu turda HİÇBİR sayı değişmedi.

## §7 KULLANICIYA SORULMALI

**S-SUR7-2 (Tahsilat raporları ve S-SUR7-1 = A; ders 43 — para / dönem toplamı):** Excel / Sheets'ten yüklenen taksit kartının "Excel'de ödenmiş" kısmı cari defterde kartın Kayıt
Tarihi'ne taşınınca (S-SUR7-1 = A) Tahsilat raporları bu tutarı hangi ayda göstersin?
Örnek: Kayıt Tarihi 15.06.2026, kart 12.000,00, Excel'de ödenmiş 4.000,00, Excel 03.12.2026'da yüklendi.

- **A — Tahsilat raporları YÜKLEME GÜNÜNDE kalsın (öneri).** Cari Ekstre / Cari Mizanı / tarihli bakiye / Vade Takip 15.06'da 4.000 alacak gösterir (30.11 bakiyesi 8.000,00); Cari
  Bazında Tahsilat, Taksit Tahsilatları ve Cari ekranının Tahsilat'ı "Önceden Ödenen (Açılış)" 4.000,00'ı bugünkü gibi ARALIK'ta gösterir (Haziran 0). Geçmişte alınmış Tahsilat
  raporlarının rakamı değişmez; 03.10.2026 kararı ("tarihi yükleme günüdür") aynen.
- **B — Tahsilat raporları da KAYIT TARİHİ'nde.** Üç rapor 4.000,00'ı HAZİRAN'da gösterir, Aralık'tan düşer (Aralık Toplam 4.000,00 → 0). Defterle aynı gün; ama daha önce alınmış
  Haziran ve Aralık Tahsilat raporlarının toplamı geriye dönük değişir, kapalı (kilitli) bir aya tahsilat eklenmiş görünür.

ÖNERİ A. Gerekçe: Tahsilat raporu "aralıkta alınan para"yı gösterir; Excel'deki ödenmiş tutar programa yükleme günü girdi (Kasa / banka hareketi yok), geçmiş raporlar ve kilitli
dönem değişmez; defterin tarihli bakiyesi A ile zaten doğru olur. Yaygın programlarda (Mikro, Logo, Netsis, AKINSOFT) bu ayrımın nasıl yapıldığı DOĞRULANMADI — belgesi / ekranı
okunmadı, hafızadan yazılmaz. Uç durum değil (her Excel yüklemesinde oluşur) — üçüncü seçenek yok.

## §8 BAŞ MİMAR KARARI GEREKİYOR

1. **Evrak kartında devrin taşıdığı tahsil kaydının fiş numarası (görünüm; sayılar aynı).** İş 7'den sonra etiket ve gün devirsizle aynı; kartın "Bankada Tahsilde" bilgisi ve "Banka Tahsil
   Kayıtları" satırı devirli dosyada devrin yazdığı fişin numarasını gösteriyor (devirli `BNK-2027-000001`, devirsiz `BNK-2026-000002`); İşlem Geçmişi'nde ilk satır "01.01.2027 Devir · P-1"
   (devirsizde "01.11.2026 Alındı"). Öneri: D5 ekran turunda fatura bağındaki gibi "Arşiv 2026 · BNK-2026-000002" künyesi (arşiv başvurusu zaten var: `archive_refs` alan given_date —
   no alanı bu turda boş yazıldı). Ekran görüntüsü `docs/kanit/2026-12-03/d4a6-ekran/is7-devirli-kart.png` ↔ `is7-devirsiz-kart.png`.
2. **Göç 61'den ÖNCEKİ kart fiyatı değişiklikleri** (S-D4B1-1): fiyat geçmişi göçle başlar; 2.5.2'ye geçmeden önce K'den sonra değişmiş fiyat bilinemez → o ürünlerde K değeri bugünkü
   kart fiyatıyla (bugünkü davranış). Faturasız girişli ürün + göçten önce K'den sonra fiyat değişimi birlikte gerekir (seyrek). BİLİNEN SINIR olarak yazılması önerilir.

## §9 DEVİRSİZ EŞDEĞERLİK (100 bin `temiz-100k`, `now` 2026-10-08; her kod kendi taze kopyasında göçle açılır; yanıt gövdesinin sha'sı; UTC eski önce, İstanbul yeni önce)

| Okuma yolu | UTC eski = yeni | İstanbul eski = yeni |
|---|---|---|
| Ana Defter (tam), Ana Defter (2026), Mutabakat | AYNI | AYNI |
| Şüpheli Alacaklar Raporu (tümü / açık), şüpheli carilerin kartı ve şüpheli listesi | AYNI | AYNI |
| Evrak Listesi, 40 evrak kartı (faturalı önce) | AYNI | AYNI |
| KDV Özeti (2026 / tümü) | AYNI | AYNI |
| Stok Durumu, Stok Hareketleri, Stok Özet (2026 / tümü) | AYNI | AYNI |
| Cari Bazında Tahsilat (2026 / tümü), Taksit Tahsilatları (2026 / tümü) | AYNI | AYNI |
| Cari Listesi, Vade Takip, 40 cari kartı | AYNI | AYNI |
| Banka Genel Bakış, Hesabı Atanmamış Eski Hareketler | AYNI | AYNI |
| tek borç sırası türetmesi (süzgeçsiz; 40 cari; 40 evrak; şüpheli carileri), 519 beklenen (ledger-opening) | AYNI | AYNI |
| **Toplam** | **31 / 31** | **31 / 31** |

Devirli dosyada (her kod KENDİ devriyle; eski kodun takası tabanın ölçüm kancasıyla zorlandı — tabanda kancasız takas durur): 25 / 31 aynı; FARKLI 6 = Ana Defter (tam / 2026), Mutabakat, Vade Takip,
türetme (süzgeçsiz), 519 beklenen — hepsi bu turun BİLEREK değiştirdiği devirli sayılar (336.90 açılışı ve fişi, stok değeri, BM-6 ödeme rolü, şüpheli günü); yeni kodun devirli dosyası devirsizle
denetimli eşittir (§12: 16 / 16, Mutabakat 91 / 91). Gözlem: devirli türetmenin sha'sı UTC ile İstanbul arasında farklı — eski kodda da aynı biçimde (devrin saat damgaları); bu turun değil.

## §10 MUTASYON (iki TZ; ayrı kopya `/dev/shm/d4a6-mut/kopya`; betik `docs/kanit/2026-12-03/d4a6-mutasyon/betik-mutasyon6.py.txt`)

| # | Mutant (dosya) | Testler | UTC | İstanbul |
|---|---|---|---|---|
| M01 | göç 60 atlanır (migrations) | kayit-tahsilati, v251-zincir | öldü 9 / 10 | öldü |
| M02 | devir kayıt tahsilatı açılışını yazmaz (apply) | kayit-tahsilati | öldü | öldü |
| M03 | 519 beklenen kayıt tahsilatı açılışını saymaz (ledger-opening) | kayit-tahsilati | öldü | öldü |
| M04 | Ana Defter açılış fişini üretmez (routes/ledger) | kayit-tahsilati | öldü | öldü |
| M05 | 336 alt defteri açılışı saymaz (routes/ledger) | kayit-tahsilati | öldü | öldü |
| M06 | defter devir stok açılışını miktar × fiyatla değerler (general-ledger stockOpeningValue) | stok-degeri | **YAŞADI — EŞDEĞER** | YAŞADI — EŞDEĞER |
| M07 | Mutabakat stok açılış denetimi değer yerine miktar × fiyat (integrity) | stok-degeri | öldü | öldü |
| M08 | 519 beklenen stok açılışı miktar × fiyat (ledger-opening) | stok-degeri | öldü | öldü |
| M09 | göç 61 tetikleyicisi kurulmaz | stok-degeri | öldü | öldü |
| M10 | K'deki kart fiyatı okunmaz (plan-reader cutPricesOf) | stok-degeri | öldü | öldü |
| M11 | göç 61 atlanır | stok-degeri, v251-zincir | öldü | öldü |
| M12 | göç 62 atlanır (devir_role yok) | odeme-rolu, v251-zincir | öldü 8 / 8 | öldü |
| M13 | devir ödeme rolünü yazmaz (apply) | odeme-rolu | öldü | öldü |
| M14 | kuyruk ödeme rolünü okumaz (obligation-input) | odeme-rolu | öldü | öldü |
| M15 | göç 63 atlanır | kdv-ozeti, v251-zincir | öldü | öldü |
| M16 | devir KDV Özeti detayını yazmaz (apply keepVatDetail) | kdv-ozeti | öldü | öldü |
| M17 | KDV Özeti devir detayını okumaz (report-center) | kdv-ozeti | öldü | öldü |
| M18 | 'Devir Denetimi Tutmadı' farkları yazmaz (iletiler) | iletiler | öldü | öldü |
| M19 | canlı yeşilken de "Mutabakat Testi'ni çalıştırın" (iletiler) | iletiler | öldü | öldü |
| M20 | atanmamış banka iletisi eski metin (iletiler) | d4b2-ileti | öldü | öldü |
| M21 | kuyruk devrin şüpheli satırını kaydın gününde saymaz (obligation-input) | v251-zincir | öldü | öldü |
| M22 | Tablodan Aktar devredilmiş yılı atlamaz (routes/plans lockedStartReason) | tablodan-aktar | öldü | öldü |
| M23 | devirle gelen 0 bakiyeli banka hesabına açılış yazılır (kurallar devirCarriedAccountRun) | d4a4-kilit-istisna + **d4a1-uzman** | ilk koşuda YAŞADI (test listesi eksikti) → uzman testiyle öldü | öldü |
| M24 | işçi ön denetimin DURDURUR maddesinde durmaz (devir-worker) | d4a4-kapi, d4b2-ileti | **YAŞADI — EŞDEĞER** | YAŞADI — EŞDEĞER |
| M25 | işçi tutmayan değişmezde durmaz (devir-worker) | iletiler, d4a4-kapi | ilk koşuda YAŞADI → **test eklendi** (c0ceb26ab, kuru koşu) → öldü | öldü |
| M26 | tahsildeki evrağın asıl günü arşive yazılmaz (apply) | d4a5-evrak | öldü | öldü |
| M27 | etiket arşiv gününü okumaz (collections) | d4a5-evrak | öldü | öldü |

SONUÇ: 27 mutant; iki TZ'de 25 öldü, 2 EŞDEĞER (gerekçe aşağıda); yaşayan iki mutantın ikisi de test eklenerek / listesi düzeltilerek öldü.
- M06 EŞDEĞER: uygulayıcı devir stok açılışının birim fiyatını, plan birim maliyeti × miktar değeri vermiyorsa değer ÷ miktar yazar (`apply.mjs` stok adımı); `roundMoney(miktar × (değer ÷ miktar))`
  16 miktar (3 … 12.345, 0,001 …) × 300.000 tutarda (≈4,8 milyon çift) kuruş farkı 0 (ana oturumun yeniden koşusu: `node` ile aynı döngü). Defterin devirRun dalı kendi başına savunma katmanı
  (programın kendi yazmadığı bir satırda devreye girer); program verisiyle gözlenemez.
- M24 EŞDEĞER: rota (`routes/devir.mjs:660`) aynı ön izlemenin DURDURUR listesi doluysa kuru koşuyu / takası BAŞLATMAZ (409); işçi ön izlemeyi değişmemiş kopyada yeniden kurar, veri değiştiyse
  önce "ön izleme bayat" durur — işçinin DURDURUR denetimi ikinci savunma, API'den gözlenemez.

## §11 DEVİR NEDEN DURDU (bu turun eklediği / değiştirdiği / kaldırdığı nedenler — programın cümlesiyle AYNEN)

1. DEĞİŞTİ — "Hesabı Atanmamış Banka Bakiyesi Var" (takas başlatma reddi; programın çıktısı, örnek 102.07 1.250,00):
   > Devir için son işlem tarihinde (31.12.2026) tanımı bulunamayan bir banka alt hesabında bakiye var: 102.07 borç yönünde 1.250,00 TL. Bu alt hesabın banka hesabı, kredi kartı ya da kredi tanımı programda bulunamıyor (silinmiş ya da kaldırılmış); bakiyesinin yeni yılda hangi hesaba açılış olarak yazılacağı bilinmediğinden devredilirse yeni yılda kaybolur, bu yüzden devir başlatılmadı. Yapılacaklar: (1) Banka › Hesaplar'da bu alt hesabın banka hesabını, kredi kartını ya da kredisini yeniden tanımlayıp bakiyeyi ona aktarın; bakiye artık geçerli değilse ödeme ya da kapatma kaydıyla sıfırlayıp hesabı kapatın. (2) Kayıtlar kilitli dönemdeyse önce Dönem Kilidi'ni bu kayıtların tarihinden önceye çekin. (3) Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın. Gidilecek yer: Banka › Hesaplar. Verileriniz değişmedi.
2. DEĞİŞTİ — "Devir Denetimi Tutmadı", canlı dosya YEŞİL (programın KENDİ takası, kopyada kasa açılışı bozuk; testin İLETİ satırı AYNEN):
   > NE OLDU: Hazırlanan kopyalarda devrin denetimi tutmadı: Hesap Bazında Devirli = Devirsiz (Tek Borç Sırasına Bağlı Olmayan Hesaplar). Fark: 100 Kasa (Nakit): beklenen borç yönünde 50,00 TL, bulunan borç yönünde 51,00 TL.
   > NEDEN: Denetimi tutmayan devir arşivin ve yeni yılın bakiyelerini bozar; devir uygulanmadı. Canlı dosyanızın Mutabakat Testi yeşil; fark devrin hesabında.
   > NE YAPMALI: (1) Ön İzleme'yi yeniden başlatıp Devir Raporu'nu inceleyin. (2) Devir Raporu'nu (PDF) destek ekibine iletin; verilerinizde düzeltilecek kayıt görünmüyor. NEREYE: Devir Raporu.
3. DEĞİŞTİ — "Devir Denetimi Tutmadı", canlı dosya da KIRMIZI: NE YAPMALI (1) "Mutabakat Testi'ni çalıştırın; kırmızı madde kalmasın (canlı dosyada kırmızı: 100 Kasa (Nakit))." — gidilecek yer
   Yönetim › Sistem › Mutabakat Testi. Canlı ölçülemediyse (okunamadı — ders 4) adım eskisi gibi "Mutabakat Testi'ni çalıştırın; kırmızı madde kalmasın."
4. YENİ (durdurma nedeni değil, kayıt reddi — devirli dosyada) — devirle gelen 0 bakiyeli banka hesabında "Açılış Bakiyesi Gir" (409):
   > Bu hesabın açılış bakiyesi (yıl sonu devrinde 0,00 TL olarak devredildi) 01.01.2027 tarihli devir açılış satırıdır; girilemez. Devir açılış satırları yıl sonu devrinin arşivdeki kayıtlardan hesapladığı bakiyelerdir; elle değiştirilirse yeni yılın açılışı arşivle tutmaz. Yapılacaklar: (1) Açılış tutarı yanlışsa eski yılın kaydını düzeltmek için yönetici Yıl Sonu Devri'nden Devri Yenile'yi kullanmalı. (2) Yeni yılda bir fark kapatılacaksa ayrı bir düzeltme hareketi girin. Gidilecek yer: Ayarlar › Yıl Sonu Devri. Verileriniz değişmedi.
5. KALDIRILDI — hiçbir neden kaldırılmadı. KALKAN: ölçüm kancasıyla takas şartını / DURDURUR'u ATLAMA yolu (YALNIZ TEST kancasıydı) — artık her durum kullanıcıya yukarıdaki cümlelerle durur.
6. 100 bin veride son kodla iki TZ'de devri durduran neden KALMADI (ön izleme DURDURUR yok; kuru koşu ve takas done).

## §12 100 BİN SINIF TABLOSU (temiz-100k kopyası, `now` 2027-01-10, seçenek borç-alacak, KANCASIZ — programın kendi takası; kanıt `docs/kanit/2026-12-03/d4a6-sinif-son/`)

Taban (`t252-d4a6-taban`, UTC): ön izleme done 23.938 ms · kuru koşu done 67.291 ms (14 / 16) · takas **stopped** ("Devir Denetimi Tutmadı") 66.861 ms.
Bu tur (son kod) UTC: ön izleme 22.309 ms · kuru koşu 52.359 ms (16 / 16) · takas **done** 57.234 ms · yeni yıl Mutabakat 91 / 91 · DURDURUR [].
Bu tur İstanbul: ön izleme 19.617 ms · kuru koşu 54.510 ms (16 / 16) · takas **done** 53.916 ms · yeni yıl Mutabakat 91 / 91 · DURDURUR [].
(Süreler yük 3–5 altında alındı — HIZ KANITI DEĞİL, yalnız sayım; hız §16.)

| Değişmez | Taban UTC | Bu tur UTC | Bu tur İstanbul | Kök neden (taban kırmızısı) |
|---|---|---|---|---|
| Arşivde Kesim Gününden Sonra Satır Yok | yeşil | yeşil | yeşil | — |
| Arşivde Kesim Gününden Sonra Ana Defter Maddesi Yok | yeşil | yeşil | yeşil | — |
| Yeni Yılda Kesim Günü ve Öncesi Satır Yok (Budanan Tablolar) | yeşil | yeşil | yeşil | — |
| Yeni Yılda Kesim Günü ve Öncesi Tarihli Ana Defter Maddesi Yok | yeşil | yeşil | yeşil | — |
| Arşiv Kapanıştan Sonra 6 / 7 Sınıfı Sıfır | yeşil | yeşil | yeşil | — |
| Arşiv 590 / 591 = Planın Dönem Sonucu | yeşil | yeşil | yeşil | — |
| Arşiv Hesap Bakiyeleri = Planın Kapanış Bakiyeleri | yeşil | yeşil | yeşil | — |
| Arşiv Kilidi ve Donmuş Defter Kapsamı = Kesim Günü | yeşil | yeşil | yeşil | — |
| Yeni Yıl Kilidi, Kapsamı ve Devir Tabanı | yeşil | yeşil | yeşil | — |
| Şemadaki Her Tablonun Devir Kuralı Var | yeşil | yeşil | yeşil | (göç 60–63'ün yeni tabloları sınıflamaya eklendi) |
| Tablo Sayıları (Arşiv ≤K + Yeni Yıl >K = Devir Öncesi) | yeşil | yeşil | yeşil | — |
| Stok Ürün Ürün: Arşiv K Miktarı = Yeni Yıl Açılışı (Miktar ve Değer) | yeşil | yeşil | yeşil | — |
| Hesap Bazında Devirli = Devirsiz (Tek Borç Sırasına Bağlı Olmayan) | yeşil | yeşil | yeşil | — |
| **Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı)** ("bekleyen") | **KIRMIZI** — 336.90 beklenen −38.675.590,36 TL, bulunan 0; 519 aynı tutar kadar fazla | yeşil | yeşil | **İş 1**: kayıt tahsilatının açılış satırı (336.90) yeni yılda yazılmıyor, karşılığı 519'da kalıyordu → göç 60 + devir açılışı + 519 beklenen + Ana Defter fişi |
| Mutabakat Testi (Arşiv) | yeşil | yeşil | yeşil | — |
| **Mutabakat Testi (Yeni Yıl)** | **KIRMIZI** — "Açılış Stoku ↔ Ana Defter (B 153 / A 519)" 903 satırda kuruş farkı (ör. defter 679.934,81 · hareket 679.934,83); "Açılış Karşılığı 519" fark −7,97 TL | yeşil (91 / 91) | yeşil (91 / 91) | **İş 2** (S-D4A4-1 = A): devir stok değerini kuruşu kuruşuna taşımıyordu (miktar × yuvarlanmış birim fiyat); denetim değer üzerinden değil miktar × fiyat üzerinden karşılaştırıyordu |

Ara kontrol (İş 1–2 birleşince, UTC; `sinif-is12-*`): takas done, yeni yıl Mutabakat 91 / 91.
'bekleyen' sınıfının bu veride 0 olması: devirli − devirsiz farkı 336.90 / 519 / 153 dahil her anahtarda 0 (iki TZ). İş 8'in 'bekleyen sınıfını kaldırma' maddesi bu turda YAPILMADI (bkz. §18 SONRAKİ DEVİR TURUNA).

## §13 GÖÇ TABLOSU (60–63; 64 KULLANILMADI — boş bırakıldı, ana oturumun dağıtımına geri)

| No | Tablo / sütun | Eski veriyi doldurma | Devrin tablo sınıflamasındaki yeri (plan-reader / apply) | Okuyucular | v2.5.1 zincirinde (54 → 63, gerçek v2.5.1 verisi) |
|---|---|---|---|---|---|
| 60 | `payment_openings` (id, account, sub, minor kuruş, date, devir_run, created_at) | YOK — var olan dosyada boş tablo; satırı yalnız devir uygulayıcısı yazar | sınıf B (`date`), arşiv: budanır / yeni yıl: budanır (bir sonraki devirde ≤K) | `lib/ledger-opening.mjs` (519 beklenen), `routes/ledger.mjs` (Ana Defter açılış fişi + 336 alt defter bakiyesi) | boş; devirden sonra 336.90 açılışı yazıldı, devirli = devirsiz |
| 61 | `stock_price_history` + tetikleyici `trg_stock_price_history` (AFTER UPDATE OF unit_price, `updated_at` değiştiyse) | YOK — göçten önceki fiyat değişiklikleri bilinmez (BİLİNEN SINIR §8-2) | sınıf D (dokunulmaz), arşiv / yeni yıl: AYNEN | `lib/devir/plan-reader.mjs` cutPricesOf (K'deki kart fiyatı) | boş tablo + tetikleyici kuruldu; satır sayıları aynen |
| 62 | `account_entries.devir_role` TEXT '' (+ kısmi dizin) | eski satırlar '' (devirsiz dosyada hiçbir sayı değişmez) | sütun; tablo account_entries'in kuralı aynen (budanır, devir satırı K+1); yalnız devir 'odeme' yazar | `lib/obligation-input.mjs` (tek borç sırası girdisi) | sütun eklendi, hepsi ''; devirli Vade Takip = devirsiz |
| 63 | `vat_invoice_openings` (fatura × oran; matrah / KDV / tevkifat; head_vat / head_withheld en düşük oranlı satırda) | YOK — boş tablo; KDV Özeti tablo BOŞSA eski sorgu AYNEN | sınıf B (`date` = KDV günü), arşiv: budanır / yeni yıl: budanır | `routes/report-center.mjs` KDV Özeti (satırlar + dönem uyarısı) | boş; devirli KDV Özeti = devirsiz |

Zincir testi `test/devir-d4a6-v251-zincir.test.mjs` (fikstür `test/fixtures/d4a6-v251/` — v2.5.1 etiketinin GERÇEK koduyla, API'den üretildi; üretici `uret.mjs.txt`): 3 / 3 (göç: şema 63, göç öncesi yedek,
satır sayıları aynen, yeni tablolar boş, Mutabakat yeşil; devir: kuru koşu + takas done, şart atlanmadan, bütün değişmezler; devirli dosya: yeni yıl Mutabakat yeşil, okumalar devirsizle AYNI).
Bu testin ilk koşusu İş 5'in bulgusunu (şüpheli satırının günü, §1-8) verdi; düzeltmeden önce kırmızı (`v251-ilk`, `v251-iki`: 2 / 3), düzeltmeden sonra yeşil (`v251-uc`: 3 / 3).
Geri yükleme / şema kapısı komşuları: `sema-kapisi-bs7` ve geri yükleme testleri tam testte (§15) — durumları orada.

## §14 KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEDİ; kanıt `docs/kanit/2026-12-03/d4a6-kahin/` — d616ca406)

| Koşu | Taban (85ca5a7b9) | Bu tur (c0ceb26ab) |
|---|---|---|
| `npm run test:kahin-cari` | GEÇTİ 29333 / 29333 (0 fark, 7 bilinen sınır, 385 yapım aşaması) | GEÇTİ 29333 / 29333 (aynı) |
| `npm run test:kahin-defter` | GEÇTİ 187 / 187 (0 yakalanmayan mutasyon) | GEÇTİ 187 / 187 |
| muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, UTC + İstanbul) | 18878 / 19466 · 154 başarısız · 434 atlanan | 18878 / 19466 · 154 başarısız · 434 atlanan |

Fark satırları BİREBİR: 171 senaryo × 2 TZ `.fark.json` bayt bayt aynı; özetin süre / ölçüm dışındaki bütün alanları aynı; konsol çıktısı (süre ayıklanınca) 0 fark. 154 başarısız =
K 90 + P 24 + R 24 + SINIFLANMADI 4 + red farkı 4 + sınıfsız adım farkı 8 — tabanda da aynı satırlar (bu turun değil). **Değişen satır: YOK.**
KÂHİNİN SONRAKİ BAKIMINA (ayrı liste — karar numarasıyla): sürücü devirli senaryolarda programın devrini UYGULAMIYOR (karşılaştırılan devir satırı 12372, devirden sonraki 982 olay U); bu yüzden
bu turun devirli dosyada değiştirdiği sayılar sürücüde gözlenmedi: 336.90 kayıt tahsilatı açılışı (BM-D4A4-1 (3)), stok değeri kuruşu kuruşuna (S-D4A4-1 = A), faturasız girişin K fiyatı
(S-D4B1-1 = A), ödeme rolü (BM-6 / BM-D4A3-1 (2)), KDV Özeti detayı (BM-D4A3-1 (3)), şüpheli satırın günü (İş 5), evrak etiketi (BM-D4A5-1 (5)); S-SUR7-1 bu turda kodlanmadı.

## §15 TAM `npm test` — DÖRT PARÇA (UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme `test/**/*.test.mjs` = 776 dosya, 194'er; kanıt `docs/kanit/2026-12-03/d4a6-tam/`)

| Parça | Süre (UTC) | Geçti / toplam | Kırmızı | Tabanda da mı |
|---|---|---|---|---|
| 1 | 19:44 → 20:04 (20 dk) | 1842 / 1842 | — | — |
| 2 | 20:04 → 20:35 (31 dk) | 1571 / 1571 | — (c0ceb26ab'nin kuru koşu testi dahil) | — |
| 3 | 20:35 → 21:01 (26 dk) | 1922 / 1923 | `kural-farki-kapi-disi-250` [6] "göç 50 …": `63 !== 59` — test açılıştaki şema sürümünü 59'a sabitliyordu; bu turun göçleri 63'e çıkardı | **HAYIR** — tabanda 18 / 18 (şema 59; `d4a6-kfkd-taban-UTC`). Beklenti BİLEREK 63 (öbür sabitleyen testler gibi; 67e65fc7f); yeniden koşu UTC 18 / 18, İstanbul 18 / 18 |
| 4 | 21:01 → 21:22 (21 dk) | 1635 / 1635 | — | — |

TOPLAM 6970 / 6971 → kırmızının nedeni okundu, düzeltildi, dosya iki TZ'de yeşil (tam test YENİDEN koşulmadı — yalnız o dosya; düzeltme yalnız beklenen sürüm sayısı).
ŞEMA KAPISI ve GERİ YÜKLEME komşuları (ders 10): `sema-kapisi-bs7` (parça 3) YEŞİL; `isgecmisi-230-geri-yukleme-yetki` (3), `geri-yukleme-uyari-244` (2), `banka-210-gg-geri-yukle` (1) ve parçalardaki
bütün "geri yükleme" alt testleri YEŞİL. TARAMA eksiği (dürüstçe): şema sürümünü sabitleyen testleri `git grep "user_version"` ile ararken bu dosya gözden kaçmıştı (satırın sonundaki
uzun yorum); tam test yakaladı. Son tarama: `user_version` + 5x / 6x sayısı geçen başka sabit yok.
Not: parça 1 9cb729d78'de başladı, parça 2–4 sırasında ağaçta yalnız `test/devir-d4a6-iletiler.test.mjs` (c0ceb26ab) ve kanıt belgeleri değişti — o dosya parça 2'de yeni hâliyle koştu.

## §16 HIZ (ders 47, 52, 53 (a)) — **DOĞRULANMADI (yük)**

Ölçüm kilidi (`olcum.lock`) koşu boyunca başka oturumların PAYLAŞIMLI yük koşularıyla doluydu (`flock -x -n` reddetti; kural 50 gereği süreli işte beklenmedi); ölçümler `flock -s` ile, her ölçümün
başında `/proc/loadavg` yazıldı — 1 dk yük UTC 2,57–4,07, İstanbul 2,48–5,09: **HEPSİ 2'nin üstünde → GEÇERSİZ**. Ana oturum ölçmeli: `docs/kanit/2026-12-03/d4a6-hiz/betik-hiz6.sh.txt`
(`OLCUM_PAROLA=… flock -x <scratchpad>/olcum.lock bash hiz6.sh hazirla <TZ> <sıra>` sonra `… olc <TZ> <sıra>`; eski kopya `git worktree add --detach … t252-d4a6-taban`, yeni bu turun ucu).
Gösterge (GEÇERSİZ yük altında; iki sıra):

| Yol | UTC eski → yeni (eski önce) | İstanbul eski → yeni (yeni önce) |
|---|---|---|
| Açılış + göç (devirsiz, v45 → v59 / v63) | 20.761 → 21.232 ms | 25.503 → 25.232 ms |
| Ön izleme (100 bin devir) | 18.935 → 17.742 ms | 17.291 → 19.999 ms |
| Kuru koşu | 56.186 → 52.837 ms | 53.607 → 53.385 ms |
| Takas (eski: kancayla zorla; yeni: kancasız) | 55.189 → 52.955 ms | 56.251 → 53.042 ms |
| Devirsiz Ana Defter (tam) sıcak medyan | 3.182 → 3.223 | 3.562 → 3.379 |
| Devirsiz Mutabakat | 6.915 → 7.488 | 7.376 → 7.178 |
| Devirsiz KDV Özeti (2026 / tümü) | 2.234 → 1.993 / 2.292 → 2.717 | 2.434 → 2.194 / 2.398 → 2.270 |
| Devirsiz Stok Hareketleri (tümü) | 854 → 836 | 907 → 994 |
| Devirsiz Cari Bazında Tahsilat (tümü) | 1.757 → 1.741 | 1.490 → 1.817 |
| Devirsiz Cari Listesi | 689 → 834 | 680 → 837 |
| Devirsiz Vade Takip (olay döngüsü en çok) | 815 → 700 (1.816 → 1.761) | 766 → 831 (1.779 → 1.916) |
| Devirli Ana Defter (tam) | 1.329 → 1.731 | 1.348 → 1.289 |
| Devirli Mutabakat | 2.468 → 3.047 | 2.578 → 2.255 |
| Devirli KDV Özeti (2026) | 668 → 781 | 641 → 689 |
| Devirli Vade Takip (olay döngüsü en çok) | 663 → 1.107 (1.166 → 1.382) | 796 → 757 (1.367 → 1.123) |
| Devirli Stok Durumu / Hareketleri / Özet | 19 → 22 / 17 → 10 / 22 → 19 | 53 → 29 / 13 → 14 / 13 → 14 |

Okuma: iki sırada TUTARLI kötüleşen tek gösterge **devirsiz Cari Listesi (+%21 / +%23)** — yanıt sha'sı AYNI; bu turun o yola eklediği tek iş kuyruk girdisinin iki okuması (BM-6 `devir_role`, İş 5 şüpheli
günü). Ayrı ölçüm (`sorgu-sure.txt`, 100 bin satırlı arşiv kopyası): `PRAGMA table_info` 0,041 ms, `devir_role` okuması 0,009 ms, şüpheli günü okuması 0,019 ms (medyan; devirsiz dosyada satır 0; toplu
yol bir kez çağırır) → +150 ms'yi açıklamaz; GEÇERSİZ yükün gürültüsü olması olası ama **DOĞRULANMADI** — ana oturumun yüksüz ölçümünde Cari Listesi ayrıca bakılmalı. Devirli Vade Takip ve Ana
Defter iki sırada ters yönde (gürültü); devirli dosyalar içerik olarak da farklı (yeni: 336.90 fişi, işaretli ödeme satırları 848). Göçler 60–63'ün açılışa eklediği süre ölçülemeyecek kadar küçük
(iki sırada ±0,5 s). Kötüleşen yol bulunmadı (kanıtlanmadı da).

## §17 KURU BİRLEŞİM ve EKRAN GÖRÜNTÜLERİ

KURU BİRLEŞİM (bu turun son ucu 3f81a1554 üzerinde, rapor commit'inden hemen önce):
- `git merge-tree --write-tree HEAD t252-k4b1-uc` (KİLİT TUR 4b-1, 273454fe4) → ÇAKIŞMASIZ, ağaç 85b2812b1ce6…, çıkış 0.
- `git merge-tree --write-tree HEAD t252-bkt2-uc` (BKT-2, 3acada96d) → ÇAKIŞMASIZ, ağaç 965584dbd20a…, çıkış 0.
(Rapor commit'i yalnız bu belgeyi ekler — sonucu değiştirmez.)

EKRAN (İş 7; ders 57 — `docs/kanit/2026-12-03/d4a6-ekran/`, betik `betik-ekran-is7.mjs.txt`): `is7-devirsiz-liste.png` ↔ `is7-devirli-liste.png`, `is7-devirsiz-kart.png` ↔ `is7-devirli-kart.png`.
Liste ve kart başlığı iki dosyada aynı metin "Bankada Tahsilde · Ziraat Bankası · 15.12.2026"; hesaplanmış stil aynı (DM Sans, 11px, 800, rgb(42, 79, 143), yükseklik 20); `is7-ekran.json`
karşılaştırma dört alanda AYNI. Görüntüye bakıldı: devirli kartta "Bankada Tahsilde" kutusu "15.12.2026 · BNK-2027-000001", İşlem Geçmişi "01.01.2027 Devir · P-1" (§8-1 — BAŞ MİMAR KARARI).

## §18 SONRAKİ DEVİR TURUNA (yetişmeyen maddeler dahil)

1. **İş 8 — D4a TUR 3 İş 6'nın altı alt maddesi (bu turda YAPILMADI; görev metni 8'i sonraki tura bırakmaya izin veriyor):** (a) Ödeme Sözü plan satırı; (b) POS bekleyen 108.NN; (c) BM-K2-1 'önce Ters
   Kaydet' adımı + kalıcı test; (d) tersKayitKSonrasi ön izlemede; (e) bankaya geçmemiş POS; (f) Devri Yenile'nin iki dosyalı okuyucu arayüzü (yalnız okuyucu). Her biri ayrı kırmızı testle.
2. **'BEKLEYEN' sınıfının kaldırılması** (TUR 5 §11-1 / ÖNERİ A — `lib/integrity.mjs` `invoice:offset` devir kalemi hedefini tanısın): bu turda 100 bin veride sınıf 0 (bekleyen satır kalmadı), ama sınıf
   KALDIRILMADI; Ocak'ta eski yıl faturasına Kapatılacak Fatura / Mahsup Et olan dosyada takas hâlâ DURUR (güvenli yön; ileti §11'deki "Devir Denetimi Tutmadı").
3. **S-SUR7-1 = A'nın kodu** — S-SUR7-2'nin (§7) yanıtından SONRA: cari defter satırı (`lib/accounts.mjs`) + seçilen seçeneğe göre üç Tahsilat okuyucusu birlikte; etki tablosu §6.
4. **Evrak kartındaki fiş numarası künyesi** (§8-1 — BAŞ MİMAR KARARI'na bağlı; D5 ekran turu): `archive_refs` no alanı bu turda boş yazılıyor.
5. **v2.5.1 zincir fikstürü**: bu turun veri çeşidi (cari, taksit, Excel kartı, fatura, evrak, banka / POS, şüpheli, stok, kayıt tahsilatı) — iki şirket ve 12+ ay hacmi DENENMEDİ (§20).

## §19 SONRAKİ SÜRÜME (20.11 kuralı — programı / kullanıcıyı etkilemeyen iç bakım)

- `server/routes/devir.mjs` `UNWRITTEN_MONEY` içindeki `"mahsup-ayirimi"` anahtarı: devir kütüphanesinde bu türü yazan yer yok (`git grep` — yalnız sözlükte); ölü anahtar temizliği.
- M06 / M24 eşdeğer mutantlarının gösterdiği savunma katmanları (defterin devirRun dalı, işçinin DURDURUR denetimi) — kalıcı test yerine kod yorumunda "savunma katmanı" notu.
- Hız / sınıf betikleri (`d4a6-sinif-son/`, `d4a6-hiz/`) not defterinden kalıcı araca taşınabilir.

## §20 DENENEN / DENENMEYEN / DOĞRULANMADI / BİLİNEN SINIRLAR

DENENEN (dersler): 7 (her yeni test tabanda kırmızı, nedeni okundu — §4), 10 (komşu `git grep` — §3; eksiği tam test yakaladı — §15), 13 (sahte saat `now`), 17 (v2.5.1 gerçek koduyla
üretilmiş veri, zincirleme göç — §13), 23 / 54 (eski kod `git worktree add --detach`), 38, 41 (tam `npm test` bir kez, dört parça — §15), 51 (eski kopyaya yeni test), 53 (devirsiz sha eşdeğerliği
100 bin — §9), 55 (parçalar ≤ ~31 dk, zincir dış sınırı toplamdan), mutasyon iki TZ (§10), kâhin ↔ program iki kodda (§14), 100 bin kabul iki TZ (§12), ekran + hesaplanmış stil (§17).

DENENMEYEN:
- İş 8 (altı alt madde) — yapılmadı (§18).
- S-SUR7-1 = A'nın kodu — soru S-SUR7-2 yanıtı bekleniyor (§7); yalnız etki listesi.
- e2e senaryoları (Playwright) — bu turun kodu yeni ekran / düğme eklemedi; CI e2e'si ana oturumun birleşiminde.
- v2.5.1 zinciri tek şirket, birkaç ay hacmi; iki şirket ve 12+ ay hacimli v2.5.1 verisi DENENMEDİ.
- Windows (CI) — bu tur yalnız Linux; göç / devir dosya yolları değişmedi (ders 48: dosya silen / taşıyan yeni ürün yolu YOK).
- Tam test yalnız UTC (görev metni gereği); İstanbul'da yalnız değişen alanın testleri ve komşular.

DOĞRULANMADI:
- HIZ (§16) — yük > 2 bütün ölçümlerde; betik yolları verildi; özellikle devirsiz Cari Listesi (+%21 / +%23 gösterge).
- Yaygın programların (Mikro, Logo, Netsis, AKINSOFT) Excel açılışı tarih ayrımı (§7) — belgesi okunmadı.
- Sürücü (kâhin) devirli senaryolarda bu turun sayılarını gözlemiyor (devir U) — §14.

BİLİNEN SINIRLAR (öneri; karar baş mimarda):
- Göç 61'den önceki kart fiyatı değişiklikleri bilinmez (§8-2).
- 'Bekleyen' sınıfı duruyor: Ocak'ta eski yıl faturasına Kapatılacak Fatura / Mahsup Et olan dosyada takas durur (güvenli yön; §18-2).
- M06 / M24 eşdeğer mutant (savunma katmanı; §10).

## §21 D4c TUR 2'NİN GÖREV METNİNE GİRMESİ GEREKENLER (Devri Geri Al / Devri Yenile — bu turda MANTIĞA DOKUNULMADI)

1. Geri Al devir öncesi yedeği DOSYA düzeyinde geri yükler (`undo.mjs`); yedek bu turun göçleriyle şema 63'te alınır → göç 60–63'ün tabloları / sütunu geri yüklenen dosyada da var (boş ya da devir öncesi hâli).
2. `payment_openings` ve `vat_invoice_openings` YALNIZ devir satırıdır (`devir_run` dolu); Geri Al'ın "devirden sonra eklenen satır" sayımı (`UNDO_COUNT_TABLES` / `countAfterDevir`) devir satırlarını
   saymaz — bu iki tablo sayıma eklenecekse `devir_run = ''` süzgeciyle (kullanıcı bu tablolara satır yazamaz; beklenen sayı 0).
3. `account_entries.devir_role` bir SÜTUN; devir satırının kendisi `devir_run` ile zaten devir satırıdır (sayım değişmez). Devri Yenile yeni devirde rolü yeniden yazar.
4. `stock_price_history` (sınıf D, aynen) Geri Al sayımında YOK: devirden sonra yapılan kart fiyatı değişikliği Geri Al'da `stock_items` değişikliğiyle birlikte kaybolur — Geri Al'ın kullanıcıya
   gösterdiği "devirden sonra girilen kayıtlar kaybolur" uyarısına fiyat değişikliği de girmeli mi (D4c TUR 2 kararı; öneri: ürün kartı değişikliği zaten sayılıyorsa ayrıca gerekmez).
5. `archive_refs` (cheque_collections, given_date) satırının no alanı boş — Devri Yenile arşiv başvurusunu yeniden yazar; Geri Al dosyayla gider.
6. Kanca `olcumSartAtla` KALKTI: D4c'nin testleri takası ölçüm şartını atlatarak yapamaz — programın kendi devri (`test/fixtures/devir-d4a-yeni-yil.mjs` artık programın devrini çağırıyor).
7. DEVİR NEDEN DURDU: Geri Al / Devri Yenile'nin reddi de §11'deki gibi açık Türkçe cümle + gidilecek yer; "Devir Denetimi Tutmadı" iletisi artık farkları ve canlının durumunu söylüyor (Devri Yenile'de de aynı ileti).

## §22 KILAVUZ METNİ ÖNERİSİ (kılavuza DOKUNULMADI — yalnız öneri; "nasıl yapılır" hap bilgi, sürüm / teknik anlatım yok)

**Yıl Sonu Devri › Devir Durdu: "Devir Denetimi Tutmadı"**
Devir, hazırladığı kopyaları denetler; tutmayan bir hesap bulursa uygulanmaz ve verileriniz değişmez. İletide hangi hesapta ne beklendiği ve ne bulunduğu yazar.
- İletide "canlı dosyada kırmızı" diye bir hesap adı varsa: Yönetim › Sistem › Mutabakat Testi'ni çalıştırın, kırmızı maddeyi düzeltin, sonra Ön İzleme'yi yeniden başlatın.
- İletide "Canlı dosyanızın Mutabakat Testi yeşil" yazıyorsa: düzeltilecek kaydınız yoktur; Devir Raporu'nu (PDF) destek ekibine iletin.

**Yıl Sonu Devri › "Hesabı Atanmamış Banka Bakiyesi Var"**
Bakiyesi olan bir banka alt hesabının banka hesabı, kredi kartı ya da kredisi silinmişse devir başlamaz. Banka › Hesaplar'da hesabı yeniden tanımlayıp bakiyeyi ona aktarın ya da bakiyeyi
kapatıp hesabı kapatın; kayıtlar kilitli dönemdeyse önce Dönem Kilidi'ni geri çekin. Sonra Ön İzleme'yi yeniden başlatın.

**Banka › Hesaplar › Açılış Bakiyesi Gir (devirden sonra)**
Yıl sonu devriyle gelen banka hesabının açılışı devirden gelir ve elle girilemez. Açılış yanlışsa yönetici Ayarlar › Yıl Sonu Devri'nden Devri Yenile'yi kullanır; yeni yılda kapatılacak bir fark için ayrı bir düzeltme hareketi girin.

## §23 'CI LİSTESİNE EKLENECEK'

YENİ e2e YOK. Yeni sunucu testleri (`test/devir-d4a6-*.test.mjs`, 7 dosya) `npm test` kapsamında (dosya deseniyle) — CI'ye ayrıca eklenecek adım yok. Ekran görüntüsü betiği
(`docs/kanit/2026-12-03/d4a6-ekran/`) kanıt betiğidir, CI'ye girmez.

## §24 COMMIT LİSTESİ, DAL UCU, YENİDEN KOŞU KOMUTLARI

Commit'ler (`git log --oneline t252-d4a6-taban..`; hepsi `claude/ajan-252-d4a6` yedek dalında):
8424f93df tasarım · d766017cd İş 1 · 79ef2daef kanıt (sınıf tabanda + İş 1) · 91d5dbd1a rapor taslağı · d0cb52b81 İş 2 · df8b6259b kanıt İş 2 · 4619d2851 kanıt sınıf İş 1+2 ·
055cd4726 İş 3–5 · 6422837b5 kanıt İş 3–5 · a7e73f4ab İş 6 · cd4e7b08e İş 7 · 9cb729d78 kanıt İş 6–7 (+ tasarım notunun göç satırları sırası) · 109732b38 kanıt 100 bin son + ekran ·
c0ceb26ab M25 testi · 465403cd2 kanıt mutasyon · d616ca406 kanıt kâhin · dc8bea0b5 kanıt tam 1–2 · 67e65fc7f şema sabiti 63 + tam 3–4 · 3f81a1554 kanıt hız / eşdeğerlik · (bu rapor).
Dal ucu: `git ls-remote origin claude/ajan-252-d4a6` → raporu taşıyan son commit (devir dönüş iletisinde AYNEN).

Yeniden koşu (ana oturum; `S=<scratchpad>`, betikler `docs/kanit/2026-12-03/d4a6-*/betik-*.txt` — `.txt` uzantısı atılarak):
- Yeni testler iki TZ: `TZ=<UTC|Europe/Istanbul> HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test --test-concurrency=1 test/devir-d4a6-*.test.mjs test/devir-d4a5-evrak.test.mjs test/devir-d4b2-ileti.test.mjs test/devir-d4a1-uzman.test.mjs test/kural-farki-kapi-disi-250.test.mjs`
- Taban kırmızısı: `git worktree add --detach /dev/shm/<ad>/eski t252-d4a6-taban`, yeni test dosyalarını (ve `test/fixtures/d4a6-v251/`, `test/fixtures/devir-d4a-yeni-yil.mjs`) kopyala, aynı komut.
- 100 bin kabul: `betik-sinif.sh.txt` (`d4a6-sinif-son/`) — `TZV=<TZ> OLCUM_PAROLA=<ortamdan> flock -s $S/olcum.lock bash sinif.sh <kod kökü> <etiket> takas` (temiz-100k OKUNUR, kopyada).
- Kâhin: `betik-kahin6.sh.txt` — `TZ=UTC bash kahin6.sh <eski|yeni> cari defter surucu`; karşılaştırma `python3 -I betik-kahin-fark.py.txt …` ve `betik-out-fark.py.txt`.
- Mutasyon: `python3 -I betik-mutasyon6.py.txt <TZ> [M..]` (kopya `/dev/shm/d4a6-mut/kopya` yoksa kurar).
- Tam test: `bash betik-tam-test.sh.txt 1 2` ve `… 3 4` (ayrı zincirler; parça ≤ ~31 dk).
- Hız / eşdeğerlik: `OLCUM_PAROLA=<ortamdan> flock -x $S/olcum.lock bash betik-hiz6.sh.txt hazirla UTC eski-once && … olc UTC eski-once`; İstanbul `yeni-once`; tablo `python3 -I betik-hiz-tablo.py.txt <çıktı> <TZ>`.
- Kuru birleşim: `git merge-tree --write-tree HEAD t252-k4b1-uc` ve `… t252-bkt2-uc`.
