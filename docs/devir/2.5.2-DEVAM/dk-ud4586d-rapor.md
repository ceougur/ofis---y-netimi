# dk-ud4586d — 'kilit değişince kart' düzeltmesinin (S-UD4586-3 = A) TEK dar kontrolü — RAPOR

Fark: e8f58a955..4a40408b3 (program: server/app.mjs, server/routes/invoices.mjs, server/routes/ledger.mjs; testler: test/ud4586d-kilit-degisimi-252.test.mjs, test/ud4586b-iade-kart-252.test.mjs).

SÜREN KOŞU: yok (son rapor; bütün sonda koşuları bitti).

## SONUÇ (üç cümle)

İKİ ORTA bulgu var, ikisi de GERİLEME ve aynı kökten: kilit kalkarken kesilen taksitler hiçbir yere yazılmıyor, bu yüzden kilit yeniden konunca (BULGU 1) ya da işaretli iade iptal edilince (BULGU 2) kart geri büyürken tutar eski vadelere değil SON taksite yığılıyor. Sonuçta Gecikmiş Borç ve Alacak Yaşlandırma 300 TL eksik çıkıyor; bu hâl kalıcı (yeniden açılış düzeltmiyor) ve başka borcu olmayan sade bir carinin tek taksitli faturasında da görülüyor (c2ikinci). e8f58a955'te ve v2.5.1'de bu fark yok. Bakiye, fatura açığı, kart toplamı / kalanı, kapsam (öbür kartlar, Mevcut Borç kartı), 2.5.1 verisi ve G34'ün 409 plan-paid reddi doğru çıktı (v2.5.1'in gerçek koduyla ölçüldü); YÜKSEK bulgu yok.

## BULGU 1 — ORTA (para sayısı: Gecikmiş Borç, Alacak Yaşlandırma) — GERİLEME (e8f58a955'te yok, v2.5.1'de yok)

Kilit kaldırılıp (ya da faturanın gününden önceye geri alınıp) aynı güne YENİDEN konunca kart "kilitteki hâline" DÖNMÜYOR: toplamı ve açığı aynı,
ama kilit kalkarken kesilen taksitler geri büyürken ESKİ vadelerine değil SON taksite yığılıyor → açık taksit daha geç vadeye kayıyor → Gecikmiş Borç
ve Alacak Yaşlandırma dilimleri kilitli hâlden FARKLI (BM-SORU-38 (4) 'kart kilitteki hâline döner (bugünkü kilitli sayılar)' ve testin kendi
'DEĞİŞMEZ İDDİA'sı — gecikmiş kilitli hâldekiyle AYNI — bozuluyor).

Betik: docs/kanit/2026-12-11/dk-ud4586d/sonda.mjs, kurgu K2n (ve K2n2 — iki adım 30.11 → 31.12). Veri: D 01.11.2026 1.000; F 01.12.2026 900 = 3 × 300
(01.02 / 01.03 / 01.04.2027); kart tahsilatı YOK; kilit 31.12.2026; 10.01.2027 F'ye 1 adet iade (300, işaretli); bugün 15.03.2027 (sahte saat).
Komut: `ROOT=<kod> NOW=2027-03-15T10:00:00+03:00 TZ=<UTC|Europe/Istanbul> node sonda.mjs K2n` — ham çıktı s1-*.jsonl (iki TZ aynı).

