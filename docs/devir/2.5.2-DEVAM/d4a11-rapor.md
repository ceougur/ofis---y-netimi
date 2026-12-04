# 2.5.2 D4a TUR 11 — rapor TASLAĞI (adım adım; son ileti bu dosyanın son hâlidir)

SÜREN KOŞU (13:4x UTC): İş 6 kâhin — `scratchpad/d4a11/betik/kahin11.sh` iki zincir (yeni / taban; cari, defter, sürücü × iki TZ; çıktı `scratchpad/d4a11/kahin/`);
`is-4.sh` (BKT-3 taban UTC, B4 komşu nakit akışı, B6 sondaları) sürüyor. Kesilirse yalnız yarım kalan madde yeniden koşulur.

## Biten adımlar
- İş R (adcd0ccc9 + 55fca0bdb): Rapor Merkezi yenileyicisi yalnız ön izleme varken çalışır (BKT-3'ün 3 satırı geri alındı; dosya 1be55d8c7 ile aynı). Yeni e2e
  `test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs` 22/22 iki TZ; tabanda 7/22 beklenen nedenlerle. BKT-3 e2e'sinin R adımı S-DKBKT3-1 = B'ye uyarlandı (ders 28);
  BKT-3 e2e bu turda UTC 19/19 (İstanbul 19/19 önceden).
- İş T (ccc3c67f7): `test/platform-tasinabilirlik.test.mjs` harf büyüklüğü çakışması — taban 8/8, bu tur 8/8, çakışmalı ağaç (t252-d4a10-uc) 7/8 beklenen iletiyle; iki TZ.
- İş K (579b58b3a): N2 / M10 / M11 kaynak metni uyarlandı; kuru denetim taban 39/42 → 42/42; üçü YAKALANDI iki TZ.
- İş 0: tasarım notu `d4a11-tasarim.md` (a)–(g) (b / c / d: 2b2... commit'i; (c) İş 4 kodundan sonra yazıldı — not içinde).
- İş 1 (87bf22649): yaşlandırmada devrin toplam satırları kalanı EN SON alır, açık kalem vadesiyle; yeni sınıf testi + uzman testine ikinci veri; 14/14 iki TZ, taban 12/14
  beklenen nedenle. S10 (vadeli Borç Yaz) BAŞ MİMAR KARARI GEREKİYOR.
- İş 2 (X): DUR — X.2 (2) ölçümle tutmadı (banka POS'unda komisyon satışta; 108 K'de net) → BAŞ MİMAR KARARI GEREKİYOR; KOD YOK.
- İş 3: KULLANICIYA SORULMALI — 'devredilen yıl' ekranda tek anlamlı değil; KOD YOK.
- İş 4 (c66bf3fa9): Alt Hesap Mizanı devir olayını Ana Defter'in kuralıyla okur; yeni test 6/6 iki TZ, taban 0/6 beklenen nedenle (2026 alt 101.01 3.050 ↔ boş).
- İş 5: SONRAKİ DEVİR TURUNA (zaman; YÜKSEK madde yok — BM-D4A10-1 (4)).
