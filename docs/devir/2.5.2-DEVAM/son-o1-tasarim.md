# son-o1 — tasarım notu (O-1; S-DKSON-1 = A) — 11.12.2026

Taban `t252-b2` = 04fa11d18. Ölçüm betikleri ve ham çıktılar `docs/kanit/2026-12-11/son-o1-is0/` (iki TZ; kimlikler dışında birebir aynı).

## İş 0 (a) — dar kontrolün betiğiyle yeniden üretim (tabanda, iki TZ AYNI)
`d-kdv-azalan.mjs` (334fcc19f'den AYNEN): ön izleme durdurur `[]` (uyarır yeniden-baslatma, erken-devir) → devir TAMAM; `vat_openings` 191 / 2026-12 −60,00, 360 −240,00;
DEVİRSİZ eş: Ocak mahsubu İndirilecek −60 → ödenecek 100,00; Şubat sonu 191 = 0, 360 = −340. DEVİRLİ: Ocak ödenecek 40,00; 191 = −60,00 (alacak, kapanmaz), 360 = −280.
'kurus' kolu durdurur (`kdv-mahsup-sonrasi-degisti`). Dar kontrolün sayılarıyla BİREBİR.

## İş 0 (b)–(e) — tablo (taban; `is0-olcum.mjs`; iki TZ aynı)
Ortak veri: Kasım satış 1.000 + 200 ve mahsup; Aralık satış 500 + 100, alış 300 + 60 ve mahsup; değişiklik bundan sonra (ya da satırda yazılı yerde). Devirsiz eş = aynı veri + Dönem Kilidi 31.12; yeni yılda Ocak satış 200 + 40 ve Ocak mahsubu (05.02.2027).

| Senaryo | Devir durdu mu (kod) | Ocak ödenecek devirli / devirsiz | 191 / 360 (Şubat sonu) devirli / devirsiz | KDV açılışı (vat_openings) |
|---|---|---|---|---|
| (b) Hesaplanan artışı (28.12 satış 100 + 20) | DURDU (kdv-mahsup-sonrasi-degisti, "20,00 TL arttı") | — / 40 | — / 191 0, 360 −280 | — |
| (b) Hesaplanan azalışı (Aralık satışı iptal) | DURDU (aynı kod, "100,00 TL azaldı") | — / 40 | — / 191 0, 360 −280 | — |
| (b) İndirilecek artışı (28.12 alış 100 + 20) | DURDU (aynı kod, "20,00 TL arttı") | — / 40 | — / 191 20, 360 −280 | — |
| (b) İndirilecek AZALIŞI (Aralık alışı iptal) — O-1 | DURMADI | 40 / 100 | 191 −60, 360 −280 / 191 0, 360 −340 | 191 2026-12 −60; 360 −240 |
| (c) karşılanmış azalış (Kasım alışı 200 + 40, Kasım mahsubundan sonra Aralık mahsubundan önce iptal) | DURMADI | 40 / 40 | 191 0, 360 −280 / aynı | 191 2026-11 −40, 2026-12 +40; 360 −240 |
| (c2) Kasım alışı Kasım mahsubundan sonra iptal, Aralık mahsupsuz | DURDU yalnız kdv-mahsup-yapilmamis (Aralık İndirilecek 20,00 = 60 − 40) | — / 80 | — | — |
| (d) önceki yıl kaynağı, K yılı mahsupları SONRA (2025-12 satış 100 + 20, alış 50 + 10, mahsup; 2026 Kasım / Aralık mahsuplu; SONRA 2025 alışı iptal) | DURMADI, UYARMADI | 40 / 50 | 191 −10, 360 −290 / 191 0, 360 −300 | 191 2025-12 −10; 360 −250 |
| (d) önceki yıl yalnız (aynı 2025 verisi; 2026'da KDV yok) | DURMADI, UYARMADI | 40 / 50 | 191 −10, 360 −50 / 191 0, 360 −60 | 191 2025-12 −10; 360 −10 |
| (e) devirden ÖNCE Ocak mahsubu yapılmış (azalış Ocak mahsubunda düşüldü; devir 05.02.2027) | DURMADI | 100 / 100 | 191 0, 360 −340 / aynı | 191 2026-12 −60; 360 −240 (Ocak mahsubu yeni yıla geçti, İndirilecek −60) |

Okuma: dört yönün üçü tabanda durduruyor; eksik kol yalnız İndirilecek AZALIŞI (O-1). (c) ve (e)'de devirli = devirsiz — durdurulmamalı. (d)'nin iki satırında da devirli ≠ devirsiz (10,00 TL; 191 kapanmaz) — tabanda ne durdurma ne uyarı.

## Ölçü (netleştirme 1, 2, 4 — uygulanacak)
δ(m) = ayın bugünkü İndirilecek KDV'si − etkin mahsup fişindeki İndirilecek (S4'ün `carriedBefore` toplamının terimi). Etkin mahsuplar ay sırasıyla yapıldığından Σ δ, sonraki mahsuba
düşecek birikmiş farktır (S4: yalnız eksi kısmı taşınır).
- KARŞILANMAMIŞ AZALIŞ P = min(0, Σ_{etkin, ay sonu ≤ K} δ(m) + Σ_{etkin, ay sonu > K} max(0, δ(m))). K'den sonraki etkin mahsubun (devirden önce yapılmış Ocak mahsubu — (e)) artı farkı
  azalışın orada düşüldüğünü gösterir → karşılanmış sayılır; K'den sonraki ayın KENDİ azalışı yeni yılın işidir (devirli dosyada da aynı) → sayılmaz.
- L = ay sonu ≤ K olan SON etkin mahsup. P < 0 ve L ile K arasında KDV hareketi olup mahsubu yapılmamış ay YOKSA → L ayı için satır (İndirilecek: fişteki → L yeniden mahsup edilse yazılacak
  `bugünkü İ(L) + min(0, Σ_{m<L} δ)`; fark = P). L zaten (Hesaplanan değişimi / İndirilecek artışı) satırdaysa ikinci satır açılmaz. L ile K arasında mahsupsuz ay varsa azalış o mahsupta
  düşülür ve o ay zaten 'kdv-mahsup-yapilmamis' ile durdurur → bu ölçü durdurmaz ((c2)).
- Neden L? Adımlar (L'den sonraki mahsupları geri al → L'yi Geri Al → L'yi yeniden mahsup et) L'nin fişine birikmiş azalışı düşürür; sonra Σ δ ≥ 0 → P = 0. Azalışın kaynağı birden çok ay olsa da
  ((d) testi: Kasım ve Aralık alışları iptal) tek yeniden mahsup yeter, tutar toplamdır.
- SINIF (netleştirme 2): satırın yılı = L'nin yılı (preflight'ın bugünkü K-yılı süzgeci AYNEN): L devredilen yıldaysa DURDURUR, önceki yıldaysa UYARIR ('onceki-yil-kdv-mahsup-sonrasi').
  KAYNAK ayını kesin ayırmak mümkün değil: δ(m) ayın kendi değişimini ve sonraki mahsupta düşülmüş (karşılanmış) azalışı TOPLAM olarak taşır, fiş düşülen tutarı saklamaz (vat_offsets'te
  carried sütunu yok) — ayrım ancak karışık durumda yanlış sınıflar. Ayrıldığı tek nokta: önceki yılın ayı K yılının mahsuplarından SONRA azalırsa ((d) ilk satır) — L kuralı DURDURUR
  (adımlar izlenince devirli = devirsiz), kaynak kuralı UYARIRDI (devirli 191 −10 kalır). → 'BAŞ MİMAR KARARI GEREKİYOR' (rapor), uygulanan L kuralı.
- İLETİ (netleştirme 3): mevcut kod ve üretici (kdvMahsupSonrasiIletisi); azalış satırının cümlesi 'İndirilecek KDV'yi azaltan' olarak, Neden'e azalışın KDV Mahsup Fişi listesinde
  'Mahsuptan Sonra Değişti' görünmediği ve neden kapanamadığı eklenir; adımlar ve RESTART değişmez.
- OKUMA / SQL: değişiklik bellekteki ay tablosu (months) ve etkin mahsup listesi (active) üzerinde; yeni sorgu YOK.
