import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def degis(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]); return s.replace(a,b)

# --- para-2 iş emri
p='2.5.5-DEVAM/para-2-girdi.md'; s=oku(p)
s=degis(s,"# İŞ EMRİ `para-2` — ikinci yıl devri: bekleyen POS, iade sınırı, faturanın adı ve tutarı","# İŞ EMRİ `para-2` — ikinci yıl devri: bekleyen POS, iade sınırı, faturanın adı ve tutarı, geçen yılın kârı")
s=degis(s,"- DEVİR NEDEN DURDU (kullanıcı): bu paket yeni durma nedeni EKLEMEZ, bir nedeni ortadan kaldırır.",
"""- DEVİR NEDEN DURDU (kullanıcı): bu paket yeni durma nedeni EKLEMEZ, bir nedeni ortadan kaldırır.
- S-255-21 = A (kullanıcı 24.12.2026, AYNEN: "bu sürümde yapılan işlerin konusuysa önerini uygula."): ikinci devirde geçen yılın kârını "Geçmiş Yıllar Kârları"na PROGRAM aktarır. Örnek AYNEN: 2026 kârı 100.000, 2027 kârı 80.000 → 2028'de 2026 için 100.000, 2027 için 80.000 ayrı ayrı görünür. Bu, S-1 = A'nın (kullanıcı 27.11.2026) ikinci yarısıdır: "sonraki devirde önce 570 / 580'e aktarılır". DEVIR-PLANI §11 karar 1'in 'program bunu YAPMAZ' sözü bu kadarıyla kalkmıştır; kâr dağıtımı yine mali müşavirin işidir.""")
s=degis(s,"- Faturasız borcun kendi günü ikinci devirde doğrudur",
"""- **Geçen yılın kârı.** Devir, yılın kârını 590'da (zararı 591'de) açar; ikinci devrin kapanışı (`plan.mjs`, `Önceki Yıl Sonucu Fişi` ve N-01 … N-07'yi yazan işlev) gelen 590'ı olduğu gibi bırakıp yenisini üstüne yazar → 2028'de 590 = 180.000 ve Bilanço tek satırda "Önceki Yıl Kârı — Dağıtılmamış (2027) 180.000" yazar (50c21c86e'de denendi).
- Faturasız borcun kendi günü ikinci devirde doğrudur""")
s=degis(s,"\n## 4. DOKUNULMAZ\n",
"""8. **Geçen yılın kârının aktarımı (S-255-21 = A).** Kapanışın İLK adımı, Önceki Yıl Sonucu Fişlerinden ve N-01'den önce:
   - `financial-statements.mjs` `priorResultsOf(store, K)` (`tablo-2` yazdı; dışarı açılır) her geçmiş yıl Y için 590 / 591'in payını verir. Payı 0 olmayan her Y için, eskiden yeniye, K tarihli bir fiş: "Önceki Yıl Sonucu Fişi (Y)", tür `prior-year-result`, sınıf `closing`. Kârda B 590 / A 570.Y; zararda B 580.Y / A 591. Aynı yılın 590'ı ve 591'i birlikte varsa ikisi AYRI aktarılır, netleştirilmez. Fişin kodu `aktarim-<Y>` (kimlik var olan düzende), M4 fişlerinin kodlarıyla (`onceki-yil-<yıl>`) çakışmaz.
   - `priorResultsOf`: aktarım fişinin 590 / 591 satırı fişin yılının değil, aktarılan Y yılınındır (yoksa 2027 arşivinin 31.12.2027 Bilanço'su dönem kârını 100.000 eksik gösterir).
   - `apply.mjs` `voucherResultOf` denetimi ('Arşiv 590 / 591 = Planın Dönem Sonucu'): beklenen, kapanış dışı fişlerin 590 / 591'inden AKTARILAN PAY düşülerek hesaplanır. İşlevin 'program yapmaz' diyen açıklaması yeni karara göre yazılır.
   - Yeni yılın açılışında 570.Y / 580.Y kendi yıl alt hesabıyla, 590 / 591'de yalnız K yılının sonucu açılır. Açılış Eşleştirme'yle yıl içinde 590'a yazılan tutar (S-DKDV-1 = B) O YILIN kârıdır, aktarılmaz.
   - Ön İzleme ve Devir Raporu: aktarım satırı var olan "Önceki Yıl <Y>" satırının biçimindedir (hesap adı ve tutar). İlk yılın devrinde pay yoktur: çıktısı bayt bayt aynıdır.
   - Devri Geri Al ve 2027'nin Devri Yenile'si bu fişleri öbür devir fişleri gibi kaldırır; yeniden yazılınca TEK fiş kalır.

## 4. DOKUNULMAZ
""")
s=degis(s,"\"Hangi yanlış kod geçerdi?\" H1'i,",
"""| H19 | 01.12.2026 satış 100.000; 10.06.2027 satış 80.000 (KDV'siz, gider yok); iki devir | 2028 açılışında 570.2026 A 100.000, 590 A 80.000; 31.01.2028 Bilanço'sunda Geçmiş Yıllar Kârları 180.000 = 2026: 100.000 + 2027: 80.000, Dönem Net Kârı 0; Aktif = Pasif | bugün tek satır 2027: 180.000; kapanıştan SONRA aktaran kod 570.2026 180.000 |
| H20 | 2026 zararı 30.000; 2027 kârı 80.000; iki devir | 580.2026 B 30.000, 590 A 80.000; özkaynak 50.000 | netleyen kod 50.000 tek satır |
| H21 | H19; 2027 arşivi | 31.12.2027 Bilanço'su: Geçmiş Yıllar Kârları 100.000 (2026), Dönem Net Kârı 80.000; Devir Raporu'nda 2026'nın aktarım satırı 100.000; Mutabakat Testi yeşil | fişi kendi yılına sayan kod: dönem kârı −20.000 |
| H22 | H19 + 2028 kârı 50.000; üçüncü devir | 570.2026 100.000, 570.2027 80.000, 590 50.000 | ikisini bir yıla yazan kod 570.2027 180.000 |
| H23 | H19 + 2027'de Açılış Eşleştirme'yle 590'a 5.000 A | 570.2026 100.000, 590 85.000 | bütün 590'ı aktaran kod |
| H24 | H19; ikinci devir geri alınır, yeniden devredilir; sonra 2027'nin Devri Yenile'sinde 10.000 satış eklenir | geri almadan sonra 2027 dosyası devir öncesiyle aynı; sonunda 570.2026 100.000, 590 90.000; 2026 için TEK aktarım fişi | iki fiş ya da 200.000 |
| H25 | ilk devri v2.5.4'ün gerçek koduyla yapılmış dosya; ikinci devir bu kodla | H19'un sonucu | — |
| H26 | 2026: satış 5.000, gider 5.000 (sonuç 0); iki devir | aktarım fişi yok, 570 / 580 satırı yok; 590 yalnız 2027 | 0 tutarlı fiş yazan kod |
"Hangi yanlış kod geçerdi?" H1'i,""")
s=degis(s,"- Yeni: `test/devir-ikinci-yil-255.test.mjs` (H1–H18;","- Yeni: `test/devir-ikinci-yil-255.test.mjs` (H1–H26;")
s=degis(s,"H1, H2, H3, H6, H8, H11, H12, H13, H18. Gerileme bekçisi: H4, H5, H7, H14, H15, H16.","H1, H2, H3, H6, H8, H11, H12, H13, H18, H19–H25. Gerileme bekçisi: H4, H5, H7, H14, H15, H16, H26.")
s=degis(s,"## 10. DOSYA ALANI\n`server/lib/devir/apply.mjs` (yalnız `posTraceBondsOf`),","## 10. DOSYA ALANI\n`server/lib/devir/apply.mjs` (yalnız `posTraceBondsOf` ve `voucherResultOf` denetimi), `server/lib/financial-statements.mjs` (yalnız `priorResultsOf`), `server/lib/devir/report.mjs` (yalnız aktarım satırı),")
s=degis(s,"· 5) H14–H17 ve `ilkYil` beklentileri · 6) komşular.","· 5) 3.8 (geçen yılın kârı) + H19–H26 · 6) H14–H17 ve `ilkYil` beklentileri · 7) komşular.")
yaz(p,s)