| kod | adım | kart taksitleri (veri tabanı) | açık taksit | F | D | bakiye | gecikmiş | yaşlandırma (gecikmiş dilimler / toplam gecikmiş) |
|---|---|---|---|---|---|---|---|---|
| 4a40408b3 | kilitli | 01.02:300 01.03:300 01.04:300 | 01.03:300 01.04:300 | 600 | 1.000 | 1.600 | **1.300** | 300 + 1.000 = 1.300 |
| 4a40408b3 | kilit kaldır | 01.03:300 01.04:300 | 01.03:300 01.04:300 | 600 | 1.000 | 1.600 | 1.300 | 1.300 |
| 4a40408b3 | yeniden 31.12 | 01.03:300 **01.04:600** | **01.04:600** | 600 | 1.000 | 1.600 | **1.000** | **1.000** (300 gecikmişten çıktı) |
| 4a40408b3 | yeniden açılış | aynı | 01.04:600 | 600 | 1.000 | 1.600 | 1.000 | 1.000 |
| e8f58a955 | yeniden 31.12 | 01.02:300 01.03:300 01.04:300 | 01.03:300 01.04:300 | 600 | 1.000 | 1.600 | 1.300 | — |
| v2.5.1 | her adım | 01.03:300 01.04:300 | 01.03:300 01.04:300 | 600 | 1.000 | 1.600 | 1.300 | — |

