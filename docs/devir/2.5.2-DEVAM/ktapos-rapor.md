# KTA-POS — rapor (DEVİR KOD TURU A'nın kalanı; S-KTAX-1 = A)

SÜREN KOŞU: yok (bütün koşular bitti).

Taban: `t252-kta2-taban` (2b5262568). Dal: `claude/ajan-252-ktapos`. Tasarım notu: `docs/devir/2.5.2-DEVAM/ktapos-tasarim.md` (387be0e7b).

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)

1. **Fatura peşini POS ile alınmış, K'de bankaya geçmemiş tahsilat**: önce devir ön izlemesi DURUR ("…tahsilat bir faturanın peşin tahsilatı olarak alınmış; bu tür yeni yıla bu sürümde taşınamıyor", kuru koşu 409) → sonra devir DURMAZ; yeni yıl açılışı POS alt hesabı B BRÜT / A 519 + ≤K satış günü komisyonunun ters satırı (ödeme kuruluşunda 0). Faturanın açık kalanı cari / fatura açılışında; peşin izi cari bakiyesinde 0 sayılır. Ocak bankaya geçişinden sonra 102 / 108 / 519 / 653, Banka › POS, cari, Mutabakat devirli = devirsiz.
2. **Kısmi aktarım** (taksitli POS kaydının bir kısmı K ve öncesinde bankaya geçmiş, kalanı bekliyor): önce DURUR ("…taksitli ve taksitlerinin bir kısmı … bankaya geçmiş"; "kalan taksitler bankaya geçene kadar devri bekletin") → sonra DURMAZ; K ve öncesinde bankaya geçmiş taksitler eski yılda kalır, yalnız bekleyen taksitler (sıra / brüt / komisyon / vergi / net / valör devirsizle AYNI) yeni yıla brüt + kendi ≤K komisyonunun ters satırıyla taşınır.
3. **Görünür fark (kısmi kayıt, yeni yıl)**: yeni yılın Banka › POS İşlemleri'nde kısmi kaydın brütü yalnız taşınan kısım (örnekte 400; devirsizde 1.200). Buna bağlı olarak yeni yılda bu kayda yapılabilecek iadenin üst sınırı taşınan kısım → **S-KTAPOS-1** (KULLANICIYA SORULMALI; bugünkü hâl testle sabit).
4. **Durdurmaya devam eden POS uç durumlarının iletisi**: "devri bekletin" bütünüyle KALKTI (beklemek K kümesini değiştirmez). Valörü K ve öncesinde olan tahsilatta "bankaya geçişini işleyin — geçiş valör gününe yazılır ve tahsilat artık bekleyen sayılmaz" (işlenince durdurmanın GERÇEKTEN kalktığı sınamayla kanıtlı); valörü sonra olanda "beklemek bu nedeni gidermez"; ekrandan giderilemeyen türde (kayıt tahsilatı, stok satışı, iadesi olan taksitli kayıt, asıl işlemi bulunamayan) nedenli destek cümlesi; Onarım Bekliyor ve Banka Fişi için ayrı somut adım; her kalemde "(valör gg.aa.yyyy)".
5. **Devir Raporu**: yeni bölüm **"Bekleyen POS"** (ön izleme ekranı, ön izlemenin PDF / Excel'i, Devir Tamamlandı kartındaki kalıcı rapor): POS başına üç satır — "Brüt — Bankaya Geçmemiş, Yeni Yıla Taşınan Tahsilat (N Tahsilat · Valör gg.aa.yyyy–gg.aa.yyyy)", "Komisyon — Kesim Gününe Kadar Yazılan (Yeni Yılda Ters Satırla Açılır)", "Net — Bankaya Geçecek"; alt TOPLAM (Bekleyen POS Brüt / Komisyon / Net). Taşınan bekleyen POS yoksa bölüm yok (devirsiz ve POS'suz devirde rapor DEĞİŞMEZ).
6. **Kayıt (dosya) tahsilatı ve stok satışı** POS'u: DEĞİŞMEDİ — hâlâ durdurur (yalnız iletisi dürüst). Kodlanmadı → 'SONRAKİ DEVİR TURUNA' + 'BAŞ MİMAR KARARI GEREKİYOR' (§13).
7. Devirsiz dosyada hiçbir sayı / ileti değişmez (kod yalnız devir kopyasında ve devir planında çalışır; 100 binde eski ↔ yeni yanıt özeti → §15).

## 2. DEĞİŞEN DOSYALAR

