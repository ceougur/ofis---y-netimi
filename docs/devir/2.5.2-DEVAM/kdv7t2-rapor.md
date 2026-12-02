# KDV-7 TUR 2 (2.5.2) — S-KDV7-1 = B: rapor

SONUÇ: kod tek koşul (tax.mjs); bütün koşular yeşil, taban kırmızıları beklenen nedenle; mutant 7 / 7 öldü; KULLANICIYA SORULMALI yok; hız ana oturumda.

Taban `t252-kdv7t2-taban` (ca796460 = KDV-7 ucu; `git log --oneline -1` ile doğrulandı). Yedek dalı `claude/ajan-252-kdv7t2`. Tasarım notu `docs/devir/2.5.2-DEVAM/kdv7t2-tasarim.md`
(İş 0, koddan önce — 2ed5e3cc1). Ortam (son okuma): yük 3,8–6,9 / 4 çekirdek (öbür ajanlar da koşuyor; her parçadan önce yük < 4'e tek seferlik beklendi), bellek kullanılabilir 5 GB,
disk boş 13 GB.

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra; Raporlar → Tüm Raporlar → KDV Özeti)
Tek kural (S-KDV7-1 = B): atlanan (kayıtsız) ay, kendisinden SONRA etkin mahsup fişi varsa KDV Özeti'nde hiç sonuç almaz; azalış onu düşen fişin ayında, fiş düşmediyse son fişten
sonraki ilk ayda (o ayın KDV Mahsup Fişi ön izlemesiyle aynı) görünür. Ön izleme, KDV Mahsup Fişi (oluştur / Ters Kaydet), defter, mizan, şema, yedek, istemci, rapor metinleri
(`report-center.mjs`) DEĞİŞMEDİ. Veri (KDV %20, bugün 03.09.2026): 391 Ocak 2.000 · Şubat 1.000 · Mart 400 · Nisan 500 · Mayıs 300 · Haziran 200 · Ağustos 200; 191 Ocak 1.000 ·
Şubat 500 · Mart 200 · Haziran 100; Ocak–Haziran mahsuplu (1.000 / 500 / 200 / 500 / 300 / 100); Temmuz KAYITSIZ.

