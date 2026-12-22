ANA YANIT HAZIR: faf2d57d1 (kâhin: model + senaryolar + mutantlar + README) / 5077f3e01 (kanıt) (05:46 UTC)

# KB-2 — Muhasebe / devir kâhini bakımı 20 / K-D 8 — rapor

SÜREN KOŞU: yok — bütün işler bitti (son koşu: TAM mutasyon UTC, 5 parça, 06:03–06:59 UTC, 467 / 467 öldü).

## Sonuç (5–6 cümle)
Girdinin dört kuralı kâhine işlendi: mahsuptan sonra alış iadesinin (azaltan eş) SUS'u kalktı, artık RET (İ20-1); "K+1 mahsubu karşıladı" istisnası kâhinde hiç yoktu, yeni senaryolarla tutuldu (İ20-2);
K−1'in mahsuplu ayında düşülmemiş İndirilecek KDV azalışı devri durdurur ve K'nin Aralık mahsubu bu artığı düşer (İ20-3, yeni kural); KS39-1 SUS'u kalktı, s193d artık değerle (İ20-7).
Açık iade kaleminin belge günü (İ20-5) ve şüphelinin kalem kalem devri (İ20-6) kâhinde ZATEN vardı; kararın verisiyle yeni senaryolar eklendi. 20 yeni elle senaryo + s193d güncellemesi;
kâhin testi iki saat diliminde 400/400. Yeni 10 mutant (B180–B189) iki TZ'de 10/10 BEKLENEN senaryolarla öldü; eski kâhinde (t253-taban) yeni senaryoların 5'i kırmızı (beklenen nedenle),
16'sı "zaten var". Ana yanıttan sonra: G3'te yalnız s193d değişti (rastgele tohum 1–20 değişmedi); §5.1 / 5.2 ve §7 rastgele bölümü işlendi (öz test 403/403 iki TZ);
TAM mutasyon (UTC) 467 / 467 öldü. Para / kilit kuralı ayrışması kodlanmadı: 6 soru KULLANICIYA SORULMALI'da (kb2-1 programla bilinen ayrışma; kb2-6 BM35-1 ↔ iki kullanıcı kararı).

## Madde madde yorum (ayrıntı: `test/bagimsiz/muhasebe/README.md` "Kâhin bakımı 20 / K-D 8", İ20-1 … İ20-12 — koddan önce, commit 68e2b4a6c)
- **1.1 S-DKSON-1 = A (İ20-1):** İ16-1'in bakiye ölçüsü azalışı zaten durduruyordu (iptal kolu bugün de RET); yalnız İ18-6 SUS'u alış iadesi kolunu örtüyordu → SUS kalktı. `BakimB18.test_B18_mahsuptan_sonra_alis_iadesi_susar`
  beklentisi SUS → RET `DEVIR_KDV_MAHSUBU` ["2026-12"] (test adı aynen).
- **1.2 S-KDVB-1 = A (İ20-2):** zaten var (V-01 yalnız kendi ayı; EK-1 M8-4 / §4 (10)). Yeni senaryolar (a1, a2, b1, b2) + devirsiz eşleri.
- **1.3 S-O1K-1 = A (İ20-3):** (i) K−1 yılının kendi etkin mahsup fişi olan ayında 191 dönem etiketi EKSİ → RET, `aylar` = azalışın ayı (K aylarıyla tek listede, artan); (ii) Y yılının ARALIK mahsubu
  Y−1'in bu artığını ayrı satırla (A 191, dönem = azalışın ayı) düşer; (iii) mahsupsuz önceki yıl ayı ve K−1'in 391 / artı 191 artıkları DEĞİŞMEZ (bilgi). K−2 ve öncesi SUS.
- **2 S-BRLD-1 / S-BRLD-2 = A (İ20-5 / İ20-6):** zaten var; kararın verisiyle s203a/b, s204a/b.
- **3 KS39-1 = A (İ20-7):** SUS kalktı; `etkin_kilit` (min) aynen → ayrı kalem geri döner.
- **4 S7B1-B (İ20-8):** yalnız cümle, üç yerde (İ19-5, BİLİNEN SINIFLAR, SÜRÜCÜ İÇİN bakım 19 — üçüncüsü "aynı anlamdaki söz"). G3'te 0 satır.

