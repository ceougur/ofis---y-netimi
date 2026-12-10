# CIK — CI #1166 Windows Node 22 kırmızıları (rapor taslağı)

Taban: t252-d2-birlesim = c5579a16e (doğrulandı). Yedek dalı: claude/ajan-252-cik.

SÜREN KOŞU: İŞ 2 ölçüm A (mobil-iz: şimdiki kod, sıra vermesiz mutant, a3a5f814, tek seferlik 150 / 300 ms duraklama) — özel ölçüm kilidi altında, 02:2x UTC başladı.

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
