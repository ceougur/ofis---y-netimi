ANA YANIT HAZIR: fadae1282 (04:47 UTC) — çekirdek düzeltme + yeni test; eski kod kırmızısı, mutantlar, komşu testleri ve ekran görüntüleri docs/kanit/2026-12-12/p4b-* (Kanıt commit'leri)

# P4b raporu (2.5.3) — Devirli Açık Faturalar, Cari Listesi, Stok

SÜREN KOŞU: yok (bütün koşular bitti; ham çıktılar kanıt klasöründe).

Ortam (son okuma): yük 6,49 / 4 çekirdek (başka ajanların yükü; ekran betiği hafif, bu yükte başladı — not), bellek boş ~14 GB (available), disk boş 31 GB.

## 1. Madde tablosu

| Madde | Durum | Kanıt |
|---|---|---|
| B 214 — Açık Faturalar 'Fatura Tutarı' devirlide özgün tutar | YAPILDI (arşivden, arşiv yılı başına BİR salt okunur açılış, tek sorgu) | yeni test 2. ve 3. alt test; mutant m1, m2 |
| B 208 (sütun parçası) — devir açılışı 'Dönem Başı' sütununda | YAPILDI (Stok Hareket Özeti + Stok Değerleme okuma ucunun ayrıntısı); toplam, dönem sonu, maliyet DEĞİŞMEDİ | yeni test; katman-valuation-taban; mutant m3, m4 |
| B 209 — devredilen yılda yalnız iptal faturası olan cari silinmez | YAPILDI (arşiv salt okunur, aynı hareket tanımı) + test iletisi 'göç 63' → 'göç 67' | yeni test; katman-accounts-taban; mutant m5 |
| B 215 (D-1) — aynı cari / gün / tutarda iki açık iade | KODLANMADI → BAŞ MİMAR KARARI GEREKİYOR (§10) | — |
| B 227 (UX-6) — Cari Listesi Borç / Alacak devirlide açılıştan | KODLANMADI → KULLANICIYA SORULMALI (§9) | yeni testin günlüğü (P4B B227 satırı) |

## 2. Değişen davranışlar (önce → sonra)

Veri: test/p4b-devirli-raporlar-253.test.mjs'in verisi, 'Borç / Alacak Bakiyeleriyle' devri, bugün 05.01.2027 (ekrandan okundu — §8).

- Açık Faturalar (devirli dosya):
  - Kısmi Müşteri (800'lük satış faturası, K'den önce 500 tahsil): Fatura Tutarı ₺300,00 → ₺800,00 (Kalan ₺300,00 aynı).
  - İadeli Müşteri (120'lik satıştan iade, 50'lik açık satışla 70 kalan): Fatura Tutarı ₺70,00 → ₺120,00 (Kalan ₺70,00 aynı).
  - Kısmi Tedarikçi (700'lük alış, 250 ödenmiş): Fatura Tutarı ₺450,00 → ₺700,00 (Kalan ₺450,00 aynı).
  - TOPLAM Alacak: ₺900,00 → ₺1.400,00 (Kalan ₺700,00 aynı); TOPLAM Borç: ₺520,00 → ₺820,00 (Kalan ₺520,00 aynı); Net ₺180,00 aynı; özet kartları (Açık Alacak 700 / Açık Borç 520) aynı.
  - Sonra = devirsiz dosya (devirsizde de 800 / 120 / 700 / 1.400 / 820).
- Stok Hareket Özeti (devirli dosya, 'Bu Yıl' 2027):
  - P4b Ürün Artı: Dönem Başı / Giriş / Çıkış / Dönem Sonu 0 / 9 / 0 / 9 → 7 / 2 / 0 / 9.
  - P4b Ürün Eksi (eksi devir): 0 / 0 / 3 / −3 → −3 / 0 / 0 / −3.
  - TOPLAM 0 / 9 / 3 / 6 → 4 / 2 / 0 / 6. Dönem Sonu, Birim Fiyat ve Dönem Sonu Değer (₺1.020,00) aynı.
- Stok Değerleme okuma ucu (`/api/workspace/financial-statements/stock-valuation`, ayrıntılı): Ürün Artı dbsQty / dbsMinor / openingQty / openingMinor 0 / 0 / 7 / 70000 → 7 / 70000 / 0 / 0; toplamlar dbsMinor 0 → 70000, openingMinor 70000 → 0. purchase / return / dss / smmStock aynı. Ayrıntısız okuma (Gelir Tablosu, Bilanço, devir planı) DEĞİŞMEDİ (Gelir Tablosu smm.differenceMinor iki dosyada 0).
- Cari silme (devirli dosya): yeni yılda hareketi olmayan, devredilen yılda yalnız iptal edilmiş faturası olan cari (Q): 200 (silindi) → 409 account-has-movements, veri tabanında silinmedi. Ret cümlesi (YENİ — önce ret yoktu, silme geçiyordu), mevcut KTA-2 (g) dört alanlı devir iletisi: başlık "Devredilmiş Yılda Kaydı Olan Cari Silinmez"; ne oldu: "İptalli Cari carisinin 2026 yılında kaydı var; o yılın kayıtları yıl sonu devriyle arşive taşındığı ve bakiyesi sıfır devrettiği için yeni yılda hareketi görünmüyor"; neden: "Hareketi olan cari silinmez; devir yapılmamış olsaydı bu cari o yılın hareketleri yüzünden yine silinmezdi"; ne yapmalı: Pasife Al; nereye: cari; güvence "Verileriniz değişmedi". Cari kartının Sil düğmesi de aynı nedenle pasif (deleteBlock ortak). Hareketsiz cari (R) iki dosyada 200, silinir. Devirsiz dosyada davranış aynı (arşiv yok → hiçbir şey okunmaz).
- DEVİR NEDEN DURDU cümleleri: devrin kendisinin durdurma / ret cümlelerinin HİÇBİRİ değişmedi (iletiler.mjs'e dokunulmadı); yukarıdaki silme reddi mevcut cümle kalıbını yeni bir durumda da kullanır.

## 3. Değişen dosyalar

- server/lib/devir/open-items.mjs — `withOriginalPayables(items, archives)` (yeni dışa aktarım): devir kalemi kimliğinden (`devir-<yıl>-kalem-inv:<fatura>` / `-kalem-line:<iadenin cari satırı>`) yıl ve kaynak; her arşiv yılı bir kez `withArchiveDb` ile salt okunur açılır, bütün kalemler tek sorguyla (json_each) okunur: fatura → `invoices.try_payable`, iade satırı → satırın kaynağı olan iade belgesinin `try_payable`'ı. Özgün tutar devredilen açıktan küçükse ya da bulunamazsa kalem aynen kalır. `devirOpenInvoiceItems`'ın kendi çıktısı değişmedi.
- server/routes/report-center.mjs — Açık Faturalar devir kalemlerini `withOriginalPayables` ile zenginleştirir (yalnız devir kalemi varsa arşiv okunur); Stok Hareket Özeti SQL'inde devir izli açılış satırı (devir_run dolu, is_opening = 1) tarihi seçilen dönem başına EŞİT ya da önceyse Dönem Başı'na sayılır (devir açılışı K+1 tarihli; 'Bu Yıl' başı = K+1) ve Giriş / Çıkış'tan çıkarılır; dönem başı boşsa ('Tüm Zamanlar') ya da K+1'den önceyse eskisi gibi Giriş / Çıkış'ta. Sütun yoksa (eski dosya) koşul her zaman yanlış.
- server/lib/stock-valuation.mjs — girdide devir izli açılış satırına `devir: true`; `stateAt` YALNIZ ayrıntılı okumada (`detail`) bu satırın miktarını / değerini Dönem Başı'na, 'Açılış'tan çıkararak yazar. Birim maliyet, dönem sonu, satışların maliyeti formülü değişmedi.
- server/routes/accounts.mjs — `archivedMovementYears(accountId)`: yeni yılda hareketi OLMAYAN carinin arşiv yıllarında aynı tanımla (lib/account-movements.mjs `accountMovements`) hareket sayar; varsa mevcut `devirliCariSilmeIletisi` ile 409.
- test/p4b-devirli-raporlar-253.test.mjs — YENİ (3 alt test).
- test/donmus-defter-250.test.mjs — yalnız `LATEST_VERSION` iddiasının ileti metni: "göç 63 (…" → "göç 67 (2.5.3 P4b — B 209: ileti numarası düzeltildi, eskiden 'göç 63' yazıyordu; 2.5.2 KTA-POS2 göç 67 — bekleyen POS izinin rolü; …". Beklenen değer (67) değişmedi.

Dokunulmayanlar (yasak listesi): receivable-aging.mjs, devir/apply / renew / report / plan.mjs, invoices.mjs, ledger.mjs, app.mjs, istemci, tools, .github, package.json, göçler, test/bagimsiz, kılavuz. `companies` / `companyId` rotalara zaten `...context` ile yayılıyordu; yalnız yapı çözmeye eklendi (app.mjs değişmedi). Devir uygulamasının yazdığı veri DEĞİŞMEDİ (yalnız okuma / gösterim yolları).

## 4. Eski kod kırmızısı (nedeniyle) ve iki saat diliminde yeşil

Taban: t253-taban (2b3282a3a), ayrı kopya `git worktree add --detach` (/root/destek-ortam/p4b/eski-taban), yeni test dosyası kopyalandı (ders 23 / 51).

| Koşu | Sonuç | Neden (iletiden okundu) |
|---|---|---|
| taban, TZ=UTC | tests 3 / pass 1 / fail 2 / cancelled 0 | 'Açık Faturalar satırları (Fatura Tutarı dahil)': gelen 300 / 70 / 450, beklenen 800 / 120 / 700 (B 214) |
| taban, TZ=Europe/Istanbul | 3 / 1 / 2 / 0 | aynı; 3. alt testte TOPLAM Alacak 900 ↔ 1.400, TOPLAM Borç 520 ↔ 820 |
| yeni kod, TZ=UTC | 3 / 3 / 0 / 0, çıkış 0 | — |
| yeni kod, TZ=Europe/Istanbul | 3 / 3 / 0 / 0, çıkış 0 | — |

Taban kırmızısı ilk farkta (Açık Faturalar) durduğu için öbür iki maddenin kendi kırmızısı KATMANLI görüldü (yeni kod, yalnız o dosya tabana döndürülerek; İstanbul):
- accounts.mjs taban (B 209 yok): fail 2 — silme yanıtı gelen 200 / '' / silindi, beklenen 409 / account-has-movements / silinmedi.
- stock-valuation.mjs taban (B 208 değerleme yok): fail 2 — Ürün Artı gelen dbsQty 0 / dbsMinor 0 / openingQty 7 / openingMinor 70000, beklenen 7 / 70000 / 0 / 0.
- Stok Hareket Özeti SQL'inin kendi kırmızısı mutant m3'te (aşağıda).

Devirsiz alt test (1.) tabanda da GEÇER — beklenen: elle yazılmış kâhin sayıları devirsiz dosyanın bugünkü davranışıdır.

Kanıt: docs/kanit/2026-12-12/p4b-yeni-utc.*, p4b-yeni-ist.*, p4b-eski-utc.*, p4b-eski-ist.* (kanit.mjs kos; commit 189e583 öncesi kod fadae1282 + test iletisi), p4b-ham/katman-*.txt.

## 5. Kabul sayıları (devirsiz = beklenen; elle yazıldı, testte sabit)

- Açık Faturalar (Fatura No hariç): 10.12.2026 Alacak (Satış) Kısmi Müşteri 20.11.2026 800 / 300 1–30 Gün; 28.12.2026 Alacak (Satış) Açık Müşteri 12.12.2026 600 / 400; 22.12.2026 Borç (Alış) Kısmi Tedarikçi 02.12.2026 700 / 450; 16.12.2026 Borç (Satıştan İade) İadeli Müşteri 16.12.2026 120 / 70.
- Özet Açık Alacak 700, Açık Borç 520; TOPLAM Alacak 1.400 / 700, TOPLAM Borç 820 / 520, Net (Alacak Fazlası) 180.
- Stok Hareket Özeti 'Bu Yıl': Ürün Artı 7 / 2 / 0 / 9; Ürün Eksi −3 / 0 / 0 / −3.
- Silme: Q 409 account-has-movements, silinmedi; R 200, silindi. Mutabakat boş (yeşil).
- Devirli (borc-alacak ve sadece-bakiye) = devirsiz: Açık Faturalar satır / özet / TOPLAM, kart bakiyesi + gecikmiş borç (7 cari), Stok Özeti, Stok Değerleme ürün sütunları (+ borc-alacak'ta altı toplam), Gelir Tablosu smm (minor, differenceMinor, dssMinor), silme yanıtı, Mutabakat.

## 6. DERS 59 TABLOSU — hangi yanlış kod bu testi geçerdi?

| Yanlış yol | Bu veride çıkan | Beklenen | Yakalar mı |
|---|---|---|---|
| Fatura Tutarı = devredilen açık (taban) | 300 / 70 / 450; TOPLAM 900 / 520 | 800 / 120 / 700; 1.400 / 820 | EVET (taban kırmızısı) |
| Yalnız fatura kalemini düzelten, iade satırı yolunu unutan | iade 70 | 120 | EVET (m2) |
| Fatura Tutarı = K'den sonra ödenen de düşülmüş tutar | K2 600 tam açık faturası K'den sonra 200 ödendi: 400 | 600 | EVET (K2 satırı ayırır) |
| Kalan'ı da özgün tutarla değiştiren | Kalan 800 | 300 | EVET |
| K'den sonra tam ödenen faturayı listede bırakan | K3 satırı görünür | K3 yok | EVET (satır sayısı 4) |
| Devir açılışını hem Dönem Başı'na hem Giriş'e sayan | 7 / 9 / 0 / 16 | 7 / 2 / 0 / 9 | EVET (dönem sonu farkı) |
| Dönem Başı'na yalnız ≤ dönem başı tarihini alan (taban) | 0 / 9 | 7 / 2 | EVET |
| Eksi devri (kind out) Dönem Başı'na almayan | Eksi: 0 / 0 / 3 / −3 | −3 / 0 / 0 / −3 | EVET (N ürünü bunun için) |
| Değerlemede devir açılışını ayrıntısız okumada da taşıyan | Gelir Tablosu smm.differenceMinor 70000 | 0 | EVET (m4) |
| Silmede arşivi okumayan (taban) | Q 200 silindi | 409 | EVET |
| Arşivde hareketsiz cariyi de reddeden | R 409 | R 200 | EVET (R) |
| Satır 'state'ini (Kısmi / Açık) güncellemeyen | ekranda görünmüyor | — | HAYIR — m6 yaşıyor (§7) |

Ayırt edici seçim: K1 (K'den önce kısmen ödenmiş), K2 (K'de tam açık, K'den sonra kısmen ödenmiş), K3 (K'den sonra tam ödenmiş), T1 (alış yönü), M3 (iade satırı yolu — 'line'), Q (yalnız iptal), R (hiç hareket yok), U (artı stok, K'den sonra alış), N (eksi stok).

## 7. Mutant tablosu (yeni kod + tek değişiklik, TZ=Europe/Istanbul; betik p4b-ham/mutant.sh.txt)

| Mutant | Değişiklik | Sonuç |
|---|---|---|
| m1-arsiv-okuma-yok | Açık Faturalar `withOriginalPayables` çağrılmaz | YAKALANDI (fail 2; 300 / 70 / 450) |
| m2-iade-yolu-yok | iade satırı sorgusu boş döner | YAKALANDI (fail 2; iade 70 ↔ 120) |
| m3-stok-ozet-donem-basi-yok | Stok Özeti Dönem Başı koşulundan devir açılışı çıkar | YAKALANDI (fail 2; Ürün Artı 0 / 2 / 0 / 2) |
| m4-ayrintisiz-da-tasi | değerlemede `detail &&` kaldırılır | YAKALANDI (fail 1; Gelir Tablosu differenceMinor 70000 ↔ 0) |
| m5-arsiv-silme-denetimi-yok | `archivedMovementYears` boş | YAKALANDI (fail 2; Q 200) |
| m6-kucukse-de-al | özgün tutarla yeniden hesaplanan 'state'te gecikme koşulu bozulur | YAŞADI — Açık Faturalar raporu kalemin 'state'ini göstermez / kullanmaz (rapor satırı gecikmeyi 'days'ten yazar). Gözlenemeyen alan; SONRAKİ SÜRÜME (§11) |

## 8. Ekran görüntüleri (ÖNCE = t253-taban, SONRA = yeni kod; aynı veri, borc-alacak devri, devirli dosya, 05.01.2027; bakıldı)

- p4b-ham/ekran/once-acik-faturalar.png ↔ sonra-acik-faturalar.png: 'Fatura Tutarı' sütunu 300 / 70 / 450 / 600 → 800 / 120 / 700 / 600; TOPLAM satırları 900 / 520 → 1.400 / 820; Kalan, Gecikme, Dilim, özet kartları aynı. Görünüm (hizalama, yazı, satır yüksekliği) değişmedi.
- p4b-ham/ekran/once-stok-ozet.png ↔ sonra-stok-ozet.png: Dönem Başı 0 / 0 → 7 / −3; Giriş 9 → 2; Çıkış 3 → 0 (Eksi); TOPLAM 0 / 9 / 3 / 6 → 4 / 2 / 0 / 6; Dönem Sonu ve değer aynı.
- Ekran metni p4b-ham/ekran/once-ekran-metni.txt ve sonra-ekran-metni.txt; sayfa hatası (pageerror) iki koşuda da boş. Betik p4b-ham/ekran/ekran.mjs.txt (verisi yeni testin `veri` / `sonra` işlevlerinden kelimesi kelimesine).
- Ekranda görülmeyen: Cari kartının pasif Sil düğmesi ve silme reddi penceresi (yalnız API'de okundu); Stok Değerleme okuma ucunun sütunları istemcide gösterilmiyor (yalnız sürücü / kâhin okur — git grep client'ta yok).

## 9. KULLANICIYA SORULMALI — B 227 (UX-6) Cari Listesi Borç / Alacak

Devirsizin topladığı: Cari Listesi'nde Borç = carinin bütün borç hareketleri (fatura, Borç Yaz, ödeme, açılış borcu, taksit planı borcu), Alacak = bütün alacak hareketleri; Bakiye = Borç − Alacak (yıl ayrımı yok, bütün geçmiş).

Ölçüm (yeni testin verisi, 05.01.2027; [Borç, Alacak, Bakiye] TL; iki TZ aynı):

| Cari | Devirsiz | Borç / Alacak Bakiyeleriyle devir | Yalnız Bakiyeleri Aktar |
|---|---|---|---|
| Kısmi Müşteri | 800 / 500 / 300 | 800 / 500 / 300 | 300 / 0 / 300 |
| Açık Müşteri | 600 / 200 / 400 | aynı | 600 / 200 / 400 |
| Sonra Ödeyen | 1.000 / 1.000 / 0 | aynı | aynı |
| Kısmi Tedarikçi | 250 / 700 / −450 | aynı | 0 / 450 / −450 |
| İadeli Müşteri | 290 / 360 / −70 | aynı | 0 / 70 / −70 |

Yani 'Borç / Alacak Bakiyeleriyle' devirde bu veride fark YOK; fark 'Yalnız Bakiyeleri Aktar'da: devredilen yılın toplamları net açılış satırına iner (Bakiye her durumda aynı). Arşive bakmadan devirsizle aynı sayı üretilemez (yeni yıl dosyasında ≤K hareketler yok) → kodlanmadı.

Seçenekler:
- A) Böyle kalsın (ÖNERİ): devirli dosyada Borç / Alacak 'devir açılışı + yeni yıl' toplamıdır; yaygın programlarda (Logo / Mikro / Netsis / Wolvox yıl sonu devri) yeni dönem cari listesi devir bakiyesi + yeni dönem hareketiyle açılır — bu, devrin kendi tanımıdır. Bakiye doğru. Kılavuza tek cümle (§13).
- B) Arşivden ≤K Borç / Alacak toplamlarını okumak: her Cari Listesi açılışında arşiv yılı başına bir salt okunur açılış (+ binlerce caride toplam sorgusu); hız bütçesi ölçülmeli; 'Yalnız Bakiyeleri Aktar'ın amacıyla çelişebilir.
- C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
DOĞRULANMADI: UX-6'nın hangi veri sınıfında görüldüğü (dar kontrol notunda iki devir seçeneğinden hangisi olduğu yazmıyor).

## 10. BAŞ MİMAR KARARI GEREKİYOR — B 215 (D-1) aynı anahtarlı iki açık iade

Kök (okundu, değiştirilmedi): devir planı iade belgelerini cari / gün / tutar anahtarıyla eşliyor (server/lib/devir/plan.mjs `returnDocOf` / `accountRows`); aynı anahtarlı iki açık iade tek net satıra iner, yeni yıl dosyasında ikinci iadenin izi kalmaz. Okuma yolundan (P4b alanı) ancak arşivde borç sırasını yeniden kurarak üretilebilir — ağır ve K sonrası netleşmede belirsiz; plan değişikliği "devir verisini değiştirme" yasağına ve P4b alanına aykırı. Dk-son ölçümü (görev metni): devirli Açık Borç 190 ↔ devirsiz 430.

Seçenekler:
- A) plan.mjs'de aynı anahtarlı iadeleri belge sırasıyla ayrı kaleme eşlemek (yeni devirlerde; mevcut devirli dosyada Devri Yenile gerekir). ÖNERİ — kök orada; plan.mjs'nin sahibi paket belirlenmeli, para çekirdeği → kâhin + mutabakat komşuları.
- B) Açık Faturalar okumasında arşivden borç sırasını yeniden kurmak (ağır; ders 47 bütçesi aşılır).
- C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — aynı cari, aynı gün, aynı tutarda iki açık iade seyrek.

## 11. SONRAKİ SÜRÜME

- m6: `withOriginalPayables`'ın yeniden hesapladığı 'state' Açık Faturalar'da gözlenemiyor (yaşayan mutant). Programı etkilemez; ya alan kaldırılır ya da 'state' okuyan bir tüketici eklenince test edilir.
- İki ardışık devirde (K₁ ve K₂) K₁'den gelip K₂'de yeniden devredilen kalem (`devir-<y2>-kalem-line:devir-<y1>-…`) özgün belgeye bağlanmaz — devredilen tutar görünür (BİLİNEN SINIR, kod yorumunda yazılı).
- İki test başlığında eski göç numarası (yalnız test adı, iddia iletisi değil): test/devir-d4a2-goc.test.mjs "son göç 63; …", test/devir-d4a6-v251-zincir.test.mjs "göç: şema 63; …" (iddialar 67 bekliyor).
- B 209 yolu cari kartı her açılışta (yeni yılda hareketsiz cari için) arşiv yılı başına bir salt okunur açılış yapar; hız kabul ölçümüne (ana oturum) yazıldı.

## 12. DOĞRULANMADI / DENENMEYEN

DOĞRULANMADI:
- B 227'nin UX-6 gözlemindeki veri sınıfı (§9).
- Stok Değerleme okuma ucunun ayrıntı sütunlarını okuyan kâhin sürücüsünün (D3 / D4) devirli dosyada eski sütun dağılımını (Açılış) bekleyip beklemediği — ana oturumun `npm run test:kahin-defter` / `test:kahin-cari` koşusunda görülür (kâhin dosyaları okunmadı — yasak).

DENENMEYEN (ajana verilmedi ya da yapılmadı):
- Tam `npm test`, e2e yığını, komşu taraması (ders 10 / 60), mutabakat / güvenilirlik tohumları, kâhin karşılaştırması, hız ölçümü (ana oturum).
- Windows (CI'de).
- Devri Yenile / Devri Geri Al sonrası (arşiv dosyası değişince okuma) — yalnız ilk devir denendi; iki ardışık devir (§11) denenmedi.
- Arşiv dosyası açılamıyor / bozuk / silinmiş durumu (kodda: okunamayan arşiv sayılmaz, bugünkü davranış) — testi yok.
- Cari kartındaki pasif Sil düğmesi ve ret penceresi ekranda (yalnız API).
- İki şirket (arşiv yolu `companyId`'ye bağlı; ikinci şirkette denenmedi), yetkisiz kullanıcı, PDF / Excel çıktısı (aynı satır / footer dizisinden üretiliyor — ekran = PDF = Excel kuralı; ayrıca açılmadı).
- Stok Özeti'nde 'Tüm Zamanlar' (dönem başı boş → devir açılışı eskisi gibi Giriş'te; devirsizde de önceki yılın girişleri Giriş'te) ve devirli dosyada dönem başı K+1'den önce seçilen aralık (devir açılışı Giriş'te kalır; ≤K hareketler arşivde) — ayrıca denenmedi; ikincisi devirsizle eşit DEĞİLDİR (BİLİNEN SINIR adayı).

## 13. Komşu listesi ve koşulan değişen alan testleri

Komut: `git grep -l -e "acik-faturalar" -e "stok-ozet" -e "stock-valuation" -e "devirOpenInvoiceItems" -e "createStockValuation" -e "account-has-movements" -- test ':!test/bagimsiz'` (89 dosya; ana oturumun komşu taraması için) ve sunucuda `git grep -n -e devirOpenInvoiceItems -e withOriginalPayables -e createStockValuation -e loadValuationInput -e deleteBlock -- server` → overview.mjs (devirOpenInvoiceItems — değişmedi, withOriginalPayables kullanmaz), financial-statements.mjs (ayrıntısız + stockValuationOf ayrıntılı), devir/plan-reader.mjs (`valuation.at(K, {detail: true})` — sonucu kullanılmıyor, yalnız süre ölçümü), account-movements.mjs.

Koşulan (TZ=Europe/Istanbul, kanit.mjs kos p4b-komsu-dar; 27 dosya): devir-d4c3-b5, birlesik-d-ktaiade-252, devir-ktaiade-c-iade-kalemi, devir-ktaiade-a-acik, devir-ktaiade-b-iade, devir-ktaiade-b-alis, kta2-devirli-cari-silme-252, c6h-degerleme, c6h-esdegerlik, c6h-gelir-tablosu, c6h-bilanco, c6h-degerleme-dondurma, c6h-tek-okuma, c6h-uc, raporlar-209, accounts-stock, s229-acik-fatura-kart-payi-250, ud4586c-devirli-iade-252, donmus-defter-250, devir-d4a14-iade-kart, cari-243, p4b-devirli-raporlar-253 + kaynak tarayıcılar (ders 58) lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci → tests 275 / pass 275 / fail 0 / cancelled 0 / skipped 0, çıkış 0 (docs/kanit/2026-12-12/p4b-ham/p4b-komsu-dar.log / .json).

## 14. CI listesine eklenecek

Yok — test/ci-kapi-listesi.test.mjs yeni dosyayla YEŞİL (yeni test `npm test`'in genel deseniyle koşuyor). Ana oturum CI'de Linux ve Windows test sayısının eşitliğini okur.

## 15. Kılavuz metni önerisi (kılavuza dokunulmadı)

- Açık Faturalar: "Yıl sonu devrinden sonra da Fatura Tutarı faturanın asıl tutarıdır; Kalan, devirden önce ve sonra yapılan ödemeler düşülmüş tutardır."
- Stok Hareket Özeti: "Devirli yılda önceki yıldan devreden stok Dönem Başı sütununda görünür."
- (B 227 A seçilirse) Cari Listesi: "Yalnız Bakiyeleri Aktar ile devredilen yılda cari listesinin Borç / Alacak sütunları devir bakiyesi ve yeni yılın hareketlerinden oluşur; geçmiş yılın ayrıntısı arşivdedir."

## 16. Commit listesi (claude/ajan-253-p4b)

- fadae1282 P4b (2.5.3): devirli Açık Faturalar özgün Fatura Tutarı (B 214), stok devir açılışı Dönem Başı'nda (B 208), iptalli cari silinmez (B 209)
- eff2f4970 P4b (2.5.3): B 209 test iletisi — 'göç 63' → 'göç 67'
- 8bbc282bc Kanıt: yeni test iki TZ, taban kırmızısı, katmanlar, mutantlar
- 189e583bd P4b rapor taslağı: ANA YANIT HAZIR
- (bu rapor ve ekran / komşu kanıtı: aşağıdaki son commit'ler)

## 17. Ana oturumun yeniden koşacağı komutlar

```
cd <sınama ağacı>
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC node tools/kanit.mjs kos p4b-yeni-utc -- node --test test/p4b-devirli-raporlar-253.test.mjs
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul node tools/kanit.mjs kos p4b-yeni-ist -- node --test test/p4b-devirli-raporlar-253.test.mjs
# eski kod: git worktree add --detach <klasör> t253-taban; yeni testi kopyala; aynı komut → fail 2, neden Fatura Tutarı 300 ↔ 800
# katman / mutant: docs/kanit/2026-12-12/p4b-ham/mutant.sh.txt (yollar betikte; <ad> <dosya> <eski> <yeni>)
# ekran: DEPO=<kod> EKRAN_DIR=<klasör> ETIKET=<once|sonra> PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 node ekran.mjs (p4b-ham/ekran/ekran.mjs.txt)
npm run test:kahin-cari && npm run test:kahin-defter   # Stok Değerleme ayrıntısı değişti (§12)
```