Kilitli hâlde ve 2.5.1'de 01.03 taksiti (300) 15.03'te GECİKMİŞ; kaldır → yeniden koy döngüsünden sonra açık 300 01.04'e kaydı, Gecikmiş Borç 1.300 → 1.000,
yaşlandırma 300 TL'yi gecikmiş dilimden çıkarıyor. Bakiye, F açığı, D doğru. Kalıcı: yeniden açılışta da aynı (açılış onarımı toplamı doğru bulduğu için dokunmuyor).
İki yol (BM-SORU-38 (4)'ün (i) ve (ii)) bu veride AYNI doğru sayıyı (1.300) verir; program ikisinden de farklı.

Kök neden: routes/invoices.mjs relockOwnCards → ownCard (~2464): kilit kalkınca shrinkPlan kartı 'due' sırasıyla keser (01.02 taksiti silinir), kesilen
taksitler HİÇBİR yere yazılmaz (iade yazımındaki ownCutItems günlüğü yok — `log` verilmiyor); kilit yeniden konunca growForInvoice (routes/plans.mjs ~1942)
`items` olmadan çağrılır → büyümenin tamamı SON taksite eklenir (01.04: 300 → 600). İade kuralı (kilitliyken iade en eski açık taksiti kapatır) bu kez 01.03'ü
kapatıyor; açık kalan 300'ün vadesi 01.03 değil 01.04.
Aynı mekanizmanın ikinci yolu BULGU 2'de (kilit kalkmışken iadenin İPTALİ).

Testin dişi (ders 59): test/ud4586d (e) bu yanlış yolu AYIRT ETMİYOR — verideki 10.12 kart tahsilatı 01.02'yi kapattığı için hem doğru hem yanlış kodda açık
taksit 01.04'te kalıyor (K2: '2027-04-01:30000' iki yolda aynı; B2 tamamen ödenmiş). Taksit vadelerini (veri tabanı dağılımı) ya da vadesi geçmiş taksitli bir
'bugün' iddia etmiyor.

En küçük düzeltme önerisi: relockOwnCards'ta küçültme kesilen taksitleri günlüğe alsın (ownCard'ın `log`'u — S238 = A düzeni) ve bu günlük kalıcı yazılsın
(ör. işaretli iadenin ödeme alanında ayrı bir alan); kilit yeniden konunca büyüme `restore` ile AYNI taksitlere geri yazılsın (iade iptalindeki 'aynı
taksitlere geri' yolu). Ya da (ii) yolu (kilit kalkınca kural o iade için kalıcı kalkar — BM-SORU-38 (4)'te tanımlı). Para / kapama kuralı GEREKMEZ
(beklenen sayı kilitli hâlin ve v2.5.1'in kendi sayısı); sınıf S-BITIS-1 = A ölçüsüyle (2) — FREN SORUSU ana oturumda.

EK KANIT (sonda3.mjs, kurgu c2ikinci; ham s3-yeni-utc / s3-yeni-ist / s3-eski-utc / s3-v251-utc.jsonl). Başka borç YOK: F 01.12.2026 900 = 3 × 300 (01.02 / 01.03 / 01.04), kilit 31.12,
05.01.2027 ikinci taksitli fatura F2 600 = 2 × 300 (01.03 / 01.04, kilidin dışında), 10.01 F'ye 1 adet iade (işaretli); bugün 15.03.2027; adımlar kaldır → 31.12 → 30.11 → yeniden açılış.

| kod | adım | F kartı (veri tabanı) | F açık taksit | F2 kartı | gecikmiş |
|---|---|---|---|---|---|
| 4a40408b3 (UTC = IST) | kilitli | 01.02 / 01.03 / 01.04 × 300 [900, 300, 600] | 01.03:300 01.04:300 | değişmez | **600** |
| 4a40408b3 | kaldır | 01.03:300 01.04:300 [600, 0, 600] | aynı | değişmez | 600 |
| 4a40408b3 | yeniden 31.12 | 01.03:300 **01.04:600** [900, 300, 600] | **01.04:600** | değişmez | **300** |
| 4a40408b3 | 30.11 (fatura kilit dışında → 2.5.1 hâli beklenir) | **01.04:600** [600, 0, 600] | **01.04:600** | değişmez | **300** |
| 4a40408b3 | yeniden açılış | 01.04:600 | 01.04:600 | değişmez | 300 |
| e8f58a955 | her adım | 3 × 300 [900, 300, 600] | 01.03:300 01.04:300 | — | 600 |
| v2.5.1 | her adım | 01.03:300 01.04:300 [600, 0, 600] | 01.03:300 01.04:300 | — | 600 |

Bu kanıt üç şey gösteriyor. (1) Hata başka borç olmadan da çıkıyor. (2) Bir kaldır → koy döngüsünden sonra kilitsiz hâl de artık 2.5.1 hâli değil: 30.11'de 01.03:300 01.04:300 yerine 01.04:600 (shrink bu kez en erken taksiti, yani gerçek 01.03 açığını kesiyor). (3) Kapsam doğru: F2'nin kartı hiçbir adımda değişmiyor.

## BULGU 2 — ORTA (Gecikmiş Borç, Alacak Yaşlandırma) — GERİLEME (e8f58a955'te ve v2.5.1'de yok) — BULGU 1 ile AYNI KÖK

Kilit kaldırıldıktan sonra kilit altında yazılmış (işaretli) iade İPTAL edilince kart iadesiz faturanın takvimine DÖNMÜYOR: kilit kalkarken silinen
01.02 taksiti geri gelmiyor, 300 TL 01.04'e ekleniyor. Bu durum iade iptal edildiği için KALICI (kart artık relock adayı değil; yeniden kilit ve yeniden
açılış düzeltmiyor — b3iptalKilit).

Betik: docs/kanit/2026-12-11/dk-ud4586d/sonda2.mjs, kurgular b1iptal / b1taban / b3iptalKilit (aynı veri: D 1.000, F 900 = 3 × 300, tahsilat yok, kilit 31.12,
10.01 iade 1 adet; bugün 15.03.2027). Ham çıktı: s2-yeni-utc.jsonl, s2-yeni-ist.jsonl (iki TZ aynı), s2-eski-utc.jsonl, s2-v251-utc.jsonl.

| kod | adım | kart taksitleri | açık taksit | F | bakiye | gecikmiş | yaşlandırma (gecikmiş dilimler) |
|---|---|---|---|---|---|---|---|
| taban (iade yok, 4a40408b3) | — | 01.02 / 01.03 / 01.04 × 300 | üçü | 900 | 1.900 | **1.600** | vadesi gelmemiş 300 / 0–30: 300 / 31–60: 300 / 90+: 1.000 — gecikmiş 1.600 |
| 4a40408b3 | kaldır → iade iptal | 01.03:300 **01.04:600** | 01.03:300 01.04:600 | 900 | 1.900 | **1.300** | vadesi gelmemiş 600 / 0–30: 300 / 31–60: 0 / 90+: 1.000 — gecikmiş 1.300 |
| 4a40408b3 | + yeniden 31.12, yeniden açılış | aynı | aynı | 900 | 1.900 | 1.300 | aynı |
| e8f58a955 | kaldır → iade iptal | 01.02 / 01.03 / 01.04 × 300 | üçü | 900 | 1.900 | 1.600 | — |
| v2.5.1 | kaldır → iade iptal | 01.02 / 01.03 / 01.04 × 300 (ownCutItems'tan geri) | üçü | 900 | 1.900 | 1.600 | — |

Kök neden: BULGU 1 ile aynı — relockOwnCards'ın küçültmesi kesilen taksitleri günlüğe yazmıyor; iade iptali (routes/invoices.mjs ~2777–2783) kartı iadenin
ownCutItems'ına göre geri büyütür, işaretli iadede bu alan BOŞ (kilitliyken kesim olmadı) → growForInvoice büyümeyi son taksite koyar. 2.5.1'de iade kartı
yazılırken kesip ownCutItems'a yazdığı için iptal aynı taksitlere döner.
En küçük düzeltme: BULGU 1 ile aynı tek değişiklik (kilit kalkınca kesilen taksitler kalıcı günlüğe — iade iptali ve yeniden kilit o günlükten 'aynı taksitlere
geri' büyür). Para / kapama kuralı GEREKMEZ (beklenen = iadesiz faturanın kendi takvimi, v2.5.1 ve e8f58a955 aynı).

## BULGULARIN ORTAK NOTU (sınıf, fren, soru)

- Sınıf S-BITIS-1 = A ölçüsüyle ORTA: yanlış para sayısı (Gecikmiş Borç, Alacak Yaşlandırma; Ödeme Hatırlatma da aynı vadeyi okuduğu için büyük olasılıkla etkilenir ama ÖLÇÜLMEDİ). Bakiye, Ana Defter ve fatura açığı doğru.
- Yeni para kuralı GEREKMİYOR, bu yüzden KULLANICIYA SORULMALI değil. Beklenen sayıların kaynağı şunlar: aynı verinin kilitli hâli (BM-SORU-38 (4) "kart kilitteki hâline döner"), v2.5.1'in gerçek kodu, e8f58a955 ve iadesiz faturanın kendi takvimi.
- FREN: bu farkın dar kontrolü bir gerileme buldu. Ders 46 / 53 (c) gereği aynı aileden üst üste ikinci gerileme mi, ona ana oturum karar verir.
- Önerilen en küçük düzeltme, iki bulgu için TEK değişiklik:
  - relockOwnCards'ın küçültmesi kesilen taksitleri kalıcı olarak yazar (işaretli iadenin ödeme alanında, ownCutItems düzeniyle).
  - Kilit yeniden konunca ve iade iptal edilince büyüme `restore` ile aynı taksitlere döner.
  - İkinci kilitsiz adımdaki küçültme, kesileni bu günlükten okur.
  - Kalıcı testin verisi ayırt edici olmalı: tahsilatsız, "bugün" vadesi geçmiş bir taksitten sonra, taksit DAĞILIMI ve Gecikmiş Borç iddia edilir (K2n / c2ikinci / b1iptal).

## DEĞERLENDİRMELER

- **BM-SORU-38 (kilit kalkınca / geri alınınca kart 2.5.1 gibi) — TUTUYOR, ilk adımda.**
  - B2 kilitsiz 300 / 300 / 0, gecikmiş 700; K2 kilitsiz 600 / 300 / 300, gecikmiş 1.000 (s1 / s2 / s4; UTC ve IST).
  - Bir kaldır → koy döngüsünden SONRAKİ kilitsiz adımda TUTMUYOR (c2ikinci 30.11 satırı: 01.04:600, 2.5.1'de 01.03:300 01.04:300). BULGU 1'in parçası.
- **BAŞ MİMAR KARARI (4) (yeniden kilitte kart kilitteki hâline döner) — TOPLAM / KALAN DÖNÜYOR, TAKSİT DAĞILIMI DÖNMÜYOR.**
  - Gecikmiş ve yaşlandırma kilitli hâlden farklı. Testin kendi "DEĞİŞMEZ İDDİA"sı genel olarak doğru değil; test verisinde rastlantıyla tutuyor.
  - B2'de (kart tamamen ödenmiş) fark yok (B2n). K2 tahsilatlıda fark yok, çünkü 10.12 tahsilatı 01.02'yi kapatıyor.
- **BM-UD4586D-G34 — DOĞRULANDI** (sonda4.mjs; ham s4-yeni / s4-eski / s4-v251-utc.jsonl). B2 verisi, NOW 15.01.2027, kilit "" ya da 30.11, sonra 12.01'de karta 100 TL tahsilat:
  - v2.5.1: kart 300 / 300 / 0, tahsilat **409 plan-paid**, F 0, D 700, gecikmiş 700.
  - 4a40408b3: aynı sayılar, aynı 409 plan-paid.
  - e8f58a955: kilit kalkınca kart 900 / 300 / 600 ve F 600 hayalet, D 100, gecikmiş 100. Tahsilat 200 KABUL edildi, ardından kart 400 / 400 / 0, D 600.
  - Eski beklenti (350 / 350 / 0, D 650) bu yüzden hayalete dayanıyordu ve değişiklik 2.5.1 ile aynı. Küçük not: testin başındaki yorum eski kodun yanıtını "201" yazıyor, ölçülen 200. Yalnız yorum, DÜŞÜK.
- **BM-UD4586D-DEVIR ("devir yolları kartı yeniden kurmaz, kod değişikliği gerekmez") — ÇÜRÜTÜLEMEDİ.** Yalnız kod okumasıyla bakıldı, koşulmadı:
  - Devirli dosyada kilidi K'nin altına indirmek assertUnlockAllowed → devirLockBlock ile 409 devir-base-lock alır.
  - Arşiv dosyası K'den sonraki belgeleri budar, bu yüzden işaretli iade kalmaz.
  - Devir sürecinin ledger rotası `invoices` almadan kurulur, dolayısıyla relock yok. postAll lockThrough yalnız arşiv tarafında kullanılıyor.
  - Şirket sıfırlama verisi silindikten sonra kilit koyar.
  - DENENMEDİ: devirli dosyada K'nin ÜSTÜNE kilit ilerletme / geri alma (K ≤ yeni kilit). Bu PUT yolundan geçer, relock çalışır ve BULGU 1 aynı mekanizmayla orada da beklenir.
- **TASARIM ve BEKLENEN SAYILAR**
  - "Yeni mekanizma yok, ownCard / repair yolu yeniden kullanılır" ilkesine uyulmuş.
  - Ama ownCard iade YAZILIRKEN kullanılan günlüğü (`log` → ownCutItems) relock'ta almıyor. Hata buradan doğuyor.
  - BEKLENEN SAYILAR (B2 300 / 300 / 0 – 700; K2 600 / 300 / 300 – 1.000; yeniden kilitte B2 900 / 900 / 0, K2 900 / 600 / 300) doğru ve programla tutuyor.
  - Ancak test verisi ders 59 ölçüsünde ayırt edici değil: yanlış "son taksite yığ" yolu bu sayıların hepsini geçer.

## NE ARA — (a)–(i)

- (a) setLock yazanları: `git grep -n "setLock(" -- server` ile denendi.
  - routes/ledger.mjs PUT (bağlı) ve ledger-vouchers postAll (onLockChanged ile bağlı; yalnız devir arşivi kullanıyor, orada `invoices` yok) var.
  - devir/apply.mjs'in dört çağrısı ve app.mjs şirket sıfırlama bağlı değil; gerekçe DEVIR maddesinde. Kod okuması, koşulmadı.
- (b) Kilit değişiminden sonra yazım (yol bağımsızlığı) — denendi (sonda2.mjs):
  - b2duzenle / b2kilitliDuzenle (iade düzenle 1 → 2 adet, ardından yeniden kilit): b2taban ile aynı (01.04:900, açık 300, gecikmiş 1.000).
  - b5ikinci (kilitsizken ikinci iade, sonra yeniden kilit): kart 01.04:600 [600, 300, 300], gecikmiş 1.000. Taze eşdeğeri yok, karşılaştırılmadı.
  - b1iptal → BULGU 2.
  - a2ileri (kilit 14.01'e ileri, kaldır, 14.01, yine 31.12): kuyrukla tutarlı, gecikmiş 1.000 değişmedi.
  - a1kilitliVade (taksitler kilitli dönemde: 01.11 / 01.12.2026): PUT 200; büyüme kilitli dönemdeki 01.12 taksitine yazılıyor (01.12:600; açık 01.12 300 ve gecikmiş 300 değişmedi). Kilitli dönemdeki plan satırı değişiyor ama para sayısı aynı, bu yüzden DÜŞÜK. Üç kilitli taksitte BULGU 1 aynı kökle yaşlandırmayı kaydırır; KOŞULMADI.
  - "Kilitsizken karta tahsilat → yeniden kilit" KOŞULMADI. Akıl yürütme: tahsilat en erkeni kapattığı için kilitli yolla aynı dağılım çıkar.
- (c) Kapsam — denendi (sonda3.mjs; c1kapsayan, c2ikinci):
  - Mevcut Borç kartı (coversBalance, S-KLDK-2) ve aynı carinin ikinci taksitli faturası F2 hiçbir kilit adımında değişmedi.
  - Bakiye ve öbür faturaların açığı her adımda aynı.
- (d) Açılış, yedek, 2.5.1 verisi:
  - d1v251 denendi: v2.5.1'in gerçek koduyla kilitliyken yazılmış iade (işaretsiz), bu ağaçta açıldı, kilit kaldır / 31.12 / 30.11 / 31.12. HİÇBİR sayı değişmedi (kart 600 / 0 / 600; gecikmiş 1.300; bakiye 1.600). S-KTA2-1 = B tutuyor.
  - Açılış onarımı: her kurgunun "yeniden açılış" satırında sayılar kapanıştakiyle aynı. Açılış BULGU 1 / 2'yi düzeltmiyor ama bozmuyor da.
  - Yedekten geri yükleme yalnız kod okumasıyla bakıldı: 001 geri yüklemesi yeniden başlatmada uygulanır ve açılış relock'u çalışır. KOŞULMADI.
- (e) Devirli dosya: KOŞULMADI, kod okuması (DEVIR maddesi).
- (f) Kesinti ve eşzamanlılık: KOŞULMADI, kod okuması.
  - PUT'ta relock, setLock ile aynı store.tx içinde. İç tx SAVEPOINT olduğu için relock hatası kilidi de geri alır.
  - Açılışta try/catch ve store.tx kullanılıyor; hata olursa kart dokunulmadan kalır ve açılış sürer.
  - PUT'un denetim kaydı tx'ten sonra yazılıyor. Kesinti tx ile kayıt arasına düşerse lockResolver'ın geçmiş zinciri bir değeri kaçırabilir; bunun para etkisi ölçülmedi. DOĞRULANMADI.
- (g) Ana Defter / KDV / Mizan / Kasa değişmez:
  - Kod okumasına göre relock yalnız plan_items / plans yazıyor (plans.mjs shrinkPlan / growForInvoice'ta yevmiye, fiş ya da kasa yazımı yok).
  - Sondalarda carinin bakiyesi her adımda aynı.
  - Mizan / KDV raporu ayrıca OKUNMADI.
- (h) e8f58a955'te kırmızı (nedeni ile) ana oturumun işi, koşulmadı.
  - Ders 59: ud4586d testinin verisi BULGU 1 / 2'nin yanlış yolunu ayırt etmiyor (yukarıda). e8f58a955 testleri kırmızı gösterir ama "son taksite yığan" yanlış düzeltmeyi de yeşil geçirir.
  - G34 için s4 ölçümü, eski kodun hayaletle 200 verdiğini doğruladı.
- (i) Ana oturum koşuları (tam test, e2e, mutabakat, hız) yeniden KOŞULMADI (görev gereği).

## DOĞRULANMADI
- Ödeme Hatırlatma listesinin BULGU 1 / 2'den etkilenmesi (aynı vade okunduğu için beklenir; ölçülmedi).
- Açılış relock'unun büyük veride süresi: her açılışta bütün işaretli iadeler için ownTarget / coverState hesaplanıyor. Hız ölçümü ana oturumun işi (ders 53).
- PUT denetim kaydının tx dışında yazılmasının kesintideki etkisi.

## DENENMEYEN
- Devirli dosyada K'nin üstünde kilit değişimi.
- Yedekten geri yükleme ve açılış relock'u uçtan uca.
- Kesinti / eşzamanlı iki kilit isteği.
- Mizan / KDV raporu okuması.
- Kilitsizken karta tahsilat sonrası yeniden kilit.
- Ekran (arayüz) yürüyüşü.

## SONRAKİ SÜRÜME (2.5.3) — DÜŞÜK
- a1kilitliVade: yeniden kilitte büyüme kilitli dönemdeki taksite yazılıyor (para sayısı aynı).
- Açılış relock'unun denetim / plan notu "Dönem Kilidi değişti" yazıyor; kilit değişmeden açılışta yazılan onarım için yanıltıcı.
- Test yorumundaki "201" (ölçülen 200).
- Açılış relock'unun her açılışta bütün adayları taraması (hız, ölçülmedi).

## OKUNAN DOSYALAR (bağımsızlık denetimi için)
- Görev metni ve proje kuralları: CLAUDE.md, docs/devir/2.5.2-DEVAM/dk-ud4586d-istem.txt, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md (§3).
- Fark: `git diff e8f58a955..4a40408b3 -- . ':!docs'`.
- Program dosyaları:
  - server/routes/invoices.mjs (~2370–2650, ~2777–2783);
  - server/lib/obligation-queue.mjs;
  - server/lib/obligation-input.mjs (~130–190);
  - server/lib/ledger-vouchers.mjs (~420–455);
  - server/routes/ledger.mjs (~800–880);
  - server/lib/period.mjs (setLock);
  - server/routes/plans.mjs (~708–840, ~1210–1235, ~1942–1985);
  - server/lib/devir/apply.mjs (~285–335);
  - server/routes/admin.mjs (~361–420);
  - server/lib/db.mjs (tx satırları).
- Testler: test/ud4586d-kilit-degisimi-252.test.mjs (tamamı), test/ud4586b-iade-kart-252.test.mjs (~1–30, ~220–265, ~440), test/guvenilirlik/surumler.mjs (~13–86), test dosyalarında /cancel ve /edit grep satırları.
- Kendi dosyalarım: docs/kanit/2026-12-11/dk-ud4586d/ ve bu rapor.
- /root/destek-ortam altında yalnız dosya listesi, yuk-kilit.sh ve kendi klasörüm.
- Okunmayanlar: yasak listesindeki dosyalar (ud4586* görev / tasarım / rapor metinleri, öbür dk-* dosyaları, KAYIT, iş listesi D'nin ilgili satırları, öbür ajan dalları).

## YEDEK DALI
`git ls-remote origin claude/ajan-252-dk-ud4586d` → f573d431da27df10f23070620d397fa1f4f37728 (son rapor commit'i; bu satırı ekleyen commit bunun üstünde).
