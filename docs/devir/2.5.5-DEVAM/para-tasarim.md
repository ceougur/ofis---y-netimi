# 2.5.5 TASARIM NOTU — PAKET `para` (yıl sonu devrinin kök çözümü · kart Kalan'ı · yeni kart sınırı · ikinci yıl devri)

Kod okuması: `/root/destek-ortam/ana-yk/aday-254` (2ea74165c). Kısaltma: **OQ** = `server/lib/obligation-queue.mjs`, **OI** = `server/lib/obligation-input.mjs`, **AP / PL / PR / RN / OP** = `server/lib/devir/{apply,plan,plan-reader,renew,open-items}.mjs`,
**PLN** = `server/routes/plans.mjs`. "İkiz" = aynı adımların hiç devredilmemiş, 31.12'si kilitli dosyası. ANA KURAL (S-KD3-3 = a): devirli dosyanın borç sırası devirsizinkiyle AYNIDIR.

## 1. Bugünkü durum
- Devir ≤K cari satırlarını ve faturaları yeni yıldan siler (AP:494–520); yerine carinin toplam satırlarını, açık kalemlerini (AP:581, kalemler PL:346–405), kart başına TEK açılış tahsilatını (AP:682–697) ve şüpheli payları (AP:770) yazar.
  Kaybolan bilgi: her ödemenin **günü, sırası, bağı ve taksiti**; kapanmış belgeler; payın kartı (taksiti silinince).
- Yeni yılın borç sırası bu eksikle çalışamaz; bir ön geçiş (`withDevir`, OQ:349) geçmişi TAHMİN eder: net satır en geç vadeden geriye kartlara dağıtılır (`keepOnCards`, OQ:277; sınırı `cardLimits`, PL:416), şüpheli pay
  taksite geri konur (`foldCardShares`, OQ:303), faturanınki faturaya (`joinInvoiceShares`, OQ:232), eşit vadede sıra payın satırından çıkarılır (`s2` OQ:412, `cardOrder` OQ:417). 2.5.3–2.5.4 turlarının hepsi bu tahminin bir köşesidir.
- Sıranın kendisi tek saf işlevdir: `buildObligations(girdi)` (OQ:452). Şüpheli 128 / 120 payı da aynı ön geçişten geçer (`doubtfulBefore`, OQ:1712). Girdi tek yerde kurulur: `obligationExtras` OI:176 → `withExtras` OI:337; bütün
  çağıranlar (cari kartı, liste, yaşlandırma, defter payı, devir planı) bu ikisinden geçer. **Kök çözümün tek giriş noktası burasıdır.**
- Kartın KENDİ hesabı (`allocate`, `server/lib/plans.mjs:72`) sırayı değil kartın tahsilat satırlarını okur ve taksite bağı (`itemId`) kullanır; devrin tek açılış satırı bağsızdır → devirsizde açık olan taksit "Seçilen N. taksit ödendi" diye
  reddedilir (PLN:1536).
- ÖNEMLİ: Devri Yenile, kaynağın şeması programınkinden farklıysa reddeder (`server/routes/devir.mjs:1342`, "Devir Kaynağı Eski Sürümde"); defter kuralı sürümü değişirse de (aynı dosya, `kural-farki`). 2.5.3 ve 2.5.4 şema 68'dir. **2.5.5
  şemayı 69'a çıkardığı an 2.5.3 / 2.5.4 ile devredilmiş hiçbir dosya yenilenemez** — "Devri Yenile düzeltir" diyen bütün BİLİNEN SINIR cümleleri boşa düşer. Bütün paketleri ilgilendirir (Adım 0).

