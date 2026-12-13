# P2d raporu — açılış artığının ölçüsü (2.5.3; dk-p2c Y-1c + Y-1 kalıntısı E2)

ANA YANIT HAZIR: 157cd19ef (kod + testler + fikstürler 08:53 UTC; eski kod kırmızısı ve mutantlar 09:0x UTC'de koştu, kanıt commit'i 79ad66093 kullanım sınırı arasından sonra 11:53 UTC) — madde 1 + C0–C3 / E1 / E2 / E3 / E5 kabulü + V0–V4 bekçisi + eski kod (t253-p2c) kırmızısı + mutant i–v.

SÜREN KOŞU: yok (bütün koşular bitti).

## Değişen gözlenebilir davranış (önce = t253-p2c → sonra)
- 2.5.3'ün KENDİ devri, C1 (2.4.x'ten güncellenmiş dosya; 05.11.2025 alış +20, 05.12.2025 eski yönlü iadesi −20; 2025 mahsupsuz): KDV Mahsup Fişi Ocak 2027 ön izleme İ −20 / ödenecek **60 → 40**; KDV Özeti'nde 'Önceki Dönem İndirilecek KDV Azalışı (Aralık 2025) 20,00 TL' satırı **kalktı**, Ödenecek 60,00 → 40,00; mizan 191 +20 → **0**, 360 −360 → **−340** (devirsiz eşle aynı).
- C3 (05.12.2024 alış +20, 05.03.2025 eski yönlü iadesi −20, 05.09.2025 alış +10): Ocak 2027 ödenecek **50 → 40**, ön izleme İ −10 → 0, mizan 191 +10 yerinde, 360 −350 → −340.
- 2.5.2 ile devredilmiş E1 (açılış 191 @ 2025-11 +20 / 2025-12 −20 / 2026-12 −60): Geri Al'dan sonra KDV Özeti Ödenecek **120,00 → 100,00**, ön izleme İ −80 / 120 → **−60 / 100**, yeniden mahsup 120 → **100**; mahsup listesinde Ocak 2027 (ikinci devir günü) 'Mahsuptan Sonra Değişti' → **Etkin**; ikinci devir (05.02.2028, K 31.12.2027) KDV yüzünden **durmaz** (önce 'Aralık 2026 KDV mahsubundan sonra bu aya ... kayıt girildi' diyerek duruyordu — kayıt girilmemişti).
- E2 (açılış 2025-10 −10 / 2025-11 +10 / 2026-01 +10 / 2026-12 −60): Ocak 2027 'Mahsuptan Sonra Değişti' → **Etkin**; KDV Özeti 90,00 → **100,00**; Geri Al → ön izleme **100**, yeniden mahsup 90 → **100**; mizan 191 +10 yerinde (önce yeniden mahsupta 0'a iniyordu), 360 −380 önce = sonra; ikinci devir **durmaz** ('İndirilecek KDV eksi 60,00 TL iken eksi 50,00 TL oldu ... kayıt girildi' cümlesi artık çıkmıyor).
- DEĞİŞMEYEN (bekçi): C0, C2, V0–V4, E3 (Etkin / 100, 191 +20), E5 (Etkin / 120, 191 +10), yıl içi S4 çifti, P2c'nin madde 2 / 3 cümleleri.
- NET EKSİ eski yıl bloğu dalı (aşağıda KULLANICIYA SORULMALI): davranış DEĞİŞMEDİ (P2c'nin ölçüsü).
- İleti metni değişmedi (yalnız artık doğru okununca yanlış 'kayıt girildi' cümlesi E1 / E2'de çıkmıyor).

## Değişen dosyalar
- `server/lib/vat-carry.mjs` — `vatOpeningResidue` artık yılı `residueOfYear` ile ölçer: (1) devredilen yılın (açılış yılı − 1) artı hücresi kendinden önceki EN YAKIN eksiyle eşleşir (kısmi tutarda artının kalanı bir önceki eksiye geçer, eksinin kalanı sonraki artıyı bekler); (2) eşlenmeyen daha eski yıl hücreleri sıradan bağımsız tek blok, net ≥ 0 ise atılır; (3) artık = devredilen yılın eşlenmeyen eksileri + eşlenmeyen artıları. Eski yıl bloğu NET EKSİ kalırsa `residueOfYearP2c` (P2c'nin ölçüsü, değişmedi). Dağıtım (dönem etiketleri) değişmedi.
- `test/devir-p2d-kdv-acilis-253.test.mjs` (YENİ, 17 test), `test/devir-p2c-kdv-acilis-253.test.mjs` (bir testin adı + yorumu; sayı değişmedi), `test/fixtures/p2c-v252/` (E1 / E2 / E3 / E5 `*-sonrasi.sqlite.gz` + `v252-*.json`, üretici `uret.mjs.txt`'e KIP E1 / E2 / E3 / E5 eklendi).
- Okuyucular (tek hesap — `git grep -n "vatOpeningResidue" -- server`): `server/routes/tax.mjs:220` (figureTable → liste, ön izleme, yazım, KDV Özeti zinciri `:243 / :276`, yeniden mahsup `:581`) ve `server/lib/devir/plan-reader.mjs:697` (→ `preflight.mjs:668` ikinci devrin ön denetimi). Hiçbiri değişmedi; hepsi aynı işlevi çağırıyor. `tax.mjs`, `plan-reader.mjs`, `preflight.mjs`'e DOKUNULMADI.

## Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1 ÇEKİRDEK ölçü | Dar kontrolün önerisi (en yakın eksi + eski yıl tek blok); net eksi blok dalı karar bekliyor → P2c ölçüsü sürer | p2d KABUL_E (E1/E2/E3/E5), KABUL_C (C0–C3), saf 7 test; p2c V0–V4 bekçi | TAMAM (net eksi dal: KULLANICIYA SORULMALI) |
| 1 net eksi blok sondası | C4 API'yle üretildi; devirli ≠ devirsiz (60 / 40) → KODLANMADI | `docs/kanit/2026-12-13/p2d/c4-yeni.txt`, `c4-eski.txt` | SORU |
| 1 tek hesap | Bütün okuyucular `vatOpeningResidue`'yu çağırıyor (git grep) | E1/E2: liste, KDV Özeti, ön izleme, yeniden mahsup, ikinci devir aynı sayı | TAMAM |
| 2 ikinci devrin cümlesi | E1 / E2'de ikinci devir durmaz; durdurur + uyarır listesinde 'kayıt girildi' cümlesi yok | p2d 'E1/E2 ikinci devir' | TAMAM (bu turun verilerinde kayıt girilmeden 'kayıt girildi' çıkan yer görülmedi) |

## Yeni / değişen testler — eski kodda kırmızı (t253-p2c, ayrı worktree, YALNIZ yeni dosyalar kopyalandı) ve yeni kodda yeşil
- Yeni kod: `node --test test/devir-p2d… test/devir-p2c… test/devir-p2b…` **47/47** UTC ve Europe/Istanbul (`docs/kanit/2026-12-13/p2d/p2d-alan-yeni-*.log`; koşu commit'siz değişiklikle 81a7084 üstünde — içerik 157cd19ef ile aynı).
- Eski kod: p2d testi **8/17 geçti, 9 kırmızı** iki TZ'de AYNI (`p2d-eski-*.log`). Nedenler (okundu):
  - E1: 'KDV Özeti Ocak 2027 (Geri Al'dan sonra)' actual [yok, '120,00 TL'] beklenen ['60,00 TL', '100,00 TL'] (artık −80 — Y-1c).
  - E2: 'Ocak 2027 Mahsuptan Sonra Değişti DEĞİL' actual stale true (E2 kalıntısı).
  - E1 / E2 ikinci devir: liste Ocak 2027 'Mahsuptan Sonra Değişti' ['2027-01'].
  - C1: devirli ön izleme actual [4000, −2000, −2000, 6000] beklenen [4000, 0, 0, 4000] (20 TL sahte borç). C3: [4000, −1000, −1000, 5000].
  - saf: C1/E1 deseni, E2 deseni, 'en yakın eksi' satırı — deepEqual farkı (sıralı eşleme).
  - Eski kodda YEŞİL kalan 8: C0, C2 (bekçi), E3, E5 (iyileşmiş sayılar — değişmemesi istenen), saf aynı ay, kısmi −30/+10 (karar dalı = P2c), kısmi −10/+30, kendi yılı + önceki eksi.
- Beklentisi DEĞİŞEN eski test: `test/devir-p2c-kdv-acilis-253.test.mjs` 'önceki yıl hücresi eksi ve sonrasında karşılayan artı yok ... artığa girer' → ad 'önceki yıl bloğu NET EKSİ (tek eksi hücre ...): karar bekleyen dal — P2c'nin ölçüsüyle artığa girer'; SAYI aynı (−10). Dayanak: görev metni ('net eksi blok ... P2c'nin bugünkü davranışı o dalda kalır'); mekanizma artık 'tek hücre' değil 'net eksi blok' ('artı önce, eksi sonra' deseni artık p2d C1 / E1'de artık doğurmuyor). Başka eski test kırmızıya düşmedi (p2b, p2c yeni kodda yeşil).

## KABUL koşullarının sayıları (yeni kod; veri tabanından / yanıt gövdesinden)
| Satır | Ocak 2027 | KDV Özeti | Geri Al → ön izleme İ / ödenecek | yeniden | mizan 191 / 360 | ikinci devir |
|---|---|---|---|---|---|---|
| C0 | devirli 40 = devirsiz 40 | 40,00, azalış satırı yok | 0 / 40 | — | 0 / −340 = devirsiz | — |
| C1 | 40 = 40 | 40,00, azalış satırı yok | 0 / 40 | — | 0 / −340 = devirsiz | — |
| C2 | 40 = 40 | 40,00 | 0 / 40 | — | +10 / −340 = devirsiz | — |
| C3 | 40 = 40 | 40,00 | 0 / 40 | — | +10 / −340 = devirsiz | — |
| E1 | Etkin 100 | 100,00 | −60 / 100 ('… Azalışı (Aralık 2026)' 60,00) | 100 | 0 / −340 önce = sonra | durmaz |
| E2 | Etkin 100 | 100,00 | −60 / 100 | 100 | +10 / −380 önce = sonra | durmaz |
| E3 | Etkin 100 | 100,00 | −60 / 100 | 100 | +20 / −340 | — |
| E5 | Etkin 120 | 120,00 | −80 / 120 ('(Kasım 2026, Aralık 2026)' 80,00) | 120 | +10 / −340 | — |
| V0–V4 | p2c kalıcı testi aynen yeşil (Etkin, 100, −60 / 100, yeniden 100; V1 191 +10, V2 +80; V4 Şubat İ −20) | | | | | V1 durmaz |
Şubat 2027'ye taşınan azalış E1/E2/E3/E5'te 0. 360 değerleri fikstürün açılış 360'ı + Ocak fişinden (E2 açılış −280 → −380).

Rastgele kanıt betiği (`docs/kanit/2026-12-13/p2d/rastgele.mjs`; KOK kodunun API'siyle, 2024–2025 alış / satış / eski yönlü iade / mahsuptan sonra iptal, ayların ~yarısı mahsuplu, kural geçiş günü 31.12.2025; 2026 Kasım / Aralık mahsuplu; devir 05.02.2027): 30 tohum × UTC ve Europe/Istanbul (AYNI):
- YENİ: 28 devirli = devirsiz; 2 farklı (tohum 21, 26) — ikisi de eski yıl bloğu NET EKSİ (21: −20, 26: −30) → karar bekleyen dal (aşağıda), P2c'nin ölçüsü; duran devir 0.
- ESKİ (t253-p2c): 19 eşit, 11 farklı (5, 6, 8, 10, 13, 14, 18, 21, 26, 29, 30); duran 0.

## DERS 59 TABLOSU (test · beklenen · ayırt ettiği yanlış yollar)
| Test | Beklenen | (i) P2c sıralı | (ii) P2b hepsi net | (iii) yalnız K yılı | (iv) net eksi bloğu da atan | (v) ilk eksiyle |
|---|---|---|---|---|---|---|
| C1 (API) | 40 / 191 0 | 60 ✗ | 40 | 40 | 40 | 40 |
| C3 (API) | 40 / 191 +10 | 50 ✗ | 40 | 40 | 40 | 40 |
| E1 (API) | Etkin, 100 | Geri Al → 120 ✗ | 100 | 100 | 100 | 100 |
| E2 (API) | Etkin, 100 | Değişti / 90 ✗ | 90 ✗ | 90 ✗ | 100 | 100 (tek önceki eksi) |
| E3 / E5 (API) | 100 / 120 | doğru | 80 / 110 ✗ | doğru | doğru | doğru |
| V1 / V2 / V3 (p2c, API) | 100 | doğru | V1 90, V2 40 ✗ | V3 95 ✗ | doğru | doğru |
| saf tek eksi (p2c) | −10 | −10 | −10 | [] ✗ | [] ✗ | −10 |
| saf kısmi −30/+10 | −80 | −80 | −80 | −50 ✗ | −60 ✗ | −80 |
| saf kısmi −10/+30 | −40 | −40 | −40 | −30 ✗ | −40 | −40 |
| saf 'en yakın eksi' | −60 | ✗ | −60 | −60 | −60 | −70 ✗ |
AYIRT EDEMEYEN: C0, C2 hepsinde aynı (bekçi). (v)'yi hiçbir API verisi ayırt etmiyor (E2 / V3'te devredilen yıl artısından önce tek eksi var) → saf satır eklendi; (iv)'ü yalnız saf satırlar ayırt ediyor (dal karar beklediği için API kabul satırı yok — C4 kanıtta).

## Mutant tablosu (`/root/destek-ortam/p2d/mut` ayrı worktree, Europe/Istanbul, p2d + p2c testleri; kanıt `p2d-mutant-*.log`)
| Mutant | Öldüren test(ler) | İleti örneği |
|---|---|---|
| (i) P2c sıralı eşleme (`measured = null`) | 9: E1, E2, E1/E2 ikinci devir, C1, C3, saf ×3 | 'devirli Ocak 2027 ön izleme: taşınan azalış yok' [4000, −2000, −2000, 6000] |
| (ii) bütün hücreler net (P2b) | 10: p2c V1, V2, V1 ikinci devir, saf ×2; p2d E2, E3, E5, E2 ikinci devir, saf E2 | 'Mahsuptan Sonra Değişti DEĞİL' |
| (iii) yalnız devredilen yıl | 9: p2c V3, saf yıl aşan, saf tek eksi; p2d E2, E2 ikinci devir, saf E2, kısmi ×2, kendi yılı + önceki | deepEqual farkı |
| (iv) net eksi bloğu da atan | 2: p2c saf tek eksi, p2d saf kısmi −30/+10 | deepEqual [] ↔ [−10] |
| (v) ilk eksiyle eşleme | 1: p2d saf 'en yakın eksi' | −70 ↔ −60 |
Ölmeyen mutant yok.

## KOMŞU LİSTESİ (ana oturum koşacak — ders 10 / 60)
`git grep -l "vat-carry\|vat-offset\|kdv-ozeti\|devir/preview\|kdv-mahsup" -- test ':!test/bagimsiz'` — öne çıkanlar: `test/devir-p2*-253.test.mjs`, `test/devir-son-o1-kdv-azalis-252.test.mjs`, `test/devir-d4a6-*`, `test/devir-d4a8-kdv-mahsup.test.mjs`, `test/devir-d4a9-kdv-devreden.test.mjs`, `test/devir-d4a10-kdv-kapsam.test.mjs`, `test/devir-d4c4-*`, `test/devir-kta*`, `test/devir-ktb-*`, `test/kdv-ozeti-*-251/252.test.mjs`, `test/kta2-kdv-mahsup-sonrasi-252.test.mjs`, `test/kilit4b3-devir-mahsup-252.test.mjs`, `test/c7b-kdv-*`, `test/p4b-devirli-raporlar-253.test.mjs`, `test/devir-dz1-253.test.mjs`, `test/son-mm1-yenile-durma.test.mjs`; e2e: `senaryo-kdv-mahsup-sonrasi-251`, `senaryo-kdv-zincir-251`, `senaryo-ktb-sirayla-mahsup-252`, `senaryo-d5-*`, `senaryo-p3a-devir-253`. Para çekirdeği → bütün mutabakat ve güvenilirlik testleri (ders 60) + kâhin (`npm run test:kahin-cari`, `npm run test:kahin-defter`).
Kaynak tarayıcılar (ders 58) koşuldu: 78/78 (`p2d-kaynak-tarayicilar.log`).

## Ekran görüntüleri
Yok — ekran kodu değişmedi; sayılar API'den. Ekran yürüyüşü (KDV Özeti / Mahsup listesi / Devir ön izleme) ana oturumda.

## KULLANICIYA SORULMALI (ders 43 — KDV / defter kuralı; 5 dk yetkisi YOK)
**S-P2D-1: Önceki yılların mahsupsuz aylarında NET EKSİ kalan İndirilecek KDV (191 alacak) yeni yılın ilk mahsubunda düşülsün mü?**
Örnek (C4, API'yle üretildi; `c4-yeni.txt`): Ekim 2025'te satış 100 + 20 ve alış 100 + 20, Ekim 2025 mahsubu yapılmış (ödenecek 0); Aralık 2025'te (mahsup yapılmamış ay) bu alış eski kurala göre iade edilmiş → 191'de −20 kaldı; 2026 Kasım / Aralık mahsuplu; devir 05.02.2027.
- A (ÖNERİ): düşülmez — devirli = devirsiz. Ocak 2027 mahsubu ödenecek **40**, mizan 191 **−20** (önceki yılın farkı yerinde), 360 **−340**. Gerekçe: S-D4A8-2 = B 'önceki yıllar ... açılışla devreder, 191 bakiyeleri aynı'; devirsiz dosyada bu −20 hiçbir mahsupla düşülmüyor; B 360'ta devirsizde olmayan 20 TL vergi borcu doğurur ve devir yapan / yapmayan iki kullanıcı farklı beyan görür.
- B (bugünkü — P2c ölçüsü, kodda sürüyor): yeni yılın ilk mahsubu düşer — Ocak 2027 ödenecek **60**, 191 **0**, 360 **−360** (devirsizden 20 fazla); KDV Özeti'nde 'Önceki Dönem İndirilecek KDV Azalışı (Aralık 2025) 20,00 TL'.
- C: Uç durum böyle kalsın (BİLİNEN SINIR) — ancak seyrek değil: rastgele 30 tohumun 2'si (21, 26) bu dalda.
A'nın 2.5.2 ile devredilmiş dosyaya etkisi: 2.5.2'nin yıl aşan taşımasının kısmi kaldığı veri (saf 'kısmi −30/+10': önceki yılın 30 azalışının 10'unu devredilen yılın mahsubu düşmüş) A'da artığa girmez (−80 → −60). Böyle bir 2.5.2 verisi API'yle üretilmeye ÇALIŞILMADI (DENENMEYEN). A seçilirse kod: `residueOfYear`'da net eksi blokta da bloğu atmak (tek satır — mutant (iv)'ün kendisi); beklentisi değişecek testler: p2c saf 'tek eksi', p2d saf 'kısmi −30/+10'; C4 kalıcı teste girer.
Yaygın programlarda nasıl: okunmadı.

## BAŞ MİMAR KARARI GEREKİYOR
Yok. (general-ledger, apply, report, göç, ileti metinleri DEĞİŞMEDİ.)

## SONRAKİ SÜRÜME
- Eksi tutar tek biçimi ('eksi 20,00 TL' / '-20,00 TL') — görev metni gereği.
- Rastgele kanıt betiğine ikinci devir ön denetimi ve 2.5.2 verisi (v2.5.2 KOK'uyla) eklenebilir (test aracı — programı değiştirmez).

## DOĞRULANMADI
- Karar dalı dışında net eksi blok doğuran başka 2.5.2 verisi (yukarıdaki kısmi yıl aşan çift) — API'yle üretilmedi.

## DENENMEYEN
- Ekran (KDV Özeti, mahsup listesi, Devir ön izleme / Devir Raporu) — ana oturumun ekran yürüyüşüne.
- Kenarlar: Ocak mahsubu Geri Al edilmiş hâlde gelen 2.5.2 dosyası (fikstür olarak — testler Geri Al'ı kendisi yapıyor); Ocak'tan sonra Şubat da mahsuplu 2.5.2 dosyası; 01.01 / 31.12 tarihli belge API'yle (p2c'nin saf 31.12 / 01.01 testi aynen yeşil).
- C kipleri ve rastgele tohumlarda İKİNCİ devir ön denetimi (madde 2 yalnız E1 / E2'de, V1 p2c'de).
- Tam `npm test`, e2e, komşu taraması, mutabakat / güvenilirlik, kâhin karşılaştırması, hız ölçümü (ajana verilmedi).
- Devri Yenile, iki şirket, yetkisiz kullanıcı, kesinti.

## CI listesine eklenecek
Yok (yeni e2e yok; yeni birim test dosyası `test/devir-p2d-kdv-acilis-253.test.mjs` `npm test` deseniyle koşar — ci-kapi-listesi yeşil).

## Kılavuz metni önerisi
Değişiklik yok (iç ölçü düzeltmesi; kullanıcının yaptığı iş değişmedi).

## Commit listesi (claude/ajan-253-p2d)
- 157cd19ef 2.5.3 P2d: açılış artığının ölçüsü … (kod + testler + fikstürler)
- 79ad66093 Kanıt: alan testleri iki TZ, eski kod kırmızısı, mutantlar
- (rapor taslağı commit'i) 2.5.3 P2d: rapor taslağı (ANA YANIT HAZIR)
- 399e22c79 Kanıt: rastgele 30 tohum × iki TZ, C4 sondası, kaynak tarayıcılar
- (bu rapor commit'i)

## Ana oturumun yeniden koşacağı komutlar
```
git worktree add --detach <kopya> claude/ajan-253-p2d   # (yedek dalı)
TZ=UTC / TZ=Europe/Istanbul: HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test test/devir-p2d-kdv-acilis-253.test.mjs test/devir-p2c-kdv-acilis-253.test.mjs test/devir-p2b-kdv-k2-253.test.mjs
eski kod: git worktree add --detach <eski> t253-p2c; yalnız test/devir-p2d-kdv-acilis-253.test.mjs + test/fixtures/p2c-v252/{E1,E2,E3,E5}-sonrasi.sqlite.gz + v252-{E1,E2,E3,E5}.json kopyalanır → 9/17 kırmızı
rastgele: KOK=<kök> TOHUMLAR=1-30 HUKUK_LICENSE_URL=http://127.0.0.1:9 node docs/kanit/2026-12-13/p2d/rastgele.mjs   (KIP=C4: net eksi blok sondası)
fikstür: cp test/fixtures/p2c-v252/uret.mjs.txt <x>/uret.mjs; ROOT=<v2.5.2 worktree> OUT=<boş> KIP=E1|E2|E3|E5 HUKUK_LICENSE_URL=http://127.0.0.1:9 node <x>/uret.mjs
```
