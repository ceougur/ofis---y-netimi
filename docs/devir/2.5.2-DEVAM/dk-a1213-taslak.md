# dk-a1213 taslak
basladi ~01:5x UTC 05.12; HEAD 1f9cfc0a7 dogrulandi; gorev metni okundu (73 satir)
## Okunanlar
- gorev metni dk-a1213-istem.txt (tum), CLAUDE.md (sistem), BAGIMSIZ-DOGRULAMA-PRENSIBI.md (tum), DEVIR-PLANI.md (tum)
- fark: diff t252-a12d5-oncesi(532ef69d) .. t252-a13-birlesim(1f9cfc0a) -- . ':!docs'  (37 dosya; sunucu: app.mjs, account-lines, accounts lib, money-lines, routes/accounts, cheques, plans)
## Ilk notlar (supheler, dogrulanacak)
- money-lines summary(): 'Bu Ay' devir haric, ama todayIn/otherTodayIn (Bugun) devir acilisini sayar mi? K+1 gunu
- sifirlama: kilit ayri tx; mode=all settings silme dongusu devir.* ?; setLock kosullari
- oldRulePinnedPlans semantigi (sinif a/b)

## BULGU ADAYI G1 (ORTA?) — S-DKA611-1 alt sinif 'ikisi de kilit icinde' (yukleme gunu de 2.4.9 kilidinin icinde)
Betik: g/uret.mjs (v2.4.9: 20.11.2026 yukleme, Kayit 15.06, 2400/600; kilit 30.11 2.4.9) -> g/zincir.mjs (v2.5.1) -> g/oku.mjs (v251 / eski13 / yeni)
Cikti g/I-oku-*.json: v2.5.1 30.06 Cari Mizani 2400/0/2400 = H120 2400/0/2400; YENI ve eski13 30.06 Cari Mizani 2400/600/1800 <> H120 2400/0/2400 (FARK 600);
kilitli donem ekstresinde 15.06 'Acilis (devir) 1. taksit 600' (v2.5.1'de 20.11'de). Mutabakat ok (yakalamiyor). Kok neden: oldRulePinnedPlans 'ikisi de bolgede' kartini baglamaz (Ana Defter canli turetme icin); oysa kilitli donemde Hesap Mizani DONMUS 2.4.9 satirlarini gosterir.

## (g) karsilastirma g/ozet.out (A/B/I/K x v251/eski13/yeni x UTC/Istanbul; yeni'de TZ farki YOK)
- Sinif A (yukleme 03.12 > 2.4.9 kilidi 30.11, Kayit 15.06): yeni = v251 butun rapor/tarihlerde (CM 30.06..02.12 2400/0/2400 = H120; 31.12 1800); eski13 farkli (CM 30.06 600 alacak, H120 0 -> 600 fark). O1 isini yapiyor.
  AMA Mutabakat: v251 ok, eski13 ok, YENI kirmizi 'ledger:rule-diff' (Kural Farki count 1, 519/602 2400). -> ARASTIR