### 1.1 Sınıf tablosu
Eksik bilgi: **G** ödemenin günü / sırası · **T** ödemenin taksiti ya da türü · **Ş** payın kartı / yeri · **İ** borcun ilk günü · **B** kapanmış belge ve bağı · **P** POS bağı · **—** eksik bilgi değil. "B kapatır": aşağıdaki öneri.
| # | Sınıf (B.2 satırı / D) | Kullanıcının gördüğü yanlış | En erken | Eksik | Öneri kapatır mı |
|---|---|---|---|---|---|
| 1 | Sonraki takside bağlı tahsilat (114-1; IK-KOK-3) | en eski taksit ödenmiş görünür; gecikmiş 300 yerine 0 | Oca 2027 | T | evet (H01, H12) |
| 2 | Açık taksite tahsilat reddi (114-2) | "Seçilen N. taksit ödendi" | Oca 2027 | T | evet, Adım 2 ile (H02) |
| 3 | Bağlı tahsilat + Taksit İadesi / karşılıksız çek (S-P345F-1, -2; 108-6; 114-4) | Gecikmiş 800 yerine 1.000 | Oca 2027 | T | evet (H03, H04) |
| 4 | İade + silinen taksit + bağlı tahsilat (114-3) | doğrusu 100, görünen 0 | Oca 2027 | T | evet |
| 5 | Bağsız para, sonra değişen kart (92-1, 108-2) | para başka kartta / faturada; 40–87,50 fazla gecikmiş | Oca 2027 | G | evet (H05, H06, H14) |
| 6 | Payın kartı: üç kart, silinen taksit, D5 (92-2, 114-K16, DK-IK3) | Gecikmiş 100 yerine 0; kart Kalan'ı pay kadar eksik | Oca 2027 | Ş | evet |
| 7 | Aynı gün vadeli kalemler (75, 92-4, 108-5, 120; UC-SIRA, DK-UC-2) | ödeme yanlış kalemi kapatır; Gecikmiş 300 yerine 100 / 250 | Oca 2027 | İ, Ş | evet (H07) — DK-UC-2'nin küçük çözümü gereksizleşir |
| 8 | Devreden faturanın kendi günü, şüphelide (108-1) | Gecikmiş 30 yerine 200 | Oca 2027 | İ | evet (H08) |
| 9 | İki şüpheli kaydın arasındaki fatura; parça sırası (93; PARCA-SIRASI) | öbür kayıt düşer | Oca 2027 | İ, Ş | evet |
| 10 | Kapanmış faturaya sonradan iade (63, 75, 112) | gecikmiş 350 ↔ 50; Açık Faturalar'da fazla satır | Oca 2027 | B | evet (H09), carinin geçmişi saklandıysa |
| 11 | Kapanmış kart: tahsilat / iade, şüphelide Kalan (75, 92-5, 105-a) | Gecikmiş 50 yerine 0; Kalan payı göstermez | Oca 2027 | B, G | evet (H10) |
| 12 | Kartın bölünmemiş kalanı + iade; tek taksiti silinen kart (105-c, 118) | başka taksit kapanır | Oca 2027 | G, T | evet |
| 13 | Fazla bağ + bağsız paradan sonra borç (112) | Gecikmiş 300 yerine 200 | Oca 2027 | G, B | evet |
| 14 | Taksitsiz faturada fazladan 'Borç (Satıştan İade)' satırı (68) | fazla satır | Oca 2027 | B | evet — DOĞRULANMADI |
| 15 | Nakit Akışı / takvim bölüşümü, gecikmiş ADEDİ, yaş günü (96, 108-3, 108-4, 112) | 348 ↔ 273 gün; 1 ↔ 2 adet | Oca 2027 | İ, G | kuyruktan okuyanlar evet; Yaşlandırma'nın hareket günü ayrı okur → Adım 4 |
| 16 | Devirden sonra iptal edilen Ocak iadesi (55) | tutar karta dönmez, açık fatura görünür | Oca 2027 | — (yazma yolu) | HAYIR → BİLİNEN SINIR |
| 17 | Devir durur: açığından fazla bağ + iade; Aralık'ta tam kapanan iadeli fatura (76-2, -4, -5; 105-b; IKI-KOSE) | devir 'Devir Denetimi Tutmadı' | Oca 2027 | — (K'deki plan) | HAYIR (plan K öncesinde okur); 18 ile azalır |
| 18 | Kilidin böldüğü ödeme (94, 76-1) + **YENİ KÖŞE** (§2.5) | tutar 120 ↔ 128 kayar; Mutabakat kırmızı ya da YEŞİLKEN devir durur; devirsizde de | Oca 2027 | — (kural) | S-255-PARA-1 yanıtına bağlı |
| 19 | İkinci devirde faturasız borcun günü (90) | 384 gün yerine 591 | Oca 2028 | İ | evet, Adım 5 |
| 20 | İkinci devirde şüpheliden çıkmış kart payı (92-3) | kart Kalan'ı 400 yerine 200 | Oca 2028 | Ş | evet, Adım 5 |
| 21 | İkinci devirden sonra iade sınırı (66) | 3 adetlik faturada 4. adet kabul | Oca 2028 | B | ayrı küçük düzeltme, Adım 5 |
| 22 | İkinci devir ve bekleyen bağlı POS (116) | devir durur | **Oca 2028 (31.12.2027 devri)** | P | ayrı küçük düzeltme, Adım 5 |
| 23 | Yalnız 2.5.3 ile devredilmiş dosya (110; I8, K10, K14) | taksit dağılımı, Gecikmiş | Oca 2027 | hepsi | yalnız geçmişi sonradan yazılırsa (S-255-PARA-2) |
| 24 | Kilitli Ocak + yeni kural (KILITLI-OCAK) | 'Kural Değişikliği Farkı' uyarısı | Oca 2027 | — | değişmez; uyarı yerleşik |
| 25 | Kart başlığındaki Kalan (70, 82) | Kalan 900, borç 800 | bugün, devirsizde de | — | §2.3 |
| 26 | Yeni kart sınırı (S-C5C-4, SK-57) | 600'lük kart reddedilir | bugün, devirsizde de | — | §2.4 |
| 27 | Yıl sonunda alış ↔ satış netleşmesi (S-K4B2-4 = A; BM-254-B4-SINIR) | — KARARLI tasarım | — | — | öneri kilitli ikizle aynı hesaplar: 46 alışlı rastgele müşteride fark 0; B4 görünümünü ana oturum denetlesin (§12) |

## 2. Çözüm

