# Cari sürücü eşlemesi (kseml) — rapor

Görev metni: `docs/devir/2.5.1-DEVAM/kseml-istem.txt`. Taban `t251-kseml-taban` = e602785d. Değişen yalnız sürücü (`test/bagimsiz/cari/kos.mjs`),
yapım aşaması listesi (`test/bagimsiz/cari/YAPIM-ASAMASI.json`), kanıt ve bu rapor. Program kodu, kâhinin modeli / öz testi / kararları / senaryoları DEĞİŞMEDİ.

## Değişen gözlenebilir davranış (önce → sonra)
- **Program / ekran: YOK.** Kullanıcının gördüğü hiçbir ekran, sayı, hız değişmedi (sunucu ve istemci farkı boş).
- **Kâhin koşucusu (CI'nin "kahin-cari" adımı):** önce d69 adımında `Error: koşucu işlemi bilmiyor: degersiz_sil` ile ÇÖKÜYORDU (d70 `supheli_sil`, d71 `mahsup`
  de aynı) → sonra 118 senaryo, 28.303 / 28.303 denetim geçti (iki saat dilimi), 498 kayıt yapım aşaması listesinde paketiyle.
- **Süzgeçli Kasa raporu okuması (sürücü hatası, tür (a)):** sürücü yıl başı → bugün Kasa raporunun girişini `totals.in`'den (BÜTÜN hareketler) okuyordu;
  ekranın "Tahsilat · <dönem>" göstergesi `period.in`. Tek yıllık senaryolarda sayı aynıydı; yıl dönümünü geçen d66 / d67 / d71'de program 12.400 ₺ okunuyordu,
  dönemin gerçek girişi 1.800 ₺ (d71). Düzeltme yalnız okuma; d66'nın 6 ve d67'nin 1 eski yapım aşaması kaydı bu yüzden kapandı (kc33 kopyasının listesinde vardı).

## 0. NASIL BOZULUR (koddan önce yazıldı — commit e44ee887)
1. Yanlış Değersiz satırı (aynı kayıtta iki satır — d69 B14; silinip yeniden yazılan — B15) → kimlik `degersiz` adımının YANITINDAN, sürücünün görmediği TEK satır.
2. Yanlış şüpheli kayıt (aynı caride iki kayıt — d70 Z1 / Z3) → kayıt ADIYLA (`ids.supheli[ad]`); cari her zaman takma adla (aynı adlı iki cari).
3. Ret başarı sayılır (ders 3) → durum yanıt kodundan; bakiye cari kartından.
4. Ret nedeni yanlış alandan / ileti metninden → `code` alanı.
5. Mahsup Et'in yönü / tutarı → `fatura` = formun açıldığı satış faturası, `karsi` = Karşı Belge; tutar kuruştan.
6. Kilitli dönemde adım → programın reddi okunur.
7. Yeniden başlatma / yedek geri yükleme → kimlikler veri tabanında kalıcı.
8. İki saat dilimi → iki TZ'de koşuldu.
9. Değersiz adımı reddedildiyse silinecek satır yok → istek gider, ret okunur; kabul edildiği hâlde kimlik okunamazsa OKUMA HATASI.

## 1. Kırmızı önce (taban, TZ=UTC; ders 38 — ileti okundu)
- d69 / d70 / d71 tek tek: üçü de çıkış 1, ileti AYNEN `Error: koşucu işlemi bilmiyor: degersiz_sil` / `… supheli_sil` / `… mahsup`.
- Tam `npm run test:kahin-cari`: d01 … d68 koştu, d69'da `Error: koşucu işlemi bilmiyor: degersiz_sil` ile çıkış 1 (`[kanit] … BAŞARISIZ (özet satırı tanınmadı)`).
- Eşlemeden sonra: sürücüde bilinmeyen adım 0 (d69–d71 koştu: 691 denetim, okuma hatası 0).