| # | Vaka | Önce (taban = KDV-7 ucu) | Sonra (B) |
|---|---|---|---|
| V3 | Ağustos fişi (200) kesildi, SONRA Şubat alışı İptal Et (−500) | Temmuz 0 / **500** / 0 + satır 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 500; Ağustos 200 + 'Zincirle Uyuşmayan Mahsup Fişi' + 'Mahsup Edilmemiş Ay: Temmuz'; Eylül 0 / 0 / 0 (ön izleme 500); Temmuz–Ağustos 700 | Temmuz **0 / 0 / 0**; Ağustos 200 = fiş, not yok; Eylül 0 / **500** / 0 = Eylül ön izlemesi + satır 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 500; Temmuz–Ağustos **200**; Temmuz–Eylül 700 |
| V6 | Şubat'ta iki alış; −500 Ağustos fişinden ÖNCE (fiş 700), −200 SONRA | Temmuz **700**; Ağustos 200 + uyuşmazlık notu; Eylül 0 (ön izleme 200); Temmuz–Ağustos 900 | Temmuz 0; Ağustos **700** = fiş (satır 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)' 500 — DÜŞÜK (2) adı); Eylül **200** = ön izleme; Temmuz–Ağustos 700 |
| A2 | iki ardışık kayıtsız ay (Mart, Nisan), Mayıs fişi 200, SONRA Şubat alışı iptal | Mart **500** + Mayıs uyuşmazlık; Haziran 0 (ön izleme 500) | Mart 0, Nisan 0, Mayıs 200 = fiş; Haziran **500** = ön izleme |
| Y1 | yıl dönümü: Aralık 2026 kayıtsız, Ocak 2027 fişi 200, SONRA Ekim alışı iptal (bugün 03.02.2027) | Aralık **500**; Ocak 200 + uyuşmazlık; Şubat 2027 0 (ön izleme 500); Bu Yıl (2027) **200**; 2026 yılı **1.400** | Aralık 0; Ocak 200 = fiş; Şubat 2027 **500** = ön izleme; Bu Yıl (2027) **700**; 2026 yılı **900** (= 2026 fişleri = mizan 360 31.12.2026) |
| S1 | ayın son günü (bugün 31.08): Temmuz kayıtsız, Ağustos 31.08'de mahsup (200), SONRA iptal | Temmuz **500**; Ağustos 200 + uyuşmazlık; Tüm Zamanlar **3.300**, not yok | Temmuz 0; Ağustos (Bu Ay) 200 = fiş + 'İndirilecek KDV Azalışı Düşülecek Ay' notu; Bu Yıl 3.300 (Eylül satırları 500); Tüm Zamanlar **2.800** + not 'Eylül 2026: 500,00 TL (Şubat 2026) (… bu aralığın ödenecek ve devreden KDV'sine girmedi)'; 01.09'da 3.300, not yok |

Bu Yıl / Tüm Zamanlar (aynı yıl, bugüne kadar): V3 3.300 / 3.300, V6 3.300 / 3.300, A2 Bu Yıl 2.200 — DEĞİŞMEDİ. V1–V6'nın yeni koddaki çıktısı KDV-7'nin B seçeneği sayılarıyla
(`docs/kanit/2026-12-02/kdv7-uretim/bsecenek-UTC.txt`) SATIR SATIR AYNI (`docs/kanit/2026-12-02/kdv7t2-uretim/sonra-UTC.txt`; İstanbul çıktısı UTC ile aynı).
Değişmeyen (iki kodda aynı — testler tabanda da yeşil): V1 öneri A vakası, V2 kilit, V4 / DÜŞÜK (1), V5 / DÜŞÜK (2), Ters Kaydet + yeniden mahsup (T1), sonrasında hiç fiş olmayan
atlanan ay (N1). KDV-7'nin 11 sınaması yeni kodda AYNEN yeşil (öneri A, DÜŞÜK (1), DÜŞÜK (2) sayıları değişmedi).

## 2. DEĞİŞEN DOSYALAR
- `server/routes/tax.mjs` — `vatView` → `runChain`: kayıtsız ayın atlanma koşulu `step.carried >= 0 || droppedAhead(month) >= -step.carried` →
  `step.carried >= 0 || fisAfter(month)`; `fisAfter = month => active.some(item => item.month > month)` (mahsup ön izlemesinin 'Sonraki ay(lar) mahsup edilmiş' engeliyle AYNI
  koşul). B, öneri A'yı kapsadığı için `fisDropped` / `droppedAhead` (KDV-7'nin 'fişin düştüğü azalış' ölçüsü) kaldırıldı. Yeni sorgu yok.
- `test/kdv-ozeti-kayitsiz-atlama-252.test.mjs` — 4 yeni describe, 11 yeni sınama (V3 + kilit 31.07 / 31.08 + Ters Kaydet; V6; A2 + N1 (iki şirket); Y1; S1 + ertesi gün).
- `test/kdv-ozeti-rastgele-251.test.mjs` — 3. sınıfa fişten SONRA iptal dalı (üretecin önceki sayıları değişmeden, yeni rng çağrıları sonda) + B değişmezleri.
- `test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs` — D adımı (V3; 6 yeni denetim).
- `report-center.mjs` DEĞİŞMEDİ (not / satır adı değişmesi gerekmedi).

