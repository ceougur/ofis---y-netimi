# CARİ KÂHİNİ BAKIMI 51 — RAPOR (kb-3)

ANA YANIT HAZIR: kod e64396358 (18:36 UTC; 17:20'deki a5718b082'nin yerine geçer — öz test d62'de fazla susma buldu, düzeltildi)

## Sonuç
- S-255-33 = A modele girdi: tahsilat yazılırken yürürlükteki Dönem Kilidi faturanın gününü kapsıyorsa (eşit gün dahil), faturanın açığını aşan kısım şüpheliden düşmez. Başka normal borç yetiyorsa ondan düşer, yetmiyorsa kayıt alınmaz.
- Kilitten önce yazılmış tahsilat bozulmaz (girdinin SUS alanları dışında); silinip geri yüklenince sayılar aynı döner, düzeltmede aşan kısım büyütülemez.
- Kart geri yükleme sınırı (B) kural oldu, SUS kalktı. İkinci bakımın öbür maddeleri KARARLAR §63'e yazıldı, model değişmedi.
- 5 yeni senaryo (k51-01 … k51-05), 6 eski senaryonun elle tablosu değişti (k49-04, k49-05, k50-02 … k50-05), d62'de iki elle borcun dağılım anahtarları sustu, 8 yeni mutant (522 – 529), 519 anlam değiştirdi.
- Öz test UTC'de GEÇTİ: 24.344/24.344, çıkış 0 (commit e64396358). **Europe/Istanbul öz testi: ana oturuma bırakıldı** (koşulmadı).

## Kanıt
- Kural yorumu ve elle sayılar koddan ÖNCE: fa3ac75e6. Kod, senaryolar, mutantlar: a5718b082; öz testin bulgusu üzerine düzeltme: e64396358. Sonraki commit'ler yalnız belge ve kanıt.
- Elle tablo ↔ model (`kb-3-elle.py`), bütün /3 senaryolar: 10.660 denetim, 0 fark.
- İlk öz test (UTC, 8d289cd50) 2 kırmızıyla BAŞARISIZDI: SUS alanında cari bakiyesi de susuyordu (d62 A14, A15). Kabul edilmiş tahsilatta bakiye ve Kasa satır toplamıdır; artık yazılır, yalnız dağılım susar.
- Eski kâhinde (6d722bb0c) aynı senaryolar: 907 denetimin 117'si kırmızı (`kb-3-eski-kirmizi.txt`).
- Tabana göre fark (`kb-3-fark.txt`): 237 senaryo × 5 kural seti; yalnız 2.5.0'da 7 senaryo değişti, BEKLENMEYEN 0. Betik bu 7 senaryoyu adıyla bekliyor; d62 ilk koşuda beklenmeyen çıktı, nedeni okunduktan sonra listeye alındı.
- Öz test: kb-3-oz-utc.json; mutant satırları kb-3-mutant.txt (hepsi docs/kanit/2026-12-24/).

## Eski kâhinde durum
| Senaryo | Kırmızı | Neden |
|---|---|---|
| k49-04 / -05 | 20'şer | SA ve SD'nin 800'ü kilitliyken KABUL ediliyordu |
| k50-02 / -03 / -04 | 5'er | BJ'nin geri yüklemesi SUS'tu |
| k50-05 | 5 | XA (kilit + normal borç) SUS'tu |
| k51-01 | 22 | TE KABUL; TB, TS, TM SUS |
| k51-02 | 18 | FA ve FD'nin ilk 800'ü KABUL |
| k51-03 | 6 | kilitliyken sayı yazılıyordu (yeni SUS alanı) |
| k51-04 | 6 | VB ve VC'nin düzeltmesi RET (dilde yoktu) |
| k51-05 | 5 | BL SUS'tu (sınır brüt tutarla ölçülüyordu) |

Zaten doğruydu (eski kâhinde yeşil): k49-04 / -05 SB, SC; k51-01 TA, TN, TR; k51-03'ün k0 ve k2 kontrolleri; k51-04 VA (900 eskiden de RET'ti, ama düzeltme dilde olmadığı için — bu cari tek başına eski kâhine karşı diş değildir, dişi mutant 527).

## KULLANICIYA SORULMALI
Yok.

