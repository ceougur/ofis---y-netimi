# KDV-7 (2.5.2) — KDV Özeti küçük tur 7: rapor

Taban `t252-kdv7-taban` (9f560d9f). Yedek dalı `claude/ajan-252-kdv7`. Tasarım notu `docs/devir/2.5.2-DEVAM/kdv7-tasarim.md` (İş 0, koddan önce).
Ortam (son okuma): yük 3,7–6,6 / 4 çekirdek (öbür ajanlar da koşuyordu), bellek kullanılabilir 7 GB, disk boş 7,1 GB.

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra; Raporlar → Tüm Raporlar → KDV Özeti)
Veri (KDV %20, bugün 03.09.2026): 391 Ocak 2.000 · Şubat 1.000 · Mart 400 · Nisan 500 · Mayıs 300 · Haziran 200 · Ağustos 200; 191 Ocak 1.000 · Şubat 500 · Mart 200 ·
Haziran 100; Ocak–Haziran mahsuplu (1.000 / 500 / 200 / 500 / 300 / 100); Temmuz KAYITSIZ.

| # | Vaka | Önce (taban) | Sonra |
|---|---|---|---|
| S-DKA-1 | Şubat alışı İptal Et → Temmuz atlanır → Ağustos mahsup (fiş 0 / 700 / 0) | Temmuz 0 / **500** / 0 + 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 500; Ağustos raporu **200** ≠ fiş 700 + 'Zincirle Uyuşmayan Mahsup Fişi' + 'Mahsup Edilmemiş Ay: Temmuz' (Ağustos, Eylül, Bu Yıl, Tüm Zamanlar); Dönem Kilidi 31.07'de onarım (Temmuz mahsubu) RED 409 | Temmuz **0 / 0 / 0**; Ağustos **0 / 700 / 0 = fiş** + satır 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 500 + not 'İndirilecek KDV Azalışı Düşülen Ay: Ağustos 2026: 500,00 TL (Şubat 2026) …'; uyuşmazlık / mahsupsuz ay notu YOK; kilitli / kilitsiz aynı; Bu Yıl 3.300 (değişmedi) = mizan 360 |
| S-DKA-1 (002) | iki ardışık kayıtsız ay (Mart, Nisan) atlanır, Mayıs mahsup (700) | Mart 500 adım + Mayıs uyuşmazlık | Mart 0, Nisan 0, Mayıs 700 = fiş |
| DÜŞÜK (1) | bugün 31.08, Ocak–Ağustos mahsuplu (Temmuz satış 500), sonra Şubat alışı İptal Et | Bu Yıl **3.300** (391 − 191 = 3.800; ertesi güne kadar), azalış hiçbir ayda yok, not yok | Bu Yıl **3.800** (Eylül satırı 'Önceki Dönem … (Şubat 2026)' 500 + Ödenecek 500 = Eylül ön izlemesi); Tüm Zamanlar ve Bu Ay sayıları AYNEN (3.300 / 200) + yeni not **'İndirilecek KDV Azalışı Düşülecek Ay'**: 'Eylül 2026: 500,00 TL (Şubat 2026) (mahsubu kesilmiş aylardan sonra girilen, İndirilecek KDV'yi azaltan kayıtlar sonraki ayın mahsubunda düşülür; bu aralığın ödenecek ve devreden KDV'sine girmedi)'; 01.09'da eskisi gibi 3.800, not yok. Yıl sonu: 31.12'de Bu Yıl (2026) 700 + not 'Ocak 2027: 500,00 TL (Kasım 2026) …'; 01.01.2027 Bu Yıl (2027) 500 + özet satırı 'Önceki Dönem İndirilecek KDV Azalışı (Kasım 2026)' |
| DÜŞÜK (2) | Haziran mahsubundan SONRA Şubat alışı İptal Et (−500) ve Haziran alış KDV +300 | Haziran satırı / kartı 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 300 (fiş azalışı düşmedi; 300 ayın kendi artışı) | Haziran satırı / kartı **'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)'** 300; not kalemi 'Haziran 2026: 300,00 TL (Şubat 2026; mahsup fişi ile bugünkü İndirilecek KDV farkı)'; Temmuz adı AYNEN; SAYILAR AYNEN (Haziran 100 = fiş, Temmuz 200 = ön izleme, Bu Yıl 3.000) |