| Dosya | Ne |
| --- | --- |
| `server/lib/devir/apply.mjs` | keepPosTrace: fatura peşini izi cari tahsilatı izine çevrilir (fin_events `invoice_cash` → `party_in/out`, account_entries kaynak `invoice` → `''`, yalnız `devir_run` + `devir_role 'pos'` satırları); yeni `carryPartialPos` (kısmi kaydın ≤K geçmiş taksitleri yeni yıl KOPYASINDA silinir, başlık / iz / olay tutarı bekleyen taksitlere çekilir; iadesi olan kayıt hariç) — pruneNewYear içinden, keepPosTrace'ten sonra |
| `server/lib/devir/plan-reader.mjs` | `fatura-pesini` nedeni kalktı; `POS_CARRY_PART` (taşınan kısım = ≤K bankaya geçmemiş taksitler); kısmi kaydın tutarı / ≤K komisyonu yalnız taşınan kısımdan; iadeli kısmi → `kismi-iade`; kalem başına valör aralığı (valorIlk / valorSon) |
| `server/lib/devir/plan.mjs` | planın POS satırına valorIlk / valorSon / kismi (1 satır) |
| `server/lib/devir/iletiler.mjs` | POS durdurma iletisi (YALNIZ `pos-bekleyen-kismi`): nedenler, valör, dürüst "ne yapmalı" |
| `server/lib/devir/report.mjs` | Devir Raporu "Bekleyen POS" bölümü (YALNIZ bu bölüm; istemci değişmedi — satırlar genel tablo çiziciyle) |
| `test/devir-ktapos.test.mjs` (yeni, 39 sınama) | iki veri kaynağı (bu sürümün API'si / v2.5.1'in GERÇEK kodu) × iki seçenek; uç durumlar; Geri Al → yeniden devir |
| `test/fixtures/ktapos-v251/*` (yeni) | v2.5.1 gerçek koduyla üretilmiş veri (uret.mjs.txt, v251.json) |
| `test/e2e/senaryo-ktapos-devir-252.mjs` (yeni; ci.yml'ye EKLENMEDİ) | ekrandan devir + Bekleyen POS bölümü + ders 57 hesaplanmış stil denetimi |
| `test/devir-kta-x-pos.test.mjs` | BEKLENTİ BİLEREK DEĞİŞTİ: KTA-X'in "fatura peşini / kısmi durdurur" sınamaları artık "durdurmaz" |
| `test/devir-hiz-onizleme.test.mjs` | DURDURUR verisini korumak için POS kaydı 'repair' durumuna çekilir (ham yazım) — önceki veri artık durdurmuyordu |
| `test/bank-post-izinli.json` | carryPartialPos için izinli girdi (tür ayri-baglanti — keepPosTrace ile aynı) |

Göç YAZILMADI (göçsüz). `server/lib/bank/pos.mjs`, `bank/repair.mjs` (bekçi), `routes/invoices.mjs`, `money-lines.mjs` ve YAZILMAZ listesindeki hiçbir dosya değişmedi (`git diff t252-kta2-taban HEAD --stat` yalnız yukarıdakiler).

## 3. ALT DURUM TABLOSU (X.3 biçimi)

| Alt durum | Taban (UTC = Europe/Istanbul) | Sonra | Kanıt |
| --- | --- | --- | --- |
| (1) fatura peşini (banka POS'u 600; ödeme kuruluşu 500) | `pos-bekleyen-kismi` DURDURUR, kuru koşu 409 | taşınır; Ocak 108 borç brüt, ters komisyon 15 (ödeme kuruluşu 0); cari F kalan 400 = devirsiz | devir-ktapos describe 1 (iki kaynak × iki seçenek); tabanda before 409 |
| (2) kısmi aktarım (Ziraat 1.200 / 3 taksit; Kuruluş 900 / 3 taksit) | DURDURUR, 409 | taşınır (yalnız bekleyen 3. taksit: 400 / 300) | aynı + taksit tablosu sınaması |
| (2b) kısmi + kendi ≤K iadesi | DURDURUR (kismi-aktarim) | DURDURUR (`kismi-iade`), ileti dürüst | describe 2 test 1 / 5 |
| (3) kayıt (dosya) tahsilatı | DURDURUR | DURDURUR (değişmedi; ileti dürüst) | taban keşfi; ileti sözlükte |
| (4) stok satışı | DURDURUR | DURDURUR (değişmedi; ileti dürüst) | taban keşfi; ileti sözlükte |
| Onarım Bekliyor / Banka Fişi / asıl işlemi yok / nedensiz bakiye farkı | DURDURUR | DURDURUR, ileti dürüst | describe 2 test 2 / 3 / 4 / 6 |

## 4. S1 OKUYUCU TABLOSU (uygulanan)

| Okuyucu | İz nasıl sayılır | Değişti mi | Sınama |
| --- | --- | --- | --- |
| Para satırı okuyucusu (money-lines — YAZILMAZ) | fatura peşini izi cari tahsilatı izine çevrildiği için KTA-X'in kaynak-3 yolu AYNEN | hayır | devirli Mutabakat yeşil, Alt Hesap = devirsiz |
| Ana Defter (routes/ledger.mjs devir POS bloğu) | iz tutarı (kısmide bekleyen brüt) → K+1 B 108.POS / A 519 + ters komisyon (yalnız bekleyen taksitlerin ≤K komisyonu) | hayır (KTA-X kodu; veri doğru beslendi) | Ocak 108 (DERS 59 d / e) |
| Cari okuyucuları (accounts / account-lines / routes/accounts / receivable-aging) | `devir_role 'pos'` → 0 | hayır | Cari Listesi, kart, Ekstre, Alacak Yaşlandırma, Kasa = devirsiz (DERS 59 c) |
| Açık Fatura / fatura kapama | peşin izi artık faturaya bağlı değil (kaynak ''), faturanın açık kısmı devir açılışında | hayır | cari F 400 = devirsiz; M5 mutantı öldü |
| POS denetimi (bank/pos.mjs — bekçi) | `pos:source` iz = kayıt brütü (kısmide bekleyen kısım) | hayır | Mutabakat yeşil |
| Alt Hesap Mizanı / 519 (pos-commission, integrity) | brüt − ≤K komisyon | hayır | Mutabakat 519 yeşil |
| Plan okuyucusu (plan-reader posCarryOf) | taşınan kısım | EVET | ön denetim K bakiyesi = taşınan net; M4b / M8 / M9 öldü |
| Taksit kartı (posIzOfCard) | — (bu turun veri türlerinde kart yok) | hayır | DENENMEYEN (KTA-X'te var) |
| Stok / kayıt okuyucuları | — | kodlanmadı | §13 |

## 5. KISMİ AKTARIM TAKSİT TABLOSU (Ziraat POS, 15.10.2026 cari tahsilatı 1.200 TL, 3 taksit, %3,5)

| Sıra | Brüt | Komisyon | Vergi (BSMV, dahil) | Net | Valör | Bankaya geçiş | Devirde |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 400,00 | 14,00 | 0,68 | 386,00 | 15.11.2026 | 20.11.2026 (≤K) | ESKİ YILDA kalır (arşiv aynen; yeni yıl kopyasında silinir) |
| 2 | 400,00 | 14,00 | 0,68 | 386,00 | 15.12.2026 | 20.12.2026 (≤K) | ESKİ YILDA kalır |
| 3 | 400,00 | 14,00 | 0,68 | 386,00 | 15.01.2027 | 20.01.2027 (K+1) | TAŞINIR — sıra / brüt / komisyon / vergi / net / valör devirsizle AYNI (sınama `assert.deepEqual`) |

Yeni yıl açılışı: B 108.Ziraat 400 / A 519 400; ters komisyon B 519 14 / A 108.Ziraat 14. Ödeme kuruluşu (Kuruluş POS, 900 / 3 × 300): yalnız 3. taksit 300 taşınır, ters satır 0 (komisyon aktarımda).

## 6. DURDURMA TABLOSU (kalan nedenler)

| Kalan neden | İleti (neOldu'daki kalem cümlesi AYNEN) | Ne yapmalı (AYNEN) | Beklemek devri açar mı | Sınama |
| --- | --- | --- | --- | --- |
| `kismi-iade` | "…tahsilat taksitli, taksitlerinin bir kısmı son işlem tarihinde ya da öncesinde bankaya geçmiş ve tahsilata POS iadesi yapılmış; bu tür yeni yıla bu sürümde taşınamıyor (valör gg.aa.yyyy)" | valör >K: "Valörü son işlem tarihinden sonra olan tahsilat son işlem tarihinde bekleyen sayılır; bankaya geçmesini ya da devri beklemek bu nedeni gidermez" + "İadesi yapılmış taksitli tahsilattan alınmış POS tahsilatını program bu sürümde yeni yıla taşıyamıyor ve bunu ekrandan giderecek bir yol yok; destek ekibine başvurun"; valör ≤K: "Valörü son işlem tarihinde ya da öncesinde olan tahsilat için: Banka › POS'ta bankaya geçişini işleyin — geçiş valör gününe yazılır ve tahsilat artık bekleyen sayılmaz (o gün Dönem Kilidi altındaysa önce kilidi o günün öncesine çekin)" | HAYIR (valör ≤K'de geçişi İŞLEMEK açar — sınamayla kanıtlı) | describe 2 test 1, 5 |
| `onarim` | "…tahsilat Onarım Bekliyor durumunda (valör …)" | "Onarım Bekliyor kaydı için: Banka › POS'ta kaydın onarımını tamamlayın (Mutabakat Testi'nin POS maddesi hangi kayıt olduğunu gösterir)" | HAYIR | describe 2 test 2 |
| `kaynaksiz` | "…tahsilat asıl işlemi (cari tahsilatı, fatura, taksit kartı tahsilatı ya da stok satışı) bulunamıyor (valör …)" | "Asıl işlemi bulunamayan kayıttan alınmış POS tahsilatını program bu sürümde yeni yıla taşıyamıyor ve bunu ekrandan giderecek bir yol yok; destek ekibine başvurun" | HAYIR | describe 2 test 3 |
| `banka-fisi` | "…tahsilat Banka Fişi'nden yazılmış; bu tür yeni yıla bu sürümde taşınamıyor (valör …)" | "Banka Fişi'nden yazılmış POS tahsilatı için: fişi ters kaydedip tahsilatı cari ekranından ya da faturadan POS ile yeniden girin (kayıt Dönem Kilidi altındaysa önce kilidi o günün öncesine çekin)" + "beklemek bu nedeni gidermez" | HAYIR | describe 2 test 4 |
| `kayit-tahsilati` | "…tahsilat bir kayıt (dosya) tahsilatı olarak alınmış; bu tür yeni yıla bu sürümde taşınamıyor (valör …)" | valör >K: destek cümlesi ("Kayıt tahsilatından alınmış POS tahsilatını…"); valör ≤K: "bankaya geçişini işleyin" | HAYIR | taban keşfi + ileti dalı (mutant M7) — kendi uç sınaması YOK (DENENMEYEN) |
| `stok-satisi` | "…tahsilat bir stok satışında alınmış; bu tür yeni yıla bu sürümde taşınamıyor (valör …)" | aynı kalıp ("Stok satışından alınmış…") | HAYIR | aynı (DENENMEYEN) |
| nedensiz bakiye farkı | "POS hesabının bakiyesi X, bekleyen tahsilatların neti ise Y; aradaki fark bir POS tahsilatına bağlı değil" | "Mutabakat Testi'ni çalıştırın; POS hesabına elle yazılmış Banka Fişi satırı varsa ters kaydedip POS ekranından yeniden girin" | HAYIR | describe 2 test 6 (davranış tabanla aynı) |

Hepsinde son adım "Sonra Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın", nereye Banka › POS, güvence "Verileriniz değişmedi". Başlık "Bankaya Geçmemiş POS Tahsilatı Yeni Yıla Taşınamıyor"; neden "Bankaya geçmemiş POS tahsilatı yeni yıla POS kaydıyla birlikte açılır; bu tahsilatların türü programın bu sürümünde yeni yıla taşınamadığı (ya da POS hesabındaki bakiyesi bekleyen kayıtlarla tutmadığı) için devredilirse yeni yıldaki banka aktarımı yanlış bakiye üretir, bu yüzden devir duruyor / başlatılmadı".

## 7. DEVİR NEDEN DURDU (önce → sonra, AYNEN)

| Önce (taban) | Sonra |
| --- | --- |
| "Taksitlerinin bir kısmı bankaya geçmiş tahsilat için: kalan taksitler bankaya geçene kadar devri bekletin ya da destek ekibine başvurun" | (kısmi artık durdurmaz; iadeli kısmi için yukarıdaki iki dürüst cümle) |
| "Faturanın peşin tahsilatı olarak alınmış POS tahsilatı için: tahsilat bankaya geçene (valör gününe) kadar devri bekletin ya da destek ekibine başvurun" | (fatura peşini artık durdurmaz) |
| "Kayıt tahsilatından, stok satışından ya da Banka Fişi'nden alınmış POS tahsilatı için: valörü son işlem tarihinde ya da öncesindeyse bankaya geçişini işleyin; değilse destek ekibine başvurun" | valör ≤K: "…bankaya geçişini işleyin — geçiş valör gününe yazılır ve tahsilat artık bekleyen sayılmaz (…)"; valör >K: "…beklemek bu nedeni gidermez" + türe göre nedenli destek cümlesi; Banka Fişi ayrı somut adım |
| "Banka › POS'ta Onarım Bekliyor ya da asıl işlemi bulunamayan kaydı düzeltin (Mutabakat Testi'nin POS maddesi yol gösterir)" | Onarım: ayrı somut adım; asıl işlemi bulunamayan: destek cümlesi (ekrandan "düzeltme" yolu yok — önceki cümle yanıltıcıydı) |
| kalem cümlesinde valör YOK | her kalemde "(valör gg.aa.yyyy)" |

## 8. DEVİR RAPORU TABLOSU (örnek veri; ekran = PDF = Excel = kalıcı rapor)

| Kod | Ad | Tutar |
| --- | --- | --- |
| Kuruluş POS | Brüt — Bankaya Geçmemiş, Yeni Yıla Taşınan Tahsilat (2 Tahsilat · Valör …) | 800,00 |
| Kuruluş POS | Komisyon — Kesim Gününe Kadar Yazılan (Yeni Yılda Ters Satırla Açılır) | 0,00 |
| Kuruluş POS | Net — Bankaya Geçecek | 800,00 |
| Ziraat POS | Brüt — … (2 Tahsilat · Valör 04.01.2027–15.01.2027) | 1.000,00 |
| Ziraat POS | Komisyon — … | 29,00 |
| Ziraat POS | Net — Bankaya Geçecek | 971,00 |
| TOPLAM | Bekleyen POS Brüt / Komisyon / Net | 1.800,00 / 29,00 / 1.771,00 |

Sınama: devir-ktapos "Devir Raporu: 'Bekleyen POS' bölümü" (sunucu raporu, PDF metni, Excel hücreleri; iki kaynak) + e2e (ekran = API, kalıcı rapor aynı). Madde 5 kodunda bölüm yok → kırmızı (iki TZ; `docs/kanit/2026-12-10/ktapos-m6-ekran/m5-kodunda-kirmizi-*.txt`).

## 9. POS İADESİ TABLOSU (yeni yılda, 25.01.2027; Ocak aktarımından sonra)

| İade | Devirsiz | Devirli (borç-alacak = sadece-bakiye) |
| --- | --- | --- |
| F (fatura peşini 600, Ziraat) 200 | kabul | AYNI (iade kalemi brüt / komisyon / valör aynı) |
| G (fatura peşini 500, Kuruluş) 100 | kabul | AYNI |
| T (kısmi, taşınan 400) 300 | kabul | AYNI |
| U (kısmi, taşınan 300) 150 | kabul | AYNI |
| Toplu sonuç | POS bekleyen net −725,20; 108 −734,50; 519 0; 653 (2027 hareketi) −15,50; 102 3.090,20; cari T 8.100 / U 4.250 / F 600 / G 100 | AYNI (sınama assert.deepEqual) |
| T'ye ikinci iade 500 (toplam 800 > taşınan 400) | 200 KABUL (kaydın bütünü 1.200'e göre) | 409 `pos-refund-exceeds` "satış 400,00 TL, önceki iadeler 300,00 TL, bu iade 500,00 TL" → **S-KTAPOS-1** |

Carinin hangi kalemi açılır (KTA-2'nin işi): 'BİRLEŞİK SINAMADA KOŞULACAK'.

## 10. DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?)

| Sınama | Yanlış kod | Neden ayırt edilir |
| --- | --- | --- |
| iz satırları (kaynak '') | peşin izi faturaya bağlı kalsa | kaynak 'invoice'; Mutabakat 108 beklenen / bulunan farkı (M5 öldü) |
| cari okuyucuları = devirsiz | iz cari bakiyesinde sayılsa | F carisi 400 yerine −200 (M1 öldü) |
| Ocak 108 borç 1.000 / 800 | kısmi kaydın bütünü taşınsa | borç 1.800 / 1.400 (M4a / M4b öldü) |
| Ocak 108 alacak 29 | komisyon bütün taksitlerden | 15 + 42 = 57 (M8 öldü); ters satır unutulsa 0 (M2), iki kez 58 (M3) |
| taksit tablosu | taksitler yeniden bölünse / valör ilk taksitten | brüt / valör farklı; rapor valörü 15.11 (M9 öldü) |
| Devir Raporu bölümü | bölüm yok / tutar yanlış | M10 öldü |
| iletiler | 'bekletin' yanlış yerde | M7 öldü |
| onarım durdurması | onarım nedeni düşerse | M6 öldü |
| veri: ödeme kuruluşu + banka POS'u birlikte | komisyonu satış gününde yazan / aktarımda yazan kural karışırsa | ters satır 15 + 14 ↔ 0 ayrışır |

## 11. KABUL SAYILARI

- devir-ktapos (39 sınama): iki TZ yeşil (m67: 14 devir dosyasıyla birlikte 151/151 — 6c9a851; komşu parça 04'te 172/172 — e74310c). Tabanda (ayrı kopya) 38 sınamanın 1'i geçti, 5'i başarısız, 32'si iptal — kuru koşu 409 `on-denetim` (beklenen neden: fatura peşini / kısmi durdurur); Geri Al sınaması tabanda "takas: 409".
- v2.5.1 GERÇEK kodu verisi: aynı kabul (describe 1'in ikinci kaynağı) yeşil; v2.5.1 tarafında Mutabakat yeşil (v251.json).
- Devri Geri Al → eski yıl veri özeti devir öncesiyle AYNI; yeniden devirde iz 4 satır, kısmi brüt [300, 400], taksit tablosu, Ocak 108, Mutabakat AYNI.
- KTA-X sınaması (devir-kta-x-pos): yeşil (beklentisi bilerek değişti: fatura peşini / kısmi artık durdurmaz).
- DEVİRSİZ DOSYA bayt bayt (100 bin): → §15 HIZ.

## 12. MUTANT TABLOSU (iki TZ aynı; `docs/kanit/2026-12-10/ktapos-mutasyon/`, mutantsız kopya 39/39)

| Mutant | Dosya | Sonuç (UTC = Istanbul) | Öldüren |
| --- | --- | --- | --- |
| M1 iz cari bakiyesinde iki kez | routes/accounts.mjs | 6/39, 1 başarısız, 32 iptal | kuru koşunun değişmezi ("Devir Denetimi Tutmadı") |
| M2 komisyon ters satırı unutulur | routes/ledger.mjs | 6/39, 1 / 32 | kuru koşu değişmezi |
| M3 komisyon iki kez | routes/ledger.mjs | 6/39, 1 / 32 | kuru koşu değişmezi |
| M4a kısmide geçmiş taksit de taşınır (yazıcı) | devir/apply.mjs | 6/39, 1 / 32 | kuru koşu değişmezi |
| M4b aynı (plan) | devir/plan-reader.mjs | 4/39, 3 / 32 | rapor + ön denetim |
| M5 peşin izi faturaya bağlı kalır | devir/apply.mjs | 6/39, 1 / 32 | kuru koşu değişmezi |
| M6 onarım durdurması kalkar | devir/plan-reader.mjs | 38/39, 1 | describe 2 test 2 |
| M7 'bekletin' yanlış yerde | devir/iletiler.mjs | 35/39, 4 | describe 2 |
| M8 komisyon bütün taksitlerden | devir/plan-reader.mjs | 6/39, 1 / 32 | kuru koşu değişmezi |
| M9 valör bütün taksitlerden | devir/plan-reader.mjs | 37/39, 2 | Devir Raporu sınaması (iki kaynak) |
| M10 rapor bölümü yok | devir/report.mjs | 37/39, 2 | Devir Raporu sınaması |

Not (ders 5): M1–M5 ve M8'i programın kendi kuru koşu değişmezleri öldürdü (sınamanın before kancası); bu sınamaların doğrudan iddialarının o değişmezler olmadan da yakalayacağı AYRICA gösterilmedi (§25 DOĞRULANMADI).

## 13. KODLANMAYAN: kayıt tahsilatı ve stok satışı → SONRAKİ DEVİR TURUNA + BAŞ MİMAR KARARI GEREKİYOR

Neden göçsüz yapılamadı (koddan okundu): stok izinin miktarı 0 yapılırsa Mutabakat'ın stok kuralı `NOT (qty > 0)` (integrity.mjs ~742, integrity-scope.mjs ~722) kırmızıya düşer; izi `stock_moves.devir_run` ile işaretlemek Devri Yenile'nin `DELETE FROM stock_moves WHERE devir_run = <eski koşu>` satırına çarpar (renew.mjs — YAZILMAZ: yenilemede iz satırı silinir, stok miktarı bozulur). Doğru çözüm iz rolü için göç 67 (stock_moves / payments'a `devir_role`) + ~10 stok miktarı okuyucusuna (stock.mjs, report-center, stock-valuation, integrity, integrity-scope, ledger) ve `pay='cash' method='card'` para okuyucularına süzgeç ister; kayıt tahsilatı (payments) 2.4.5'ten beri yeni girişe kapalı, ~11 okuyucusu var.
- SEÇENEK A (öneri): göç 67 — `stock_moves.devir_role` + `payments.devir_role`; okuyucular rolü süzer; renew.mjs rolü bilen silme. Bedeli: renew.mjs (KTA-2 dosyası) + ~20 okuyucu; ayrı tur.
- SEÇENEK B: ayrı iz tablosu (`devir_pos_traces`) — okuyucuların çoğu değişmez, ama POS denetimi (bank/pos.mjs — bekçi) `pos:source`'u bu tablodan okumalı.
Bugün: ikisi de DURDURUR, iletisi dürüst (valör ≤K → "geçişini işleyin" yolu açık; >K → destek).

## 14. KOMŞU (ders 10 / 58 / 60)

Tarama: `git grep` değişen beş modülün (apply, plan-reader, plan, iletiler, report) ve dokunulan okuyucuların adlarıyla → 156 test dosyası (`docs/kanit/2026-12-10/ktapos-komsu/tarama.txt`); 120 birim dosyası beş parçada, iki TZ:

| Parça | Dosya | UTC | Europe/Istanbul |
| --- | --- | --- | --- |
| 00 | 31 | 199/199 | 199/199 |
| 01 | 30 | 171/171 | 171/171 |
| 02 | 29 | 212/212 | 212/212 |
| 03 | 29 | 405/405 | 405/405 |
| 04 — DERS 60 (banka-210-mutabakat-araci, mutabakat-213, mutabakat-araci-uyari-250, mutabakat-cekirdek, mutabakat-yil-donumu, guvenilirlik-221 ×5) + beş kaynak tarayıcı (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) + devir-ktapos | 16 | 172/172 | 172/172 |

Parça 00'ın İLK koşusu (9a8864b) iki TZ 198/199 — `banka-210-post-statik` "gerçek kod: liste dışında ham yazım yeri yok": apply.mjs carryPartialPos'un dört ham yazımı (DELETE pos_items, UPDATE pos_sales, UPDATE $ (account_entries / plan_entries), UPDATE fin_events) izinli listede yoktu → 5ea6d43b4 (izinli girdi; ayri-baglanti) → yeniden koşu iki TZ 199/199.
E2E komşuları (11), Europe/Istanbul (kendi senaryom ayrıca UTC), ders 37 gereği CI dışında elle: senaryo-ktapos-devir-252 18/18 (UTC; Istanbul 18/18 m6'da), kta-x-pos-devir-252 23/23, d5-devir-252 76/76, d5-v251-devir-252 17/17 (D5_V251 = v2.5.1 kodu), d5t2-devirsiz 23/23 (ESKI = taban kodu — devirsiz dosyada taban = KTA-POS), d5t2-v251 24/24, d5t2-yenile 73/73, d5t3-001 72/72, d5t3-b5 25/25, d5t3-bekleme 21/21, d5t3-v251 20/20 (`docs/kanit/2026-12-10/ktapos-e2e/`). İlk dalgada d5-v251 ve d5t2-devirsiz ortam değişkeni verilmediği için BAŞLAMADI (çıkış 2) — değişkenle yeniden koşuldu. Madde 5 kodunda (bölüm yok) kendi senaryom 11 geçti / 7 başarısız — nedenleri bölüm satırlarının ve ders 57 karşılaştırmasının bulunamaması (beklenen).
Bekçi: bank/pos.mjs ve bank/repair.mjs DEĞİŞMEDİ. Göç yazılmadığı için şema kapısı / geri yükleme komşu sayılmadı.
Yük: komşu koşuları sırasında yük çoğunlukla 4–8 / 4 çekirdek (başka ajanların kâhin / mutasyon koşuları); 05:29 UTC'de ortak bellek sınırı doldu (OOM) — benim o an koşum yoktu; sonraki koşuların hiçbiri sinyal 9 / beklenmedik çıkışla düşmedi.

## 15. HIZ (ders 47 / 53; 100 bin TAZE kopya her koşuda; `flock -x` ölçüm kilidi; TZ=UTC; `docs/kanit/2026-12-10/ktapos-hiz/`)

ABBA (eski = taban, yeni = KTA-POS; sıra eski · yeni · yeni · eski; 07:37–08:06 UTC; 1 dk yük her koşuda 1,27–1,45 → GEÇERLİ). Ortalama (iki koşu) ms; olay döngüsü en çok; yanıt özeti (zaman alanları hariç) eski = yeni:

| Ölçüm | eski ort | yeni ort | fark | döngü en çok (eski / yeni) | özet eski = yeni |
| --- | --- | --- | --- | --- | --- |
| Cari Listesi (devirsiz) | 521 | 556 | +6,8 % | 9269 / 9966 (ilk ısınma çağrısı) | EVET |
| Cari Kartı (devirsiz) | 110 | 120 | +9,5 % | 123 / 126 | EVET |
| Alacak Yaşlandırma (devirsiz) | 1392 | 1364 | −2,0 % | 1412 / 0 | EVET |
| Mutabakat (devirsiz) | 5475 | 6104 | +11,5 % | 5738 / 0 | EVET |
| Ana Defter / Hesap Mizanı (devirsiz) | 2318 | 2434 | +5,0 % | 0 / 0 | EVET |
| Alt Hesap Mizanı (devirsiz) | 2 | 4 | +2 ms | 367 / 0 | EVET |
| Banka › POS (devirsiz) | 1 | 1 | 0 | 0 / 0 | EVET |
| Kasa tahsilat raporu (cari-tahsilat, devirsiz) | 1136 | 1134 | −0,1 % | 1137 / 1017 | EVET |
| Kasa hareketleri (devirsiz) | 708 | 713 | +0,8 % | 0 / 0 | EVET |
| Devir ön izleme (2.) | 14006 | 13656 | −2,5 % | — | — |
| Kuru koşu | 43521 | 43686 | +0,4 % | — | — |
| Ön izleme (3.) | 13614 | 13679 | +0,5 % | — | — |
| Devir Raporu PDF / Excel | 1742 / 476 | 1496 / 323 | −14 % / −32 % | 1832 / 1494 | — |
| Takaslı devir | 49614 | 43988 | −11,3 % | — | — |
| Yeni yıl Mutabakat | 2304 | 2199 | −4,5 % | — | — |
| Devirli Cari Listesi / Kartı | 514 / 16 | 536 / 16 | +4,3 % / 0 | 767 / 614 | EVET |
| Devirli Alacak Yaşlandırma | 1027 | 1039 | +1,2 % | 0 / 1024 | EVET |
| Devirli Mutabakat | 1724 | 1777 | +3,1 % | 1817 / 1822 | EVET |
| Devirli Ana Defter | 919 | 904 | −1,7 % | 979 / 1045 | EVET |
| Devirli Kasa tahsilat raporu | 430 | 500 | +70 ms | 433 / 539 | EVET |
| Devirli kalıcı Devir Raporu | 59 | 54 | −9,3 % | 47 / 34 | HAYIR — dört koşunun dördü de birbirinden farklı (eski1 ≠ eski2): raporda oluşturma zamanı / koşu kimliği var |

DEVİRSİZ DOSYA: bütün okumaların yanıt özeti eski = yeni (Banka › POS, Hesap Mizanı, Alt Hesap Mizanı, Kasa tahsilat raporu, Cari Listesi, Mutabakat dahil) → hiçbir sayı değişmedi. Devirsiz Mutabakat'ın +11,5 %'i: eski koşular 5736 / 5214, yeni 5799 / 6410 (aralıklar örtüşüyor); bu yol değişen kodu ÇALIŞTIRMIYOR (Mutabakat devir modüllerini yalnız uygulama açılışında yükler; değişen işlevler yalnız devir planında / kopyasında) → ölçüm gürültüsü sayıldı; POS türevinde de eski 5932 / yeni 6603. BM-HIZ-D2 'bu civarda' kuralıyla KABUL önerilir; ana oturum yeniden ölçerse yalnız bu satır yeter.

POS TÜREVİ (OLC_POS=20; 08:30–08:58 UTC; yük 1,22–1,81 GEÇERLİ): 20 kısmi (15.10, 3 taksit, iki aktarım ≤K), 20 cari, 20 fatura peşini (30.12), 5 taksit kartı (15'i "Taksit kartı bulunamadı" — ölçüm betiğinin kart seçimi; bekleyen sayısını etkilemez) → K'de 65 bekleyen. ESKİ kod ön izlemede DURUR (`pos-bekleyen-kismi`, 15301 ms — beklenen); YENİ: ön izleme 14692 ms DURDURMAZ, kuru koşu 51841 ms (kırmızı değişmez YOK), takas 52018 ms, Devir Raporu PDF 2051 ms / Excel 253 ms, 'Bekleyen POS' 6 satır, yeni yıl Mutabakat 99 / 99, yeni yılda POS izi 60 satır. Eski kod bu veride devir yapamadığı için ABBA yok; karşılaştırma KTA-X'in 50 bekleyenli ölçümü (kuru koşu 57468 / takas 56598 ms) — aynı civar.

## 16. KÂHİN / SÜRÜCÜ (kâhin DEĞİŞMEDİ)

| Kâhin | Taban UTC | Taban Istanbul | Yeni UTC | Yeni Istanbul |
| --- | --- | --- | --- | --- |
| cari (`test:kahin-cari`) | 129 senaryo, 30417 denetim, 0 fark; 29806/29806 (7 bilinen sınır, 611 yapım aşaması) | aynı | aynı | aynı |
| defter (`test:kahin-defter`) | 187 denetim, 0 fark, 0 yakalanmayan mutasyon | aynı | aynı | aynı |
| muhasebe sürücüsü (tek koşuda iki TZ) | 21484 / 20898 geçti / 154 başarısız / 432 atlanan (çıkış 1) | (aynı koşuda) | AYNI: 387 senaryo satırı, 166 FARK satırı, BEKLEYEN KURAL FARKLARI satırı bayt bayt aynı | (aynı koşuda) |

Sürücünün 154 kırmızısı TABANDA da aynı (bu turla ilgisiz; kâhin bakımı / yapım aşaması). Cari kâhininin yeni tarafı ilk iki denemede ölçüm kilidi kuyruğunda 1700 / 3600 sn bekleme sınırına takıldı (çıkış 124 / 75; biri arka plan iş sınırında durduruldu) — BELİRSİZ sayıldı, uzun beklemeyle yeniden koşuldu (`docs/kanit/2026-12-10/ktapos-kahin/kahin-ozet.txt`).

## 17. KURU BİRLEŞİM

| Hedef | Uç | Sonuç |
| --- | --- | --- |
| claude/epic-thompson-w0lc2l | b9e430aec | çakışmasız; ortak dosya yok |
| claude/ajan-252-ktb | 171c5ccf7 | çakışmasız; ortak dosya yok |
| claude/ajan-252-kta2 | 0e5606646 | çakışmasız; ortak dosya `server/lib/devir/iletiler.mjs` (kta2: 'Devir Denetimi Tutmadı' fark satırı — POS iletisine dokunmuyor) |
| claude/ajan-252-ktaiade | a4a338931 | çakışmasız; ortak dosya `server/lib/devir/plan.mjs` (iade kalemi açıklaması — POS'a dokunmuyor) |
| DÖRDÜ BİRDEN (yerel zincir, ağaç f7ed8ac92) | — | çakışmasız; etkileşen 26 dosya (KTA-POS, KTA-X, K6 statik, kta2 — KC37 POS iadesi dahil —, ktaiade, ktb, devir ileti / takas / durma) iki TZ 202/202 (`docs/kanit/2026-12-10/ktapos-birlesik/`) |
| GÜNCEL UÇLAR (10:2x UTC: çalışma dalı 2e6e07906, ktb 171c5ccf7, kta2 bfa7d0816, ktaiade 648bd6343; yerel zincir, ağaç f8655ace4) | — | dördü de çakışmasız; yeni ortak dosya yok; aynı 26 dosya iki TZ 204/204 (`OKU-2.txt`) |

## 18. CI LİSTESİ / EKRAN

- CI listesine eklenecek: `test/e2e/senaryo-ktapos-devir-252.mjs` (ci.yml'ye bu turda EKLENMEDİ — dosya sınırı).
- Ekran görüntüleri (`docs/kanit/2026-12-10/ktapos-m6-ekran/`): 01-on-denetim.png, 02-on-izleme-bekleyen-pos.png, 03-devir-tamam.png, 04-kalici-rapor-bekleyen-pos.png; e2e çıktısı 18/18 (Europe/Istanbul).
- Ders 57: bölümün satırları komşu bölümün (Modüller) satırıyla ve TOPLAM satırı Hesaplar TOPLAM satırıyla hesaplanmış stilde (yazı ailesi, punto, kalınlık, satır yüksekliği, dolgu, çerçeve, tutar hizası) e2e'de karşılaştırılır — geçti.
- EKRAN YÜRÜYÜŞÜ İÇİN: (1) K'de bankaya geçmemiş fatura peşini POS + kısmi taksitli POS'lu bir dosyada Devir › Ön İzleme: Ön Denetim'de POS durdurması YOK; "Bekleyen POS" bölümünde POS başına Brüt / Komisyon / Net ve valör aralığı; TOPLAM. (2) PDF ve Excel'de aynı satırlar. (3) Devirden sonra Ocak bankaya geçişi → Banka › POS Bekleyen 0, Hesap Mizanı 108 / 519 0, Mutabakat yeşil; cari bakiyeleri devirsiz kopyayla aynı. (4) Kalıcı raporda (Devir Tamamlandı kartı) bölüm aynı — tutar hücreleri bu genel düzende alt satıra kayıyor (öncesi de böyle; bu tur değiştirmedi). (5) Uç durum iletileri (Onarım Bekliyor, Banka Fişi) okunur: 'bekletin' yok.

## 19. KULLANICIYA SORULMALI

1. **S-KTAPOS-1 — devirden sonra yeni yılda kısmi aktarımlı POS kaydına yapılan iadenin üst sınırı.** Örnek: 15.10'da 1.200 TL 3 taksit; iki taksiti (800) eski yılda bankaya geçti, 400 yeni yıla taşındı. Yeni yılda 300 iade yapıldı; ikinci iade 500 TL. Devirsiz dosya kabul eder (kaydın bütünü 1.200 − 300 = 900'e kadar), devirli dosya reddeder ("satış 400,00 TL, önceki iadeler 300,00 TL, bu iade 500,00 TL").
   - A) Böyle kalsın: yeni yılda iade en çok taşınan kısım kadar; fazlası için eski yıl ayrı ele alınır.
   - B) Devirsiz gibi kaydın bütünü (1.200) üst sınır olsun — yeni yıl kopyasına "asıl brüt" bilgisi yazılır, POS iade denetimi (bank/pos.mjs — bu turun bekçisi, yazılmadı) onu okur. ÖNERİ: B (devirli = devirsiz ilkesi; yaygın programların bu noktadaki davranışı doğrulanmadı, dayanak yazılmadı).
   - C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
   Ayrıca ret iletisindeki "satış 400,00 TL" ifadesi kısmi taşınan kayıtta yanıltıcı (kullanıcı 1.200'lük satışı bilir) — B seçilirse kendiliğinden düzelir; A seçilirse ileti cümlesi "yeni yıla taşınan kısım 400,00 TL" olmalı (pos.mjs).

## 20. BAŞ MİMAR KARARI GEREKİYOR

1. Kayıt tahsilatı ve stok satışının POS izi (§13): seçenek A (göç 67 + rol süzgeci + renew.mjs) ya da B (ayrı iz tablosu + pos.mjs). Öneri A. Ayrı devir turu.
2. S-KTAPOS-1 = B seçilirse bank/pos.mjs (bekçi) değişikliği hangi turda.

## 21. SONRAKİ DEVİR TURUNA

- Kayıt (dosya) tahsilatı ve stok satışından alınmış bekleyen POS'un yeni yıla taşınması (§13).
- İadesi olan kısmi kaydın (kismi-iade) taşınması (iade kalemleri asıl satışın taksit sırasına bağlı).
- Devir Raporu'nda tür kırılımı (Cari Tahsilatı / Fatura Peşini / Taksit Kartı / Stok / Kayıt) — tasarım notunda planlanmıştı; UYGULAMADA POS başına üç satır yapıldı (ders 57 düzeni ve okunurluk için).

## 22. BİRLEŞİK SINAMADA KOŞULACAK

- Yeni yılda POS iadesinde carinin hangi kalemi açılır (KTA-2 / KC37): devirli = devirsiz cari kalemi karşılaştırması.
- KTA-IADE (fatura iadesi) + fatura peşini POS izi: devirden sonra geçen yılın faturasına iade, peşini POS'la alınmış faturada.
- Kuru birleşimde etkileşen 26 dosya yeşil (§17); birleşik ağaçta tam komşu taraması koşulmadı.

## 23. KÂHİN BAKIMINA GİRDİ (KTA-X §25'in uzantısı)

- Fatura peşini POS ile alınmış, K'de bankaya geçmemiş tahsilat yeni yıla cari tahsilatı gibi açılır: POS alt hesabı B brüt / A 519, satış günü komisyonunun ters satırı; faturanın açık kalanı cari / fatura açılışında, peşin kısım carinin yeni yıl bakiyesinde YOK (eski yılda faturayı kapatmıştı).
- Kısmi aktarımlı taksitli POS kaydı: K ve öncesinde bankaya geçmiş taksitler eski yılda; yalnız bekleyen taksitler (aynı sıra, brüt, komisyon, valör) yeni yıla, komisyon ters satırı yalnız bunların ≤K komisyonu.
- Devir Raporu "Bekleyen POS" bölümü: POS başına brüt / komisyon / net = POS alt hesabının yeni yıl açılışı (net = brüt − ters komisyon); TOPLAM bölümün toplamı.
- Yeni yılda taşınan kayda POS iadesi devirsizle aynı sonuç verir; kısmi kaydın iade tavanı S-KTAPOS-1'e bağlı.
- Durdurmaya devam eden POS türlerinde ileti "devri bekletin" demez; valör ≤K ise bankaya geçişini işlemek durdurmayı kaldırır.

## 24. KILAVUZ ÖNERİSİ (KTA-X §26'nın son cümlesinin yeni hâli — kılavuza DOKUNULMADI)

"Fatura peşini olarak ya da taksitli alınıp bir kısmı bankaya geçmiş POS tahsilatları da yeni yıla taşınır. Kayıt (dosya) tahsilatından, stok satışından, Banka Fişi'nden yazılmış, Onarım Bekliyor durumundaki ya da iadesi yapılmış taksitli POS tahsilatı varsa devir durur ve ekranda nedenini ve ne yapacağınızı yazar; valörü son işlem tarihinde ya da öncesindeyse Banka › POS'ta bankaya geçişini işlemek yeterlidir."

## 25. DENENEN / DENENMEYEN / DOĞRULANMADI

DENENEN: dört alt durumun tabanda yeniden üretimi (iki TZ, iki POS türü); iki veri kaynağı (bu sürüm API'si, v2.5.1 gerçek kodu); iki devir seçeneği; uç durumlar; Geri Al → yeniden devir; POS iadesi; ekran senaryosu (iki TZ) + madde 5 kodunda kırmızısı; 10 e2e devir komşusu; mutasyon (11); komşu 120 birim dosyası iki TZ (ders 60 dahil); kâhin cari / defter / sürücü taban = yeni; hız ABBA + POS türevi (100 bin); kuru birleşim iki kez (eski ve güncel uçlar) + etkileşen 26 dosya iki TZ.
DENENMEYEN: taksit kartı tahsilatının (posIzOfCard) kısmi aktarımı (KTA-X'te tek çekim var; kısmi kart verisi yok); kayıt / stok türlerinin kendi uç sınaması (iletiler yalnız mutant ve taban keşfiyle); onarım tamamlanınca durdurmanın kalktığı; Windows (CI); e2e komşularının UTC koşusu (yalnız kendi senaryom iki TZ); birleşik ağaçta tam komşu taraması (yalnız etkileşen 26 dosya); tam `npm test` (görev metni gereği koşulmadı).
DOĞRULANMADI: M1–M5 / M8'in sınamanın doğrudan iddialarınca (programın kuru koşu değişmezi olmadan) yakalanacağı; kalıcı raporda tutar hücrelerinin alt satıra kayması (genel düzen) bu bölüm için kabul edilebilir mi (ekran görüntüsü 04).

## 26. YENİDEN KOŞMA KOMUTLARI

- `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test test/devir-ktapos.test.mjs` (ve TZ=Europe/Istanbul)
- `HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 node test/e2e/senaryo-ktapos-devir-252.mjs`
- Komşu: `bash docs/kanit/2026-12-10/ktapos-komsu/komsu-kos.sh.txt <parça> "UTC Europe/Istanbul"` (parça listeleri aynı klasörde)
- Mutasyon: `docs/kanit/2026-12-10/ktapos-mutasyon/mutasyon.py.txt`
- Kuru birleşim: `docs/kanit/2026-12-10/ktapos-birlesik/OKU.txt`

## 27. COMMIT LİSTESİ (t252-kta2-taban..dal ucu; bu rapor commit'i hariç)

```
1a8db6873 Kanıt: KTA-POS kuru birleşim 2 (güncel dal uçları, çakışmasız) etkileşen 26 dosya iki TZ 204/204
b37be08dd KTA-POS rapor: hız ve kâhin tabloları
f6a2fdc1b Kanıt: KTA-POS e2e — kendi senaryom UTC 18/18, madde 5 kodunda 7 kırmızı (bölüm yok), 10 devir komşusu Istanbul geçti
03f06b6bd Kanıt: KTA-POS kâhin karşılaştırması — cari, defter, muhasebe sürücüsü taban = yeni (iki TZ; kâhin değişmedi)
f167e6a33 Kanıt: KTA-POS hız POS türevi (OLC_POS=20: 65 bekleyen, 20 kısmi; UTC, yük ≤ 1,8) — yeni kodda devir durmaz, Bekleyen POS 6 satır
d727fcefc Kanıt: KTA-POS hız ABBA (UTC, 100 bin, yük ≤ 1,5): devirsiz yanıt özetleri eski = yeni; devir yolları eşit
676d3612a KTA-POS rapor: tam taslak (tablolar; kâhin yeni tarafı ve hız bekliyor)
8acb0492d KTA-POS rapor taslağı: komşu 04, kuru birleşim; süren koşu kâhin
0c8d8a9ec Kanıt: KTA-POS kuru birleşim (çalışma dalı + ktb + kta2 + ktaiade, çakışmasız) etkileşen 26 dosya iki TZ 202/202
d9f9f5ea6 Kanıt: KTA-POS komşu parça 04 (ders 60: mutabakat + güvenilirlik + beş tarayıcı) iki TZ 172/172
e74310c35 KTA-POS rapor taslağı: komşu 00–03, süren koşu parça 04
a087e18d7 Kanıt: KTA-POS komşu parçaları 00–03 iki TZ (199+171+212+405, hepsi geçti; 5ea6d43)
5ea6d43b4 KTA-POS: bank.post izinli listesine kısmi aktarım yazıcısı (carryPartialPos) eklendi
24c840131 KTA-POS rapor taslağı: süren koşu satırı (komşu parça 00)
9a8864b75 Kanıt: KTA-POS mutasyon — 11 mutant iki TZ'de öldü, mutantsız kopya 39/39
549fb423f KTA-POS: v2.5.1'in gerçek koduyla üretilmiş veride aynı kabul + Geri Al → yeniden devir sınaması
8049c0f8d Kanıt: KTA-POS madde 5–7 + devir komşuları iki TZ 151/151 (6c9a851)
6c9a8514f Kanıt: KTA-POS madde 6 ekran senaryosu (18/18) + madde 5 kodunda kırmızı; rapor taslağı güncel
a48c1e61e KTA-POS madde 7: yeni yılda POS İadesi ölçümü (devirli = devirsiz; kısmi kaydın iade tavanı ayrımı sabitlendi)
32d566556 KTA-POS madde 6: Devir Raporu'nda 'Bekleyen POS' bölümü (yeni yıla taşınan bekleyen POS)
678489785 Kanıt: KTA-POS madde 5 — iki TZ 54/54 (b3a7fbe) + tabanda beklenen nedenle kırmızı (5/6; Mutabakat adımı davranışı değişmediği için tabanda da yeşil)
b3a7fbee8 KTA-POS madde 5: bekleyen POS durdurmasının iletisi dürüst ('devri bekletin' kalktı)
46a92bdd5 KTA-POS madde 1 + 2: fatura peşini ve kısmi aktarım bekleyen POS'u yeni yıla taşınır (S-KTAX-1 = A)
387be0e7b KTA-POS adım 0: tasarım notu (tabanda yeniden üretim, S1 okuyucu tablosu, nasıl bozulur, ders 59)
b37552c90 Kanıt: KTA-POS taban yeniden üretimi — dört alt durum iki TZ iki POS türünde 'pos-bekleyen-kismi' (kuru koşu 409 on-denetim)
```

Dal: `claude/ajan-252-ktapos` (uç, rapor commit'inden sonra `git ls-remote origin claude/ajan-252-ktapos` ile okunur — son iletide yazılı). Temizlik: kendi /dev/shm ve disk kopyalarım (ktapos-eski, ktapos-m5, ktapos-mut, ktapos-v251, ktapos-birlesik, ktapos-tmp, ktapos-veri) silindi; not defteri /root/destek-ortam/ktapos (günlükler, betikler) duruyor.

## Durum (adım adım)
- Adım 0 tasarım notu: 387be0e7b; taban yeniden üretimi: b37552c90.
- Madde 1 + 2: 46a92bdd5. Madde 5: b3a7fbee8 (kanıt 678489785). Madde 6: 32d566556 (kanıt 6c9a8514f). Madde 7: a48c1e61e. m67 kanıtı: 8049c0f8d.
- v2.5.1 + Geri Al: 549fb423f. Mutasyon: 9a8864b75. Komşu: 5ea6d43b4 (izinli liste), a087e18d7, d9f9f5ea6. Kuru birleşim: 0c8d8a9ec.
