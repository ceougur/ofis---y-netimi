# Cari kâhini bakımı 44 (kb1d) — rapor

ANA YANIT HAZIR: ec176d8c0 (16:15 UTC)

SÜREN KOŞU: yok — bütün koşular bitti (TAM mutasyon 4 parça 450/450, 16:19–16:22 UTC).

## Sonuç
- İki karar (KS43-1 = A, KS43-2 = A) TEK okumayla kodlandı; KARARLAR §56 koddan ÖNCE ayrı commit'te (68e0e1ad6).
- 1.1: sınıftaki avanslı aşan tahsilatlı kartın 'Tahsil Edilen'i = karttan alınan paranın tamamı (örnek 700). S144 SUS'u bu sınıfta kalktı.
- 1.2: tahsilat yazıldığı anda bir kez bölünür (karta görünen Kalan, fazlası avans). Sınıf bitince bölünme değişmez. KS43-2 tanımsızlığı kalktı.
- Yeni ayırt edici senaryo k44-01 (iade İPTALİ + başka açık borç): A → Kalan 300, gecikmiş 50; B (mutant 495) → Kalan 200, gecikmiş 150.
- Kararın söylemediği bir alt hâl çıktı: sınıfı bitmiş, yeniden açık kartın 'Tahsil Edilen'i → SUS + KULLANICIYA SORULMALI KS44-1 (uç).
- Öz test 21560/21560 (iki TZ); eski kâhin kırmızısı 4/4 (iki TZ); yeni mutantlar 494–495 2/2 (iki TZ); TAM mutasyon 450/450 (UTC, 4 parça); G3 beklenmeyen 0. Elle sayıların hepsi modelle ilk koşuda tuttu.

## Madde madde yorum
- 1.1 (KS43-1 = A) → Y44-1: sınıfta 'Fazlasını Avans Yaz'lı aşan tahsilat kartı S154 B kartı gibi işaretler. 'Tahsil Edilen' = kartın Taksit Tahsilatları + Tablodan Aktar / parça. Kart seçilmeden alınan paranın payı ve iade sayılmaz (S158 A). Kart avansla ödenmiş sayılan kısım taşıyorsa (S101, §29 Y18-3 (2)) S144 SUS sürer (sınıfsız kolla aynı). Bakiye / Kalan / taksit Ödenen / gecikmiş / iade açığı değişmedi.
- 1.2 (KS43-2 = A) → Y44-2: KS43-2 tanımsızlık nedeni silindi; bölünme (`k42cap`) sınıf bitse de uygulanır. (a) kilit kaldırma: kart 600, Kalan 0, bakiye −100, 'Tahsil Edilen' 700 (Y44-1 ve S154 B aynı sayı). (b) iade iptali + başka borç: avans tek kuyruk sırasıyla (vade) önce o borca; kartta t3 300 açık. (c) sınıf biter, sonra yeniden başlar: bölünme yine değişmez.
- §2 (G3, TAM mutasyon) → Y44-3: ana yanıttan sonra (aşağıda).
- §3 (girmeyenler) → Y44-4: muhasebe kâhini okunmadı / yazılmadı; rastgele üretici değişmedi; devirli dosya kapsam dışı.
- §4 (dil) → Y44-5: yeni adım / alan yok.

Okuma: iki maddede de TEK. Gerekçe: seçilen şıkların cümlesi sayıyı verir — 1.1 "700 — normal Mevcut Borç kartındaki S154 B gibi"; 1.2 "Yazıldığı andaki ölçü kalır: karta 600, avans 100 (kayıt bir kez bölünür)". KÂHİNE DÜŞEN satırlarıyla çelişki yok.
Kararın sayıları elle yeniden hesaplandı, hepsi tuttu: M5 bakiye 900 − 300 − 700 = −100, Kalan 0; k43-04 kart 600, Kalan 0; iade iptalinde A "kartta 300 açık", B "700 karta, Kalan 200, borç açık".

## SÜRÜCÜ İÇİN
- Yeni adım / alan YOK. Var olan alanların ANLAMI değişmedi.
- Değişen yalnız değerle yazılan anahtarlar: `k1:kart:<kart>:odenen` ('Tahsil Edilen') sınıftaki avanslı kartta artık yazılıyor; sınıfı bitmiş carinin kuyruk alanları (kart Kalan / Toplam / taksit Ödenen, gecikmiş, iade açığı, Kasa) artık yazılıyor.
- k44-01 'iade iptali' adımı: `fatura_iptal {fatura: <iade belgesi>}` (programda iade faturasını iptal etme). Dilde vardı.

