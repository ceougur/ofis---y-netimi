# D4a TUR 2 — kısa tasarım ve "Nasıl bozulur?" (2.5.2, devir yeri; TEK BORÇ SIRASI ZİNCİRİ'nin ikinci halkası)

Görev metni `docs/devir/2.5.2-DEVAM/d4a2-istem.txt`. Taban `t252-d4a2-taban` (f8427f47 — `git log --oneline -1` ile doğrulandı). Ölçüt her yerde DEVİRLİ = DEVİRSİZ; devirsiz dosyada
davranış DEĞİŞMEZ (aşağıdaki her kural yalnız devir satırında — `devir_run` dolu satır, devrin `devir-<yıl>-…` kimlikli satırı ya da devir tabanı olan dosyada — çalışır; devirsiz dosyada
bu satırlar / taban YOK, dallar hiç girilmez).

## 0. Ölçülen başlangıç (taban, ortak senaryo `test/fixtures/devir-d4b1-ortak.mjs`, kuru koşu)
Bekleyen sınıfı KIRMIZI, üç değişmez: `yeni-k-oncesi-madde` (7 madde — açık evrakın ≤K `free-in / free-out` maddeleri), `devirli-devirsiz-bekleyen` (101.01 +5.000, 120 Evrak Müşterisi +800,
519 +11.500, 600.90 −1.200, 602.90 −9.100, 649.90 −7.500, 770.90 +500), `mutabakat-yeni-yil` (gl:101, ledger:rule-diff 7, cheque:collections). Kök nedenler (koddan):
1. Açık kalem (`acilis: false`) yeni yılda sıradan Borç Yaz / Alacak Yaz gibi 602.90 / 770.90'a gidiyor (tasarım §3.5 madde 2: B CH / A 519).
2. Açık evrak yeni yılda carisiz görünüyor (≤K cari satırı budandı) → kendi ≤K `free-in / free-out` maddesi (101 / 649.90, 770.90 / 103); devrin "devir" olayı deftere hiç girmiyor.
3. Devir kartı (plans.devir_run) yeni yılda kendi ≤K maddesini (B 120 / A 600.90 toplam) ve tek açılışını (B 519 / A 120 ödenen) üretiyor; kartın kalanı cari net satırında zaten var → +800.

