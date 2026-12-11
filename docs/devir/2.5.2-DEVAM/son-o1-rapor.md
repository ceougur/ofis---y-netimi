# son-o1 — rapor (O-1; S-DKSON-1 = A) — 11.12.2026

SÜREN KOŞU: yok — bütün koşular bitti (11.12.2026).

Taban `t252-b2` = 04fa11d18. Yedek dalı `claude/ajan-252-son-o1`.

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

1. **Yıl Sonu Devri › Ön İzleme** — devredilen yılın SON KDV mahsubundan sonra İndirilecek KDV'yi AZALTAN kayıt (alış faturası silme / iptal, 191'i azaltan değişiklik) girildiyse ve
   o azalış K'ye kadar başka bir mahsupta düşülmediyse:
   önce: devir DURMUYORDU, azalış yeni yıla 191'de kapanmayan alacak olarak geçiyordu (dar kontrol verisi: devirli Ocak ödenecek 40,00, 191 −60,00, Şubat sonu 360 −280,00; devirsiz eş Ocak 100,00, 191 0, 360 −340,00).
   sonra: ön denetim DURDURUR, mevcut 'Mahsuptan Sonra Değişen KDV Ayı Var' maddesiyle (kod aynı). Örnek ileti (Aralık alışı 300 + 60 mahsuptan sonra iptal):
   - Ne oldu: "Aralık 2026 KDV mahsubundan sonra bu aya ya da önceki aylara İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 60,00 TL iken 0,00 TL oldu (60,00 TL azaldı)."
   - Neden: "İndirilecek KDV'yi azaltan fark KDV Mahsup Fişi listesinde 'Mahsuptan Sonra Değişti' olarak görünmez, bir sonraki mahsupta düşülür; bu aydan sonra devir kesim gününe kadar mahsubu yapılacak ay olmadığı için fark düşülmeden yeni yıla geçer. " + mevcut 'durdurur' cümlesi.
   - Ne yapmalı (mevcut düzen): KDV Mahsup Fişi Oluştur › mahsup listesinde Aralık 2026 satırında Geri Al → Aralık 2026'yı yeniden mahsup edin → Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın.
     (Dönem Kilidi Aralık'ı kapsıyorsa ilk adım kilidi 30.11.2026'ya almak; sonraki aylar mahsupluysa önce onlar — mevcut düzen AYNEN.)
   Adımlar izlenince: Aralık ödenecek 100,00; devir yapılır; yeni yılda 191 açılışı 0, Ocak ödenecek 40,00, Şubat sonu 191 = 0, 360 −340,00 = devirsiz eşin AYNISI.
2. **Önceki yılın ayı** (devredilen yıldan önceki yılın son mahsubundan sonra azalış, devredilen yılda mahsup yok): önce hiçbir şey; sonra 'Önceki Yıl KDV Mahsubundan Sonra Değişiklik Var' UYARISI (durdurmaz; '10,00 TL azaldı').
3. **Devri Yenile › Bitir** — Yenile oturumunda aynı durum oluşursa (oturumda Aralık alışı iptal): önce Bitir 'tamam' oluyordu (azalış yeni yıla geçiyordu); sonra Bitir'in nedenlerinde aynı madde ('60,00 TL azaldı').
   Oturumun açık kalması / son adım son-mm1'in alanı — burada iddia edilmedi.
4. **2.5.1'den gelen dosya**: 2.5.1'de mahsuptan sonra silinmiş alış, 2.5.2'ye geçince ön izlemede aynı maddeyle durur (2.5.1'in gerçek koduyla üretilmiş veride denendi).
5. Değişmeyenler: KDV Mahsup Fişi listesi ve 'Mahsuptan Sonra Değişti' durumu (S4) AYNEN; Hesaplanan değişimi / İndirilecek artışı durdurması AYNEN; karşılanmış azalış (Aralık mahsubunda düşülmüş Kasım azalışı),
   azalıştan sonra mahsupsuz ay varken (yalnız 'KDV Mahsubu Yapılmamış' durdurur) ve devirden ÖNCE yapılmış Ocak mahsubunda düşülmüş azalış DURDURMAZ.

