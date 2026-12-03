# 2.5.2 D4a TUR 3 — rapor (devir yeri; para / defter çekirdeği)

Taban `t252-d4a3-taban` (601615818). Yedek dalı `claude/ajan-252-d4a3`. Tasarım notu `docs/devir/2.5.2-DEVAM/d4a3-tasarim.md` (koddan ÖNCE; İş 0 ölçümü + "nasıl bozulur" B1–B16).
Kanıt klasörü `docs/kanit/2026-12-03/d4a3/`.

## 0. DEĞİŞEN DAVRANIŞLAR (en başta)
- DEVİRSİZ DOSYADA HİÇBİR GÖZLENEBİLİR SAYI DEĞİŞMEDİ. S-SUR7-1 = A (Excel kartının ödenmiş kısmının cari defter tarihi) bu turda KODLANMADI (§9) — devirsiz dosyada değişen sayı YOK.
  Kanıt: 100 bin satırlık temiz veride 15 okuma yolunun yanıt gövdesi eski ↔ yeni BAYT BAYT aynı (iki TZ); yalnız `generatedAt` / `durationMs` zaman alanları ve Mutabakat'ın opening:519
  satırının `parts` nesnesinde iki YENİ alt alan adı (`devirCheques: 0`, `vat: 0` — değerler 0, ok / fark / defter / beklenen aynı) (§7).
