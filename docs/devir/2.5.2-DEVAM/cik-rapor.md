# CIK — CI #1166 Windows Node 22 kırmızıları (RAPOR)

Taban: t252-d2-birlesim = c5579a16e (doğrulandı). Yedek dalı: claude/ajan-252-cik (dal ucu aşağıda). Saatler 10.12.2026 UTC.

SÜREN KOŞU: yok (bütün koşular bitti; arka planda iş kalmadı).

## GÖZLENEBİLİR DAVRANIŞ DEĞİŞİKLİKLERİ (önce bunlar)
- PROGRAM (server/**, client/**) DEĞİŞMEDİ. Kullanıcının gördüğü hiçbir şey, hiçbir sayı, hız değişmedi. İki iş de (ii): TEST tarafı.
- İŞ 1 (EDM askı): tools/edm-gercek.mjs'in YALNIZ kuru kipi. `--kuru --eszamanli --ariza aski` artık askıyı mutlak 3 sn ile değil TUTULAN YANITLA ölçer (sahte EDM'nin 5. e-SMM gönderimi EDM'ye ulaşır, yanıtı öbür istekler bitene kadar programa verilmez; askıda sayılan = tutulan yanıt bırakılmadan yanıt alamayan istek). Kuru eşzamanlı her koşunun `ya-eszamanli-kayit.json`'ına tanı alanları eklendi (zaman çizelgesi, yeni bağlantılar, askı ayrıntısı). `--gercek` kipi ve gerçek EDM'ye giden istekler DEĞİŞMEDİ (kapı yalnız `mod === "kuru" && ariza === "aski"`; `--gercek` ile `--ariza` zaten çıkış 4).
- İŞ 2 (mobil oran): test/mobil-ozet-olcek-247.test.mjs M-H2 ölçüsü süre oranı yerine SAYI: olay döngüsünün tek turunda çalışan veri tabanı sorgusu / yüklemenin bütün sorguları (sınır 0,35 aynı). Süre oranı yalnız tanı satırında.
- Kök nedenler: İŞ 1 — CI'nin yavaş koşusunda öbür gönderimler 3 sn'yi aştı (zaman çizelgesi deseni 'EDM yolunda ~3 sn' ile birebir), hiçbiri tutulan çağrıyı beklemedi (27 / 27 zorla koşuda 0); İŞ 2 — 169 ms'lik TEK bir kesintisiz blok; yerelde aynı oran tek seferlik 150–300 ms duraklamayla ya da yüklemedeki iki atomik ayar yazımının (kapıcı kaydı + sıra numarası, AYNI turda) yavaş COMMIT'iyle üretildi. Windows'taki asıl kaynak DOĞRULANMADI (WINDOWS'TA OKUNACAK).

## DEĞİŞEN DOSYALAR (t252-d2-birlesim..dal ucu, kanıt hariç)
| Dosya | Değişiklik |
|---|---|
| tools/edm-gercek.mjs | kuru kip: `askiKapisi`, `smmNumarasi`, `cizelgeOf`, `baglantiIzi` (dışa açık yardımcılar); askı ölçütü + yeni 'askı düzeneği' denetimi; eşzamanlı adıma zaman çizelgesi / bağlantı / askı kaydı; `timed()` gerçek yanıt anını yazar; sahte EDM'nin `holdSend`'i askı arızasında artık kullanılmıyor |
| test/edm-gercek-duzenek.test.mjs | aski durumu yeni ileti + üç ek denetim; YENİ test 'yavaş makine / yavaş EDM yolu'; YENİ birim testi 'askı kapısı'; `runTool` düğüm seçeneği alır |
| test/fixtures/edm-yavas-yol.mjs | YENİ ön yükleme (`--import`): 2.–20. SendSMM'yi `EDM_YAVAS_MS` bekletir |
| test/mobil-ozet-olcek-247.test.mjs | M-H2: tek turdaki sorgu sayısı; ön koşul ≥ 1.000 sorgu; tanı satırı |
| test/esmm-mock.mjs | DEĞİŞMEDİ (ara commit'teki tanı ekini geri aldım; dal ucunda tabanla aynı) |
| docs/devir/2.5.2-DEVAM/cik-rapor.md | bu rapor |
| docs/kanit/2026-12-10/cik-* | kanıt (aşağıda) |

## TARAMA TABLOSU (ders 10 komşu taraması; `git grep`)
| Arama | Bulunan | Komşu mu |
|---|---|---|
| `edm-gercek` / `askiKapisi` / `smmNumarasi` / `cizelgeOf` / `baglantiIzi` (test, tools, .github) | test/edm-gercek-duzenek.test.mjs (içe aktarır), test/edm-gercek-sozlesme.test.mjs (yalnız yorum), test/bagimsiz/ebelge/kosucu.mjs (einvoice-mock'u içe aktarır, esmm-mock'u yalnız yorumda anar — ikisi de değişmedi; KARARLAR.md ve tools/ebelge/sema/KAYNAK.md yalnız metin, okunmadı) | düzenek testi + sözleşme testi koşuldu |
| `esmm-mock` | test/esmm-gonderim-244, goc-244-esmm-gonderim, mm-smm-244, e2e/gg244-esmm-gonder | sahte EDM DEĞİŞMEDİ → komşu değil |
| `uploadNow` / mobil-ozet-olcek-247 | yalnız test dosyasının kendisi değişti; ortak yardımcı (mobil-gg247-ortak, kapi-yerel) ve ürün değişmedi | değişen dosya koşuldu |
| yeni test / yardımcı dosyası (ders 58) | test/fixtures/edm-yavas-yol.mjs | lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci koşuldu |

## KOMŞU TABLOSU (parça listeleriyle; sarıcı + `kanit.mjs kos`)
| Parça (ad) | Dosyalar | TZ / Node | Sonuç |
|---|---|---|---|
| cik-edm-utc | test/edm-gercek-duzenek.test.mjs | UTC / 22 | GEÇTİ 19/19 |
| cik-edm-ist | aynı | İstanbul / 22 | GEÇTİ 19/19 |
| cik-mobil-utc | test/mobil-ozet-olcek-247.test.mjs | UTC / 22 | GEÇTİ 3/3 (tek turda en çok 38 / 5.668) |
| cik-mobil-ist | aynı | İstanbul / 22 | GEÇTİ 3/3 (38 / 5.668) |
| cik-komsu-utc | lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci, edm-gercek-sozlesme | UTC / 22 | GEÇTİ 76/76 |
| cik-komsu-ist | aynı | İstanbul / 22 | GEÇTİ 76/76 |
| cik-degisen-node24 | edm-gercek-duzenek + mobil-ozet-olcek-247 | UTC / 24 | GEÇTİ 22/22 |
Ham: docs/kanit/2026-12-10/cik-is1-test, cik-is2-mobil, cik-komsu (.json + .log). Tam `npm test` koşulmadı (görev metni).

## Adım kaydı
- 01:10 UTC hazırlık: ağaç t252-d2-birlesim'e alındı, node_modules bağlandı; belgeler okundu (CLAUDE.md, BAĞIMSIZ DOĞRULAMA PRENSİBİ, BM-CI-4, dersler 20/34/38/45/47 tam metin).
- 01:12–01:22 UTC keşif koşuları (KONTROLSÜZ YÜK 3,99–11,72 — ana oturum bildirimi 01:16: kanıt sayılmaz, yalnız yön): Linux'ta askı koşusu 1 askı; taban (askısız) en uzun Kaydet ve Gönder 727 ms.
- İŞ 1 tanı alanları (tools/edm-gercek.mjs, yalnız kayıt): izleyiciye zaman çizelgesi (işlem, makbuz no, başlangıç / bitiş), eşzamanlı kayıt adımına `cizelge` (istek başı, GERÇEK yanıt anı, numara, o numaranın SendSMM başı / bitişi, gönderim öncesi / sonrası, giriş satırları, olay döngüsü gecikmesi, tutulan gönderim). test/esmm-mock.mjs: tutulan gönderimin numarası + geliş anı.
- 01:21 UTC işlev denemesi (yük 4,50 — GEÇERSİZ, yalnız yön): SendSMM yoluna ilk gönderim hariç 3.200 ms gecikme (ön yükleme) CI desenini birebir verdi: A01 geçti, A02–A20 ASKIDA (19), B'ler en çok 409 ms; askıdaki 18 istek tutulan gönderim bırakılmadan (9.357 ms) ÖNCE yanıt aldı (en çok 3.606 ms) → tutulan çağrıyı BEKLEMEDİLER.

## İŞ 1 — ZORLA ÜRETİM TABLOSU (EDM askı)
Koşu: 10.12.2026 01:28–01:42 UTC, `flock -x /root/destek-ortam/olcum.lock` altında, her koşulun başında 1 dk yük ≤ 2 (hepsi GEÇERLİ; her satırda koşu başındaki /proc/loadavg). Araç: 3354f4aae'nin kopyası (eski askı düzeni — sahte EDM 5. SendSMM yanıtını 6 sn tutar, askı = 3 sn içinde yanıt yok; yalnız zaman çizelgesi eklenmiş). Komut: `--kuru --eszamanli [--ariza aski --zaman-asimi 3000]`. Ham: docs/kanit/2026-12-10/cik-is1-zorla/zorla-matris.jsonl (+ betik/, cizelge/).
"Bırakmadan sonra yanıt" = askıdaki istekler dışında, tutulan yanıt bırakıldıktan SONRA yanıt alan istek sayısı (tutulanı bekleyen istek; (i)'nin imzası).

| Koşul | Koşu (yük 1 dk) | Kırmızı | Askı sayısı (kodlar) | A01 (ms) | En uzun A / B (ms, tutulan hariç) | Tutulan bırakma (ms) | Bırakmadan sonra yanıt | İleti (ilk) |
|---|---|---|---|---|---|---|---|---|
| K0 taban, askısız | 1 (1,09) / 2 (1,09) / 3 (1,09) | yok ×3 | 0 / 0 / 0 | 132 / 123 / 139 | 452/451 · 396/395 · 392/391 | — | — | — |
| K1 askı (CI'deki komut) | 1 (1,08) / 2 (1,07) / 3 (0,99) | evet ×3 (beklenen) | 1 (A06) ×3 | 119 / 117 / 143 | 379/378 · 360/359 · 500/498 | 6.137 / 6.136 / 6.166 | 0 ×3 | A06 … ASKIDA: 3 sn içinde yanıt yok |
| K2 CPU kısıtı (tek çekirdek + aynı çekirdekte 2 yük üretici) | 1 (0,24) / 2 (0,86) / 3 (1,26) | evet ×3 | 1 (A06) ×3 | 372 / 376 / 441 | 1.279 · 1.166 · 1.425 | 6.448–6.521 | 0 ×3 | A06 ASKIDA |
| K3 yavaş fsync 30 ms (Windows FlushFileBuffers benzetimi, LD_PRELOAD) | 1 (0,84) / 2 (0,65) / 3 (0,53) | evet ×3 | 5 (A06,A18,A19,A20,B10) / 4 / 4 | 654 / 567 / 556 | 3.280/3.279 · 3.215 · 3.191 | 7.008 / 6.927 / 6.918 | 0 ×3 | A06 + kuyruk (A19, A20, **B10**) ASKIDA |
| K4 yavaş fsync 60 ms | 1 (0,38) / 2 (0,25) / 3 (0,33) | evet ×3 | 17 (A06, A10–A20, B06–B10) ×3 | 969 / 993 / 984 | ~6.000 | 7.656–7.690 | 0 ×3 | A06 + A10… + **B06…** ASKIDA |
| K5 olay döngüsü engeli (her 50 ms'de 40 ms meşgul) | 1 (0,20) / 2 (0,47) / 3 (0,99) | evet ×3 | 1 (A06) ×3 | 343 / 334 / 272 | 1.576 · 1.565 · 1.192 | 6.330–6.407 | 0 ×3 | A06 ASKIDA |
| **K6 EDM yolunda gecikme 3.200 ms, ilk SendSMM hariç** | 1 (0,99) / 2 (0,65) / 3 (0,47) | evet ×3 | **19 (A02–A20)** ×3 | **122 / 123 / 126** | 3.522/**325** · 3.554/**356** · 3.551/**355** | 9.322–9.326 | **0 ×3** | **A02 (fatura1, VKN) ASKIDA: 3 sn içinde yanıt yok** … A20 — CI #1166 ile AYNI desen |
| K7 EDM yolunda gecikme 1.500 ms, ilk hariç | 1 (0,31) / 2 (0,20) / 3 (0,13) | evet ×3 | 1 (A05) ×3 | 134 / 126 / 123 | 1.843/344 · 1.826/331 · 1.818/322 | 7.623–7.633 | 0 ×3 | A05 ASKIDA |
| K8 tek seferlik 3 sn eşzamanlı duraklama (1. SendSMM'den hemen sonra) | 1 (0,09) / 2 (0,15) / 3 (0,20) | evet ×3 | 29 (A01–A20 + B'ler) ×3 | 3.127 / 3.139 / 3.136 | ~3.450 | 9.154–9.169 | 0 ×3 | A01 dahil herkes ASKIDA |

Okuma: CI #1166'nın deseni (A01 geçti; A02–A20 ASKIDA; B'lerin hiçbiri askıda değil; e-Belge durumu sonunda 'sent') yalnız K6'da birebir çıktı (3 / 3): gecikme EDM'ye giden gönderim yolunda (programın ilk gönderimi dışında). CPU kısıtı, olay döngüsü engeli ve yavaş disk (fsync) B'leri de (EDM'ye gitmeyen Kes, Sonra Gönder) ya da A01'i de askıya düşürür — CI'de B'ler askıda değildi, A01 geçti. 27 koşunun HİÇBİRİNDE askıdaki fazladan istekler tutulan yanıtı beklemedi (bırakmadan sonra yanıt 0 / 27): hepsi tutulan yanıt bırakılmadan ÖNCE yanıt aldı, yalnız 3 sn'yi aştılar.

## İŞ 1 — KÖK NEDEN (zaman çizelgesi; hüküm (ii) — TEST)
Zaman çizelgesi (adım başından ms; ham: cizelge/K1-aski-1.txt, K6-edm3200-1.txt):
- K1 (olağan, yük 1,08): Login 34–52; her A: istek 0–9 → gönderim öncesi (giriş bekleme + kayıt + numara) ~85–650 → SendSMM ~10–15 ms → yanıt 6–14 ms sonra. Tutulan A06: SendSMM 131 → 6.140 (sahte EDM 6 sn tuttu), yanıt 6.146. A07–A20'nin SendSMM'leri A06'nınki SÜRERKEN başladı ve bitti (A07 156–176 … A20), yanıtları 119–500 ms'de — tutulan çağrıyı beklemediler.
- K6 (CI deseni): A01 SendSMM 87–108, yanıt 122 (gecikmesiz ilk gönderim); A02–A20 SendSMM 88 → ~3.290 (yolda 3,2 sn), yanıt ~3.295–3.551 → 3 sn sınırını aştılar ve "ASKIDA" sayıldılar; tutulan A05 9.322'de bırakıldı. A02–A20'nin hiçbiri bırakmayı beklemedi.
- Ürün kodunda (server/routes/invoices.mjs sendInvoice / sendInvoiceOnce, server/lib/einvoice/edm.mjs withSession / sharedLogin / call / http) gönderimleri sıraya sokan nokta OKUNDU, YOK: kilit belge başına (holdInvoice(id)), giriş tek uçuş ama giriş BİTİNCE herkes kendi SendSMM'ini ayrı fetch'le yollar; SendSMM için bağlantı havuzu sınırı yok (undici varsayılanı; yerelde adım boyunca yalnız 2–3 yeni EDM bağlantısı açıldı).
HÜKÜM: (ii) — 'askıda yalnız o istek kalır' iddiası mutlak 3 sn ile ölçülüyordu; CI'nin yavaş Windows Node 22 koşusunda öbür gönderimler (zaman çizelgesi deseni K6'yla aynı: EDM yolunda ~3 sn) 3 sn'yi aştı ve askı sayıldı. (i) (askıdaki tek EDM çağrısı öbür kullanıcıları bekletir) 27 / 27 koşuda ÇIKMADI ve ürün kodunda karşılığı yok; mutant M1 (aşağıda) (i)'nin imzasını gösterir (öbür istekler ancak bırakmadan sonra yanıt alır). Windows'ta gecikmenin TAM yeri (gönderim öncesi mi, SendSMM yolunda mı — ör. yeni yerel bağlantı kuruluşu, Windows Defender, Node 22'nin fetch'i) DOĞRULANMADI: yeni zaman çizelgesi ve bağlantı izi bir sonraki Windows CI koşusunda okunur (WINDOWS'TA OKUNACAK).

## İŞ 1 — TEST SAĞLAMLAŞTIRMA (dişi korunarak) — yapılan
- Askı artık mutlak 3 sn ile değil, TUTULAN YANITLA ölçülür (tools/edm-gercek.mjs `askiKapisi`, yalnız `--kuru --eszamanli --ariza aski`): 5. SendSMM sahte EDM'ye ULAŞIR (makbuz kaydedilir), yanıtı programa verilmez; adımdaki öbür bütün istekler (29 + yetkisiz) yanıt alınca ya da üst sınırda (`--zaman-asimi`, yoksa 20 sn) bırakılır. Askıda sayılan: tutulan yanıt bırakılmadan yanıt ALAMAYAN istek. Yeni denetim: "askı düzeneği: 5. SendSMM (no) EDM'ye ulaştı, yanıtı X–Y ms tutuldu (bırakma: …); tutulan yanıt bırakılmadan yanıt ALMAYAN istekler: … (beklenen yalnız tutulanın isteği …)" — sıraya sokan programda kırmızı ve NEDENİ (bekleyen istekler adlarıyla) iletide.
- Sahte EDM'nin `holdSend` düzeni artık `--ariza aski`'de kullanılmaz (test/esmm-mock.mjs t252-d2-birlesim hâliyle AYNI — değişmedi). `--gercek` kipinde kapı kurulmaz (koşul `args.mod === "kuru" && args.ariza === "aski"`; `--gercek` ile `--ariza` zaten reddedilir, çıkış 4 — test 'hata enjeksiyonu … reddedilir' yeşil).
- Kuru kipte tanı alanları (her iki askı düzeninde değil, her kuru eşzamanlı koşuda): `ya-eszamanli-kayit.json` → `kayit.cizelge` (istek başına başlangıç, gönderim öncesi / SendSMM / sonrası ms; Login satırları; tutulan; olay döngüsü en çok / ort / %99), `kayit.cizelge.baglantilar` (adım boyunca sahte EDM'ye açılan yeni TCP bağlantıları, kuruluş süreleri), `kayit.aski` (k, no, geliş, bırakma, bırakma nedeni, bırakmadan önce yanıt alanlar). Windows CI'de asıl gecikmenin yerini bunlar gösterecek.
- test/edm-gercek-duzenek.test.mjs: (a) 'testin dişi' aski durumu yeni iletiyle + askıdaki isteğin tutulan belge olduğu + bırakma nedeni 'öbür istekler yanıt aldı' + 30 istek bırakmadan önce yanıt aldı; (b) YENİ 'yavaş makine / yavaş EDM yolu' testi — test/fixtures/edm-yavas-yol.mjs (`--import`) 2.–20. SendSMM'yi 3,2 sn bekletir (CI deseni, ders 20 ön koşulu ZORLA); ön koşul düzenekten okunur (≥ 10 askıda olmayan Kaydet ve Gönder 3 sn'yi aştı), yeşil yalnız ön koşul oluşunca; (c) YENİ birim testi 'askı kapısı' (bağımsız istekler → 'öbür istekler yanıt aldı'; sıraya sokan program → 'üst sınır' ve bekleyen askıda).

## İŞ 1 — DİŞ TABLOSU
| Diş | Koşu | Sonuç | Neden / ileti (okundu) |
|---|---|---|---|
| (1) 'aski' arızası yine KIRMIZI, neden iletide | cik-edm-utc, cik-edm-ist (yeni kod, 19/19) | 'testin dişi' yeşil = düzenek KIRMIZI (çıkış 1), tek başarısız denetim | "ya-eszamanli-kayit: A05 (fatura1, VKN) ASKIDA: EDM'nin tuttuğu yanıt bırakılana kadar yanıt yok …" |
| (2) MUTASYON M1 — ürüne ayrı kopyada (/dev/shm/cik-olc/mut1) 'askıdaki SendSMM öbür gönderimleri bekletir' sıralaması (server/lib/einvoice/edm.mjs createEdmSmmClient.send, `globalThis.__CIK_SMM_SIRA__` sözü; fark: kanıt cik-is1-test/mutant-M1-smm-sira.diff) | cik-edm-mut1 | yeni test KIRMIZI (2/2 başarısız) | 'testin dişi': "askı düzeneği: 5. SendSMM (TES…398) EDM'ye ulaştı, yanıtı 417–20417 ms tutuldu (bırakma: üst sınır); tutulan yanıt bırakılmadan yanıt ALMAYAN istekler: A05, A06, … A20 (beklenen yalnız tutulanın isteği A05)"; A05–A20 "ASKIDA: 20 sn içinde yanıt yok" (üst sınır = zaman aşımı 20 sn, aynı anda) |
| (3) zorla yavaşlatılmış makinede YEŞİL (ön koşul oluşmuş) | test 'yavaş makine' (UTC + İst) + zorla-yeni matrisi Y1–Y8 × 2 (özel kilit, başta yük 0,32–1,95) | 16 / 16 koşuda tek başarısız denetim = tutulan istek; bırakma nedeni 'öbür istekler yanıt aldı'; 30 / 30 bırakmadan önce yanıt | ön koşul: Y6 (EDM yolu 3,2 sn) 18, Y8 (tek 3 sn duraklama) 19, Y4 (fsync 60 ms) 11 askısız Kaydet ve Gönder 3 sn'yi aştı — eski düzenekte bunlar ASKIDA sayılırdı |
| Eski kod kırmızısı (ders 7 / 51: eski kopyaya ESKİ test + yalnız yeni ön yükleme) | cik-edm-eski-yavas: /dev/shm/cik-olc/eski (t252-d2-birlesim), NODE_OPTIONS=--import edm-yavas-yol.mjs | KIRMIZI (0/1) | "askıda yalnız o istek kalır …": A02–A20 "ASKIDA: 3 sn içinde yanıt yok 2999–3001 ms" — CI #1166 Windows Node 22 iletisinin AYNISI (A01 ve B'ler geçti) |

## İŞ 1 — ZORLA YAVAŞLATMA, YENİ KOD (özel ölçüm kilidi; kanıt cik-is1-yeni-zorla)
| Koşul | Koşu (yük 1 dk) | Başarısız denetim | Askıda | 3 sn'yi aşan askısız A | En çok A / B (ms) | Bırakma nedeni |
|---|---|---|---|---|---|---|
| Y1 askı | 1 (1,85) / 2 (1,85) | 1 / 1 | A05 / A05 | 0 / 0 | 518/515 · 372/371 | öbür istekler yanıt aldı ×2 |
| Y2 CPU kısıtı | 1 (1,86) / 2 (1,95) | 1 / 1 | A05 | 0 / 0 | 1.428 · 1.170 | aynı ×2 |
| Y3 fsync 30 ms | 1 (1,63) / 2 (1,27) | 1 / 1 | A05 | 2 / 2 | 3.222 · 3.220 | aynı ×2 |
| Y4 fsync 60 ms | 1 (1,14) / 2 (0,75) | 1 / 1 | A05 | 11 / 11 | 5.951 · 5.980 | aynı ×2 |
| Y5 olay döngüsü engeli | 1 (0,56) / 2 (0,63) | 1 / 1 | A05 | 0 / 0 | 1.518 · 1.323 | aynı ×2 |
| Y6 EDM yolu 3,2 sn (CI deseni) | 1 (0,66) / 2 (0,37) | 1 / 1 | A05 | 18 / 18 | 3.534/335 · 3.613/416 | aynı ×2 |
| Y7 EDM yolu 1,5 sn | 1 (0,29) / 2 (0,33) | 1 / 1 | A05 | 0 / 0 | 1.867/370 · 1.912/415 | aynı ×2 |
| Y8 tek seferlik 3 sn duraklama | 1 (0,32) / 2 (0,37) | 1 / 1 | A05 | 19 / 19 | 3.462 · 3.401 | aynı ×2 |
(Y6–Y8'in başlangıç yükü matris dosyasında; hepsi 'gecerli' = ≤ 2.)

## İŞ 2 — SAYIM VE SÜRE (uploadNow; geçici izleme kancası, ürüne iz yok)
Araç: docs/kanit/2026-12-10/cik-is2-mobil/betik/mobil-iz.mjs (fs / zlib / store yöntemlerini sarar, olay döngüsü turlarını setImmediate ile sayar; testle aynı kurulum: 60 cari, 3 eşli kullanıcı). Özel ölçüm kilidi, başta 1 dk yük 1,49–1,99 (geçerli). Ham: olcum/olc-b + olc-b-tablo.jsonl.
| Eşzamanlı çağrı (bir yüklemede) | Sayı | Toplam ms | En çok ms | Not |
|---|---|---|---|---|
| store.all | 2.789 | 64,9 | 0,29 | iç isteklerin sorguları |
| store.get | 2.292 | 36,8 | 0,24 | aynı |
| store.setting | 587 | 1,5 | 0,05 | okuma |
| store.setSetting | 2 | 0,04 | 0,03 | ATOMİK yazma ×2: kapıcı kaydı (mobile-ozet kayitKabul, mobile-sync kayitGonder:217) + sıra numarası (sonrakiSira, yukle:280) — ikisi AYNI olay döngüsü turunda (aralarında sıra verilmiyor). Geçici klasör tmpfs → COMMIT diske yazmıyor; Windows CI'de her COMMIT diske işlenir (WAL + synchronous FULL) |
| zlib.gzipSync | 3 | 1,5 | 0,52 | kullanıcı başına özet sıkıştırma |
| fs.* (yazma / okuma / fsync / rename) | 0 | — | — | yükleme yolunda node:fs çağrısı yok |
Şimdiki kodda en uzun kesintisiz 2–4 ms / yükleme 185–233 ms (oran 0,011–0,020); tek turda en çok 38 / 5.668 sorgu.

## İŞ 2 — ZORLA ÜRETİM TABLOSU (özel ölçüm kilidi; her koşunun başındaki 1 dk yük)
| Koşul | Koşu (yük) | Eski ölçü (süre oranı, sınır 0,35) | Yeni ölçü (tek turda sorgu / toplam) | Hüküm |
|---|---|---|---|---|
| Taban, şimdiki kod (mobil-iz) | 5 tur (1,58) | 0,011–0,020 | 38 / 5.668 | — |
| Her setSetting'e 150 ms eşzamanlı bekleme (ENJ) | 3 tur (0,66) | 0,61–0,63 KIRMIZI | 38 / 5.668 | iki yazım aynı turda → 302 ms tek blok |
| Her gzipSync'e 150 ms | 3 tur (0,69) | 0,23–0,24 | 36–39 / 5.668 | eski ölçü de yeşil (bloklar ayrı turlarda) |
| fsync 150 ms (LD_PRELOAD; COMMIT benzetimi) | 3 tur (1,53) | 0,52–0,55 KIRMIZI | 38 / 5.668 | aynı turdaki iki COMMIT 300,5 ms |
| Tek seferlik 150 ms duraklama (rastgele an) | 5 tur (1,53) | 0,36–0,42 KIRMIZI 5/5 | 38–39 / 5.668 | CI değerine (0,41) en yakın |
| Tek seferlik 300 ms duraklama | 5 tur (1,49) | 0,52–0,60 KIRMIZI 5/5 | 38–39 / 5.668 | |
| GERÇEK TEST, eski test (t252-d2-birlesim) + tek seferlik 150–300 ms duraklama yüklemenin içinde (5. kullanıcı özeti sıkıştırılırken; durak.mjs DURAK_GZIP_NO=14) | 3 koşu (1,57 / 1,52 / 1,48) | KIRMIZI 3/3: 228/410 = 0,56 · 195/434 = 0,45 · 270/535 = 0,50 | — | ders 20 ön koşulu zorla kuruldu |
| GERÇEK TEST, yeni test + aynı duraklama | 3 koşu (1,57 / 1,52 / 1,44) | tanı 0,51–0,54 | YEŞİL 3/3 (38 / 5.668) | |
| GERÇEK TEST, eski test + fsync 150 ms | 3 koşu (1,86 / 1,07 / 0,84) | KIRMIZI 3/3 (0,50–0,54) | — | |
| GERÇEK TEST, yeni test + fsync 150 ms | 3 koşu (0,96 / 0,46 / 0,43) | tanı 0,48–0,58 | YEŞİL 3/3 | |
| GERÇEK TEST, eski test, taban | 3 koşu (1,66 / 0,49 / 0,22) | YEŞİL (0,01–0,02) | — | |
| (ayrıca) 250 ms'de bir sürekli 150–300 ms duraklama | eski 3 / yeni 3 (0,28–1,90) | eski YEŞİL (0,11–0,22: yükleme de uzadığı için oran düşük) | yeni YEŞİL | ayırt edici değil — kanıt sayılmadı |
Ham: cik-is2-mobil/zorla (olc-c.txt, olc-d.txt + her koşunun .json / .log).

## İŞ 2 — KÖK NEDEN VE ÜRÜN KARARI
- CI'deki 169 ms TEK bir kesintisiz bloktu (oran 0,41; toplam 417 ms). Yerel yüklemede hiçbir eşzamanlı çağrı 1 ms'yi aşmıyor; aynı oran yalnız TEK bir uzun blokla çıkıyor: tek seferlik duraklama (çöp toplama / sanal makine) ya da aynı turdaki iki atomik ayar yazımının yavaş COMMIT'i (Windows'ta diske işleme). Hangisi olduğu Windows'ta DOĞRULANMADI.
- Ürün DEĞİŞMEDİ: yükleme yolundaki tek dosya işlemleri iki atomik SQLite yazımı (node:fs çağrısı yok) — görev metni ve ders 47 gereği atomik yazmaya dokunulmaz. İki yazım ayrı işlemler (birinin içine sıra verilmez); aralarına sıra vermek bir COMMIT'lik bloku yarıya indirirdi — kullanıcı açısından etkisi önemsiz (yükleme başına bir kez, yerelde < 1 ms) → SONRAKİ SÜRÜME.
- Test sağlamlaştırma: ölçü SAYI oldu (makinenin hızından ve tek seferlik duraklamadan bağımsız). Sıra verilen programda bir tur en çok bir iç isteğin sorgularını taşır; sıra verilmeyen programda bütün özet tek turdadır.

## İŞ 2 — DİŞ TABLOSU
| Diş | Koşu | Sonuç | Kırmızı ileti (okundu) |
|---|---|---|---|
| M-H2 öncesi kod (a3a5f814, `git archive a3a5f814 \| tar -x` → /dev/shm/cik-olc/mob-eski; test o commit'te yok → YENİ test kopyalandı) | cik-mobil-eski | KIRMIZI | "özet sırasında olay döngüsünün tek turunda 4805 / 4810 veri tabanı sorgusu çalıştı — iç istekler arasında sıra verilmiyor (masaüstü istekleri özet bitene dek bekler; en uzun kesintisiz 197 ms / yükleme 260 ms)" |
| Mutant M2 'sıra vermeyi kaldır' (mobile-sync icIstek'teki setImmediate; fark: cik-is2-mobil/mutant-M2-sira-verme-yok.diff) | cik-mobil-mut | KIRMIZI | "… tek turunda 5663 / 5668 veri tabanı sorgusu çalıştı — iç istekler arasında sıra verilmiyor … (en uzun kesintisiz 218 ms / yükleme 250 ms)" |
| Tek seferlik 150–300 ms duraklama (ön koşul oluştu: en uzun kesintisiz 224–272 ms yüklemenin içinde) | cik-z-yeni-tek-1..3 | YEŞİL 3/3 | — (aynı koşulda eski test KIRMIZI 3/3) |
| Yavaş COMMIT (fsync 150 ms) | cik-z-yeni-fsync-1..3 | YEŞİL 3/3 | — (eski test KIRMIZI 3/3) |

## MUTANT TABLOSU
| Mutant | Yer (ayrı kopya) | Yakalayan test | Sonuç |
|---|---|---|---|
| M1 — e-SMM gönderimleri sıraya (askıdaki çağrı öbürlerini bekletir) | server/lib/einvoice/edm.mjs createEdmSmmClient.send (/dev/shm/cik-olc/mut1) | 'testin dişi' (aski) + 'yavaş makine' | KIRMIZI 2/2 — 'askı düzeneği' iletisi bekleyen 16 isteği adıyla sayar; bırakma 'üst sınır' |
| M2 — iç istekler arasında sıra verme kaldırıldı | server/lib/mobile-sync.mjs icIstek (/dev/shm/cik-olc/mob-mut) | M-H2 (yeni) | KIRMIZI (5663 / 5668) |
Para çekirdeğine dokunulmadı (ders 60 mutabakat komşuluğu uygulanmaz).

## HIZ TABLOSU / EŞDEĞERLİK
Ürün kodu değişmedi → hız ve eşdeğerlik ölçümü gerekmez (ders 53'ün 'değişen yol'u yok). Yeni testlerin süresi: edm-gercek-duzenek 19 test ~56–58 sn (yeni 'yavaş makine' kuru koşusu ~7 sn); mobil-ozet-olcek-247 değişmedi (~3 sn).

## DERS 59 TABLOSU (hangi yanlış kod bu testi geçerdi?)
| Test | Yakaladığı yanlış yollar | Geçerdi (yanıt yazılı) |
|---|---|---|
| EDM 'testin dişi' aski + 'askı düzeneği' denetimi | gönderimleri sıraya sokan (M1), kullanıcı / şirket başına sıraya sokan (o kullanıcının sonraki istekleri bekler → bekleyen > 1), tutulan yanıtı beklemeden 'gönderildi' diyen (askıda 0 → çıkış 0 → kırmızı), askıda kalan belgenin numarasını yitiren (`numaraYanit ≠ aski.no`) | Yalnız Tümünü Gönder adımında (B, yb) sıraya sokan program — o adımda kapı yok; tutulan çağrı yalnız eşzamanlı kayıt adımında. Bilinen sınır, aşağıda SONRAKİ SÜRÜME |
| EDM 'yavaş makine' | mutlak süreye bağlı askı ölçüsüne geri dönüş (eski düzenek bu koşulda 19 askı verir — eski kod kırmızısı) | — |
| M-H2 (sorgu sayısı) | hiç sıra vermeyen (M2, a3a5f814) | Sıra veren ama iç istekleri ~50'lik kümelerle (≈ 0,35 × 5.668 / 38) işleyen program — eski süre ölçüsü de bunu geçerdi; sınırı daraltmak (ör. 0,05) BAŞ MİMAR KARARI GEREKİYOR'da |

## WINDOWS'TA OKUNACAK (ana oturum; ders 18: Windows'ta iki yeşil görülmeden 'düzeldi' denmez)
1. Bu dalın ilk CI koşusunda Windows Node 22 ve 24: test/edm-gercek-duzenek.test.mjs 'testin dişi …' ve 'yavaş makine / yavaş EDM yolu …' YEŞİL; ardından ikinci bir koşuda yine yeşil.
2. Aynı koşularda test/mobil-ozet-olcek-247.test.mjs M-H2 tanı satırı: "olay döngüsünün tek turunda en çok X / Y sorgu … · tanı: en uzun kesintisiz A ms / yükleme B ms". X ~38, Y ~5.668 beklenir; A > 100 ms ise Windows'taki tek blok sürüyor (kaynağı: tek seferlik duraklama ya da aynı turdaki iki COMMIT) — test artık bundan etkilenmez.
3. Windows'ta EDM zaman çizelgesi (ya-eszamanli-kayit.json → kayit.cizelge / baglantilar) yalnız düzenek kırmızıysa iletide görünür; CI artifact'i okunamıyor (ağ kararı) → başarılı koşuda Windows'taki gecikmenin yeri OKUNAMAZ (DOĞRULANMADI).

## KULLANICIYA SORULMALI
Yok (para / kapama / 'kime kaç kez' kuralına dokunan bulgu çıkmadı; (i) çıkmadı).

## BAŞ MİMAR KARARI GEREKİYOR
1. M-H2 sınırı: 0,35 eski testle aynı tutuldu (aynı iddia, yeni ölçü). Şimdiki değer 0,007; 0,05'e daraltmak iç istekleri ~7'lik kümelerle işleyen bir gerilemeyi de yakalar, ileride tek iç isteğin sorgusu ~7 katına çıkarsa yanlış kırmızı verir. Öneri: 0,35 kalsın (bu tur yalnız kararlılık); daraltma sonraki sürümde.
2. Askı kapısının üst sınırı varsayılanda zaman aşımıyla aynı (20 sn): sıraya sokan programda askıdaki istek satırları "20 sn içinde yanıt yok" yazar, nedeni ayrı 'askı düzeneği' satırı söyler. Öneri: böyle kalsın (neden iletide); üst sınırı zaman aşımından kısa tutmak satırları da 'tutulan yanıt' iletisine çevirir — SONRAKİ SÜRÜME.

## SONRAKİ SÜRÜME
- Mobil yüklemede iki atomik ayar yazımı (kapıcı kaydı + sıra numarası) aynı olay döngüsü turunda; aralarına sıra vermek Windows'taki COMMIT blokunu yarıya indirir (kullanıcıya etkisi önemsiz; ders 47 gereği bu turda ürün değişmedi).
- Askı kapısı yalnız eşzamanlı kayıt adımında; Tümünü Gönder (yb) adımında 'askıdaki tek çağrı öbürlerini bekletir mi' denetimi yok.
- Askı kapısının üst sınırı / zaman aşımı ileti eşitliği (BAŞ MİMAR 2).

## DOĞRULANMADI
- Windows CI'de EDM gönderimlerinin ~3 sn'ye uzamasının tam yeri (gönderim öncesi mi, SendSMM yolu mu; yeni yerel bağlantı, güvenlik taraması, Node 22 fetch) — Linux'ta yalnız benzetimle (K6) eşleşti.
- Windows'taki 169 ms'lik mobil blokun kaynağı (tek seferlik duraklama mı, iki COMMIT mi).
- Yeni testlerin Windows'taki yeşili (CI'de okunacak).

## DENENMEYEN
- Tam `npm test` (görev metni: yok); e2e senaryoları (değişen dosyalara dokunan e2e yok — gg244-esmm-gonder sahte EDM'yi kullanır, sahte EDM değişmedi).
- Gerçek EDM (`--gercek`) koşusu — kural gereği yok; kipin kodu değişmedi.
- Windows (CI'de ana oturum).
- İŞ 1'de makine yavaşlığının sürekli CPU kısıtıyla Windows'taki gerçek düzeyi (yalnız taskset + yük üretici).

## CI LİSTESİNE EKLENECEK
Yok — iki test dosyası zaten `npm test` globunda (`test/**/*.test.mjs`); test/fixtures/edm-yavas-yol.mjs test değil, yardımcı. ci.yml'ye dokunulmadı.

## KILAVUZ ÖNERİSİ
Yok (kullanıcıya görünen değişiklik yok).

## ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (dal ucunda; `cd` çalışma ağacı)
- `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos cik-yeniden-utc -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/edm-gercek-duzenek.test.mjs test/mobil-ozet-olcek-247.test.mjs` (beklenen 22/22) ve aynısı `TZ=Europe/Istanbul`.
- Eski kod kırmızısı İŞ 1 (ders 51: eski kopyaya ESKİ test + yalnız yeni ön yükleme): `git worktree add --detach <kopya> t252-d2-birlesim`; `cp test/fixtures/edm-yavas-yol.mjs <kopya>/test/fixtures/`; kopyada `NODE_OPTIONS=--import=file://<kopya>/test/fixtures/edm-yavas-yol.mjs EDM_YAVAS_MS=3200 EDM_YAVAS_ILK=1 EDM_YAVAS_SON=20 node --test --test-name-pattern="testin dişi" test/edm-gercek-duzenek.test.mjs` → KIRMIZI, "A02 … ASKIDA: 3 sn içinde yanıt yok" … A20 (19 satır).
- Eski kod kırmızısı İŞ 2: `git archive a3a5f814 | tar -x -C <kopya>`; node_modules bağlantısı; yeni test dosyasını kopyala; `node --test --test-name-pattern="tek turu" test/mobil-ozet-olcek-247.test.mjs` → KIRMIZI "4805 / 4810".
- Mutantlar: kanıttaki iki .diff'i ayrı kopyaya uygula, yukarıdaki testler KIRMIZI.
- Zorla üretim betikleri: docs/kanit/2026-12-10/cik-is1-zorla/betik, cik-is1-yeni-zorla/betik, cik-is2-mobil/betik (özel ölçüm kilidiyle; LD_PRELOAD paylaşımlı nesnesi yavas-fsync.c'den `gcc -shared -fPIC -o yavas-fsync.so yavas-fsync.c -ldl` ile üretilir).

## KANIT KLASÖRLERİ (docs/kanit/2026-12-10/)
cik-is1-zorla (eski düzenekte K0–K8 × 3 + çizelgeler + betikler), cik-is1-test (yeni testler UTC / İst, eski kod kırmızısı, mutant M1 + fark), cik-is1-yeni-zorla (yeni kodda Y1–Y8 × 2), cik-is2-mobil (sayım / süre ölçümü, zorla üretim, eski kod ve mutant M2 kırmızısı, betikler), cik-komsu (tarayıcılar, Node 24).