- Sinif B (2.5.1'de uretilmis, kilit 2.5.0-defter): yeni = eski13 birebir (TUR13 degistirmedi). v251'den farkli (v251 CM 30.06 2400/0 <> H120 1800 -> 600 fark; yeni CM 1800 = H120). Beklenen (S-SUR7-2).
- Sinif K (kilitsiz): yeni = eski13 birebir.
- Sinif I (ikisi de kilit icinde): yeni = eski13 raporlarda (CM 30.06 1800 <> H120 2400 FARK 600) -> TUR 13 gerilemesi DEGIL, TUR 13'un kapsamadigi alt sinif; v251'de CM=H120. Mutabakat: eski13 kirmizi rule-diff, yeni ok.

## G1 iki TZ ile dogrulandi (I-oku-*-UTC/Istanbul ayni). TUR 13 gerilemesi degil (eski13 = yeni); 2.5.1'e gore gerileme (TUR 10'dan beri). O1 testinin ders 59 tablosu bu alt sinifi ayirt etmiyor (yalniz a / b).

## C1 (DUSUK?) Denetle (kuru kosu) DURDU iken Ileri ve Devri Baslat ACIK
Betik f/ileri.mjs (hof-devir.js saf kismi, vm): adim 4 / 5, dene = stopped / failed -> {acik:true}; yalniz running kapali. hof-devir.js:185.
Ekranda nedenler dort alanli gorunur (nedenlerHtml) ama dugme acik: bilinen-basarisiz devir baslatilabilir (bakim kapisi + kalici yedek, sonra ayni nedenle durur).

## Statik notlar
- money-lines summary: 'Bugun' (todayIn / cashTodayIn / otherTodayIn) devir acilisini haric tutmuyor; acilis gunu K+1 -> 01.01'de Bugun giris > Bu Ay giris olabilir. f/bugun.mjs ile denenecek.
- hof-companies / hof-devir arsiviAc: companyId bos (not dugmesi) -> /api/companies/select yok; sayfanin sirketi ile sunucu secimi farkliysa baska sirketin arsivi acilabilir (iki pencere + iki sirket). DOGRULANMADI.
- Devirsizde HOF.devirArsiv.not bir kez /api/workspace/ledger/lock istegi (DOM degismez).

## F (f) DOGRULANDI — sifirla iletisi yanlis (API + EKRAN)
f/sifirla.mjs -> f/sifirla-yeni.out: devirli dosya; kilit 03.01.2027 -> Tum Hareketleri Sil: yanit unlocked=2027-01-03, DB kilit 2026-12-31; kilit K -> sifirla: unlocked=2026-12-31, DB 2026-12-31 (ileti 'Donem kilidi (31.12.2026) kaldirildi' ama kilit yerinde); Tumunu Sifirla ayni. audit 'ledger.period.unlocked' {previous:K, lockedUntil:K}. Kilidi kaldir 409 devir-base-lock. Devirsiz: unlocked 2026-12-31, DB '' (dogru).
f/ekran.mjs -> f/ekran.out + f/ekran/bildirim-movements.png: EKRANDA "... Dönem kilidi (03.01.2027) kaldırıldı." ; DB kilit 2026-12-31. Onay penceresi giris metni 'Donem kilidi varsa o da kaldirilir' (admin.js:1766) devirli dosyada da.

## K+1 'Bugun' DOGRULANDI (f/bugun.out): devir 01.01.2027'de; Genel Bakis kasa: devirsiz today.in 0 / month.in 0; devirli today.in 49.750 / month.in 0 (Bugun > Bu Ay). money-lines.mjs summary todayIn/cashTodayIn notDevir almiyor.

## B1 bagimsizligi (g/kuru.out): sinif A ve I, eski13 = yeni: fis yokken on denetim 'kural-farki' durdurur; fisten sonra kuru kosu 'Devir Denetimi Tutmadi' (A: 519 beklenen 1.800 <-> bulunan 4.200; I: 500 Sermaye 0 <-> 600 + ...). TUR 13'ten bagimsiz (ayni cikti). I sinifinda da devir durur.

## Mutabakat farki zamanlama (g/mut.out): kural farki GET'inden sonra uc kodda da ayni (A: rule-diff:1, I: rule-diff:2). Ilk okumada uc kod ok. Gerileme yok.
O1 testi 5/5 gecti (g/o1-tekrar.out) — testin mutabakat=true beklentisi kural farki GET'i yapilmadigi icin tutuyor; programin uyarisi kullanicinin Kural Farki'ni acmasina bagli (uc kodda ayni) -> bu farkin konusu degil.

## (a) devirsiz esdegerlik (a/esdeger.mjs, eski = t252-a12d5-oncesi sparse /dev/shm/dk-a1213-eski)
UTC ve Istanbul: eski <-> yeni yalniz (1) rastgele kullanici kimligi createdBy (ayiklanmadi, veri degil) (2) sifirlama yanitinin counts'unda 4 yeni anahtar = 0. Genel Bakis, cari detay (editable dahil), evrak notu, tur degisimi iletisi, Mutabakat, sifirlama (unlocked 2026-11-30, kilit '') AYNI.
Devirsiz DOM senaryosu (DEPO=eski / yeni): 7/7 iki kodda; cmp 1 karakter fark: rapor-merkezi:lastMonth'ta 'Bu Yil' cipinin class'i "hof-rep-chip" (eski) <-> "hof-rep-chip " (yeni) — gorunur etkisi yok; nedeni okunmadi (yeni kodda cip sablondan yeniden ciziliyor olabilir).
## TUR 13 testleri eski kodda (t252-a13-oncesi): o1 1/3 kirmizi (sinif a; b ve devirli b yesil — beklenen), o2 3/4 kirmizi, sifirla-kapsam 1/1 kirmizi (g/eski13-test.out).
## yazim-duzeni + devir-d5-saf yeni kodda 86/86.