Ön izleme, KDV Mahsup Fişi (oluştur / Ters Kaydet), defter, mizan, şema, yedek DEĞİŞMEDİ. İstemci (client/) DEĞİŞMEDİ (not kartı ve satır genel düzenle çiziliyor).

## 2. DEĞİŞEN DOSYALAR
- `server/routes/tax.mjs` — `vatView`: (a) öneri A: kayıtsız ay, SONRAKİ İLK etkin fiş S4 birikimini zaten düştüyse adım almaz; 'düştüğü azalış' defterin S4 muhasebesiyle
  `min(0, C + (bugünkü İ − saklı İ)) − min(0, C)` (yeni sorgu yok); (b) DÜŞÜK (1): bugünkü ayın etkin fişi varsa zincir bir ay ileri dolaşır; `nowMonth`, `deferred`
  dışa açılır; (c) DÜŞÜK (2): fişten gelen ayda fiş birikimin tamamını düşmemişse adıma `reducedOffsetGap`.
- `server/routes/report-center.mjs` — KDV Özeti: 'İndirilecek KDV Azalışı Düşülecek Ay' notu (aralık bugünkü aya uzanıyor, düşülecek ay dışarıda); 'Mahsup Fişi ile Bugünkü
  İndirilecek KDV Farkı (…)' satır / özet adı ve not kalemi eki.