### 2.1 Kök çözüm: üç yol karşılaştırması
| | (A) Devir satırlarına eksik kimlikleri ekle | **(B) Kuyruğun ≤K girdisini salt okunur sakla — ÖNERİ** | (C) Her hesapta arşiv dosyasını oku |
|---|---|---|---|
| Ne | kart açılışı taksit başına; paya kart / taksit / ilk gün; ödemeye gün | cari başına tek JSON: ≤K satırlar, faturalar, bağlar, çek olayları, iade kayıtları, mahsuplar, bağ zamanları, şüpheli kayıt. Yeni yılda devrin satırları yerine bu geçmiş girer, AYNI `buildObligations` koşar | (B) ile aynı hesap, kaynak arşiv |
| Kapanan sınıf | 1, 2, 3, 6, 7, 8, 9, 19, 20 | 1–15, 19, 20 (2: Adım 2 ile; 15'in Yaşlandırma kısmı: Adım 4) | (B) ile aynı |
| Kapanmayan | 5, 10, 11, 12, 13 (kapanmış kalem ve ödeme sırası yok) | 16, 17, 18, 24 | aynı |
| Değişen yer (kestirim) | PL, AP, RN, OQ ön geçişi (212–406 arası büyür), OI — ~600 satır | yeni modül ~250, AP / RN / OI / PR ~150 — ~400 satır; ön geçişe DOKUNULMAZ | ~350 satır + arşiv açma her istekte |
| Veri / hız | ihmal edilir | 100 binde 108.553 cari satırı, 35.934 fatura, 1.484 cari → 20–25 MB (~%8, KESTİRİM); kuyruk süresi 60–90 müşteride bugün 100–153 ms, (B) 72–119 ms (kaba ölçüm, 6 tohum) | arşiv açma + 284 MB dosya; ölçülmedi |
| 2.5.3 / 2.5.4 ile devredilmiş dosya | yenilenmeden değişmez | geçmişi yoktur → bugünkü yol AYNEN (sayı değişmez); geçmişi arşivden sonradan yazılabilir (S-255-PARA-2) | hemen düzelir |
| Devri Yenile / Geri Al | yeni sütunlar taşınır | tablo `devir_run` ile silinir / yeniden yazılır; Geri Al dosyayı geri koyar | etkilenmez |
| İkinci devir | sınıf 19, 20 ayrı kurallar | aynı işlev 2027'nin birleşik girdisini yazar | iki arşiv zinciri |
| Dönem kilidi / açılış fişi | değişmez | değişmez (satır, bakiye, fiş aynı) | değişmez |
| Risk | YÜKSEK: tahmin kuralları çoğalır, 2.5.3–2.5.4'ün gerileme ailesi | ORTA: tek giriş noktası; asıl risk çıktının devir kalemine geri çevrilmesi | YÜKSEK: para dış dosyaya bağlı, dosya yoksa sayı değişir |

**Öneri (B).** Nedeni: (A)'nın bilgisi (B)'nin alt kümesidir; kart devirden sonra değişince bağsız para KAPANMIŞ kalemlere de dönebilir, bunu ancak bütün girdi üretir. (C) yalnız (B)'nin geçmişini sonradan doldurmanın kaynağıdır.

### 2.2 (B) nasıl çalışır — kural kural
1. **Yazma.** Devir, yeni yılı budamadan ÖNCE (AP:494) her cari için birleşik girdinin (≤K) kuyruğun okuduğu alanlarını yazar. Yazılacak alanlar: `accountSettleInput` + `obligationExtras` çıktısı (OI:391 civarı ve OI:176) — deneme `gecmis.mjs` bu
   alanlarla çalıştı. 'Yalnız Bakiye' seçeneğinde YAZILMAZ (kalemler bilerek taşınmıyor).
2. **Okuma.** `withExtras` (OI:337) içinde: carinin geçmişi varsa (a) devrin bu cariye yazdığı satırlar (`devir-<yıl>-…` cari satırları, kart açılışları) girdiden çıkar, (b) geçmişin satır / fatura / bağları eklenir, (c) yeni yılın devir kalemine
   kurulmuş bağları (tahsilat bağı, mahsup, iade) asıl belgeye çevrilir (kalem kimliğinin son parçası asıl kimliktir). Geçmiş yoksa girdi AYNEN.
3. **Taksitler canlıdır.** Kartın taksitleri geçmişten değil bugünkü `plan_items`'tan okunur (Yeniden Dağıt iki dosyada da aynı satırları kurar); geçmişteki taksit bağı, taksit silinmişse bağsız sayılır — devirsizdeki gibi.
4. **Çıktı çevirisi.** Sonuçta asıl kalem → devir kaleminin satır kimliği. Okuyucular `devir-…` kimliği arar: `devirSideOf` (OQ:217; `server/routes/invoices.mjs:773`, 4115), `devirOpenInvoiceItems` (OP:81; `server/routes/overview.mjs:211`, 388;
   `server/routes/report-center.mjs:2088`, 2655). **Çeviri eksik kalırsa kalem bir ekranda kaybolur — en büyük risk budur; her okuyucuya bir hücre.**
   **Yazma yolu da geçmişi okumalı:** yeni yılda yazılan iade hangi taksiti kapattığını YAZILDIĞI AN kaydeder. Yalnız okuma değişince 3 müşteri yanlış kaldı (tohum 13, 14, 16); giriş `withExtras`'a konunca üçü de düzeldi (`kanca.diff`).
   Eski kodla yazılmış iadenin kaydı kendiliğinden düzelmez.
5. **Kapanmış belge yeniden açılırsa** (kart ileri tarihe alınınca bağsız para karta geri döner): kalemin devir satırı yoktur. Bakiye ve Gecikmiş doğru, ama "Kapatılacak Fatura"da seçilemez → bu cariye geçmişten üretilen salt görünür kalem; yetişmezse
   BİLİNEN SINIR.
6. **Defter ayrılmaz.** 128 / 120 payı aynı girdiden (`doubtfulBefore`, OQ:1712) → geçmiş oraya da girer; açılış fişi değişmez.
7. **Eski yol durur.** `withDevir` ve yardımcıları silinmez (geçmişsiz dosyalar için); yeni kod onlara dokunmaz.

### 2.3 Kart başlığındaki Kalan (S-254-KART-KALAN = B)
- Tek formül `shownTotals` (PLN:426): Kalan = Toplam − Tahsil Edilen − İade ile Kapanan. Üç ekran da onu çağırır: kart penceresi ve Taksitler listesi `withQueue` (PLN:343), cari listesi `shownTotalsOf` (PLN:437), cari kartı `queueSummaryOf` (PLN:456).
- Koştum (`sinir.txt`): kart 900 + Alacak Yaz 100 → Kalan 900, kuyruktaki kalan 800, cari bakiye 800.
- Değişiklik: kuyrukta kartın Alacak Yaz ile kapanan payı ayrı toplanır, `returned` gibi Kalan'dan düşer. Ekrandaki eşitlik (Tahsil + Kalan + İade ile Kapanan = Toplam) korunmalı; pay "İade ile Kapanan"a eklenir (öneri; yeni gösterge açmaz).
- Tahsilat sınırı ETKİLENMEZ: form kartın kendi kalanını okur (`ownRemaining`, S118 = B); koştum: aynı kartta 850 kabul edildi. Kâhin kuralı Y6-4 "Kart kalan = toplam − ödenen" değişir → kâhin girdisi (§9) ve beklenti değişikliği (§7).
- Kod notu (PLN:411 civarı) alış netleşmesini de "karar yok" diye sayar; karar metni yalnız Alacak Yaz'ı söyler → S-255-PARA-3.

### 2.4 Yeni kart sınırı (S-C5C-4 = A)
- Kural AYNEN (`docs/devir/C5C-ILKE-TASLAK.md` 3.6): "**A (öneri):** 2.5.1'de sınır tek borç sırasından — 600'lük kart açılır. Ödeme Hatırlatma ile AYNI pakette değil, ayrı küçük tur (taksit kartı dosyası, cari kâhini; hatırlatmanın kime / kaç
  kezine dokunmaz)." Ekleri: SK-57 = A (sınır 600; öbür kartın açık taksitleri ikinci kez taksitlendirilmez), SK-58 = A (yeni kart, karta girmemiş açık borcu borç sırasıyla taşır), SK-59 = A (taksitli faturanın taksitleri de karta girmiş sayılır).
