# KTA-HAZIR — DEVİR KOD TURU A: İş 9 (Mahsup Et devir kalemi) + KS36-2 (bakiyesi 0 carinin türü) — RAPOR

Taban: t252-d2b = fdc1f9dd8 (doğrulandı: `git log --oneline -1` → fdc1f9dd8 "2.5.2: DALGA 2 birleşimi adayı …"). Yedek dalı: claude/ajan-252-kta-hazir.
Ortam (başlangıç 09.12 ~14:22 UTC): yük 2,01 / 4 çekirdek, bellek boş 15 GB, disk boş 53 GB.

SÜREN KOŞU: YOK (10.12 02:53 UTC — bütün koşular bitti: hız AB / BA / AB2, kâhin iki TZ, komşu dört parça × iki TZ). Kapsayıcı 10.12 00:22 UTC yeniden başladı; eski kod kopyası diske yeniden kuruldu (/root/destek-ortam/kta-hazir-eski = git archive fdc1f9dd8).
Biten: komşu p1 UTC 958/959 — banka-210-gg-kapi SIGKILL (OOM: koordinatör bildirimi, ~14:58–15:01 UTC bellek yetersizliği) → yeniden koşulacak.
Kaynak daraltması (koordinatör 09.12 ~15:00): /dev/shm'de en çok BİR eski kod kopyası — v2.5.1 kopyası silindi (fikstür commit'li; yeniden üretim `git archive v2.5.1`).

## 1. DEĞİŞEN DAVRANIŞLAR (önce → sonra)
1. **İş 9 — devirli dosyada Mahsup Et (BM-D4C4-9 = A).** Önce: yeni yılın faturası ≤K faturanın devir kalemiyle (Mahsup penceresinde 'Borç Yaz' / 'Alacak Yaz' satırı) mahsup edilince
   kayıt 200 dönüyor, Mahsup satırı yazılıyor, ama fatura AÇIK kalıyordu (açık 600 / ödenen 0 / kapatan yok; devirsiz eşinde 0 / 600 / [Mahsup 600]). Sonra: fatura devirsiz eşiyle AYNI
   kapanır (tam, kısmi, ikinci Mahsup, silince yeniden açılma, ters yön satış ↔ ≤K alış, K+1 kilidi; bakiye ve 120 değişmez — zaten doğruydu). Olağan (devir olmayan) Borç Yaz / Alacak Yaz
   satırıyla Mahsup AYNEN.
