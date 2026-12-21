# P1d raporu (2.5.3; ajan p1d; PARA ÇEKİRDEĞİ)

ANA YANIT HAZIR: 0b5a7c31e (04:55 UTC 18.12.2026) — düzeltme + 5 hücre (D1–D5); sonra D6 (yedek / geri yükleme) d8d1d5231. Kod farkı t253-p1d-taban..HEAD yalnız server/routes/plans.mjs, server/routes/invoices.mjs (+ yeni test).

SÜREN KOŞU: yok (hepsi bitti; kanıt docs/kanit/2026-12-18/p1d-*).

## 1. Değişen gözlenebilir davranış (önce → sonra)
Kurgu: cari, 01.12.2026 fatura 900 (3 adet), Mevcut Borç kartı 900 (3 × 300; vade 01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12.2026, 10.01.2027 tek adet iade (300).
- **Dönem Kilidi kaldırılınca** (ya da faturanın gününden geriye — 30.11 — alınınca) kart penceresi / cari kartı: kart 900 → 600 (iki sürümde de). P1c kartı SONDAN kesiyordu (kalan 01.02 + 01.03) → 15.03'te cari **gecikmiş 600**. Şimdi kart iadenin KAYDINDAN kesilir: iade yazıldığı anda kilit yokken kesilecek taksit (vadesi en önce gelen açık taksit — kartın kendi tahsilatlarına göre) → kalan 01.03 + 01.04 → **gecikmiş 300** (P1c tabanı ve kâhin 300). Kaydın karşılamadığı artan (varsa) sondan.
- **Kilit yeniden aynı / ileri güne (31.12) alınınca**: P1c'de kart 600'de kalıyordu → şimdi **ilk kilitteki hâline** döner: Toplam 900, Tahsil Edilen, İade ile Kapanan, Kalan ve taksit satırları (sıra, vade, tutar, ödenen) ilk kilitteki gibi (d71 IK: k1 900 / k2 600 / k3 900; Ödenen 300, Kalan 300, gecikmiş 0, bakiye 300).
- Kilit 31.12 → 30.11 (kart 600) → kaldır: kart **ikinci kez kesilmez** (600); → 31.12: 900 (ilk kilitteki hâl); → kaldır: yeniden 600 (aynı kayıtla, aynı taksit).
- 'Fazlasını Avans Yaz'lı 700'lü kartta (k43-04 kurgusu) kilit kalkar (Toplam 600, Kalan 0, Ödenen 700) → yeniden 31.12: Toplam 900, Kalan 0, Ödenen 700 — kilitteki görünümün aynısı; bakiye −100, kasa değişmez.
- Yedek: kilit kalkık hâlde alınan yedek geri yüklenince açılış kartı ikinci kez kesmez; sonra kilit 31.12 → ilk kilitteki hâl (D6).
- DEĞİŞMEYEN: kasa, cari bakiyesi, muhasebe fişi; kilit hâlâ faturayı kapsıyorsa (k40-16 / k40-17) hiçbir şey; faturanın kendi kartı (heldCutItems yolu, P1); kayıtsız iade (P1c'nin yazdığı, keptCoverItems'sız) P1c'deki gibi sondan. Devir iletileri ve "Devir Neden Durdu" cümlelerine dokunulmadı.

## 2. Değişen dosyalar
- server/routes/plans.mjs — `shrinkTail(user, planId, amount, note, { log, list })`: `list` verilirse önce kayıttaki taksitler (kayıt sırasıyla; her taksitten en çok kaydın payı ve taksitin tutarı; ödenmişin altına da), yalnız artan sondan. `list` yoksa AYNEN (cutPlan "tail").
- server/routes/invoices.mjs —
  - `retarget`: keptCovers'la birlikte `keptCoverItems = { [kart]: [{ id, seq, dueDate, note, take }] }` (plans.cutTargets(kart, pay) — yazım anında kilit yokken kesilecek taksitler); Düzenle'de `keptCut` düşer (undoReturnCuts kesintileri zaten geri büyüttü).
  - `relockCovers`: kilit asıl faturayı kapsamıyorsa ve `keptCut[kart]` yoksa → shrinkTail(list = kayıt); kesinti coverCuts / coverCutItems'a VE `keptCut[kart] = { cut, items }`'a; **keptCovers SİLİNMEZ** (sınıfı kuyruk ve assertRoom zaten kilitle ölçer). Kilit yeniden kapsarsa ve keptCut varsa → plans.growForInvoice(items = keptCut.items: aynı taksit kimliği, sıra, vade), o pay coverCuts / coverCutItems'tan düşer, keptCut silinir.
- test/p1d-kilit-kalkar-kayit-253.test.mjs (yeni, 6 hücre).
- YASAK dosyalara dokunulmadı; obligation-queue / obligation-input değişmedi; göç yok; package.json / tools / .github yok.

## 3. Madde tablosu
| Madde (B satırı) | Yapılan | Test (hücre) | Durum |
|---|---|---|---|
| 1. ÇEKİRDEK — gerileme k40-10 (k1:cari:M:gecikmis) | kilit kalkınca kayıttan küçültme (keptCoverItems + shrinkTail list) | (D1) k40-10-c5c-kilit-a-kaldirilir-15-03 | YAPILDI — taban kırmızı (600), P1c tabanı yeşil, yeni yeşil iki TZ |
| 1. ÇEKİRDEK — gerileme k40-13 (aynı anahtar) | aynı | (D2) k40-13-c5c-kilit-b-faturadan-once-15-03 | YAPILDI — aynı |
| 2. S-P1C-1 = B — d71 k3:kart:KIK:toplam | keptCut + yeniden kapsamada geri büyüme | (D3) d71-c5c-mahsup-kilit-komsular (k1 = k3, kartın her alanı) | YAPILDI — taban kırmızı (k3 600), yeni yeşil iki TZ |
| 2. "daha erken güne" (30.11) ve kilit geçmişinin başka sırası | keptCut varken ikinci kesim yok | (D4) 31.12 → 30.11 → kaldır → 31.12 → kaldır | YAPILDI |
| 2. avanslı tahsilatlı kart + yeniden kilit | aynı | (D5) k43-04 + yeniden kilit (kL = kY) | YAPILDI |
| 2. yedek / geri yükleme aynı sonuç | kayıt veri tabanında (iade belgesinin ödeme alanı) | (D6) d71 IK + yedek, geri yükle, yeniden açılış, kilit 31.12 | YAPILDI |

Seçilen yol (madde 1): "shrinkTail kaydın dağılımını izlesin" — P1c'nin 41 kaydını ve 9 + 2 hücresini bozmadı (17/17 iki TZ). Durma gerekmedi.

## 4. Eski kodda kırmızı (nedeni okundu) → yeni kodda yeşil (iki TZ)
- t253-p1d-taban (ayrı kopya `git worktree add --detach`; yalnız yeni test dosyası): UTC 0/6, İstanbul 0/6. Nedenler (iletiden): D1 / D2 `k1:cari:M:gecikmis: program 60000 ≠ beklenen 30000` (sondan kesme); D3 `k3:kart:KIK:toplam: program 60000 ≠ beklenen 90000` + kartTam / kalemler k1 ≠ k3; D4 `kA/kB/kD gecikmis 60000`, `kC toplam 60000`; D5 `kY:kart:KS1:toplam 60000`; D6 `kR:kartTam ≠ k1` (Toplam 600).
- t253-p1c-taban (gerilemenin kanıtı): D1, D2 YEŞİL iki TZ (gecikmiş 300); D3–D6 kırmızı (P1c öncesi kart kilitliyken de küçülüyordu — KS41-2 = C; beklenen).
- Yeni kod (0b5a7c31e + d8d1d5231): yeni 6 + p1c-kapsayan-kart-253 (9) + p1c-b259-devirli-253 (2) UTC 17/17, İstanbul 17/17 (fail / cancelled / skipped 0).
Kanıt: docs/kanit/2026-12-18/p1d-taban-p1d-{UTC,Istanbul}, p1d-taban-p1c-{UTC,Istanbul}, p1d-yeni-{UTC,Istanbul} (.json + .log); ilk 5 hücrelik koşular p1d-eski-*.out, p1d-dar-*.

## 5. Kabul koşullarının sayıları
- Üç kayıt: tabanda kırmızı → yenide yeşil iki TZ (yukarıda). P1c tabanında k40 hücreleri yeşil iki TZ.
- P1c'nin 9 + 2 hücresi iki TZ yeşil (17/17 içinde).
- Komşu listesi (P1c'nin 72 + p1d dosyası = 73; + kilit kaldırma / iade kaydı eki 28 = 101 dosya; liste docs/kanit/2026-12-18/p1d-komsu-liste.txt): UTC 1052 test → 1045 geçti, 0 başarısız, **7 iptal**; İstanbul 1052 → 1050 geçti, **2 başarısız**. Nedeni (iletiden): `ENOENT … /root/destek-ortam/p1d/tmp/destekofis-surum-kodu/v2.4.9-…/server/routes/overview.mjs` (c7b-eski-surum-sinif-250) ve `… t253-taban-…/server/lib/bank/collections.mjs` (p0-kilit-artimli-253) — iki TZ koşusunu AYNI TMPDIR ile paralel başlattım, eski sürüm kodu önbelleğine aynı anda yazdılar (test altyapısı yarışı; ürünle ilgisiz). Bu iki dosya tek başına yeniden: UTC 11/11, İstanbul 11/11. → 101 dosyanın tamamı iki TZ yeşil (yarış koşusu BELİRSİZ sayıldı, yalnız o iki dosya yeniden koşuldu — ders 2 / 55).
- Kaynak tarayıcılar (ders 58): UTC 78/78.
- MUTANTLAR: 6/6 öldü (aşağıda).

## 6. DERS 59 TABLOSU
| Test | Beklenen sayı | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| D1 / D2 | 15.03 gecikmiş 300; kart 600 / Kalan 600; bakiye 600; 700 RET | sondan kesme (600), eşit bölme (3 × 200 → 400), hiç küçültmeme (kart 900, 700 KABUL), vade yerine fatura / kilit günü (600) | 'yazım anındaki kayıt' ile 'kilit kalktığı anda en önce gelen açık' aynı taksit (tahsilatsız kart) — kâhinin anahtarı taksit kimliği değil |
| D3 | k1 / k3 900, Ödenen 300, Kalan 300, taksit1 ödenen 300; k2 600; k3 = k1 (kartTam + kalemler) | yeniden kilitte küçük kalma (600), yalnız Toplam'ı büyütüp son taksite ekleme (kalemler farklı) | k2'nin taksit satırları (kâhinde elleYok) |
| D4 | kA = kB = kD 600 / gecikmiş 300; kC = k0 900 | ikinci kesim (kB 300), çift büyüme (kC 1.200), kilit geçmişine bağlı sonuç | — |
| D5 | kL = kY: 900 / Kalan 0 / Ödenen 700, bakiye −100; kK 600 | yeniden kilitte bölünmeyi / Ödenen'i yeniden hesaplama, küçük kalma | — |
| D6 | kR0 = k2 (600), kR = k1 (900) | açılışta (geri yüklemeden sonra) ikinci kesim, kaydın yedekte taşınmaması | — |

## 7. Mutant tablosu (betik docs/kanit/2026-12-18/p1d-mutant-betik.py.txt; her biri ayrı kopyada, UTC; yeni test + P1c'nin 9 hücresi)
| Mutant | Kırmızı hücreler |
|---|---|
| m1 küçülmeyi yeniden sondan yap (list yok say) | D1, D2, D4 |
| m2 kilit yeniden alınınca küçülmüş kalsın | D3, D4, D5 |
| m3 küçülmeyi hiç yapma | K6, D1, D2, D3, D4, D5 |
| m4 kaydın dağılımını yok say, eşit böl | D1, D2, D4 |
| m5 keptCut'u yok say (ikinci kesim) | D4 |
| m6 geri büyütmede taksit kaydını yok say (son taksite) | D3, D4, D5 |
Yaşayan mutant yok. (m6 ilk koşusu betik hatasıyla bozuk dosyada koştu — m5'in geri alması dosyanın başına metin ekledi; dosya geri alınıp m6 tek başına yeniden koşuldu, sonuç yukarıda.)

## 8. HIZ — eklenen okumalar (ana oturum ABBA ölçer — ders 53)
1. İade yazımı (retarget) — YALNIZ kilitli iade sınıfı kart tutuyorsa (keptCovers dolu): kart başına plans.cutTargets → itemsOf + entriesOf (2 küçük sorgu) + allocate. Sıcak yol değil.
2. Kilit değişikliği ve açılış (relockCovers): SELECT AYNEN (LIKE '%keptCovers%'); keptCovers artık kilit kalkınca silinmediği için bu satırlar sonraki kilit değişikliklerinde / açılışlarda da taranır (satır başına JSON çözme; iş yoksa sorgu yok). Geri büyümede kart başına growForInvoice (taksit başına 1–2 sorgu). Sıcak yol değil.
3. Kuyruk girdisi (obligation-input COVER_CUTS): sorgu değişmedi; keptCovers taşıyan iade satırı kilit kalkık hâlde de json_extract görür (satış iadesi satırlarında, var olan CASE). Kuyruk döngüsü bu satırı kilit kapsamadığı için atlar. Ölçülmeli: devirli / büyük dosyada etkisi beklenmez.
Yeni toplu okuma / döngü yok.

## 9. KOMŞU LİSTESİ (ana oturum koşacak — ders 10 / 60)
- Bütün mutabakat ve güvenilirlik testleri (para çekirdeği — ders 60).
- Kâhin ↔ program: `npm run test:kahin-cari`, `npm run test:kahin-defter` (beklenen: P1d'nin 3 yapım kaydı kapanır; d78 farkları KB-1f'de kalır).
- Şema kapısı ve geri yükleme (iade belgesinin ödeme alanına yeni alanlar keptCoverItems / keptCut; keptCovers'ın ömrü uzadı): sema-kapisi-bs7, geri yükleme testleri.
- Ajanın koştuğu liste (iki TZ): `{ git grep -l -E "obligation-queue|obligation-input|routes/plans|routes/invoices|routes/accounts" -- 'test/*.test.mjs'; ls test/p1b-iade-taksit-253.test.mjs test/kf-guncel-kilit-253.test.mjs test/p1-*.test.mjs test/p0-kilit-artimli-253.test.mjs test/devir-p345e-matris-253.test.mjs test/devir-p4a-yaslandirma-253.test.mjs test/p1c-*.test.mjs test/p1d-*.test.mjs; } | sort -u` (73) + ek `{ git grep -l -E "ud4586|k40|shrink|keptCovers|relock" -- 'test/*.test.mjs'; git grep -l -E "period-lock|lockedUntil" -- 'test/*.test.mjs' | xargs grep -l "sale_return"; } | sort -u` (öncekiyle farkı 28). Not: görev metnindeki `kilit` deseni 274 dosya veriyor (tam teste yakın) — daraltıldı (period-lock + sale_return); geniş liste tam `npm test`'te.
- Ekran yürüyüşü: kart penceresi (Toplam / Tahsil Edilen / İade ile Kapanan / Kalan, taksit satırları) Dönem Kilidi kaldır → küçülme → yeniden 31.12 → geri büyüme; cari kartı gecikmiş.

## 10. Ekran görüntüleri
Yok — istemci (client/**) değişmedi; davranış sunucu sayılarında, hücreler yanıt gövdesinden okuyor. Ekran yürüyüşü ana oturumda.

## KULLANICIYA SORULMALI
Yok (iki karar da yanıtlı: KS42-4 = A, S-P1C-1 = B).

## BAŞ MİMAR KARARI GEREKİYOR
- (değerlendir) Kaydın taksit dağılımı = iade yazıldığı anda "kilit yokken kesilecek" taksitler (plans.cutTargets — kartın KENDİ tahsilatlarına göre vadesi en önce gelen açık taksit; shrinkPlan'ın sırası). P1'in faturanın kendi kartındaki kaydı (heldCutItems) ise tek borç sırasında iadenin kapattığı taksitlerdir. Kart seçilmeden alınan para varsa iki okuma farklı taksiti seçebilir (d71 IK: kayıt t1, kuyrukta iadenin kapattığı t2); para sayıları (Toplam, Kalan, bakiye, gecikmiş) bu hücrelerde aynı. Gerekçe: P1c'nin keptCovers tutarı zaten "kilit yokken shrinkPlan'ın keseceği tutar"; kâhinin k40-10 metni "kart iadenin YAZILDIĞI anki kilitsiz planla küçülür". Kuyruk okuması (obligationsOf) iade yazımına ek yük de getirirdi.
- (değerlendir) keptCovers kilit kalkınca artık silinmiyor (sınıfı kuyruk ve assertRoom kilitle ölçtüğü için kilit kapsamıyorken sınıf dışı); yeni alanlar `keptCoverItems` ve `keptCut` iade belgesinin ödeme alanında (göç yok; P1c'nin keptCovers / keptSplits kararıyla aynı yer — iade belgesi silinirse kayıt da gider).

## SONRAKİ SÜRÜME
- Kâhin k43-04 açıklamasındaki "sondan, t3 0" ile program artık kaydın taksitini (t1) kesiyor; taksit satırlarının ödenen sayıları sırayla aynı (30000, 30000) — açıklama metni kâhin bakımında netleştirilebilir (programı etkilemez).
- Test altyapısı: paralel iki TZ koşusunda ortak TMPDIR'deki sürüm kodu önbelleği yarışı (checkoutTag) — koşu başına ayrı TMPDIR yeterli; araç düzeltmesi gerekmez.

## DOĞRULANMADI
- Kâhin ↔ program (ajana verilmedi): P1d'nin üç yapım kaydının kapandığı ve k43-04 / k40-16 / k40-17'nin bozulmadığı `npm run test:kahin-cari` ile ana oturumda görülecek.

## DENENMEYEN
- Kilit kalkık (kesilmiş) hâlde iadenin Düzenle'si ya da İPTALİ: kod yolu düşünüldü (Düzenle'de undoReturnCuts coverCuts'ı — kilit kalkınca yapılan kesinti dahil — geri büyütür, retarget keptCut'u düşürür; iptal edilen iade relockCovers'ın taramasına girmez), hücre yazılmadı.
- Birden çok kapsayan kart / aynı karta iki kilitli iade; kart Düzenle (taksitleri elle değişmiş) sonrasında kayıttaki taksit silinmişse (atlanır, artan sondan).
- Devirli dosyada sınıf kartı + kilit değişikliği (relockCovers asıl faturası canlı dosyada olmayan iadeyi taramaz — P1c ile aynı).
- Tam `npm test`, mutabakat / güvenilirlik, uçtan uca yığını, hız ölçümü, Windows (ajana verilmedi).

## CI listesine eklenecek
- test/p1d-kilit-kalkar-kayit-253.test.mjs düz `*.test.mjs` (npm test'in kapsamında); uçtan uca dosyası yok. ci-kapi-listesi yeşil.

## Kılavuz metni önerisi (son adayda)
"Dönem Kilidi'ni kaldırdığınızda, kilitliyken yazılmış iade, faturanın tamamını içine alan Mevcut Borç kartını iadenin yazıldığı gündeki taksitlerden küçültür. Kilidi yeniden aynı ya da daha ileri bir güne aldığınızda kart kilitteki hâline döner."

## Commit listesi
0b5a7c31e ANA YANIT (kod + 5 hücre) · 5ae3c3025 Kanıt (ana yanıt) · b407930f0 Kanıt (mutant 6/6, taban İstanbul) · 7e4d759f2 rapor taslağı · d8d1d5231 hücre D6 (yedek) · 1d88c7776 Kanıt (6 hücre iki taban iki TZ, komşu 101, kaynak tarayıcılar) · (bu rapor: son commit).

## Ana oturumun yeniden koşacağı komutlar
- `node --test test/p1d-kilit-kalkar-kayit-253.test.mjs test/p1c-kapsayan-kart-253.test.mjs test/p1c-b259-devirli-253.test.mjs` (TZ=UTC ve TZ=Europe/Istanbul; beklenen 17/17).
- Eski kod: `git worktree add --detach <klasör> t253-p1d-taban` + yeni test dosyası → 0/6 (nedenler §4); `t253-p1c-taban` → D1, D2 yeşil.
- Komşu: §9'daki iki liste (her TZ AYRI TMPDIR ile).
- `npm run test:kahin-cari`, `npm run test:kahin-defter`; mutabakat / güvenilirlik; tam `npm test`.
