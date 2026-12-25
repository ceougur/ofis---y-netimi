# 2.5.5 ORTAK ZEMİN — iş emri (ANA OTURUM yazar; paketler bunun üstüne kurulur)

Neden ayrı: altı madde birden çok paketin dayanağıdır; tek elden, tek adayda girer, sonra ajanlar açılır. Hiçbiri tek başına kullanıcının gördüğü bir sayıyı değiştirmez (yalnız iki hesap adı değişir).
Aşağıdaki adlar SABİTTİR: paketlerin iş emirleri bu adlara dayanır.

## Z1. Göç 69 — TEK adım (`server/lib/migrations.mjs`)
| Tablo | Sütun | Tür / varsayılan | Eski veride | Kullanan |
|---|---|---|---|---|
| account_entries | `gl_reason` | TEXT NOT NULL DEFAULT '' (+ dizin: yalnız dolu satırlar) | '' = bugünkü defter | go |
| account_entries | `expense_open_minor` | INTEGER NOT NULL DEFAULT -1 | −1 = Gider Ödemesi değil | go |
| accounts | `expense_default` | TEXT NOT NULL DEFAULT '' | '' = varsayılan kapalı | go |
| invoices | `cancel_date` | TEXT NOT NULL DEFAULT '' | '' = eski iptal ya da iptal değil; deftere girmez | fatura |
| account_entries | `vat_minor` | INTEGER NOT NULL DEFAULT 0 | 0 | fatura |
| account_entries | `vat_detail` | TEXT NOT NULL DEFAULT '' (JSON dizi) | '' | fatura |
| `devir_history` (YENİ tablo) | `account_id`, `year`, `run_id`, `data` (JSON), `created_at`; anahtar (account_id, year) | hepsi TEXT NOT NULL | satır yok | para |
Göç hiçbir satırı DOLDURMAZ; defter kuralının sürüm numarası YÜKSELMEZ (hiçbir pakette). `devir_history` üç sınıf listesine de girer (planın tablo sınıfı, uygulayıcının kuralı, Devri Geri Al'ın sayımı): eski yılın kaydı, sıradan devirde
yeni dosyaya TAŞINMAZ — ne yazılacağına `para-1` karar verir (zeminde boş kalır).
Testler: şema kapısı (`sema-kapisi-bs7`), geri yükleme, `devir-d4b1-sinif`, zincirleme göç (v2.0.x → 69), v2.5.3 ve v2.5.4'ün gerçek koduyla üretilmiş dosya açılır ve hiçbir sayı değişmez.

## Z2. Devri Yenile'nin kapısı (`server/routes/devir.mjs`, yenile yolu)
Kaynağın KOPYASI, taban denetiminden önce programın göçüyle güncel şemaya çıkarılır (düzen: arşivin iki aşamalı göçü); asıl yedek dosyası DEĞİŞMEZ, özeti aynı kalır. SINIR (baş mimar kararı): yalnız şema ≥ 68 (2.5.3 ve sonrası);
2.5.2 ve öncesinin devri bugünkü 'Devir Kaynağı Eski Sürümde' cümlesiyle durur (en küçük çözüm; o sürümle devretmiş kurulum bilinmiyor; kalıcı test ve cümle değişmez).
Kabul: v2.5.4'ün gerçek koduyla devredilmiş dosyada (2.5.3 ve öncesiyle hiç devir yapılmadı — kullanıcı 23.12.2026; kapı onu da açar ama sınanması gerekmez) Yenile → oturum → Bitir tamamlanır, bakiye / Gecikmiş / kart kalanları devredilmemiş ikizle aynı; Vazgeç ve yarıda kesilme kaynağı değiştirmez; kopya için disk yetmezse açık cümle.

## Z3. Hesap planı (`server/lib/general-ledger.mjs`; S-MMI-3 = A)
600 → "Yurt İçi Satışlar" · 602 → "Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)" · YENİ 611 → "Satış İskontoları" (gider, bölüm B; Gelir Tablosu'nda Satış İndirimleri). Yalnız ad ve tanım; deftere yazan yol yok (go yazar).
2.4.9 kuralının dondurulmuş kopyası DEĞİŞMEZ. Beklentisi değişen testler: adı tutan mizan / yevmiye testleri (yalnız ad).

## Z4. Ç6-ÖN'ün taşınması
Dal `claude/ajan-252-c6on` (575ebee66; tabanı 04cd95816). Yeni koda birleşim: `server/lib/financial-statements.mjs` temiz; iki çakışma `muhasebe-surucu/gerileme.py` (adayın satırları + dalın tek ATLA satırı) ve `siniflama.json` (adayın 168 satırı + dalın 7 `C6ON` satırı;
dalın 4 `U-KLDK2` / `U-K31` satırı GERİ GELMEZ); `c6on-oneri-c6h-tek-okuma.patch` uygulanır; `c6on-bulgu1` başlığındaki "yalnız 2.5.1 verisi" cümlesi düzeltilir. Ana oturum sayıları KENDİSİ koşar (dal 2.5.2'de koşulmamıştı).
Hız: 'kilit 31.12 + düzeltme fişi 01.01' verisinde Gelir Tablosu'nun ilk açılışı 100 bin satırda ölçülür; bütçe ≤ 5 sn; aşarsa kalan, fiş ve kapsam anahtarıyla saklanır.

## Z5. Gider çiftinin borç sırasındaki yeri (`server/lib/obligation-input.mjs`)
Yeni modül `server/lib/expense-pairs.mjs`: `export const withoutExpensePairs = lines => lines;` (zeminde BOŞ gövde: aynı diziyi döndürür). İki çağrı: toplu girdinin (`batchSettleInput`) ve tek cari girdisinin (`accountSettleInput`) döndürdüğü `lines`.
Gövdeyi `go-sunucu` yazar; `obligation-input.mjs`'e bir daha girmez. Kabul: bütün borç sırası testleri aynı, 100 binde süre farkı ölçülemez.

## Z6. Windows test işinin bölünmesi (`.github/workflows/ci.yml`; `tools/kanit.mjs`)
Neden: 2.5.4'te Windows test işi ~205–218 dk; 2.5.5'in testleri 240'ı geçirir. Test dosyaları iki eşit SÜRELİ gruba ayrılır (dosya adına göre sabit liste değil, sıralı dağıtım); her platformda iki iş; kapı iki parçanın toplamını ister:
dosya sayısı = depodaki dosya sayısı, Linux toplamı = Windows toplamı, atlanan 0. Kapı GEVŞETİLMEZ. Denetim: `ci-kapi-listesi`, `kanit-araci` testleri + bir dosyayı bilerek listeden düşüren deneme kapıyı kırmızı yapar.

## Z7. Test düzeni (program değişmez; yalnız (4) ölçülür)
2.5.4'ün yerel kapısında dört test, program doğruyken kırmızı oldu; dördünün de nedeni zorla üretildi ya da çıktıdan okundu (2.5.4 D BM-254-KILIT-YARISI, -ODAK-YARISI, -KAPI-CAKISMASI, -DEVIRSIZ-BEKLENTI).
(1) `test/e2e/senaryo-kilit-bekleme-254.mjs`: kesinti düğmeye basılmadan ÖNCE kurulur (hazır fark: ana yedek `yedek-ana/254-uc/kilit-bekleme-sira.fark`).
(2) `test/e2e/senaryo-210.mjs`: arama kutusunun rengi, kutu odakta DEĞİLKEN ve geçişi bitmişken aynı anda okunur (hazır fark: `yedek-ana/254-uc/senaryo-210-odak.fark`). Aynı ölçümü yapan başka senaryo var mı, `getComputedStyle` + `blur()` taramasıyla bakılır (ders 10).
(3) `test/guncelleme-hazir.test.mjs` (f): açılış satırı yerine HAZIR olan sürümler sayılır; kapı çakışmasıyla (EADDRINUSE) kapanıp yeni kapıyla açılan aynı sürüm tek sayılır. Diş: 9.0.0'dan önce başka sürüm açılırsa kırmızı. Zorla: programın seçtiği iç kapıyı bir kez başka süreç tutar.
(4) ÖLÇÜLÜR: aynı çakışma bir güncellemenin DENEME açılışına rastlarsa (koddan okundu: `server/supervisor.mjs` deneme açılışında yeniden başlatmıyor, sürüm geri alınıyor; zorla üretilmedi). Üretilirse düzeltme: EADDRINUSE ile kapanan deneme süreci BİR kez yeni kapıyla açılır; başka her kapanış bugünkü gibi geri alır.
(5) GitHub'ın ekran testleri Playwright 1.56.0 ile Chromium 141'de koşuyor, müşteriler 158 kuşağında; e-Belge önizlemesinin açılmadığını bu yüzden GitHub göremedi. Playwright, müşterilerin tarayıcı kuşağını kuran sürüme çıkar (package.json, package-lock.json; ci.yml'deki ubuntu-24.04 sabiti gözden geçirilir).
ANCAK `onizle` birleştikten SONRA ve onunla aynı gönderimde: yoksa `senaryo-entegrator-240` GitHub'da kırmızı olur. İlk koşuda bütün ekran adımlarının adı ve sayısı öncekiyle karşılaştırılır.
(6) `test/e2e/senaryo-d5t2-devirsiz.mjs`: Yönetim › Yıl Sonu Devri sayfasında `/api/admin/devir/geri-al/sonuc` okumasına izin verilir, başka sayfada verilmez (hazır fark: `yedek-ana/254-uc/devirsiz-istek.fark`; son kodda 23 / 23).
(7) Muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/program.mjs`): 'otomatik' sütunu elle ekstre listesinden değil OTOMATİK hatırlatmanın kendi seçiminden okunur (bugün şüpheli cari yanlışlıkla 'otomatik' görünüyor: s42, s74, s75); devrin 0,00 TL'lik kalem satırı (S-MSUX-1 = A; ekranda gizli) açık kalem ve ekstre karşılaştırmasına girmez (s50, s204a). Sürücü sınıf sınıf 2.5.4'ün çıktısıyla karşılaştırılır; mb-1 birleşmeden önce biter.

## SIRA VE KAPI
Z1 → Z2 → Z3 → Z5 → Z4 → Z6 → Z7 (1)–(4), (6), (7) (Z7 (5) `onizle`den sonra); her biri kendi testiyle ayrı commit. Sonunda BİR tam `npm test` (yeni göç = ortak katman, ders 41) + sekiz kâhin adımı → yeni bağımsız göz (yalnız bu fark) → etiket `t255-zemin` → ajanlar açılır.
`kucuk-e`, `kucuk-o`, `go-ekran`, `tablo-m`nin iskeleti ve `kapi` zemini beklemez (`t255-taban`dan başlar); öbürleri `t255-zemin`den.