# --- DEVIR-PLANI §11 karar 1
p='DEVIR-PLANI.md'; s=oku(p)
s=degis(s,'program bunu YAPMAZ. Gerekçe: değişmez "her bilanço hesabı kapanış = açılış" kuruşu kuruşuna korunur.',
'program bunu YAPMAZ. Gerekçe: değişmez "her bilanço hesabı kapanış = açılış" kuruşu kuruşuna korunur.\n   **24.12.2026 — S-255-21 = A (kullanıcı) ile DEĞİŞTİ:** 590 / 591 yeni yılda yine aynen açılır; bir SONRAKİ devrin kapanışında program onu yıl alt hesabıyla 570 / 580\'e kendisi aktarır. Kâr\n   dağıtımı yine mali müşavirin işidir.')
yaz(p,s)

# --- iş listesi
p='2.5.5-IS-LISTESI.md'; s=oku(p)
s=degis(s,"beş soru kullanıcıya sorulacak, sonra yazma günü ayrıca onay |","beş soru kullanıcıya sorulacak, sonra yazma günü ayrıca onay (09:35 UTC 24.12) |")
s=degis(s,"· **DÜZELTME AJANI `tablo-2` ÇALIŞIYOR** (08:33; iş emri tablo2-girdi.md, D BM-255-TABLO-2) |","· **DÜZELTME AJANI `tablo-2` BİTTİ** (08:24–09:08; iş emri tablo2-girdi.md, D BM-255-TABLO-2; uç 072a6865c, son kod 50c21c86e) · yeni bağımsız göz `dk-tablo-2` 09:22'den beri |")
s=degis(s,"ana oturumun koşuları ve bağımsız göz BEKLİYOR (05:06 UTC 24.12) |","birleşik hâli 3b2a12b9a (dal claude/ajan-255-go-ana); iki bağımsız göz (`dk-go-hesap`, `dk-go-ekran`) 09:22'den beri (24.12) |")
s=degis(s,"geçen yılın kârının aktarımı (soru S-255-21) |","geçen yılın kârının aktarımı (S-255-21 = A, iş emri §3.8) · **`para-1` BİTTİ** (09:08; uç 1fa239133, son kod 2bf8999d2); İKİNCİ HIZ ÖLÇÜMÜ GEÇTİ (09:21); iki bağımsız göz (`dk-para-sira`, `dk-para-devir`) 09:22'den beri |")
s=degis(s,"yedi bulgunun yedisi kapandı; ana oturumun koşuları ve yeni bağımsız göz sırada |","yedi bulgunun yedisi kapandı; yeni bağımsız göz `dk-kucuk-e2` 09:22'den beri |")
s=degis(s,"· İKİ BAĞIMSIZ GÖZDE 04:44'ten beri (dk-gunluk-para, dk-gunluk-ekran) (04:53 UTC 24.12) |","· İKİ BAĞIMSIZ GÖZ BİTTİ: 1 YÜKSEK, 2 ORTA, 3 DÜŞÜK → düzeltme ANA OTURUMDA sürüyor (dal claude/ajan-255-gunluk-ana; alış fiyatının geçmişi c6aa46c92, testleri sırada) (09:35 UTC 24.12) |")
i=s.index("  S-255-21 (S-1 = A'nın ikinci yarısı"); j=s.index("\n",i)
s=s[:i]+"  S-255-21 **SORULDU 09:31, YANITLANDI 09:33 UTC 24.12.2026 = A** (D BM-255-SORU-YANIT-5): ikinci devirde geçen yılın kârını program aktarır; iş emri `para-2` §3.8."+s[j:]
s=s.rstrip('\n')+f'''

- BM-255-SORU-YANIT-5 ({T} UTC 24.12.2026; KULLANICI KARARI, AYNEN: "bu sürümde yapılan işlerin konusuysa önerini uygula."): S-255-21 = A. Konu 2.5.5'in içinde (`para-2`, ikinci yıl devri) → uygulanır: ikinci devirde 2026'nın kârı 570.2026'ya PROGRAMCA aktarılır, 590'da yalnız 2027'ninki kalır; zararda 580 / 591. Örnek sorulmadan önce 50c21c86e'de denendi (bugün tek satır '2027: 180.000'). ÇELİŞKİ DENETİMİ: DEVIR-PLANI §11 karar 1 (20.10.2026, 'program bunu YAPMAZ') ↔ S-1 = A (27.11.2026); kullanıcıya yan yana soruldu, S-1 = A'nın ikinci yarısı geçerli. Muhasebe kâhini bunu zaten böyle yazıyor (bakım K-D, KD2) → kâhin değişmez.

- BM-255-OLCUM-2 ({T} UTC 24.12.2026; `para-1`in ikinci hız ölçümü, 2bf8999d2 ↔ t255-zemin, 100 bin satır, boş makine): devredilmiş büyük dosyanın açılışı +1,0 sn (birinci ölçümde +10 sn idi), ilk Cari Listesi −0,02 sn, dosya boyutu aynı, 1.484 carinin hepsi devredilmemiş dosyayla farksız (eski kodda 318 kart farklıydı). Devir işlemi 77 → 92 sn (yılda bir kez; BİLİNEN SINIR). KAPI GEÇTİ.

- BM-255-PARA1-BEKLENTI (BAŞ MİMAR KARARI, {T} UTC 24.12.2026; `para-1`in sorduğu iki beklenti, ikisi de ONAY, birleşim commit'inde yazılır): (1) `iki-kart-devir-254` I12 / K14 0 / 100 / 100 → 20 / 100 / 100 (bakiye 220, kart toplamı bakiyeye eşitlenir; S-KD3-3 = a); (2) `devir-d4a7-bekleyen-sinifi` 'Mahsup İki': testin devredilmemiş dosyası da 31.12'de kilitlenir (devir de kilitler). ÇELİŞKİ DENETİMİ: yok; ikisi de 'devirli = devirsiz' ölçüsü.

- BM-255-FIYAT-GECMISI (BAŞ MİMAR KARARI, {T} UTC 24.12.2026; `gunluk` G4'ün iki gözde çıkan hataları): her alış fiyat geçmişine KENDİ satırını yazar (göç 69'da üç kolon: sahibi, fiyatı, Düzenle'nin eski fiyatı); alış silinince / iptal edilince satırı çıkar, kalanlar baştan yürütülür (S-255-18 = A, 'hiç yazılmamış gibi'). Devri Yenile iki dosyanın geçmişini yazılış sırasıyla birleştirir: yeni yılda alınmış ürün oturumdaki iptali DURDURMAZ. ÇELİŞKİ DENETİMİ: S-YEN-1 = A / 'iki yerde değişti → durur' ELLE değiştirilen fiyatta ve kartın öbür alanlarında AYNEN; S-D4B1-1 = A (31.12'deki kart fiyatı), S236, 2.5.4 'Düzenle yeni alış değildir' ve BM-254-SEMA aynen.
'''
yaz(p,s)