- DEVİRLİ (yeni yıl) DOSYADA:
  1. Tek borç sırası (Takvim / zil, Anlık Durum / Vade Takip, Geciken Taksit, kart taksit görünümü, cari kartının gecikmiş borcu / gecikme günü): devrin Borç / Alacak Toplamı satırları TEK
     net satırda netleşir; devir kartı ayrı kart olur (taksitleri yeniden doğar; açılışı kart ödemesi; K kalanı net satırdan en geç vadeden geriye kartlara geri taşınır); net ALACAK ödeme
     sayılır (takvime yükümlülük olarak düşmez); K'de Borçta Kalsın ile kapanmış kartın kalemleri karta döner; eski yıl faturasının devir kalemi bağ / mahsup hedefi (BM-T2-1 = (b));
     iki tarafı ≤K belge olan mahsup yeniden uygulanmaz (BM-T4-1). Sonuç: devirli = devirsiz (İş 0 tablosu: Grup Özeti bakiye 6.190 → 2.990, Taksitten Kalan 4.800 → 2.490, Gecikmiş
     2.990 → 1.390, Geciken Taksit 0 → 4; Aslı'nın Cari Listesi bakiyesi 1.989 → 1.189 — devirsizle AYNI).
  2. Cari Listesi kart bakiyesi ve Grup Özeti devir kartını tanır (kart toplamı borç değil, devir açılışı alacak değil; K'de kapanmış kartta vazgeçme düşülmez).
  3. Mutabakat 519 beklenen tutarı devir cari satırlarını (açık kalem dahil), canlı devir evrak olaylarını ve KDV açılışlarını sayar; carili devir kartı açılışını saymaz, carisiz kartın K kalanını sayar.
  4. Sonuç: yeni yılın Mutabakat Testi ortak senaryoda ve KDV'li şirkette YEŞİL (önce gl:120, party:accounts, opening:519 kırmızı) → TAKASLI DEVİR ölçüm kancası OLMADAN geçer: açık kalemli +
     evraklı + kartlı + stoklu ortak senaryoda, KDV'li şirkette, kartlı / gruplu şirkette, B2–B6 + B3b senaryolarında (önce hepsi 'Devir Denetimi Tutmadı' ile duruyordu). 100 bin satırlık
     gerçekçi veride ise takas HÂLÂ DURUR (gl:120 / party:accounts kapandı, 519 farkı 144 milyondan 7,97 TL'ye indi; kalan sınıflar şüpheli alacak, atanmamış 102.00 / 108.00 vb. — §7a).
  5. Ekran: bu turda yeni düğme / kutu / seçici YOK (ders 57 stil karşılaştırmasına konu denetim yok); değişen yalnız devirli dosyada ekrandaki SAYILAR — ekran görüntüsü §8.

## 1. Dosyalar
| Dosya | Değişiklik |
|---|---|
| `server/lib/obligation-queue.mjs` | yeni `withDevir` (saf ön geçiş; devir izi yoksa girdi AYNEN döner); `buildObligations` → `withDevir(withPosRefunds(withEditCuts(given)))`; kuyruk anahtarı `line.devirKey \|\| line:<id>` |
| `server/lib/accounts.mjs` | `devirClosedAtK` (tek kural; accountLedger devir kartı satırına `devirClosed`; writeOff aynı kuraldan); devir alanları kapsayan (covers) devir kartında da |
| `server/routes/accounts.mjs` | YALNIZ list: devir kartı açılışı birincil anahtar aralığıyla okunur (`id >= 'devir-' AND id < 'devir.'`), planDebit / planCredit kuralı; Mİ-2 grup süzgeci DEĞİŞMEDİ |
| `server/lib/ledger-opening.mjs` | openingCounterpart: `devirCheques`, `vat` parçaları; cari parçasına `devir_run <> ''` satırları; plan parçası devir kartını dışlar, carisiz kartın K kalanını düşer |
| `test/fixtures/devir-d4b2-ortak.mjs` | YALNIZ M15: `waitJob` duvar saatiyle süre sınırı (5 dk; dolunca işin son hâliyle hata) |
| `test/devir-d4a3-kuyruk.test.mjs` (yeni) | saf işlev + İş 0 grup senaryosu + B2–B6 + B3b (aynı caride iki kart) + B7 / B8 |
| `test/devir-d4a3-takas.test.mjs` (yeni) | İş 8: kancasız takas — ortak senaryo + KDV'li şirket |
| `test/devir-d4a1-modul`, `-d4a2-defter`, `-d3-esdeger`, `-d4b2-takas` | BEKLENTİ BİLEREK DEĞİŞTİ (her biri gerekçe satırlı): 'bilinen fark' haritası boşaldı; BİLİNEN kırmızılar yeşil; netleşme kuyrukta; 'bekleyen' örneği eski yıl faturasına bağ |
GÖÇ YOK. Dokunulmayanlar: undo, Devri Yenile, takas dosya işleri, company-backups, companies, app, whatsapp, Dönem Kilidi uçları, Rapor Merkezi grup / tarih kodu, D5 seçicisi, test/bagimsiz,
.github, package.json, tools, migrations. Kâhin MODEL dosyaları okunmadı.

## 2. TARAMA (komşular — ders 10)
Komşu kümesi: `test/devir-*.test.mjs` + `obligation-queue` / `ledger-opening` / group-summary / opening:519 / Mİ-2 geçen 34 test dosyası (betik `scratchpad/d4a3/kos-komsu.sh`). Sonuç iki TZ:
894 testten 892 geçti; 2 kırmızı TABANDA DA AYNI (aynı sütun listesi): `defter-kaynak-iz-250` ("türetmenin okuduğu her sütun …": vat_openings.* / cheque_events.to_status) ve
`devir-d3-damga-kaynak` v-5 ('vat_openings' — D4a TUR 2'nin göç 58'i). İkisi bu turun dosyalarına bağlı değil (kanıt `d4a3-komsu2-{utc,istanbul}.*`). Mİ-2 grup süzgeci testleri
(`raporlar-210-banka`, `raporlar-224`, Mİ-2 (d)) yeşil.

## 3. Testler — kırmızı / yeşil
| Test | Eski kod (taban, ayrı seyrek kopya /dev/shm) | Yeni |
|---|---|---|
| `devir-d4a3-kuyruk` (7) | UTC + İstanbul: 3 fail + 4 cancelled — NEDEN okundu: `queue.withDevir is not a function`; takas `stopped` (mutabakat-yeni-yil › gl:120 fark −3.200 / −6.700, party:accounts, opening:519); B7 sayıları farklı | 7 / 7 iki TZ |
| `devir-d4a3-takas` (2) | UTC: 2 fail — NEDEN: kırmızı değişmez `mutabakat-yeni-yil` (gl:120, party:accounts, opening:519) | 2 / 2 iki TZ |
Beklentisi değişen dört test dosyası komşu koşusunda yeşil (iki TZ).

## 4. Kabul sayıları
- İş 0 grup senaryosu (programın KENDİ takaslı devri, ayrı sunucu): devirsiz 2.990 / 2.490 / 1.390 / 4 — devirli AYNI (önce 6.190 / 4.800 / 2.990 / 0). Ekrandan da aynı (§8).
- Ortak senaryo 519: openingCounterpart parçaları kasa −5.420.000, cari −533.300, plan 0, stok −84.000, devir evrakı −200.000, fiş 519 +1.237.300 → −5.000.000 kuruş = defter (önce opening:519
  −50.000 / −38.500 TL farklı). KDV'li şirket: 190 / 360 / opening:519 yeşil (önce 519 −1.520).
- Değişmez tablosu (D4b sınıfları; ortak senaryo kuru koşu, önce → sonra): yeni-k-oncesi-madde OK → OK, devirli-devirsiz-bekleyen OK → OK, mutabakat-yeni-yil BOZ → OK; öbürleri OK → OK.
  KDV'li şirket: devirli-devirsiz-bekleyen OK → OK, mutabakat-yeni-yil (opening:519) BOZ → OK.
- Takas tablosu (kancasız): ortak senaryo (açık kalem + evrak + kart + stok) DURUR → GEÇER; KDV'li şirket DURUR → GEÇER; İş 0 kartlı / gruplu şirket DURUR → GEÇER; B2–B6 + B3b DURUR → GEÇER;
  B7 / B8 (Ocak'ta eski yıl faturasına Kapatılacak Fatura / bağ / ≤K mahsup) DURUR → DURUR (tek kırmızı `invoice:offset` — §11 BAŞ MİMAR).
- Mutabakat tablosu (yeni yıl): gl:120 / party:accounts / opening:519 kırmızı → yeşil (ortak, KDV, grup); `invoice:offset` yalnız B7 / B8 verisinde kırmızı (sınır dışı).

## 5. Mutasyon (iki TZ — `mutasyon-{utc,istanbul}.json`, M04 yeniden `mutasyon-m04-b9-*.json`)
16 mutant, hedef testler kuyruk + d4a2-defter + d4a1-modul + d4b2-takas + d3-esdeger (39 test). İlk koşu: 15 öldü, M04 (K kalanını tutma yönü ters — en eskiden) YAŞADI → eksik test: aynı
caride iki kart + bağsız tahsilat (testte "B9" adıyla; tasarım tablosundaki B9 ile karışmasın — B3b) eklendi → M04 ÖLDÜ (iki TZ). Sonuç 16 / 16 ÖLDÜ:
M01 netleşme kalksın · M02 kart → net pay kuyruk tarafı eski hâl · M03 bağ hedefi (b) kalksın · M04 tutma yönü ters · M05 Cari Listesi devir kartını tanımasın · M06 Cari Listesi / Grup Özeti
devir açılışını düşmesin · M07 openingCounterpart devir cari satırını saymasın · M08 openingCounterpart devir kartı açılışını saysın · M09 devir evrakını saymasın · M10 KDV açılışını saymasın ·
M11 net alacak yükümlülük kalsın · M12 K'de kapanan kartın kalemleri karta dönmesin · M13 BM-T4-1 süzgeci kalksın · M14 devirClosedAtK hep yanlış · M15 'bekleyen' sınıfı sessizce geçsin
(takas şartı; süre sınırıyla asılı kalmadan öldü) · M16 K'de ödenen en eskiden düşülmesin.
Görev listesindeki ama KODU bu turda yazılmadığı için mutantı olmayanlar: BM-6 yönü, yazım sırası (BM-T2-2 kod değişmedi — B6 testi tutar), KDV Aralık / Ocak, S-SUR7-1, S-DKDV-1, S-D4B2-1,
S-D4B1-1, BM-K2-1, şüpheli ≤K.

## 6. Kâhin karşılaştırması (kâhin DEĞİŞMEDİ; her biri taban ↔ bu tur)
| Koşu | Taban (/dev/shm seyrek kopya, 601615818) | Bu tur |
|---|---|---|
| `npm run test:kahin-defter` | GEÇTİ 187 / 187, 0 fark | GEÇTİ 187 / 187, 0 fark |
| `npm run test:kahin-cari` | GEÇTİ 29.333 / 29.333 (7 bilinen sınır; 385 yapım aşaması, aynı paket dağılımı) | GEÇTİ 29.333 / 29.333 (7 bilinen sınır; 385 yapım aşaması: Cari kâhini 35 3, K1–K5 birleşik tur 6, Kilit paketi 12, eşleme 11, Ç5-C 353 — 'D4a TUR 2' / 'D4a TUR 3' etiketli kayıt YOK) |
| Muhasebe sürücüsü, devir senaryoları (d4a2'nin 61 senaryosu × UTC + İstanbul, `--paralel 2`, tek parça ~3 dk) | 8.828 / 8.978 geçti, 128 başarısız (K 90, R 24, P 2, SINIFLANMADI 12), 22 atlanan | AYNI: 8.828 / 8.978, 128 başarısız — 128 fark satırı BİREBİR aynı (`surucu-{eski,yeni}-fark.txt`, diff boş) |
Sürücünün `gerileme.py`'si 106 / 122 koşuda "program çıktısı FARKLI" diyor: farkların hepsi devir planındaki dizi SIRASI (cariler[0] adı / hesabı yer değiştiriyor; kapanış bakiyeleri dizisi
[3] ↔ [4] yer değiştiriyor) — her koşuda yeni rastgele kimlik verilen carilerin kimlik sırası; plan kodu (`lib/devir/plan*.mjs`) bu turda DEĞİŞMEDİ, sınıflanmış fark satırları birebir aynı →
gerileme DEĞİL (ham çıktı `surucu-gerileme-ham.txt`). Sürücü programın ön izlemesini karşılaştırıyor (devir uygulanmıyor) — bu turun değiştirdiği tek borç sırası / liste / 519 yolu sürücünün
karşılaştırdığı çıktıya girmiyor; yeni fark yok, kapanan fark yok.
Yanıtlanan dört soru kâhine HENÜZ girmedi ve bu turda kodlanmadı → ilgili fark değişmedi.

## 7. HIZ (100 bin satır temiz veri; kopya kendi klasöründe; `flock -x`; yük ≤ 2)
Veri: 1.484 cari, 102.295 cari satırı, 34.026 fatura, 13.992 kart (devirsiz). Sıra etkisi dışlansın diye UTC'de eski → yeni, İstanbul'da yeni → eski. Her yol ısınmadan sonra 2 tur; tur
başı yük 0,73–1,77 (1 dk). Ham: `hiz-okuma-{eski,yeni}-{utc,ist}.txt`, özet `hiz-okuma-ozet.md`, gövde özetleri `hiz-govde-sha256.txt`, gövde farkı `hiz-govde-fark.txt`.

| Yol | UTC eski → yeni (ort. ms) | İstanbul eski → yeni | Gövde eski = yeni |
|---|---|---|---|
| Cari Listesi (50 / tümü) | 877 → 854 (−%2,6) / 876 → 825 (−%5,8) | 972 → 908 (−%6,6) / 829 → 812 (−%2,0) | AYNI |
| Grup Özeti | 876 → 909 (+%3,8) | 861 → 837 (−%2,8) | AYNI |
| Cari kartı (en büyük / kartlı) | 173 → 183 (+%5,8) / 172 → 171 | 158 → 160 / 195 → 165 | AYNI |
| Ekstre (en büyük) | 174 → 160 (−%8,0) | 248 → 165 (−%33,7) | AYNI |
| Takvim (dues) | 390 → 311 (−%20,1) | 319 → 307 (−%3,7) | AYNI (yalnız `generatedAt`) |
| Anlık Durum / Vade Takip | 1.615 → 1.847 (+%14,4) | 1.760 → 1.779 (+%1,1) | AYNI |
| Geciken Taksit | 673 → 692 (+%2,9) | 802 → 666 (−%17,0) | AYNI |
| Mizan / Büyük Defter | 1.724 → 1.649 / 3.331 → 3.235 | 1.893 → 1.714 / 3.414 → 3.333 | AYNI |
| Mutabakat (opening:519 dahil) | 7.743 → 7.707 (−%0,5) | 7.909 → 7.712 (−%2,5) | AYNI (`durationMs` + 519 `parts`'ta iki yeni 0 alan) |
| KDV Özeti / Alacak Yaşlandırma / Açık Faturalar | 2.252 → 2.287 / 1.999 → 2.152 / 789 → 762 | 2.660 → 2.577 / 2.136 → 2.194 / 740 → 724 | AYNI |
| Devir ön izleme (kopyada plan + ön denetim) | 19.097 → 20.781 (+%8,8) | 21.622 → 21.960 (+%1,6) | — (ön denetim DURDURUR 1: 424 taslak fatura) |
"Olay döngüsü en çok": büyük defter / Anlık Durum / Grup Özeti / Geciken Taksit isteğin süresi kadar (eşzamanlı uçlar — TABANDA DA aynı; 50 ms bütçesini eski kod da aşıyor; bu turun
eklediği yük değil). Ön izlemede 133 → 209 (UTC) / 154 → 145 (İst) ms — iş parçacığında koşuyor, ana döngüde değil.
HÜKÜM: kötüleşen yol GÖRÜLMEDİ. Anlık Durum UTC +%14,4 tek yönde (İstanbul'da, sıra tersken +%1,1); yeni kodun bu yoldaki tek eki devirsiz dosyada `withDevir`'in hızlı çıkışı (satırlar
üzerinde bir `some` — kimlik öneki denetimi) → 230 ms'yi açıklayamaz; tur içi oynama (1.544 / 1.686 eski, 1.770 / 1.924 yeni) aynı büyüklükte. Ana oturumun kabul ölçümünde 5 turla
yinelenmesi önerilir (aşağıdaki §7a ek ölçüm bunu yapıyor).
§7a — DEVİR YOLU ve 5 turluk tek borç sırası (`hiz-devir-{eski,yeni}-{utc,ist}.*`; aynı sıra kuralı). 100 bin veride ön denetimi durduran tek madde 424 taslak faturaydı → taslaklar
programın KENDİ API'siyle silindi (DELETE /api/workspace/invoices/:id, 0 başarısız; hazırlık, ölçüm değil), sonra ön izleme → kuru koşu → takas. Sonda yük 1,25–2,00.
| Yol | UTC eski → yeni | İstanbul eski → yeni (yeni ÖNCE koştu) |
|---|---|---|
| Anlık Durum / Vade Takip (5 tur ort.) | 1.819 → 1.550 ms | 1.865 → 1.870 ms |
| Takvim (5 tur) | 353 → 283 | 340 → 334 |
| Geciken Taksit (5 tur) | 665 → 586 | 699 → 727 (+%4) |
| Devir ön izleme | 20.442 → 19.525 | 20.101 → 21.480 (+%6,9) |
| Kuru koşu (kopyada üret + değişmezler) | 60.151 → 61.874 (+%2,9) | 60.847 → 61.609 (+%1,3) |
| Takaslı devir (409 ret — aşağıda) | 281 → 266 | 228 → 233 |
HÜKÜM: kötüleşen yol yok — iki TZ'de ikinci koşan taraf hızlı (sıra etkisi); §7'deki Anlık Durum +%14,4 5 turda −%14,8 / +%0,3 çıktı. Kuru koşunun "olay döngüsü en çok"u 798–913 ms —
TABANDA DA 838–845 ms (bu turun eki değil; 50 ms bütçesini eski kod da aşıyor → SONRAKİ SÜRÜME değil, BİLİNEN durum: kuru koşunun ana döngüdeki kısmı ayrıca ölçülmeli).
100 BİN VERİDE KURU KOŞUNUN DEĞİŞMEZLERİ (yeni bulgu — iki kodda, iki TZ AYNI sınıflar):
| Değişmez | Taban | Bu tur |
|---|---|---|
| mutabakat-yeni-yil | gl:120 +6.464.476,78; party:accounts 848 cari; opening:519 +144.157.049,11; doubtful:balance; doubtful:records; ledger:rule-diff 1.690,70; stock:opening; invoice:cheque; cheque:collections | gl:120 ve party:accounts YEŞİL; opening:519 −7,97; doubtful:balance; doubtful:records; ledger:rule-diff 1.690,70; stock:opening; invoice:cheque; cheque:collections |
| yeni-k-oncesi-madde | 2 madde `doubtful-take:` (15.09.2026, 03.10.2026) | AYNI |
| devirli-devirsiz | 102.00 beklenen 3.989.613,41 / bulunan 0; 108.00 55.832.433,27 / 0 | AYNI |
| devirli-devirsiz-bekleyen | 120 (bir cari −1.690,70 — şüpheli), 336.90 beklenen −38.675.590,36 / bulunan 0, 519 … (ileti 300 karakterde kesildi — kalanı OKUNMADI) | AYNI |
Takas 409 (ikisinde): "Devir için son işlem tarihinde (31.12.2026) hesabı atanmamış banka / POS bakiyesi var: 102.00 Hesabı Atanmamış Eski Hareketler borç yönünde 3.989.613,41 TL ve 108.00
Hesabı Atanmamış Eski Hareketler borç yönünde 55.832.433,27 TL. Hesabı atanmamış eski banka ve POS hareketlerinin bakiyesi programın bu sürümünde yeni yıla açılış olarak taşınamıyor; devredilirse
yeni yılda kaybol…" (S-D4B2-1 = A'nın kapatacağı ret — bu turda kodlanmadı).
Yorum: bu tur gerçekçi büyük veride gl:120 / party:accounts'u kapattı ve 519 farkını 144 milyondan 7,97 TL'ye indirdi; kalan sınıflar bu turda kodlanmayan işlere bağlı görünüyor — şüpheli
alacak (doubtful:*, yeni-k-oncesi-madde `doubtful-take`, ledger:rule-diff ve 120'deki 1.690,70 aynı tutar → İş 7), atanmamış 102.00 / 108.00 (S-D4B2-1), 336.90, stock:opening, invoice:cheque,
cheque:collections, 519'un −7,97'si: KÖK NEDENİ OKUNMADI (DOĞRULANMADI) → D4a TUR 4 ilk adımı bu verinin kuru koşusunu sınıf sınıf çözmek.

## 8. Ekran görüntüleri (`docs/kanit/2026-12-03/d4a3/ekran/`)
İş 0 grup senaryosu iki sunucuda, ekrandan (giriş → Cari → Liste / Grup Özeti; 1440 px): `devirsiz-cari-listesi.png`, `devirli-cari-listesi.png`, `devirsiz-grup-ozeti.png`,
`devirli-grup-ozeti.png` — BAKILDI. Satır metinleri (`ekran-metin.json`) iki dosyada AYNI: Aslı 1.700 / 511 / 1.189 Borçlu, Gecikmiş 789, Taksitten Kalan 689, "1 kart · 1 geciken
01.01.2027 · 4 gün gecikti (2. taksit)"; Grup Özeti TOPLAM 4 cari, ₺2.990,00 Borçlu, ₺2.490,00, ₺1.390,00, 4 geciken taksit. Görünüm: yeni denetim yok; tablo düzeni değişmedi.

## 9. Yapılmayan işler ve nedenleri
- İş 4 (KDV Özeti Aralık faturası / Ocak dönemi): devirli dosyada faturanın satırları yok; `vat_openings` yalnız hesap / dönem / tutar saklıyor → KDV Özeti'nin detay satırının (fatura no,
  matrah 300 / KDV 60) devirli = devirsiz olması için ya devirde satır bilgisinin saklanması (yeni tablo / sütun = GÖÇ) ya arşivden okuma (dosya sınırı dışı okuyucu) gerekir → BAŞ MİMAR (§11).
- İş 5 (dört yanıtlı soru): bu turun zamanı İş 1–3 / 8'in kanıtına (kancasız takas, mutasyon, hız, kâhin) gitti; S-SUR7-1, S-DKDV-1, S-D4B2-1, S-D4B1-1 KODLANMADI → D4a TUR 4.
  S-SUR7-1 için etki listesi ÇIKARILMADI (git grep yapılmadı) → D4a TUR 4'ün ilk adımı.
- İş 6 (plan okuyucu / ön izleme / ön denetim maddeleri): YAPILMADI → D4a TUR 4.
- İş 7 (şüpheli 128 / 129 ≤K): ÖLÇÜLDÜ (kod okuması): `doubtful_receivables.devir_open_minor` / `devir_provision_minor` devir uygulayıcısında YAZILIYOR ama hiçbir okuyucu (ne
  `lib/doubtful-gl.mjs` ne `lib/bank/doubtful.mjs` SQL ikizi ne routes/ledger) okumuyor — yani "≤K bastırması" iki yükleyicide de YOK (d4a2 raporu ilk yükleyicide var sanıyordu). 100 bin
  veride ÖLÇÜLDÜ (§7a): kuru koşuda `yeni-k-oncesi-madde` 2 madde `doubtful-take:` (≤K), doubtful:balance / doubtful:records, ledger:rule-diff 1.690,70 ve bekleyen 120'de aynı −1.690,70 →
  açık ürün açığı; kodlanmadı → D4a TUR 4 (devirli şüpheli senaryosuyla kırmızı test önce).
- İş 9 (v2.5.1 zinciri, Tablodan Aktar ≤K kalıcı test): YAPILMADI → D4a TUR 4.

## 10. KULLANICIYA SORULMALI
YOK (bu turda para / kapama kuralı ayrışması kodlanmadı; kuyruk kuralı d4a2 raporu kararlarıyla — BM-D4A2-1, BM-T2-1 = (b), BM-T4-1 — aynen).

## 11. BAŞ MİMAR KARARI GEREKİYOR
1. 'BEKLEYEN' SINIFI KALDIRILAMAZ (İş 8): Ocak'ta eski yıl faturasına Kapatılacak Fatura / Mahsup Et (bağ devir kalemine yönelir — BM-T2-1 = (b)) olan dosyada yeni yılın Mutabakat'ı
   `invoice:offset` ("Fatura kapama bağı ve mahsup fişleri") kırmızı: `lib/integrity.mjs` bağ ve mahsup hedefinin FATURA olmasını bekliyor; devir kalemi (ve ≤K mahsupta '' karşı taraf) onu
   kırmızı yapar (B7: bağ 1 + mahsup 2). Dosya bu turun sınırı DIŞINDA. Takas bu şirketlerde DURUR (güvenli yön). Öneri: integrity bu denetimde devir kalemi hedefini (`devir-<yıl>-kalem-inv:`)
   tanısın ve BM-T4-1'in yeniden uygulanmayan mahsubunu saymasın — o zaman sınıf boşalır ve kaldırılabilir. Seçenek B: sınıf kalsın, takas bu şirketlerde durmaya devam etsin (ileti: "Devir
   Denetimi Tutmadı" — DEVİR NEDEN DURDU cümlesi aşağıda). ÖNERİ A (sonraki D4a / D4b turunda integrity dosyası izinli).
2. BM-6 (ödeme rolündeki açık kalem): planın `rol` alanı yeni yıl dosyasına yazılmıyor; kuyruk satırdan ayırt EDEMEZ. Seçenek A: devir satırını kind in / out ile yaz (Tahsilat / Ödeme
   raporları, kasa / banka okuyucuları devir satırını Ocak hareketi sayar — her birinde dışlama gerekir); seçenek B: ayrı işaret sütunu (GÖÇ). ÖNERİ B (okuyucu dışlamalarının hepsini
   saymak hata yatağı; işaret tek yerde) — kodlanmadı, ölçülen fark: ödeme rolündeki açık kalem devirli dosyada borç gibi kuyruğa girer (test edilmedi — DOĞRULANMADI).
3. İş 4 KDV Özeti detay satırı: GÖÇ gerekir (devir anında fatura satırı / matrah özetinin saklanması) ya da arşiv okuyucusu. ÖNERİ: göçle küçük tablo (`vat_openings`'e fatura no / matrah sütunu).
4. Yardımcı `test/fixtures/devir-d4a-yeni-yil.mjs` (`devirliKur`, sınırım dışı): yapay kimlikler (`${run}-cari-…`) ve ödenmemiş kartı atlıyor → yeni ön geçişle taksit görünümü programın devrinden
   farklı (kalan 0, gecikmiş net satırda). Yardımcıyı kullanan testler bu turda yeşil (komşu koşusu), ama yardımcı programın devrini artık taklit ETMİYOR. Öneri: yardımcı programın kimlik
   kalıbını (`devir-<yıl>-cari-<cari>-…`, `devir-<yıl>-kart-<kart>`) yazsın ya da programın devrini çağırsın (D4b düzeltmesine).

## 12. SONRAKİ SÜRÜME
- HIZ ölçümünde "olay döngüsü en çok" bazı yollarda 0 ms okunuyor: ölçücü sunucuyla AYNI süreçte (ana oturumun `olc-kart.mjs` yöntemi) — istek boyunca döngü tıkanınca örnek düşmeyebiliyor.
  Eski / yeni aynı yöntemle; karşılaştırma geçerli, mutlak değer değil (ölçüm nüansı — 20.11 kuralı).

## 13. DOĞRULANMADI
- ≤K'de "Hangi Taksite" bağıyla GEÇ taksite yazılmış ödeme (ön geçiş en eskiden düşer): taksit dağılımı farklı olabilir, toplam aynı (tasarım §1 (2)).
- Şüpheli alacaklı devirli dosya (İş 7), ödeme rolündeki açık kalem (BM-6).

## 14. DENENMEYEN
- B12 (Geri Al → yeniden devir, yedek geri yükleme, Şirket Verisini Sıfırla) — D4c TUR 2; B16 (iki kişi aynı anda) — bu turda kod yok.
- v2.5.1 gerçek kodundan zincirleme göç (İş 9) — bu turda göç yok, zincir değişmedi.
- Tam `npm test` (görev metni: koşulmaz); e2e (ekran senaryosu bu turda değişmedi; ekran görüntüsü elle betikle).
- Windows (ders 48): yeni testler dosya taşımaz / silmez (takas yardımcıları mevcut d4b2 düzeneği); CI ana oturumda.

## 15. CI listesi (ana oturumun birleşiminden sonra okunacak)
`test/devir-d4a3-kuyruk.test.mjs`, `test/devir-d4a3-takas.test.mjs` (yeni; `npm test` kümesine glob ile girer), beklentisi değişen dört dosya, komşu kümesi.

## 16. Kılavuz
Kılavuza dokunulmadı. Öneri metni YOK (kullanıcının gördüğü işlev değişmedi; devirli dosyada sayılar devirsizle aynı oldu).

## 17. DEVİR NEDEN DURDU
Bu turda devri durduran neden EKLENMEDİ / DEĞİŞMEDİ / KALDIRILMADI ('bekleyen' sınıfı kaldırılamadı — §11 (1)). Takası durduran ileti (koddan, değişmedi) "Devir Denetimi Tutmadı" ve
Mutabakat'ın kırmızı satırları. 100 bin veride ön denetimin durdurduğu madde (programın KENDİ cümlesi, AYNEN): "31.12.2026 ve öncesi tarihli 424 taslak fatura var (ör. numarasız belge —
Müşteri 8 T11, 12.09.2023, 1.766,62 TL …)." · neden "Taslak fatura devirde ne arşive ne yeni yıla kesin kayıt olarak geçer." · ne yapmalı "Faturalar'da taslakları açın." / "Taslağı kaydedin
ya da silin." / "Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın." · nereye Faturalar. Uygula reddi (409): "Ön denetimde devri durduran 1 neden var (her biri aşağıda ayrıca yazılı). Bu
nedenler giderilmeden yapılan devir yeni yılın açılış bakiyelerini yanlış kurar; devir başlatılmadı, yedek de alınmadı. Yapılacaklar: (1) Aşağıdaki her nedenin yapılacaklarını sırayla uygulayın. (2) Ön …".

## 18. Sonraki turlara
- D4a TUR 4'E: İş 4 (BAŞ MİMAR §11 (3) sonrası), İş 5'in dört sorusu (S-SUR7-1 önce `git grep` etki listesi; Tahsilat raporları toplamı değişiyorsa KULLANICIYA SORULMALI),
  S-D4A2-1 (K ve öncesinde mahsubu yapılmamış ay varsa ön denetimde DURUR — değiştireceği: ön izleme / uygula 409, Devir Raporu'nda yeni madde; bugün devir geçiyor ve 191 / 391 açılışta),
  İş 6, İş 7 (§7a'da ölçüldü — kırmızı), İş 9, BM-6 (BAŞ MİMAR §11 (2) sonrası); 100 bin verinin kuru koşusundaki kalan sınıflar (336.90, stock:opening, invoice:cheque,
  cheque:collections, opening:519 −7,97 — kök nedeni OKUNMADI) sınıf sınıf (ölçüm betiği `docs/kanit/2026-12-03/d4a3/olc-devir.mjs.txt`).
- D4b DÜZELTMESİNE: integrity `invoice:offset` devir kalemi hedefi (§11 (1)) → 'bekleyen' sınıfının kaldırılması; `devirliKur` yardımcısı (§11 (4)); d4a2-defter'in takas bloklarındaki
  `olcumSartAtla` artık gereksiz (bu turun `devir-d4a3-takas` testi kancasız geçiyor) — kaldırılabilir.
- D4c TUR 2'YE: Geri Al / Devri Yenile sonrasında tek borç sırasının ön geçişi (devir izi kalkınca girdi aynen — B12).
- D5'E (BM-T2-1 (b) seçici alanları): Kapatılacak Fatura / Mahsup Et seçicisi devir kalemini `account_entries.id` (`devir-<yıl>-kalem-inv:<fatura>`), eski faturanın numarası ve tarihi
  (satır açıklaması "Devir: <no> (<gg.aa.yyyy>)"; arşivdeki fatura kimliği kimlikte), kalanı tek borç sırasının `inv:<satır kimliği>` anahtarındaki `remaining`'den okur.
- KÂHİN BAKIMINA: bu turdan yeni kâhin okuması YOK (cari / defter kâhini taban = bu tur; yapım aşaması listesinde D4a etiketli kayıt yok). Yanıtlanan dört soru (S-SUR7-1, S-DKDV-1, S-D4B2-1, S-D4B1-1) ve S-D4A2-1 kâhinin toplu bakımına girer (kod D4a TUR 4'te).
- SÜRÜCÜ EŞLEMESİNE: `gerileme.py` devir planının dizilerini (newYear.cariler, archive.kapanisBakiyeleri, baglar) SIRALAMADAN karşılaştırıyor → her koşuda rastgele kimlik sırası yüzünden 106 / 122 koşuda sahte "FARKLI" (§6). Diziler kararlı anahtarla (cari adı + hesap; hesap kodu) sıralanıp karşılaştırılmalı. Sürücü devri UYGULAMIYOR (yalnız ön izleme): tek borç sırası / Cari Listesi / 519 devirli dosyada sürücüyle karşılaştırılamıyor — devir uygulanınca yeni yılın okumaları eşlemeye girmeli.

## 19. Commit'ler ve dal ucu
e95a9d9bc tasarım · 36bac144c kod + testler · 8c58b5f78 M15 süre sınırı · de7634f6d komşu kanıtı · b33477de2 B3b + mutasyon · 27898daae kancasız takas testi · 859a3d536 hız (okuma) ·
831125d10 ekran görüntüleri · e0dbd6e00 / ca832b3dd / 875e0de46 rapor + kâhin + devir yolu ölçümü · son commit: bu raporun kapanışı (yedek dalının ucu `git ls-remote origin claude/ajan-252-d4a3`).
Kod commit'leri yalnız 36bac144c (sunucu + test) ve 8c58b5f78 / b33477de2 / 27898daae (test). /dev/shm kopyaları (d4a3-eski, d4a3-mut) silindi.

## 20. Yeniden koşu komutları
```
cd <ağaç>; TZ=UTC|Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test test/devir-d4a3-kuyruk.test.mjs test/devir-d4a3-takas.test.mjs
python3 -I docs/kanit/2026-12-03/d4a3/mutasyon.py.txt <kopya kökü> <TZ> <çıktı.json> [M04]      # git checkout ile geri alır — yalnız ayrı kopyada
OLCUM_PAROLA=… flock -x <olcum.lock> node docs/kanit/2026-12-03/d4a3/olc-hiz.mjs.txt <kod kökü> <temiz-100k kopyası> <gövde klasörü> 2   (dosyayı .mjs olarak kopyalayın)
node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo <scratchpad/d4a2/surucu-liste.txt> --tz UTC,Europe/Istanbul --program <kök> --cikti <klasör> --paralel 2
npm run test:kahin-cari; npm run test:kahin-defter
```
