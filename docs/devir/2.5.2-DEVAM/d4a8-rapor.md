# D4a TUR 8 — RAPOR

Taban `t252-d4a8-taban` = 5eb8ca81b. Yedek dalı `claude/ajan-252-d4a8`. İş 0 (yeniden üretim, nasıl bozulur, kısa tasarım): `d4a8-tasarim.md`.

SÜREN KOŞU: YOK (04.12 05:45 UTC — bütün koşular bitti; kopyalar silindi).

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

## 6. KÂHİN KARŞILAŞTIRMASI (İş 4; kâhin DEĞİŞMEDİ)

Taban tarafı: TUR 7 devamının koşusu (commit 60ea48047; ürün kodu ve `test/bagimsiz` `t252-d4a8-taban` ile BAYT BAYT aynı — `git diff --stat 60ea48047 t252-d4a8-taban -- server
test/bagimsiz package.json` boş) — `docs/kanit/2026-12-04/d4a7d-kahin/` (cari 29.333/29.333 iki TZ, defter 187/187 iki TZ, sürücü 19.230/19.838 · 164 başarısız · 444 atlanan).
Bu tur: ürün kodu b17219ee4 (koşular süren commit'lerde — 1f4d1a1aa, 6a95930f1, 20618ef73 — yalnız belge / kanıt farkı); betik `docs/kanit/2026-12-04/d4a8-kahin/betik-kahin8.sh.txt`, karşılaştırma `betik-cmp-kahin8.py.txt` → `karsilastirma-taban-yeni-son.txt` (TUR 7 §14 yöntemi: sürücünün her
TZ'de `<senaryo>.fark.json` bayt bayt, ozet.json süre / yol alanları hariç, konsol satır satır).

| koşu | taban (TUR 7 devamı) | bu tur | fark |
|---|---|---|---|
| kâhin defter UTC · İstanbul | 187/187 · 187/187 | 187/187 · 187/187 | yalnız kanıt adı satırı |
| kâhin cari UTC · İstanbul | 29.333/29.333 · 29.333/29.333 | 29.333/29.333 · 29.333/29.333 (7 bilinen sınır, 385 yapım aşaması — taban ile aynı) | konsol satır satır AYNI (yalnız kanıt adı satırı ve npm bildirimi); İstanbul'un ilk koşusu 04:38'de kuyruk işinin 2 saatlik sınırına takıldı (BELİRSİZ, sayılmadı), yalnız o adım yeniden koşuldu (04:39–04:50, çıkış 0) |
| muhasebe sürücüsü (iki TZ tek koşuda) | 19.230/19.838 · 164 başarısız · 444 atlanan | 19.310/19.924 · 170 başarısız · 444 atlanan | 171 senaryonun 169'u her TZ'de bayt bayt AYNI; 2 senaryo × 2 TZ değişti (aşağıda) |

Değişen senaryolar (her ikisi iki TZ, iki cari seçeneği — `devir` ve `devir@sadece_bakiye`):
- `s04-gider-yansitma-stopaj-devir`: ön izleme yeni DURDURUR maddesiyle durdu — "Mayıs 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 0,00 TL, İndirilecek KDV 800,00 TL)." (cümlenin kalanı §3'teki
  kalıp: "… Devirden önce KDV Mahsubu'ndan Mayıs 2026'yı mahsup edin, sonra devri yeniden başlatın."). Tabanda devir sürüyordu (kâhin devri bekliyor) → red farkı.
- `s130-kd-esmm-defter-turu-devir`: "Kasım 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 2.000,00 TL, İndirilecek KDV 600,00 TL)." — aynı.
- Devir durunca sürücü devirsiz dosyanın yıl sonu satırlarını değerlendirir: AYNI 18.764 → 18.836 (+72), U 466 → 474 (+8, etiket F06-FINANSMAN-251 52 → 60); P / K / R / SINIFLANMADI / ÖLÇÜLEMEDİ /
  SUSMA DEĞİŞMEDİ (24 / 90 / 24 / 8 / 422 / 22). Red farkı 10 → 14 (+4 = 2 senaryo × 2 seçenek; TZ başına). Başka hiçbir senaryoda, hiçbir hesap / cari satırında sayı değişmedi.
- POS senaryoları (s23, s72, rastgele-7): DEĞİŞMEDİ — 'pos-bekleyen' durması sürüyor (BM-D4A8-1).
KÂHİNİN SONRAKİ BAKIMINA GİRDİ (kâhin değişmez — ders 5, 40): (1) S-D4A2-1 = A — K ve öncesinde KDV mahsubu yapılmamış ay devri durdurur (s04, s130: kâhin devri bekliyor); (2) TUR 7'den süren:
POS bekleyen beklentisi (BM-D4A8-1 kararına bağlı) ve devir durduğunda arşiv satırları için sürücü etiketi.

## 6b. HIZ (İş 5) ve 100 BİN SINIF TABLOSU (ölçüm kopyası `temiz-100k`; eski = taban 5eb8ca81b `/dev/shm/d4a8-eski/kod`, yeni = b17219ee4 `/dev/shm/d4a8-mut/kod` değişmemiş)
Betikler `docs/kanit/2026-12-04/d4a8-hiz/betik-hiz8.sh.txt` + `betik-olc8.mjs.txt`; ham çıktı `hiz8-<eski|yeni>-<TZ>.json|log`, `kosu-hiz8.txt`. Her koşu `flock -x -w 3600 …/olcum.lock` içinde, kilitten sonra
90 sn bekleme; sıra UTC'de eski önce, İstanbul'da yeni önce; her kod kendi taze veri kopyasında (`/dev/shm`), taslaklar (424) API ile silinir, admin parolası koşuya özgü geçici parola
(bellekte; hiçbir dosyada yok). Akış her iki kodda AYNI: ön izleme 1 (ham) → KDV Mahsup Fişi 2021-01 … 2026-12 sırayla (programın kendi ucu) → ön izleme 2 → kuru koşu → ön izleme 3 → takaslı devir →
yeniden aç → yeni yıl Defter Mutabakatı. Başlangıç yükü (1 dk) her koşuda ≤ 2 → GEÇERLİ.

| adım (ms; olay döngüsü en çok ms) | eski UTC | yeni UTC | eski İstanbul | yeni İstanbul |
|---|---|---|---|---|
| başlangıç yükü (1 dk) | 0,63 | 1,07 | 1,36 | 0,61 |
| ön izleme 1 (ham veri) | 15.316 (155) | 15.435 (144) | 16.042 (120) | 14.033 (152) |
| ön izleme 2 (mahsuplu) | 15.183 (121) | 14.885 (193) | 14.796 (125) | 14.607 (149) |
| kuru koşu | 46.443 (304) | 45.280 (286) | 46.345 (312) | 46.780 (331) |
| ön izleme 3 | 15.372 (166) | 15.603 (166) | 14.302 (140) | 16.164 (179) |
| takaslı devir | 42.509 (293) | 46.127 (321) | 44.574 (302) | 46.460 (327) |
| yeni yıl Defter Mutabakatı | 2.571 · 92 / 92 | 2.541 · 92 / 92 | 2.323 · 92 / 92 | 2.388 · 92 / 92 |

Okuma: ön izleme ve kuru koşu farkları iki yönde ve ±%8 içinde (sıra etkisi: her TZ'de ilk koşan kod ön izleme 1'de yavaş). Takaslı devir iki TZ'de de yenide yavaş (+3.618 ms %8,5 UTC — eski
önce; +1.886 ms %4,2 İstanbul — yeni önce); bu turun takas yoluna eklediği tek iş ön denetimin KDV olgusu (yevmiye zaten kurulu, yalnız bir geçiş + iki sorgu). Bileşen payı ve takas tekrarı
aşağıdaki iki ek ölçümle ayrıldı (§6b-ek). Olay döngüsü en çoğu en yüksek 331 ms (kuru koşu) — tabanda 312.

