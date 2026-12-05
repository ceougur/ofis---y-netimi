# 2.5.2 D4c TUR 3 — RAPOR (her bölüm yazıldıkça commit + yedek dalı `claude/ajan-252-d4c3`)

Taban `t252-d4c3-taban` = fddd92c56. Tasarım notu `docs/devir/2.5.2-DEVAM/d4c3-tasarim.md` (koddan önce yazıldı; 001 YENİLE TABLOSU ve NASIL BOZULUR listesi orada — testler o listeden).

SÜREN KOŞU: yok (05.12 ~09:30 UTC). Hız (§7), mutantlar (§5), komşular (§6: üç parça × iki TZ) BİTTİ.

**BİRLEŞİMDE UYGULANMALI (sınır dışı iki komşu test — KIRMIZI, BİLEREK DEĞİŞTİ; yama §10 'KOMŞU TEST YAMASI', ayrı kopyada iki TZ'de yeşil doğrulandı):**
`test/devir-d3-damga-kaynak.test.mjs` (yeni iz türleri `devir.renew_applied` / `devir.renew_failed` VERİ DIŞI listesine) ve `test/devir-d4a1-uzman.test.mjs` (Faturasız sütunu devirli = devirsiz: `[0, 5000]` → `[0, 0]`).
Bu dal o iki test dosyası yamanmadan `npm test`te 2 kırmızı verir (taban yeşil — `d4c3-taban-komsukirmizi-*` 15/15; yeni 13/15; yamalı 15/15 iki TZ).

## 0. Değişen gözlenebilir davranışlar (önce → sonra)

1. **Yönetim › Yıl Sonu Devri › Devri Yenile — 001** (yayın kapısı): önce 001'de "Devri Yenile 001'de yapılamaz" iletisiyle reddediliyordu (409 `yenile:yenile-001`) → şimdi 002'deki gibi oturum açılır,
   Bitir'de düzeltilmiş arşiv yerine konur, yeni yıl dosyası **program yeniden başlatılınca** devreye girer (iş yanıtı `asama: "yeniden-baslatma-bekliyor"`, `sonuc.yenidenBaslatma`; uyarı
   "Program Yeniden Başlatılacak"). Yeniden başlatmaya kadar 001'e yazma kapalı (bakım). Açılışta uygulanamazsa önceki çift kalır + dört alanlı cümle ("Devri Yenileme Program Açılırken Uygulanamadı").
