# DEVİR KOD TURU B (KTB) — RAPOR

Taban: t252-ktb-taban = a95d08a5f (doğrulandı: `git log --oneline -1`). Yedek dalı: claude/ajan-252-ktb.

SÜREN KOŞU: yok (kâhin UTC parçası bitti; İstanbul parçası ana oturumun 'bitir ve raporla' iletisi üzerine başlatılmadı).

## 0. TABAN YEŞİL Mİ (iki TZ)
Değişecek alanın testleri (KDV mahsup / ön denetim / KDV Özeti zinciri / O1 / O2 / yaşlandırma / sıfırlama) — 11 dosya, 44 test:
devir-d4a8-kdv-mahsup, devir-d4a9-kdv-ileti, devir-d4a10-kdv-kapsam, devir-d4c4-kdv, devir-d4a13-o1, devir-d4a13-o2, devir-d4a11-yaslandirma,
devir-d4c4-sifirla-kilit, devir-d4a13-sifirla-kapsam, c7b-sifirla-kdv-mahsup-250, kdv-ozeti-zincir-251.
| Koşu | TZ | Sonuç |
|---|---|---|
| ktb-taban0-utc | UTC | GEÇTİ 44/44 |
| ktb-taban0-ist | Europe/Istanbul | GEÇTİ 44/44 |
Kanıt: docs/kanit/2026-12-10/ktb-taban0-*.

## (a) 'SIRAYLA MAHSUP ET' — kod bitti (3790a0b00, 3b88ba0de); kanıt adımları (eski kod kırmızısı ayrı kopyada, mutant, hız, kâhin, komşu) sonra
- Sunucu: GET/POST /api/workspace/tax/vat-offset/sequential; GET vat-offset yanıtına `sirayla` { gorunur, yil, aylar, pasifNeden }. Tek ay mahsubu `writeOffset`'e alındı (tek ay ucu ve düğme AYNI işlev).
- Onay planı yazımsız: `preview(month, ctx)` — önceki ayların fişi defterin satırlarıyla (vatOffsetLines) bellekte eklenir; plan = yazılan (test).
- Ön denetim: eski 'ne yapmalı' cümlesi AYNEN + düğme adımı (yalnız düğmenin yılı = devredilen yıl).
- İstemci: hof-tax.js düğme + onay + sonuç pencereleri; e2e senaryo-ktb-sirayla-mahsup-252 (UTC 19/19).

## (d) TUR 11'in iki kabulü — test 8715f4030 (tabanda Nakit Akış'ta KIRMIZI = BULGU), düzeltme c74bdf393
- (d)(a) v2.5.1 fikstüründe (test/fixtures/d4a6-v251) devirli Alacak Yaşlandırma: 'Şüpheli Müşteri' dışında bütün cariler devirli = devirsiz (iki seçenek). BULGU (kodlanmadı — BAŞ MİMAR KARARI
  GEREKİYOR): devrin şüpheli alacak satırı (`devir-2026-supheli-<kayıt>`, 1.300, vadesiz, 01.01.2027) devir gününden yaşlanıyor → devirli 1–30 Gün 1.300 + 90+ 500; devirsiz 90+ 1.800
  (borç 01.09.2026). Toplam / Toplam Gecikmiş / Şüpheli / Vade Gecikme aynı. Test bu carinin dilimlerini karar gelene kadar karşılaştırma dışında tutar (diğer sütunlar eşit olmalı).
