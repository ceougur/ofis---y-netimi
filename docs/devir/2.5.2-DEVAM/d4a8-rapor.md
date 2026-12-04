# D4a TUR 8 — RAPOR (TASLAK — adım adım yazılıyor)

Taban `t252-d4a8-taban` = 5eb8ca81b. Yedek dalı `claude/ajan-252-d4a8`. İş 0 (yeniden üretim, nasıl bozulur, kısa tasarım): `d4a8-tasarim.md`.

SÜREN KOŞU: (1) `kahin8.sh` defter / sürücü / cari + `kuyruk1.sh pos` (başlangıç 04.12 02:39 UTC; kanıt `docs/kanit/2026-12-04/d4a8-kahin/`, `d4a8-is1-oneri/`); (2) `hiz8.sh` UTC eski-once +
İstanbul yeni-once (özel kilit bekleniyor 02:41 UTC; kanıt `docs/kanit/2026-12-04/d4a8-hiz/`).

## 1. Değişen gözlenebilir davranış (önce → sonra)

- **Devir › Ön İzleme (ve Devir Raporu, kuru koşu, takaslı devir başlatma):** K (31.12.2026) ve öncesinde dönemi kapanmış, KDV mahsubu yapılmamış ay varsa ön denetim artık DURDURUR.
  Önce: yalnız Aralık için UYARIR "Önce Aralık Mahsubunu Yapın" ("Aralık 2026 KDV Mahsup Fişi yapılmamış."), devir yapılabiliyordu; devirli Ocak KDV Özeti "Ödenecek KDV 80,00 TL"
  çıkıyordu, devirsiz dosyada "Önceki Dönemden Devreden KDV 400,00 TL / Sonraki Döneme Devreden KDV 320,00 TL" (İş 0 (b)). Sonra: ön izleme DURDURUR "KDV Mahsubu Yapılmamış Ay Var",
  kuru koşu ve takaslı devir 409 aynı nedenle; Aralık mahsubundan sonra devir sürer, devirli Ocak = devirsiz Ocak (400,00 / 320,00).
- Aralık mahsupsuz ve KDV'liyse eski 'aralik-mahsubu' UYARIR maddesi artık ÇIKMAZ (aynı şeyi DURDURUR maddesi söyler); Aralık'ın KDV hareketi yoksa uyarı AYNEN kalır.
- **POS (İş 1): DEĞİŞMEDİ** — 'Bankaya Geçmemiş POS Tahsilatı Var' durması AYNEN (BAŞ MİMAR KARARI GEREKİYOR BM-D4A8-1, §8).
- Devirsiz dosyada hiçbir okuma değişmedi: değişen kod yalnız devir ön izlemesinin olgusu (`plan-reader.mjs`) ve ön denetimi (`preflight.mjs`); Mutabakat, Banka › POS, Ana Defter, KDV
  Özeti / KDV Mahsup Fişi kodu DEĞİŞMEDİ (`git diff --stat t252-d4a8-taban..HEAD -- server` yalnız bu iki dosya).

## 2. Değişen dosyalar

| dosya | değişiklik |
|---|---|
| `server/lib/devir/plan-reader.mjs` | `kdvMahsupsuzAylar` (yeni, dışa açık) + `preflightFacts.kdvMahsupsuz` |
| `server/lib/devir/preflight.mjs` | 'kdv-mahsup-yapilmamis' DURDURUR (`kdvMahsupsuzIletisi`, dışa açık); 'aralik-mahsubu' uyarısı yalnız durdurma yokken; yılın belirtme eki yardımcısı |
| `test/devir-d4a8-kdv-mahsup.test.mjs` | YENİ (5 madde) |
| `test/devir-d3-ileti-tum.test.mjs` | ileti kataloğuna yeni nedenin olgusu (bütün şablonlar dört alan) |
| `test/devir-d3-ileti.test.mjs` | beklenti BİLEREK: DURDURUR listesine 'kdv-mahsup-yapilmamis' (600,00 TL elle), uyarılardan 'aralik-mahsubu' çıktı; Devir Raporu satırında güvence cümlesi; kaynak tarayan denetim yeni yardımcıyı tanır |
| `test/devir-d3-olgu.test.mjs` | beklenti BİLEREK: e-Belge sayımı KDV maddesinden ayrı okunur; kilit testinin dünyası devredilebilir olsun diye KDV'li aylar sırayla mahsup edilir |