- Bugün: `uncoveredDebt` (PLN:835) = bakiye − Σ kapsayan kartların KENDİ kalanı. Koştum: örnekte 600 / 600,01 / 900 REDDEDİLDİ, 300 açıldı.
- Yeni: bakiye − Σ (kartın kuyruktaki açık kalanı + kapsayan kartın taksitlere bölünmemiş açık kısmı). Örnekte 900 − 300 = 600: 600 açılır, 600,01 reddedilir. Çağıranlar: `assertCoverable` (PLN:1142; yeni kart 1169, düzenleme 1252), geri yükleme
  (PLN:1106), toplu kart (`server/routes/accounts.mjs:2185`). `server/routes/plan-transfer.mjs:158` aynı kuralın ikinci kopyasıdır, yolu kapalı (2.4.5 madde 2) → yorumuna not, kod değişmez.
- Uyarı: "Yeni Borç" kartı 900 varken Mevcut Borç 900 bugün KABUL ediliyor (koştum); taksitli faturada reddediliyor. SK-57'nin gerekçesi harfiyen uygulanırsa bu da reddedilir — bugünkü davranış değişir; ana oturum onaylasın (§12).

### 2.5 Kilidin böldüğü ödeme (sınıf 18)
Kural kararı yok → S-255-PARA-1. Yanıt gelene kadar kod yazılmaz. **Yeni köşe (tohum 15, müşteri C59; 2.5.4 adayında ve v2.5.3'ün sunucu koduyla AYNI, yani gerileme değil):** 17.11 tahsilat 100 · 19.11 taksitli fatura 150 (3 × 50, ilk vade
01.02) · 19.11 açık fatura 200 (vade 01.02) · 25.11 açık fatura 400 (vade 04.02) · 02.12 tahsilat 300 · 08.12 taksitli fatura 1.200 (3 × 400, ilk vade 15.01) · 30.12 şüpheli 450 · 03.01 tahsilat 100, 200'lük faturaya bağlı.
05.01'de 120 / 128: kilitsiz 1.050 / 400, 31.12 kilitlenince 1.000 / 450 (Mutabakat ikisinde de yeşil), devrin yeni yılı 1.100 / 350 → devir "Devir Denetimi Tutmadı" ile durur. Bağ faturanın açığından FAZLA değildir; sınıf B.2
94'ten geniştir. 8 tohumun 630 müşterisinde 1 kez. Geçmiş verilerek denendi, yine durdu (verinin devrin ayrı iş parçacığına ulaştığı DOĞRULANMADI). Kök neden ÇÖZÜLMEDİ.

### 2.6 Adımlar (her biri tek başına sınanır)
- **Adım 0 — Devri Yenile'nin şema engeli** (`server/routes/devir.mjs:1342`): kaynak kopyası taban denetiminden önce programın göçüyle güncel şemaya çıkarılır (`migrateArchive` düzeni, `server/lib/devir/archive-open.mjs:120`). Ölçü: v2.5.3'ün gerçek
  koduyla devredilmiş dosyada Yenile 'sema-farki' vermeden biter. Defter kuralı sürümünü başka paket (ör. `fatura`) yükseltirse `kural-farki` aynı kapıdan durdurur → ana oturum paketler arası denetler.