§6b-ek (1) ÖN İZLEMENİN BİLEŞEN ZAMANLAMASI — programın kendi `zamanlama` alanı (plan-worker.mjs), her kodda 3 ön izleme ham + 3 mahsuplu, taze kopya, özel kilit + 90 sn (betik
`betik-olc8z.mjs.txt`, `betik-hiz8z.sh.txt`; ham `hiz8z-*.json`). Medyan ms:

| | eski UTC | yeni UTC | eski İstanbul | yeni İstanbul |
|---|---|---|---|---|
| `onDenetim` ham veri | 1.133 | 1.312 | 1.142 | 1.283 |
| `onDenetim` mahsuplu | 1.112 | 1.123 | 1.025 | 1.291 |
| `toplam` ham | 13.162 | 12.414 | 12.261 | 12.979 |
| `toplam` mahsuplu | 12.612 | 12.186 | 12.759 | 12.881 |

Başlangıç yükleri (1 dk) 0,56 / 1,44 / 1,22 / 0,58 — hepsi ≤ 2 (GEÇERLİ); İstanbul'da yeni önce.
Ön denetimin KDV olgusunun payı ≈ +0,01 … +0,27 sn (medyanlar) (ön izleme toplamının ≤ %2,1'i; ön izleme toplamları gürültü içinde, iki yönde).

§6b-ek (2) TAKASLI DEVİR ABBA (UTC; eski, yeni, yeni, eski; her biri taze kopya, mahsup → ön izleme → takas; kuru koşu yok; betik `betik-olc8t.mjs.txt`, `betik-hiz8t.sh.txt`; ham `hiz8t-*.json`):
eski 43.680 · yeni 44.996 · yeni 45.578 · eski 45.580 ms → ortalama eski 44.630, yeni 45.287 (+657 ms, %1,5); her koşu takas 'done'. Ana ölçümdeki +3,6 / +1,9 sn bu tekrarla
GÖRÜLMEDİ (sıra / gürültü); kötüleşme yok diye okunur, kabul ana oturumun ölçümüyle (ders 53).

100 BİN SINIF TABLOSU (DEVİR NEDEN DURDU; programın KENDİ ön izlemesi):
| durum | eski kod | yeni kod |
|---|---|---|
| ham veri (hiç mahsup yok; KDV hareketleri Ekim 2022'de başlar) | DURDURUR yok; UYARIR aralik-mahsubu, yeniden-baslatma, erken-devir | DURDURUR `kdv-mahsup-yapilmamis` "KDV Mahsubu Yapılmamış Aylar Var" — 49 ay (Ekim 2022 … Ekim 2026); UYARIR aynı üçü |
| KDV Mahsup Fişi 51 ay (2022-10 … 2026-12; 2021-01 … 2022-09 her biri 409 "Ocak 2021 ayında KDV hareketi (391 / 191) ve devreden KDV yok; mahsup edilecek tutar yok.") | DURDURUR yok; UYARIR yeniden-baslatma, erken-devir | AYNI |
| kuru koşu / takas / yeni yıl Mutabakatı | done, kırmızı değişmez yok / done / 92 / 92 | AYNI |

Durma cümlesi (veriye dokunmadan, ön izleme 1, iki TZ aynı) AYNEN — başlık "KDV Mahsubu Yapılmamış Aylar Var"; ne oldu (4.775 karakter) ilk ve son parça: "Ekim 2022 KDV mahsubu yapılmamış (Hesaplanan
KDV 26.961,74 TL, İndirilecek KDV 178.216,22 TL); Kasım 2022 KDV mahsubu yapılmamış (Hesaplanan KDV 1.191.320,26 TL, İndirilecek KDV 530.774,14 TL); … ; Ekim 2026 KDV mahsubu yapılmamış (Hesaplanan
KDV 54.693,63 TL, İndirilecek KDV 62.671,86 TL)."; neden "Devredilen yılın günleri yeni yıl dosyasında kapalıdır; mahsup fişi devirden sonra yazılamaz ve devreden KDV yeni yıla geçmez, bu yüzden
devir duruyor."; ne yapmalı (tek adım) "Devirden önce KDV Mahsubu'ndan Ekim 2022'yi, Kasım 2022'yi, Aralık 2022'yi, Ocak 2023'ü, … , Eylül 2026'yı ve Ekim 2026'yı sırayla mahsup edin, sonra devri
yeniden başlatın."; nereye "Vergi › KDV Mahsup Fişi" (BM-D4A8-2); tam metin `hiz8-yeni-UTC.json` → `onIzleme1Durdurur`. Sonra kopyada mahsup yapıldı ve devir sürdü (tablo). İlk ölçüm (yalnız
2026 mahsubu; `ilk-hiz8-*`) 39 ay (Ekim 2022 … Aralık 2025) için yine durdu — S-D4A8-2'nin kaynağı.
Not: ham veride Kasım / Aralık 2026'nın kendi KDV hareketi yok (listede değil); 'aralik-mahsubu' UYARISI eski koddaki gibi sürer (Aralık listede değilse). Kendi hareketi olmayıp yalnız
önceki aydan DEVREDEN KDV taşıyan ay (burada Kasım / Aralık 2026: mahsup ucu ikisini de 200 ile yazdı) kuralda durdurma nedeni DEĞİL (S4 yalnız AZALTAN kaydı taşır). Ekim 2026'ya kadar mahsup
edilip Kasım / Aralık mahsup edilmeden devredilen dosyada Ocak 2027 KDV Özeti'nin devirli = devirsiz olup olmadığı ÖLÇÜLMEDİ (DOĞRULANMADI → SONRAKİ DEVİR TURUNA; küçük senaryoda
"yalnız devreden KDV'li Aralık" maddesi).