## 2. Değişen dosyalar
- `server/lib/devir/preflight.mjs` — `kdvMahsupSonrasiAylar` (azalış kolu; JSDoc), `kdvMahsupSonrasiIletisi` (azalış cümlesi + neden ön cümlesi `AZALIS_NEDEN`), çağrı yerindeki açıklama. RESTART, kodlar, adım üreticisi, Yenile bağlamı DEĞİŞMEDİ.
- `server/lib/devir/plan-reader.mjs` — DEĞİŞMEDİ (çağrı argümanları yeterliydi).
- Yeni: `test/devir-son-o1-kdv-azalis-252.test.mjs`, `test/fixtures/son-o1-v251/` (uret.mjs.txt, destekofis.sqlite.gz, v251.json).
- Beklentisi değişen MEVCUT test: `test/kta2-kdv-mahsup-sonrasi-252.test.mjs` — DOSYA SINIRI dışında (görev metni yalnız yeni test dosyası diyor), ama 'İ AZALDI → []' iddiası S-DKSON-1 = A'nın tam tersiydi
  ve kabulün '4'teki mevcut testler iki TZ YEŞİL' maddesi başka türlü karşılanamazdı → iki iddia güncellendi + karşılanmış azalış iddiası eklendi (aşağıda §5). Ana oturum onaylamalı.
- Belgeler / kanıt: `docs/devir/2.5.2-DEVAM/son-o1-tasarim.md`, `son-o1-rapor.md`; `docs/kanit/2026-12-11/son-o1-is0/`, `son-o1-test/`, `son-o1-mutasyon/`.

## 3. TARAMA tablosu (İş 0 — tasarım notunda tam; iki TZ aynı)
| Senaryo | Taban | Yeni |
|---|---|---|
| Hesaplanan artışı / azalışı, İndirilecek artışı | DURDU | DURDU (aynı) |
| İndirilecek AZALIŞI (O-1) | DURMADI (devirli 40 / 191 −60 / 360 −280 ≠ devirsiz 100 / 0 / −340) | DURDU '60,00 TL azaldı' |
| (c) karşılanmış azalış | durmadı, devirli = devirsiz | aynı |
| (c2) azalıştan sonra mahsupsuz ay | yalnız mahsup-yapılmamış | aynı |
| önceki yıl kaynağı, K yılı mahsupları sonra (onceki-K) | durmadı, uyarmadı (devirli 191 −10) | DURDU '60,00 TL iken 50,00 TL (10,00 TL azaldı)' — BAŞ MİMAR KARARI GEREKİYOR |
| önceki yıl yalnız | durmadı, uyarmadı (devirli 191 −10) | UYARDI 'onceki-yil-kdv-mahsup-sonrasi' |
| (e) devirden önce Ocak mahsubu | durmadı, devirli = devirsiz | aynı |

## 4. Yeni testler — kırmızı nedeni (taban, ayrı kopya `git worktree add --detach … t252-b2`, diskte) ve yeşil (iki TZ)
Tam dosya 12 test (son hâli, f856523): YENİ iki TZ 12/12 GEÇTİ (`son-o1-yeni-son-UTC`, `-Europe-Istanbul`); TABAN iki TZ 9 kırmızı / 3 yeşil (`son-o1-taban-son-*`; önceki ara koşular `-ana-`, `-tum-`).
| Test | Taban (iletiden okunan neden) | Hangi yanlış kod bu testi geçerdi? (ders 59) |
|---|---|---|
| (a) O-1 akışı + devirsiz eş + adımsız S4 | KIRMIZI 'durdurur []' | 'Ocak 40' tek başına ayırt etmez; ayıranlar durdurma, Aralık 100, 191 0, 360 −340 — azalış kolu olmayan kod geçemez |
| (b) dört yön | KIRMIZI ind-azalis null | 'yalnız Hesaplanan / artış' kodu |
| (c) karşılanmış azalış | yeşil (gerileme bekçisi) | 'her azalış durdurur' kodu KIRMIZI olur |
| (c2) mahsupsuz ay varken | yeşil (bekçi) | 'mahsupsuz ay varken de durdurur' kodu iki KDV nedeni verir → kırmızı |
| (d) iki ayda azalış, tutar 100,00 | KIRMIZI 'durdurmalı' | ay ay ayrı yazan kod 40 / 60 yazar → kırmızı |
| (e) kilitli Aralık, ilk adım kilit | KIRMIZI 'durdurmalı' | kilit adımını atlayan kod |
| (f) önceki yıl yalnız → UYARIR | KIRMIZI (uyarıda onceki-yil-kdv-mahsup-sonrasi yok) | 'önceki yıl da durdurur' kodu |
| (f2) onceki-K → DURDURUR | KIRMIZI 'durdurur []' | 'kaynak ayına göre sınıf' kodu UYARIR → kırmızı (BAŞ MİMAR KARARI noktası) |
| (i) 0,01 TL | KIRMIZI 'durdurmalı' | 1 TL eşikli / yuvarlayan kod |
| (j) devirden önce Ocak mahsubu | yeşil (bekçi) | 'yalnız K'ye kadarki mahsuplar' kodu durdurur → kırmızı |
| (g) 2.5.1 gerçek verisi | KIRMIZI 'durdurur []' | 2.5.1 fişinin İndirilecek alanını farklı okuyan kod '60,00 TL' yazamaz |
| (h) Devri Yenile Bitir | KIRMIZI: Bitir state 'done' (azalış geçti) | 'yalnız ön izlemede' denetleyen kod |