- **Adım 1 — Geçmiş tablosu + yazma + okuma + çeviri** (sınıf 1, 3–14). Ölçü: rastgele ikiz karşılaştırması (`dene.mjs`) 8 tohumda kuyruk farkı 0 (denemede 4 tohum / 322 aynı adımlı müşteri: bugün 35 farklı, öneri 0); matris testindeki bilinen farklar (`ACIK_FARK`, `ACIK_OZET`) kapanır; bozulan 0.
- **Adım 2 — Kart açılışı taksit başına** (sınıf 2): kart açılışı tek satır yerine bağlı taksit başına bir satır + bağsız kalan. Dokunduğu yerler §3. Ölçü: H02 yeşil; ana defterin açılış fişi bayt bayt aynı.
- **Adım 3 — Kart Kalan'ı (§2.3) ve yeni kart sınırı (§2.4)**: devirden bağımsız, ayrı küçük tur. Ölçü: üç ekranda 800; sınır örneği 600.
- **Adım 4 — Yaş günü** (sınıf 15): Alacak Yaşlandırma'nın hareket günü (`server/lib/receivable-aging.mjs:131`) kuyruktaki kalemin gününden okunur. Ölçü: 40 müşterilik rastgele yaşlandırma ikizi.
- **Adım 5 — İkinci devir** (sınıf 19–22): geçmiş birleşik girdiden; POS bağı izlemesi devir kalemine kurulmuş bağı da keser (AP:415 yalnız `invoices` satırına bakıyor); iade sınırı bütün arşivlerin iadelerini sayar
  (`server/lib/devir/archive-invoices.mjs` `readArchiveInvoice`). Ölçü: `KODLAR_2028` farkları 0; bekleyen POS'lu ikinci devir geçer.
- **BİLİNEN SINIR kalacaklar:** 16 (geri alınan iade; sık ama tutar doğru, elle Mahsup Et), 17 (devir durağı; plan K öncesinde okur), 24, 31.12'de kapanmış faturaya yeni yılda tahsilat bağlama (404; ekran seçtirmez) (uyarı yerleşik). Fayda: sınıf 1–3, 5 en sık (taksite bağlı tahsilat); 9, 13, 14 seyrek.

## 3. Dosya tablosu
| Dosya | İşlev | Ne değişir | Başka pakette mi |
|---|---|---|---|
| `server/lib/devir/history.mjs` (YENİ) | geçmişi kur / oku / birleştir / geri çevir | yeni | hayır |
| `server/lib/migrations.mjs` | şema 69 (TEK göç, bütün paketler) | tablo `devir_history` | EVET, ortak göç |
| `server/lib/devir/apply.mjs` | `writeOpenings` (558), kart açılışı (682–697), `posTraceBondsOf` (406), `APPLY_RULES` (38) | geçmişi yaz; taksit başına açılış; POS bağı; yeni tablo sınıfı | hayır |
| `server/lib/devir/plan-reader.mjs` | `DEVIR_TABLE_CLASSES` (44), `readDevirFacts` (865) | yeni tablo; ikinci devirde geçmişli girdi | hayır |
| `server/lib/devir/renew.mjs` | `renewNewYear` (370), silme listesi (529) | `devir_history` silinir ve yenisi taşınır | hayır |
| `server/lib/obligation-input.mjs` | `withExtras` (337), `obligationExtras` (176) | geçmişli carinin girdisi | hayır |
| `server/lib/devir/open-items.mjs`, `server/lib/receivable-aging.mjs` | kalem okuyucuları | Adım 4 | hayır |
| `server/lib/accounts.mjs` (21, 135, 166), `server/routes/accounts.mjs` (523–565), `server/routes/ledger.mjs` (~245, 274) | kart başına TEK açılış varsayımı | Adım 2: taksit başına çok satır | `fatura` paketiyle çakışma DOĞRULANMADI |
| `server/routes/plans.mjs` | `shownTotals` (426), `uncoveredDebt` (835) | Adım 3 | DOĞRULANMADI |
| `server/routes/devir.mjs` (1342) | Yenile'nin şema engeli | Adım 0 | EVET, bütün paketler yararlanır |
| `server/lib/devir/archive-invoices.mjs` | iade sınırı | Adım 5 | hayır |

## 4. Veri
| Tablo | Sütun | Tür | Varsayılan | Eski veride |
|---|---|---|---|---|
| `devir_history` (YENİ) | `account_id` | TEXT NOT NULL | — | satır yok |
| | `year` | TEXT NOT NULL | — | satır yok |
| | `devir_run` | TEXT NOT NULL | `''` | satır yok |
| | `data_json` | TEXT NOT NULL | `'{}'` | satır yok |
| | `created_at` | TEXT NOT NULL | `''` | satır yok |
Birincil anahtar (`account_id`, `year`); dizin `devir_run`. Var olan tabloya sütun EKLENMEZ. Kart açılışının taksiti var olan `item_id` sütununa yazılır.
- **2.5.3 / 2.5.4 ile devredilmiş dosya:** tablo boş → sayılar AYNEN. Geçmişi sonradan yazmak kullanıcı kararıdır (S-255-PARA-2).
- **Yıl Sonu Devri:** yalnız yeni yıl dosyasına yazılır; arşivde boş kalır. **İkinci devir:** önceki yılın geçmişi + 2027 birleşik yazılır, eski satır silinir (tek satır, zincir yok).
- **Devri Yenile:** eski çalışmanın satırları silinir, yeni çalışmanınki yazılır; önce Adım 0. **Devri Geri Al:** devir öncesi dosya geri gelir, tablo boş; ek iş yok.
- **Yedekten dönüş:** tablo dosyanın içindedir, birlikte döner. **Şirket Verisini Sıfırla:** yeni tablo silinen kümeye girer. **Silinenler:** silinen cari geri gelince geçmişi yerindedir (cari kimliği değişmez); cari kalıcı silinirse satır da silinir.
- **Dönem Kilidi:** devirli dosyada K kilitlidir; geçmiş salt okunurdur, kullanıcı yolu yazamaz. **İki şirket:** tablo şirket dosyasındadır, ortak dosyaya girmez.
- **KVKK:** geçmişte açıklama metni, telefon, ad TUTULMAZ; yalnız kimlik, gün, tutar, tür, bağ.