## 7. POS TABLOSU (İş 1 — DENEY KOPYASI; ürün koduna GİRMEDİ)
Deney kopyası `/dev/shm/d4a8-deney/kod` = taban + `pos-acilis.patch` (pos-commission devir tabanı, apply.mjs K+1 108.NN açılışı, 'pos-bekleyen' reddinin kaldırılması) + SINIR DIŞI
`repair-oneri.patch` (açılış onarımı ≤K POS satışını 'void' yapmasın); `pos.mjs` ve `integrity.mjs` tabanla AYNI (cmp). Betik `docs/kanit/2026-12-04/d4a8-is1-oneri/betik-uret8.mjs.txt`
(veri programın kendi API'siyle; saat 05.01.2027; devirsiz eş aynı veriyle yeniden üretilir, devir yapılmaz, aynı gün Ocak aktarımı); ham `deney-pos-<alt durum>-UTC.txt`, koşu `kosu-pos.txt`
(04.12 04:39 UTC, sekizi çıkış 0). Yalnız UTC (deney; kod girmediği için İstanbul koşusu yapılmadı — DENENMEYEN).

| alt durum | ön izleme / kuru koşu / takas | devirli: Ocak POS aktarımı (aktarılan / hata) → 102.NN · 108.NN · Banka › POS bekleyen net · Mutabakat | devirsiz eş: aynı | devirli = devirsiz? |
|---|---|---|---|---|
| temel (30.12 satış 800, komisyon 20) | done / done / done | 0 / 1 → 390 · 780 · 780,00 · KIRMIZI `pos:terminal:108.01` −20, `pos:source` | 1 / 0 → 1.170 · 0 · 0 · yeşil | HAYIR |
| iade-ocak (K'de satış, Ocak'ta kısmi iade) | done / done / done | 0 / 1 → 390 · 390 · 390,00 · KIRMIZI −20 + `pos:source` | 1 / 0 → 780 · 0 · 0 · yeşil | HAYIR |
| iki-pos | done / done / done | 0 / 2 → 390 · 780 + 487,5 · 1.267,50 · KIRMIZI −20, −12,5 + `pos:source` | 2 / 0 → 1.170 + 487,5 · 0 · 0 · yeşil | HAYIR |
| sifir (komisyonsuz) | done / done / done | 0 / 1 → 400 · 800 · 800,00 · KIRMIZI `pos:source` | 1 / 0 → 1.200 · 0 · 0 · yeşil | HAYIR |
| taksit (valörü Ocak'tan sonra) | done / done / done | 0 / 0 → 390 · 1.158 · 1.158,00 · KIRMIZI −42 + `pos:source` | 0 / 0 → 390 · 1.158 · 1.158,00 · yeşil | HAYIR (Mutabakat) |
| kdv (komisyon KDV'li) | done / done / done | 0 / 1 → 388 · 800 · 776,00 · KIRMIZI `pos:source` | 1 / 0 → 1.164 · 0 · 0 · yeşil | HAYIR |
| k-oncesi (K'den önce bankaya geçmiş) | done / done / done | 0 / 0 → 1.170 · — · 0 · yeşil | 0 / 0 → 1.170 · 0 · 0 · yeşil | EVET |
| k-gunu (K günü bankaya geçmiş) | done / done / done | 0 / 0 → 1.170 · — · 0 · yeşil | 0 / 0 → 1.170 · 0 · 0 · yeşil | EVET |

(653 devirli dosyada yeni yılda yalnız Ocak hareketi — gelir tablosu hesabı yıl sonunda kapanır; karşılaştırma bilanço hesaplarında.)
SONUÇ: onarım düzeltmesi satışı 'void'den kurtarıyor ama K'de BANKAYA GEÇMEMİŞ her alt durumda devirli ≠ devirsiz: Ocak aktarımı hata veriyor (bekleyen kalıyor, 102'ye geçmiyor) ve
Defter Mutabakatı kırmızı (`pos:source` — satışın kaynak olayı yok; `pos:terminal` farkı = satışın komisyonu, komisyonsuzda fark yok). Kök neden: `pos.mjs`'in aktarım / iade / liste
yolları ve Mutabakat'ın POS denetimleri satışın kaynak cari olayına (fin_events) bağlı — devirde ≤K olay budanıyor (pos.mjs'te ~15 sorgu; §8). → BM-D4A8-1 GENİŞLEDİ.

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
DENEY SONUCU (§7, 04.12 04:39 UTC): (1) + (3) birlikte YETMEDİ — K'de bankaya geçmemiş POS'un Ocak aktarımı hata veriyor, Mutabakat `pos:source` / `pos:terminal` kırmızı
(6 / 8 alt durum). Satışın kaynak olayına bağlı yollar: `pos.mjs` aktarım (gün grubu / kalem), iade, "Asıl POS İşlemi" listesi, POS kartı ayrıntısı, komisyon kaydı; `integrity.mjs`
`pos:source` / `pos:terminal` (2.2.0 §3.11). SEÇENEKLER (baş mimar):
- X: devir, K'de bankaya geçmemiş POS satışının kaynak olayını (ve kalemlerini) yeni yıl dosyasına "devir POS açılışı" olayı olarak TAŞIR (cari tarafı açılışla; çek portföyünün taşınmasına
  benzer) — POS modülü ve Mutabakat değişmez; devir yazıcısında (apply.mjs) iş; tasarım + kâhin bakımı gerekir.
- Y: POS modülünün ~15 sorgusu + iki Mutabakat denetimi "kaynağı devirde budanmış ≤K satış" sınıfını tanır (LEFT JOIN + devir tabanı) — geniş, para çekirdeği (POS / Mutabakat) değişir.
- Z: bugünkü durdurma KALIR (BM-D4A7-1 = A'nın geri alınması kullanıcı kararı ister): POS valörü birkaç gün; kullanıcı Ocak aktarımından sonra devreder — ileti zaten bunu söylüyor.
ÖNERİ: X (POS ve Mutabakat koduna dokunmaz, devirli dosya devirsiz dosyayla aynı olay yapısını taşır); X tasarlanana kadar Z (durdurma) yürürlükte kalır — bugünkü kod zaten öyle.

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

### S-D4A8-2 — Eski sürümlerden gelen (hiç KDV mahsubu yapılmamış) yıllar: kural A her ayı durdurur (para / defter kuralı — ders 43; KOD kararın metnine göre, AYNEN)
Bulgu (100 bin veri, ana oturumun `temiz-100k`'sı, programın KENDİ ön izlemesi, UTC): verinin KDV hareketleri Ekim 2022'de başlıyor, hiçbir ay mahsup edilmemiş → ön izleme DURDURUR tek madde
"KDV Mahsubu Yapılmamış Aylar Var", **49 ay** (Ekim 2022 … Ekim 2026; Kasım–Aralık 2026 hareketsiz), "ne oldu" 4.775 karakter (ilk ay "Ekim 2022 KDV mahsubu yapılmamış (Hesaplanan KDV 26.961,74 TL,
İndirilecek KDV 178.216,22 TL)", son ay "Ekim 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 54.693,63 TL, İndirilecek KDV 62.671,86 TL)"); "ne yapmalı" 49 ayı tek cümlede sayıyor
("Devirden önce KDV Mahsubu'ndan Ekim 2022'yi, Kasım 2022'yi, … ve Ekim 2026'yı sırayla mahsup edin, sonra devri yeniden başlatın."). Yalnız 2026'nın 12 ayı mahsup edilince ön izleme
yine durdu (39 ay: Ekim 2022 … Aralık 2025). KDV Mahsup Fişi programa 2.4.3'te (Ekim 2026) girdi — ondan önceki sürümlerle çalışan HER müşteride bütün geçmiş aylar mahsupsuzdur. Kararın
metni "K ve öncesindeki HERHANGİ bir ay" diyor; sayıları küçük senaryodan (yalnız Kasım / Aralık); eski yıllar konuşulmadı.
Her okumada (devirsiz dosya): KDV Özeti mahsupsuz ayı "o an sırayla mahsup edilseydi" diye zincirler (routes/tax.mjs açıklaması) — devirsiz Ocak 2027'nin "Önceki Dönemden Devreden KDV"si bu
zincirin sonucudur; devirli dosyada eski ayların 191 / 391'i yeni yıla dönem boyutlu açılış olur ve zincirde yer almaz (İş 0 (b): Aralık örneğinde devirli Ocak "Ödenecek 80,00" ↔ devirsiz
"Devreden 400,00"). Yani kural A gevşetilirse devirli ≠ devirsiz farkı eski aylar için de çıkar.
- A (bugünkü kod; kararın metni): bütün mahsupsuz aylar durdurur — 100 bin örnekte kullanıcı 49 ayı sırayla mahsup eder (her biri bir KDV Mahsup Fişi; o aylarda Vergi Ödemesi girilmediyse 360
  Ödenecek Vergi ve Fonlar bakiyesi birikir — beyanname / ödeme programın dışında yapılmışsa defter gerçeği yansıtmaz). Devirli = devirsiz.
- B: yalnız devredilen yılın (K'nin yılı: Ocak–Aralık 2026) mahsupsuz ayları durdurur; önceki yılların 191 / 391 bakiyesi bugünkü gibi dönem boyutlu açılışla devreder (kullanıcıya UYARIR
  "Önceki yıllarda mahsup edilmemiş KDV var: <yıl> (<tutar>)"). KDV Özeti'nin yeni yıl zincirinde o aylar devirsiz dosyadan farklı görünür (devirli ≠ devirsiz yalnız KDV Özeti'nin
  devreden satırında; 191 / 391 / 190 / 360 hesap bakiyeleri aynı).
