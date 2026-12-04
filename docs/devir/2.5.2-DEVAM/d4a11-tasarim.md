# 2.5.2 D4a TUR 11 — tasarım notu (İş 0)

Taban `t252-d4a11-taban` = 7bb56d471. Yeniden üretimler TABANDA (seyrek kopya `/dev/shm/d4a11-eski`), iki TZ. Betikler not defterinde
`scratchpad/d4a11/betik/` (kanıta kopyalanır). SIRA NOTU: İş R / T / K bu notun (g) bölümünden ÖNCE kodlandı (adcd0ccc9, ccc3c67f7, 579b58b3a) — (g)'nin
yeniden üretimi kodla aynı turda, taban kopyasında yapıldı ve aşağıda yazılı; (b), (c), (d) ilgili işin kodundan ÖNCE bu nota eklenir (her biri ayrı commit).

## (g) İŞ R — Rapor Merkezi gerilemesi (ORTA-A), TABANDA

Senaryo: `test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs` (prob-canli.mjs'in T1 / T2'sinin kalıcı hâli; kanıt `d4a11-r-eski-*`, `d4a11-r-yeni-*`).

| adım | taban UTC | taban İstanbul | bu tur (iki TZ) |
|---|---|---|---|
| N0 ağ hatasız para olayı | yenilendi (istek 1), kutu korunur, 105,00 | aynı | aynı (canlı yenileme KALDI) |
| T1 düşen ön izleme + para olayı | kutu 2026-10-25 → 2026-12-04 (bugünün ayı), odak BODY, kurulum 2, istek 1, 'Sunucuya ulaşılamadı' silindi | aynı | kutu korunur, odak Bitiş, kurulum 0, istek 0, yazı kalır |
| (b)/(c) bağlanışta eşitleme + planlı yenileme | kutu 2026-12-04, odak BODY, kurulum 2, istek 1 | aynı | kutu korunur, kurulum 0, istek 0, eşitleme 1 |
| Ön İzle | istek from=2026-12-04 (yazılan dönem kayboldu) | aynı | istek from=2026-10-25, toplam 116,00 |
| T2 Cari Ekstre, 'Al' yazılı, 3 para olayı | arama kutusu '', odak BODY, kurulum 3 | aynı | 'Al' kalır, odak aramada, kurulum 0, öneri listesi açık |
| R kalıcı 500 | 6 istek / 5 bildirim (UTC), 4 / 4 (İstanbul) — zamanlamaya bağlı | | 0 istek, 0 bildirim |