## 5. Etkilenen mevcut testler (İş 4; iki TZ)
Liste: görev metnindeki üç `git grep` + `kdv-mahsup` + kaynak tarayıcılar (ders 58) — 45 dosya (`docs/kanit/2026-12-11/son-o1-test/is4-test-listesi.txt`; ham grep `is4-git-grep-listesi.txt`).
Görev metninin greplerinin döktüğü ama koşulmayan (test dosyası değil): test/devir-d3-ileti-katalog.mjs (yardımcı), test/fixtures/d4a10-v251/zincir.mjs.txt (fikstür), test/bagimsiz/** (sürücü — DOKUNULMADI);
e2e (KOŞULMADI — ana oturumda): test/e2e/senaryo-bkt1-bildirim-252.mjs, senaryo-kdv-mahsup-sonrasi-251.mjs, senaryo-ui251-gorunum.mjs, senaryo-d5-devir-252.mjs, senaryo-defter-243.mjs, senaryo-kdv-devreden-251.mjs, senaryo-kdv-zincir-251.mjs.
İlk koşu (c9de189): p0 107/107, p1 182/182 iki TZ GEÇTİ; p2 198/199 iki TZ — tek kırmızı `kta2-kdv-mahsup-sonrasi-252` 'İ AZALDI: ekran Etkin der' (eski kural; S-DKSON-1 = A onu değiştirdi).
Düzeltme (cd48dc0): o iddia azalış satırı bekler (İ 6.000 → 4.000, elle); 'S4 taşıması' iddiası kalan 500 azalışla 5.500 azalış satırı bekler; karşılanmış azalış iddiası EKLENDİ ([]). Düzeltilmiş test tabanda kırmızı (3/4).
P2 YENİDEN (cd48dc0): iki TZ 199/199 GEÇTİ (`son-o1-is4-p2b-*`). Böylece 45 dosyanın hepsi iki TZ'de yeşil (p0 107 + p1 182 + p2 199 = 488 test / TZ).

## 6. Mutasyon (İş 5; ayrı kopya `git worktree add --detach … c9de189`, diskte; iki TZ; yalnız yeni test dosyası — (f2) güçlendirmesinden önceki hâli)
Kanıt `docs/kanit/2026-12-11/son-o1-mutasyon/` (mutantlar.py, kos.sh, her mutant × TZ ham çıktı, ozet.txt). HEPSİ ÖLDÜ, iki TZ aynı:
| Mutant | Değişiklik | Düşen testler (iki TZ) |
|---|---|---|
| m1 azalış kolu yok | `if (false && pending < 0 …)` | (a)(b)(d)(e)(f)(f2)(i)(h)(g) — 9 |
| m2 karşılanmış da durdurur | Σ δ yerine Σ min(0, δ) | (c)(c2)(d) — 3 |
| m3 mahsupsuz ay varken de durdurur | `!unoffsetBetween` kaldırıldı | (c2) — 1 |
| m4 önceki yıl da durdurur | K-yılı süzgeci `===` → `<=` | (f) — 1 |
| m5 tutar ters ('arttı') | `inMinor + pending` → `inMinor − pending` | (a)(b)(d)(f)(f2)(i)(h)(g) — 8 |
| m6 eşik 1 TL | `pending < 0` → `pending < -100` | (i) — 1 |
| m7 (ek) K sonrası mahsup sayılmaz | K'den sonraki artı δ terimi kaldırıldı | (j) — 1 |

## 7. Hız (İş 6)
Yeni SQL / okuma YOK: değişiklik `kdvMahsupSonrasiAylar`'ın bellekteki `months` (KDV Mahsup Fişi ay tablosu — okuyucu zaten okuyor) ve `active` (etkin mahsuplar) listeleri üzerinde; okuyucu (plan-reader) değişmedi.
Saf işlev ölçümü (gösterge; İş 4 koşusu sürerken alındı — ders 52 gereği KABUL ÖLÇÜMÜ DEĞİL): 120 ay × 120 mahsup (10 yıl), 2.000 çağrı: yeni 0,42 ms / çağrı, taban 0,26 ms / çağrı — ön izleme başına bir çağrı → +0,16 ms.
Ön izleme isteğinin süresi değişimi beklenmez; ana oturum birleşim adayında ölçmek isterse yol: Yıl Sonu Devri ön izleme (ders 53 (a)).

## 8. KULLANICIYA SORULMALI
Yok (para kuralı yeni ayrışma çıkmadı; aşağıdaki karar ölçünün sınıfıdır).

## 9. BAŞ MİMAR KARARI GEREKİYOR — azalışın KAYNAĞI önceki yıl, ama devredilen yılın mahsupları azalıştan ÖNCE yapılmış (onceki-K)
Örnek: 2025 Aralık satış 100 + 20, alış 50 + 10, mahsup; 2026 Kasım / Aralık mahsupları; SONRA 2025 alışı iptal (İndirilecek 10 azalır).
- A (UYGULANAN — L kuralı): azalış devredilen yılın son mahsubunda (Aralık 2026) düşülecek tutar sayılır → DURDURUR ('Aralık 2026 … 60,00 TL iken 50,00 TL oldu (10,00 TL azaldı)'); adımlar izlenince Aralık 50, devir; devirli = devirsiz
  (Ocak 40, 191 0, 360 −300 — testte iddia edildi). Dosya: preflight.mjs `kdvMahsupSonrasiAylar` (L = ay sonu ≤ K son etkin mahsup; sınıf L'nin yılı).
- B (kaynak kuralı): azalışın KAYNAK ayı 2025 → yalnız UYARIR, devir sürer; devirli dosyada 191 −10,00 kalır, 360 −290 (devirsiz adımsız: Ocak 50, 191 0, 360 −300 — İş 0 tablosu). Kaynak ayı kesin ayrılamaz (fiş taşınan tutarı saklamaz;
  δ ayın kendi değişimiyle karşılanmış azalışı toplar) → B için `vat_offsets`'e 'taşınan' sütunu (göç — YASAK alan) ya da yaklaşık bir ayrım gerekir.
- Öneri A: netleştirme 1'in ölçüsü ('K'ye kadarki son etkin mahsuptan sonra karşılanmamış azalış') A'yı verir; B devirli ≠ devirsiz bırakır (O-1'in kendisi). Testi (f2).

## 10. Sürücü etkisi (test/bagimsiz — DOKUNULMADI)
`karsilastir.py` DEVIR_KOD 'kdv-mahsup-sonrasi-degisti' → DEVIR_KDV_MAHSUBU (eşleme var; kod değişmedi). Senaryo girdilerinde (yalnız girdi JSON'ları okundu, beklenen / model dosyaları OKUNMADI)
'son kdv_mahsup'tan sonra azaltabilecek olay (ters / sil / duzenle / iptal / alis_iade_faturasi / fis_ters / geri_yukle) ve ardından devir / devri_yenile arayan kaba tarama tek aday verdi:
`rastgele-1.json` (mahsup olay 857, ters 872 → devri_yenile 877). Ters kayıt İndirilecek'i azaltıyorsa programın ön denetimi artık durdurabilir → sürücü karşılaştırmasında fark çıkabilir (ana oturum bakar).
s188-b18 (Hesaplanan artışı) etkilenmez.

## 11. SONRAKİ SÜRÜME (2.5.3)
- KDV Mahsup Fişi listesinde karşılanmamış azalışın görünmesi (bugün 'Etkin' — S4; görev metni gereği değiştirilmedi): kullanıcı ekranda neden göremeyebilir; ileti açıklıyor.
- Kaynak ayına göre sınıf (B) istenirse `vat_offsets`'e taşınan tutar sütunu.

## 12. DOĞRULANMADI / DENENMEYEN
- e2e (yukarıdaki yedi senaryo), tam `npm test`, komşu taraması, kâhin / sürücü karşılaştırması, gerçek veri, ekran yürüyüşü — ANA OTURUMDA (görev metni).
- D-2 (ikinci durdurma): (c2)'de yalnız 'kdv-mahsup-yapilmamis' iddia edildi; azalış satırı + Hesaplanan değişimi aynı ayda tek satırda birleşir (L zaten (1) kolundaysa ikinci satır açılmaz) — ayrı test yok.
- Windows (CI'de görülecek; dosyaya dokunan yeni test yok — fikstür gunzip ile geçici klasöre).

## 13. CI listesine eklenecek
Yok — yeni dosya `test/**/*.test.mjs` deseninde (`npm test` kendiliğinden alır); yeni e2e yok.

## 14. Kılavuz metni önerisi (kılavuza DOKUNULMADI)
"KDV mahsubunu yaptıktan sonra o aya ya da önceki aylara ait bir alış faturasını sildiyseniz ya da iptal ettiyseniz, Yıl Sonu Devri ön izlemesi durur. KDV Mahsup Fişi Oluştur penceresinde son mahsubu Geri Al ile geri alıp yeniden mahsup edin, sonra ön izlemeyi yeniden başlatın."

## 15. Commit listesi (t252-b2..; İş 1 ve 2 aynı dosyada olduğu için TEK commit)
68b27c9bf İş 0 · 18821eca3 İş 1 + 2 · 60c4dedf2 İş 3 (a)–(j) · c39607af8 İş 3 (g)(h) · c9de18934 İş 4 liste · cd48dc0f8 İş 4 mevcut test beklentisi · f85652361 İş 4–6 kanıt + (f2) · 5aa9cf310 Kanıt İş 5 · (bu rapor commit'i)
`git diff t252-b2 --stat`: preflight.mjs (+/− 48), yeni test + fikstür, belgeler / kanıt; DOSYA SINIRI dışı TEK dosya `test/kta2-kdv-mahsup-sonrasi-252.test.mjs` (§2 gerekçe).

## 16. Ana oturumun yeniden koşacağı komutlar
```
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC node tools/kanit.mjs kos son-o1-yeni -- node --test test/devir-son-o1-kdv-azalis-252.test.mjs test/kta2-kdv-mahsup-sonrasi-252.test.mjs
HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul node tools/kanit.mjs kos son-o1-yeni-ist -- node --test test/devir-son-o1-kdv-azalis-252.test.mjs test/kta2-kdv-mahsup-sonrasi-252.test.mjs
# taban kırmızısı: git worktree add --detach <kopya> t252-b2; yeni test dosyası + test/fixtures/son-o1-v251/ kopyaya; aynı komut (beklenen 9 kırmızı / 3 yeşil: c, c2, j)
# komşular: docs/kanit/2026-12-11/son-o1-test/is4-test-listesi.txt (45 dosya); mutasyon: docs/kanit/2026-12-11/son-o1-mutasyon/kos.sh (MUT kopyası yolu içinde)
# e2e (ana oturumda): senaryo-kdv-mahsup-sonrasi-251, senaryo-bkt1-bildirim-252, senaryo-ui251-gorunum, senaryo-d5-devir-252, senaryo-kdv-devreden-251, senaryo-kdv-zincir-251, senaryo-defter-243
```