**Okuma sayıları:** 1.3 ileti ayı TEK (karar kaydı AYNEN "ileti azalışın ayını ve tutarını söyler" → `aylar` azalışın ayı); 2 şüpheli dağılımı TEK (EK-1 M13 A — M1 (a) sırası, vadesi ilk gelen önce);
5.1 (d) yuvarlama İKİ (kitap G-1 bölmeyi konusu dışında sayar; matrah önce 833,33 + 166,66 ↔ KDV önce 833,32 + 166,67 — 999,99 TL %20) → KULLANICIYA SORULMALI kb2-4, kâhinde bölmeye bağlı alan yok.

**Kod sırasında netleşen (README'de ayrı alt bölüm; tablo değişmedi — ders 40):** yorum tablosunun yeni SUS (1)'i ("Aralık dışı mahsup") KODLANMADI — düşme kuralı yalnız ARALIK mahsubuna bağlı
(Aralık dışı ay V-01 / M8-2 / §4 (10) — tek okuma); SUS'a bağlansaydı 1.2'nin Ocak mahsuplu senaryoları (s198 / s199) SUS'a düşerdi. "K'nin son mahsubu Aralık değil" uç durumu kb2-5'te soruldu.

## SÜRÜCÜ İÇİN
- `DEVIR_KDV_MAHSUBU` reddinin `aylar` alanı K−1'in mahsuplu azalış ayını da taşır (azalışın ayı; ör. "2025-12"). Programın iletisindeki "yeniden yapılacak mahsubun ayı" (K'nin Aralık'ı) adım
  bilgisidir — kâhinde alan yok.
- K'nin Aralık KDV mahsup fişi K−1'in eksi 191 artığını ayrı satırla içerebilir (dönem etiketi azalışın ayı); fiş satırları hesap + tutar toplamıyla eşlenmeli.
- İ18-6 SUS'u ve KS39-1 SUS'u kalktı: sürücüde bu iki sınıf için "kâhin susar" ayrımı varsa kaldırılmalı (s201b sınıfı RET; s193d değerle).
- 5.1 (d): kâhin kalemsiz iadenin M / K'sini senaryodan alır; bölme yuvarlamasına bağlı alan yok — program ↔ kâhin karşılaştırmasında bu sınıf adıyla ayrılmalı (kb2-4 yanıtına kadar).
- BİLİNEN AYRIŞMA (kb2-1): girdi 1.1'in ölçümüne göre program devirsiz dosyada mahsuptan sonraki Aralık azalışını Ocak mahsubuna ekliyor ("Ocak ödenecek 100"); kâhin EK-1 M8-4 / §4 (10) ile Ocak
  mahsubunda Aralık artığını DÜŞMEZ (Ocak 40, Aralık 191 −60 kalır). Yeni senaryolar bu ara durumu bilerek adımlarla (Geri Al + yeniden) kapatır; adımsız devirsiz dosyada karşılaştırma bu sınıfta
  fark verir — kb2-1 yanıtına kadar adıyla ayrılmalı.

## SUS'tan ÇIKAN / SUS'a DÖNEN anahtarlar (G3 tam dökümüyle doğrulandı — aşağıda)
- SUS'tan ÇIKAN: İ18-6 sınıfı (K yılının mahsuplu ayına mahsup fişinden sonra alış iadesi + devir) — `redler`, sonraki devir dalının bütün alanları (B18 testi; s201b). KS39-1: s193d `g` (gecikmiş), `af` (Açık Faturalar), yeni ara rapor `af1`.
- SUS'a DÖNEN: devirde K−2 ve öncesinin mahsuplu ayında eksi 191 artığı (yeni; senaryo yok — kb2-2). G3'te SUS'a dönen kayıtlı koşu 0.
- Tam liste (G3): s193d:A — `raporlar/g` (cari, tarih, gecikmiş 10000, şüpheli 0, detay/0 kalem `odeme:PI2` vade 2026-11-05 kalan 10000), `raporlar/af` ([]), `susmalar/0` ve `susmalar/1` (KD3-1a, af / g) kalktı. Başka anahtar yok.

## Yeni senaryolar ve DERS 59 TABLOSU
| Senaryo | Kural | Elle beklenen (özet) | Hangi yanlış kod geçerdi → kırmızı |
|---|---|---|---|
| s193d (güncel) | İ20-7 | ara `af1` [F2 100]; son g/gecikmiş 100, af [], 120\|C1 100 | B182 (SUS geri) g/af None; B183 (kalkan kalem kalıcı) son af [F2 100]; B174 (yazılış kilidi) af1 [] |
| s198a1 / a1d | İ20-2 (a) | d1 RET ["2026-12"]; adımlardan sonra 360 −300, 190 40, 320\|T1 −480 | B181 (K+1 mahsubu karşılar), B184 (artış 80 ≥ 60 karşılar) d1'i geçirir; B187 d2'yi reddeder |
| s198a2 / a2d | İ20-2 (a) | d1 RET; adımlardan sonra 360 −320, 190 0, 320\|T1 −120 | B181; B184 AYIRMAZ (20 < 60 — bilerek, a1 ↔ a2 ölçüyü ayırır); B187 |
| s199b1 / b1d, b2 / b2d | İ20-2 (b) | d1 RET ["2026-12"]; 360 −340 (b1) / −320 (b2) | B181; B187 |
| s200 / s200d | İ20-3 (i)(ii) | d1 RET ["2025-12"]; Aralık yeniden → 360 50; d2 geçer, bilgi yok; 360 −220 | B185 (yalnız bilgi) d1'i geçirir; B186 (Aralık düşmez) d2 reddi / 191 −10; `aylar`a 2026-12 yazan okuma |
| s201a | İ20-1 (iptal) | d1 RET; d2 _YA_IPTAL | B187; (B180 AYIRMAZ — iptal kolu bakım 18'de de RET'ti) |
| s201b | İ20-1 (alış iadesi) | d1 RET; adımlardan sonra 360 −260, 320\|T1 −240 | B180 (SUS) AssertionError; B187 |
| s202e1 | karşı örnek (artış) | RET; 360 −220 | B187 |
| s202e2 | karşı örnek (azalış mahsuptan önce) | ret yok | her iptali sayan kod |
| s202e3 | karşı örnek (mahsupsuz önceki yıl) | bilgi ["2025-12"], 391 −20 açılışta | B170 |
| s202e4 | İ20-3 (ii) adımsız | ret yok, bilgi yok, 360 −220 | B186; "Kasım düşer" okuması AYIRAMAZ (yıl sonu aynı — bilerek) |
| s203a / s203b | İ20-5 | açık kalem `iade:R1` belge_tarihi 2026-12-16, gecikmiş 120 | B189 (devir günü); B179 (net satıra katar) |
| s204a / s204b | İ20-6 | şüpheli kalemler [F1 1.000 20.08, F2 500 20.11]; gecikmiş 500 | B188 (tek satır); orantılı / en yeni önce kalemler kırmızı |

## Mutant tablosu (yeni B180–B189; iki TZ, `MUTASYON_ARALIK=457:467`; kanıt `docs/kanit/2026-12-12/kb2-mutasyon-yeni-{utc,ist}`)
| Mutant | UTC | İstanbul | Öldüren testler (beklenen) |
|---|---|---|---|
| B180 azaltan eşte SUS | ÖLDÜ | ÖLDÜ | test_B18_mahsuptan_sonra_alis_iadesi_susar, s201b |
| B181 karşılama | ÖLDÜ | ÖLDÜ | s198a1, s198a2, s199b1, s199b2 |
| B182 KS39-1 SUS geri | ÖLDÜ | ÖLDÜ | s193d |
| B183 KS39-1 = B (kalıcı) | ÖLDÜ | ÖLDÜ | s193d |
| B184 sonradan artış karşılar | ÖLDÜ | ÖLDÜ | s198a1 (a2 bilerek ayırmaz) |
| B185 K−1 yalnız bilgi | ÖLDÜ | ÖLDÜ | s200 |
| B186 Aralık K−1 artığını düşmez | ÖLDÜ | ÖLDÜ | s200, s200d, s202e4 |
| B187 adımlardan sonra da durdurur | ÖLDÜ | ÖLDÜ | 9 test (s188, s198a1, s198a2, …) |
| B188 şüpheli tek satır | ÖLDÜ | ÖLDÜ | s204a, s50 |
| B189 açık iade günü devir günü | ÖLDÜ | ÖLDÜ | s203a |
Kaldırılanlar (gerekçe `mutasyon.py` satır içinde): B158 (parçası — KS39-1 raise'i — kalktı; kalan PosIadeSus senaryo hatası yolu, eşdeğer), B171 (İ18-6 SUS'u kalktı; tersi B180), B175 (KS39-1 SUS'suz yol kural oldu; tersleri B182 / B183). Liste 460 → 467.

## TAM mutasyon (yalnız UTC; `MUTASYON_HIZLI=1`, `MUTASYON_PARALEL=3`; kanıt `kb2-mutasyon-tam-utc-p1 … p5`)
| Parça | Süre · çıkış · sonuç |
|---|---|
| p1 0:90 | 918 sn · 0 · 90 / 90 öldü |
| p2 90:180 | 632 sn · 0 · 90 / 90 öldü |
| p3 180:270 | 489 sn · 0 · 90 / 90 öldü |
| p4 270:360 | 373 sn · 0 · 90 / 90 öldü |
| p5 360:467 | 994 sn · 0 · 107 / 107 öldü |
Toplam 467 / 467 öldü, yaşayan 0 (temel: 397 test, 0 kırmızı; yük 6–7 / 4 çekirdek — başka ajanların koşuları). İstanbul'da tam mutasyon koşulmadı (görev: yalnız UTC); yeni 10 mutant iki TZ'de koşuldu.

## Eski kâhin kırmızısı (t253-taban modeli + yeni senaryolar; iki TZ çıktısı AYNI; kanıt `kb2-eski-kirmizi-{utc,ist}`, betik `kb2-eski-kirmizi-betik.py`)
| Senaryo | Eski kâhinde | Neden (okundu) |
|---|---|---|
| s193d | KIRMIZI | g / af None — KS39-1 SUS (eski kural) |
| s200 | KIRMIZI | eski: d1 geçer (K−1 yalnız bilgi), sonra Geri Al kilitli dönem RET — yeni kuralın yokluğu |
| s200d | KIRMIZI | eski: 360 −210, 191 −10 (Aralık mahsubu K−1 artığını düşmez) |
| s201b | KIRMIZI | AssertionError İ18-6 SUS |
| s202e4 | KIRMIZI | eski: açılışta 191 −10 + bilgi ["2025-12"] |
| s198a1/a1d/a2/a2d, s199b1/b1d/b2/b2d, s201a, s202e1/e2/e3, s203a/b, s204a/b | YEŞİL | zaten var (İ16-1 + M8-4; İ16-15 / İ17-7; M13 / s50) — ders 59 dişleri mutantlarla gösterildi |

## G3 özeti (eski t253-taban kâhini ↔ yeni; bütün elle senaryolar × dallar + rastgele tohum 1–20 devirli / devirsiz; kanıt `kb2-g3`, betikler `kb2-g3-dok-betik.py` / `kb2-g3-karsilastir-betik.py`)
- Ortak koşu 293: bütünüyle SUS'tan çıkan 0, SUS'a dönen 0, değeri değişen YALNIZ s193d (23 yaprak): `raporlar/g` None → gecikmiş 100 (kalem `odeme:PI2`, vade 05.11), `raporlar/af` None → [],
  `susmalar` KD3-1a × 2 (af, g) KALKTI; `raporlar/af1` (yeni ara rapor — senaryo eki, model değişikliği değil).
- Rastgele tohum 1–20 (devirli + devirsiz, 40 koşu): HİÇBİR yaprak değişmedi — yeni kurallar (İ20-3 düşme / durma) rastgele akışta emilim yaratmıyor.
- Yalnız yeni: 20 yeni senaryo (yukarıdaki tablo). Bakım 18'in İ18-6 SUS'lu sınıfının kayıtlı senaryosu yoktu (yalnız B18 birim testi) → G3'te 0 satır.
- Ana yanıttan sonraki değişiklik (s176 olay sırası) beklenenleri değiştirmedi (tek.py: s176a / s176b TAMAM).

## §5.1 / 5.2 (ayrıntı README "Ana yanıttan sonra — girdi §5.1 / 5.2 ve §7")
- (a) s176a / s176b: konu numara değil → olay sırası düzeltildi (satış tarafı önde); beklenen DEĞİŞMEDİ.
- (b) s169 `yedekten: true`: tanım VAR (İ16-9 — 2.5.1'de yapılmış kilit açma, yalnız kurulum). Güncel kuralla (S-KLDK-1 = A) aynı adım RED (`KILIDI_AC_DUZELTME_FISI`; s157 / KD2-8 ailesi). Kâhin değişmedi; SÜRÜCÜ: yalnız 2.5.1'in gerçek koduyla kurulabilir, yoksa DENENMEYEN.
- (c) BM35-1: KODLANMADI — iki KULLANICI kararıyla çelişiyor (S-K4B3-2 = B: iade küçültmesi ASIL yazılış kilidi; S-T2-1 = B (ii): devirsiz eşte Mahsup Et yazılış kilidiyle) → kb2-6 + BAŞ MİMAR KARARI GEREKİYOR. Ayrı kopyada DENEY (yalnız bilgi): bağ kilidi güncel kilide çevrilince 18 test kırmızı (s67, s73, s136a, s137a, s137c, s138a, s149a, s149b, s155, s156, s160, s162, s197, ST21 × 2, KD3_AF, KD3 rastgele, Dosyalar).
- (d) s186a / s186b: iki okuma s186'nın kalemsiz iadelerinde AYNI kuruş (150 = 125,00 + 25,00; bölme tam) → SUS gerekmez, beklenen değişmedi; programdaki kuruş farkının nedeni bölme sırası değil — DOĞRULANMADI. Kural sorusu kb2-4.
- (e) s138b / s149c: kâhin altı senaryonun hiçbirinde red vermiyor; hepsi aynı aile (K sonrası Mahsup Et ↔ K öncesi belge; S-T2-1 = B) ve KABUL. "S-KSEML-1" metni kâhinin kaynaklarında YOK → DOĞRULANMADI; red programda görülüyorsa ayrışma, metin sonraki bakıma girdi.
- 5.2 KG-12: zincir VAR (s134, s135, s142, s156 + yeni iki devirli senaryolar); değişmezler zaten her koşuda; açık öz test eklendi `BakimB20.test_KG12_cok_yilli_arsiv_degismezi`.

## §7 rastgele bölümü (kanıt `kb2-rastgele-b20-{utc,ist}`, betik `kb2-rastgele-b20-betik.py`; öz test `BakimB20`)
| Tohum | Yol | Olay (işlem) | Süre UTC / İstanbul | Sonuç |
|---|---|---|---|---|
| 23 | adımlı (iptal → Geri Al → yeniden mahsup → devir) | 462 (452) | 2,4 / 2,3 sn (devirli + devirsiz) | geçti, devirli = devirsiz |
| 23 | adımsız (devire kadar) | 428 | 0,9 / 0,9 sn | RET DEVIR_KDV_MAHSUBU ["2026-12"] |
| 29 | adımlı | 477 (467) | 9,6 / 9,2 sn | geçti, devirli = devirsiz |
| 29 | adımsız | 433 | 3,5 / 3,4 sn | RET DEVIR_KDV_MAHSUBU ["2026-12"] |
Kapsanmayan (DENENMEYEN — üretici tek yıl kurar): K+1 mahsubu devirden önce yolu, K−1 ayı, çok kalemli şüpheli devri, kilit geri alınıp yeniden konan POS iadesi (hepsi elle senaryolarda).
Eski kâhin kırmızısı: B20 rastgele testleri eski üreticide `B20_TOHUMLAR` olmadığı için koşamaz; kural olarak eski modelde de iptal kolu RET'ti (İ16-1) — bu testler regresyon / akış testidir, yeni kuralın dişi değil (dişler B180–B189). Kâhin testi 403/403 iki TZ (`kb2-test2-{utc,ist}`).

## KULLANICIYA SORULMALI (kâhin bu durumlarda SUSAR ya da kodlamadı; para kuralı — ders 43)
1. **kb2-1 — Devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si Ocak mahsubuna eklenir mi?** (girdi 1.1'in ölçümüne göre program ekliyor: Ocak ödenecek 100; kâhinin yazılı kuralı EK-1 M8-4 / §4 (10): Ocak mahsubu dönemi ≤ Aralık satırı içermez → Ocak 40, Aralık 191 −60 kalır.)
   A (ÖNERİ): eklenmez — düzeltme yalnız o ayın mahsubunu Geri Al + yeniden mahsupla (S4 A); devirli ve devirsiz dosya aynı kuralla. B: eklenir (programın bugünkü devirsiz davranışı) — kâhinin M8-4'ü değişir. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı.
2. **kb2-2 — Devirde K−2 ve öncesinin mahsuplu ayında düşülmemiş İndirilecek KDV azalışı.** A (ÖNERİ): K−1 gibi devri durdurur (aynı neden; düşen fiş — o yılın Aralık mahsubu kilitli olabilir, adım yolu yazılmalı). B: yalnız bilgi. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı. (Kâhin bugün SUSAR.)
3. **kb2-3 — K−1'in mahsuplu ayında mahsuptan sonra Hesaplanan KDV değişimi ya da İndirilecek ARTIŞI** (karar yalnız azalışı söyler; kâhinde bugün yalnız bilgi — s189 aynen). A: K'deki gibi devri durdurur (S-DKD2-2 = A simetrisi). B (ÖNERİ): bilgi kalır (karar yalnız azalışı durdurdu). C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı.
4. **kb2-4 — Kalemsiz iadede KDV dahil tutarın bölünmesi (5.1 (d)).** Örnek 999,99 TL %20: A (ÖNERİ): matrah önce yuvarlanır, KDV = toplam − matrah (833,33 + 166,66). B: KDV önce yuvarlanır (833,32 + 166,67). C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı.
5. **kb2-5 — K'nin Aralık mahsubu yoksa K−1 artığını hangi mahsup düşer?** A (ÖNERİ): kâhindeki gibi yalnız Aralık mahsubu (Aralık hareketi yoksa da yapılabilir); devir iletisi "Aralık mahsubunu yapın" der. B: K'nin son yapılmış mahsubu düşer. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı.
6. **kb2-6 — Bağ / iade / Mahsup Et'in kilit ölçüsü (BM35-1 ↔ S-K4B3-2 = B ve S-T2-1 = B (ii)).** Baş mimar kararı BM35-1 "bağ / iade / Mahsup Et için GÜNCEL kilit" diyor; kullanıcının
   S-K4B3-2 = B kararı iade küçültmesinde ASIL YAZILIŞ kilidini, S-T2-1 = B (ii) devirsiz eşte Mahsup Et'in yazılış kilidini söylüyor. A: GÜNCEL kilit her bağda (iade küçültmesi ve Mahsup Et
   dahil; iki eski karar bu ölçüde değişir — 18 öz test beklentisi yeniden hesaplanır). B (ÖNERİ): GÜNCEL kilit yalnız Kapatılacak Fatura / kart tahsilatı bağında; iade küçültmesi
   (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B) yazılış kilidinde kalır; S19 karşılıksız yazım anında. C: Uç durum böyle kalsın (BİLİNEN SINIR) — iki kâhin bu sınıfta farklı sayı verir (KS35-1 / BM35-1 aynen).
   Yaygın programlarda: okunmadı. (Kâhin bugün yazılış kilidinde — DEĞİŞMEDİ.)

## BAŞ MİMAR KARARI GEREKİYOR
- BM35-1 kâhine uygulanamadı: iki kullanıcı kararıyla çelişiyor (kb2-6). Baş mimar ya BM35-1'i daraltır (öneri B) ya da soruyu kullanıcıya götürür; yanıta kadar kâhin yazılış kilidinde.
- "S-KSEML-1 = A" metni kâhine verilmedi (5.1 (e)): bir sonraki bakım girdisine metin olarak eklenmeli.

## SONRAKİ SÜRÜME
- Rastgele üreticiye çok yıllı (K−1) akış: K−1 mahsuplu ayın azalışı ve K+1 mahsubunun devirden önce yazıldığı yol yalnız elle senaryolarda (programı etkilemez — test kapsamı).
- Rastgele üreticiye çok kalemli şüpheli devri ve kilit geri alınıp yeniden konan POS iadesi (elle s204 / s50 / s193d'de var).
- B20 rastgele testleri yeni kuralın dişi değil (eski kâhinde de RET / geçer — regresyon); diş B180–B189'da.

## DOĞRULANMADI
- Programın adımlardan önceki K+1 (Ocak) ara mahsup tutarı (kb2-1 ile aynı sınıf) — kâhin programı koşmaz.
- 5.1 (d): programdaki s186 kuruş farkının nedeni (kâhinin iki okuması s186'da aynı kuruşu verir).
- 5.1 (e): "S-KSEML-1 = A" metni yok — s138b / s149c'nin programdaki reddi kâhinle karşılaştırılamadı.
- 5.1 (c) BM35-1 deneyi ayrı kopyada yalnız bilgi (18 test); kodlanmadı, kanıt kaydı alınmadı.

## DENENMEYEN
- Ana oturuma bırakılanlar: tam npm test, `npm run test:kahin-defter` / `test:surucu-muhasebe` (kâhin ↔ program), komşu taraması.
- Komşu listesi (`git grep` — yalnız ad): `.github/workflows/ci.yml`, `package.json`, `test/bagimsiz/muhasebe-surucu/{kos.mjs, program.mjs, karsilastir.py, devir_yeniden_uret.py}`, `test/bagimsiz/cari/KARARLAR.md` (okunmadı; yalnız adı).
- Devir ret iletisinin dört alanı (kâhinde yalnız `aylar`), K−2 azalışı (SUS, kb2-2), K'nin Aralık mahsubu olmayan sınıf (kb2-5), Alacak Yaşlandırma / Mutabakat Testi (§6), tam mutasyon İstanbul TZ'de.
- s169 `yedekten` kilit açması sürücüde ancak 2.5.1'in gerçek koduyla kurulabilir.

## Commit listesi
- 68e2b4a6c yorum tablosu (İ20-1 … İ20-12)
- faf2d57d1 model, elle senaryolar, mutantlar, README
- 514c12ab1 Kanıt: test (iki TZ) + eski kırmızı
- 3a4465c7f rapor taslağı
- 5077f3e01 Kanıt: yeni mutantlar
- 0d57ffd6f rapor: ANA YANIT HAZIR
- 02bd80e8e Kanıt: G3
- 2077b8d5d §5.1 / 5.2 ve §7 (s176 sırası, BakimB20, uretici B20, README)
- b1dd471fd Kanıt: test 403/403 + rastgele
- 75642160e rapor: G3, §5, §7, kb2-6
- 2a6ebabec, e60570c0a, 109d839b7, 833c3f89c, 0e13c9e94 Kanıt: tam mutasyon p1–p5
- 9b1c6e319 README kanıt özeti + DENENMEYEN / BİLİNEN SINIRLAR
- fec6fd334 rapor son hâl
- Yedek dalı `claude/ajan-253-kb2` ucu: bu satırı ekleyen commit (`git ls-remote origin claude/ajan-253-kb2` ile okunur; bir önceki uç fec6fd334).

## Ana oturumun yeniden koşacağı komutlar
```
TZ=UTC python3 -I -B test/bagimsiz/muhasebe/test_model.py
TZ=Europe/Istanbul python3 -I -B test/bagimsiz/muhasebe/test_model.py
MUTASYON_ARALIK=457:467 TZ=UTC python3 -I -B test/bagimsiz/muhasebe/mutasyon.py
MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 MUTASYON_ARALIK=0:90 TZ=UTC python3 -I -B test/bagimsiz/muhasebe/mutasyon.py   # … 90:180, 180:270, 270:360, 360:467
python3 -I -B test/bagimsiz/muhasebe/uret_beklenen.py --denetle
TZ=UTC python3 -I -B docs/kanit/2026-12-12/kb2-rastgele-b20-betik.py test/bagimsiz/muhasebe
# G3: eski klasörde ve yenide kb2-g3-dok-betik.py <klasör> <çıktı.json> 1 … 20, sonra kb2-g3-karsilastir-betik.py <eski.json> <yeni.json>
# eski kırmızı: git archive t253-taban test/bagimsiz/muhasebe | tar -x -C <ayrı klasör>; yeni senaryolar_elle.py'yi o klasöre kopyala;
python3 -I -B docs/kanit/2026-12-12/kb2-eski-kirmizi-betik.py <klasör>/test/bagimsiz/muhasebe s193d s198 s199 s200 s201 s202 s203 s204
```