TARAMA (ders 10 — komşular `git grep`'le): `preflight` / `plan-reader` / `onDenetim` / `aralik-mahsubu` / `admin/devir` geçen bütün testler: `test/devir-*.test.mjs` (hepsi, dört parça), devir
fikstürleri (`devir-d4a-yeni-yil`, `devir-d4b1-ortak`, `devir-d4b2-ortak`, `devir-d4c1-ortak`, `devir-d4a7-bag` — yalnız devir testlerince kullanılıyor), `kilit-bm-t5-3-251`,
`kilit2-devir-sonradan-kilit-251`, `kilit2-ileti-adimlari-251`; kâhin / sürücü (`test/bagimsiz/muhasebe-surucu/*`, mobil-erisim ve whatsapp-248 sürücüleri devir ön izlemesini çağırmıyor
— yalnız ad eşleşmesi) §6.

## 3. KDV TABLOSU (İş 2 — S-D4A2-1 = A)

Senaryo ana oturumun ölçümü (Kasım satış 1.000 + %20, alış 500 + %20, Kasım mahsubu; Aralık satış 2.000 + %20, alış 4.000 + %20, Aralık tarihli Ocak dönemli alış 300 + %20; Ocak satış 700 + %20).
Tutarlar ELLE (belgelerin KDV'si %20); program yanıtıyla aynı (test/devir-d4a8-kdv-mahsup.test.mjs).

| ay | Hesaplanan / İndirilecek | mahsup | ön denetim | cümle (programın, AYNEN) |
|---|---|---|---|---|
| Kasım 2026 | 200,00 / 100,00 | VAR | sayılmaz | — |
| Aralık 2026 | 400,00 / 800,00 (A-12'nin 60,00'ı Ocak döneminde — girmez) | YOK | DURDURUR | ne oldu "Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 400,00 TL, İndirilecek KDV 800,00 TL)." · neden "Devredilen yılın günleri yeni yıl dosyasında kapalıdır; mahsup fişi devirden sonra yazılamaz ve devreden KDV yeni yıla geçmez, bu yüzden devir duruyor." · ne yapmalı "Devirden önce KDV Mahsubu'ndan Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın." · nereye "Vergi › KDV Mahsup Fişi" (§9 not) |
| Aralık 2026 | 400,00 / 800,00 | VAR | sayılmaz → kuru koşu + takas 'done'; KDV Özeti Ocak devirli = devirsiz: Önceki Dönemden Devreden KDV 400,00 TL, Sonraki Döneme Devreden KDV 320,00 TL | — |
| Ekim + Kasım + Aralık (hepsi mahsupsuz) | 100,00 / 0,00 · 200,00 / 100,00 · 400,00 / 800,00 | YOK | tek madde "KDV Mahsubu Yapılmamış Aylar Var" | ne oldu "Ekim 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 100,00 TL, İndirilecek KDV 0,00 TL); Kasım 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 200,00 TL, İndirilecek KDV 100,00 TL); Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 400,00 TL, İndirilecek KDV 800,00 TL)." · ne yapmalı "Devirden önce KDV Mahsubu'ndan Ekim 2026'yı, Kasım 2026'yı ve Aralık 2026'yı sırayla mahsup edin, sonra devri yeniden başlatın." |
| yalnız Aralık tarihli Ocak dönemli alış (300 + %20) | Aralık 0 / 0 | YOK | DURDURMAZ (Ocak'ın mahsubu yeni yılda) | — |
| S4: Kasım mahsubundan SONRA Kasım alışı İptal Et | Aralık 400,00 / 700,00 (800 − 100; KDV Mahsup Fişi ön izlemesi de 700,00, taşınan −100,00) | YOK | DURDURUR | "Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 400,00 TL, İndirilecek KDV 700,00 TL)." |
| mahsupsuz ay Dönem Kilidi içinde / sonraki ay mahsup edilmiş (birim düzeyi) | — | YOK | adımlar önce engeli kaldırır | "Ekim 2026 Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.09.2026 yazıp Kilitle'yi seçin (kilit geriye alınır)." · "Sonraki ayın mahsubu yapılmış (Kasım 2026); önce bu mahsubu geri alın." (birden çoksa "Sonraki ayların mahsubu yapılmış (…); önce bu mahsupları en yeniden başlayarak geri alın.") |

Kural (kod): ay sonu ≤ K, devir tabanından sonra, etkin (geri alınmamış) mahsubu yok, Hesaplanan ya da İndirilecek ≠ 0 → durdurur. Tutarlar KDV Mahsup Fişi'nin kuralıyla (391 belgenin ayı;
191 "KDV İndirim Dönemi" belge ayından farklı alışta dönem ayı; mahsup maddeleri hariç; devrin vergi açılışı kendi dönemine; S4 azaltan kayıt taşınır) — Ana Defter yevmiyesinden, ikinci
formül yok (`routes/tax.mjs` figureTable / monthPosition'ın aynısı plan okuyucuda; o dosya YALNIZ OKUNDU).

## 4. Testler (kırmızı nedeni + yeşil, iki TZ)

| test | tabanda (ayrı kopya `/dev/shm/d4a8-eski/kod`, t252-d4a8-taban) | bu turda UTC · İstanbul |
|---|---|---|
| `devir-d4a8-kdv-mahsup` (YENİ, 5 madde) | 1/5 — BEKLENEN NEDENLE kırmızı (iki TZ): (1)(2)(4) "expected 1, actual 0" (ön izlemede 'kdv-mahsup-yapilmamis' yok — devir yapılabiliyor); (3) "kdvMahsupsuzIletisi yok (taban)" (işlev yok); (5) mahsuplu Aralık YEŞİL (tabanda da devirli = devirsiz — aşırı durmanın bekçisi) | 5/5 · 5/5 |
| `devir-d3-ileti` (BİLEREK) | — | yeşil · yeşil (yeniden koşu `d4a8-tekrar-*` 42/42 · 42/42) |
| `devir-d3-olgu` (BİLEREK) | — | yeşil · yeşil (aynı koşu) |
| `devir-d3-ileti-tum`, `kilit-bm-t5-3-251`, `kilit2-devir-sonradan-kilit-251`, `kilit2-ileti-adimlari-251` | — | yeşil · yeşil (aynı koşu) |

Komşu koşusu (`test/devir-*.test.mjs` bütünü, UTC, dört parça — beklenti güncellenmeden ÖNCE, ebeeda2be): p1 120/124, p2 145/147, p3 133/133, p4 150/150 = 548/554; altı kırmızının hepsi
`devir-d3-ileti` (4) ve `devir-d3-olgu` (2), neden: yeni DURDURUR maddesi (beklenen) → beklentiler 9d63cc534'te güncellendi, yeniden koşu yeşil. Kanıt `docs/kanit/2026-12-04/d4a8-is2/`.

## 5. Mutasyon (İş 6; ayrı kopya `/dev/shm/d4a8-mut/kod`, iki TZ; betik `docs/kanit/2026-12-04/d4a8-mutasyon/betik-mutasyon8.py.txt`)

| mutant | kural | tur 1 (9d63cc534) | tur 2 (b17219ee4) · yakalayan |
|---|---|---|---|
| K1 KDV durdurması kaldırıldı | mahsupsuz ay durdurur | ÖLDÜ | ÖLDÜ · (1)(2)(4) |
| K2 Aralık tarihli Ocak dönemli belge Aralık'a sayılır | Ocak dönemli belge durdurma nedeni değil | ÖLDÜ | ÖLDÜ · (1)(2)(4) |
| K3 mahsubu yapılmış ay da durdurur | mahsuplu ay durdurmaz | ÖLDÜ | ÖLDÜ · (1)(4)(5) |
| K4 dönemi K'den sonra olan ay da durdurur | yalnız ≤K | ÖLDÜ | ÖLDÜ · (1)(2)(4)(5) |
| K5 kilitli ayın adımı yok | cümle — adım yürür | ÖLDÜ | ÖLDÜ · (3) |
| K6 S4 azaltan kayıt İndirilecek'ten düşülmez | tutar mahsup ekranıyla aynı | **YAŞADI** → test (4) eklendi | ÖLDÜ · (4) |
| K7 Aralık uyarısı durdurmayla birlikte yine çıkar | aynı şey iki kez söylenmez | ÖLDÜ | ÖLDÜ · (1) |
| M02 (D4a TUR 2) G-3 dönem boyutu yazımda yok sayılır | kararın (4)'ü: KDV açılışının dönem boyutu | ÖLDÜ | ÖLDÜ · (5) devirli Ocak "Önceki Dönemden Devreden KDV" 400 ≠ 460 |
| **Toplam** | | 7 / 8 | **8 / 8** (iki TZ) |

M02 (kararın (4)'ü): D4a TUR 2'de yaşıyordu (dönem yalnız mahsupsuz devirde anlam taşıyordu). Kural A ile ≤K dönemli mahsupsuz KDV artık devre GİRMEZ; dönem boyutu Aralık tarihli Ocak dönemli
belgede (60,00) anlam taşır ve test (5) yakalar — mutantla 191 açılışı dönemsiz yazılıyor, KDV Özeti Ocak "Önceki Dönemden Devreden KDV" 460,00 (devirsiz 400,00).

## 6. KÂHİN KARŞILAŞTIRMASI (İş 4) — SÜRÜYOR

Taban tarafı: TUR 7 devamının koşusu (commit 60ea48047; ürün kodu ve `test/bagimsiz` `t252-d4a8-taban` ile BAYT BAYT aynı — `git diff --stat 60ea48047 t252-d4a8-taban -- server
test/bagimsiz package.json` boş) — `docs/kanit/2026-12-04/d4a7d-kahin/` (cari 29.333/29.333 iki TZ, defter 187/187 iki TZ, sürücü 19.230/19.838 · 164 başarısız · 444 atlanan).

## 7. POS TABLOSU (İş 1) — SÜRÜYOR (deney kopyası)

## 8. BAŞ MİMAR KARARI GEREKİYOR

### BM-D4A8-1 — POS açılışı (İş 1) dosya sınırı içinde yapılamıyor
NEDEN: devirli dosyada ≤K POS satışının kaynak cari olayı (fin_events) budanır. Programın her şirket açılışında koşan açılış onarımı (`server/app.mjs:614` → `server/lib/bank/repair.mjs`
`repairBank`, adım "c + d) kaynak satırı silinmiş POS satışları", satır ~163: `SELECT … FROM pos_sales WHERE kind = 'sale' AND status = 'active'` + `eventRows(...)` boşsa) bu satışı
"kaynağı silinmiş" sayar: bütün kalemleri bekliyorsa satışı 'void' yapar. Sınır içindeki kod (komisyon sorgusunun devir tabanı + K+1 108.NN açılışı + durmanın kaldırılması) yazıldığında
ön izleme / kuru koşu / takas 'done' oldu, ama programın yeniden başlatılmasından sonra 30.12 satışı 'void': Banka › POS bekleyen 0, Ocak aktarımı 0 kalem, 108 = 780 kalıcı, Mutabakat
kırmızı `pos:terminal:108.01` fark 780 (kanıt `docs/kanit/2026-12-04/d4a8-is1-oneri/yeni-pos-temel-UTC-repair-oncesi.txt`). Denetim izinde 'bank.pos.voided' YOK (onarımın doğrudan
UPDATE'i) — kullanıcı nedenini göremez.
İKİNCİ AÇIK (aynı kök): `server/lib/bank/pos.mjs` `origins()` (~640) ve `originOf` (~687, ~549) `JOIN fin_events e ON e.id = s.event_id` — budanmış ≤K satış yeni yılda POS İadesi formunun
"Asıl POS İşlemi" listesinde GÖRÜNMEZ (K'de satılıp Ocak'ta iade alt durumu; yalnız satış kimliğiyle yapılan iade çalışır).
EN KÜÇÜK ÖNERİ: (1) `repair.mjs` (c + d) sorgusuna devir tabanı koşulu — tek satır + içe aktarma (`docs/kanit/2026-12-04/d4a8-is1-oneri/repair-oneri.patch`); devirsiz dosyada taban NULL,
sonuç aynen. (2) pos.mjs'in iki sorgusu `LEFT JOIN` + devir tabanı (≤K satışta olay yoksa da listele) — iade akışının carisi ≤K olayda tutulduğundan ayrıca KULLANICIYA SORULMALI (§10).
(3) Bu ikisi kabul edilince `pos-acilis.patch` aynen uygulanır. Kod bu turda GERİ ALINDI; öneri yaması ve deney çıktıları `docs/kanit/2026-12-04/d4a8-is1-oneri/`.

## 9. DEVİR NEDEN DURDU

| | kod | başlık | cümleler (programın, AYNEN) |
|---|---|---|---|
| EKLENDİ | kdv-mahsup-yapilmamis (DURDURUR) | "KDV Mahsubu Yapılmamış Ay Var" / "KDV Mahsubu Yapılmamış Aylar Var" | §3 tablosu (ne oldu / neden / ne yapmalı / kilit ve sonraki mahsup adımları); nereye "Vergi › KDV Mahsup Fişi"; güvence "Verileriniz değişmedi." (Devir Raporu'nun "Neden Duruyor" satırında güvenceyle) |
| DEĞİŞTİ | aralik-mahsubu (UYARIR) | "Önce Aralık Mahsubunu Yapın" | cümle AYNEN; yalnız Aralık'ın KDV hareketi yokken (mahsupsuz ve KDV'liyse DURDURUR maddesi söyler) |
| KALDIRILMADI | pos-bekleyen | "Bankaya Geçmemiş POS Tahsilatı Var" | AYNEN (BM-D4A8-1) |

NOT (gidilecek yer — kullanıcı görür): mevcut hedef `DEVIR_TARGETS.kdvMahsup` = "Vergi › KDV Mahsup Fişi" (D4a öncesinden; 'aralik-mahsubu' da kullanıyor). Programda "Vergi" menüsü YOK; KDV Mahsup
Fişi'ne yol "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" (`client/assets/hof-tax.js` başlık yorumu, `hof-report-center.js:546`); hedef `tax:vat-offset`'i işleyen istemci kodu da yok (Devir
ekranı D5'te). Kararın (2)'si nereyi "Vergi › KDV Mahsubu" yazıyor. Hedef bu turda DEĞİŞTİRİLMEDİ — §8 BM-D4A8-2.

### BM-D4A8-2 — KDV mahsubunun gidilecek yeri
ÖNERİ: `DEVIR_TARGETS.kdvMahsup.ekran` = "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" (gerçek yol; 'aralik-mahsubu' uyarısı da düzelir); D5 ekranı `tax:vat-offset` hedefini KDV Mahsup Fişi
penceresine bağlar. Kararın cümlesindeki "KDV Mahsubu'ndan" (ne yapmalı) AYNEN kalır.

## 10. KULLANICIYA SORULMALI

### S-D4A8-1 — K'de POS'la satılıp Ocak'ta iade edilen tahsilat (BM-D4A8-1 kabul edilirse açılır; uç durum)
Durum (İş 0 alt durum "iade-ocak"): 30.12 800 TL POS satışı (komisyon 20, valör 04.01), 03.01.2027'de 400 TL'si POS İadesi (oransal komisyon iadesi 10). Devirsiz dosyada: Ocak 108 B 10 /
A 790, 653 Ocak A 10, 102 780. Devirli dosyada ≤K satışın cari olayı arşivde — iade formunun "Asıl POS İşlemi" listesi satışı göstermez (pos.mjs JOIN), iadenin cari tarafı (müşteriye
alacak) ≤K olaydan okunur.
- A (ÖNERİ): devirli dosyada da iade asıl satışa bağlanabilsin — liste devir tabanı öncesi satışı olay olmadan da gösterir, cari kaynağı satışın kendi carisi (pos_sales'te) okunur; sayılar
  devirsizle aynı (Ocak 108 B 10 / A 790, 653 A 10). Kod pos.mjs'te (sınır dışı — BM-D4A8-1 (2)).
- B: Ocak'ta iade edilen ≤K POS satışı varsa (ya da bekleyen POS tahsilatı varsa) devir yine durur ('pos-bekleyen' aynen) — Aralık sonunda POS'la satış yapan şirkette devir Ocak başında
  yapılamaz (sürücüde 4 rastgele senaryonun 1'i bu sınıra takılıyordu — TUR 7 §14).
- C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır): iade, satış kimliğiyle (asıl işlem listesinden değil) yapılır; sayı aynı.
Yaygın programlarda nasıl: doğrulanmadı (belgesi / ekranı okunmadı — REFERANS PROGRAMLAR kuralı).

## 11. BM-K4A-1 (1) YENİDEN ÜRETİM (KOD YOK — d4a8-tasarim.md (c); iki TZ aynı)

| alt durum | bugün | cümle (AYNEN) | KİLİT 4b-2'den sonra gereken |
|---|---|---|---|
| (A) etkin fiş K−1'i ya da öncesini düzeltiyor (kilit 30.06 → fiş 01.07.2026 → kilit K) | yeni fark yokken ön izleme DURDURUR boş — gereksiz durma YOK; yeni fark 2.000,00 iken yalnız 'Kural Farkı Eski Yılda Düzeltilmeli', adımlarda Ters Kaydet YOK, adımlar sırayla yürüyor | — (TUR 7 BM-K2-1 ile KAPANDI) | — |
| (B) etkin fiş YENİ YILDA (kilit K → fiş 01.01.2027), kilit fişin tarihinden ileride (31.01.2027); yeni fark | ileti ÇIKIŞSIZ (bulgu SÜRÜYOR) | ilk adım "Önce Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2027-000001 (01.01.2027) fişini Ters Kaydet ile geri alın; fiş etkinken kilit 30.12.2026 gününe alınamaz." → Ters Kaydet 409 "Ters Kayıt Fişi 01.01.2027 tarihli; 31.01.2027 ve öncesi kapatılmış (kilitli) dönemdir." | ileti / ipucu kilidin ŞİMDİKİ yerine göre (S-DKK4A-1 = A): önce "kilit 31.12.2026" adımı, sonra Ters Kaydet, sonra kilit 30.12 → fiş 31.12 → kilit 31.01.2027 (sunucunun kendi kilit iletisinin yürüyen sırası) — devir ön denetimi KİLİT 4b-2'nin tek işlevini kullanır |

## 12. GÖÇ
Göç 64 KULLANILMADI (İş 2 yeni tablo / sütun istemedi — `vat_offsets`, `invoices.vat_period`, `settings` okunur).

## 13. v2.5.1 ZİNCİRİ (İş 3) — SONRAKİ DEVİR TURUNA
Yapılmadı: İş 1'in BM-D4A8-1'e takılması ve İş 2'nin komşu / mutasyon / kâhin / hız / tam test kanıtı zamanı aldı; v2.5.1 zincirinin İş 1 (Aralık sonu POS satışı) parçası BM-D4A8-1 kararına
bağlı. Kalan adım AYNEN TUR 7 İş 4'ün tanımı (iki şirket, 12+ ay, binlerce satır, /dev/shm'de üretim, tohum + komut; İş 2'nin KDV mahsubu yapılmış ayları dahil) → §SONRAKİ DEVİR TURUNA.

## 14. KURU BİRLEŞİM (`git merge-tree --write-tree HEAD <etiket>`, 04.12 ~02:10 UTC, HEAD a84b8eb82 — ürün kodu sonraki commit'lerde değişmedi)

| etiket | sonuç |
|---|---|
| t252-k4b1-uc | ÇAKIŞMASIZ (ağaç cb7915780) |
| t252-bkt2-uc | ÇAKIŞMASIZ (ağaç 98482777d) |
| t252-se2-sinama1 | ÇAKIŞMASIZ (ağaç dbf56eec2) |
| t252-c6on-uc | ÇAKIŞMASIZ (ağaç c2d3651fc) |