- (d)(b) Nakit Akış: 'Faturasız Cari Alacağı' satırı yalnız Cari görüntüleme yetkisi olmayan gözde çıkıyor (TUR 11 verisi yönetici gözüyle okunduğu için satır hiç yoktu). BULGU (düzeltildi,
  overview.mjs ~15 satır): o gözde devrin fatura kalemi — satış 'Faturasız Cari Alacağı' sayılıyor, geçen yılın açık ALIŞ faturası (v2.5.1 verisinde Mal Tedarikçisi 1.200) projeksiyondan
  HİÇ çıkmıyordu (devirsizde 28.12.2026 çıkış). Şimdi o gözde devirsizdeki gibi Satış / Alış faturası. Yönetici gözünde kalem cari kalemi (Vade Takip'le aynı; değişmedi).
- Kesif çıktıları (not defteri): /root/destek-ortam/ktb/kesif/d-ilk.txt (taban — 6 kırmızı), d-iki.txt (düzeltmeyle 8/8), nakit.txt, supheli.txt.

## (c) O2 iki şirket — test 911ac88fc (tabanda da yeşil beklenir — bulgu yok)
- 002 sıfırlaması 001'in dosyasında yalnız işlem geçmişine 'company.reset' (entity 002) satırı ekler — tasarım (lib/ledger-vouchers.mjs notu: 001 ortak katman). Dosya özeti bu yüzden
  bayt bayt aynı OLAMAZ; test bütün tabloları satır satır karşılaştırır (tek fark o iz).
- Sıfırlamadan sonra Devri Geri Al: ön bilgi durmaz, sıfırlamanın sildiği devir sonrası kayıtları 'silinen' sayar (movements 5, all 8), Geri Al devir öncesi hâli kurar (Mutabakat yeşil).

## (b) Mutabakat — kilit günündeki cari bakiyeleri — ölçüm 621588c66, kod + test 45beeecd2
YANLIŞ ALARM TABLOSU (betik test/fixtures/ktb-kilit-cari-olcum.mjs; denetimle AYNI hesap; ham çıktı docs/kanit/2026-12-10/ktb-b-yanlis-alarm/*.jsonl):
| veri | TZ | kilit günü | cari | farklı cari | süre (ms) |
|---|---|---|---|---|---|
| v2.5.1 gerçek verisi (d4a6-v251) kilitsiz — kilit yok, denetim koşmaz | UTC / İst | — | 7 | — | — |
| aynı, 'kilit bu gün olsaydı' | UTC / İst | 30.06 · 30.09 · 30.11 · 31.12.2026 | 7 | 0 | 3–4 |
| v2.5.1 gerçek verisi, 30.11.2026'ya kilitli (programın ucu) | UTC / İst | 30.11.2026 | 7 | 0 | 4–8 |
| v2.5.1 gerçek verisi, programın KENDİ devrinden sonra (devirli) | UTC / İst | 31.12.2026 (+ varsayım 03.01.2027) | 7 | 0 | 3 |
| O1 sınıf (a) (v2.4.9'da kilitli → v2.5.1) | UTC / İst | 30.11.2026 | 1 | 0 | 2–5 |
| O1 sınıf (b) (v2.5.1'de kilitli) | UTC / İst | 30.11.2026 | 1 | 0 | 2 |
| 100 bin veri (temiz-100k, şirket 001), kilit konarak | UTC / İst | 31.12.2025 | 1.484 | 0 | 3.988 / 3.667 |
| aynı, varsayım | UTC / İst | 31.12.2023 · 31.12.2024 · 30.06.2026 · 08.10.2026 | 1.484 | 0 | 3.037–3.966 |
| bekleyen POS'lu devirli (senaryo) | UTC / İst | — | — | ÖLÇÜLEMEDİ: bu tabanda ön denetim 'pos-bekleyen: Bankaya Geçmemiş POS Tahsilatı Var' ile durur (beklenen — KTA-X yok) | — |
Betik süresi 100 binde canlı türetmeyi (ledger.build) de içerir; denetimin kendisi Mutabakat'ın hazır türetmesini kullanır (hız tablosunda ayrıca).
Yanlış kırmızı 0 → kodlandı. Tasarım: YALNIZ tam taramada (açılış, Mutabakat Testi, arka plan taraması) ve kilit varken; YALNIZ ayrışınca görünür (ok: false, sapma). Ad
"Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi)"; ipucu "Kilitli dönemde carinin defteri ile cari ekstresi ayrıştı: N carinin GG.AA.YYYY günündeki bakiyesi Ana Defter'de
ve Cari Ekstresi'nde farklı. …". Mutabakat ekranı adı / ipucunu sunucudan alır — istemciye dokunulmadı.
Test test/devir-ktb-kilit-cari.test.mjs (3): sağlıklı sınıf (a) / (b) → satır yok, başarısız denetimler aynı; O1 sınıf (a)'nın gerilemesi (carinin satır okuyucusu süreç içinde sarılıp
600'ü 15.06'ya taşır) → satır kırmızı, fark 600, 'party:accounts' yeşil. Tabanda: 2/3, kırmızının nedeni 'satır yok: ["ledger:rule-diff"]' (okundu).

### BİRLEŞİK SINAMADA KOŞULACAK (KTA-X + KTB)
`TZ=UTC node test/fixtures/ktb-kilit-cari-olcum.mjs --pos-bekleyen --ad pos-bekleyen` ve `TZ=Europe/Istanbul …` — beklenen: '"tur":"kilit","kilit":"2026-12-31" … "farkli":0'
(bu tabanda 'ön denetim durdurdu' çıkar). Ek: `--veri test/fixtures/d4a6-v251/<dosya> --devir`; 100 bin: `--veri /root/destek-ortam/temiz-100k/data --parola Kapi-Olcum-2026!
--kilit-koy 2025-12-31` (TMPDIR not defterinde — kopya ~300 MB). Beklenen yanlış kırmızı 0.

### BAŞ MİMAR'A BİLGİ — kırmızıyken yazım yolu
Satır kırmızıyken açılış tabanına girer; ailesi lib/integrity-scope.mjs familyOf'ta tanımsız → "all" → her yazım tam kapıya düşer (engellemez — tam kapı bu denetimi koşmaz; yalnız yavaşlar).
Aynı durum öbür tam tarama denetimlerinde de var (opening:review, ledger:snapshot). 'party' ailesine almak integrity-scope.mjs ister (DOSYA SINIRI dışı) → SONRAKİ DEVİR TURUNA.

## O2 İKİ ŞİRKET TABLOSU (test/devir-ktb-o2-iki-sirket.test.mjs; her satır iki kipte (hareketler / hepsi) ve iki TZ'de GEÇTİ — eski kodda da GEÇTİ = bulgu yok)
| Adım | 001 özeti | 002 sayıları | Beklenen | UTC / İst |
|---|---|---|---|---|
| Kurulum: 001 devirsiz (temel senaryo); 002 devirli (temel senaryo + Aralık alış 4.000 + %20 açık, Aralık satış 1.000 + %20, Aralık mahsubu, kasa ödemesi 1.500, Ocak satışı 2.000 + %20) → programın devri; 002 kilidi 03.01.2027 | — | Mutabakat yeşil; açılış tabloları (vat_openings, payment_openings) > 0 | ön koşul | ✓ / ✓ |
| 002'de Şirket Verisini Sıfırla | tablo tablo döküm: YALNIZ işlem geçmişine 'company.reset' (002) satırı; mantıksal özet aynı; Cari Listesi / Hesap Mizanı / KDV Özeti / Mutabakat aynı | açılış tabloları 0; cari hareket 0; kilit 03.01.2027 → 31.12.2026 (devir tabanı), kilit olayı [kilitlendi 03.01.2027 → 31.12.2026]; Mutabakat yeşil; zorunlu yedek adı var | F tablosu | ✓ / ✓ |
| Zorunlu yedekten geri yükleme | yine yalnız işlem geçmişi farkı | Cari Listesi, Hesap Mizanı (Ocak), KDV Özeti (Ocak), Mutabakat = sıfırlamadan önceki; açılış tabloları geri | önceki sayılar | ✓ / ✓ |
| Sıfırlamadan sonra Devri Geri Al | özet aynı | ön bilgi durmaz (neden yok, eklenen 0, silinen 5 / 8); Geri Al biter; Mutabakat yeşil; Kapalı Müşteri 3.889, O2 Tedarikçisi −4.800; devir satırı 0 | d4c2 §A a3 | ✓ / ✓ |
Not: '001 bayt bayt aynı' sağlanamaz ve sağlanmamalı — 001 ortak katman, sıfırlama izi oraya yazılır (tasarım). İletiler iletiDenetimi'nden geçti (iç kod / İngilizce yok).

## TUR 11 KABUL TABLOSU
| Kabul | Veri | Karşılaştırma | Taban | Sonra |
|---|---|---|---|---|
| (d)(a) devirli Alacak Yaşlandırma | v2.5.1'in gerçek koduyla üretilmiş fikstür (d4a6-v251), iki seçenek | her cari dilimleri ('Faturasız' hariç) + özet devirli = devirsiz | Şüpheli Müşteri dışında AYNI; Şüpheli Müşteri dilimleri FARKLI (aşağıda) | aynı (kod yok — BAŞ MİMAR KARARI GEREKİYOR) |
| (d)(a) Nakit Akış (aynı veri) | aynı | yetkisiz gözde cari akışları (kaynak dahil) devirli = devirsiz; yönetici gözünde gün / tutar / yön | KIRMIZI: yetkisiz gözde Mal Tedarikçisi 28.12.2026 1.200 çıkış yok, Yıl Müşterisi 700 'Faturasız' | GEÇTİ (overview.mjs) |
| (d)(b) 'Faturasız Cari Alacağı' | ayırt edici veri (F1 Dekontlu Cari, F2 Vadeli Dekontlu Cari, F3 Fatura ve Dekont), iki seçenek | Faturasız satırları (cari, gün, tutar) devirli = devirsiz (≥ 5 satır); yönetici gözü küme | KIRMIZI | GEÇTİ |

## DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?)
| Test | Olası yanlış yol | Bu veride sonuç |
|---|---|---|
| (d)(b) Faturasız | eski sıra (devir satırı önce dağıtılır) | F1'in 1.400 @ 01.10 satırı yerine 300 @ 01.01.2027 + 1.100 @ 01.10 → kırmızı (mutant d1 kırmızı) |
| (d)(b) | devir kalemi fatura sayılmaz (taban) | yetkisiz gözde Satış faturası yerine Faturasız → kırmızı (mutant d2) |
| (d)(a) | vade yerine devir günü | Şüpheli Müşteri dışı carilerde dilim kayar → kırmızı; Şüpheli Müşteri bu yüzden ayrık (karar bekliyor) |
| (b) kilit-cari | bugün / yalnız tutar | kırmızı (mutant b1 / b2) |
| (a) sırayla | önceki yıl / geri alma / çift fiş | kırmızı (a1 / a3 / a2b) |

## DEVİR NEDEN DURDU — değişen ileti (önce / sonra, AYNEN; mahsupsuz ay iletisi, 'ne yapmalı' — yalnız düğmenin yılı = devredilen yılsa)
ÖNCE: ["Devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın."]
SONRA: ["Devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın.", "Ya da Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresindeki Sırayla Mahsup Et düğmesiyle 2026 yılının mahsubu yapılmamış aylarını ilk aydan başlayarak tek seferde mahsup edin, sonra devri yeniden başlatın."]
Sırayla Mahsup Et'in kendi iletileri: yıl devredildiyse "<yıl> yılı devredildi; Sırayla Mahsup Et kullanılamaz. Geçen yılın mahsubunu düzeltmek için Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi kullanın."; başka yıl "Sırayla Mahsup Et yalnız geçen yılın (<yıl>) mahsubu yapılmamış aylarını mahsup eder."; durunca "<Ay Yıl> ayında durdu: <tek ay ucunun engel cümlesi>".

## KANIT — eski kod kırmızısı (ayrı seyrek kopya /dev/shm/ktb-eski = t252-ktb-taban; yalnız YENİ test dosyaları + beklentisi değişen devir-d4a8-kdv-mahsup kopyalandı)
| Koşu | TZ | Sonuç | Kırmızının nedeni (okundu) |
|---|---|---|---|
| ktb-eski-UTC | UTC | 13/26 kırmızı | sirayla: "yanıtta 'sirayla' yok (taban)", "kanca yok (taban)", POST .../sequential 404; d4a8: 'ne yapmalı'da düğme adımı yok; tur11: yetkisiz gözde 'Mal Tedarikçisi · 28.12.2026 · 1.200 çıkış · fatura' yok; (d)(b): Faturasız satırları farklı; kilit-cari: 'satır yok'; O2: 4/4 yeşil (bulgu yok — beklenen) |
| ktb-eski-Eur | Europe/Istanbul | 13/26 kırmızı | aynı |
| ktb-yeni-UTC / -Eur | iki TZ | 26/26 GEÇTİ | — |
| ktb-e2e-sirayla-Eur / -UTC | iki TZ | 19/19 GEÇTİ | — |
Kanıt: docs/kanit/2026-12-10/ktb-eski/, ktb-yeni-*, ktb-e2e-sirayla-*. Not: görev metni tabanı t252-d2-birlesim diyor; benim tabanım t252-ktb-taban (a95d08a5f — BM-KTB-0 belge commit'i, çalışma dalının ucu).

## MUTANT TABLOSU (ayrı kopya /dev/shm/ktb-mut; uygulayıcı docs/kanit/2026-12-10/ktb-mutant/mut.py; iki TZ)
| Mutant | Dosya | Test | UTC | İstanbul | Kırmızının nedeni |
|---|---|---|---|---|---|
| a1 önceki yıla dokunur (ay süzgeci yıl ≤) | routes/tax.mjs | ktb-sirayla | 4/6 kırmızı | 4/6 kırmızı | önceki yıl fişi / plan sayıları |
| a2 aynı ayı iki kez (işlem içi etkin fiş denetimi kalkar) | routes/tax.mjs | ktb-sirayla (ilk hâli) | YAŞADI 6/6 | YAŞADI 6/6 | tek ay ön izlemesinin kendi engeli çift fişi zaten önlüyor; fark: öbür isteğin yazdığı ayda istek 'durdu' ile kesiliyor |
| a2b aynı mutant, güçlendirilmiş test (durdu yok + atlanan ≥ 1) | routes/tax.mjs | ktb-sirayla | 5/6 kırmızı | 5/6 kırmızı | "a durdu: Haziran 2026 zaten mahsup edildi…" |
| a3 engelde önceki ayları geri alır | routes/tax.mjs | ktb-sirayla | 5/6 kırmızı | 5/6 kırmızı | 'Mart KALIR' testi |
| b1 kilit günü yerine bugün | lib/integrity.mjs | ktb-kilit-cari | 1/3 kırmızı | 1/3 kırmızı | 'satır yok' |
| b2 yalnız tutar (tarihsiz toplam) | lib/integrity.mjs | ktb-kilit-cari | 1/3 kırmızı | 1/3 kırmızı | 'satır yok' |
| c1 002 sıfırlaması 001'in dosyasına dokunur | app.mjs | ktb-o2 | 4/4 kırmızı | 4/4 kırmızı | 001 tablo farkı |
| d1 devir satırı yine önce (summaryLast kalkar) | lib/receivable-aging.mjs | ktb-tur11-kabul | 4/8 kırmızı | 4/8 kırmızı | dilimler + Nakit Akış farkı |
| d2 overview düzeltmesi geri (taban dosyası) | routes/overview.mjs | ktb-tur11-kabul | 4/8 kırmızı | 4/8 kırmızı | yetkisiz gözde Satış / Alış faturası yok |
b1 / b2 donmuş satırların SQL toplamıyla yazılan son kodda (1470bd458) YENİDEN uygulandı (mut.py güncellendi) — iki TZ'de yine 1/3 kırmızı, neden 'satır yok'.
Yaşayan mutant: yok (a2'nin testi güçlendirildi — 4c945c8c5). Kanıt: docs/kanit/2026-12-10/ktb-mutant/.

## HIZ (ders 47 / 52 / 53 (a); temiz 100 bin verisi /root/destek-ortam/temiz-100k, kopyası her koşuda yeniden; ÖZEL ölçüm kilidi `flock -x`; eski = /dev/shm/ktb-eski (taban), yeni = KTB ağacı; UTC eski→yeni, İstanbul yeni→eski; her koşudan önce /proc/loadavg 1,2–1,8 / 4 çekirdek → GEÇERLİ)
Ölçüm 1 = ilk kod (cari tarafı defterden türetir); 2 = donmuş defter satırlarının SQL toplamı (1470bd458); 3 = Sırayla'da olay döngüsüne sıra (8b2b3cc87; yalnız kilit / Mutabakat / Sırayla). ms; 'en çok' = olay döngüsü en uzun blok.
| Yol (değişen dosya) | Eski (taban) | Yeni — ölçüm 1 | Yeni — ölçüm 2 | Yeni — ölçüm 3 | Hüküm |
|---|---|---|---|---|---|
| KDV Mahsup ön izleme (tax.mjs — yanıta 'sirayla') | 2.843–3.647 | 2.960–3.677 | 2.926–3.311 | — | aynı |
| Sırayla Mahsup Et, 10 ay (tax.mjs) ↔ eski eşdeğeri 12 tek ay POST | 70.285–75.803; en çok 3.316–3.672 | 19.868–20.599; en çok 4.238–4.247 | 21.004–22.047; en çok 4.509–5.239 | 20.491–21.343; en çok 2.953–3.037 | toplam ~3,5 kat hızlı; en uzun blok sıra verdikten sonra eskiden KÜÇÜK |
| Devir ön izleme (preflight.mjs) | 11.961–14.839 | 12.832–14.521 | 12.946–14.913 | — | aynı (gürültü içinde) |
| Nakit Akış yönetici (overview.mjs) | 2.580–3.979 | 2.732–4.195 | 2.615–4.288 | — | aynı |
| Nakit Akış Cari yetkisiz göz (overview.mjs — devir fatura kalemi) | 2.458–3.162 | 2.575–3.285 | 2.525–2.827 | — | aynı |
| Dönem kilidi koy 31.12.2025 | 5.420–6.449 | 5.338–5.868 | 5.767–6.494 | 5.740–5.828 | aynı |
| Mutabakat tam tarama, süreç içi run() (integrity.mjs) | 6.572–7.812 | 8.671–9.546 | 8.067–9.355 | 7.817–8.536 | KÖTÜLEŞTİ ~+1,4 sn (ölçüm 3 ortalama eski 6,99 → yeni 8,35 sn; ~%19) |
| Mutabakat API sıcak (2. / 3. çağrı) | 6.765–7.829 | 7.834–9.983 | 7.834–9.323 | 8.180–8.637 | KÖTÜLEŞTİ ~+1 sn |
| Mutabakat API ilk (soğuk) | 16.122–18.202 | 17.825–18.035 | 16.795–19.516 | 18.140–19.079 | ~+1 sn (soğuk gürültüsü içinde) |
Yazım yolları (her kayıtta çalışan dar Mutabakat) DEĞİŞMEDİ: yeni denetim yalnız tam taramada (`!touched`) koşar.
Neden (prof.jsonl): yeni denetimin süresinin ~%90'ı cari tarafındaki `allLedgers()` (bütün carilerin ekstre satırları, 100 bin veride ~1 sn); defter tarafı SQL ile ~0,1 sn (ilk kodda ~1 sn).
Sırayla'nın ilk ölçümlerdeki en uzun bloğu (4,2–5,2 sn > eski 3,3–3,7) kapının defter türetmesi ile ilk ayın yazımının aynı turda birikmesindendi; 8b2b3cc87 araya bir sıra verdi → 2,95–3,04 sn.
Kanıt: docs/kanit/2026-12-10/ktb-hiz/ (hiz-1/2/3 .jsonl, hiz.mjs, hiz.sh, prof.mjs, prof.jsonl).

## KOMŞU (ders 10 / 58 / 60; KTB ağacı, son kod 8b2b3cc87 + belge commit'leri; iki TZ; kanıt docs/kanit/2026-12-10/ktb-komsu/, betik komsu.sh)
| Parça | Kapsam | UTC | İstanbul | Süre (sn) |
|---|---|---|---|---|
| P1 (ders 60) | mutabakat-213, mutabakat-araci-uyari-250, mutabakat-cekirdek, mutabakat-yil-donumu, banka-210-mutabakat-araci, guvenilirlik-221-{ariza, bulgular, goc, rastgele, tatbikat} | 60/60 GEÇTİ | 60/60 GEÇTİ | 81 / 96 |
| P2 (ders 58 kaynak tarayıcılar) | lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci | 73/73 | 73/73 | 2 / 2 |
| P3 (Nakit Akış / raporlar — overview.mjs) | projeksiyon-vade-246, defter-243-raporlar, raporlar-210-banka, banka-210-nakit-akis-k10, nakit-akis-{ileri-tarihli-yol, kasa-mm6, sekme-30e}, tyk-* (7) | 197/197 | 197/197 | 23 / 22 |
| P4 (KDV / mahsup — tax.mjs, preflight) | c7b-* (4), defter-243-vergi, devir-d4a9/d4a10/d4c4/d4a6/d4a12/d4a2/d4a3/d3 KDV ve ileti testleri, kdv-ozeti-zincir-251 | 80/80 | 80/80 | 24 / 25 |
| P5 (sıfırlama / şirket / donmuş defter — O2, integrity) | devir-d4c4-sifirla-kilit, devir-d4a13-{sifirla-kapsam, o2, o1}, sirketler-217, sema-kapisi-bs7, donmus-defter-* (3), kilit-izi-alanlar-250, kural-farki-kapi-disi-250 | 124/124 | 124/124 | 60 / 60 |
| P6 (yaşlandırma / devir raporları) | devir-d4a11-yaslandirma, devir-d4a14-iade-kart, yaslandirma-carisiz-evrak-250, raporlar-224, devir-d4c3-b5, devir-d4a1-uzman, devir-d4c3-g, devir-d2-yedek-250 | 86/86 | 86/86 | 28 / 28 |
Kısa mutabakat / güvenilirlik koşuları (`test:mutabakat`, `test:guvenilirlik`) ve uzun koşular: DENENMEYEN (son aday, GitHub). P1'in güvenilirlik-221 testleri rastgele sıra + arıza + göç + tatbikatı kısa hacimde içerir.

## KÂHİN / SÜRÜCÜ (taban /dev/shm/ktb-eski = t252-ktb-taban ↔ KTB ağacı bdb97aa00; kanıt docs/kanit/2026-12-10/ktb-kahin/, betik kahin.sh)
| Koşu | UTC eski (taban) | UTC yeni (KTB) | Hüküm |
|---|---|---|---|
| Cari kâhini (test/bagimsiz/cari) | 29.806/29.806 GEÇTİ | 29.806/29.806 GEÇTİ | aynı |
| Defter kâhini (test/bagimsiz/defter) | 187/187 GEÇTİ | 187/187 GEÇTİ | aynı |
| Muhasebe sürücüsü devirli A (33 senaryo) | 3.959/4.133; 15 başarısız, 159 atlanan | 3.959/4.133; 15 başarısız, 159 atlanan | başarısız küme AYNI (tabanda da var — bu turun değil) |
| Muhasebe sürücüsü devirli B (45 senaryo) | 3.913/3.958; 39 başarısız, 6 atlanan | 3.913/3.958; 39 başarısız, 6 atlanan | başarısız küme AYNI |
Gerileme (gerileme.py, eski ↔ yeni program çıktısı): A 33/33, B 45/45 'FARKLI'. Okundu: farkların çoğu dizi SIRASI (cariler / kapanış bakiyeleri dizisinde ad ve tutar yer değiştiriyor,
öğeler aynı) + olay kimliği + zamanlama. Sıradan bağımsız, kimliksiz, zamanlamasız karşılaştırma (sirasiz.py — gerileme.py'nin KIMLIK / ATLA tanımlarıyla): A 59 aynı / 7 farklı, B 84 aynı / 5 farklı.
Kalan 12 farkın hepsi okundu:
- s04, s130 (A), s163, s165 (B) program + kâhin fark dosyası: yalnız mahsupsuz ay iletisi — 'ne yapmalı'ya (2) 'Sırayla Mahsup Et' adımı eklendi (bu turun BİLEREK değişikliği; DEVİR NEDEN DURDU tablosu). Kâhinin fark kümesi aynı anahtarlarda, yalnız ileti metni değişti.
- rastgele-1/2/3 (A), s151, s27 (B): yalnız 'chqcol-…' tahsil fişi kimliği (gerileme.py'nin kimlik deseni bu biçimi tanımıyor — 'chqcol-0mxh…' onaltılık değil) — koşudan koşuya değişen kimlik, gürültü.
Sonuç: para / defter sayısında eski ↔ yeni fark YOK. Not: gerileme.py dizi sırasına ve 'chqcol-' kimliğine duyarlı — sürücü bakımına (KÂHİN BAKIMINA GİRDİ).
İSTANBUL KISMI KOŞULMADI: kahin.sh TZ başına parçaya bölündü (ders 55); UTC parçası bitince ana oturumun 'bitir ve raporla' iletisi geldi ('yeni koşu açma') — İstanbul parçası
başlatılmadı. Komut: `TZLER=Europe/Istanbul bash /root/destek-ortam/ktb/kahin.sh` (≈30 dk; sonra `python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py <eski> <yeni> Europe-Istanbul` ve
`python3 -I /root/destek-ortam/ktb/sirasiz.py <eski> <yeni> Europe-Istanbul`). Yeni testler, e2e ve komşular İstanbul'da da koşuldu (yukarıda).

## KURU BİRLEŞİM (`git merge-tree --write-tree --name-only HEAD <uç>`, HEAD 53d24293d)
| Hedef | Uç | Sonuç |
|---|---|---|
| claude/epic-thompson-w0lc2l | 32a680465 | çakışmasız |
| claude/ajan-252-kta-x | f0ddf68a5 | çakışmasız |
| claude/ajan-252-kta-hazir | 53cbdc316 | çakışmasız |
| claude/ajan-252-cik | 4af093024 | çakışmasız |

## EKRAN GÖRÜNTÜLERİ
docs/kanit/2026-12-10/ktb-ekran/ (UTC) ve ktb-ekran-ist/ (İstanbul): a1 pencere (düğme etkin), a2 başka yıl seçili (pasif + neden yazısı), a3 onay (Mart devreden 400 · Nisan devreden 100 ·
Haziran ödenecek 400; toplam 391 1.200 / 191 800 — kâhinle aynı, bakıldı), a4 sonuç, a5 bitti. DERS 57: e2e hesaplanmış stil denetimi — Kapat · Sırayla Mahsup Et · Mahsup Fişini Oluştur
aynı yazı ailesi ("DM Sans"), 13px, 40px yükseklik, 1px çerçeve → GEÇTİ (iki TZ).

## EKRAN YÜRÜYÜŞÜ İÇİN (ana oturum)
1. Sahte saat 05.01.2027; 2026'da Mart (satış 1.000 + %20, alış 3.000 + %20), Nisan, Haziran (satıştan iade) KDV'li; Kasım 2025 mahsupsuz bırak.
   Raporlar › Tüm Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur → 'Sırayla Mahsup Et' görünür ve etkin; 2025'in bir ayı seçiliyken pasif, altında neden: "Sırayla Mahsup Et yalnız geçen yılın (2026) …".
2. Düğme → onay penceresi: 3 ay, sayılar yukarıdaki gibi; Vazgeç → hiçbir fiş yazılmaz. Onay → sonuç penceresi 3 ay yazıldı; KDV Özeti'nde üç ayın fişi; Kasım 2025 hâlâ mahsupsuz.
3. Yönetim › Yıl Sonu Devri › Ön İzleme (mahsupsuz Aralık 2026 varken): 'ne yapmalı'nın ikinci adımı yukarıdaki SONRA cümlesi.
4. Nakit Akış Projeksiyonu, devirli dosyada, Cari görüntüleme yetkisi kaldırılmış muhasebe kullanıcısıyla: geçen yılın açık alış faturası 'Alış Faturası' çıkışı olarak görünür (devirsizle aynı gün / tutar).
5. Kilitli dosyada Yönetim › Mutabakat Testi: 'Kilit Günündeki Cari Bakiyeleri' satırı sağlıklıyken GÖRÜNMEZ (bu tur yalnız ayrışmada görünür — ekranda üretilemez; testte süreç içi sarıcıyla).

## KILAVUZ ÖNERİSİ (kılavuza dokunulmadı)
"Geçen yılın KDV mahsuplarını tek seferde yapmak: Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresinde Sırayla Mahsup Et'e basın. Program geçen yılın mahsubu yapılmamış aylarını
ilk aydan başlayarak listeler; sayıları onaylayınca her ayın fişini sırayla yazar. Bir ayda engel çıkarsa orada durur, o aya kadar yazılanlar kalır; engeli giderip yeniden basın."

## D5'E
- Mutabakat ekranında yeni satır sunucudan gelen adla / ipucuyla görünür — istemci değişikliği GEREKMEDİ.
- (Öneri) Yönetici gözünde devir fatura kalemi Nakit Akış'ta 'cari kalemi' (Tahsil Edilecek / Ödenecek Borç) yazıyor; devirsizde 'Satış / Alış faturası'. Tutar / gün aynı; etiket birliği D5'te değerlendirilebilir.

## SONRAKİ DEVİR TURUNA
- 'party:accounts-at-lock' ailesini lib/integrity-scope.mjs familyOf'ta 'party'ye almak (kırmızıyken her yazım tam kapıya düşmesin).
- Devir fatura kaleminin yetkisiz gözdeki 'Faturasız' karşılığında '(kalan)' eki yok (devir satırı tutarı = kalan) — görünüm, sayı aynı.
- Şüpheli alacak devir satırının yaşı (BAŞ MİMAR KARARI — aşağıda).

## KÂHİN BAKIMINA GİRDİ
- gerileme.py: dizi sırasına duyarlı (devir planının cariler / kapanış bakiyeleri dizisi koşudan koşuya farklı sırada) ve 'chqcol-…' kimliğini tanımıyor — her koşu 'FARKLI' çıkıyor; sırasız karşılaştırma önerisi (sirasiz.py).
- Mahsupsuz ay iletisinin 'ne yapmalı'sı iki adımlı (düğmenin yılı = devredilen yılsa): kâhin beklenen metni güncellemeli.
- 'Sırayla Mahsup Et': aynı fişleri tek tek mahsupla yazar; engelde durur, önceki aylar kalır; öbür isteğin yazdığı ay atlanır ('durdu' yok); yalnız bugünün yılı − 1.
- Mutabakat 'Kilit Günündeki Cari Bakiyeleri': kilit günü (≤) cari ekstresi bakiyesi = karma defter bakiyesi; yalnız ayrışınca.
- Nakit Akış yetkisiz göz: devir fatura kalemi Satış / Alış faturası olarak (devirsizle aynı).

## GÖÇ
Yok — şema / göç dosyası değişmedi (yeni denetim var olan ledger_snapshots tablosunu okur; tablo yoksa defterden türetir).

## CI LİSTESİ / CI listesine eklenecek (ci.yml'ye DOKUNULMADI)
- Birim (npm test'in genel deseniyle zaten koşar): test/devir-ktb-sirayla-mahsup, devir-ktb-tur11-kabul, devir-ktb-o2-iki-sirket, devir-ktb-kilit-cari (+ beklentisi değişen devir-d4a8-kdv-mahsup).
- CI listesine eklenecek e2e: test/e2e/senaryo-ktb-sirayla-mahsup-252.mjs (iki TZ 19/19 yerelde).
- Yardımcı (test değil): test/fixtures/ktb-kilit-cari-olcum.mjs — yanlış alarm ölçüm betiği (`node test/fixtures/ktb-kilit-cari-olcum.mjs --veri <klasör> [--kilit-koy G] [--gunler G1,G2] [--devir] [--pos-bekleyen] [--bugun G] [--parola P]`).

## SONRAKİ SÜRÜME
- Mutabakat cari tarafının (allLedgers) tam taramada toplu SQL'e alınması — yalnız (b) için A kararı verilirse ve +1,4 sn sonradan dert olursa; accounts.mjs ile tek hesap kalacak biçimde.
- Mutabakat API ilk (soğuk) çağrısında olay döngüsünü 16–19 sn tutan tam tarama — tabanda da var (bu turun işi değil).

## DOĞRULANMADI
- Windows (CI'de görülecek): yeni testler dosya silmez / taşımaz; O2 testi şirket klasörü siler — ders 48 gereği çalışma dalına itildiğinde CI Windows'ta görülmeli (ben çalışma dalına itmem).
- (b) kırmızı durum ekranı: ayrışma ekranda üretilemiyor (kilitli dönem yazılamaz); yalnız süreç içi sarıcıyla testte görüldü.

## DENENMEYEN
- Kâhin / sürücü karşılaştırmasının İstanbul kısmı (yukarıda; komut verildi).
- Uzun koşular (mutabakat 5.000 × 10, güvenilirlik 10.000 × 5, ölçek) — kural gereği yalnız son adayda, GitHub'da.
- Tam `npm test` (görev metni: YOK); ci.yml'nin bütün e2e listesi (son aday kapısı).
- Ders 9: Sırayla Mahsup Et'in toplu yükleme / Excel / geri yükleme yolu yok (düğme yalnız KDV Mahsup Fişi penceresinde); geri yükleme komşusu O2 testinde ve komşu P5'te.
- Birleşik sınama (KTA-X + KTB) — 'BİRLEŞİK SINAMADA KOŞULACAK' bölümü ana oturuma.

## BİLİNEN SINIRLAR
- Mutabakat tam taraması ~+1,4 sn (kararı baş mimarda — yukarıda).
- 'party:accounts-at-lock' kırmızıyken familyOf 'all' → her yazım tam kapıya düşer (SONRAKİ DEVİR TURUNA).

## BAŞ MİMAR KARARI GEREKİYOR
- (b) MUTABAKAT TAM TARAMASI ~+1,4 sn (100 bin veride ~%19; HIZ tablosu). Yalnız tam taramada: açılış, Yönetim › Mutabakat Testi, arka plan taraması; kayıt yazımları ve raporlar
  değişmedi. Bedelin ~%90'ı cari ekstre satırlarının toplanması (allLedgers). Seçenekler: A — kabul (öneri: kilitli dönem bütünlüğünü cari tarafından da tutan tek denetim; kullanıcının
  beklediği ekran Mutabakat Testi ~8 sn'de kalır); B — denetim yalnız Mutabakat Testi düğmesinde ve arka plan taramasında koşsun, açılışta koşmasın (açılış eski hızda; kodu ~3 satır);
  C — cari tarafı da SQL'le (kilit gününe kadar cari ekstre satırları) — integrity.mjs'te ikinci bir 'cari bakiyesi' hesabı doğar, accounts.mjs ile ayrışma riski (önerilmez);
  D — denetim çıkar (bu tur (b) maddesi düşer). ÖNERİ: A; hız kabulü baş mimarda (ders 53 (a) — 'kötüleşen yol birleşmez').
- (d)(a) ŞÜPHELİ ALACAK DEVİR SATIRININ YAŞI: devrin şüpheli alacak satırı (v2.5.1 verisinde 'Şüpheli Müşteri' 1.300, not "Devir: Şüpheli Alacak (Kayıt 15.09.2026)", gün 01.01.2027,
  vadesiz) Alacak Yaşlandırma'da devir gününden yaşlanıyor: devirli 1–30 Gün 1.300 + 90+ 500; devirsiz 90+ 1.800. Toplam / Toplam Gecikmiş / Şüpheli / Vade Gecikme aynı.
  Seçenekler: A — okuyucu nottaki "(Kayıt gg.aa.yyyy)" gününü asıl gün sayar (~3 satır; bu veride tutar, genelde kesin değil); B — devir planı (plan.mjs — YAZILMAZ) şüpheli satırına asıl günü
  yazar (kalem satırları gibi); C — BİLİNEN SINIR. ÖNERİ: B (kalem satırlarıyla aynı düzen; not ayrıştırmaya dayanmaz). Uç durumsa C. Test bu carinin dilimlerini karar gelene kadar ayrık tutar.

## KULLANICIYA SORULMALI
Yok (para / kapama kuralı ayrışması çıkmadı; (d)(a) bir yaşlandırma görünümü sorusu — baş mimara).

## COMMIT LİSTESİ (t252-ktb-taban a95d08a5f..; hepsi claude/ajan-252-ktb'de)
Kod / test: e748c171f, 3790a0b00, 3b88ba0de ((a) Sırayla Mahsup Et — test, sunucu, pencere + e2e) · 8715f4030, c74bdf393 ((d) TUR 11 kabulü + Nakit Akış yetkisiz göz düzeltmesi) ·
911ac88fc ((c) O2) · 621588c66, 45beeecd2, 1470bd458 ((b) ölçüm betiği, denetim + test, SQL toplamı) · 4c945c8c5 (eşzamanlı istek testi güçlendirildi) · 8b2b3cc87 ((a) olay döngüsüne sıra).
Kanıt / rapor: 5bee5feb2, b066119bf, 5babdbb7d, 0e96a09a3, 30fe1c871, 53d24293d, 7afb3c8c4, bd9557b21, 0f02a4d52, 101f3b405, a5636069c, be3ad6922, 3e847e740, 9332b9f54, bdb97aa00 + bu raporun son commit'i.
Değişen ürün dosyaları: server/routes/tax.mjs, client/assets/hof-tax.js, server/lib/devir/preflight.mjs (yalnız mahsupsuz ay iletisi), server/lib/integrity.mjs (yalnız yeni denetim), server/routes/overview.mjs.
app.mjs ve receivable-aging.mjs DEĞİŞMEDİ ((c) bulgu yok; (d) yaşlandırma okuyucusu zaten doğru).

## ANA OTURUM İÇİN KOMUTLAR
- Yeni testler (iki TZ): `TZ=<tz> node --test --test-concurrency=2 test/devir-ktb-sirayla-mahsup.test.mjs test/devir-d4a8-kdv-mahsup.test.mjs test/devir-ktb-tur11-kabul.test.mjs test/devir-ktb-o2-iki-sirket.test.mjs test/devir-ktb-kilit-cari.test.mjs` → 26/26.
- e2e: `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TZ=<tz> node test/e2e/senaryo-ktb-sirayla-mahsup-252.mjs` → 19/19.
- Eski kod kırmızısı: t252-ktb-taban'ın ayrı kopyasına yalnız yeni test dosyaları + devir-d4a8-kdv-mahsup → 13/26 kırmızı (nedenler KANIT bölümünde).
- Yanlış alarm ölçümü: `node test/fixtures/ktb-kilit-cari-olcum.mjs --veri <veri klasörü> --gunler 2025-12-31,2026-06-30 [--parola <ölçüm verisinin parolası>]` → farklı cari 0.
- Hız: `bash docs/kanit/2026-12-10/ktb-hiz/hiz.sh` (ESKI / YENI yollarını düzelt; YALNIZ=kilit,mutabakat,sirayla ile daraltılır).
- Mutant: `python3 -I docs/kanit/2026-12-10/ktb-mutant/mut.py <kopya kökü> <a1|a2|a3|b1|b2|c1|d1|d2>`.
- Kâhin İstanbul kısmı: `TZLER=Europe/Istanbul bash /root/destek-ortam/ktb/kahin.sh` (taban kopyası /dev/shm/ktb-eski BIRAKILDI — bu koşu için; işi bitince `git worktree remove --force /dev/shm/ktb-eski`).

## TEMİZLİK
/dev/shm/ktb-mut (git worktree remove), /dev/shm/ktb-tmp, /root/destek-ortam/ktb/tmp100k silindi (tam yolla). /dev/shm/ktb-eski kâhin İstanbul kısmı için bırakıldı. Disk boş 47 GB.