## 2. Eşleme (programın ekrandan çağrılan AYNI uçları)
| Dil adımı | Ekran | Uç (istemci) | Kimlik |
|---|---|---|---|
| `degersiz_sil {degersiz}` | Cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × ("Değersiz Alacak Satırını Sil") | `DELETE /api/workspace/accounts/:cari/doubtful/:kayıt/write-offs/:entryId` (hof-accounts.js doubtfulDelete) | `entryId`: `degersiz` adımının yanıtındaki `record.writeOffs` içinde sürücünün daha önce görmediği TEK satır |
| `supheli_sil {supheli}` | Cari kartı → Şüpheli Alacak → kaydın Sil'i ("Şüpheli Alacak Kaydını Sil") | `DELETE /api/workspace/accounts/:cari/doubtful/:kayıt` (aynı işlev) | kayıt kimliği `supheli_al` yanıtından, kayıt ADIYLA |
| `mahsup {fatura, karsi, tutar, tarih}` | Satış faturasının kartı → Mahsup Et → Karşı Belge (alış faturası), Mahsup Tutarı, Tarih | `POST /api/workspace/invoices/:satış/offsets {counterType: "invoice", counterId: :alış, amount, date, note}` (hof-invoices.js offsetForm) | fatura kimlikleri `ids.fatura` |
- **Ret nedeni (Y33-2 `adim:<id>:neden`)** — yalnız `fatura_iptal` ve `iade`: yanıtın `code` ALANINDAN (ileti metni KULLANILMADI): `doubtful-writeoff-balance` → "S-DKM2-2",
  başka kodlu ret → "kod:<kod>", kabul → "yok". Kod adı Değersiz sınırı TUR 2'nin (etiket `t251-m2t2`, ana dala girmedi) `writeOffBalanceGuard`'ından okundu. Tabandaki
  program bu reddi YAPMIYOR: iptal tabanda `ledger-integrity` (bütünlük kapısı) ile reddediliyor, iade kabul ediliyor. Tur 3 kodu değiştirirse eşleme güncellenir.
- Var olan adımların İSTEKLERİ aynı: `degersiz` yalnız yanıttan kimlik okur (okuma hatası yalnız `degersiz_sil` isterse); `fatura_iptal` / `iade` yalnız `neden` anahtarı ekler.
- Mahsup Et programda TEK mahsup fişidir (kâhinde iki para dışı bağ); yönün etkisi: mutant 3 (ters yön) sonucu değiştirmedi — açık iki faturada program simetrik (eşdeğer mutant).