## 1. Kurallar ve yerleri
| Kural | Yer (dosya / işlev) | Devirli = devirsiz nasıl | Devirsiz dosyada neden değişmez |
|---|---|---|---|
| Açık kalem 519 (tasarım §3.5 m.2, N-10) | `routes/ledger.mjs rows()` — devir cari satırı (`devir_run` dolu) türetmeye AÇILIŞ işaretiyle girer; ödeme rolündeki (BM-6) `in / out` devir satırı türetmede `credit / debt` açılış (B CH / A 519 ya da tersi) | yeni yıl CH + 519 = arşivin K bakiyesi (kapanıştan sonra) | `devir_run` boş → dal yok |
| ≤K açık evrak maddesi bastırılır + "devir" olayı açılış (tasarım §3.8, §4.4 m.2) | `routes/ledger.mjs rows()` — `devir` olayı olan evrak `free-in / free-out / free-bounce` ÜRETMEZ; olayın varış durumuna göre K+1 açılışı: alınan portföy 101.01 / 121.01, bankada tahsilde 101.02 / 121.02, verilen ödenecek 103 / 321 (karşı 519); ciroda / karşılıksız: madde yok (bakiye cari açık kaleminde). ≤K tarihli tahsile verme maddesi (`cheque-deposit`) bastırılır | arşiv 101 / 103 / 121 / 321 = yeni yıl açılışı | devirsiz dosyada `devir` olayı yok (göç 55'ten beri yalnız devir yazar) |
| Kart → net pay (tasarım §3.5 m.5, M1e) | DEFTER: `routes/ledger.mjs rows()` — devir kartı (`plans.devir_run`) ≤K madde üretmez (kart maddesi, ≤K kapanış maddesi), tek açılışı (devir `plan_entries`) maddesiz. CARİ DEFTERİ: `lib/accounts.mjs accountLedger` — devir kartı satırı tutarsız iz (Mevcut Borç kartı gibi), devir açılış satırı tutarsız; kalan karttan, bakiye net satırdan. TEK BORÇ SIRASI: `lib/obligation-queue.mjs` ön geçiş — devir kartı ayrı kart olarak (toplam, devir açılışı kart tahsilatı) kurulur, kartın K kalanı (toplam − ödenen) carinin net devir satırından düşülür | kart kalanı, taksitler ve bakiye devirsizle aynı | kart işareti yalnız devirde |
| Netleşme (tasarım §3.5 m.4, BAŞ MİMAR 27.11 (2)) | `lib/obligation-queue.mjs` ön geçiş — carinin devir Borç Toplamı / Alacak Toplamı / Devir Bakiyesi satırları kuyruğa TEK net satır olarak girer | gecikmiş / kalan iki seçenekte aynı | yalnız `devir-<yıl>-cari-` kimlikli satırlar |
| BM-6 (ödeme rolü) | `lib/devir/apply.mjs` — ödeme rolündeki açık kalem `in / out` (ödeme satırı), `due_date` = asıl tarih; kuyrukta vadesi `due_date` (yalnız devir satırı) | kuyruk sırası aynı | yalnız devir satırı |
| BM-T2-1 (bağ yönlendirmesi) — SEÇİLEN: "TYK'ya devir kalemini bağ hedefi olarak tanıtma" | `lib/obligation-queue.mjs` ön geçiş — fatura sınıfı açık kalem (`devir-<yıl>-kalem-inv:…`) kuyruğa faturanın kendi satırı gibi (fatura kalemi `inv:<devir kimliği>`, vade = `due_date`) girer; D4b'nin bağ yazımı (`account_entries.invoice_id` vb. → devir kimliği) bu anahtara tutunur | K sonrası Kapatılacak Fatura / evrak bağı / iade bağı devir kalemine | yalnız devir satırı |
| BM-T2-2 (yazım sırası) | D4b yazımı planın sırasıyla (vade → belge tarihi); kuyrukta eşit vadede yazım sırası (rowid / created_at aynı) | — | — |
| Kilidi Aç tabanın altına inmez (KD2-8) | `routes/ledger.mjs` dönem kilidi ucu — hedef < devir tabanı → 409 DEVİR NEDEN DURDU | — | taban yok |
| Elle Fiş ön denetimi tabanı görür | `routes/ledger.mjs` fiş durumu / ön izleme — tarih ≤ taban → durum metni (iletisi tabanın iletisi) | — | taban yok |
| G-3 KDV açılışının dönem boyutu | göç 58 `vat_openings`; yazan `apply.mjs`; okuyan `routes/ledger.mjs` (türetme: B 190/191 ya da A 391/360 / karşı 519, açılış sınıfı) ve `routes/tax.mjs` (KDV Özeti — devreden 190 ve dönemli 191 / 391) | KDV Özeti ve Ocak mahsubu aynı | tablo boş |
| G-4 arşiv başvurusu | göç 59 `archive_refs`; yazan `apply.mjs` (kapanmış ≤K belgeye yönelen bağ — bugün '' yapılıp listede kalıyordu) | bağın kaybolmaması | tablo boş |
| Cari türü (S-D4A1-1 = A) | cari türü değişimi yolu — devir satırı olan cari → 409 | 120 / 320 tutarlı | devir satırı yok |
| Eksik yollar (BM-DKDV (1)–(4)) | Kasa Açılışı, Cari Düzenle vade, Excel / Sheets çek + taksit, Tablodan Aktar, kart kapama, çek girişleri, Alacak Yaşlandırma | — | taban / devir satırı yok |

### 1.1 Bağ yönlendirmesi — iki biçim (BAŞ MİMAR DEĞERLENDİRSİN)
- (a) "Devir belgesi": faturanın kimliğiyle ayrı açılış kaydı (yeni tablo ya da `invoices`'a devir türünde satır). Artısı: Kapatılacak Fatura seçicisi / fatura ekranları belgeyi görür. Eksisi:
  fatura tablosuna para dışı satır — e-Belge, numara tabanı, KDV, raporlar her yerde ayırmak zorunda (geniş yüzey).
- (b) SEÇİLEN (öneri): "TYK'ya devir kalemini bağ hedefi olarak tanıtma" — tek borç sırası, fatura sınıfı devir kalemini faturanın kendi kalemi gibi kurar; D4b'nin bağ yazımı zaten devir
  kimliğini yazıyor. Fatura tablosu ve raporlar DEĞİŞMEZ. Eksisi: yeni yılda Kapatılacak Fatura seçicisi eski faturayı listelemez (yeni bağ kurulamaz — D5 / sonraki tur; raporda).

## 2. G-3 / G-4 şeması
- 58 `vat_openings(id TEXT PK, account TEXT, period TEXT, minor INTEGER, date TEXT, devir_run TEXT, created_at TEXT)` + dizin (devir_run). Sınıflama `D` benzeri: yeni yılda `budanir` (bir
  sonraki devirde ≤K) — plan okuyucu: `{ sinif: "B", date: "t.date" }`; uygulayıcı: `{ arsiv: "budanir", yeniYil: "budanir" }`.
- 59 `archive_refs(id TEXT PK, devir_run TEXT, src_table TEXT, src_id TEXT, field TEXT, year TEXT, doc_no TEXT, doc_date TEXT, archive_id TEXT, created_at TEXT)`. Sınıflama: aynen kalır
  (`{ arsiv: "aynen", yeniYil: "aynen" }`, plan okuyucu `A` sınıfı tarihsiz).
- İkisi de göçle AYNI commit'te sınıflamaya girer (BM-D4A1-1 = A); şema kapısı + geri yükleme + v2.5.0 / v2.5.1 gerçek kodundan zincirleme göç testi.

## 3. Bilerek YAPILMAYAN / sonraki tura (gerekçeli)
- BM-D4B2-5 (K'den sonra ters kaydedilmiş ≤K fiş, G-4 ile): fiş defteri değiştirilemez (göç 46 tetikleyicileri) ve "ters kaydın asıl fişi" denetimi `ledger-vouchers.mjs voucherProblems`'ta —
  bu turda o dosyaya yalnız G-3 izni var → ön denetimin bugünkü DURDURUR maddesi KALIR (görev metni izin veriyor); 'D4a TUR 3'E'.
- Şüpheli (128 / 129) ≤K bastırma: ikinci yükleyici (`lib/bank/doubtful.mjs`, SQL ikizi) dosya sınırı dışında → ölçülür, 'D4a TUR 3'E'.
- S-SUR7-1, S-DKDV-1, S-D4B2-1, S-D4B1-1 yanıtlanmadı → bugünkü davranış AYNEN.

## 4. Nasıl bozulur? (testler buradan)
1. Sıra değiştir: açık kalem / net satır / kart açılışı / K+1 kullanıcı satırı farklı yazım sırasında — bakiye, kalan, gecikmiş değişmemeli.
2. Sil + aynı adla yeniden aç: devirli cari silinip aynı adla yeni cari — yeni carinin satırı devir satırı sayılmamalı (devir_run boş; kimlik `devir-` değil).
3. İki şirket: 001 devirli, 002 devirsiz — 002'de dallar girilmez (devirsiz fark testi).
4. K günü / K+1: K tarihli evrak olayı / tahsile verme bastırılır, K+1 olay deftere girer; aynı gün devir satırı ↔ kullanıcı satırı (ders 31).
5. Kilitli / kilitsiz: canlı kilit K'den sonra ((K, kilit] yeniden donar) — bastırma kilitli dönemde Kural Değişikliği Farkı doğurmamalı.
6. Geri Al → yeniden devir (d4c1 §13): takas şartı aynı ölçütle.
7. Yedek geri yükleme: devirli dosyanın yedeği → `vat_openings` / `archive_refs` aynen.
8. Eski sürüm verisi: v2.5.0 / v2.5.1 dosyası → 58 / 59 göçü → tablolar boş, defter / kuyruk aynı.
9. Şirket Verisini Sıfırla: taban korunur; yeni tablolar boşalır (para tablosu gibi).
10. İki kişi aynı anda: kilit / kart / tür değişimi aynı anda — ret iletisi tutarlı (tek yazım işlemi).
11. Gece yarısı İstanbul ↔ UTC: `plan_imports` budaması UTC güne göre — 01.01 00:30 İstanbul (= 31.12 21:30 UTC) yüklemesi ölçülür (iki TZ).
12. Açık kalemli / evraklı / KDV'li şirkette takaslı devir: önce 'bekleyen' ile durur, sonra geçer; değişmez tablosunun bütün sınıfları.

## 5. Uygulanan (tur sonu — koddan; §1'deki plandan sapmalar burada)
- §2 düzeltme: `archive_refs` plan okuyucu sınıfı `D` (tarihsiz, aynen kalır), uygulayıcı `{ arsiv: "aynen", yeniYil: "aynen" }`; `vat_openings` dizini `(account, period)`; ikisi göçle AYNI commit'te (BM-D4A1-1 = A).
- Defter rotası (`routes/ledger.mjs`): açık kalem 519; devir evrakının ≤K maddesi bastırılır, "devir" olayı K+1 açılışı (canlıysa); tahsildeki evrakın ≤K tahsile verme günü K+1'e alınır, K'de
  kapanmış tahsil maddesi düşer; devir kartı (KG-5) kart → net pay (carili / kapsayan kart Mevcut Borç gibi, carisiz kart tek açılışla); KDV açılışı (`vat_openings`) fiş benzeri açılış maddesi
  (B 190 / 191 ya da A 391 / 360, karşı 519) ve beklenen tutarlara ek; Kilidi Aç / Kilidi Kaldır tabanın altına inmez (409 `devir-base-lock`, DEVİR NEDEN DURDU ileti alanlarıyla; kilit
  görünümü `unlock.allowed=false` + neden); Açılış Eşleştirme fişi ≤K tarihli olamaz (409 `devir-closed`).
- Cari defteri (`lib/accounts.mjs accountLedger`): devir kartı satırı tutarsız iz ("Taksit Planı (devir)"), devir açılış satırı tutarsız; K'den önce kapanmış kartın vazgeçilen kalanı yazılmaz.
- KDV (`routes/tax.mjs`): devreden 190 açılış gününün bir önceki gününe (önceki dönemden devreden), dönemi ≤K olan 191 / 391 açılışı yeni yılın aylarına girmez.
- Eksik yollar: cari türü (S-D4A1-1 = A; 409 `devir-account-type`), Cari Düzenle açılış vadesi ve Kasa Açılışı (409 `devir-row`), devir kartı silme / tutar / cari / Kayıt Tarihi (409
  `devir-row`; Kayıt Tarihi ≤K kartta önce `devir-closed`), K'de kapanmış kartın yeniden açılması (409 `devir-closed`), Excel / Sheets çek ve taksit (Tablodan Aktar aynı yükleme yolu)
  yüklemesinde ≤K satır nedeniyle ATLANIR (kalan yazılır); çek kartının ana alan notu devir cümlesiyle.
- YAPILMADI (raporda 'D4a TUR 3'E'): tek borç sırası ön geçişi (netleşme, kart → net pay'in TYK tarafı, BM-6, BM-T2-1 / BM-T2-2), Ödeme Sözü, POS 108.NN, BM-K2-1 adımı, ön izleme bilgileri,
  Devri Yenile okuyucu arayüzü. Gerekçe: para çekirdeği; bu turda defter rotası + eksik yollar + G-3 / G-4 kanıtla kapatıldı, kuyruk değişikliği eski kodla fark testi ve kâhin
  karşılaştırması isteyen ayrı bir halka.

## 6. Takas şartının 'bekleyen' sınıfı — KARAR: KALIR (kaldırılmadı, boşaltılmadı)
- Ortak senaryoda D4a tur 1'in iki bekleyen değişmezi (`yeni-k-oncesi-madde`, `devirli-devirsiz-bekleyen`) bu turda YEŞİL; `mutabakat-yeni-yil` hâlâ KIRMIZI (gl:120 −800, party:accounts
  1 cari, opening:519 −11.500) — kök neden bu turun dosya sınırı DIŞINDAKİ iki yükleyici: Cari Listesi kart bakiyesi (`routes/accounts.mjs list` — plans özetiyle; kart → net pay'i bilmiyor;
  bu turda o işleve dokunma girişimi reddedildi) ve 519 beklenen tutarı (`lib/ledger-opening.mjs openingCounterpart` — devir satırını / devir evrak olayını / KDV açılışını saymıyor, devir kartı
  açılışını sayıyor). KDV'li şirkette kalan tek kırmızı opening:519 (+1.800; aynı yükleyici).
- Sınıf boşaltılırsa takas yeni yılda Mutabakat'ı kırmızı bir dosya açar; sınıf kaldırılırsa aynı. Bu yüzden 'bekleyen' KALIR, takas DURUR (S-D4B2-1 de yanıtsız). Sınır dışı iki yükleyici
  düzelince (D4a TUR 3'E) sınıf boşalır; o zaman kaldırma kararı (D4b DÜZELTMESİNE) ölçümle verilir.
- Geri Al → yeniden devir bu turda koşulmadı (D4c TUR 2'nin dosyası; DENENMEYEN).