2. **Yıl Sonu Devri durum yanıtı** (`GET /api/admin/devir/archives`): her arşiv satırında `yenile: { mumkun, durum: hazir | suruyor | yeniden-baslatma-bekliyor | engel, neden }` ve kökte `sonYenile`
   (001'in son yeniden başlatmalı yenilemesinin açılış sonucu). `yenile:yenile-001` kodu KALKTI.
3. **Raporlar › Açık Faturalar ve Yaşlandırma / Genel Bakış (Açık Alacak, Açık Borç, gecikmiş) / Şirketler Özeti** — devirli dosyada: önce K'de açık kalan faturalar hiç görünmüyordu (0) → şimdi
   devirsiz eşdeğeriyle aynı (fatura no, tarih, asıl vade, kalan tek borç sırasından).
4. **Alacak Yaşlandırma** — devirli dosyada: önce devir fatura kalemi "Faturasız Alacak" sütununa düşüyordu (Faturasız 1.000, hepsi Vadesi Gelmemiş) → şimdi devirsizle aynı (fatura 800 Vadesi
   Gelmemiş, Faturasız 200 61–90 Gün).
5. **Genel Bakış › Nakit Kasa 'Bugün'** — 1 Ocak'ta yapılan devirde: önce devir kasa açılışı Bugün girişinde sayılıyordu (50.250) → şimdi yalnız gerçek giriş (250); 'Bu Ay' ve bakiye aynen.
   Kök düzeltme (Kasa ekranının 'Bugün'ü dahil) YAZILMAZ dosyada → §10 yama.
6. **Devri Geri Al ön bilgisi**: sayım listesine iki açılış tablosu (Ödeme Açılışları, KDV Fatura Açılışları) eklendi; devrin kendi satırları sayılmaz → bugünkü ekranlarda görünür fark yok; kullanıcının
   sonradan girdiği satır olursa "Devirden Sonra Girilen Kayıtlar" sayımına girer.
7. **Bakım kapısı**: 002'nin Yenile takası sürerken 001'e gelen Yenile / Geri Al isteği 503 `maintenance` ("Şirket Bakımda") alır (önceden 409 `yenile:yenile-001` maskeliyordu) — D5 için §11.

## 1. Değişen dosyalar (yalnız YAZAR listesi)

| Dosya | Ne |
|---|---|
| server/routes/devir.mjs | 001 Yenile: `yenile-001` reddi kalktı; Bitir 001'de takas yerine `stageRootDevir` hazırlığı + `yenidenBaslatma`; durum yanıtına `yenile` + `sonYenile`; `bekleyen-hazirlik` reddi; açılış döngüsü `resolveRenewJournalSync` |
| server/lib/devir/renew.mjs | yenileme günlüğü `yontem: "yeniden-baslatma"`; `resolveRenewJournalSync` (önceki / yenilendi yolları; kayıt ESKİ kayıtla DEĞİŞTİRİLİR) |
| server/lib/devir/iletiler.mjs | Yenile nedenleri: `bekleyen-hazirlik`, `yeniden-baslatma` (uyarır), `yeniden-baslatma-bekliyor` (uyarır), `hazirlik-uygulanmadi`; `yenile-001` çıktı |
| server/app.mjs (D4b noktası) | hazırlığın `devir.yenile` alanı: uygulandı → `devir.renew_applied` izi; uygulanamadı → `devir.renew_failed` + `devir.lastSwap` (yenile: true, dört alanlı ileti); bakım izi yalnız yenile işininse silinir |
| server/lib/company-backups.mjs | `stageRootDevir` / `applyStagedRestore`: hazırlık `devir.yenile`yi taşır, sonuçta döndürür (işaret ilk denemede silinir — iki kez uygulanmaz) |
| server/lib/devir/open-items.mjs (YENİ) | `devirOpenInvoiceItems` / `hasDevirInvoiceItems` — devir fatura kalemleri openItems biçiminde (kalan tek borç sırasından, asıl vade); devirsiz dosyada tek satırlık yoklama → [] |
| server/routes/report-center.mjs | Açık Faturalar: devir kalemleri eklenir; Alacak Yaşlandırma: kalem listesine eklenir, faturasız dağılımdan `skip` ile çıkar |
| server/routes/overview.mjs | invoiceBlock devir kalemlerini sayar (B5); K1: devirli dosyada 'Bugün' `cash().summary(day, day)` (Bu Ay süzgeci) |
| server/lib/devir/undo.mjs | G1: sayım tablolarına `payment_openings`, `vat_invoice_openings` (`devir_run = ''` süzgeci) |
| test/devir-d4c3-001-yenile.test.mjs, -001-yenile-kesinti, -b5, -g, -yaris, -v251 (YENİ) | kabul / kesme / eşdeğerlik / yarış / 2.5.1 verisi |
| test/fixtures/d4c3-ortak.mjs, d4c3-b5-ortak.mjs, d4c3-hiz-olcum.mjs (YENİ) | ortak yardımcılar; hız ölçüm betiği (`.test.mjs` değil — npm test'e girmez) |

YAZILMAYAN (sınır): client/**, invoices.mjs, obligation-*, ledger.mjs (kilidin tek yer işlevi), money-lines.mjs, göçler, mutabakat, kılavuz, tools/**, .github/**.

## 2. TARAMA (değişen işlevlerin çağıranları, uzaklık 2 — Grep)

| Değişen | Uzaklık 1 | Uzaklık 2 | Test |
|---|---|---|---|
| routes/devir.mjs Yenile / Bitir / durum yanıtı | `/api/admin/devir/yenile*`, `/archives` (istemci Yıl Sonu Devri — D5 TUR 2; istemci `yenile-001` kodunu OKUMUYOR) | — | devir-d4c3-001-*, devir-d4c2-yenile*, devir-d4c3-yaris, -v251 |
| app.mjs + company-backups applyStagedRestore / stageRootDevir | açılış (createApp), geri yükleme hazırlığı, devir takası 001, Geri Al 001 | Yönetim › Yedekler › Geri Yükle, güncelleyicinin deneme açılışı | devir-d4b2-*, devir-d4c1-*, geri-yukle desenli testler (komşu listesi), sema-kapisi-bs7 |
| renew.mjs resolveRenewJournalSync | routes/devir.mjs açılış döngüsü | — | devir-d4c3-001-yenile-kesinti, devir-d4c2-yenile-kesinti |
| undo.mjs sayım | Geri Al ön bilgi + iş | — | devir-d4c1-*, devir-d4c3-g |
| overview.mjs invoiceBlock / K1 | `/api/workspace/overview` | `/api/mobil/overview` (mobile.mjs:100), Şirketler Özeti (`/api/companies/report`), istemci hof-overview.js:256 | devir-d4c3-b5, mobil / sirketler desenli testler |
| report-center acik-faturalar / alacak-yaslandirma | Rapor Merkezi | mobil rapor ucu (alacak-yaslandirma) | devir-d4c3-b5, rapor-merkezi desenli testler |
| open-items.mjs (yeni) | report-center, overview | yukarıdakiler | aynı |

DEĞİŞMEYEN komşu (bilerek): Nakit Akışı (overview 381 / 429) ve Vade Takip (660) `invoices().openItems`'ı AYNEN kullanır — devir kalemi orada bugün de cari kalemi olarak sayılıyor; eklenirse çift sayım (BİLİNEN SINIR §9).
Komşu listesi betikle (not defteri `d4c3/komsu-liste.py`, desen + bütün devir testleri + şema kapısı + Şirketler + beş kaynak tarayıcı) — 315 dosya; sonuçlar §6.

## 3. Kırmızı (taban) → yeşil (yeni), iki saat dilimi — kanıt `docs/kanit/2026-12-05/`

| Test | Taban (fddd92c56) UTC / İstanbul | Kırmızının NEDENİ (iletiden okundu — ders 38) | Yeni UTC / İstanbul |
|---|---|---|---|
| devir-d4c3-001-yenile + -kesinti (`d4c3-*-001-*`) | 2/18 · 2/18 | `yenile: 409 … İlk şirketin (001) devri yenilenmek istendi … bu sürümde ya…` (eski `yenile-001` reddi) | 18/18 · 18/18 |
| devir-d4c3-b5 | 0/2 · 0/2 (K1 ertesi gün ekiyle yeniden: `d4c3-taban-b5k1-*` 0/2 · 0/2) | devirli Açık Faturalar `+ []` (beklenen iki satır); K1 `in: 50250` ≠ `250` (ertesi gün eki tabanda bu satırdan önce düşer — ertesi günün kırmızısı mutant M7b'de: 350 ≠ 100) | 2/2 · 2/2 (`d4c3-yeni-b5k1-*` 2/2 · 2/2; `K1-ERTESI` today 100 / month 350 / balance 50.350 iki TZ) |
| devir-d4c3-g | 5/6 · 5/6 | G1 `'iki tablo Geri Al sayımında'` false (taban sayım listesinde yok) | 6/6 · 6/6 |
| devir-d4c3-yaris | 0/1 · 0/1 | `+ 'yenile:yenile-001'  - 'yenile:devir-suruyor'` | 1/1 · 1/1 |
| devir-d4c3-v251 | 3/4 · 3/4 | 001 Yenile `409 !== 200` (002 yolu tabanda da yeşil — beklenen) | 4/4 · 4/4 |

G2 / G3 / G4 / G5 / G6 / G7 / G8 / G9 tabanda da YEŞİL (karakterizasyon — bu turda kod değişmedi; tasarım §d kararlarını testle belgeler). Ders 51: düzeltme testte değil; eski kopyaya yeni test + yeni yardımcılar kondu.

## 4. Kabul sayıları

- **001 Yenile** (kâhin: aynı düzeltmeler devirden ÖNCE girilmiş ayrı 001 kurulumunun programın KENDİ devri): yenilemeden önce açılışlar ve cari bakiyeleri kâhinden FARKLI (ön koşul, ders 59); yeniden başlatmadan
  sonra cari / stok / kdv / bağ / bakiye kâhinle BİREBİR; ikinci açılış değiştirmez; Vazgeç → canlı ve arşiv bayt bayt aynı.
- **v2.5.1 verisi** (`test/fixtures/d4a6-v251`, şema 54 → 63; 001 ve 002): önce `Zincir Ürünü Bir|300|1200`, POS Müşterisi'nde 300,00 borç yok → kâhin `299|1196` + `debt|300`; iki şirkette
  Yenile sonrası açılışlar kâhinle aynı, Mutabakat yeşil; Geri Al → iki şirketin mantıksal özeti devir öncesiyle aynı (`V251-ZINCIR` stok 2 / cari 21 her şirkette).
- **B5 EŞDEĞERLİK TABLOSU** (bugün 05.01.2027; elle beklenen):

| Ekran | Devirsiz | Devirli (önce, taban) | Devirli (yeni) |
|---|---|---|---|
| Açık Faturalar satırları | TDR…042 Alış 720 (2 gün, 1–30 Gün) · FIS…001 Satış 1.200 / kalan 800 (Vadesi Gelmemiş) | yok | AYNI iki satır |
| Açık Alacak / Açık Borç | 800 / 720 | 0 / 0 | 800 / 720 |
| Genel Bakış openSale / overdueSale / openPurchase / overduePurchase (kuruş) | 80000 / 0 / 72000 / 72000 | 0 / 0 / 0 / 0 | AYNI |
| Şirketler Özeti invoiceOpenSale / invoiceOpenPurchase | 80000 / 72000 | 0 / 0 | AYNI |
| Alacak Yaşlandırma (Açık Faturalı Müşteri) | fatura 800 Vadesi Gelmemiş · Faturasız 200 (61–90 Gün) · toplam 1.000 | Faturasız 1.000, hepsi Vadesi Gelmemiş | AYNI (devirsizle) |
| Cari süzgeci (müşteri) | FIS…001; 800 / 0 | — | AYNI |

- **K1**: 01.01.2027 devir → Bugün Giriş 250 (taban 50.250); Bu Ay ve bakiye (50.250) aynen; banka Bugün 0. Ders 59 ikinci veri (ertesi gün 02.01, giriş 100): Bugün 100, Bu Ay 350, bakiye 50.350
  ('Bu Ay'ı Bugün diye gösteren yanlış kod 350 verirdi).
- **Yarış**: iki sıra × beş tur, her turda tam bir 200 + bir 409 `yenile:devir-suruyor`; 002 takası ortasında 001 Yenile / Geri Al → 503 `maintenance`; aynı oturuma ikinci Bitir 409 `yenile:oturum-durumu`.
- **G**: G1 iki tablo sayımda, devrin satırları 0; G2 fiyat değişince Ürünler `degisen` 1 (ayrı fiyat geçmişi sayımı gerekmez); G9 Sıfırla'dan sonra Geri Al → sonrakiKayit 11 silinen, devir öncesi hâl aynen.

### 001 YENİLE TABLOSU (adım × 002 / 001) — tasarım notu §a'daki tablo AYNEN uygulandı; kesme noktaları:

| Kesme | Hata (aynı süreç) | Ölüm (süreç kesilir) |
|---|---|---|
| kapat | önceki çift | önceki çift |
| hazirlik | önceki çift | önceki çift |
| eski-arsiv | önceki çift | önceki çift |
| arsiv | önceki çift | önceki çift |
| kayit | YENİ çift (açılışta uygulanır) | YENİ çift |
| uygulama sırasında (bozuk hazırlık) | önceki çift + "Devri Yenileme Program Açılırken Uygulanamadı" + `devir.renew_failed`; ikinci açılış değiştirmez | — |

### NEDEN TABLOSU (Yenile — cümleler AYNEN, `iletiDenetimi` boş; yer Yönetim › Yıl Sonu Devri)

| Kod | Başlık | Ne oldu | Neden | Ne yapmalı | Güvence |
|---|---|---|---|---|---|
| bekleyen-hazirlik | Bekleyen Başka Bir İşlem Var | İlk şirkette (001) program yeniden başlatılınca uygulanacak başka bir işlem (yedekten geri yükleme, devir ya da devri geri alma) bekliyor | İlk şirketin dosyası yalnız program yeniden başlarken değiştirilebilir; aynı anda iki değişiklik hazırlanırsa biri öbürünü bozar | Programı yeniden başlatın; bekleyen işlem uygulanınca Devri Yenile'yi yeniden başlatın · Bekleyen işlem bir geri yüklemeyse ve istemiyorsanız Yönetim › Yedekler'den vazgeçebilirsiniz | Verileriniz değişmedi |
| yeniden-baslatma (uyarır) | Program Yeniden Başlatılacak | “<şirket>” şirketinin <yıl> yılı devri yenilendi; düzeltilmiş arşiv yerine kondu, düzeltilmiş açılışlarla yeni yıl dosyası program yeniden başlarken devreye girer | İlk şirketin (001) dosyası kullanıcı ve oturum bilgileriyle birlikte tutulduğu için çalışırken değiştirilemez; yeniden başlatmaya kadar bu şirkette kayıt girilemez | (istendi) Program birkaç saniye içinde kendiliğinden yeniden başlayacak; sonra yeniden giriş yapın / (istenemedi) Programı kapatıp yeniden açın (bu kurulumda program kendiliğinden yeniden başlayamıyor) · Açılışta Devir Raporu'nu inceleyin ve Mutabakat Testi'ni çalıştırın | Program yeniden başlayana kadar şirketin dosyası yenilemeden önceki hâlinde; yenilemeden önce alınan yedek Yönetim › Yedekler › Devir Yedekleri'nde |
| yeniden-baslatma-bekliyor (uyarır; durum yanıtı) | Program Yeniden Başlatılınca Uygulanacak | “<şirket>” şirketinde hazırlanmış bir yıl sonu devri işlemi program yeniden başlatılınca uygulanacak | İlk şirketin (001) dosyası yalnız program yeniden başlarken değiştirilebilir; o zamana kadar yeni bir devir işlemi başlatılamaz | Programı yeniden başlatın · Açılışta Yıl Sonu Devri'nde sonucu ve Devir Raporu'nu kontrol edin | Şirketin dosyası program yeniden başlayana kadar değişmez |
| hazirlik-uygulanmadi | Devri Yenileme Program Açılırken Uygulanamadı | İlk şirketin (001) <yıl> yılı devrinin yenilemesi program açılırken uygulanamadı (yenileme yarıda kesilmiş, program o sırada güncelleniyor ya da hazırlanan dosya okunamıyor olabilir) | Yarım yenileme uygulanmaz; şirket ve arşiv yenilemeden önceki hâline döndü, düzeltme oturumunda yaptıklarınız uygulanmadı | Yıl Sonu Devri'nde Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin · Sorun sürerse destek ekibine haber verin | Şirketin verisi ve arşivi yenilemeden önceki hâlinde; yenilemeden önce alınan yedek Yönetim › Yedekler › Devir Yedekleri'nde |
| devir-suruyor (değişmedi; artık 001 + 002 yarışında da) | Başka Bir Devir İşlemi Sürüyor | “<şirket>” şirketinde bir devir, devri geri alma ya da devri yenileme işlemi sürüyor | Aynı anda yalnız bir devir işlemi yapılır | Süren işlemin bitmesini bekleyin · Sonra Devri Yenile'yi yeniden başlatın | Verileriniz değişmedi |

### G TABLOSU

| Madde | Kaynak | Sonuç | Kod değişti mi | Test / mutant |
|---|---|---|---|---|
| G1 iki açılış tablosu Geri Al sayımında | d4a6 §21-2 | eklendi; devrin satırları 0 | evet (undo.mjs) | g ✓ taban kırmızı · mutant G1 |
| G2 fiyat geçmişi | d4a6 §21-4 | ürün kartı değişikliği `degisen` 1 → ayrı sayım GEREKMEZ (karar testte) | hayır | g ✓ · mutant G2 |
| G3 göç 60–63 tabloları geri alınan dosyada | d4a6 §21-1 | şema güncel, tablolar var | hayır | g ✓ · mutant YOK (DENENMEYEN) |
| G4 devir_role Yenile'de yeniden | d4a6 §21-3 | ilk devirle aynı roller | hayır | g ✓ · mutant G4 |
| G5 archive_refs numarası Yenile'de | d4a6 §21-5, d4a7 §26 | aynı numara | hayır | g ✓ · mutant G5 |
| G6 Yenile reddi dört alan (katalog) | d4a6 §21-7 | kodda geçen her neden katalogda | hayır (yeni nedenler katalogda) | g ✓ · mutant G6 |
| G7 KG-17 net fiş Geri Al → yeniden devir | d4a9 §16 | aynı | hayır | g ✓ · mutant YOK |
| G8 7a izi Geri Al → yeniden devir / geri yükleme | d4a10 §18, §A a4 | aynı | hayır | g ✓ · mutant YOK |
| G9 Sıfırla'dan sonra Geri Al | d4a12 §15 (a), §A a3 | devir öncesi hâl aynen | hayır | g ✓ · mutant G9 |
| G10 Açık Faturalar devirli ↔ devirsiz | §A c | = B5 | evet | b5 |
| G11 kural farkı fişi yeni yılda — ilk adım | §A d | = K → KODLANMADI (§10 yama) | hayır | — |

## 5. Mutantlar (ayrı kopya `/dev/shm/d4c3-mut/kod`, iki TZ; tanımlar `docs/kanit/2026-12-05/d4c3-mutant-tanim.py.txt`, özet `d4c3-mutant-ozet.txt`, ham `d4c3-mut-<ad>-<tz>.{json,log}`)

Her mutant: dosya yedeklenir (`.d4c3-orig`) → değişiklik (eski metin dosyada TAM bir kez) → test `kanit kos` → geri alınır; koşu sonunda kopyada `.d4c3-orig` kalmadı.

| Mutant | Ne bozar | Test | UTC | İstanbul | Öldüren (iletiden) |
|---|---|---|---|---|---|
| M1a-kayit-birlestir | 001 uygulama hatasında kayıt ESKİ kayıtla değiştirilmez, birleştirilir (yeni alanlar kalır — ara durum) | 001-yenile-kesinti | ÖLDÜ 10/11 | ÖLDÜ 10/11 | "UYGULAMA SIRASINDA kesinti" → `ARA DURUM {… kayitAyni:false …}` |
| M1b-kayit-geri-yok | uygulama hatasında kayıt hiç geri alınmaz | 001-yenile-kesinti | ÖLDÜ | ÖLDÜ | aynı test, `ARA DURUM` (kayıt yeni çalışmada, dosya önceki) |
| M2-vazgec-canliya-yazar | Vazgeç'te özet alınmadan canlıya yazar | 001-yenile | ÖLDÜ | ÖLDÜ | `canli.ayni` null (yazma bakım kipi kapısına takıldı — kip canlıyı koruyor) |
| M2b-vazgec-kipten-sonra-yazar | Vazgeç kipi kapattıktan sonra canlıya yazar | 001-yenile | ÖLDÜ | ÖLDÜ | "canlı (WAL dahil değil; ana dosya) aynı" |
| M3-hazirlik-iki-kez | yenile hazırlığının işareti / klasörü açılışta silinmez (ikinci açılışta yeniden uygulanır) | 001-yenile | ÖLDÜ 2 test | ÖLDÜ | "ikinci açılış hiçbir şeyi değiştirmez" `true !== false`; Geri Al testi |
| M4-002-001-deseninde | 002'nin Bitir'i 001 yoluna (hazırlık + yeniden başlatma) düşer | devir-d4c2-yenile | ÖLDÜ 2 test | ÖLDÜ | "cari açılışları" (açılışlar kâhinden farklı — 002 yeniden başlatmadan değişmedi) |
| M5-neden-bos | durum yanıtının `neden`i boş | 001-yenile | ÖLDÜ 3 test | ÖLDÜ | `Cannot read properties of null (reading 'kod')` (testte nedenin kodu okunuyor) |
| M6a-b5-iki-kez | Açık Faturalar'da kalem iki kez | b5 | ÖLDÜ | ÖLDÜ | "devirli Açık Faturalar satırları" |
| M6b-b5-hic | kalem hiç | b5 | ÖLDÜ | ÖLDÜ | aynı |
| M6c-genel-bakis-iki-kez | Genel Bakış'ta kalem iki kez | b5 | ÖLDÜ | ÖLDÜ | "devirli Genel Bakış" |
| M6d-yaslandirma-faturasiz | yaşlandırmada kalem faturasız dağılımdan çıkarılmaz (iki kez) | b5 | ÖLDÜ | ÖLDÜ | "devirli Alacak Yaşlandırma (Faturasız 200 …)" |
| M7a-k1-acilis-bugunde | K1 bloğu kapalı (açılış Bugün'de) | b5 | ÖLDÜ | ÖLDÜ | "Bugün Giriş devir açılışını (50.000) saymaz" |
| M7b-k1-bugun-yerine-ay | Bugün yerine Bu Ay (ders 59 ikinci verisi) | b5 | ÖLDÜ | ÖLDÜ | "02.01 Bugün yalnız o günün girişi" (350 ≠ 100) |
| G1-devir-satiri-sayilir | sayımda devrin satırları da sayılır | g | ÖLDÜ | ÖLDÜ | "devrin açılış satırları sayılmamalı: {toplam 11 …}" |
| G2-degisen-sayilmaz | değişen kart sayılmaz | g | ÖLDÜ | ÖLDÜ | "Ürünler değişen … undefined !== 1" |
| G4-rol-yazilmaz | Yenile devir_role'ü boş yazar | g | ÖLDÜ 2 test | ÖLDÜ | `rol: [{"rol":"","n":6 …}]` |
| G5-basvuru-no-yok | arşiv başvurusunun numarası boş | g | ÖLDÜ | ÖLDÜ | "evrak tahsil fişinin numarası … no: ''" |
| G6-katalogda-olmayan-neden | kodda katalogda olmayan ret nedeni | g | ÖLDÜ | ÖLDÜ | "kodda kullanılan ama katalogda olmayan Yenile nedeni: bekleyen-hazirlik-x" |
| G9-yanlis-yedek | yedek seçimi listenin SONUNDAKİ tamam yedek + etiket denetimi kapalı | g | **YAŞADI** 6/6 | **YAŞADI** 6/6 | — bu veride EŞDEĞER: listenin sonundaki tamam yedek devir öncesi yedeğin kendisi (Sıfırla'nın yedeği listenin başında) |
| G9a-ilk-tamam-yedek | yedek seçimi listenin BAŞINDAKİ tamam yedek + etiket denetimi kapalı | g | ÖLDÜ 2 test | ÖLDÜ | ön bilgi "Yedek Bu Devrin Değil" (Sıfırla'nın yedeği seçildi) |
| (K) ön denetim kilit hesabının kendi kopyası | — | — | UYGULANAMAZ | — | K KODLANMADI (§10) |

G3 / G7 / G8: mutant YOK (§9 DENENMEYEN). G9'un yaşaması programı etkilemiyor (eşdeğer mutant; G9a aynı satırı öbür uçtan bozunca öldü) → 20.11 kuralı: SONRAKİ SÜRÜME (§9).

DERS 59 TABLOSU (hangi yanlış kod hangi testi geçerdi → hangi sayı ayırır)

| Test | Yanlış kod | Doğru sayı | Yanlış koddaki sayı |
|---|---|---|---|
| b5 | kalem hiç sayılmaz (taban) | Açık Alacak 800 / Açık Borç 720 | 0 / 0 |
| b5 | kalem iki kez (fatura + kalem) | 800 / 720 | 1.600 / 1.440 |
| b5 | bağlı 400 düşülmez | 800 | 1.200 |
| b5 | bağsız 100 kalemden düşülür | fatura 800, Faturasız 200 | 700, Faturasız 300 |
| b5 | kalem K+1 tarihiyle yaşlanır | overdueSale 0, Vadesi Gelmemiş | 800, '4 gün' |
| b5 | kalem Faturasız sayılır | Faturasız 200 | 1.000, Vadesi Gelmemiş 0 |
| b5 | alış kalemi satış sayılır | Açık Alacak 800 | 1.520 |
| b5 K1 | açılış Bugün'de | Bugün 250 | 50.250 |
| b5 K1 | Bugün = Bu Ay | 02.01 Bugün 100 | 350 |
| 001-yenile / v251 | Yenile hiçbir şey yapmaz | Zincir Ürünü Bir 299 Adet / 1.196,00; POS 300,00 borç var | 300 / 1.200,00; yok |
| 001-yenile / v251 | düzeltme iki kez | 299 | 298 + iki 300,00 satırı |
| 001-yenile | 001 yeniden başlatmayı beklemeden uygular | yeniden başlatmadan ÖNCE canlı özeti AYNEN | özet değişir |
| v251 Geri Al | Yenile öncesi yedeğe döner | düzeltmeler gider (özet = devir öncesi) | Aralık düzeltmeleri kalır |
| g G1 | devrin satırı sayılır | sonrakiKayit 0 | 11 |
| g G9 | yanlış yedek | devir öncesi hâl | "Yedek Bu Devrin Değil" (G9a) / bu veride ayrılmaz (G9 — eşdeğer) |

## 6. Komşular (İş 7) — 315 dosya, üç parça × iki TZ, `--test-concurrency=1`

Liste (`docs/kanit/2026-12-05/d4c3-komsu-<tz>-p<n>-liste.txt`, iki TZ'de AYNI): bütün `test/devir-*.test.mjs` (109 dosya; bu turun 6 yeni testi dahil) + §2 TARAMA'nın değişen işlevlere dokunan testleri (rapor merkezi, genel bakış, yaşlandırma, şirket yedekleri / geri yükleme, kilit, kasa) + şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri (`banka-210-gg-geri-yukle`, `geri-yukleme-uyari-244`, `isgecmisi-230-geri-yukleme-yetki`, `whatsapp-dk8-bekletti-geri-yukleme-248` …) + kaynak tarayıcılar (`lisans-servisi-izolasyonu`, `platform-tasinabilirlik`, `yazim-duzeni`, `ci-kapi-listesi`, `kanit-araci` — ders 58). Ham: `d4c3-komsu-<tz>-p<n>.{json,log}`.

| Parça | Dosya | UTC | İstanbul |
|---|---|---|---|
| p1 | 105 | GEÇTİ 1197/1197 | GEÇTİ 1197/1197 |
| p2 | 105 | 1001/1003 — 2 BİLEREK DEĞİŞTİ | 1001/1003 — aynı 2 |
| p3 | 105 | GEÇTİ 1142/1142 | GEÇTİ 1142/1142 |

İki kırmızı (iki TZ'de aynı ad, aynı neden; taban yeşil — `d4c3-taban-komsukirmizi-{utc,ist}` 15/15, yeni 13/15; ders 6 / 38: ileti okundu):
1. `test/devir-d3-damga-kaynak.test.mjs` "her iz türü sınıflandırılmış …" — bu turun iki yeni iz türü (`devir.renew_applied`, `devir.renew_failed`; 001 Yenile hazırlığının açılış sonucu, para / kayıt yazmaz) tarayıcının VERİ DIŞI listesinde yok. Tarayıcı tam bunun için var (yeni iz türü gerekçesiz eklenemez) → gerekçe yamada.
2. `test/devir-d4a1-uzman.test.mjs` "uzman: yaşlandırma raporunda faturanın ASIL vadesi …" — test devirli Faturasız sütununu BİLİNEN SINIF diye `[0, 5000]` bekliyordu; B5 (S-D4A11-3 = A: devirli Alacak Yaşlandırma devirsiz gibi) bunu `[0, 0]`a çeviriyor. Yeni beklenti kullanıcı kararının kendisi; satır VE özet devirli = devirsiz tam eşitlik assert'i yamada eklenir.
Her ikisi de bu turun YAZAR listesinde DEĞİL → KODLANMADI; yama §10 'KOMŞU TEST YAMASI' (ve `docs/kanit/2026-12-05/d4c3-komsu-yama.py.txt`), ayrı kopyada iki TZ'de 15/15 doğrulandı. **Birleşimde yama uygulanmadan `npm test` bu iki kırmızıyı verir.**

Yük: parçalar sırasında /proc/loadavg ~3–4 (D5 TUR 2 ajanı ve ana oturum da çalışıyordu; parça başı / sonu yük görev çıktılarında). Parça süreleri ~7–9 dk.

## 7. Hız (İş 8 — ders 47 / 52 / 53 (a))

Veri: ana oturumun temiz-100k kopyası (`ana-kabul/temiz-100k`; 001 ~82 bin para satırı / 102.295 cari satırı, 002 ~8 bin / 12.009), `test/devir-hiz-hazirlik.mjs` (001) + betiğin `hazirla` kipi (002: 58 taslak
silindi, 51 ay mahsup, ön izlemede durduran yok). Her koşu TAZE kopya, ölçüm kilidi ÖZEL (`flock -x -w 3600 …/olcum.lock`), TZ İstanbul, sahte saat 10.01.2027, K 31.12.2026; okumalar 5 tekrar (ilk
çağrı ısınma), medyan ms (parantezde olay döngüsü en çok ms). Yük başta / sonda her JSON'da (`yukBasta` / `yukSonda`; hepsi ≤ 2 → `gecerli: evet`). Kanıt `docs/kanit/2026-12-05/d4c3-{taban,yeni}-hiz00{1,2}-ist.json`,
A/B `d4c3-*-hizab002-*-ist.json`, koşu günlüğü `d4c3-hiz-kosu-ist.log`. Betik `test/fixtures/d4c3-hiz-olcum.mjs` (kod kökü verilir → taban kendi modülleriyle).

| Yol | 002 taban | 002 yeni | 001 taban | 001 yeni |
|---|---|---|---|---|
| DEVİRSİZ durum yanıtı | 1 (0) | 2 (0) | 2 (0) | 1 (0) |
| DEVİRSİZ Açık Faturalar | 56 (0) | 76 (0) * | 710 (0) | 647 (0) |
| DEVİRSİZ Genel Bakış | 12 (0) | 18 (0) * | 125 (0) | 114 (0) |
| DEVİRSİZ Şirketler Özeti | 11 (0) | 18 (0) * | 112 (0) | 111 (0) |
| Ön denetim (ön izleme işi) | 1.671 (24) | 2.086 (28) ** | 13.778 (134) | 14.985 (175) ** |
| DEVİRLİ durum yanıtı | 1 (0) | 3 (0) | 1 (0) | 2 (0) |
| DEVİRLİ Açık Faturalar | 2 (0) — boş | 9 (11) — kalemler | 1 (0) — boş | 44 (0) — kalemler |
| DEVİRLİ Genel Bakış | 6 (0) | 8 (0) | 48 (0) | 34 (0) |
| DEVİRLİ Şirketler Özeti | 6 (0) | 7 (0) | 40 (0) | 34 (0) |
| Devri Yenile (başlat + Bitir [+ 001 yeniden başlatma]) | 436 + 7.738 = 8.174 (17) | 322 + 7.289 = 7.611 (25) | REDDEDİLDİ 409 `yenile:yenile-001` | 2.128 + 63.363 + 4.707 = **70.198** (114) — bütçe 10 dk İÇİNDE |
| Yenilenmiş Açık Faturalar / Genel Bakış / Şirketler Özeti | 1 / 7 / 6 | 8 / 6 / 6 | — | 48 / 37 / 36 |
| Geri Al ön bilgi / iş / 001 yeniden başlatma | 237 / 965 (120) / — | 240 / 869 (135) / — | 519 / 2.694 (237) / 19.543 | 519 / 2.724 (192) / 17.095 |

001 Yenile aşamaları (yeni): Bitir isteğinden takasa 62.633 ms (kuru devir + mutabakat — 002'nin aynı adımıyla aynı kod; 002'de 7.116), kapat 4, hazırlık 0, eski arşiv 1, arşiv 1, kayıt 725 (48).

\* DEVİRSİZ 002 farkı ÖLÇÜM SIRASI kaynaklı, kod değil — ders 15 / 52 ile A/B yeniden ölçüldü (aynı taze kopya, 15 tekrar, sıra yeni → taban → yeni → taban, ölçüm kilidi özel):
Açık Faturalar 60 / 62 / 77 / 73, Genel Bakış 13 / 13 / 18 / 18, Şirketler Özeti 12 / 13 / 18 / 16 — taban ile yeni AYNI, fark koşunun sırasıyla gidiyor. Devirsiz yolun eklediği iş tek satırlık yoklama
(`hasDevirInvoiceItems`: kısmi dizin `idx_account_entries_devir_run` ile, sorgu planı `SCAN … USING INDEX idx_account_entries_devir_run`; 20 kez 0,13 ms 002'de, 0,09 ms 001'de) + `PRAGMA table_info` (20 kez 0,4 ms).
001 devirsiz (82 bin satır) yeni ≤ taban. → **devirsiz dosyada kötüleşen yol YOK.**
\*\* Ön denetimin kodu bu turda değişmedi (K kodlanmadı); fark gürültü (iş parçacığında, yük 1–2).
DEVİRLİ Açık Faturalar'ın artışı (001: 1 → 44 ms) beklenen işin bedeli: taban kalemleri hiç göstermiyordu (boş liste); yeni tek borç sırasını bir kez kurar (`allEntryStates`). Olay döngüsü en çok ≤ 11 ms.
Devri Yenile 001 100 bin satırda 70 sn; 1 M satır (İş 5 (c)) DOĞRULANMADI — betik hazır, §9.

## 8. KULLANICIYA SORULMALI

Yok — bu turda para / kapama kuralı gerektiren madde çıkmadı (B5'in kalan hesabı mevcut tek borç sırasından; K1 mevcut 'Bu Ay' süzgeci; G maddeleri karakterizasyon).

## 9. DOĞRULANMADI · DENENMEYEN · BİLİNEN SINIRLAR · SONRAKİ SÜRÜME

DOĞRULANMADI
- İş 5 (c) 1 M satırlı arşivde Devri Yenile: betik yazıldı, KOŞULMADI (görev: 1 M veri üretilmez). Komut: `flock -x -w 3600 <not defteri>/olcum.lock node test/fixtures/d4c3-hiz-olcum.mjs <kod kökü> <1M kopya> 2026-12-31 2027-01-10 <001|002> 3`
  (OLCUM_PAROLA ortamdan); `yenile.yenileButce10dk` alanı bütçeyi (S-HIZ20-1 = B: 10 dk) okur. Son adayda Uzun Doğrulama'da.
- Windows'ta dosya kilitli iken 001 hazırlığı (ders 48): adım yeniden denemesi Linux'ta zorlanmış kilitle (kesinti testinin `hata` noktaları); gerçek Windows kilidi CI Windows'ta görülecek.
- Programın kendiliğinden yeniden başlaması (`requestRestart` gerçek kurulumda): testte kanca; gerçek başlatıcıyla ekran yürüyüşünde (ana oturum).

DENENMEYEN
- Ön denetimin kilit hesabı mutantı: K KODLANMADI → uygulanamaz (N/A).
- G3 / G7 / G8 mutantı: bu turda kodu değişmeyen davranışların karakterizasyon testleri; mutant mevcut göç / devir çekirdeğine yazılırdı (YAZILMAZ alan + kapsam dışı). Testler tabanda ve yenide yeşil.
- İş 6 (Geri Al'ın tek birleşik sayım sorgusu): YAPILMADI (isteğe bağlı; hız ölçümü sayımın bugünkü süresini verir — §7).
- Tam `npm test` (görev: ana oturumun).

BİLİNEN SINIRLAR
- Devirli Açık Faturalar'da "Fatura Tutarı" sütunu devredilen tutardır (faturanın K'deki açık kısmı değil, devir kaleminin tutarı — devirsiz tabloda fatura brüt tutarı); B5 testinde iki tablo aynı çıktığı veri: kalemin tutarı = fatura tutarı (1.200). Kısmi ödenmiş faturada devirli satırın tutarı kalan olur.
- Alıştan iade belgesinin devir kalemi (alacak tarafı yükümlülük) Açık Faturalar'da satış gibi görünür — iade türü yeni yıl dosyasında tutulmuyor.
- Aynı gün vadeli iki satırın sırası: devirsiz tabloda fatura kimliği, devirli tabloda kalem yazım sırası (ders 31 — toplam değişmez).
- Nakit Akışı ve Vade Takip (`invoices().openItems`) değişmedi (devir kalemi orada cari kalemi olarak sayılıyor — çift sayım olmasın diye dokunulmadı).
- Mobil özet (`/api/mobil/overview`) Genel Bakış'ı okur → B5 / K1 mobil özette de görünür (istenen; mobil özet ölçümü ana oturumun ölçüm listesinde).
- K1 yalnız Genel Bakış'ta; Kasa ekranının 'Bugün'ü kök düzeltmeyi (§10 money-lines yaması) bekler.

SONRAKİ SÜRÜME (20.11 kuralı — programı etkilemez): G9 mutantı (yedek seçimi listenin sonundaki tamam yedek) bu testin verisinde eşdeğer, yaşadı; ayırt eden veri (devir öncesi yedekten ÖNCE alınmış ikinci bir tamam yedek) testte yok. Aynı satırı öbür uçtan bozan G9a öldü.

## 10. BAŞ MİMAR KARARI GEREKİYOR — D4a TUR 14'E (yama metinleri; KODLANMADI — dosyalar bu turun YAZAR listesinde değil)

### K — ön denetimin kilit hesabı tek yerden (G11; KİLİT 4b-2'nin lockGuide'ı)
Neden kodlanmadı: `lockGuide` `server/routes/ledger.mjs` `registerLedgerRoutes` kapanışının içinde (`store`'a bağlı, dışa açık değil; satır ~725–795); ledger.mjs ve "kilidin tek yer işlevi" YAZILMAZ.
Bugünkü fark: `server/lib/devir/preflight.mjs` `reverseFirst` (satır ~349) kendi kopyası — `lockTo < dayBefore(row.tarih)` ile süzer, `lockSteps` her zaman "kilit geriye alınır" yazar; lockGuide ise
kilit zaten o günde / gerisindeyse adım yazmaz, fişleri düzelttiği güne göre gruplar ve "en erken X" / "daha geriye alınamaz" cümlesini verir → ön denetim iletisi ile Dönem Kilidi iletisi ayrışabilir.
Yama:
1. `server/lib/lock-guide.mjs` (yeni): `export function createLockGuide({ store, previous })` — ledger.mjs 725–795'teki gövde AYNEN taşınır (`postedRuleDiffCorrections`, `correctedThrough`, `voucherNoText`,
   `devirDay`, `listText`, `tlText`, `iletiMetni`, `DEVIR_TARGETS` içe aktarılır); dönüş `{ earliest, unlock(target), reverse(id) }`.
2. ledger.mjs: `function lockGuide(previous) { return createLockGuide({ store, previous }); }` (çağıranlar — 798, 938 — değişmez).
3. `server/lib/devir/plan-reader.mjs` (~520, `facts.kuralFarki`): `kilitPlani: lock ? createLockGuide({ store, previous: lock }).unlock(dayBefore(K)) : null` (iş parçacığında aynı `store`).
4. preflight.mjs: `reverseFirst(what, lockTo)` → `rule.kilitPlani ? rule.kilitPlani.neYapmali.slice(0, -1) : <bugünkü>`; `lockSteps`'in ilk adımı `rule.kilitPlani` varken onun kilit adımlarından.
5. Tek tablo testine satır (S-DKK4A-1 = A): kilit yerleri × bir / iki fiş × iki TZ × 2.5.1 verisi — ön denetim cümlesi = Dönem Kilidi cümlesi.

### K1 kök düzeltme — `server/lib/bank/money-lines.mjs` summary SQL (satır ~617–640; YAZILMAZ)
`todayIn` / `todayOut`, `cashTodayIn` / `cashTodayOut`, `otherTodayIn` / `otherTodayOut` CASE'lerine `monthIn`'deki gibi `${notDevir}` eklenir:
`… AND date = :day AND kind = 'in'${notDevir} THEN cents END … AS todayIn` (altısı için aynı). Etki: Kasa ekranı 'Bugün' ve bütün `summary()` çağıranları devir açılışını Bugün'de saymaz; sonra
overview.mjs'teki K1 bloğu (`cash().summary(day, day)`) kaldırılabilir. Test: devir-d4c3-b5 K1 (Kasa ekranının Bugün'ü için bir assert eklenir).

### KOMŞU TEST YAMASI (sınır dışı — `test/devir-*` yalnız `d4c3-*` YAZAR; birleşimde ana oturum uygular)
Kaynak: komşu koşusu UTC p2 (`d4c3-komsu-utc-p2`), ders 6 yeniden üretimi taban 15/15 · yeni 13/15 (iki TZ), yamalı kopyada 15/15 (iki TZ) — `docs/kanit/2026-12-05/d4c3-{taban,yeni,yama}-komsukirmizi-*`.
Yama betiği AYNEN `docs/kanit/2026-12-05/d4c3-komsu-yama.py.txt` (`python3 -I <dosya> <kök>`).
1. `test/devir-d3-damga-kaynak.test.mjs` VERİ DIŞI listesine, `"devir.swap_failed"` satırının ardına:
   `"devir.renew_applied": "001'in Devri Yenile hazırlığı açılışta uygulandı (takas; dosya değişti — damga yeni dosyadan; para / kayıt yazmaz)",`
   `"devir.renew_failed": "001'in Devri Yenile hazırlığı açılışta uygulanamadı (şirket ve arşiv önceki çiftte; para / kayıt yazmaz)",`
   Gerekçe: D4b TUR 2'nin `devir.completed` / `devir.swap_failed` izleriyle aynı sınıf (app.mjs açılışında, takastan sonra; para / kayıt yazmaz). Veri damgasına (plan-reader DATA_AUDIT_TYPES) GİRMEZ — girerse 001 yenilemesinden sonra damga yanlış değişir.
2. `test/devir-d4a1-uzman.test.mjs` (satır ~101–104): `[0, 5000], "bilinen sınıf: Faturasız sütunu"` → `[0, 0], "Faturasız sütunu devirli = devirsiz (0)"`; ardından tam eşitlik:
   `assert.deepEqual(out[1].row, out[0].row, "satır (Faturasız dahil) aynı"); assert.deepEqual(out[1].summary, out[0].summary, "özet (Faturasız satırı dahil) aynı");`
   Gerekçe: B5 / S-D4A11-3 = A (devirli Alacak Yaşlandırma devirsiz gibi) — D4a TUR 1'in "bilinen sınıf"ı bu turda kapandı; test o sınıfı donduruyordu (ders 28: beklentisi değişen test koşulup yeşili görüldü).

## 11. D5 TUR 2 / D5 TUR 3'E (istemci girdileri)

| Uç | Alan | Örnek yanıt | Cümle |
|---|---|---|---|
| GET /api/admin/devir/archives | `archives[].yenile` | `{ "mumkun": true, "durum": "hazir", "neden": null }` | — (düğme etkin) |
| aynı | `archives[].yenile` (001 hazırlık bekliyor) | `{ "mumkun": false, "durum": "yeniden-baslatma-bekliyor", "neden": { "baslik": "Program Yeniden Başlatılınca Uygulanacak", … } }` | düğmenin altında pasif nedeni |
| aynı | `archives[].yenile` (bu şirketin oturumu sürüyor) | `{ "mumkun": false, "durum": "suruyor", "neden": { "baslik": "Başka Bir Devir İşlemi Sürüyor", … }, "is": "<iş kimliği>" }` | oturuma dön (`is`) |
| aynı | `archives[].yenile` (engel: başka şirketin devir işi / 001'de bekleyen hazırlık / şirket bakımda / arşiv seçilemedi / kural farkı) | `{ "mumkun": false, "durum": "engel", "neden": { "baslik": "Bekleyen Başka Bir İşlem Var", … } }` | dört alan (neden kodu metinden değil `neden.baslik`tan gösterilir) |
| aynı | `sonYenile` | `{ "ok": false, "yil": "2026", "an": "<zaman>", "calisma": "<çalışma kimliği>", "ileti": { "baslik": "Devri Yenileme Program Açılırken Uygulanamadı", … } }`; başarıda `ileti` yok; hiç 001 yenilemesi yoksa `null` | açılışta bildirim (ok: false ise dört alan) |
| GET /api/admin/devir/yenile/:id (001 Bitir sonrası) | `state: "done"`, `asama: "yeniden-baslatma-bekliyor"`, `sonuc.yenidenBaslatma: { gerekli: true, istendi }`, `uyarilar[]` "Program Yeniden Başlatılacak" | — | istendi'ye göre iki cümle |
| POST /api/admin/devir/yenile | `yenile:yenile-001` KALKTI; yeni 409 `yenile:bekleyen-hazirlik` | — | dört alan |
| herhangi 001 isteği, 002 takası sürerken | 503 `maintenance` ("Şirket Bakımda") | — | bakım kapısının bugünkü iletisi |

## 12. CI listesine eklenecek
Yeni e2e YOK. Yeni sunucu testleri `test/devir-d4c3-*.test.mjs` desenle `npm test`e girer (ci.yml değişmez). `test/fixtures/d4c3-hiz-olcum.mjs` `.test.mjs` değil — koşulmaz.

## 13. Kılavuz metni önerisi (kılavuza YAZILMADI)
"Yıl Sonu Devri › Devri Yenile — İlk şirkette (001) yenileme bitince program yeniden başlatılır; düzeltilmiş açılışlar yeniden başlatmadan sonra görünür. Yeniden başlatmaya kadar ilk şirkette kayıt
girilemez. Program kendiliğinden yeniden başlamazsa kapatıp yeniden açın."

## 14. Commit'ler, dal ucu, kuru birleşimler

Yedek dalı `claude/ajan-252-d4c3` ucu: bu bölümün commit'i (`git ls-remote origin claude/ajan-252-d4c3`; bu bölümden önceki uç deb427e39). Taban fddd92c56 → uç: 23 commit + bu bölümün commit'i (kod / test 7, kanıt 12, rapor / belge 4):

```
bcdc71bf3 tasarım notu · 6b82b6ea0 İş 1 (001 Devri Yenile + durum yanıtı) · 042492b76 İş 2 (B5 + K1)
fbf4e1abc Kanıt İş 1 + 2 · 0202df881 İş 4 (G1 kodu + G1–G9 testleri) · a5e27b747 Kanıt İş 4
74d71a05e İş 5 (b) yarış · a7a33abb9 İş 5 (a) v2.5.1 zinciri · c868bda75 Kanıt İş 5 (a)
66dd60d86 rapor 0–4, 8–13 + K1 ertesi gün + hız betiği · 09b61733c hız betiği 002 hazırlık / A/B kipi
6597465b6 Kanıt hız · 1d316d43e rapor §7 · 6f37ad5f6 Kanıt mutantlar · c295b1b8a Kanıt B5 + K1 ertesi gün
d403a9002 rapor §5 · d9b7acbd2 / ecc04a1da / 3a14e6047 Kanıt komşular UTC p1–p3 · abd884d99 rapor komşu yaması + §15
dc8325765 / ec5478a16 / deb427e39 Kanıt komşular İstanbul p1–p3 (+ §6) · (bu commit) rapor §14
```

Kuru birleşimler (`git merge-tree --write-tree HEAD <hedef>`, 05.12 ~09:30 UTC, bu bölümden önceki uç deb427e39):

| Hedef | Uç | Sonuç |
|---|---|---|
| çalışma dalı `claude/epic-thompson-w0lc2l` | f0aac14b9 | ÇAKIŞMASIZ (ağaç e6b50261e) |
| D5 TUR 2 yedek dalı `claude/ajan-252-d5t2` | af59f2d39 | ÇAKIŞMASIZ (ağaç d817f1ff2) |

Not: taban fddd92c56 çalışma dalının atası DEĞİL (sınama birleşimi; ortak ata 35c7f3236). Ortak atadan çalışma dalı ucuna kadarki 9 commit YALNIZ belge (`git diff --stat 35c7f3236 f0aac14b9 -- . ':!docs' ':!CLAUDE.md'` boş) → bu dalın kodu çalışma dalının kodunda sınandığı tabanla aynı zemine oturur; birleşimde taban birleşiminin (t252-* uçları) çalışma dalına girmiş olması gerekir (ana oturumun sırası). §6'daki iki komşu test yaması birleşimde uygulanır.

## 15. Ana oturum için yeniden koşu komutları

Her komut kod kökünde (yeni: dal ucu; taban: `git worktree add --detach <kopya> t252-d4c3-taban` + yeni testler ve `test/fixtures/d4c3-*.mjs` kopyalanır — ders 23 / 51). İki TZ: `TZ=UTC` ve `TZ=Europe/Istanbul`.

```
# yeni testler (kırmızı / yeşil)
TZ=<tz> HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos d4c3-<taban|yeni>-<ad>-<tz> -- node --test \
  test/devir-d4c3-001-yenile.test.mjs test/devir-d4c3-001-yenile-kesinti.test.mjs        # <ad>=001  (taban 2/18, yeni 18/18)
  test/devir-d4c3-b5.test.mjs                                                              # <ad>=b5k1 (taban 0/2, yeni 2/2)
  test/devir-d4c3-g.test.mjs                                                               # <ad>=g    (taban 5/6 — G1, yeni 6/6)
  test/devir-d4c3-yaris.test.mjs                                                           # <ad>=yaris (taban 0/1, yeni 1/1)
  test/devir-d4c3-v251.test.mjs                                                            # <ad>=v251 (taban 3/4, yeni 4/4)
# komşular (315 dosya; liste docs/kanit/2026-12-05/d4c3-komsu-*-liste.txt, üç parça, --test-concurrency=1)
node --test --test-concurrency=1 $(cat docs/kanit/2026-12-05/d4c3-komsu-<tz>-p<n>-liste.txt)
# hız (ölçüm kilidi ÖZEL; taze kopya; OLCUM_PAROLA ortamdan — depoya yazılmaz)
node test/devir-hiz-hazirlik.mjs <kopya>/data 2026-12-31 2027-01-10                       # 001 hazırlığı
node test/fixtures/d4c3-hiz-olcum.mjs <kök> <kopya> 2026-12-31 2027-01-10 002 hazirla      # 002 hazırlığı
flock -x -w 3600 <not defteri>/olcum.lock node test/fixtures/d4c3-hiz-olcum.mjs <kök> <TAZE kopya> 2026-12-31 2027-01-10 <001|002> 5
OLCUM_YALNIZ_DEVIRSIZ=1 … <002> 15                                                          # devirsiz A/B (sıra yeni → taban → yeni → taban)
```
Mutantlar: tanımlar `docs/kanit/2026-12-05/d4c3-mutant-tanim.py.txt` (`python3 -I <dosya> <kopya kökü> <ad>` uygular, `… geri <ad>` geri alır; ayrı kopyada).