## SUS'tan çıkan anahtarlar (tam liste)
| Senaryo | Anahtar | Madde | Yeni değer |
|---|---|---|---|
| k42-03 | `k1:kart:KM5:odenen` | 1.1 | 70000 |
| k43-02 | `k1:kart:KA1:odenen` | 1.1 | 70000 |
| k43-02 | `k1:kart:KA2:odenen` | 1.1 | 70000 |
| k43-04 | `k1:kart:KS1:kalan` | 1.2 | 0 |
| k43-04 | `k1:kart:KS1:odenen` | 1.1 + 1.2 | 70000 |
| k43-04 | `k1:fatura:IS1:acik` | 1.2 | 0 |
| k43-04 | `k1:cari:S1:gecikmis` | 1.2 | 0 |
Ayrıca k43-04'te `elleBeklenen`e eklenen (eski kâhin de yazıyordu, aynı değer): `k1:kart:KS1:toplam` 60000, `k1:kasa` 70000, `adim:kilit0:durum` ok.
Kalkan SUS kayıtları: k42-03 [S144, KM5]; k43-02 [S144, KA1], [S144, KA2]; k43-04 [KS43-2, KS1]. Kalan: k42-03 [S141, KM5] AYNEN (kapsam dışı).
Yeni SUS: k44-01 `k1:kart:KP1:odenen` ([KS44-1, KP1]).

## Elle senaryolar ve DERS 59 TABLOSU
Değişen: k42-03, k43-02, k43-04. Yeni: k44-01. Hepsinin yorumunda 'hangi yanlış kod bu testi geçerdi?' yanıtı var.
| Test | Beklenen sayı | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| k42-03 M5 'Tahsil Edilen' | 700 | 494 / kartı kapatan kısım (600); S144 ile susan (yok); iadeyi sayan (1.000); toplam − Kalan (900) | — |
| k43-02 KA1 / KA2 'Tahsil Edilen' | 700 / 700 | 494 (600 / 500); kart seçilmeden alınanı sayan (KA2 800); susan | — |
| k43-04 Kalan / IS1 açık / 'Tahsil Edilen' / gecikmiş | 0 / 0 / 700 / 0 | KS43-2 ile susan (yok); 494 (600); kilit kalkınca küçültmeyen (Toplam 900, Kalan 300) | 495 — kilit kaldırmada iki okuma aynı sayı (girdi de söylüyor); k44-01 ayırır |
| k44-01 Kalan / t3 Ödenen / gecikmiş / bakiye | 300 / 0 / 50 / 350 | 495 (200 / 100 / 150); avansı belge gününe göre kart önce dağıtan (200 / 150); iade iptalini görmeyen (Kalan 0, bakiye 50); susan; 'bugün'ü bir gün geri okuyan (gecikmiş 0) | bakiye iki okumada 350 (bilgi) |
Tarih: k44-01'de bugün 16.02, D'nin vadesi 15.02 — gün sınırı (ders 13).

## Mutant tablosu (yeni; iki TZ)
| Mutant | Kural tersi | UTC | İstanbul | Yakalayan (beklenen neden) |
|---|---|---|---|---|
| 494 | Y44-1 şık B: 'Tahsil Edilen' kartı kapatan kısım | DEĞERLE | DEĞERLE | k42-03 KM5 70000 → 60000; k43-02 KA1 → 60000, KA2 → 50000; k43-04 KS1 → 60000 |
| 495 | Y44-2 şık B: sınıf bitince yeniden bölme | DEĞERLE | DEĞERLE | k44-01 gecikmiş 5000 → 15000, Kalan 30000 → 20000, t3 Ödenen 0 → 10000 |
Kanıt: `docs/kanit/2026-12-12/kb1d-yeni-mutant-{utc,ist}.{log,json}`; öz testte de ikisi DEĞERLE (kb1d-oz-test-*).

## Eski kâhin kırmızısı (bakım 43 = 22cd50715, git archive, `/root/destek-ortam/kb1d/eski`)
Koşulan senaryo: 4 = değişen 3 + yeni 1. Her biri ayrı süreçte. İki TZ'de aynı sonuç: 4/4 kırmızı.
| Senaryo | UTC | İstanbul | Neden |
|---|---|---|---|
| k42-03 | kırmızı | kırmızı | eski modelde SUS — değer yok: KM5 odenen (S144) |
| k43-02 | kırmızı | kırmızı | eski modelde SUS: KA1, KA2 odenen (S144) |
| k43-04 | kırmızı | kırmızı | eski modelde SUS: S1 gecikmiş, KS1 Kalan, KS1 odenen, IS1 açık (KS43-2 tanımsız cari) |
| k44-01 | kırmızı | kırmızı | eski modelde SUS: gecikmiş, Kalan, taksit 1–3 Ödenen (KS43-2); KS44-1 SUS kaydı eski modelde yok |
Kanıt: `docs/kanit/2026-12-12/kb1d-eski-kirmizi-{utc,ist}.{log,json}`.