## BAŞ MİMAR KARARI GEREKİYOR
1. **"Kartın kalanı" (kart geri yükleme):** kartın SİLİNDİĞİ andaki Kalan'ı okundu. Brüt tutar okunsaydı, kısmen ödenmiş 600'lük kart (Kalan 300) araya para girmeden silinip geri yüklenemezdi; girdinin "arada para alınmadıysa geri gelir" sözüne aykırı. Doğrulansın.
2. **d62 A14, A15:** carinin faturası 2.900, bağsız 50 onu 2.850'ye indiriyor, sonra gelen bağlı 2.876,45 açığı 26,45 aşıyor; elle borç da var, dönem sonradan kilitleniyor. Girdinin SUS cümlesine harfiyen girdiği için elle borcun kalanı (423,55) artık yazılmıyor, bakiye yazılıyor. Buradaki "açık" bağsız paranın düştüğü açık değil de fatura tutarı − iade − kendi tahsilatları okunursa (2.900) aşma yoktur ve anahtarlar geri gelmelidir. Öneri: SUS kalsın.
3. **k50-05 XA:** ikinci bakımın "kilit + başka normal borç" SUS'u kalktı, değer yazıldı (A 300, B 0, C 400, bakiye 700, şüpheli 500). Dayanak girdinin (a3) kurgusu; girdi bu carinin adını anmıyor.

## DOĞRULANMADI
- Programla karşılaştırma (`npm run test:kahin-cari`), tam mutasyon koşusu ve tohum taraması ana oturumun; koşulmadı. `kos.mjs` açılmadı: `hareket_duzenle`nin bir TAHSİLATI düzeltip düzeltemediği bilinmiyor (k51-04).

## DENENMEYEN
- Europe/Istanbul öz testi (yukarıda): mutantların ve elle tabloların ikinci saat dilimi.
- Kilit yürürlükteyken var olan bir tahsilatın faturaya sonradan BAĞLANMASI: dilde yalnız çek / senedin bağı değişir.
- Düzeltmede açıklama değişikliği (dilde alanı yok); fazlası olmayan tahsilatın açığa kadar büyütülmesi; kilitsiz ya da kilit altında yazılmış tahsilatın düzeltilmesi (girdide yok, kâhin böyle senaryo kabul etmez).
- Şüpheliden Çıkar'dan sonra girilen geriye tarihli bağlı tahsilat (dilde tarihi yok). Yıl sonu devrinin koyduğu kilit yalnız devir eşi olarak yazıldı.

## DEĞİŞEN ANAHTARLARIN TAM LİSTESİ (eski → yeni; — = yazılmıyordu; yeni senaryolar hariç)
**k49-04, k49-05** (k = k1 ve k2; ikisinde aynı):
- `adim:t-SA:durum`, `adim:t-SD:durum` ok → ret; `k:cari:SA:bakiye`, `k:cari:SD:bakiye` 30000 → 110000; `gecikmis` SA — → 0, SD — → 60000; `k:kasa`, `k:kasaRapor:giris` 320000 → 160000.
- `{acik, gosterilen, liste:gosterilen}`: ASA 0 → 60000, BSA 30000 → 50000, ASD 30000 → 50000, BSD 0 → 60000; `k:takvim:fatura:` ASA, BSA, ASD — → yok, BSD — → 60000, in.
- Değersiz denemesinin tutarı değişti (SA 1.100,01 / 1.100; SD 500,01 / 500): `d1` ret, `d2` ok beklenir.

**k50-02 … k50-04** (BJ; üçünde aynı, gecikmiş hariç): `adim:kg-BJ:durum` — → ret; `k1:cari:BJ:gecikmis` — → 20000 / 20000 / 30000; `k1:fatura:F1BJ:{acik, kartta}` — → 30000; `k1:fatura:F2BJ:{acik, gosterilen, liste:gosterilen}` — → 20000, `kartta` — → 0, `taksitte`, `liste:taksitte` — → False;
`k1:kart:K1BJ:{kalan, odenen}` — → 30000, `taksit2:odenen` — → 10000; `k1:kart:K2BJ:var` — → False; `k1:takvim:fatura:F2BJ` — → 20000, in.
**k50-05** (XA): `adim:t1-XA:durum` — → ok; `k1:cari:XA:bakiye` — → 70000, `gecikmis` — → 20000; `{acik, gosterilen, liste:gosterilen}` F1XA — → 30000, F2XA — → 0; `k1:takvim:fatura:F2XA` — → yok, `F3XA` — → 20000, in. Senaryoya `d1-XA` (500,01 → ret, `kod` doubtful-writeoff-exceeds) ve `d2-XA` (500 → ok) eklendi.
**d62** (A14, A15): `k1:hareket:{b-a14, b-a15}:kalan` 42355 → —; `k1:{projeksiyon, takvim, vadeTakip}:hareket:{b-a14, b-a15}` 42355, in → —.