- C: kural A, ama "ne yapmalı" adımında tek tek ay yerine KDV Mahsup Fişi'ne toplu "Sırayla Mahsup Et" (ilk mahsupsuz aydan K'ye kadar) — ekran işi (D5 / KDV Mahsup Fişi; sınır dışı).
ÖNERİ: A + C (kural kararın metni; yük toplu düğmeyle kalkar), ayrıca uzun cümle için §S-D4A8-3. 2.4.3 öncesi verinin geçmiş KDV'sini program defterinde 360'a taşımanın vergi ödemesi
kaydıyla ilişkisi mali müşavir ajanının (S son aday) incelemesine girer. Yaygın programlarda nasıl: doğrulanmadı (belgesi / ekranı okunmadı).

### S-D4A8-3 — Uzun ay listesinin cümlesi (metin; para kuralı değil)
49 aylık listede "ne oldu" 4.775 karakter. ÖNERİ: ilk üç ay + "ve 46 ay daha" (diğer iletilerin "ve N fiş daha" düzeni), tam liste Devir Raporu'nun ayrıntısında; "ne yapmalı" ilk ve son
ayı söyler ("Ekim 2022'den Ekim 2026'ya kadar 49 ayı sırayla mahsup edin"). Kararın (2)'si "birden çok ay birlikte" diyor — kısaltma bu yüzden KODLANMADI, sorulur.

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