## 3. Kâhin ↔ program — farkların sınıfı
Doğrulama yöntemi (ders 6): d69'u Değersiz sınırı tur 2 kodunda (`git archive t251-m2t2`), d66 / d71'i kilit paketi tur 1 kodunda (`t251-kilit-tur1`), d71'in kilitsiz
varyantını (yalnız `donem_kilitle` adımları çıkarıldı; kopyada, commit'lenmedi) tabanda ve v2.5.0'da koştum (sürücü + kâhin bu ağaçtan, `KAHIN_PROGRAM_KOKU`).

| Senaryo / cari | Kayıt | Sınıf | Dayanak (yeniden üretim) |
|---|---|---|---|
| d69 (B1, B2, B5, B6, B7, B14, B15) | 26 | (b) Değersiz sınırı tur 2 (S-DKM2-2 = A) | `t251-m2t2` kodunda d69 **292 / 292** (iki fark türü: iptal tabanda `ledger-integrity` reddi, iade tabanda kabul; B5'te Değersiz 523,55 ile iptal sonrası bakiye tam 0 — tabanda bütünlük kapısı reddediyor, tur 2 kabul ediyor) |
| d63, d64, d65, d68, d38 M14, d40 Q8, d66'nın Ödeme Hatırlatma kayıtları | 353 | (b) Ödeme Hatırlatma tek kod turu = etiket "Ç5-C" (S-C5C-1…, SK-56/57/58, SK-59 = A, S260 = A yeni kart sınırı küçük turu) | kc32 / kc33 raporlarının beklediği aile (baş mimar 27.11 20:57: "hepsi Ödeme Hatırlatma / kilit paketi") |
| d66'nın öbür kayıtları (madde 28 + S-T4-1) | 68 | (b) Kilit paketi | `t251-kilit-tur1` kodunda bu kayıtların çoğu kapanıyor (110'u liste, 33 değişen); kalan T / A carisi aşağıda |
| d71 SK (S255 + kilit) | 22 | (b) Kilit paketi | kilitsiz varyantta fark YOK; `t251-kilit-tur1` kodunda aynı fark (tur 1 kapatmıyor) |
| d71 M (Mahsup Et MF1 ↔ MA) | 20 | (c) → KULLANICIYA SORULMALI (aşağıda) | kilitsiz varyantta, kilit tur 1'de ve v2.5.0'da AYNI: Mahsup Et 409 "Mahsup tutarı faturanın açık tutarını (0,00 TL) aşamaz." |
| d71 IK (S234 iade + kart) | 6 | (c) → etiket "Ç7b" (üretici kendisi verdi; §36 Y24-) — BAŞ MİMAR KARARI GEREKİYOR | kilitsiz varyantta ve v2.5.0'da AYNI: kart 900, karta bağsız 300 tahsilat, 300 iade → program kart Toplam 300 / Ödenen 0 / Kalan 300; kâhin Toplam 600 / Ödenen 300 / Kalan 300 (Kalan aynı, gösterim farklı) |
| d72 xta (SK-63) | 3 | (b) cari kâhini bakımı 34 (SK-63 = C → kâhin SUSACAK; program değişmez) | BAŞ MİMAR KARARI 28.11 02:17 |
| d70 | 0 | — | 42 / 42 |
| (a) sürücü hatası | — | Kasa raporu `totals` → `period` (yukarıda) — DÜZELTİLDİ | d66 / d67 / d71 |

**Ek gözlem (kilit paketi için, düzeltme yok):** `t251-kilit-tur1` kodunda d66 T carisi k1'de (kilitli) kâhinle aynı, ama k2'de (kilit kaldırıldıktan sonra) program
kilitli değeri koruyor: T gecikmiş 28.000 kuruş (kâhin 40.800), TF2 açık 28.000 (kâhin 40.800), elle Borç `tb` Kalan 124.540 (kâhin 111.740), `ab` Kalan 60.000 (kâhin 40.000).
Kâhin Y33-5 / madde 28: "Kilit kalkınca madde 24". Kilit paketi tur 2'nin ve dar kontrolünün girdisi (kanıt `kseml-kilit1-d66.log`).

## 4. Yapım aşaması listesi
- `node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz --mutasyonsuz` (TZ=UTC): **ESKİ (taban, 0 kayıt) → YENİ 498 — yeni 498, kapanan 0, değeri değişen 0** (`kseml-yapim-yaz-utc.log`,
  üretilen ham liste `kseml-yapim-uretilen.json`). kc33 kopyasının listesiyle (483) karşılaştırma: d62'nin 52'si yok (Değersiz sınırı tur 1 tabanda), d66 Kasa raporunun 6 ve
  d67'nin 1 kaydı yok (sürücü okuma düzeltmesi), ortak kayıtlarda değeri değişen 0; yeni olanlar yalnız d69 (26) ve d71 (48).
- Paket ayrımı (`kseml-arac/etiketle.py`, `kseml-etiketle.log`): **Ç5-C 353, Ç7b 6**; etiketi sürücüde OLMAYAN 139 kayıt `AYRIŞTIRILMADI` + `not: ÖNERİLEN PAKET: …`
  (Kilit paketi 90, Değersiz sınırı tur 2 26, Mahsup Et sınırı (soru) 20, Cari kâhini 34 3). Üreticinin yanlış otomatik etiketi "Ç5-B tur 2" (kural metninde S92 / S93
  geçtiği için) 18 kayıtta düzeltildi (d64 → Ç5-C, d66 / d71 → önerilen paket).
- Liste yazıldıktan sonra `npm run test:kahin-cari`: **TZ=UTC 28.303 / 28.303 geçti, TZ=Europe/Istanbul 28.303 / 28.303 geçti** (listede olmayan fark 0, okuma hatası 0,
  yakalanmayan mutasyon 0, 498 yapım aşaması ayrı; 12 atlanan senaryo — 2.4.5 kararıyla geçersiz, eskisi gibi). CI'nin komutu aynen (`node tools/kanit.mjs kos kahin-cari npm run test:kahin-cari`, ci.yml okundu, değiştirilmedi): `[kanit] kahin-cari: GEÇTİ · çıkış 0 · 28303/28303` (`kseml-ci-komut.log`).

## 5. Diş (sürücü mutantları — geçici kopya `test/bagimsiz/cari/kos-mut-<n>.mjs`, koşudan sonra silindi; liste yazılmışken; `kseml-arac/mutant-uret.py`, `kseml-mut.log`)
| # | Mutant | Taban (d69–d71, liste) | Tur 2 kodu (d69, boş liste) | Sonuç |
|---|---|---|---|---|
| 1 | `degersiz_sil` hiçbir şey yapmaz | 17 kırmızı | 21 kırmızı | YAKALANDI |
| 2 | `supheli_sil` reddi başarı sayılır | 0 | 0 | YAKALANMADI — kâhin `supheli_sil`'de SUSUYOR (Y33-3 iki dünya; z1sil programda 409 `doubtful-delete-conflict`, kâhin durumu yazmıyor) — tasarım gereği |
| 3 | `mahsup` yönü ters | 0 | 0 | YAKALANMADI — eşdeğer (program tek fiş, açık iki faturada simetrik; MF1 ↔ MA iki yönde de 409) |
| 4 | `mahsup` tek bağın yarısı (tutar / 2) | 18 kırmızı | (d69'da mahsup yok) | YAKALANDI |
| 5 | `degersiz_sil` kaydın İLK satırını siler | 5 kırmızı | 5 kırmızı | YAKALANDI (B14) |
| 6 | ret nedeni her retde "S-DKM2-2" | 5 kırmızı | 0 (eşdeğer: tur 2'de bütün retler S-DKM2-2) | YAKALANDI |
| 7 | `supheli_sil` carinin İLK kaydını siler | 0 | 0 | YAKALANMADI — d70 yalnız carinin ilk kaydını siliyor (Z1S2 / Z3S2 ilk kayıt) → eşdeğer; kâhine GİRDİ: ikinci kaydı silen senaryo |
Dayanak: doğru sürücü + tur 2 kodu + boş liste → d69 292 / 292 (`kseml-mut0-m2t2-d69`).

## 6. Komşular
- Kâhinin öz testi (`python3 -I test/bagimsiz/cari/oz-test.py`, yalnız koşuldu): **UTC 16.804 / 16.804, Europe/Istanbul 16.804 / 16.804**.
- Sürücünün değişen okuması (Kasa raporu) bütün senaryolarda koşuldu (tam koşu iki TZ yeşil). `git grep`: `kos.mjs`'i çağıran tek yol `npm run test:kahin-cari` (ci.yml
  adımı) ve kâhinin kendi araçları; Kasa raporu ucuna dokunulmadı.

## 7. Kabul
- **A** tabanda d69–d71 bilinmeyen adım nedeniyle kırmızı (ileti §1); eşlemeden sonra bilinmeyen adım 0 — SAĞLANDI.
- **B** kâhin-cari iki TZ yeşil, listede olmayan fark 0 — SAĞLANDI; "her liste kaydı paketli" — 359 / 498 sürücüdeki etiketle, **139 kayıt etiket yokluğu yüzünden
  `AYRIŞTIRILMADI` + önerilen paket** (BAŞ MİMAR KARARI GEREKİYOR 1). CI komutu aynen: GEÇTİ 28.303 / 28.303.
- **C** mutantlar: zorunlu üç sınıftan `degersiz_sil` yok (1) ve tutar (4) yakalandı; `supheli_sil` ret → başarı (2) ve yön ters (3) YAKALANMADI (nedenleri §5).
- **D** `git diff t251-kseml-taban -- server client` BOŞ. **E** `git diff t251-kseml-taban -- test/bagimsiz/cari ':!…kos.mjs' ':!…YAPIM-ASAMASI.json'` BOŞ.
- **F** öz test iki TZ yeşil.

## KULLANICIYA SORULMALI
**Mahsup Et sınırı (d71 M; para / kapama — ders 43; UÇ DURUM):** bağsız bir tahsilatın (S1 sırasıyla) kapattığı satış faturasına sonradan Mahsup Et yapılabilir mi?
Örnek (d71 M, kilitsiz de aynı): MF1 satış 10.000 (01.11) · 20.11 bağsız tahsilat 10.000 (MF1'i kapatır) · 05.12 elle Borç 10.000 (vade 31.03.2027) · 05.01 MF3 satış 10.000 ·
06.01 MA alış 10.000 · 10.01 MF1 ↔ MA Mahsup Et 10.000.
- **A:** program bugünkü gibi — Mahsup Et yalnız faturanın bağsız tahsilatlardan SONRA kalan açığına (MF1 açık 0 → 409 "açık tutarını (0,00 TL) aşamaz"; Mahsup Et düğmesi
  açık > 0 faturada). Sayılar: MA açık 10.000, MF3 açık 10.000, elle Borç Kalan 10.000 (k2), cari bakiyesi aynı. Kâhin bu sınıfta SUSAR ya da senaryo açık faturaya kurulur
  (kâhin bakımı 34).
- **B:** Mahsup Et faturaya bağlı tahsilat gibi "bağlar önce" — bağsız tahsilat MF1'den çıkar, sıradaki borca (elle Borç / MF3) kayar (kâhinin bugünkü beklentisi).
  Sayılar: MF1 mahsupla kapanır, MA açık 0, MF3 açık 0 (k1), elle Borç Kalan 0, bakiye ve Kasa aynı. Program kodu değişir (Mahsup sınırı + aday listesi) — kilit paketi ya da ayrı tur.
- **C:** uç durum böyle kalsın (BİLİNEN SINIR) — program A, kâhin SUSAR, teslim notuna.
- **Öneri: A** — fatura tahsilatla kapanmışsa karşılıklı kapamaya konu "açık" yoktur; Mahsup Et formu da yalnız açık karşı belgeleri listeliyor (program 2.0.17'den beri
  böyle; v2.5.0'da da aynı — `kseml-v71-v250.log`). Yaygın programlarda nasıl yapıldığı belgeden okunmadı (REFERANS PROGRAMLAR kuralı — hafızadan yazılmadı).
  Not: d71 M, EK-2B madde 28 F1 / F2 / F3 örneğinin "bağ = Mahsup Et" kurulumu; A seçilirse kilit sınırının bu kolu kâhinde başka bir bağla (faturaya bağlı tahsilat) kurulmalı.

## BAŞ MİMAR KARARI GEREKİYOR
1. **Yapım aşaması paket etiketleri:** sürücünün `YAPIM_PAKETLER` listesinde "Kilit paketi", "Değersiz sınırı tur 2", "Cari kâhini 34" (ve soru yanıtına kadar
   "Mahsup Et sınırı (soru)") YOK; dosya sınırım yüzünden eklemedim → 139 kayıt `AYRIŞTIRILMADI` + `not: ÖNERİLEN PAKET`. Öneri: tek satırlık ek
   (`const YAPIM_PAKETLER = [..., "Kilit paketi", "Değersiz sınırı tur 2", "Cari kâhini 34", "Mahsup Et sınırı (soru)", "AYRIŞTIRILMADI"]`), sonra
   `python3 -I docs/kanit/2026-11-28/kseml-arac/etiketle.py test/bagimsiz/cari/YAPIM-ASAMASI.json --yeni-etiketler` (değerlere dokunmaz) ve kâhin-cari iki TZ.
2. **d71 IK (S234 iade + karta bağsız tahsilat payı):** üretici "Ç7b" etiketi verdi (kural metni §36 Y24-); Ç7b 2.5.0'da kapandı, bu yol (kartı küçülten iadeden ÖNCE karta
   bağsız tahsilat payı) v2.5.0'da da aynı farkı veriyor. PROGRAM BULGUSU olabilir (kâhin: 2B-S3 = A "vadesi en önce gelen AÇIK taksitten" → ödenmiş 1. taksit kalır, Toplam
   600 / Ödenen 300; program: Toplam 300 / Ödenen 0, ödenmiş taksit de düşüyor; Kalan iki tarafta 300). Hangi tura (Ç5-C'nin kart turu / kilit / ayrı) ve sorulup sorulmayacağı.
3. **Üreticinin otomatik etiketi:** `--yapim-asamasi-yaz` kural metninde S9x görünce "Ç5-B tur 2" yazıyor ve yeniden üretimde elle etiketin ÜZERİNE yazıyor (otomatik etiket
   elle etiketi yener); `AYRIŞTIRILMADI` kayıtlarının `not`u da yeniden üretimde kaybolur. Bu yüzden her yeniden üretimden sonra `etiketle.py` yeniden koşulmalı (SONRAKİ SÜRÜME: üretici).
4. **Kasa raporu okuması (`totals` → `period`)** dosya sınırımın parantezinin dışında (üç adım değil, kontrol okuması) ama görev metni §3 (a) "sürücü hatası → düzelt"
   dediği için düzelttim — değerlendirin.

## SONRAKİ SÜRÜME (20.11 kuralı)
- Üreticinin otomatik paket etiketi önceliği ve `not` korunması (madde 3 yukarıda); dosya adlarındaki 'sus', G3 sayacı (kâhin raporundan).
- Kâhine girdi: `supheli_sil` ile carinin İKİNCİ kaydını silen senaryo (mutant 7 eşdeğer kaldı); Mahsup Et'in alış faturasının kartından açılması (mutant 3 eşdeğer — program simetrik).

## DOĞRULANMADI
- d69'un tur 2 kodundaki 292 / 292'si yalnız TZ=UTC'de koşuldu (taban iki TZ'de koşuldu).
- Ret kodunun ("doubtful-writeoff-balance") Değersiz sınırı tur 3'te değişip değişmediği (tur 3 kodu görülmedi).

## DENENMEYEN
- Windows (sürücü dosyaya dokunmuyor; CI'de ana oturum okur). Tam `npm test` (görev gereği ana oturum). Ekran yürüyüşü (program değişmedi).
- `degersiz_sil` / `supheli_sil` / `mahsup` adımlarının sunucu yeniden başlatma / yedek geri yükleme ile birlikte koşulduğu senaryo yok (kâhinin senaryolarında yok; kimlikler veri tabanında kalıcı olduğundan eşleme yeniden kurulmuyor).
- d71'in kilit tur 2 kodunda koşusu (tur 2 sürüyor).

## CI listesine eklenecek
- Yok (yeni ekran senaryosu açılmadı; kâhin-cari adımı zaten CI'de).

## Kılavuz metni önerisi
- Yok (kullanıcıya görünen davranış değişmedi).

## Kanıt
`docs/kanit/2026-11-28/kseml-*` (günlükler: kirmizi, eslemeli-utc, m2t2-d69, kilit1-d66, kilit1-d71, v71, v71-v250, tam, mut, ci-komut, yapim-yaz-utc, etiketle; `kseml-kanit-arac/` = tools/kanit.mjs özetleri; `kseml-arac/` = betikler, kilitsiz varyant senaryosu, etiketle.py, mutant-uret.py).

## Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç> && git log --oneline t251-kseml-taban..HEAD
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC npm run test:kahin-cari            # 28.303 / 28.303, 498 yapım aşaması
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul npm run test:kahin-cari
TZ=UTC python3 -I test/bagimsiz/cari/oz-test.py ; TZ=Europe/Istanbul python3 -I test/bagimsiz/cari/oz-test.py   # 16.804 / 16.804
# kırmızı önce (taban kopyası): node test/bagimsiz/cari/kos.mjs test/bagimsiz/cari/senaryolar/d69-c5c-dkm2-2-degersiz-iptal-iade.json --mutasyonsuz  → "koşucu işlemi bilmiyor: degersiz_sil"
# tur 2 kodu: git archive t251-m2t2 server test/helpers.mjs test/fixtures package.json | tar -x -C <kopya>; KAHIN_PROGRAM_KOKU=<kopya> KAHIN_YAPIM_ASAMASI=<boş liste> node test/bagimsiz/cari/kos.mjs …/d69-….json --mutasyonsuz → 292 / 292
# mutantlar: python3 -I docs/kanit/2026-11-28/kseml-arac/mutant-uret.py test/bagimsiz/cari/kos.mjs <klasör>  (kopyayı test/bagimsiz/cari/ altına koyup d69–d71 ile koşun, sonra silin)
```