## G3 (taban 22cd50715 — bakım 43; 239 senaryo × 5 kip = 1195 koşu)
- Farklı senaryo 4, yalnız 2.5.0 kipinde: k42-03, k43-02, k43-04 (değişen) ve k44-01 (yeni).
- SINIF: DEĞER 0 · ÇIKAN 17 · DÖNEN 0 · ETİKET 12 · BELİRSİZ+ 4 · BELİRSİZ− 5 · ÇÖKÜŞ 0.
- ÇIKAN (maddesiyle): k42-03 KM5 odenen (1.1); k43-02 KA1 / KA2 odenen (1.1); k43-04 S1 gecikmiş, KS1 Kalan, KS1 odenen, IS1 açık / gösterilen / kartta / liste:gosterilen / liste:taksitte / taksitte (1.2 — tanımsız cari kalktı); k44-01 gecikmiş, KP1 Kalan, taksit 1–3 Ödenen (yeni senaryo; eski modelde KS43-2 tanımsız).
- BELİRSİZ+: k43-04 S141 = C (fatura belge açığı) ve §36 Y24-9 (iv) (0'a inen taksit satırı) — VAR OLAN kurallar, cari artık tanımsız olmadığı için görünür; k44-01 S141 ve KS44-1. BELİRSİZ−: S144 (KM5, KA1, KA2), KS43-2 (S1, P1).
- Girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN: **0**. Araç döküm aracıdır (TAP özeti yok) → kanit.mjs hükmü 'BELİRSİZ (özet satırı tanınmadı)', çıkış 0 — bakım 43 ile aynı (SONRAKİ SÜRÜME'deki araç maddesi).

## TAM mutasyon (yalnız TZ=UTC, 4 parça; `kb1d-tam-mutasyon.py`)
| Parça | Sonuç | Süre |
|---|---|---|
| p1 | 113/113 | ~1,5 dk |
| p2 | 113/113 | ~1,5 dk |
| p3 | 112/112 | ~1,5 dk |
| p4 | 112/112 | ~1,5 dk |
Toplam 450/450 (bakım 43: 448 + yeni 494, 495). Koşucu kiplerinde yakalanan 450; yalnız tamamlayıcı taramada 0; YAŞAYAN 0. 494 ilk k42-03 [2.5.0], 495 ilk k44-01 [2.5.0].
Ders 58: kaynak tarayan beş test 73/73 (yeni senaryo dosyası ve kb1d araçları için).

## KULLANICIYA SORULMALI
1. **KS44-1 (uç) — sınıfı bitmiş, yeniden açık kartın 'Tahsil Edilen' göstergesi.** Durum: kapsayan Mevcut Borç kartının kilitli iadeli sınıfında 'Fazlasını Avans Yaz'lı aşan tahsilat (karta 600, avans 100), sonra iade İPTAL edilir; kart yeniden açık. Örnek (k44-01): kart 900, iade 300, borç D 150, 700 'Fazlasını Avans Yaz', iade iptal.
   - A) 700 — karttan alınan paranın tamamı (1.1'in sayısı sürer).
   - B) 600 — karta bağlanan kısım (kart artık 'Fazlasını Avans Yaz' adımıyla kapanmış değil; 'Tahsil Edilen' + Kalan = Toplam).
   - C) Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin susar.
   Bakiye 350, Kalan 300, taksit Ödenen 300 / 300 / 0, gecikmiş 50 üç seçenekte AYNI; ayrışan yalnız 'Tahsil Edilen'. ÖNERİ: A (1.1 ve S154 B ile aynı gösterim: "karttan alınan paranın tamamı"). Yaygın programlarda nasıl: okunmadı.

## BAŞ MİMAR KARARI GEREKİYOR
- Yok.

## SONRAKİ SÜRÜME
- Rastgele üretici 1.1 / 1.2 sınıflarını (kapsayan kart + kilitli iade + avanslı aşan tahsilat + sınıfı bitiren adım) kurmuyor — girdi §3 gereği değişmedi.
- G3 döküm aracına TAP özeti (bakım 43'ten süren).

## DOĞRULANMADI
- Yok.

## DENENMEYEN
- 1.2 (c) (sınıf biter, kilit yeniden konur) için ayrı elle senaryo yok — kural metni aynı (bölünme değişmez).
- Başka borcun vadesi kartın açık taksitinden SONRA olan hâl kurulmadı (tek kuyruk sırasıyla avans önce kart taksitine).
- Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) — ana oturumun.
- Muhasebe kâhini okunmadı (girdi §3); devirli dosya kapsam dışı.