## 14. KURU BİRLEŞİM (`git merge-tree --write-tree --name-only HEAD <etiket>`; ilk 04.12 ~02:10 UTC HEAD a84b8eb82, SON 04.12 05:10 UTC HEAD 8ec3fbb44 — ürün kodu b17219ee4'ten beri değişmedi)

| etiket | ilk (a84b8eb82) | son (8ec3fbb44) |
|---|---|---|
| t252-k4b1-uc | ÇAKIŞMASIZ (ağaç cb7915780) | ÇAKIŞMASIZ (ağaç c7390b93e) |
| t252-bkt2-uc | ÇAKIŞMASIZ (ağaç 98482777d) | ÇAKIŞMASIZ (ağaç 938c3c4c6) |
| t252-se2-sinama1 | ÇAKIŞMASIZ (ağaç dbf56eec2) | ÇAKIŞMASIZ (ağaç caa7330ab) |
| t252-c6on-uc | ÇAKIŞMASIZ (ağaç c2d3651fc) | ÇAKIŞMASIZ (ağaç 23f61ce6e) |

## 14b. TAM `npm test` (İş 7) — dört parça, UTC, `--test-concurrency=1`
Liste: `package.json` "test" kümesi (test/**/*.test.mjs, 783 dosya) LC_ALL=C sıralı, dörde bölünmüş (`docs/kanit/2026-12-04/d4a8-tam/tam-liste.txt`, `tam-parca-<n>.txt`; betik `betik-tam8.sh.txt`).
Kod b17219ee4 (bu turun son ürün + test kodu) AYRI kopyada (`/dev/shm/d4a8-tam/kod`, değişmiş izlenen dosya 0); geçici dosyalar TMPDIR ile /dev/shm'de (kök disk 4,7–4,8 GB boştu — bu ajanın
yükü değil; diske yazılmasın diye). HATA (bu ajanın): kopya SEYREK kurulmuştu — `bulut/`, `launcher/`, `packaging/`, `vendor/`, `.github/`, `.claude/` YOKTU; kırmızıların HEPSİ bu eksik
klasörlerden ("Cannot find module 'bulut/kapi/kapi.mjs'", "ENOENT … .github/workflows/ci.yml", "… packaging/windows/setup.iss", "scandir 'bulut'"). Kırmızı her dosya TAM çalışma ağacında
(aynı ürün kodu, HEAD a042e3966) yeniden koşuldu → hepsi yeşil. Tabanda karşılaştırma gerekmedi (kırmızı kalmadı).