## 3. TARAMA (komşular — ders 10)
| Tarama | Sonuç |
|---|---|
| `git grep -l -e kdv-ozeti -e vat-offset -e vatView -e workspace/tax -- 'test/*.test.mjs'` | 38 dosya — KDV-7'nin listesiyle aynı; rastgele ayrı koşuldu → 37 + `yazim-duzeni`, `platform-tasinabilirlik`, `lisans-servisi-izolasyonu` = 40 dosya |
| `vatView` çağıranları | yalnız `report-center.mjs` (KDV Özeti); `fisAfter` yalnız `runChain` içinde (freeze'li karşı hesap `staleBefore` da aynı koşulu kullanır) |
| KDV ekran senaryoları | KDV-7 raporundaki 9 + değiştirilen 1 |
| Şema / yedek / göç / istemci | DEĞİŞMEDİ → şema kapısı ve geri yükleme komşu sayılmadı |

## 4. YENİ / DEĞİŞEN TESTLER — taban kırmızısı (nedeniyle) ve yeni yeşil (iki TZ)
Taban kopya: `git worktree add --detach /dev/shm/kdv7t2-t/eski t252-kdv7t2-taban`; içine yalnız yeni / değişen test dosyaları kopyalandı.
| Test | Taban (KDV-7 ucu) | Yeni kod |
|---|---|---|
| `kdv-ozeti-kayitsiz-atlama-252.test.mjs` (22 = KDV-7'nin 11'i + yeni 11) | UTC 14 / 22, İstanbul 14 / 22. 8 kırmızı, nedenleri (gerçek ≠ beklenen): V3 Temmuz 0 / 500 / 0 ≠ 0 / 0 / 0; V3 Temmuz–Ağustos 700 ≠ 200; V3 kilitli Ağustos'ta 'Zincirle Uyuşmayan' / 'Mahsup Edilmemiş Ay' notu; V6 Temmuz 0 / 700 / 0 ≠ 0; A2 Mart 0 / 500 / 0 ≠ 0; Y1 Aralık 0 / 500 / 0 ≠ 0; S1 Temmuz 500 ≠ 0; S1 01.09 Bu Yıl'da uyuşmazlık notu. Yeşil 14: KDV-7'nin 11'i + fiş / mizan sınaması + T1 + N1 (iki kodda aynı olması beklenen) | UTC 22 / 22, İstanbul 22 / 22 |
| `kdv-ozeti-rastgele-251.test.mjs` 3. sınıf (60 tohum) | UTC ve İstanbul: 60 tohumda 37 sapma — ör. tohum 1 'kayıtsız 2026-05 Ödenecek 200000 ≠ 0; 2026-07 'Zincirle Uyuşmayan'; son fişten sonraki 2026-08 rapor 2.400 ≠ ön izleme 3.900' (geri kalan 23 tohumda fişten sonra iptal yok ya da iptal edilecek alış kalmadı) | UTC 1 / 1 (sapma 0); dosyanın tamamı §5 |
| `senaryo-kdv-kayitsiz-atlama-252` (22 = 16 + 6) | UTC 19 / 22 — 3 kırmızı: 'V3 ay satırları' (gerçek Temmuz azalış 500 + Ödenecek 500, Ağustos 200), 'V3 notu yok' (taban 'Mahsup Edilmemiş Ay' + 'Zincirle Uyuşmayan'), 'V3 Temmuz tek ay 0 / 0 / 0' (gerçek 0 / 500 / 0) | UTC 22 / 22, İstanbul 22 / 22 |
Kanıt: `docs/kanit/2026-12-02/kdv7t2-kos/*.json|log` (`tools/kanit.mjs kos`).

## 5. KABUL SAYILARI
| Koşu | Sonuç |
|---|---|
| Deterministik test, yeni kod | UTC 22 / 22, İstanbul 22 / 22 |
| Komşular (40 dosya; yeni testler dahil) | UTC 438 / 438, İstanbul 438 / 438 (KDV-7: 427 + 11 yeni) |
| Rastgele dosyanın tamamı (300 + 150 + 60 tohum), yeni kod | UTC 3 / 3 (514 sn; sınıflar 316 / 134 / 64 sn), İstanbul 3 / 3 (601 sn; yük 5–7) — 1. / 2. sınıf yeni kodda da sapma 0 |
| KDV ekran senaryoları (UTC) | senaryo-kdv-mahsup-sonrasi-251 57/57, senaryo-kdv-zincir-251 12/12, senaryo-kdv-devreden-251 14/14, senaryo-kdv-donemi-250 23/23, senaryo-ui251-gorunum 72/72, senaryo-defter-243 33/33, senaryo-c7b-kabul-250 39/39, senaryo-mobil-247 77/77, senaryo-banka-210 429/429; değiştirilen senaryo-kdv-kayitsiz-atlama-252 22/22 (UTC ve İstanbul) |
| Kâhin-defter (`npm run test:kahin-defter`) | 187 / 187 |
| Süre bütçesi (rastgele 3. sınıf) | 64 sn (KDV-7'de 57 sn) — dosyanın %12'si (bütçe %20) |
| V1–V6 yeniden üretim (B) | `bsecenek-UTC.txt` ile satır satır aynı (UTC ve İstanbul) |
| Bu Yıl / Tüm Zamanlar (aynı yıl) | V3, V6 3.300 / 3.300, A2 2.200 — değişmedi |

## 6. EKRAN (ders 57; görüntülere BAKILDI)
D adımı (V3, Temmuz–Eylül aralığı). SONRA (`docs/kanit/2026-12-02/kdv7t2-ekran/kdv7t2-d-v3-temmuz-eylul-sonra.png`): özet kartları 391 200 / 191 0 / 'Önceki Dönem İndirilecek KDV
Azalışı (Şubat 2026)' ₺500 / Ödenecek ₺700; not kartları yalnız 'KDV Mahsup Fişi: Ağustos 2026' ve 'İndirilecek KDV Azalışı Düşülen Ay: Eylül 2026: ₺500,00 (Şubat 2026) …';
tablo Ağustos Satış / Ağustos Ödenecek KDV 200 / Eylül 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 500 / Eylül Ödenecek KDV 500 / TOPLAM. ÖNCE (`…-once.png`): aynı kartlar
ama 'Düşülen Ay: Temmuz 2026', ek olarak 'Mahsup Edilmemiş Ay: Temmuz 2026' ve 'Zincirle Uyuşmayan Mahsup Fişi: Ağustos 2026 …' not kartları; tablo Temmuz azalış 500 + Temmuz
Ödenecek 500 + Ağustos. Yeni satır yok, yeni kart yok — mevcut satır türleri başka aya geçti; hesaplanmış stil denetimi: Eylül azalış satırı komşu 'Ödenecek KDV' satırıyla AYNI
(DM Sans, 13 px, 400, yükseklik 39 px). Kart / tablo düzeni bozulmadı. Görüntülerin tamamı (A–D) `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kdv7t2/ekran/sonra/`
ve `…/ekran/once/`.

## 7. MUTANTLAR (7; ayrı kopya `/dev/shm/kdv7t2-t/mut`, UTC; betik `docs/kanit/2026-12-02/kdv7t2-mutant/mutant.py`)
| Mutant | Değişiklik | Deterministik (22) | Rastgele 3. sınıf (60 tohum) | Sonuç |
|---|---|---|---|---|
| M1 koşul yok | sonrasında fiş olsa da adım (küçük tur 8'e dönüş) | 13 kırmızı | 60 / 60 sapma | ÖLDÜ |
| M2 aynı ay | 'sonraki fiş' yerine 'aynı ayda fiş' | 13 | 60 / 60 | ÖLDÜ |
| M3 kilit kapsamı | Dönem Kilidi kayıtsız ayı kapsıyorsa B uygulanmaz | 2 (KDV-7 kilit + V3 kilit) | 29 / 60 | ÖLDÜ |
| M4 yıl dönümü | yalnız aynı yılın fişi sayılır | 1 (Y1) | 0 (sınıf yıl dönümü kapsamaz) | ÖLDÜ |
| M5 hemen sonraki ay | yalnız bir sonraki ayda fiş varsa | 2 (002 ve A2 — iki ardışık ay) | 26 / 60 | ÖLDÜ |
| M6 geri alınan fiş | Ters Kaydet edilmiş fiş de sayılır | 2 (KDV-7 kilit / Ters Kaydet + T1) | 0 (sınıf Ters Kaydet kapsamaz) | ÖLDÜ |
| M7 koşul ters | sonrasında fiş YOKSA atla | 19 | 60 / 60 | ÖLDÜ |
7 / 7 öldü; kopya geri yüklendi (`cmp` aynı). Eşdeğer mutant (yazılmadı): `>` → `>=` (kayıtsız ayın kendi fişi olamaz). Ham çıktı `docs/kanit/2026-12-02/kdv7t2-mutant/`.

## 8. HIZ
ÖLÇÜLMEDİ (görev metni: ana oturum KDV-7 ile birlikte ölçer). Değişen okuma yolu yalnız `vatView` (KDV Özeti — her dönem seçeneği; KDV Mahsup Fişi ön izlemesi `vatView`'i
çağırmaz): KDV-7'nin her etkin fiş için bellek içi `carriedBefore` hesabı (fiş sayısı²) KALDIRILDI, yerine zincirin her kayıtsız ayında etkin fiş listesinde bir `some` taraması
(ay × fiş). Yeni SQL yok. Beklenti: KDV-7'den eşit ya da hızlı; ölçüm komutu §16.

## 9. KULLANICIYA SORULMALI
YOK. (Kararların söylemediği para / KDV kuralı ayrışması çıkmadı; aşağıdaki 'değerlendir' maddeleri kararın doğrudan sonucudur.)

## 10. BAŞ MİMAR KARARI GEREKİYOR (değerlendir)
1. **KDV-7 BM kararı (1)'in ölçüsü kaldırıldı** — B, öneri A'yı kapsadığı (A'nın atladığı her ayın sonrasında fiş vardır) için 'fişin düştüğü azalış' ölçüsü atlama koşulunda
   gereksiz; BM (1)'in gözlenebilir sonucu ('fiş ayının kendi alışı arttıysa da atlanan ay adım almaz, o ay güncel değil notunu taşır') AYNEN — KDV-7 testleri yeşil.
2. **Yıl dönümünde azalışın yılı** (Y1) — B ile azalış ertesi yılın ayına (defterin düşeceği aya) geçer: 2026 yılı raporu 1.400 → 900 (= 2026 fişleri = mizan 360), Bu Yıl (2027) 200 → 700;
   Tüm Zamanlar 1.600 aynı. 2026 aralığında 'Düşülecek Ay' notu YOK (KDV-7 DÜŞÜK (1) notu yalnız aralık bugünkü aya uzanınca); 2026 yılı aralığında 'Mahsuptan Sonra Değişen Ay: Ekim
   2026 (… İndirilecek KDV'deki azalma sonraki mahsupta düşülür)' notu var (iki kodda; betik `docs/kanit/2026-12-02/kdv7t2-uretim/y1-not.mjs`, çıktı `y1-not.txt`). Kararın 'azalış onu düşecek fişin ayında' cümlesinin doğrudan sonucu sayıldı.
3. **Ayın son günü** (S1) — Tüm Zamanlar (bugüne kadar) 3.300 → 2.800 + 'İndirilecek KDV Azalışı Düşülecek Ay' notu: KDV-7 BM (2)'nin aynı ay sonu kuralı artık bu vakaya da
   uygulanıyor (tabanda Temmuz azalışı aldığı için not yoktu). 01.09'da 3.300.
4. **DÜŞÜK (2) adı V6'da** — Ağustos fişi birikimin (700) yalnız 500'ünü düştüğü için Ağustos satırı 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)' adını alır
   (BM (3) AYNEN; kararın B sayılarında da bu ad vardı). Tutar 500 = fişin düştüğü azalışın kendisi; ad 'fark' diyor — yalnız ad, sayılar doğru.

## 11. SONRAKİ SÜRÜME (20.11 kuralı — programı etkilemeyen)
- Rastgele 3. sınıf yıl dönümü ve Ters Kaydet'i kapsamıyor (M4, M6 yalnız deterministik testte ölüyor).

## 12. DOĞRULANMADI
- Kayıtsız ay ile sonraki fiş arasında KDV'li MAHSUPSUZ ay olduğunda (ör. Temmuz kayıtsız, Ağustos mahsupsuz, Eylül mahsuplu, iptal Eylül fişinden sonra): B ile azalış Ağustos'ta
  (ön izlemesiyle aynı), tabanda Temmuz'da — kodu okuyarak; sınamada yok ('Mahsup Edilmemiş Ay' notu zaten çıkar).
- Hız (§8). Windows (CI'de; dosyaya dokunan yeni test yok).
- Yaygın muhasebe programlarının bu durumdaki davranışı (dayanak yazılmadı).

## 13. DENENMEYEN
- Tam `npm test` (ana oturum). 1.000.000 satır; eski şema (göç 52 öncesi). Telefon genişliği. KDV-7 dışındaki ekran senaryoları.

## 14. CI LİSTESİNE EKLENECEK
- `test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs` (KDV-7'den süren; ci.yml + package.json — bu turda yasak, eklenmedi).

## 15. KILAVUZ METNİ ÖNERİSİ (KDV Özeti bölümü; son adayda — KDV-7 önerisinin yerine)
'Bir ayı mahsup etmeden atlayıp sonraki ayı mahsup ederseniz atlanan ay KDV Özeti'nde sonuç almaz. Önceki aylarda sonradan azalan İndirilecek KDV, mahsup fişi onu düştüyse o fişin
ayında; fişten sonra girildiyse mahsup edeceğiniz sonraki ayda "Önceki Dönem İndirilecek KDV Azalışı" satırında görünür. Ayın son günü o ayı mahsup ettikten sonra önceki bir ayın
alışını iptal ederseniz azalma sonraki ayın mahsubunda düşülür; o gün açtığınız KDV Özeti bunu "İndirilecek KDV Azalışı Düşülecek Ay" notunda gösterir.'

## 16. COMMIT LİSTESİ, DAL UCU VE ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR
- 2ed5e3cc1 tasarım notu · 66458ee77 KOD + testler + ekran adımı D · 6987aa24c rapor taslağı · 5286e741f Kanıt: parça 1 · 746b44aad Kanıt: mutantlar · 8c7299d63 rapor + Y1 not denetimi kanıtı · 0f15beb55 / fc4a54bd5 Kanıt: rastgele UTC / İstanbul · (son) Kanıt: ekran senaryoları + rapor
- Kod farkı yalnız 66458ee77 (`git diff t252-kdv7t2-taban..<uç> -- server test`). Dal ucu: son iletide (`git ls-remote origin claude/ajan-252-kdv7t2`).
```
cd <KDV-7 + tur 2 birleşim ağacı>
# deterministik (KDV-7 + tur 2; 22 sınama)
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kdv7t2-yk-$tz -- node --test test/kdv-ozeti-kayitsiz-atlama-252.test.mjs; done   # 22/22
# rastgele dosyanın tamamı (~10 dk / TZ; 30 dk sınırının altında)
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kdv7t2-rastgele-$tz -- node --test test/kdv-ozeti-rastgele-251.test.mjs; done   # 3/3
# taban kırmızısı: git worktree add --detach <kopya> t252-kdv7t2-taban; yalnız test/kdv-ozeti-kayitsiz-atlama-252.test.mjs, test/kdv-ozeti-rastgele-251.test.mjs,
#   test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs kopyalanır; deterministik 14/22 (8 kırmızı, §4), rastgele --test-name-pattern=KDV-7 → 60 tohumda 37 sapma, ekran 19/22.
#   KDV-7'nin kendi tabanı (t252-kdv7-taban) için KDV-7 raporu §17 AYNEN.
PLAYWRIGHT_BROWSERS_PATH=<pw-1194> HUKUK_LICENSE_URL=http://127.0.0.1:9 node test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs   # 22/22 (iki TZ)
node --test <KDV-7 raporu §3'teki 40 dosya>   # 438/438 (iki TZ)
ROOT=<kod> node docs/kanit/2026-12-02/kdv7-uretim/yeniden-uretim.mjs   # bsecenek-UTC.txt ile aynı olmalı
# hız: docs/devir/sonraki-surum/not-defteri/olcum/olc-kdv.mjs (Bu Yıl, Tüm Zamanlar, tek ay; temiz-100k; flock -x) — t252-kdv7-taban ↔ KDV-7 ucu ↔ tur 2 ucu
```