## SÜRÜCÜ İÇİN
- Yeni işlem türü ve yeni anahtar YOK. YENİ KULLANIM: `hareket_duzenle {hareket: <tahsilat adımının id'si>, tutar?, tarih?}` (k51-04: 900, 800,01, 700 ve tarih 07.01.2027). Ayrıca `hareket_sil` / `hareket_geri_yukle` faturaya bağlı tahsilatta (k51-01 TR).
- YAPIM-ASAMASI.json ve BILINEN.json'a dokunulmadı: k51-* ve değişen anahtarlar orada yok.

| Devir eşi (31.12.2026) | Şu adımdan sonra devredilir | Devirden sonraki adımlar |
|---|---|---|
| k49-04 / -05 SA, SC, SD | s-SA, s-SC, s-SD | 05.01 tahsilatları (SA, SD artık RET) |
| k50-05 XA | f3-XA | 05.01 tahsilatı |
| k51-01 TA / TB, TS, TM / TE | s-TA / b-TB, b-TS, b-TM / i-TE | TE'de şüpheliye alma (02.01); 05.01 tahsilatları |
| k51-02 FA, FD | s-FA, s-FD | t-FA, t-FD; kilidin kalkması devirde yok, u-* kurulamaz |
| k51-05 BL | k2-BL | silme, geri yükleme (11, 13.01) |

Devir eşi OLMAYAN: SB, TR, k51-03, k51-04 (05.01 tahsilatı kilitten ÖNCE yazılmış); TN (bütün belgeleri 2027).

## DERS 59 ve mutantlar
Yanlış yol tablosu KARARLAR §63'te. Ayırt ETMEYEN yerler: TB'nin bakiyesi (800, fazla nereden düşerse düşsün; yalnız şüpheli sınırı 300 ↔ 500 ayırır), BF (sınır 600 = kart 600; BL bunun için eklendi).

| Mutant | Yanlış kural | Yakalayan elle senaryo | Beklenen neden |
|---|---|---|---|
| 519 (yeni anlam) | kart geri yüklemede sınır yok | 3 | k50-02 BJ KABUL |
| 522 | kilide bakılmaz | 5 | k49-04 SA ve k51-01 TE KABUL |
| 523 | geri yüklemede o anki kilit okunur | 1 | TR geri yükleme RET |
| 524 | kilitliyken her fazla reddedilir | 2 | TB, TS ve XA RET |
| 525 / 526 | kilidin günü önemsiz / eşit gün sayılmaz | 1 / 1 | TN RET / TE KABUL |
| 527 | düzeltmede fazla büyür | 1 | VA 900 KABUL |
| 528 | sınır brüt tutarla | 1 | BL RET |
| 529 (SUS kuralı) | susulmaz | 1 | k51-03 UA, UB'nin fatura açıkları yazılır |

## Okunan dosyalar
kod-kb-3-istem.txt, kahin-2-ek.md, kb-1-girdi.md (§1.2; başlık listesinde öbür bölümlerin yalnız BAŞLIKLARI), kb-2-rapor.md, yuk-yer.sh; `test/bagimsiz/cari/` içinde KARARLAR.md (dizin, §61'in 1.2 bölümü, §62, bölüm başlıkları), model.py (gereken bölümler), oz-test.py (gereken bölümler), senaryolar/. Program kodu, program testleri, öbür kâhinler, iş listeleri OKUNMADI.
KURAL KAYMASI: (1) KARARLAR.md aranırken dizinin göstermediği bölümlerin tek tek satırları ekrana geldi; kâhinin kendi belgesi. (2) `test/bagimsiz/` klasörünün ve YAPIM-ASAMASI.json, BILINEN.json, kos.mjs dosyalarının yalnız AD ve satır sayısı listelendi, içleri açılmadı; ortak SENARYO-DILI.md'de bir sözcük arandı, sonuç çıkmadı.
(3) tools/kanit.mjs'nin kullanım satırları (3 satır) okundu. (4) Birkaç saniyelik elle karşılaştırma ve mutant denemeleri `yuk-yer.sh` dışında çalıştı. (5) Bir komutta yanlışlıkla `sed -i … /dev/null` yazıldı; sed reddetti, aygıt yerinde (`crw-rw-rw- 1, 3`) — denetlendi.
