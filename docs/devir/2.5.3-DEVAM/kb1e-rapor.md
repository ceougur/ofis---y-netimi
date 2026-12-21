# Cari kâhini bakımı 45 (kb1e) — rapor

ANA YANIT HAZIR: 80834b78f (03:58 UTC) — model / senaryolar 5161377bc'den beri DEĞİŞMEDİ

SÜREN KOŞU: yok (hepsi bitti). Öz test BİTTİ: UTC 21576/21576 (çıkış 0, 03:47–03:57), İstanbul 21576/21576 (çıkış 0, 03:48–03:58) — `docs/kanit/2026-12-13/kb1e-oz-test-{utc,ist}.*` (bakım 44: 21560; +16 = iki senaryonun denetimleri + mutant 496).

## Sonuç (kısa)
- KS44-1 = A işlendi: sınıfı bitmiş (iade iptal edilmiş), yeniden açık kartın 'Tahsil Edilen'i = karttan alınan paranın TAMAMI. SUS kalktı.
- Okuma TEK (gerekçe aşağıda). Bakiye, Kalan, taksit Ödenen, gecikmiş, Kasa DEĞİŞMEDİ.
- k44-01'in tek SUS anahtarı değere döndü (700); yeni k45-01 ikinci ayırt edici örnek (700; B 500, kuyruk 800).
- Yeni mutant 496 (şık B) iki TZ'de beklenen nedenle (600 / 500) yakalandı; 494 / 495 hâlâ ölüyor.
- Eski kâhin (8d7e09aef) iki senaryoda iki TZ'de KIRMIZI: 'eski modelde SUS — değer yok'.

## Madde madde yorum
- 1.1 KS44-1 = A (Y45-1): 'Tahsil Edilen' = karttan alınan paranın tamamı (Y44-1 / S154 B ile aynı gösterge). Kart seçilmeden alınan paranın payı ve iadenin kapattığı sayılmaz (S158 A, Y44-1 KA2 satırı). Avans kartın kendi taksitine dönse de ikinci kez sayılmaz. S101 istisnası (S144 = C) AYNEN. Sınıfın nasıl bittiği ayırmaz; bu kurguda kilit kaldırma kartı KAPATIR (k43-04 — zaten değerle), yeniden açık hâl iade iptaliyle kurulur.
- §2 (Y45-2): G3 + TAM mutasyon + tamamlayıcı tarama — ana yanıttan sonra.
- §3 (Y45-3): muhasebe kâhini okunmadı / yazılmadı; üretici değişmedi; devirli dosya kapsam dışı.
- §4 (Y45-4): yeni adım / alan yok.

## Okuma tek mi iki mi
TEK. Şıkkın cümlesi sayıyı verir ("700 — karttan alınan paranın tamamı (1.1'in sayısı sürer)"); KÂHİNE DÜŞEN aynı ("sınıfın bitmesi bu göstergeyi küçültmez"). k45-01'deki kart seçilmeden alınan pay için kural zaten §56 Y44-1'de (KA2 — KS43-1 = A) yazılı. KÂHİNE DÜŞEN ile şık arasında çelişki yok.