## 5. Nasıl bozulur?
1. Çeviri unutulur: kalem Açık Faturalar'da, "Kapatılacak Fatura"da ya da Mahsup Et'te kaybolur. 2. Geçmiş VE devir satırı birlikte sayılır: borç iki kat (denemede iki kez birleştirince Gecikmiş 100 yerine 600). 3. Yalnız okuma yolu değişir, yazma
eski kalır (§2.2-4). 4. Taksit silinip yeniden açılır: geçmişteki bağ olmayan taksite bakar. 5. Kart küçülür (iade, Tutarı Düzenle): geçmişteki eski tutar kullanılır. 6. Aralık evrakı Ocak'ta karşılıksız: ters kaydın eşi geçmiştedir. 7. Devri Yenile
eski çalışmanın geçmişini bırakır. 8. Yenile sırasında silinen / birleşen cari. 9. İkinci devir geçmişi iki kez yazar ya da eskisini unutur. 10. Geçmiş 'Yalnız Bakiye' devrinde de yazılır: taşınmayan kalemler geri gelir. 11. JSON bozuk / eksik: hata açık
yazılmalı, sessizce eski yola dönmek sayıyı değiştirir. 12. Kart açılışı çok satır olunca "ilk açılış"ı okuyan yerler (`server/lib/accounts.mjs:135`) gerisini bakiyeye katar. 13. Yarıda kesilen devir: geçmiş aynı işlemde yazılmalı. 14. Dönem kilidi K'den sonraya alınır.