KÖK NEDEN (koddan, tabanda `client/assets/hof-report-center.js`): satır 581 `center.failed = false;` ve satır 592 `center.failed = !(error?.status > 0 && error.status < 500);`
(BKT-3) düşen ön izlemeyi işaretler; satır 665'teki yenileyici koşulu `(center.preview || center.failed)` olduğu için ön izleme YOKKEN de `run({ quiet: true })` çalışır →
`run` ana alanı yeniden kurar (form varsayılan döneme döner, odak düşer); kalıcı 5xx'te her para olayında yeni istek + bildirim. BM-DKBKT3-2 (1)(2)'nin sayılarıyla aynı yön
(istek / kurulum sayıları zamanlamaya bağlı: R'de 6/5 ↔ 4/4).

NASIL BOZULUR (R): ağ hatası / kalıcı 5xx / zaman aşımı × para olayı / bağlanışta eşitleme / planlı yenileme × cari isteyen (Cari Ekstre) ve istemeyen rapor; rapor değişince;
Ön İzle'ye yeniden basma; ön izleme varken para olayı (canlı yenileme KALMALI — N0); iki sekme (ortak katman; dokunulmadı — DENENMEYEN).

## (a) B4 — Alacak Yaşlandırma devirli ↔ devirsiz, TABANDA

Örnek (BM-D4A9-5 (2), `e9b-yaslandirma.mjs`) ve sınıf denemesi (`b4-sinif.mjs`; dokuz cari, NOW 05.01.2027, K 31.12.2026; kanıt `d4a11-b4-sinif-taban-*`).
Devrin yazdığı cari satırları (veri tabanından; `account_entries`, `devir_run` dolu, `source` '', tarih HEP 01.01.2027):

| satır | kimlik kalıbı | `due_date` | `devir_role` |
|---|---|---|---|
| Borç Toplamı / Alacak Toplamı (yalnız 'Borç ve Alacakları Aktar') | `devir-2026-cari-<cari>-borc-toplami` / `-alacak-toplami` | '' | '' |
| Devir Bakiyesi (yalnız 'Sadece Bakiyeyi Aktar', net ≠ 0) | `devir-2026-cari-<cari>-devir-bakiyesi` | '' | '' |
| açık kalem | `devir-2026-kalem-<TYK anahtarı>` | kalemin asıl vadesi; vadesizde belge günü (plan.mjs `vade: item.vade \|\| item.date`) — boş OLMAZ | 'odeme' ya da '' |

DAĞITIM SIRASI (koddan): `server/lib/receivable-aging.mjs` `reconcileReceivables`, satır 35–36: faturasız borç hareketleri
`ORDER BY (CASE WHEN devir_run <> '' AND due_date <> '' THEN due_date ELSE date END) DESC, created_at DESC, rowid DESC`; satır 58–63 kalan bakiye bu sırayla EN YENİDEN
geriye dağıtılır, her parça kendi tarihiyle yaşlanır. Devir toplam satırlarının vadesi boş → tarihi 01.01.2027 (en yeni) → kalanı açık kalemlerden ÖNCE üstlenir ve 1–30 güne düşer.

| sınıf (cari) | seçenek | devirsiz dilimler | taban devirli | neden |
|---|---|---|---|---|
| S2 kısmen ödenmiş fatura (10.000, vade 30.11, 4.000 + Ocak 1.000 tahsil) | Borç ve Alacakları Aktar | 31–60: 5.000 | 1–30: 4.000, 31–60: 1.000 | Borç Toplamı 4.000 (01.01) önce |
| S2 | Sadece Bakiyeyi Aktar | 31–60: 5.000 | AYNI | net 0 → Devir Bakiyesi yok |
| S4 açılış borcu (2.500 / 01.08, 500 tahsil) | Borç ve Alacakları Aktar | 90+: 2.000 | 1–30: 500, 90+: 1.500 | Borç Toplamı 500 önce |
| S8 evraklı (fatura 1.200 vade 10.12, çek 800 portföyde) | Borç ve Alacakları Aktar | 1–30: 400, gecikme 26 | 1–30: 400, gecikme **4** | dilim aynı, Vade Gecikme Borç Toplamı'nın 01.01'inden |
| S9 fatura 2.000 (vade 25.11) + Borç Yaz 900 (15.12), 600 tahsil | Borç ve Alacakları Aktar | 1–30: 900, 31–60: 1.400 | 1–30: 1.500, 31–60: 800 | Borç Toplamı 600 önce |
| S5 Borç Yaz 1.800 (01.10) + Borç Yaz 700 (28.12, **Vade 10.02.2027**), 300 + Ocak 100 tahsil | iki seçenek | 1–30: 700, 90+: 1.400 | gelmemiş 700 (+ Borç ve Alacakları Aktar'da 1–30: 300) | AYRI KÖK: devirsiz faturasız hareketi HAREKET tarihiyle yaşlandırır, devir kalemi `due_date` = Borç Yaz'ın vadesi |
| S1 tam açık fatura, S3 iki açık fatura, S7 kartlı, S6 alacaklı | iki seçenek | — | AYNI | toplam satırı yok ya da kalan 0 |

'Faturasız' sütunu (B5 kökü — D4c TUR 2 / D5) devirlide her açık kalemi sayar (devirsiz 0) — bu turda DOKUNULMAZ; karşılaştırma bu sütun dışında.

TASARIM (İş 1): yalnız `receivable-aging.mjs`'in dağıtım SIRASI — devrin VADESİZ satırları (Borç Toplamı / Alacak Toplamı / Devir Bakiyesi: `devir_run <> '' AND due_date = ''`)
yıl içinde kapanmış hareketlerin özetidir; kalan önce gerçek hareketlere ve açık kalemlere (asıl vadeleriyle), en SON bunlara dağıtılır. Sıra anahtarı
`CASE WHEN devir_run <> '' AND due_date = '' THEN 1 ELSE 0 END, <yaş tarihi> DESC`. Devirsiz dosyada (devir_run hep '') ilk anahtar her satırda 0 → sıra ve çıktı bayt bayt aynı.
Satırların tarihi, tutarı, açıklaması, bakiye, cari ekstresi DEĞİŞMEZ (DUR koşulu dışı). S5'in kökü (faturasız açık kalemin asıl HAREKET günü yeni yıl dosyasında yok — yalnız açıklama
metninde) bu sıra değişikliğiyle kapanmaz: 'BAŞ MİMAR KARARI GEREKİYOR' (rapor) — vadesiz Borç Yaz / açılış (vade = belge günü) bu düzeltmeyle devirsizle aynı.

NASIL BOZULUR (B4): iki devir seçeneği; vade K'den önce / K günü / K'den sonra; kısmen ödenmiş fatura; aynı carinin iki açık faturası; faturasız açık borç (açılış, borç dekontu;
vadeli ve vadesiz); alacaklı (karşı yönlü) cari; kartlı / evraklı cari; Devri Geri Al → yeniden devir; v2.5.1'den gelen veri; gece yarısı İstanbul ↔ UTC; ay / yıl sonu;
Nakit Akış Projeksiyonu (overview.mjs, `skip` ile aynı işlev).

## (e) NASIL BOZULUR — öbür işler

'Sırayla Mahsup Et': iki kez basma; iki kullanıcı aynı anda; yarıda engel (kapanmış dönem, sonraki ay zaten mahsuplu, ay bitmemiş); mahsupsuz ay yokken; yalnız önceki
yılların mahsupsuz ayı varken; devredilen yılın 12 ayı; mahsuptan sonra o aya KDV'li kayıt (bugünkü uyarı); yetkisiz kullanıcı; devirli dosyada (geçen yıl arşivde) düğme.
X: TUR 9 tasarımı X.4 AYNEN. B6: iki banka, çek alt hesapları, devirsiz dosya.

## (f) DERS 59 — kalıcı kabul testleri

| test | beklenen sayı | ayırt ettiği yanlış yollar | ayırt edemediği |
|---|---|---|---|
| uzman testi ikinci veri (vade 30.11.2026, iki seçenek) | 31–60 gün 5.000,00, Vade Gecikme 36 | toplam satırı kalanı önce alırsa → 1–30: 4.000; açık kalem vade yerine devir gününü (01.01) alırsa → 1–30: 5.000 / gecikme 4; vade yerine belge gününü (10.11) alırsa → 31–60 yine 5.000 ama gecikme 56 (gecikme ayrıca denetlenir) | — |
| B4 sınıf tablosu (dokuz cari × iki seçenek × iki TZ) | her carinin bütün sütunları ('Faturasız' hariç) devirli = devirsiz | yukarıdakiler + S8'de dilim aynı kalsa da Vade Gecikme (26 ↔ 4) toplam satırının tarihini yakalar; S9 kısmi Borç Yaz + fatura karışımı dağıtım sırasını | S5 (vadeli Borç Yaz) BAŞ MİMAR KARARI'na kadar 'bilinen fark' olarak yazılır |
| Rapor Merkezi e2e (T1 / T2 / R) | kutu 2026-10-25, istek 0, kurulum 0, bildirim 0 | yenileyici düşen ön izlemede çalışırsa → kutu bugünün ayına döner, istek ≥ 1; ön izleme varken yenilemezse → N0'da istek 0 / tutar 100,00 | iki sekme |
| harf büyüklüğü tarayıcısı | çakışmalı ağaçta iki çift, sentetikte klasör çifti | yalnız tam yol karşılaştıran (klasör çiftini kaçırır); farklı klasördeki aynı adı çakışma sayan | — |