| parça | süre | sonuç (seyrek kopya) | kırmızı dosyalar | tam ağaçta yeniden koşu |
|---|---|---|---|---|
| p1 (196 dosya) | 04:35–04:49 (864 sn) | 1.853 / 1.854, 1 başarısız | ci-kapi-listesi (`.github` yok) | `d4a8-tam-p1-ci-kapi` 4 / 4 GEÇTİ |
| p2 (196) | 04:49–05:08 (1.119 sn) | 1.570 / 1.572, 2 başarısız | gorunen-adres-247 (`packaging` yok) | `d4a8-tam-p2-adres` 2 / 2 GEÇTİ |
| p3 (196) | 05:08–05:25 | 1.759 / 1.803, 30 başarısız, 14 iptal | 28 dosya: kanit-araci, kapi-* (15), launcher, lisans-servisi-izolasyonu, mobil-* (9), packaging (`bulut`, `.github`, `.claude`, `launcher` yok) | `d4a8-tam-p3-tam-agac` 219 / 219 GEÇTİ |
| p4 (195) | 05:25–05:38 | 1.580 / 1.590, 10 başarısız | tunel-saat-247, whatsapp-* (9) (`bulut`, `.github` yok) | `d4a8-tam-p4-tam-agac` 77 / 77 GEÇTİ (ci-kapi ve gorunen-adres yeniden dahil) |
| TOPLAM | | 6.762 / 6.819 (43 başarısız + 14 iptal, hepsi eksik klasör) | | 296 / 296 (kırmızı / iptalli 40 dosyanın tamamı; p3 219 + p4 77) |

Ham: `docs/kanit/2026-12-04/d4a8-tam/d4a8-tam-p<n>*.json` + `.log.gz`. Hiçbir parça 30 dk'yı aşmadı. Kuyruk: yük kilidi; p2 başlarken 1 dk yük 4,51 (başka ajanların yükü + kâhin
cari İstanbul; sınır aşıldı, koşu sürdü — kanıt sayılar ve çıkış kodu, ölçüm değil).

## 15. DEVİRSİZ EŞDEĞERLİK
Bu turun ürün kodu YALNIZ devir ön izlemesinin olgusu ve ön denetimi (`plan-reader.mjs`, `preflight.mjs`; `git diff --stat t252-d4a8-taban..HEAD -- server` yalnız bu iki dosya). Devirsiz dosyanın
hiçbir okuma yolu (Defter Mutabakatı, Banka › POS, Ana Defter, KDV Özeti, KDV Mahsup Fişi, raporlar) bu dosyaları çağırmaz → devirsiz dosyada davranış değişmez; kanıt: kâhin cari / defter
taban ile satır satır aynı (§6), muhasebe sürücüsünün 169 / 171 senaryosu bayt bayt aynı, değişen iki senaryo yalnız devrin DURMASI (§6), 100 bin veride mahsuptan sonraki devir ve
yeni yıl Mutabakatı eski ve yeni kodda 92 / 92 (§6b).

| ölçü | devirsiz (eski = yeni kod) | devirli (bu tur) |
|---|---|---|
| KDV Özeti Ocak 2027, Aralık mahsuplu (§3) | Devreden 400,00 / Sonraki Döneme Devreden 320,00 | AYNI (testin 5. maddesi, iki TZ) |
| KDV Özeti Ocak 2027, Aralık mahsupsuz | Devreden 400,00 / 320,00 | devir DURUR (önce "Ödenecek 80,00" çıkıyordu) |
| 100 bin, 51 ay mahsuplu | yeni yıl Mutabakatı — | 92 / 92 (eski kod da 92 / 92) |
| POS (K'de bekleyen) | §7 | devir DURUR (bugünkü 'pos-bekleyen'; değişmedi) |

## 16. MUHASEBE SÜRÜCÜSÜ — red / ölçülemedi (TZ başına; iki seçenek toplamı)
| | taban (TUR 7 devamı) | bu tur |
|---|---|---|
| geçti / denetim | 19.230 / 19.838 | 19.310 / 19.924 |
| başarısız | 164 | 170 |
| atlanan | 444 | 444 |
| red farkı (devir reddedildi) | 10 | 14 (+ s04, s130 × 2 seçenek: KDV mahsubu yapılmamış ay) |
| ÖLÇÜLEMEDİ | 422 | 422 |
Başarısız +6 ve geçti +80: hepsi değişen iki senaryonun (s04, s130) satırları — devir durunca sürücü bu senaryolarda devirsiz dosyanın yıl sonu satırlarını değerlendirir (§6: AYNI +72,
U +8, etiket F06-FINANSMAN-251 52 → 60; sürücü etiketi kâhinin sonraki bakımına). Başka senaryoda bayt farkı yok.

## 17. SONRAKİ DEVİR TURUNA
1. İş 1 (POS açılışı): BM-D4A8-1 kararı (X / Y / Z, §8) — X seçilirse tasarım notu + kâhin bakımı (POS bekleyen beklentisi) + bu turun `pos-acilis.patch`'i (komisyon devir tabanı,
   K+1 108.NN açılışı) yeniden kullanılır; `repair-oneri.patch` X'te de gerekir (açılış onarımı budanmış olayı 'void' saymasın) — SINIR DIŞI dosya, karar ister.