## 6. Kabul hücreleri
Biçim: `Gecikmiş 20.01 / 20.02 · kart kalanları taksit taksit` (TL). Elle hesap: borçlar canlı vade sırasıyla, bağlı para önce kendi kalemine. **G** = devirsiz ikizle ve önerinin denemesiyle koştum, ikisi de elle hesapla aynı. Adımların tamı: `hucre.mjs`, `hucre-b.mjs`.
| No | Sınıf | Adımlar (kısa) | Beklenen | Hangi yanlış kod ne verirdi |
|---|---|---|---|---|
| H01 G | 1 | kart 3×300 (01.02'den); 10.12'de 3. taksite 300 | 0/300 · 300,300,0 | bugün 0/0 · 0,300,300 |
| H02 | 2 | H01 + 10.01'de 1. taksite 300 | 0/0 · 0,300,0 | bugün 409 ret; yalnız geçmişle de 409 (Adım 2 şart). İkiz = elle |
| H03 G | 3 | kart 3×300 (10.01'den); 10.12 3. taksite 200; 08.01 1. taksite 300; 12.01 iade 100 | 0/300 · 0,300,200 | bugün 0/200 · 0,200,300 |
| H04 G | 3 | aynı kart; 10.12 bağsız 300; 08.01 2. taksite 300; 12.01 iade 100 | 0/100 · 0,100,300 | bugün 100/100 · 100,0,300 |
| H05 G | 5 | kart 300 (10.01) + fatura 200 (15.01) + bağsız 300; 06.01 kart 01.03'e | 0/0 · 200 | bugün 200/200 · 0 |
| H06 G | 5 | kartlar 200, 300, 400; araya bağsız 350; 06.01 ilk kart 01.03'e | 400/400 · 150 / 0 / 400 | bugün 400/550 · 0 / 150 / 400 |
| K16 | 6 | `test/iki-kart-devir-254.test.mjs` K16: iki kart 2×300, bağsız 100, şüpheli 200, 11.01 taksit silinir | Ocak Gecikmiş 100; kartlar 500 / 600 | bugün 0; ikinci kart 400 (o testteki elle hesap; ben koşmadım) |
| H07 G | 7 | fatura 300 + iki kart 300, üçü de 15.01; şüpheli 350; 12.01 bağsız 200 | 550/550 · 300 / 300 | bugün kart 100 / 300 |
| H08 G | 8 | kart 300 (05.01), 20.11 faturası 200 (10.01), şüpheli 170; kart 01.03'e | 30/30 · 300 | bugün 200/200 |
| H17 G | 9 | fatura 300 (05.01), şüpheli 300; fatura 200 (12.01), şüpheli 100; 08.01 bağsız 300 | 100/100 | bugün de doğru; yanlış kaydı düşen kod 0 ya da 200 |
| H18 G | 10 | fatura 300 kapalı; kart 2×150 (10.01'den); 06.01 iade 100 | 50/200 · 50,150 | bugün de doğru; iadeyi yok sayan 150/300 |
| H10 G | 11 | kapanmış kart + kart 300 + fatura 150 + bağsız 100; kart 01.03'e; karttan 250 | 50/50 · 0 / 50 | bugün 100/100 · 0 / 0 |
| H16 G | 4, 12 | taksitli fatura 2×300; 10.12 2. taksite 200; 12.01 iade 300 | 0/100 · 0,100 | yalnız okuması değişen kod 100/100 |
| H12 G | 1 + şüpheli | H01 (10.01'den) + şüpheli 300, 08.01 çıkarılır | 300/600 · 300,300,0 | bugün 0/300 · 0,300,300 |
| H13 G | 13 | fatura 300 ödendi; borç 200; fatura 300 + bağlı 200; kart 3×100, 2.'ye 100; 09.01 bağsız 250 | 150/150 · 100,0,100 | bugün 50/150 · 0,100,100 |
| P21 | 14 | fatura 600; 03.01 bağlı 200; devir; 12.01 iade 100 | Açık Faturalar'da TEK satır 300 | fazladan 'Borç (Satıştan İade)' |
| P22 | 15 | Borç Yaz 300, 10.11.2026 | 20.01'de 71 gün | devrin gününden 19 gün |
| P23 | 16 | kart 2×300; 03.01 iade 100; devir; 08.01 iade iptal | SINIR: kart 500 + açık 100, bakiye 600 | bakiye 500 / 700 veren kod kabul edilmez |
| P24 | 17 | fatura 500; Aralık iade 100, bağlı tahsilat 400 | devir biter, bakiye 0 | bugün devir durabilir (105-b) |
| P25 | 18 | S-255-PARA-1 örneği | yanıta bağlı | bugün 120 −200 / 128 500 |
| P26 | 19 | Borç Yaz 08.06.2026; iki devir | 20.01.2028'de 591 gün | 384 (ilk devrin günü) |
| P27 | 20 | kart 400, şüpheli 200; Şubat 2027'de çıkarılır; ikinci devir | kart Kalan 400 | 200 |
| P28 | 21 | 3 adetlik 2026 faturası; 2027'de 2, 2028'de 1 iade | 4. adet REDDEDİLİR | kabul |
| P29 | 22 | 2026 faturası 500; 28.12.2027 bağlı POS 300, bankaya geçmemiş | ikinci devir biter, faturada açık 200 | devir durur |
| P30 | 23 | H01, v2.5.3 ile devredilmiş; 2.5.5'te Devri Yenile | 0/300 · 300,300,0 | 'Devir Kaynağı Eski Sürümde' reddi |
| P31 | 24 | P30 + Ocak kilitli | sayı doğru, 'Kural Değişikliği Farkı' görünür | uyarısız sayı değişimi |
| P32 | 25 | kart 900 + Alacak Yaz 100 | üç ekranda Kalan 800; karttan 850 kabul | bugün 900; sınırı da düşüren kod 850'yi reddeder |
| P33 | 26 | fatura 900, kart 600, bağsız 600, fatura 600 | 600 açılır, 600,01 red | bugün 600 red (sınır 300) |
| P34 | 27 | S-T2-1 örneği (Aralık alışı, Ocak'ta Mahsup Et) | Gecikmiş 01.01 = 250, 01.02 = 550 (kullanıcı kararı) | 400 |
P satırları DENENMEDİ (P25, P32, P33'ün bugünkü sayıları koşuldu). H09, H11, H14, H15, H19 da geçti; bugün de doğru oldukları için yalnız gerileme bekçisidir. B.2 75'in "350 ↔ 50" örneği hücrelerimde yeniden üretilmedi.

## 7. Komşular ve önce kırmızı
- Tarama: `git grep -lE "waitJob|devir/uygula" -- test` → 35 dosya; `git grep -lE "shownTotals|totals\.remaining|queueRemaining" -- test server client` → 96 dosya; `git grep -lE "DEVIR_TABLE_CLASSES|APPLY_RULES|LATEST_VERSION" -- test` (şema 69'un komşuları).
- Beklentisi DEĞİŞECEK kalıcı testler (her değişiklik kullanıcı kararına bağlanır; dayanak S-KD3-3 = a): `devir-p345e-matris-253` (`ACIK_FARK` M45 / P01, `ACIK_OZET`, `KODLAR_2028`) ve `iki-kart-devir-254` K16'nın `bilinenSinir` satırı → doğru sayıya. Dayanak S-254-KART-KALAN = B: Y6-4.
  Dayanak S-C5C-4 / SK-57–59 = A: kâhin Y32-2 / Y32-3 zaten bu kuralı taşır, sürücüdeki sınır reddi (`test/bagimsiz/cari/model.py`) yeniden okunur.
- Aynen kalması gerekenler: d1-supheli-sinif-254, d1-supheli-fatura-devir-254, d1-ocak-tahsilati-devir-254, d1b-ocak-iadesi-devir-254, devir-d3-esdeger, devir-d3-ikinci, devir-d4a7-yenile-okuyucu, devir-d4b1-sinif, devir-d4a4-kilit-istisna, supheli-kuyruk-defter-250, tyk-*-250; `npm run test:kahin-cari`,
  `test:kahin-defter`; bütün mutabakat ve güvenilirlik testleri (ders 60). Kırmızı önce: H01, H02, H03, H05, H06, H08, H10, H12, H13 bugünkü kodda kırmızıdır.

## 8. Hız
Geçmiş carinin tek JSON'udur; tek cari yolunda bir okuma, toplu yolda tek sorgu (cari başına sorgu yok, ders 47). Ölçülecek: 100 bin satırlık veride Cari Listesi, Açık Faturalar, Yaşlandırma, Yıl Sonu Devri, Devri Yenile; önce / sonra aynı kopya. Ham girdi satır başına ~550 bayt ölçüldü; yalnız
okunan alanlar yazılırsa 20–25 MB KESTİRİM. Tavan önerisi: dosya büyümesi %10. Saniye düzeyi fark yoksa iş yapılmaz (Hız İlkesi).

## 9. Kodu görmeyenlere girdi
- Devredilmiş şirkette her müşterinin borç sırası, gecikmiş tutarı, kart ve taksit kalanları, şüpheli tutarı; aynı işlemler devredilmemiş ve 31.12'si kilitli şirkette ne ise odur.
- Taksite yazılmış tahsilat, devirden sonra da o taksiti kapatır. Taksit silinirse o para bağsız sayılır.
- Kartın Kalan'ı = toplam − tahsil edilen − iade ya da Alacak Yaz ile kapanan. Karttan tahsilatın üst sınırı değişmez.
- Mevcut borca açılacak yeni kartın sınırı = bakiye − öbür kartların borç sırasındaki açık kalanı; taksitli faturanın taksitleri de karttadır.
- Kilidin böldüğü ödeme ile alış netleşmesinin kart Kalan'ına etkisi: yanıt gelene kadar kâhin SUSAR.

## 10. Bölünme ve süre
İki ajan; aynı dosyaya ikisi birden dokunmaz. **Ajan 1:** Adım 0 → 1 → 2 → 5 (devir klasörü, borç girdisi, göç, `server/routes/devir.mjs`, `server/lib/accounts.mjs`, `server/routes/ledger.mjs`). **Ajan 2:** Adım 3 → 4 (`server/routes/plans.mjs`, `server/lib/receivable-aging.mjs`). Adım 1 bitince dar kontrol, sonra Adım 2.
Süre KESTİRİMİ (ajan saati; tam `npm test`, dar kontrol ve kuyruk beklemesi HARİÇ): Adım 0 ~0,3 · 1 ~1,5 · 2 ~0,7 · 3 ~0,7 · 4 ~0,3 · 5 ~0,7 → ~4,2; iki ajan yan yana ~3,2. Dayanak: 90 müşterilik ikiz koşusu 1–1,5 dakika sürdü; sürenin çoğu koşudur. Sıkışırsa sırayla düşer: 4, 5 (en erken gereken gün 31.12.2027), 2.
Adım 0 ve 1 düşmez.

## 11. SORULAR (ana oturum sorar; para kuralı → BEKLENİR)
- **S-255-PARA-1 — Kilidin böldüğü ödeme (şüpheli müşteri).** Örnek (koştum): faturalar 1.000 + 500, iade 400 → borç 1.100, hepsi şüpheli; Ocak'ta ilk faturaya bağlı 800 → borç 300. 31.12 kilitsizken normal alacak 0, şüpheli 300; kilitlenince normal alacak **−200**, şüpheli **500**, Mutabakat kırmızı. İlk
  faturanın açığı 600, tahsilat 800. **A (ÖNERİ):** faturanın açığı kadarı (600) o faturayı, kalanı (200) bağsız para gibi sıradaki borcu ve şüpheliyi düşürür → 0 / 300; bakiye değişmez. **B:** açığını aşan tahsilat kilitli dönemin faturasına bağlanmaz, program fazlasını ayrı kaydettirir → kullanıcı 600 + 200 girer.
  **C:** uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Yaygın programlarda: GÖRÜŞ — fatura kapamada faturanın açığı kadarı eşlenir, artan cari alacak kalır; belgesi okunmadı. NOT: §2.5'teki köşede bağ açığı aşmıyor; A onu kapatmayabilir, önce kök nedeni bulunmalı.
- **S-255-PARA-2 — 2.5.3 / 2.5.4 ile devredilmiş şirketler nasıl düzelsin?** Örnek: 3. taksite yazılmış 300 yüzünden Gecikmiş 300 yerine 0. **A (ÖNERİ):** yalnız Devri Yenile ile; sayı kullanıcı istemeden değişmez, Adım 0 bunu mümkün kılar. **B:** program açılışta geçmişi arşivden kendisi yazar; Gecikmiş bir sabah değişir, arşiv yoksa
  yazılmaz. **C:** uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Yaygın programlarda: GÖRÜŞ — devir düzeltmesi kullanıcının devri yeniden çalıştırmasıyla yapılır; belgesi okunmadı.
- **S-255-PARA-3 — Alış faturasıyla kapanan taksit, kartın Kalan'ından düşsün mü?** Örnek (koştum): kart 900, aynı carinin alışı 100 → borç 800, kart Kalan 900. **A (ÖNERİ):** düşer, 800; Alacak Yaz kararıyla aynı. **B:** 900 kalır, yalnız Alacak Yaz düşer. **C:** uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Yaygın
  programlarda: belgesi okunmadı.

## 12. DOĞRULANMADI / OKUNMADI
- Denemede çıktı çevirisi YOK: borç sırası, yazma yolu ve Mutabakat Testi (4 tohumda iki tarafta da yeşil) sınandı; ekranlar, PDF / Excel, ikinci devir, Devri Yenile, karşılıksız evrak, kapanmış cari sınanmadı.
- Rastgele koşu: 8 tohum, 630 müşteri; tohum 15 devir durduğu için sonuçsuz. Aynı adımlı alışsız 460 müşteride bugün 35, yalnız okuması değişen öneri 2 farklı; yazma yolu da bağlanınca (tohum 13, 14, 16, 17) 0. 9 müşteride ret farklı: 7'si 31.12'de kapanmış faturaya bağ (404), 1'i taksit reddi, 1'i (tohum 17, C44)
  devirsizde "tamamı tahsil edilmiş" denen şüpheli kaydın devirlide çıkarılabilmesi — nedeni araştırılmadı.
- Tohum 11'in alışlı müşterileri geçersizdi (deneme hatası, düzeltildi), sayılara girmedi.
- "Yeni Borç" kartı varken aynı borca Mevcut Borç kartı açılması SK-57'nin gerekçesiyle reddedilir yorumu benimdir; ana oturum onaylasın.
- Sınıf 14, 21, 22'nin nedeni koddan okundu, koşulmadı. BM-254-B4-SINIR'ın ekran görünümü öneriyle değişebilir. Öbür paketlerin `server/routes/plans.mjs` / `ledger.mjs` çakışması okunmadı. 100 bin satırlık hız ve boyut ölçülmedi. Defterin 128 payı yalnız Mutabakat Testi üzerinden sınandı.