## Ders 10 / 60 komşu listesi (git grep -l, yalnız ad; koşan ana oturum)
`package.json` (`test:kahin-cari` → `test/bagimsiz/cari/kos.mjs`), `test/izt-izleyen-tur-250.test.mjs`, `test/mutabakat/motor.mjs`, `test/fixtures/kilit3-zincir.mjs`, `test/fixtures/m2-degersiz-senaryo.mjs`, `test/r2-249/komsu-zincir.sh`, `test/bagimsiz/mobil-yazma/*` (kâhin ailesi). Bütün mutabakat ve güvenilirlik testleri (ders 60).

## Commit listesi
- 68e0e1ad6 KARARLAR §56 (koddan önce)
- 4f073362e model + senaryolar + kb1d araçları
- 5b997d59f Kanıt: eski kâhin kırmızısı + yeni mutantlar
- edc865322 rapor taslağı
- ec176d8c0 Kanıt: öz test iki TZ; G3 / TAM mutasyon araçları
- 165c9efc5 KARARLAR §56 kod sırasında netleşen + DENENMEYEN / BİLİNEN SINIRLAR
- c5b67a635 Kanıt: G3 + ders 58
- 7a247bbd9 rapor SÜREN KOŞU
- 84c2cc2bc Kanıt: TAM mutasyon p1–p2
- 8f9748323 Kanıt: TAM mutasyon p3–p4
- (bu rapor commit'i)

Yedek dalı: `claude/ajan-253-kb1d` (ucu raporun son iletisinde).

## Ana oturumun yeniden koşacağı komutlar (worktree kökünden; `export TMPDIR=… KANIT_DIR=…`)
- Öz test: `TZ=UTC node tools/kanit.mjs kos kb1d-oz-test-utc -- python3 -I -B test/bagimsiz/cari/oz-test.py` ve `TZ=Europe/Istanbul … kb1d-oz-test-ist …`
- Yeni mutantlar: `TZ=<tz> python3 -I -B docs/kanit/2026-12-12/kb1d-yeni-mutant.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar 494 495`
- Eski kâhin kırmızısı: `mkdir -p <yeni klasör> && git archive 22cd50715 test/bagimsiz/cari | tar -x -C <yeni klasör>`; `TZ=<tz> python3 -I -B docs/kanit/2026-12-12/kb1d-eski-kirmizi.py <yeni klasör>/test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar/k42-03-c5c-ks42-sus-siniflari.json test/bagimsiz/cari/senaryolar/k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans.json test/bagimsiz/cari/senaryolar/k43-04-c5c-ks43-2-avansli-tahsilattan-sonra-kilit-kalkar.json test/bagimsiz/cari/senaryolar/k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc.json`
- G3: `TZ=UTC python3 -I -B docs/kanit/2026-12-12/kb1d-g3.py <yeni klasör>/test/bagimsiz/cari/model.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py`
- TAM mutasyon: `TZ=UTC python3 -I -B docs/kanit/2026-12-12/kb1d-tam-mutasyon.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py <1..4> 4`
- Kâhin ↔ program: `npm run test:kahin-cari` (ana oturum).

## Okunan dosyalar (ders 5 beyanı)
- Okundu: CLAUDE.md (oturumla yüklendi), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, görev metni `docs/devir/2.5.3-DEVAM/kb1d-istem.txt`, girdi `docs/devir/2.5.3-DEVAM/kb1d-kararlar.md` (ana ağaçtan), `test/bagimsiz/cari/KARARLAR.md` (başlıklar, §54'ün başı, §55 TAMAMI, §54 sonu), `test/bagimsiz/cari/model.py` (gereken bölgeler), `oz-test.py` (başlık + SUSMA satırı), senaryolar k42-03, k43-02, k43-04, k40-22 (iade iptali adım biçimi), bakım 43 araçları `docs/kanit/2026-12-12/kb1c-*.py` ve kb1c kanıtlarının özet alanları, `/root/destek-ortam/yuk-kilit.sh`.
- `git grep -l` ile yalnız DOSYA ADLARI listelendi (komşu listesi); içerikleri okunmadı.
- OKUNMADI: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` çalıştırıldı), programın testleri, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`, `test/fixtures/`, öbür kâhinler, `YAPIM-ASAMASI.json`, `BILINEN.json`, `kos.mjs`, iş listeleri, `docs/devir/**` (girdi, görev metni ve kendi raporum dışında). Kural kayması: YOK.