2. **KS36-2 — devirli dosyada bakiyesi 0 carinin türü (S-KS35/KS36-2 = A, "reddedilir — devirli = devirsiz").** Önce: devredilen yılda (≤K) hareketi olup K bakiyesi 0 olduğu için devir
   satırı almayan cari yeni yılda Müşteri ↔ Tedarikçi değiştirilebiliyordu (200; devirsiz eşinde Dönem Kilidi K ile 409 period-locked). Sonra: 409 `devir-account-type`, MEVCUT cümle AYNEN:
   "Sıfır Bakiyeli Cari carisinin devredilmiş 2026 yılında (31.12.2026 ve öncesi) kaydı var; 2026 yılı 31.12.2026 tarihinde yıl sonu devriyle arşive ayrıldı ve cari Müşteri türüyle
   devredildi. Tür Tedarikçi olursa bu carinin 2026 kayıtları ana defterde başka bir cari hesabına geçer ve arşivdeki 2026 kapanışıyla eşleşmez. Yapılacaklar: (1) Bu carinin türünü
   değiştirmeyin; farklı türde çalışacaksanız yeni bir cari açın. (2) Türün 2026 yılında da farklı olması gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri alıp türü düzelttikten sonra
   yeniden devretmeli. Gidilecek yer: Cari. Verileriniz değişmedi."
   Değişmeyen: devirsiz 409 period-locked ("Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem) hareketi var; cari türü değiştirilemez. Kapanmış dönemin mizanı değişirdi. Gerekirse
   yönetici dönem kilidini açmalı."); hiç hareketsiz cari ve ilk hareketi K'den sonra olan cari iki dosyada 200; bakiyeli cari (devir satırı alan) 409 açılış bakiyesi cümlesiyle AYNEN;
   cari silme / Silinenler'den geri yükleme / kilit izi (movedThrough, lockedSince) AYNEN.
3. **Devir verisinde yeni iz.** Devir (ve Devri Yenile) yeni yıl dosyasına, bu carilerin her biri için arşiv başvurusu satırı yazar (archive_refs: src_table 'accounts', field 'type',
   year 'YYYY', doc_no '', archive_id ''; kimlik `<çalışma>:accounts:<cari>:type`). Para / defter satırı DEĞİL; bakiye, mizan, rapor değişmez. Devri Geri Al'da eski yıl dosyası AYNEN
   (işaret yok); Yenile eski çalışmanın işaretini siler, yenisi tek yazılır.

## 2. DEĞİŞEN DOSYALAR (dosya sınırı içinde)
- `server/lib/obligation-queue.mjs` — YALNIZ '0: Mahsup Et' döngüsünün karşı belge araması (1 satır + 3 satır not): `counter_type = 'entry'` iken önce `line:<kimlik>`, bulunamazsa ve kimlik
  devir fatura kalemi biçimindeyse (`/^devir-\d{4}-kalem-inv:/`, modülde zaten tanımlı DEVIR_INVOICE_ITEM) `inv:<kimlik>`. 'invoice' dalı AYNEN.
- `server/lib/devir/apply.mjs` — YALNIZ cari döngüsünün ardında '1b' bloğu (tür işareti; plan `ny.cariler`'den cari başına toplanır: borcMinor ya da alacakMinor ≠ 0 VE hiç satır yok →
  işaret; çok hesaplı caride tek işaret). Yazım 9b adımının mevcut `archiveRefs` → INSERT OR REPLACE yolundan. pruneNewYear ve POS blokları DOKUNULMADI.
- `server/routes/accounts.mjs` — YALNIZ tür reddi: yeni `devirTypeMarked(cari)` (tablo yoksa false) ve `assertTypeDevirBase` koşuluna `|| devirTypeMarked(previous.id)`. movedThrough DEĞİŞMEDİ.
- `server/lib/migrations.mjs` — DEĞİŞMEDİ (göç 65 GEREKMEDİ: archive_refs göç 59'dan beri var, alanları yeterli; tablo yoksa okuyucu false döner).
- Yeni testler: `test/devir-kta-is9-mahsup.test.mjs`, `test/devir-kta-ks362-tur.test.mjs`, `test/devir-kta-yenile-geri-al.test.mjs`, `test/devir-kta-v251.test.mjs`;
  fikstür `test/fixtures/kta-v251/` (destekofis.sqlite.gz + v251.json + üretici uret.mjs.txt — v2.5.1'in GERÇEK koduyla, `git archive v2.5.1`, API'den üretildi; şema sürümü 54).
- Değişen eski test: `test/devir-d4a12-is5.test.mjs` (5a) — archive_refs sayımı devrin yazdığı tür işaretleriyle birlikte (komşu p2a'da düştü; §9).

## 3. TARAMA
### 3a. İş 9 — Mahsup'un karşı belge araması kimleri etkiler
- Değişen satır yalnız kuyruğun (lib/obligation-queue.mjs queueOnce) girdisini okur; yazım yolu (routes/invoices.mjs Mahsup kaydı / silme) DEĞİŞMEDİ.
- `inv:` anahtarı kuyrukta yalnız iki yerde kurulur (obligation-queue.mjs 243 ve 706): fatura satırı `inv:<fatura>` ve devir fatura kalemi `inv:<devir-YYYY-kalem-inv:…>` (devirKey). Devir
  fatura kaleminin `line:` anahtarı YOKTUR. Bu yüzden olağan satırın `line:` araması önce gelir ve aynen bulunur; ikinci arama yalnız devir kalemi için çalışır.
- Okuyanlar (aynı kuyruk): fatura durumu (detay / Ödeme Durumu / kapatanlar), cari kartı (Kalan, gecikmiş), Açık Faturalar (devir kalemi: lib/devir/open-items.mjs → allEntryStates), Alacak
  Yaşlandırma, Kapatılacak Fatura adayları, kilit ölçüleri (KİLİT 4b-3 Mahsup payları), Devir planı okuyucusu (plan-reader Mahsup payı). Hepsi komşu testlerde (§9).
### 3b. ARCHIVE_REFS OKUYUCU TABLOSU (ders 10; `grep -rn archive_refs server/ tools/`)
| Okuyucu | Süzgeç | Yeni 'accounts / type' satırından etkisi |
|---|---|---|
| server/lib/devir/apply.mjs:68 (APPLY_RULES `archive_refs: aynen / aynen`) | tablo kuralı | yok — yeni yıl dosyasında devrin kendi yazdığı satır; sayım denetimi (825) archive_refs'i DIŞARIDA tutar |
| server/lib/devir/apply.mjs:631 (9b yazımı) | — | yazan taraf: INSERT OR REPLACE, kimlik `<çalışma>:accounts:<cari>:type` (aynı çalışmada çift yazılmaz) |
| server/lib/devir/renew.mjs:278–281 | src_table 'cheque_collections', field 'given_date' | yok |
| server/lib/devir/renew.mjs:286 (Yenile silme) | devir_run = eski çalışma | eski çalışmanın işareti silinir, yenisi yazılır — test 'Devri Yenile': işaret TEK, yeni çalışmayla |
| server/lib/devir/plan-reader.mjs:321 | `t|id|field` anahtarlı harita, yalnız bağ alanları için aranır | yok — 'accounts|…|type' anahtarı hiç aranmaz |
| server/lib/integrity.mjs:797 | src_table 'invoice_offsets' | yok — invoice:offset denetimi temiz (İş 9 H adımı [true, 0]) |
| server/lib/bank/collections.mjs:80–87 | cheque_collections | yok |
| server/routes/cheques.mjs:93 / 100 / 130 | cheque_collections given_date; cheques invoice_id | yok |
| server/app.mjs:1420 (Şirket Verisini Sıfırla tablo listesi) | bütün tablo | işaret de silinir (doğru: hareketler de silinir) |
| server/lib/migrations.mjs:1813–1832 (göç 59) | şema | değişmedi |
| server/routes/accounts.mjs:363–366 (YENİ) | src_table 'accounts', field 'type' | tek okuyucu: tür reddi |
| tools/ | — | okuyucu yok |
Testlerde archive_refs sayan / listeleyen dosyalar (komşu listesinde, §9): devir-d4a12-is5, devir-d4a2-defter, devir-d4c3-g, devir-d4a7-yenile-okuyucu.
### 3c. KS36-2 — tür reddinin yolları
- `PUT /api/workspace/accounts/:id` (tür değişikliği) → assertTypeFree (devir satırı) → assertTypeDevirBase (devir tabanından önce hareket VEYA işaret) → kilit (period-locked). Başka yol tür
  değiştirmez (Excel yükleme cari türünü güncellemez — DOĞRULANMADI, bu turda taranmadı; bkz. DOĞRULANMADI).

## 4. KIRMIZI NEDENİ + YEŞİL (iki TZ)
| Koşu | Kod | UTC | Europe/Istanbul | Kanıt |
|---|---|---|---|---|
| yeni testler | yeni (0c78edff6 içeriği) | GEÇTİ 17/17 | GEÇTİ 17/17 | docs/kanit/2026-12-09/kta-hazir-yeni-*.{json,log} |
| yeni testler (son, test notu düzeltmesinden sonra) | 1be6ceb2b içeriği | GEÇTİ 17/17 | GEÇTİ 17/17 | kta-hazir-yeni-son-* |
| yeni testler | TABAN t252-d2b (/dev/shm kopya, `git archive`) | BAŞARISIZ 13/17 (4 geçti) | BAŞARISIZ 13/17 | kta-hazir-eski-* |
Tabandaki kırmızının NEDENİ (iletiden okundu, ders 38):
- İş 9 A: "devirli: alış faturası kapanmalı (açık) — {"acik":600,"odenen":0,"durum":"overdue","kapatan":[]} · 600 !== 0"; B: alış 960 / 0; C: 960; D: satış 360 / 0 ("kayit":[200,""] — kayıt kabul
  edildi, etkisi yok); E: 120 / 0; G: pa / pb açık; H: Açık Faturalar'da kapanmamış alışlar; v2.5.1: devirli alış [600, 0]; Yenile / Geri Al: "alis":[600,0].
- KS36-2: işaret kümesi `[]`; devirli Z "status":200,"tur":["customer","supplier"] (tür DEĞİŞTİ); v2.5.1 verisinde devirli Z aynı.
- Tabanda GEÇEN 4: İş 9 ön koşul + F (aynı adlı ikinci cari değişmez); KS36-2 BS-12 (silme); Geri Al (eski yıl AYNEN) — bunlar değişmemesi gereken davranışlar.
- İki TZ çıktıları birebir (kimlikler maskeli): KTA-IS9, KTA-KS362, KTA-KS362-SIL, KTA-V251-IS9, KTA-V251-KS362 AYNI; KTA-YENILE-GERIAL AYNI (uuid / çalışma kimliği maskeli).

## 5. İŞ 9 FARK TABLOSU (§16 biçimi; taban ↔ ben ↔ devirsiz; iki TZ AYNI)
Veri: X ve X2 aynı adlı "Hem Müşteri Hem Tedarikçi"; Y "Devir Tedarikçisi". ≤K: S1 X 10.12 1.200; S3 X2 12.12 600; S2 X 15.12 300; P0 Y alış 15.12 960. Aralık KDV mahsubu; devir K = 31.12.2026
(takaslı, programın kendi devri); devirsizde Dönem Kilidi K. Saat 15.01.2027.
| Adım | Ölçü | Devirsiz | Devirli TABAN | Devirli BEN |
|---|---|---|---|---|
| A 05.01 alış PA 600 (KDV dahil), Mahsup 600 ↔ S1 | alış açık / ödenen / kapatan | 0 / 600 / [Mahsup 600] | 600 / 0 / [] | 0 / 600 / [Mahsup 600] |
| | S1 kalanı (aday) · X bakiye · 120 | 600 · 900 · 1.500 | 600 · 900 · 1.500 | 600 · 900 · 1.500 |
| | Mahsup penceresindeki karşı belge etiketi | fatura | Borç Yaz | Borç Yaz |
| B 06.01 alış PB 960; Mahsup 400 | alış · S1 | 560 / 400 · 200 | 960 / 0 · 200 | 560 / 400 · 200 |
| B Mahsup 200 (S1 tükenir) | alış · S1 adayı · S2 | 360 / 600 · yok · 300 | 960 / 0 · yok · 300 | 360 / 600 · yok · 300 |
| B fazla Mahsup 100 | yanıt | 409 offset-counter-not-open | 409 | 409 offset-counter-not-open |
| C 400'lük Mahsup silinir | alış · S1 · bakiye | 760 / 200 · 400 · −60 | 960 / 0 · 400 · −60 | 760 / 200 · 400 · −60 |
| D 07.01 satış SY 360 ↔ P0 kalemi (Alacak Yaz), satış sayfasından | satış · P0 kalanı · Y bakiye | 0 / 360 · 600 · −600 | 360 / 0 · 600 · −600 | 0 / 360 · 600 · −600 |
| E 08.01 alış PC 120 ↔ S2 (devirsiz: S2 sayfasından; devirli: S2 404 → PC sayfasından) | alış · S2 kalanı | 0 / 120 · 180 | 120 / 0 · 180 | 0 / 120 · 180 |
| F aynı adlı X2 | bakiye · S3 açık · mahsup | 600 · 600 · 0 | aynı | aynı |
| G kilit 10.01.2027 (K+1) | kilit · PA Mahsup silme · durumlar | 200 · 409 · PA 0/600, PB 760/200, SY 0/360, PC 0/120 | 200 · 409 · hepsi açık | 200 · 409 · devirsizle AYNI |
| H bütünlük invoice:offset · Mutabakat | | [true, 0] · ok | | [true, 0] · ok |
| H Açık Faturalar alışlar · Açık Borç | | [A-PB 760] · 1.360 | PA/PB/PC açık | [A-PB 760] · 1.360 |
| H Açık Faturalar Açık Alacak | | 1.180 | — | **600** (BİLİNEN FARK, Mahsup'tan bağımsız — §12 SONRAKİ DEVİR TURUNA) |
| H Alacak Yaşlandırma · X kartı bakiye / gecikmiş · 120 | | Toplam 600 · −180 / 0 · 420 | | AYNI · AYNI · 420 |
v2.5.1 GERÇEK verisinde (fikstür kta-v251): Mahsup kaydı devirsiz [200, 'invoice'], devirli [200, 'entry']; alış devirsiz 0 / 600, devirli TABAN 600 / 0, devirli BEN 0 / 600; bakiye 600 / 600.
Devri Yenile / Geri Al (002 şirketi): devirden sonra alış 0 / 600 (Mahsup karşı belgesi `devir-2026-kalem-inv:<S1>` entry); Yenile → kalem kimliği AYNI, Mahsup bağı korunur, alış 0 / 600;
Geri Al → eski yıl dosyası veri özeti devirden öncekiyle AYNI, S1 1.200 / 0, archive_refs 0, devir yılı yok.

## 6. KS36-2 TABLOSU (durum · devirsiz · devirli taban · devirli ben; iki TZ AYNI)
| Cari (≤K hareket) | Devirsiz (Dönem Kilidi K) | Devirli TABAN | Devirli BEN |
|---|---|---|---|
| Z "Sıfır Bakiyeli Cari" müşteri (05.11 borç 100 + 20.11 tahsilat 100) | 409 period-locked | 200 (tür değişti) | 409 devir-account-type, mevcut cümle |
| T "Sıfır Bakiyeli Tedarikçi" (06.11 alacak 70 + 21.11 ödeme 70) → Müşteri | 409 period-locked | 200 | 409 devir-account-type |
| A1 "Aynı Adlı Cari" (02.10 borç 50 + 09.10 tahsilat 50) | 409 period-locked | 200 | 409 devir-account-type |
| A2 "Aynı Adlı Cari" (hareketsiz) | 200 | 200 | 200 |
| H "Hiç Hareketsiz Cari" | 200 | 200 | 200 |
| O "Ocakta Hareketlenen Cari" (ilk hareket 03.01.2027, iki dosyada) | 200 | 200 | 200 |
| B "Bakiyeli Cari" (07.11 borç 300; devir satırı alır) | 409 period-locked | 409 devir-account-type (açılış bakiyesi cümlesi) | AYNI (cümle AYNEN) |
| İşaret (archive_refs accounts/type) | — | yok | {Z, T, A1}; alanlar type / 2026 / '' / ''; B'de devir satırı 1, işaret yok |
| Z silme (BS-12, yalnız kayıt) | 409 account-has-movements | 200 | 200 (DEĞİŞMEDİ — §12) |
| v2.5.1 gerçek verisi: Z / T / B / H | 409 / 409 / 409 / 200 (period-locked) | Z 200, T 200 | Z / T / B 409 devir-account-type, H 200; işaret {T, Z} |
| Devri Yenile | — | — | işaret TEK, yeni çalışmanın kimliğiyle; tür 409 |
| Devri Geri Al | — | — | eski yıl dosyası AYNEN (archive_refs 0) |
Bakiyeler iki dosyada: Z 0, T 0, H 0, A1 0, A2 0, B 300, O 40 (değişmez).

## 7. DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?)
| Yanlış kod | Yakalayan adım / sayı | Sonuç |
|---|---|---|
| 'line:' araması (taban) | A 600≠0, B 960≠560/360, C 960≠760, D 360≠0, E 120≠0 — her adımda ayrı sayı | KIRMIZI (taban koşusu) |
| İkinci arama yanlış anahtarla (`inv:<asıl fatura>` — M9-4) | aynı | KIRMIZI (mutant) |
| İkinci aramayı yalnız 'invoice' dalına ekleyen | Mahsup penceresi kalemi 'entry' saklar (v2.5.1: [200, 'entry']) → taban gibi | KIRMIZI (taban koşusuyla aynı yol) |
| Kalemi çift düşen | alış durumu / kapatanlar, Yaşlandırma, kart gecikmişi devirsizle eşitlik (A–H) | yakalanır (eşitlik denetimi) — mutantla DENENMEDİ |
| Düzenli ifadeyi gevşeten / aramaların sırasını çeviren (M9-2, M9-3, M9-3b) | — | EŞDEĞER (aşağıda gerekçe) — test ayırt edemez, davranış aynıdır |
| İşareti hiç yazmayan (MK-1) | Z / T / A1 200, işaret [] | KIRMIZI |
| İşareti bakiyeli cariye de yazan (MK-2) | işaret kümesi {A1, B, T, Z} | KIRMIZI (yalnız küme denetimi — davranış ZARARSIZ: B zaten 409, cümle AYNEN, silme AYNEN) |
| Reddin işareti okumaması (MK-3) | Z / T / A1 200 | KIRMIZI |
| İşareti movedThrough'a bağlayan (öneri yamasının biçimi — MK-4) | BS-12: devirli Z silme 409 period-locked "… cari silinemez … yönetici dönem kilidini açmalı" | KIRMIZI |
| İşareti her cariye yazan (MK-5) | H / A2 409 | KIRMIZI |
| Koşulu ters çeviren (satırı olana yazan — MK-6) | işaret {B}, Z 200 | KIRMIZI |
| K'den sonraki hareketi de sayan | O 409 olurdu | yakalanır (O denetimi) — mutantla DENENMEDİ (plan yalnız ≤K hareketi taşır) |
Veri ayırt ediciliği: kısmi tutarlar 600 / 400 / 200 / 120 / 360 ve kalanlar 1.200 → 600 → 200 → 0, silmeden sonra 400, S2 300 → 180 birbirinden ayrık; aynı adlı ikinci carinin 600'ü değişmez;
müşteri → tedarikçi (Z) ve tedarikçi → müşteri (T) ayrı.

## 8. MUTANT TABLOSU (ayrı kopya /dev/shm/kta-hazir-eski; mutant betiği kta-hazir-mutant.py.txt; iki TZ; ilgili üç yeni test dosyası)
| Mutant | Değişiklik | UTC | Europe/Istanbul | Neden (iletiden) |
|---|---|---|---|---|
| M9-1 | yamanın geri alınması (= taban) | 13/17 başarısız (taban koşusu) | aynı | alış açık 600 / 0 |
| M9-2 | 'inv:' / 'line:' önceliği ters | GEÇTİ 14/14 | GEÇTİ 14/14 | EŞDEĞER: devir fatura kaleminin `line:` anahtarı yok, olağan satırın `inv:` anahtarı yok (obligation-queue.mjs 243 / 706) — sıra sonucu değiştiremez |
| M9-3 | düzenli ifade `/devir-/` | GEÇTİ 14/14 | GEÇTİ 14/14 | EŞDEĞER: `inv:<satır>` yalnız devir fatura kalemi için kurulur; gevşek ifade yalnız bulunamayacak bir anahtarı arar |
| M9-3b | koşulsuz ikinci arama | GEÇTİ 14/14 | GEÇTİ 14/14 | EŞDEĞER (aynı gerekçe); düzenli ifade yalnız niyeti belgeler ve olağan satırda gereksiz aramayı önler |
| M9-4 | ikinci arama asıl fatura kimliğiyle (`inv:<fatura>`) | BAŞARISIZ 4/14 | BAŞARISIZ 4/14 | A–H, v2.5.1 İş 9, Yenile: alış açık |
| MK-1 | işaret hiç yazılmaz | BAŞARISIZ 3/8 | BAŞARISIZ 3/8 | işaret [], devirli Z 200 |
| MK-2 | işaret bakiyeli cariye de | BAŞARISIZ 4/8 | BAŞARISIZ 4/8 | yalnız işaret kümesi / sayısı (B dahil); B'nin reddi ve cümlesi AYNEN, silme AYNEN → ZARARSIZ (ölçüldü) |
| MK-3 | ret işareti okumaz | BAŞARISIZ 4/8 | BAŞARISIZ 4/8 | devirli Z 200 |
| MK-4 | movedThrough işareti okur | BAŞARISIZ 7/8 | BAŞARISIZ 7/8 | BS-12: devirli Z silme 409 period-locked "Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem) hareketi var; cari silinemez. … yönetici dönem kilidini açmalı." |
| MK-5 | her cariye işaret | BAŞARISIZ 3/8 | BAŞARISIZ 3/8 | devirli A2 409 devir-account-type |
| MK-6 | koşul ters (satırı olana) | BAŞARISIZ 3/8 | BAŞARISIZ 3/8 | işaret yalnız B; Z 200 |
Kanıt: docs/kanit/2026-12-09/kta-hazir-mut-*-{UTC,Europe_Istanbul}.{json,log}, kta-hazir-mutant-p1.log / -p2.log. Kopya sonunda tabana döndürüldü (mutant.py taban).

## 9. KOMŞU (ders 10 + ders 60; komşu listesi test/ taramasıyla — 385 dosya, dört parça; iki TZ; --test-concurrency=3)
Liste: test/ taraması (değişen üç modülü ve archive_refs okuyucularını kullanan / adını geçiren testler; tam liste not defteri kta-hazir/komsu-liste.txt ve parça json'ları) + ders 60 (bütün mutabakat ve güvenilirlik testleri) +
ders 10 (sema-kapisi-bs7, geri yükleme / yedek testleri) + ders 58 (beş kaynak tarayıcı: lisans-servisi-izolasyonu p3, platform-tasinabilirlik p4, yazim-duzeni p4, ci-kapi-listesi p1, kanit-araci p3) +
dört yeni test. 385 dosya, dört parça (not defteri kta-hazir/komsu-p{1..4}.txt; kanıt json'larında dosya listesi). İlk koşu eşzamanlılık 3; koordinatör bildiriminden (10.12 01:16) sonra
parçalar ikiye bölündü (p1a / p1b …), eşzamanlılık 1. Ders 60 dosyaları: p3 guvenilirlik-221-{ariza,bulgular,goc,rastgele,tatbikat}; p4 mutabakat-213, mutabakat-araci-uyari-250,
mutabakat-cekirdek, mutabakat-yil-donumu, banka-210-mutabakat-araci, sema-kapisi-bs7, yedek-220, yedek-220-inceleme.
| parça | TZ | sonuç | not |
|---|---|---|---|
| p1 (97 dosya) | UTC | 958 / 959 (09.12 14:59–15:05) | banka-210-gg-kapi SIGKILL — OOM (koordinatör: ~14:58–15:01 bellek yetersizliği) |
| p1 | UTC | **OOM — yeniden koşuldu** (10.12 01:11–01:20): 959 / 960, 0 iptal | banka-210-gg-kapi GEÇTİ. Düşen: banka-210-rapor-is-parcacigi-kapanis H2 ('sorgusu süren iş parçacığı yuvada: 0') — makine yükü 8 iken (dört ajan aynı anda; koordinatör 01:16 bildirimi). Aynı dosya tek başına taban ve bende ikişer kez 5 / 5 geçti (yük 6,3–6,5); p1 Europe/Istanbul'da da geçti. Değişen koda dokunmayan zamanlama testi (rapor iş parçacığı). |
| p1a (49) | Europe/Istanbul | 622 / 622 | eşzamanlılık 1 |
| p1b (48) | Europe/Istanbul | 338 / 338 | eşzamanlılık 1 |
| p2a (49) | UTC | 315 / 316, 0 iptal | DÜŞEN: devir-d4a12-is5 (5a) 'arşiv başvurusu geri geldi' 3 !== 1 — BEKLENEN NEDEN: devir artık bu veride iki tür işareti yazıyor (KS36-2 = A). Test UYARLANDI (aşağıda) |
| p2a — is5 uyarlanmış | UTC + Europe/Istanbul | 5 / 5 ve 5 / 5; taban kopyasında aynı test UTC 5 / 5 (işaret 0 → önce = sonra = 1) | kanıt kta-hazir-is5-uyum-*.{json,log} |
| p2b (48) | UTC | 451 / 451 | archive_refs sayan diğer üç test (devir-d4a2-defter, devir-d4a7-yenile-okuyucu, devir-d4c3-g) p2'de GEÇTİ |
| p2a (49) | Europe/Istanbul | 316 / 316 | uyarlanmış is5 dahil |
| p2b (48) | Europe/Istanbul | 451 / 451 | |
| p3a (49) | UTC | 561 / 561 | ders 60: guvenilirlik-221-* beşi; ders 58: kanit-araci, lisans-servisi-izolasyonu |
| p3b (48) | UTC | 668 / 668 | |
| p3a (49) | Europe/Istanbul | 561 / 561 | |
| p3b (48) | Europe/Istanbul | 668 / 668 | |
| p4a (47) | UTC | 641 / 641 | ders 60: mutabakat-213 / -araci-uyari-250 / -cekirdek / -yil-donumu; sema-kapisi-bs7; ders 58: platform-tasinabilirlik |
| p4b (47) | UTC | 604 / 604 | ders 58: yazim-duzeni; yedek-220 / -inceleme; banka-210-mutabakat-araci |
| p4a (47) | Europe/Istanbul | 641 / 641 | |
| p4b (47) | Europe/Istanbul | 604 / 604 | |
SONUÇ: 385 dosya × iki TZ — 0 iptal, 0 atlanan; tek gerçek uyumsuzluk devir-d4a12-is5 (5a) (beklenen nedenle, test uyarlandı, iki TZ'de yeniden yeşil); diğer iki düşüş ortam kaynaklı
(OOM SIGKILL — yeniden koşuldu ve geçti; yük 8'de zamanlama testi — tek başına ve öbür TZ'de geçti). Parça listeleri kta-hazir-komsu-p{1..4}{,a,b}.txt; sarıcılar kta-hazir-{kos,komsu-kos,kanit-kopya}.sh.txt.
DEĞİŞEN ESKİ TEST: `test/devir-d4a12-is5.test.mjs` (5a) — önce: elle eklenen 1 satırdan sonra archive_refs = 1 beklenir, geri yüklemeden sonra 1. Sonra: önce / sonra sayısı
`tür işareti + 1` olarak okunup EŞİTLİK denetlenir (sıfırlamadan sonra 0 denetimi AYNEN). Testin amacı (sıfırlama başvuruyu siler, geri yükleme geri getirir) değişmedi; ders 59: yalnız işaret
yazmayan ya da geri yüklemede işareti kaybeden kod eşitliği bozar.

## 10. KÂHİN / SÜRÜCÜ (kâhin DEĞİŞMEDİ; `npm run test:kahin-cari`, `npm run test:kahin-defter`, taban ↔ ben, iki TZ)
Taban kopyası /root/destek-ortam/kta-hazir-eski (git archive fdc1f9dd8; kapsayıcı yenilenince diske kuruldu). Betik docs/kanit/2026-12-09/kta-hazir-kahin/kahin.sh.txt (komut: `node test/bagimsiz/<cari|defter>/kos.mjs`
= package.json'daki iki komutun aynısı); karşılaştırma kahinkarsi.py.txt (geçici klasör adı ve süreler maskelenir). Ham çıktılar kta-hazir-kahin-{cari,defter}-{eski,yeni}-{UTC,Europe_Istanbul}.log.
| koşu | taban (fdc1f9dd8) | ben | çıkış | taban ↔ ben |
|---|---|---|---|---|
| kahin-cari UTC | 129 senaryo, 30.417 denetim, 0 fark; 29.806 / 29.806 geçti (7 bilinen sınır dahil); 611 yapım aşaması | AYNI | 0 / 0 | 703 / 703 satır, fark 0 |
| kahin-cari Europe/Istanbul | AYNI | AYNI | 0 / 0 | 703 / 703 satır, fark 0 |
| kahin-defter UTC | 187 denetim, 0 fark, 0 atlanan, 0 reddedilen, 0 yakalanmayan mutasyon | AYNI | 0 / 0 | 27 / 27 satır, fark 0 |
| kahin-defter Europe/Istanbul | AYNI | AYNI | 0 / 0 | 27 / 27 satır, fark 0 |
UTC ↔ Europe/Istanbul de dört çiftte fark 0. Yapım aşaması listesi değişmedi (kâhin ve liste dosyalarına dokunulmadı). Kâhinin devirli Mahsup Et / tür reddi senaryosu YOK (§14 — kâhin bakımına girdi).

## 11. HIZ (ders 53)
Veri: /root/destek-ortam/temiz-100k (her koşuda temiz kopya /dev/shm/kta-hazir-veri); betik docs/kanit/2026-12-09/kta-hazir-hiz/{olc-kta.mjs,hiz.sh,uret.py}.txt; kilit `flock -x -w 3600 /root/destek-ortam/olcum.lock`;
her istek 3 kez (ilki ısınma sayılabilir), medyan ms; 'özet' = yanıt gövdesinin sha256 ilk 16 hanesi. Devirli bölüm: 51 ay mahsup → ön izleme → kuru koşu → takaslı devir (K = 31.12) → yeni yıl.

AB parçası (UTC; eski → yeni). Kanıt docs/kanit/2026-12-09/kta-hazir-hiz/hiz-ab-{eski,yeni}-UTC.{json,log}, hiz-ab.out.txt.
| ölçüm | eski (taban) | yeni (bu tur) | yanıt özeti eski = yeni |
|---|---|---|---|
| başlangıç yükü (/proc/loadavg) | 2.81 4.05 4.09 → GEÇERSİZ (yük > 2) | 1.45 1.72 2.75 → GEÇERLİ (sonda 0.97 1.22 1.98) | — |
| devirsiz Cari Listesi | 810 | 744 | 426c16298831b6e8 EVET |
| devirsiz cari kartı | 181 | 171 | 6fd58dfad5632bbe EVET |
| devirsiz Açık Faturalar | 1.077 | 983 | 5674d7eaa0681054 EVET |
| devirsiz Alacak Yaşlandırma | 3.062 | 2.306 | 224930ff15e334b7 EVET |
| ön izleme (mahsuptan sonra) | 19.878 | 24.096 | DURDURUR [] / [] |
| kuru koşu | 70.206 | 65.295 | kırmızı değişmez YOK / YOK |
| ön izleme (kuru koşudan sonra) | 22.784 | 21.100 | DURDURUR [] / [] |
| takaslı devir (uygula) | 75.951 | 66.432 | hata yok / yok |
| yeni yıl Mutabakat | 3.014 · 92 / 92 | 3.059 · 92 / 92 | aynı |
| devirli Cari Listesi | 615 | 646 | 8b93426e29a85749 EVET |
| devirli cari kartı | 17 | 18 | c923f7a6981181e6 EVET |
| devirli Açık Faturalar | 80 | 66 | 879aee346d88472b EVET |
| devirli Alacak Yaşlandırma | 1.767 | 1.627 | 7fe74e3deba48915 EVET |
| devirli cari türü değiştirme (KS36-2 yolu) | 409 devir-account-type · 5 | 409 devir-account-type · 6 | aynı |
| tür işareti (archive_refs accounts/type) | 0 | 1 | beklenen fark (100k veride ≤K hareketli + K bakiyesi 0 + satırsız cari 1 tane) |
Okuma: AB'nin 'eski' yarısı yük > 2 iken başladı → GEÇERSİZ; karşılaştırma BA parçasıyla (aşağıda) yapılır. Bütün yanıt özetleri eski = yeni (işaret satırı ekranlara yansımaz; tasarım gereği).

BA parçası (UTC; yeni → eski; 16:56:48–17:15:07 UTC; İKİ YARI DA GEÇERLİ). Kanıt hiz-ba-{yeni,eski}-UTC.{json,log}, hiz-ba.out.txt.
| ölçüm | yeni (bu tur) | eski (taban) | fark | yanıt özeti eski = yeni |
|---|---|---|---|---|
| başlangıç yükü | 1.28 1.27 1.44 GEÇERLİ | 1.29 1.20 1.32 GEÇERLİ (sonda 1.11) | — | — |
| devirsiz Cari Listesi | 644 | 973 | −34 % | EVET |
| devirsiz cari kartı | 146 | 210 | −30 % | EVET |
| devirsiz Açık Faturalar | 850 | 862 | −1 % | EVET |
| devirsiz Alacak Yaşlandırma | 2.363 | 2.458 | −4 % | EVET |
| ön izleme (mahsuptan sonra) | 23.116 | 18.665 | +24 % (aşağıda) | DURDURUR [] / [] |
| kuru koşu | 59.151 | 58.424 | +1 % | kırmızı değişmez YOK / YOK |
| ön izleme (kuru koşudan sonra) | 19.761 | 19.392 | +2 % | DURDURUR [] / [] |
| takaslı devir (uygula) | 62.899 | 60.889 | +3 % | hata yok / yok |
| yeni yıl Mutabakat | 3.256 · 92 / 92 | 2.841 · 92 / 92 | — | aynı |
| devirli Cari Listesi | 654 | 549 | +19 % (aşağıda) | EVET |
| devirli cari kartı | 19 | 20 | — | EVET |
| devirli Açık Faturalar | 85 | 63 | +22 ms | EVET |
| devirli Alacak Yaşlandırma | 1.432 | 1.328 | +8 % | EVET |
| devirli cari türü değiştirme | 409 · 5 | 409 · 5 | — | aynı |
| tür işareti (archive_refs accounts/type) | 1 | 0 | beklenen | — |

AB2 parçası (UTC; eski → yeni; 10.12 00:57:22–01:10:11 UTC; kapsayıcı yenilendikten sonra, eski kopya diskte /root/destek-ortam/kta-hazir-eski; İKİ YARI DA GEÇERLİ). Kanıt hiz-ab2-*.
BA'daki iki artışın (ön izleme +24 %, devirli Cari Listesi +19 %) yeniden üretimi için koşuldu (ders 6).
| ölçüm | eski (taban) | yeni (bu tur) | fark | özet eski = yeni |
|---|---|---|---|---|
| başlangıç yükü | 0.60 1.09 1.82 GEÇERLİ | 1.45 1.42 1.73 GEÇERLİ (sonda 1.61) | — | — |
| devirsiz Cari Listesi | 682 | 459 | −33 % | EVET |
| devirsiz cari kartı | 125 | 113 | −10 % | EVET |
| devirsiz Açık Faturalar | 570 | 501 | −12 % | EVET |
| devirsiz Alacak Yaşlandırma | 1.581 | 1.343 | −15 % | EVET |
| ön izleme (mahsuptan sonra) | 14.314 | 13.777 | −4 % | DURDURUR [] / [] |
| kuru koşu | 40.733 | 45.438 | +12 % | kırmızı değişmez YOK / YOK |
| ön izleme (kuru koşudan sonra) | 14.644 | 13.753 | −6 % | DURDURUR [] / [] |
| takaslı devir (uygula) | 40.935 | 44.560 | +9 % | hata yok / yok |
| yeni yıl Mutabakat | 2.034 · 92 / 92 | 2.279 · 92 / 92 | — | aynı |
| devirli Cari Listesi | 441 | 490 | +11 % | EVET |
| devirli cari kartı | 15 | 15 | — | EVET |
| devirli Açık Faturalar | 53 | 51 | — | EVET |
| devirli Alacak Yaşlandırma | 975 | 1.033 | +6 % | EVET |
| devirli cari türü değiştirme | 409 · 4 | 409 · 4 | — | aynı |
| tür işareti | 0 | 1 | beklenen | — |

HIZ OKUMASI (üç parça; geçerli çiftler BA ve AB2):
- Ön izleme: BA'nın +24 %'ü AB2'de YENİDEN ÜRETİLMEDİ (−4 %); aynı işin ikinci ön izlemesi iki çiftte de ±6 % içinde. Ön izleme kod yolu değişen satırlara uğramıyor (runPreview writeOpenings'i
  çağırmaz; obligation-queue'daki değişen satır yalnız invoice_offsets satırı varken çalışır — 100 binlik veride invoice_offsets 0 satır, sqlite ile sayıldı).
- Kuru koşu / takaslı devir: BA +1 % / +3 %, AB2 +12 % / +9 % (değişen tek parça: cari döngüsündeki tür işareti bloğu — cari başına bir Map güncellemesi + 1 archive_refs satırı); kötü parçada
  ~4,5 sn. KUŞKU olarak yazıldı: ikinci çift tutarlı değil (BA'da fark yok), ana oturumun hız kabul ölçümü bu iki yolu yeniden okumalı.
- Devirli Cari Listesi: üç çiftte yeni yavaş (AB 646 / 615 — eski yarı GEÇERSİZ; BA 654 / 549; AB2 490 / 441) — +50…105 ms. Kod yolu analizi: liste değişen hiçbir satırı çalıştırmaz
  (archive_refs'i okumaz — §3b; Mahsup satırı yok; tür reddi yalnız tür değiştirme isteğinde). Açıklanamayan küçük fark; GERİLEME DİYE KANITLANMADI, YOK DİYE DE KANITLANMADI →
  ana oturum hız kabulünde bakmalı. Devirsiz ekranlar üç çiftte de yeni ≤ eski.
- Bütün yanıt özetleri (sha256) üç çiftte eski = yeni; Mutabakat 92 / 92; devir DURDURUR / kırmızı değişmez YOK.

## 12. SONRAKİ DEVİR TURUNA
1. **Devirli Açık Faturalar'ın Açık Alacak'ı (YENİ BULGU, tabanda da).** Aynı carinin yeni yıldaki AÇIK alış faturası, Mahsup olmadan, devir satış kaleminin Kalan'ını düşürüyor: ≤K satış 1.200 +
   05.01 alış 600 → devirsiz Açık Alacak 1.200 / Açık Borç 600; devirli 600 / 600 (sonda: tabanda ve bu turun kodunda aynı sayı). Neden: lib/devir/open-items.mjs kalem Kalan'ını
   routes/invoices.mjs allEntryStates'ten (NET görünüm — karar (5): alış faturası satış borcuna uygulanır) okuyor; devirsiz fatura satırı fatura durumu görünümünden (karşı yönlü iki fatura
   birbirini yalnız Mahsup Et ile kapatır). Etki: devirli Açık Faturalar ve Yaşlandırma (rapor) satırı; cari bakiyesi, Alacak Yaşlandırma özeti, defter DEĞİŞMEZ. Dosya sınırı dışı.
   İş 9 testinde Açık Alacak devirli ↔ devirsiz eşitlikten çıkarıldı (devirsiz 1.180 denetlenir; devirli 600 kaydedilir).
2. **Devirli dosyada ≤K hareketli, bakiyesi 0 cari SİLİNEBİLİYOR** (200; devirsiz eşinde 409 account-has-movements "Bu carinin 2 cari hareketi var. Hareketi olan cari silinmez; …"). Tabanda da.
   Bu turun işareti silmeye bağlanmadı (öneri yamasının movedThrough değişikliği silmeyi 409 period-locked "… yönetici dönem kilidini açmalı" — devirli dosyada çıkmaz cümle — yapardı;
   MK-4 bunu ölçtü). Doğru davranış (devirli = devirsiz → 409 account-has-movements, ya da devrin cümlesi) bir karar / kod turu ister.
3. Cari silindikten sonra (madde 2) işaret archive_refs'te kalır — zararsız (cari yok); Silinenler'den geri yüklenirse tür reddi yine çalışır.

## 13. D5'E
- İş 9 ve KS36-2 kabul akışları (§15) ekran yürüyüşüne girer; D5 Devir Raporu'nda değişiklik yok (işaret rapora yansımaz — tasarım gereği; gerekirse 'devirde satırı yazılmayan ama ≤K
  hareketli cariler' sayısı rapora eklenebilir — öneri, kod yok).

## 14. KÂHİN BAKIMINA GİRDİ (karar metinleriyle)
- BM-D4C4-9 = A: "devirli dosyada Mahsup Et devir kalemiyle alış faturasını kapatmalı (devirli = devirsiz)" — kâhin cari modeli devirli dosyada Mahsup Et'in karşı belgesi devir kalemi
  olduğunda faturanın kapanmasını devirsizle aynı beklemeli (tam / kısmi / silme / ters yön / K+1 kilidi).
- KS36-2 = A (kullanıcı 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — "reddedilir — devirli = devirsiz"): ≤K hareketli, K bakiyesi 0 carinin yeni yılda tür değişikliği reddedilir (409
  devir-account-type, mevcut cümle); hareketsiz ve ilk hareketi K'den sonra olan cari serbest.
- Yeni gözlem (kâhine karar DEĞİL, soru adayı): devirli Açık Faturalar'ın devir kalemi Kalan'ı (§12-1) ve devirli silme (§12-2).

## 15. EKRAN YÜRÜYÜŞÜ İÇİN (ana oturum)
Akış 1 — İş 9: (1) Cari "+ Yeni Cari" X (Müşteri). (2) 10.12.2026 satış faturası 1.000 + KDV %20 = 1.200 (açık). (3) Aralık KDV mahsubu. (4) Yıl Sonu Devri K = 31.12.2026 (takaslı).
(5) Yeni yılda 05.01.2027 X'e alış faturası 500 + KDV = 600 (açık). (6) Alış faturası sayfası → Mahsup Et → karşı belge listesinde 'Borç Yaz' satırı (FIS… 1.200, kalan 1.200) → 600 →
Kaydet. Beklenen: alış faturası "Ödendi", açık 0, ödenen 600, kapatanlarda 'Mahsup 600'; X carisi bakiye 600 (1.200 − 600); 120 = 1.200 − 600 … (hesap mizanında 120 bakiyesi yalnız X ise 600);
Mahsup penceresinde aynı satırın kalanı 600. (7) Mahsup satırını sil → alış yeniden açık 600. Devirsiz eşinde (Dönem Kilidi 31.12) aynı sayılar.
Akış 2 — KS36-2: (1) Cari Z (Müşteri): 05.11.2026 Borç Yaz 100, 20.11 tahsilat 100 (bakiye 0). (2) Cari H (hareketsiz). (3) Devir K = 31.12.2026. (4) Z'nin türünü Tedarikçi yap → ret,
ileti AYNEN §1-2'deki cümle (Sıfır Bakiyeli Cari yerine Z'nin adı). (5) H'nin türünü Tedarikçi yap → kaydedilir. (6) Devirsiz eşinde Z → "Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem)
hareketi var; cari türü değiştirilemez. …" (AYNEN).

## 16. KILAVUZ önerisi
Kılavuza DOKUNULMADI. Öneri (yalnız 'nasıl yapılır'): Yıl Sonu Devri bölümüne bir satır — "Devirden sonra, devredilen yılda hareketi olan carinin türü (bakiyesi sıfır olsa da) değiştirilemez;
farklı türde çalışacaksanız yeni cari açın." Mahsup Et için kılavuz değişikliği gerekmez (davranış devirsizle aynı oldu).

## 17. KURU BİRLEŞİM (`git merge-tree --write-tree HEAD <uç>`; 10.12 ~01:40 UTC, uçlar `git ls-remote` ile okundu)
| uç | sonuç | ağaç | not |
|---|---|---|---|
| claude/epic-thompson-w0lc2l cb6d07bb8 | ÇAKIŞMASIZ | 1128f52b9b11d04c68425ffb1066551808ddd06e | tabandan (fdc1f9dd8) bu yana server/ değişmedi (yalnız belge) |
| claude/ajan-252-kta-x 16408418a | ÇAKIŞMASIZ | 9ac372beb0cfdefa843b39c2f0eda81ebd48bed8 | KTA-X apply.mjs (pruneNewYear POS izi, writeOpenings), routes/accounts.mjs (liste POS izi) değiştiriyor — metin çakışması yok |
| (09.12) epic-thompson 7c43cb207 / kta-x 5460df66c | ÇAKIŞMASIZ | 0c1a6cb34c… / 90623530ee… | önceki uçlar |
Anlamsal okuma: KTA-X archive_refs'e dokunmuyor (farkında 0 geçiş); bekleyen POS izi ≤K satır olarak yeni yılda kalırsa movedThrough zaten doğru döner (tür reddi işaretsiz de çalışır), işaret yalnız
satırsız + hareketli cariye yazılır — iki iz çakışmaz, aynı cariye iki kez ret yolu olur, ileti aynı. Birleşik ağaçta testler KOŞULMADI (ana oturumun işi).

## 18. GÖÇ
GEREKMEDİ — archive_refs (göç 59) alanları yeterli; migrations.mjs dokunulmadı; şema sürümü değişmedi. Eski sürümden gelen veri: v2.5.1'in gerçek koduyla üretilmiş fikstürde (şema 54) zincirleme
göç + devir + tür reddi + Mahsup Et (test/devir-kta-v251.test.mjs) — iki TZ yeşil.

## 19. CI LİSTESİ
`npm test` = `node --test "test/**/*.test.mjs"` — dört yeni dosya (devir-kta-is9-mahsup, devir-kta-ks362-tur, devir-kta-yenile-geri-al, devir-kta-v251) KENDİLİĞİNDEN girer; ci.yml'ye ekleme
GEREKMEZ (ci-kapi-listesi komşu p1'de geçti; beş kaynak tarayıcı yeşil — §9). Fikstür test/fixtures/kta-v251/ (sıkıştırılmış sqlite; Windows dosya adı kuralına uygun — platform-tasinabilirlik p4).

## 20. KULLANICIYA SORULMALI (para / kapama — ders 43; kod / kâhin yanıta kadar kesinleşmez)
S-KTAH-1 — Devirli dosyada Açık Faturalar'ın ≤K satış kalemi, aynı carinin YENİ YILDAKİ açık alış faturasıyla (Mahsup olmadan) düşüyor (§12-1; tabanda da).
  Örnek: ≤K satış 1.200 açık + 05.01 alış 600 açık → devirsiz Açık Alacak 1.200 / Açık Borç 600; devirli 600 / 600. Cari bakiyesi, defter, Alacak Yaşlandırma özeti AYNI.
  A) (ÖNERİ) Devirli = devirsiz: karşı yönlü iki belge birbirini yalnız Mahsup Et ile kapatır; devir kalemi Kalan'ı fatura durumu görünümünden okunur (Açık Alacak 1.200).
     Yaygın programlarda fatura kapama (eşleştirme) belge bazında yapılır, cari bakiyesi ayrı izlenir — bu, devirsiz dosyamızın bugünkü davranışı.
  B) Devirli dosyada net görünüm kalsın (Açık Alacak 600) — devirli ≠ devirsiz, raporlar yıl dönümünde değişir.
  C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
  Kod yeri dosya sınırı DIŞINDA (lib/devir/open-items.mjs, routes/invoices.mjs) → sonraki devir turu.
S-KTAH-2 — Devirli dosyada devredilmiş yılda hareketli, bakiyesi 0 cari SİLİNEBİLİYOR (200); devirsiz eşinde 409 "Bu carinin 2 cari hareketi var. Hareketi olan cari silinmez; …" (§12-2; tabanda da).
  A) (ÖNERİ) Devirli = devirsiz: silme reddedilir, devir cümlesiyle ("… devredilmiş 2026 yılında kaydı var …"; ne yapmalı: pasife alın / yeni cari) — açık Türkçe ileti (DEVİR NEDEN DURDU ilkesi).
  B) Silinebilsin (bugünkü) — arşivdeki 2026 kapanışında cari var, yeni yılda yok; Silinenler'den geri yüklenebilir.
  C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
  Kod yeri: routes/accounts.mjs silme yolu (bu turun dosyasında ama görev 'yalnız tür reddi' diyor) → yanıttan sonra küçük tur.

## 21. BAŞ MİMAR KARARI GEREKİYOR
1. Öneri yamasının `movedThrough`'a işaret eklemesi UYGULANMADI; işaret yalnız tür reddinde (`devirTypeMarked`) okunuyor. Gerekçe: movedThrough silme / Silinenler / kilit izinde de
   kullanılıyor; MK-4 mutantı (işaret movedThrough'da) silmeyi 409 period-locked "… yönetici dönem kilidini açmalı" yaptı — devirli dosyada dönem kilidi olmadığı için çıkmaz cümle.
   Kapsam 'yalnız tür reddi' olduğundan dar yol seçildi; silmenin doğru davranışı S-KTAH-2'nin yanıtına bağlı.
2. §12-1'in düzeltmesi dosya sınırı dışında (open-items.mjs / invoices.mjs) — hangi tura gireceği.
3. Hız kuşkusu (§11): kuru koşu / takaslı devir AB2'de +9…12 % (BA'da +1…3 %), devirli Cari Listesi üç çiftte +50…105 ms (kod yolu değişen satırlara uğramıyor). Ana oturumun hız kabul
   ölçümü bu üç yolu yeniden okumalı; kullanıcının 09.12 14:49 "bu civarlardaysa düzeltme yapmayalım" kararı (BM-HIZ-D2) DALGA 2 yolları içindi — bu tura uygulanıp uygulanmayacağı.

## 22. SONRAKİ SÜRÜME
- Devir Raporu'na 'devirde satırı yazılmayan ama devredilen yılda hareketli cari' sayısı (D5 önerisi, §13) — kullanıcıyı etkiler, karar gerekir; kod yok.

## 23. DOĞRULANMADI
- Excel / Sheets'ten Yükle'nin VAR OLAN cariye tür yazıp yazmadığı: tür reddi yalnız Cari düzenleme isteğinde (routes/accounts.mjs, `input.type !== previous.type`) bağlı; içe aktarma yolu
  okunmadı / denenmedi. `grep 'accounts SET'` ile tür yazan TEK doğrudan SQL routes/accounts.mjs:912 (tür reddinden SONRA); genel kayıt katmanı üzerinden yazan bir içe aktarma
  yolu varsa taranmadı. Yazıyorsa devirli dosyada sıfır bakiyeli carinin türü oradan değişebilir.
- Hız kuşkusu §21-3 (ölçüldü, sebep bulunamadı).
- Birleşik ağaç (ben + KTA-X + çalışma dalı) testleri.

## 24. DENENMEYEN
- İki şirket (BS-9: ikinci şirkette aynı kimlikli cari) — testi yazılmadı.
- Ekran görüntüsü YOK (client değişmedi; iki akış §15'te ana oturumun ekran yürüyüşüne).
- Tam `npm test` (görev gereği yok), e2e (client değişmedi), Windows (CI).
- Hız Europe/Istanbul (yalnız UTC; değişen yol saat diliminden bağımsız).

## 25. COMMIT LİSTESİ VE DAL UCU
(rapor commit'inden sonra son hâli: `git log --oneline fdc1f9dd8..HEAD`, `git ls-remote origin claude/ajan-252-kta-hazir` — son iletide.)
Kod: 0c78edff6 (İş 9 + KS36-2 + testler), 1be6ceb2b (İş 9 testinin ders 59 notu). Kalanı kanıt / rapor.

## 26. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (çalışma ağacı = yedek dalının ucu; eski kopya = `git archive fdc1f9dd8`)
- Yeni testler, iki TZ (yeni: 17 / 17 geçer; taban: 17'nin 13'ü düşer — beklenen nedenler §4):
  `for TZ in UTC Europe/Istanbul; do TZ=$TZ HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kta-$TZ -- node --test --test-reporter=tap test/devir-kta-is9-mahsup.test.mjs test/devir-kta-ks362-tur.test.mjs test/devir-kta-yenile-geri-al.test.mjs test/devir-kta-v251.test.mjs; done`
  (taban kopyasında aynı dört dosya kopyalanıp koşulur — testler değişmedi, düzeltme kodda; ders 51 gerekmez).
- Mutantlar: kanıttaki kta-hazir-mutant.py.txt (`python3 -I mutant.py <MK-n|M9-n>` hedef kopyaya yazar) + kta-hazir-mutant-kos.sh.txt.
- Kâhin: `npm run test:kahin-cari`, `npm run test:kahin-defter` (iki TZ; beklenen 29.806 / 29.806, 187 / 0 fark — taban ile birebir).
- Hız: kanıttaki hiz.sh.txt + olc-kta.mjs.txt (`flock -x -w 3600 /root/destek-ortam/olcum.lock bash hiz.sh UTC "eski yeni" <etiket>`; veri /root/destek-ortam/temiz-100k).
- Komşu: parça listeleri docs/kanit/2026-12-09/kta-hazir-komsu-liste.txt (+ p1..p4).
- Temizlik: kendi kopyalarım silindi (/dev/shm/kta-hazir-tmp, /root/destek-ortam/kta-hazir-eski — yeniden kurmak: `git archive fdc1f9dd8` + node_modules bağı); not defteri kta-hazir/ duruyor.

## 0. NASIL BOZULUR (testten ÖNCE yazıldı; testler bu listeden çıkar)
İş 9 (devirli dosyada Mahsup Et'in karşı belgesi devir kalemi — `devir-<yıl>-kalem-inv:<fatura>` Borç Yaz / Alacak Yaz satırı):
- B9-1 sıra: alış faturası önce / Mahsup sonra (tek yol — Mahsup yalnız var olan faturadan girilir); ikinci alış faturası sonradan.
- B9-2 kısmi + ikinci Mahsup: kalem 1.200'ün 600'ü ilk alışa, 400'ü ikinci alışa, kalan 200 ile üçüncü Mahsup; kalem tükenince aday kaybolur, fazlası 409.
- B9-3 iki ayrı devir kalemi aynı cari (iki ≤K satış) — hangi kalemle mahsup edildiyse o kalem düşer, öbürü değişmez.
- B9-4 aynı adlı iki cari — öbür carinin kuyruğu / faturası değişmez.
- B9-5 Mahsup satırını sil → alış faturası yeniden açık (geri alma).
- B9-6 kilitli dönem: devirli dosyada kilit K (devir tabanı) ve K+1'de kilit (Mahsup'tan sonra) — KİLİT 4b-3 devir dalı (devirB) çalışmalı; devirsiz eşinde Dönem Kilidi K ve K+1.
- B9-7 Devri Geri Al → eski yıl dosyası AYNEN (Mahsup yeni yılda kaldı; eski yılda satış faturası 1.200 açık).
- B9-8 Devri Yenile → kalem kimliği (anahtar) değişir mi; Mahsup'un bağı yenilenen kaleme yönelir mi; alış yine kapalı.
- B9-9 ters yön: ≤K açık ALIŞ faturası (Alacak Yaz kalemi) ↔ yeni yılın SATIŞ faturası, Mahsup satış sayfasından.
- B9-10 karşı belgenin sayfası: devirsiz dosyada Mahsup ≤K satış sayfasından da girilebilir; devirli dosyada ≤K fatura arşivde (sayfa 404) — yalnız yeni faturanın sayfasından.
- B9-11 yarıda kesilen kayıt (Mahsup yazımı tek işlemde; yama yalnız kuyruğun okumasını değiştirir — yazım yolu değişmez).
- B9-12 düzenli ifadenin gevşemesi: devir olmayan satır kimliği 'inv:' anahtarıyla eşleşmemeli (olağan Borç Yaz / Alacak Yaz mahsubu değişmez).
- B9-13 bakiye / 120 / bütünlük denetimi (`invoice:offset`) / Açık Faturalar / Ödeme Durumu / Alacak Yaşlandırma tutarlı.
KS36-2 (devirli dosyada ≤K hareketi olup K bakiyesi 0 olduğu için devir satırı almamış cari):
- BS-1 hareket → sıfır bakiye → devir → tür değiştir (409 devir-account-type, mevcut cümle).
- BS-2 hiç hareketsiz cari → 200 (devirsiz ve devirli).
- BS-3 ilk hareketi K'den SONRA (devirden sonra yeni yılda) → 200.
- BS-4 bakiyeli cari (satır yazılmış) → 409 (assertTypeFree — değişmez; işaret yazılmaz / çift yazılmaz).
- BS-5 Devri Geri Al → eski yıl dosyasında işaret YOK; davranış devirden önceki gibi.
- BS-6 Devri Yenile → işaret yeniden doğru (tek satır, çift değil).
- BS-7 v2.5.1'in GERÇEK koduyla üretilmiş veride devir → aynı ret.
- BS-8 aynı adlı iki cari (biri hareketli sıfır bakiyeli, biri hareketsiz) → 409 / 200.
- BS-9 iki şirket (yalnız okuma — O2 sınaması Tur B'de; bu turda DENENMEYEN).
- BS-10 işaret ortak katmanda (archive_refs): her okuyucu yeni satırla bozulmaz (§ ARCHIVE_REFS OKUYUCU TABLOSU).
- BS-11 devirsiz dosyada Dönem Kilidi 31.12 → 409 period-locked DEĞİŞMEZ.
- BS-12 tür değişikliği dışındaki yollar (silme, geri yükleme) bu turda değişmez (dosya sınırı — yalnız tür reddi).