- `test/kdv-ozeti-kayitsiz-atlama-252.test.mjs` (YENİ, 11 sınama), `test/kdv-ozeti-rastgele-251.test.mjs` (üçüncü sınıf + 'kayıtsız ay = ön izleme' değişmezinde 'sonraki ay
  mahsuplu' ENGELİ istisnası), `test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs` (YENİ, 16 denetim).
- Belge / kanıt: `docs/devir/2.5.2-DEVAM/kdv7-tasarim.md`, bu rapor, `docs/kanit/2026-12-02/kdv7-*`.

## 3. TARAMA (komşular — ders 10; `git grep` ile, tahminle değil)
| Tarama | Sonuç |
|---|---|
| `git grep -l -e kdv-ozeti -e vat-offset -e vatView -e workspace/tax -- 'test/*.test.mjs'` | 38 dosya (rastgele ayrı koşuldu → 37) |
| + `test/yazim-duzeni.test.mjs` (yeni adlar), `test/platform-tasinabilirlik.test.mjs` (yeni dosya adları), `test/lisans-servisi-izolasyonu.test.mjs` (yeni e2e) | 40 dosya, 427 sınama |
| `vatView` çağıranları (`git grep vatView server`) | yalnız `server/routes/report-center.mjs` (KDV Özeti) + `tax.mjs` |
| `git grep -l "kdv-ozeti\|vat-offset\|KDV Özeti" test/e2e` | 9 ekran senaryosu + yeni 1 (bkz. §6) |
| Dönem Kilidi | kilit KDV hesabına girmiyor (öneri A kilitten bağımsız); kilitli vaka hem deterministik testte hem rastgele sınıfın yarısında; `period-lock` geçen 96 dosyadan KDV'ye dokunanlar yukarıdaki 40'ın içinde |
| Şema / yedek / göç | DEĞİŞMEDİ (yeni sütun / tablo / ayar yok) → şema kapısı ve geri yükleme komşu sayılmadı |
| İstemci | DEĞİŞMEDİ; not kartı genel 'tutar olmayan özet satırı' kuralıyla çiziliyor |

## 4. YENİ / DEĞİŞEN TESTLER — taban kırmızısı (nedeniyle) ve yeni yeşil (iki TZ)
| Test | Taban `t252-kdv7-taban` (ayrı kopya `/dev/shm/kdv7-t/eski`, yalnız yeni test dosyaları) | Yeni kod |
|---|---|---|
| `test/kdv-ozeti-kayitsiz-atlama-252.test.mjs` (11) | UTC 3 / 11, İstanbul 3 / 11 — kırmızı nedenleri: 'Temmuz (kayıtsız, atlandı) 0 / 0 / 0' (taban 0 / 500 / 0), 'azalış satırı Ağustos'ta (taban Temmuz)', 'kilit sayıları değiştirmez: Ağustos 700 = fiş' (taban 200), '002 2026-03 kayıtsız atlandı', 'Bu Yıl 3.800' (taban 3.300), 'Tüm Zamanlar notu' (yok), 'yıl sonu notu' (yok), 'Haziran özet satırının adı' (taban 'Önceki Dönem …'). Geçen 3: fişler / mizan (DEĞİŞMEDİ), 31.08 fiş listesi, 01.09 ertesi gün (eskide de doğru) | UTC 11 / 11, İstanbul 11 / 11 |
| `test/kdv-ozeti-rastgele-251.test.mjs` 3. sınıf (60 tohum) | UTC ve İstanbul 60 tohumda 60 sapma — 'Ağustos rapor X ≠ fiş Y', 'Zincirle Uyuşmayan Mahsup Fişi notu', 'kayıtsız ay Ödenecek ≠ 0', 'kayıtsız ay azalış satırı' | UTC ve İstanbul 3 / 3 (300 + 150 + 60 tohum, sapma 0) |
| aynı dosyanın 1. / 2. sınıfı — değişmez değişikliği | ESKİ test dosyası YENİ kodda: 450 tohumda 1 sapma (yıl dönümü tohum 14: '1. evre kayıtsız 2026-10: rapor 0 / 0 / 0 ≠ ön izleme 0 / 200 / 0') — Ekim kayıtsız, Kasım fişi var, ön izleme 'Sonraki ay(lar) mahsup edilmiş' ENGELLİ; öneri A'nın doğrudan sonucu ('Temmuz 0'); değişmez bu engelli ayı aramaz | 0 sapma |
| `test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs` (16) | §6 | §6 |
Kanıt: `docs/kanit/2026-12-02/kdv7-*.json|log` (`tools/kanit.mjs kos`).

## 5. KABUL SAYILARI
| Koşu | Sonuç |
|---|---|
| Yeni deterministik test, yeni kod | UTC 11 / 11, İstanbul 11 / 11 |
| Rastgele dosya (300 + 150 + 60 tohum) | UTC 3 / 3 (532 sn), İstanbul 3 / 3 (500 sn) |
| Komşular (40 dosya) | UTC 427 / 427, İstanbul 427 / 427 |
| 2.5.1'in KDV testleri (ilk koşu, kod değişikliğinden hemen sonra, 15 dosya) | UTC 114 / 114 |
| Süre bütçesi (rastgele dosya) | eski iki sınıf 478 / 439 sn, yeni sınıf 54 / 61 sn → +%11 / +%14 (bütçe %20; ölçüm yük 4–7 altında) |
| Sayı farkı (ders 53) | beklentisi değişen eski test YOK; tek değişmez değişikliği §4 (öneri A ile açıklandı) |

## 6. EKRAN (ders 57; görüntülere BAKILDI)
Yeni senaryo `senaryo-kdv-kayitsiz-atlama-252` — üç kurulum (A: S-DKA-1 + Dönem Kilidi 31.07; B: 31.08 DÜŞÜK (1); C: DÜŞÜK (2)). Hesaplanmış stil denetimi: yeni not kartı
'İndirilecek KDV Azalışı Düşülecek Ay' komşu not kartı 'Mahsuptan Sonra Değişen Ay' ile AYNI (DM Sans, ad 10,5 px / 700, metin 13 px / 400, tam genişlik); yeni adlı tablo satırı
komşu azalış satırıyla AYNI (13 px / 400, yükseklik 39 px). Görüntüler (bakıldı): `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kdv7/ekran/`
(kanıt kopyası `docs/kanit/2026-12-02/kdv7-ekran/`): kdv7-a-temmuz-agustos-kilitli.png (Ağustos satırları 500 / 700, notlar yok), kdv7-a-temmuz.png, kdv7-b-bu-yil-31-08.png,
kdv7-b-tum-zamanlar-31-08.png (yeni not kartı), kdv7-c-haziran-temmuz.png (yeni satır adı), kdv7-c-haziran.png. Kart / tablo düzeni bozulmadı; özet kartlarında para '₺' biçiminde (mevcut düzen).
KDV ekran senaryoları (yeni kod): UTC: senaryo-kdv-kayitsiz-atlama-252 16/16 (İstanbul 16/16; TABAN kopyada 5/16 — 11 kırmızı: 'ay satırları … taban Temmuz 500, Ağustos 200', 'Zincirle Uyuşmayan notu yok', 'Temmuz tek ay 0/0/0', 'Bu Yıl (31.08) 3.800' (taban 3.300), 'Eylül satırları' (yok), 'Düşülecek Ay notu' (yok), 'satır adları' …), senaryo-kdv-mahsup-sonrasi-251 57/57, senaryo-kdv-zincir-251 12/12, senaryo-kdv-devreden-251 14/14, senaryo-kdv-donemi-250 23/23, senaryo-ui251-gorunum 72/72, senaryo-defter-243 33/33, senaryo-c7b-kabul-250 39/39, senaryo-mobil-247 77/77, senaryo-banka-210 429/429. Kâhin-defter (`npm run test:kahin-defter`) 187/187. (İstanbul'da yalnız yeni senaryo koşuldu.)

## 7. MUTANTLAR (8; ayrı kopya `/dev/shm/kdv7-t/mut`, UTC; deterministik test + rastgele 3. sınıf)
| Mutant | Değişiklik | Deterministik | Rastgele sınıf | Sonuç |
|---|---|---|---|---|
| M1 adım alma koşulu | öneri A kaldırılır (birikim varsa hep adım) | 4 kırmızı | 60 / 60 sapma | ÖLDÜ |
| M2 adım alma koşulu | `>=` → `>` (tam düşülen azalışta adım) | 4 | 60 / 60 | ÖLDÜ |
| M3 fiş seçimi | sonraki İLK fiş yerine SON fiş | 0 | 27 / 60 | ÖLDÜ |
| M4 kilit kapsamı | Dönem Kilidi kayıtsız ayı kapsıyorsa öneri A uygulanmaz | 1 | 29 / 60 | ÖLDÜ |
| M5 ay seçimi | bugünkü ay mahsupluyken bir ay ileri dolaşma yok | 3 | 0 (sınıf kapsamaz) | ÖLDÜ |
| M6 ay seçimi | sonraki fiş yerine aynı ay | 4 | 60 / 60 | ÖLDÜ |
| M7 DÜŞÜK (2) koşulu ters | | 1 | 0 | ÖLDÜ |
| M8 DÜŞÜK (1) notu her aralıkta | | 1 | 0 | ÖLDÜ |
8 / 8 öldü; kopya geri alındı (yalnız `.asil` yedekleri, tam yolla silinecek). Ham çıktı `docs/kanit/2026-12-02/kdv7-mutant/`.

## 8. HIZ
ÖLÇÜLMEDİ — bu oturumda yük sürekli 3,7–7,2 / 4 çekirdekti (öbür ajanlar); ders 52'ye göre yük > 2'de ölçüm geçersiz, özel kilit de alınmadı. Değişiklik yeni SORGU eklemiyor: vatView'de etkin fiş başına bir bellek içi `carriedBefore` (fiş sayısı² — ayda bir fiş, yılda ≤ 12) ve bugünkü ay mahsupluysa zincirde bir ay fazla. Ana oturum ölçer: `docs/devir/sonraki-surum/not-defteri/olcum/olc-kdv.mjs` (KDV Özeti Bu Yıl, yıllık, tek ay + ön izleme; temiz-100k kopyası; taban ↔ dal ucu; `flock -x`) + Tüm Zamanlar (preset=all) satırı eklenerek.

## 9. KULLANICIYA SORULMALI
**S-KDV7-1 (para gösterimi — ders 43; öneri A'nın SÖYLEMEDİĞİ):** kayıtsız ay atlanıp sonraki ay mahsup edildikten SONRA önceki ayın alışı İptal Et edilirse (fiş azalışı
DÜŞMEDİ — V3) ya da azalışın bir kısmı fişten önce, kalanı sonra girilirse (kısmi — V6) kayıtsız ay ne yapsın?
- Örnek V3 (bugün 03.09; Ocak–Haziran mahsuplu, Temmuz kayıtsız atlandı, Ağustos fişi 200, SONRA Şubat alışı İptal Et −500):
  - **A — bugünkü gibi (öneri A'nın dışı, şu an kodda):** Temmuz 0 / **500** / 0 (azalış Temmuz'da); Ağustos 200 = fiş ama 'Zincirle Uyuşmayan Mahsup Fişi' + 'Mahsup Edilmemiş Ay:
    Temmuz' notları; Eylül raporu 0 / 0 / 0, Eylül ön izlemesi 0 / 500 / 0 → Eylül mahsup edilince defter azalışı **Eylül**'de yazar (rapor Temmuz ↔ defter Eylül); Dönem Kilidi Temmuz'u
    kapsıyorsa notlar kalıcı. Bu Yıl 3.300.
  - **B — ÖNERİ (genişletilmiş A):** kayıtsız ay, kendisinden sonra etkin fiş VARSA hiç adım almaz; fiş azalışı düşmediyse azalış son fişten sonraki ilk ayda (ön izlemenin / defterin
    düşeceği ay): Temmuz 0 / 0 / 0; Ağustos 200 = fiş, not yok; Eylül 0 / **500** / 0 = Eylül ön izlemesi; Bu Yıl 3.300 (aynı). Rapor = fiş = defter her sırada; kilitte de tutarlı.
  - Örnek V6 (kısmi: Şubat'ta ikinci alış KDV 200; −500 Ağustos fişinden ÖNCE, −200 SONRA; Ağustos fişi 700): A → Temmuz **700**, Ağustos 200 + uyuşmazlık notu, Temmuz–Ağustos 900;
    B → Temmuz 0, Ağustos **700 = fiş** (satır 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)' 500), Eylül **200** = Eylül ön izlemesi. Bu Yıl ikisinde 3.300.
  - **C — uç durum böyle kalsın (BİLİNEN SINIR).**
  - Yaygın programlarda nasıl: DOĞRULANMADI (belgesi / ekranı okunmadı) — dayanak yazılmadı.
  - B'nin kodu tek koşul (`droppedAhead(month) >= -step.carried` → 'sonraki etkin fiş var'); sayılar `docs/kanit/2026-12-02/kdv7-uretim/bsecenek-UTC.txt`. B seçilirse rastgele
    sınıfa 'İptal Et fişten sonra / kısmi' dalı eklenir.

## 10. BAŞ MİMAR KARARI GEREKİYOR (değerlendir)
1. **'Fişin düştüğü azalış'ın ölçüsü** — öneri A 'sonraki etkin fiş azalışı zaten düşmüşse' diyor; fişin kesildiği andaki sıra saklı değil (fiş yalnız İ toplamını saklar), bu yüzden
   defterin (ön izlemenin) S4 muhasebesiyle ölçtüm: `min(0, C + (bugünkü İ − saklı İ)) − min(0, C)`. Sonuç: fişin ayının KENDİ alışı fişten sonra en az azalış kadar arttıysa
   (yıl dönümü tohum 14: Kasım'a alış eklendi, Eylül alışı iptal) kayıtsız ay yine adım almaz, azalış o fişin ayında görünür — o ay 'güncel değil' ise not onu söyler ve onarımda
   (geri al + yeniden mahsup) defter de azalışı aynı ayda düşer. Veriden başka ölçü yok (iki geçmiş aynı veriyi üretiyor).
2. **DÜŞÜK (1) için yeni not adı** 'İndirilecek KDV Azalışı Düşülecek Ay' (mevcut 'İndirilecek KDV Azalışı Düşülen Ay'ın eşi) — Tüm Zamanlar (bugüne kadar) ve 31.12'de Bu Yıl'ın
   SAYISI değişmez (azalış sonraki ayın mahsubunda, ön izlemeyle aynı), not açıklar. Öbür yol (aralığı bugünden sonraki aya taşımak) aralık tanımını değiştirirdi.
3. **DÜŞÜK (2) için yeni satır adı** 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)' — yalnız fişin ayında, fiş birikimin TAMAMINI düşmemişken (ayın fişten sonraki
   kendi artışı olabilir; veriden ayırt edilemez). Özet satırı, aralığa giren bütün azalışlar bu türdense bu adı alır; karışıksa 'Önceki Dönem …' kalır. Sayı değişmez.
4. 'Kayıtsız ay = ön izleme' değişmezi (2.5.1 tur 8) artık ön izlemesi 'sonraki ay(lar) mahsup edilmiş' ENGELLİ ayda aranmıyor — öneri A'nın örneği ('Temmuz 0'; ön izleme 500 ama
   mahsup edilemez) bunu gerektiriyor.

## 11. SONRAKİ SÜRÜME (20.11 kuralı — programı etkilemeyen)
- PDF özet kartında uzun ad / not '…' ile kısalıyor (bilinen B maddesi; yeni deterministik testin PDF denetimi kartta 20 harflik baş + '…' kabul ediyor; ekran ve Excel tam).
- Yeni test yardımcılarının (program / sameFiles) ortak dosyaya alınması (kayitsiz-ay-251 ile aynı kopya).
- 'Güncel Olmayan Önceki Fiş' notunun bazı rastgele tohumlarda kalkması (görev metnindeki 20.11 maddesi) bu turda DOKUNULMADI.

## 12. DOĞRULANMADI
- Hız (§8).
- Windows (CI'de; dosyaya dokunan yeni test yok).
- Yaygın muhasebe programlarının bu durumda ne yaptığı (S-KDV7-1).

## 13. DENENMEYEN
- 1.000.000 satır, eski şema (göç 52 öncesi — `vat_period` yok) — yeni kod sütuna dokunmuyor.
- Telefon genişliği (390 / 360 px) — BKT-1'in işi (DÜŞÜK 3–6).
- Tam `npm test` (ana oturum koşar).

## 14. CI LİSTESİNE EKLENECEK
- `test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs` (ci.yml e2e listesi + package.json `test:senaryo-kdv-kayitsiz-atlama-252` — package.json bu turda yasak, eklenmedi).

## 15. KILAVUZ METNİ ÖNERİSİ (KDV Özeti bölümü; son adayda)
'Bir ayı mahsup etmeden atlayıp sonraki ayı mahsup ederseniz, önceki aylarda sonradan azalan İndirilecek KDV'yi o mahsup fişi düşer; KDV Özeti'nde azalış da o ayın altında
"Önceki Dönem İndirilecek KDV Azalışı" satırında görünür. Ayın son günü o ayı mahsup ettikten sonra önceki bir ayın alışını iptal ederseniz azalma sonraki ayın mahsubunda
düşülür; o gün açtığınız KDV Özeti bunu "İndirilecek KDV Azalışı Düşülecek Ay" notunda gösterir.'

## 16. COMMIT LİSTESİ VE DAL UCU
- 37d034ea5 KDV-7: tasarım notu — nasıl bozulur + taban yeniden üretimi
- abf8dbdb8 Kanıt: KDV-7 taban yeniden üretimi (V1–V5, iki TZ)
- 530174a33 KDV-7: S-DKA-1 öneri A + DÜŞÜK (1) + DÜŞÜK (2); rastgele sınıf (KOD — tax.mjs, report-center.mjs, iki test)
- 5409050dc KDV-7: ekran senaryosu senaryo-kdv-kayitsiz-atlama-252
- e7f5a9cdf KDV-7: rapor taslağı
- b213428f9 Kanıt: KDV-7 koşuları, mutant, ekran görüntüleri, S-KDV7-1 sayıları
- (son) KDV-7: rapor — bu dosya
Kod farkı yalnız 530174a33 + 5409050dc (`git diff t252-kdv7-taban..<uç> -- server test`). Dal ucu: son iletide (`git ls-remote origin claude/ajan-252-kdv7`).

## 17. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR
```
cd <birleşim ağacı>
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kdv7-yk-$tz -- node --test test/kdv-ozeti-kayitsiz-atlama-252.test.mjs; done
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kdv7-rastgele-$tz -- node --test test/kdv-ozeti-rastgele-251.test.mjs; done   # ~9 dk / TZ
# taban kırmızısı: git worktree add --detach <kopya> t252-kdv7-taban; yalnız test/kdv-ozeti-kayitsiz-atlama-252.test.mjs + test/kdv-ozeti-rastgele-251.test.mjs kopyalanır;
#   node --test test/kdv-ozeti-kayitsiz-atlama-252.test.mjs (3/11 beklenir); node --test --test-name-pattern=KDV-7 test/kdv-ozeti-rastgele-251.test.mjs (60/60 sapma beklenir)
PLAYWRIGHT_BROWSERS_PATH=<pw-1194> HUKUK_LICENSE_URL=http://127.0.0.1:9 node test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs   # 16/16
node --test $(cat komşu listesi — §3)   # 427/427
ROOT=<kod> node docs/kanit/2026-12-02/kdv7-uretim/yeniden-uretim.mjs   # V1–V6 tablosu
# hız: docs/devir/sonraki-surum/not-defteri/olcum/olc-kdv.mjs (Bu Yıl, Tüm Zamanlar; temiz-100k; flock -x)
```