2. İş 3: v2.5.1 zinciri (TUR 7 İş 4 tanımı AYNEN; 2.5.1'in GERÇEK koduyla iki şirket, 12+ ay, binlerce satır, /dev/shm; KDV mahsubu yapılmış ve yapılmamış aylarla — S-D4A8-2 kararına göre).
3. S-D4A8-2 / S-D4A8-3 kararlarına göre KDV kuralının kapsamı (eski yıllar) ve cümle kısaltması.
4. BM-D4A8-2: gidilecek yerin ekran adı ("Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur").
5. DOĞRULANMADI maddeleri (§18) — özellikle "yalnız devreden KDV'li Kasım / Aralık mahsupsuz devir" küçük senaryosu.
6. BM-K4A-1 (1) (B) alt durumu — KİLİT 4b-2'nin tek işlevi gelince (§11).

## 18. DOĞRULANMADI
- Kendi KDV hareketi olmayıp yalnız önceki aydan DEVREDEN KDV taşıyan mahsupsuz ay (ör. Ekim'e kadar mahsup, Kasım / Aralık hareketsiz) durdurma nedeni sayılmıyor; bu durumda devirli Ocak
  KDV Özeti = devirsiz mi ölçülmedi (§6b not).
- POS deneyinin İstanbul saat dilimi koşusu (kod girmedi; §7 yalnız UTC).
- 100 binde ön izleme yalnız iki noktada alındı (ham, 51 ay mahsuplu); ara durumlar (yalnız 2026 mahsuplu: 39 ay — ilk ölçüm `ilk-hiz8-*`) dışında ara nokta yok.

## 19. DENENMEYEN
- Ekran (client/** yazılamaz; Devir ekranı D5): durma cümlesinin ekranda görünüşü, gidilecek yer bağlantısı — ekran yürüyüşü ana oturumda / D5'te.
- v2.5.1'in gerçek koduyla üretilmiş veride KDV durdurması (İş 3 sonraki tura).
- e2e (bu turda arayüz değişmedi; yeni e2e yok).
- Windows (CI'de).

## 20. SONRAKİ SÜRÜME (yalnız test / belge / araç; programı etkilemeyen)
- Kâhin bakımına girdiler §6 (S-D4A2-1 = A beklentisi; s04 / s130; sürücü etiketi F06-FINANSMAN-251'in devir durduğunda arşiv satırları) — kâhin bu turda değişmedi; bakım ana oturumun toplu bakımında.

## 21. CI LİSTESİNE EKLENECEK
Yok: yeni test `test/devir-d4a8-kdv-mahsup.test.mjs` `npm test` kümesinde (test/**/*.test.mjs) — ci.yml'ye ayrıca eklenmez; yeni e2e yok.

## 22. KILAVUZ METNİ ÖNERİSİ (kılavuza DOKUNULMADI)
"Yıl Sonu Devri" bölümüne: "Devirden önce devredilen yılın her ayı için KDV Mahsup Fişi'ni sırayla oluşturun (Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur). Mahsubu yapılmamış ay
varsa devir başlamaz ve hangi ayların eksik olduğu yazılır."

## 23. D4c TUR 2 VE D5 GİRDİLERİ
- D4c TUR 2 (Devri Geri Al / Yenile): geri alınan devirden sonra KDV mahsubu iptal / yeniden yazılırsa ön denetim yeniden hesaplar (olgu her ön izlemede canlı okunur) — Geri Al bu turda
  değişmedi; D4c kabul testine "devir → Geri Al → Aralık mahsubunu İptal Et → ön izleme 'kdv-mahsup-yapilmamis' DURDURUR" maddesi önerilir.
- D5 (Devir ekranı): `nereye.hedef` = `tax:vat-offset` → KDV Mahsup Fişi penceresi; `nereye.ekran` metni BM-D4A8-2'ye göre; uzun ay listesi (49 ay, 4.775 karakter) S-D4A8-3'e göre
  kısaltılmazsa ekranda kaydırmalı alan gerekir; S-D4A8-2 A + C seçilirse KDV Mahsup Fişi'ne toplu "Sırayla Mahsup Et" düğmesi (ekran işi).

## 24. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (dal ucu, iki TZ)
```
cd <sınama ağacı>   # claude/ajan-252-d4a8 ucu
for tz in UTC Europe/Istanbul; do
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=<not defteri> node tools/kanit.mjs kos d4a8-yeniden-$tz -- node --test --test-concurrency=1 \
    test/devir-d4a8-kdv-mahsup.test.mjs test/devir-d3-ileti.test.mjs test/devir-d3-olgu.test.mjs test/devir-d3-ileti-tum.test.mjs \
    test/kilit-bm-t5-3-251.test.mjs test/kilit2-devir-sonradan-kilit-251.test.mjs test/kilit2-ileti-adimlari-251.test.mjs
done
# eski kod kırmızısı: t252-d4a8-taban'ın ayrı kopyasına (git worktree add --detach) yalnız test/devir-d4a8-kdv-mahsup.test.mjs → 1/5 (nedenler §4)
npm run test:kahin-cari; npm run test:kahin-defter; node test/bagimsiz/muhasebe-surucu/kos.mjs   # karşılaştırma §6 (taban sürücüsü: d4a7 'surucu-yeni')
# hız: docs/kanit/2026-12-04/d4a8-hiz/betik-hiz8.sh.txt (flock -x … olcum.lock; OLCUM_PAROLA bellekte)
```

## 25. COMMIT LİSTESİ (taban `t252-d4a8-taban` 5eb8ca81b → dal `claude/ajan-252-d4a8`; ürün kodu son b17219ee4)
- 9d9a26148 D4a TUR 8 — İş 0: yeniden üretim (POS alt durumları, S-D4A2-1 KDV, BM-K4A-1 (1)), nasıl bozulur listesi, kısa tasarım
- a84b8eb82 D4a TUR 8 — İş 2 kodu (KDV mahsubu ön denetimi, S-D4A2-1 = A) + İş 1 öneri yaması (koşu bekliyor)
- ebeeda2be D4a TUR 8 — rapor taslağı (BM-D4A8-1 POS), İş 1 öneri belgeleri, KDV testine kilit / sonraki mahsup cümleleri
- 9d63cc534 D4a TUR 8 — İş 2: komşu testlerin beklentisi BİLEREK (d3-ileti, d3-olgu: KDV mahsubu yapılmamış ay DURDURUR); kanıt: yeni test iki TZ yeşil, tabanda beklenen nedenle kırmızı, devir-* komşu koşusu
- b17219ee4 D4a TUR 8 — İş 2: K6 mutantı (S4 azaltan kayıt) yaşadı → test eklendi (Kasım mahsubundan sonra İptal Et: Aralık İndirilecek KDV 700,00)
- 1f4d1a1aa Kanıt: D4a TUR 8 İş 2 — yeniden koşu iki TZ (42/42), KDV testi 5/5 iki TZ, tabanda 1/5 beklenen nedenle; mutasyon tur 1 (K6 yaşadı) ve tur 2 (8/8 öldü, iki TZ, M02 dahil)
- df344d871 D4a TUR 8 — rapor taslağı: İş 2 KDV tablosu, testler, mutasyon 8/8, DEVİR NEDEN DURDU, BM-D4A8-1/2
- f5d14141a D4a TUR 8 — rapor taslağı: S-D4A8-1, BM-K4A-1 (1), göç, v2.5.1 zinciri, kuru birleşim
- 87a3815e4 Kanıt: D4a TUR 8 — kâhin defter iki TZ 187/187, muhasebe sürücüsü (171 senaryonun 169'u bayt bayt aynı; s04 ve s130 KDV mahsubu yapılmamış ay ile duruyor, red farkı 10 → 14); 100 bin veride ilk ölçüm (yeni kod 49 aylık KDV durdurması)
- 6a95930f1 D4a TUR 8 — rapor: kâhin / sürücü karşılaştırması, S-D4A8-2 (eski yılların mahsupsuz ayları), S-D4A8-3 (uzun liste)
- 20618ef73 Kanıt: D4a TUR 8 — 100 bin hız (eski ↔ yeni, iki TZ, iki sıra) ve 100 bin sınıf tablosu (49 aylık KDV durdurması, mahsuptan sonra devir 92 / 92)
- 56c5998ae Kanıt: D4a TUR 8 — ön izleme bileşen zamanlaması (ön denetim +0,01…+0,27 sn) ve takaslı devir ABBA tekrarı (+657 ms, %1,5)
- d1a01f9a7 Kanıt: D4a TUR 8 — POS deneyi (onarım düzeltmesiyle sekiz alt durum): K'de bekleyen POS'ta devirli ≠ devirsiz (aktarım hatası, Mutabakat pos:source) — BM-D4A8-1 genişledi
- 82c33983a D4a TUR 8 — rapor: devirsiz eşdeğerlik, sürücü red / ölçülemedi, sonraki tur, DOĞRULANMADI, DENENMEYEN, D4c / D5 girdileri, yeniden koşu komutları
- 8ec3fbb44 Kanıt: D4a TUR 8 — kâhin cari iki TZ 29.333/29.333 (taban ile aynı); son karşılaştırma
- a042e3966 D4a TUR 8 — rapor: kuru birleşim son HEAD'de (dört etiket çakışmasız)
- (bu commit) rapor: tam npm test parça tablosu, commit listesi, kopyalar silindi

Dal ucu ve `git ls-remote origin claude/ajan-252-d4a8`: devir notunda (son ileti) — bu commit gönderildikten sonra okunur.