# --- KAYIT
p='2.5.5-IS-LISTESI-KAYIT.md'; s=oku(p).rstrip('\n')
s+=f'''

- {T} UTC 24.12 — ORTAM: 09:24'te yük 1,2 / 4, bellek kullanılabilir 14 GB, disk boş 8,3 GB; kapsayıcı 05:37'den beri aynı. ALTI BAĞIMSIZ GÖZ 09:22'de birlikte başladı: `dk-para-sira`, `dk-para-devir` (t255-zemin..2bf8999d2), `dk-tablo-2` (1a52d95f9..50c21c86e), `dk-kucuk-e2` (a92a40d50..0856c9717), `dk-go-hesap`, `dk-go-ekran` (t255-zemin..3b2a12b9a); görev metinleri `dk-*-istem.txt`.

- {T} UTC 24.12 — `kucuk-e2`: ilk gözün beş betiği yeni kodda ana oturumca koşuldu, beşi de beklenen gibi. G4 / Devri Yenile: 348032878'de oturumda iptal + ocakta yeniden alış `yenile-iki-yerde` ile duruyordu (ana oturum üretti; 2.5.4'te durmuyordu); c6aa46c92'de ocak alışı varken kart 120, yokken 100, açılış 20 × 100 iki hâlde de.

- {T} UTC 24.12 — İNCELENDİ, HATA DEĞİL: devir hazırlığı 2.5.4'te yapılıp ilk açılışta program güncellenirse devir uygulanmaz (dosya şeması eski), arşiv kaydı geri alınır, kullanıcı 'hazırlık uygulanmadı' iletisini görür, veri sağlamdır; olağan yolda program aynı sürümle kendiliğinden yeniden açılıp deviri tamamlar.
'''
yaz(p,s+'\n')
print('tamam')