## SÜRÜCÜ İÇİN
- Yeni adım / alan YOK. Alan anlamları DEĞİŞMEDİ.
- `k1:kart:<no>:odenen` ('Tahsil Edilen'): sınıfı bitmiş, yeniden açık kartta artık DEĞERLE yazılır (bakım 44'te bu hâlde yazılmıyordu). Anlamı aynı: karttan alınan paranın tamamı (S154 B).
- Belirsiz satırı 'KS44-1' artık üretilmez.

## SUS'tan çıkan anahtarlar (TAM liste)
| Senaryo | Anahtar | Madde | Eski → yeni |
|---|---|---|---|
| k44-01 | `k1:kart:KP1:odenen` | 1.1 (Y45-1) | SUS (KS44-1) → 70000 |
| k44-01 | belirsiz 'KS44-1' + 'KP1' | 1.1 (Y45-1) | var → yok |
SUS'a dönen: yok.

## Yeni / değişen elle senaryolar ve DERS 59 TABLOSU
- Değişen: `k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc.json` (elleYok / elleBelirsiz kalktı; `k1:kart:KP1:odenen` 70000 eklendi).
- Yeni: `k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner.json` (bugün 02.04.2027).
- Elle sayıların hepsi model koşulmadan yazıldı (KARARLAR §57 'Elle sayılar'), ilk koşuda tuttu.

| Test | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| k44-01 KP1 'Tahsil Edilen' | 700 | B / 496 karta bağlanan 600; kuyruk ödeneni 600; kart tutarı 900; SUS (bakım 44) | avansın nereye düştüğünü sayan yol bu veride ayrışmaz (avans D'ye gitti) → k45-01 tutar |
| k44-01 Kalan / t3 / gecikmiş | 300 / 0 / 50 | 495 (200 / 100 / 150); bugünü bir gün geri okuyan yol (gecikmiş 0) | bakiye (350 iki okumada) |
| k45-01 KQ1 'Tahsil Edilen' | 700 | B / 496 500; kart seçilmeden 100'ü sayan ya da 'Tahsil Edilen' + Kalan = Toplam 800; kart tutarı 900; 495 800; SUS (bakım 44) | — |
| k45-01 gecikmiş | 100 | bugünü bir gün geri okuyan yol 0 (elle denendi: bugün 01.04 → 0); iade iptalini görmeyen yol | — |
| k45-01 taksit Ödenen | 300 / 300 / 200 | iade iptalini görmeyen yol | dağıtım sırası (bağlar önce ↔ tarih sırası aynı toplam) |

## Mutantlar (iki TZ)
| Mutant | Kural | UTC | İstanbul | Yakalayan (ileti) |
|---|---|---|---|---|
| 496 (yeni) | Y45-1 tersi (B) | DEĞERLE | DEĞERLE | k44-01 KP1 odenen elle 70000 · mutant 60000; k45-01 KQ1 odenen elle 70000 · mutant 50000 |
| 494 | Y44-1 tersi (yalnız sınıf içi / kapanmış kart) | DEĞERLE | DEĞERLE | k42-03 KM5, k43-02 KA1 / KA2, k43-04 KS1 (600 / 500) |
| 495 | Y44-2 tersi | DEĞERLE | DEĞERLE | k44-01 gecikmiş 15000 / Kalan 20000 / t3 10000; k45-01 KQ1 odenen 80000 |
Kanıt: `docs/kanit/2026-12-13/kb1e-yeni-mutant-{utc,ist}.*`.

## Eski kâhin kırmızısı (eski = 8d7e09aef, `git archive` → `/root/destek-ortam/kb1e/eski/`)
Koşulan senaryo sayısı 2 = yeni 1 + değişen 1. Her senaryo ayrı süreçte.
| Senaryo | UTC | İstanbul | Neden |
|---|---|---|---|
| k44-01 | KIRMIZI | KIRMIZI | eski modelde SUS — değer yok: `k1:kart:KP1:odenen` |
| k45-01 | KIRMIZI | KIRMIZI | eski modelde SUS — değer yok: `k1:kart:KQ1:odenen` |
Kanıt: `docs/kanit/2026-12-13/kb1e-eski-kirmizi-{utc,ist}.*`.

## Komşu listesi (ders 10 / 60 — `git grep`, koşan ana oturum)
`package.json` `test:kahin-cari` (kos.mjs), `test/bagimsiz/cari/kos.mjs`, `test/bagimsiz/SENARYO-DILI.md`, `test/bagimsiz/defter/KARARLAR.md` (yalnız ad geçiyor), uretici.py (değişmedi). Programın testleri kâhini çağırmıyor (git grep: test/ altında başka eşleşme yok).

## G3 (taban 8d7e09aef — bakım 44)
- 240 elle senaryo + rastgele kümeler × 5 kip = 1200 koşu. Farklı senaryo 2 (yalnız 2.5.0 kipinde).
- SINIF: DEĞER 0 · ÇIKAN 2 · DÖNEN 0 · ETİKET 8 · BELİRSİZ+ 0 · BELİRSİZ− 2 · ÇÖKÜŞ 0.
- ÇIKAN: k44-01 `k1:kart:KP1:odenen` → 70000; k45-01 `k1:kart:KQ1:odenen` → 70000 (yeni senaryo, eski modelde SUS). BELİRSİZ−: iki senaryoda 'KS44-1' satırı.
- ETİKET 8: k44-01 / k45-01'in Kalan + üç taksit Ödenen etiketine S154 B notu eklendi (değer aynı; ayrı betikle tek tek doğrulandı).
- Girdinin maddesinin alanı DIŞINDA BEKLENMEYEN fark: **0**. Kanıt `docs/kanit/2026-12-13/kb1e-g3.*` (araç döküm aracı — kanit özeti 'BELİRSİZ (özet satırı tanınmadı)', bakım 44'teki gibi).

## TAM mutasyon (yalnız TZ=UTC, 4 parça)
| Parça | Sonuç | Süre |
|---|---|---|
| p1 | 113/113 yakalandı | ~80 sn |
| p2 | 113/113 | ~80 sn |
| p3 | 113/113 (496 burada — k44-01 [2.5.0]) | ~80 sn |
| p4 | 112/112 | ~80 sn |
Toplam 451/451; tamamlayıcı tarama (her elle senaryo × beş kip) yalnız ilk geçişte yakalanmayana koşar — yakalanmayan 0 olduğu için boş. **YAŞAYAN: 0.** Kanıt `docs/kanit/2026-12-13/kb1e-tam-mutasyon-p{1..4}.*`.

## Ders 58 kaynak tarayan testler
`node --test` lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci → 73/73 GEÇTİ (`docs/kanit/2026-12-13/kb1e-ders58-kaynak-tarayan.*`). CI LİSTESİ: yeni uçtan uca dosyası yok — eklenecek bir şey yok.

## KULLANICIYA SORULMALI
Yok. Kararın söylemediği alt durum bulunmadı (S101 kolu Y44-1'den AYNEN; sınıf yeniden başlarsa Y44-1, kart sonra kapanırsa S154 B — üçü de aynı sayı).

## BAŞ MİMAR KARARI GEREKİYOR
Yok.

## SONRAKİ SÜRÜME
- Rastgele üreticiye kilitli iadeli sınıf + 'Fazlasını Avans Yaz' + iade iptali kurgusu (bakım 44'ün maddesi AYNEN; girdi §3 bu bakımda dokunulmaz).
- G3 döküm aracının ETİKET farklarını adıyla dökmesi (bugün yalnız sayıyor).

## DOĞRULANMADI
Yok.

## DENENMEYEN
- Yeniden açık hâlin S101 kolu (tahsilat yazılırken kart avansla ödenmiş sayılan kısım taşıyor) elle senaryoda kurulmadı (kural Y44-1'den AYNEN).
- Kartın başka yolla yeniden açılması (ör. tahsilat silme) kurulmadı. Kilit kaldırma yolu bu kurguda kartı kapatır (k43-04 — değerle).
- Rastgele üretici sınıfı kurmuyor (girdi §3). Muhasebe kâhini okunmadı. Devirli dosya kapsam dışı.
- Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ANA OTURUMUN.

## Commit listesi (8d7e09aef..)
- 781ff64cf KARARLAR §57 yorum (koddan önce)
- 5161377bc model + mutant 496 + k44-01 / k45-01 + kb1e araçları
- b5ea9a98e Kanıt: yeni mutant + eski kâhin kırmızısı (iki TZ)
- 04f5a439e rapor taslağı
- 80834b78f Kanıt: öz test iki TZ
- ebdd661e6 rapor: ANA YANIT HAZIR
- e75d23f3d Kanıt: G3
- 3022888d7 rapor: SÜREN KOŞU
- 92c9baa1f Kanıt: TAM mutasyon 4 parça
- f99750c2f KARARLAR §57 kod sırasında netleşen + DENENMEYEN / BİLİNEN SINIRLAR
- 1eebf11e3 Kanıt: ders 58
- (bu rapor commit'i)

## Ana oturumun yeniden koşacağı komutlar (depo kökünden)
```
# eski kopya (benzersiz klasör, diskte)
mkdir -p <ESKI> && git archive 8d7e09aef test/bagimsiz/cari | tar -x -C <ESKI>
# öz test, iki TZ
TZ=UTC node tools/kanit.mjs kos kb1e-oz-test-utc -- python3 -I -B test/bagimsiz/cari/oz-test.py
TZ=Europe/Istanbul node tools/kanit.mjs kos kb1e-oz-test-ist -- python3 -I -B test/bagimsiz/cari/oz-test.py
# yeni mutant (496) + 494 / 495, iki TZ
TZ=UTC python3 -I -B docs/kanit/2026-12-13/kb1e-yeni-mutant.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar 496 494 495
# eski kâhin kırmızısı, iki TZ (2 senaryo)
TZ=UTC python3 -I -B docs/kanit/2026-12-13/kb1e-eski-kirmizi.py <ESKI>/test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar/k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc.json test/bagimsiz/cari/senaryolar/k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner.json
# G3
TZ=UTC python3 -I -B docs/kanit/2026-12-13/kb1e-g3.py <ESKI>/test/bagimsiz/cari/model.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py
# TAM mutasyon, 4 parça (yalnız UTC)
for i in 1 2 3 4; do TZ=UTC python3 -I -B docs/kanit/2026-12-13/kb1e-tam-mutasyon.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py $i 4; done
```

## Okunan dosyalar (ders 5 beyanı)
- Okundu: CLAUDE.md (oturumla yüklendi), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (ilk 80 satır — tamamı), girdi `kb1e-kararlar.md` (tamamı); `test/bagimsiz/cari/KARARLAR.md` (başlıklar, §55, §56 tamamı); `model.py` (KS44-1 / k42cap / S154 B / S101 'onceden' / sınıf tanımı / mutant listesi çevresi); `oz-test.py` (başı, mutant döngüsü); senaryolar k44-01, k43-02, k43-04 (adımlar); kendi araçlarım `docs/kanit/2026-12-12/kb1d-{yeni-mutant,eski-kirmizi,g3,tam-mutasyon}.py` (baş kısımları) ve kb1d kanıt JSON'larının komut / süre alanları; `/root/destek-ortam/yuk-kilit.sh`.
- `git grep -l` ile yalnız dosya ADLARI listelendi (komşu listesi) — içerik okunmadı.
- Koşuldu ama okunmadı: `tools/kanit.mjs`, ders 58'in beş program testi.
- OKUNMADI: server/, client/, bulut/, packaging/, tools/ kaynakları, programın testleri, e2e, mutabakat, güvenilirlik, fixtures, öbür kâhinler (muhasebe dahil), YAPIM-ASAMASI.json, BILINEN.json, kos.mjs, iş listeleri, docs/devir altında girdi ve bu rapor dışında hiçbir dosya, bakım 44 raporu. Kural kayması: YOK.

## Ortam
Yük en çok ~4,2 (1 dk, G3 sırasında; başka süreçlerle) / 4 çekirdek; bellek boş ~14 GB; disk boş 13 GB. Geçici klasör `/root/destek-ortam/kb1e/tmp` ve eski kopya `/root/destek-ortam/kb1e/eski` iş bitince TAM yoluyla silindi.
