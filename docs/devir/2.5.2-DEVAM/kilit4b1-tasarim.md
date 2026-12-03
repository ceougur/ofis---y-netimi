# KİLİT TUR 4b-1 — tasarım notu ve NASIL BOZULUR listesi (S-DKK4A-1 = A; DÜŞÜK-1, DÜŞÜK-2, BM-K4A-2)

Taban: t252-k4b1-taban (ff173dc6d; KİLİT 4a dahil). Karar: S-DKK4A-1 = A (kullanıcı 03.12.2026 14:55 UTC, AYNEN: "önerini uygula,") — ret iletisi, kilit kartı yazısı ve ekran
ipucu TEK yerde, sunucuda, kilidin ŞİMDİKİ yerinden hesaplanır (ileri adım yok; 'en erken' yalnız geri yönde); TEK TABLO TESTİ bütün kilit yerlerini dener. KURAL DEĞİŞMEZ
(S-KLDK-1 = A: açmada hedef < Dᵢ olan etkin fiş varsa RET). Değişen yalnız ileti, kart yazısı ve ipucu.

## 1. Tanımlar (koddan — 4a tasarım notu §1, `server/routes/ledger.mjs` unlockBlock)

- L = şimdiki kilit (`period.lockedUntil()`); T = hedef (boş = Kilidi Kaldır). AÇMA = T boş ya da T < L (ileri / aynı gün denetlenmez).
- Etkin fiş = ters kaydı olmayan Kural Farkı Düzeltme Fişi (`postedRuleDiffCorrections(store).active` — YALNIZ OKUNUR).
- Dᵢ = fişin DÜZELTTİĞİ gün = fiş tarihi − 1 gün (UTC aritmetiği; fiş yalnız `kilit + 1` tarihiyle yazılır).
- E = etkin fişlerin en geç Dᵢ'si. Engelleyen = T boş ya da T < Dᵢ.
- Ters Kaydet fişin KENDİ tarihiyle yazılır (Dᵢ + 1) → yalnız L ≤ Dᵢ iken (fiş tarihi > L) kabul edilir (`period-locked`, değişmez).

## 2. Bugünkü yanlışlar (taban, 2.5.1'in GERÇEK koduyla üretilmiş veride ölçüldü — ham çıktı docs/kanit/2026-12-03/kilit4b1-sonda/)

| Durum (2.5.1 verisi) | Bugün (taban) | Neden yanlış |
|---|---|---|
| S6: F1 01.01.2026 (D1 31.12.2025), F2 01.11.2025 (D2 31.10.2025), L 15.10.2025; T 30.09.2025 | 4 adım: (1) F1 Ters Kaydet (2) **31.10.2025 yazıp Kilitle** (3) F2 Ters Kaydet (4) 30.09.2025 | (2) kilidi İLERİ aldırır, gereksiz (DÜŞÜK-1): `lockAt = group.day` kilidi yukarı taşıyor |
| S6 ve S2 (tek fiş, L 30.11.2025): ileti / kart | "en erken **31.12.2025** gününe geri alınabilir" | E ≥ L — ileri yönde gün (BM-K4A-2) |
| S2 kart | "kilitli dönemin (**31.12.2025** ve öncesi)" | kilit 30.11.2025'te; dönem şimdiki kilitle anlatılmalı (BM-K4A-2) |
| S5: aynı iki fiş, L 31.03.2026; Kural Farkı ekranı | F2 ipucu "31.10.2025 yazıp Kilitle" (istemcide, fiş başına) | o gün PUT'ta 409 (F1 etkin) — DÜŞÜK-2 |

## 3. Tek hesap (sunucu; `server/routes/ledger.mjs` Dönem Kilidi kısmı)

Bir işlev (`lockSteps`) etkin fişleri, Dᵢ'leri ve E'yi bir kez okur; üç çıktı ondan:
1. PUT 409 gövdesi (ileti dört alan + nereye + `fisler` + `enErken` + YENİ `adimlar` — yapısal adımlar, metin adımlarıyla 1:1),
2. GET kilit kartı (`unlock.reason` = Kilidi Kaldır'ın 409 iletisi; `enErken`),
3. GET Kural Farkı ön izlemesi: her fişe `duzelttigiGun` ve `tersKayit` ({ serbest } ya da { serbest: false, neden, adimlar }). İstemci tarih hesabı YAPMAZ.

ADIM PLANI (kararın doğrudan okuması — görev metni madde 0 (a)–(d)):
- Ters kaydedilecek fişler Dᵢ'ye göre EN GEÇTEN başlayarak gruplanır (aynı Dᵢ tek adım).
- `kilit` adımı YALNIZ o anki kilit grubun Dᵢ'sinden SONRAYSA yazılır; sonra kilit = Dᵢ. Kilit zaten Dᵢ'de / gerisindeyse adım yok ve kilit OLDUĞU YERDE kalır
  (`lockAt = min(lockAt, Dᵢ)`) — HİÇBİR adım kilidi ileri aldırmaz.
- Son adım: hedefe kilitle / Kilidi Kaldır (PUT iletisinde); ipucunda son adım fişin kendi Ters Kaydet'i.
- Her `kilit` adımının günü o anda KABUL edilir: daha geç Dᵢ'li fişler önceki adımlarda ters kaydedildi; kalan etkin fişlerin Dᵢ'si ≤ o gün.

İLETİ:
- ne oldu: fişler ve düzelttiği dönem; dönem günü = min(Dᵢ, L) (kilit fişin düzelttiği günden önceyse ŞİMDİKİ kilit — BM-K4A-2 (c)); aynı görünen günlü fişler tek grupta.
- neden: hedef / kaldırma + "fark iki kez sayılır"; E < L ise "Kilit, fiş(ler) yerinde kalarak en erken E gününe geri alınabilir"; değilse "Fiş(ler) yerinde kalırken kilit şimdiki
  gününden (L) daha geriye alınamaz" (BM-K4A-2 (b)). `enErken` alanı da yalnız E < L iken dolu (değilse boş) — cümle ile alan aynı hesaptan.
- ne yapmalı: adım planı. nereye: Kural Farkı Düzeltme Fişi ekranı. Dört alan + nereye düzeni AYNEN; iç kod / İngilizce yok.

İPUCU (fiş V, Dᵥ): V'nin tarihi > L → serbest (ipucu yok). Değilse: Dᵥ'den GEÇ Dᵢ'li etkin fişler ("engelleyen") önce ters kaydedilmeli; plan = engelleyenlerin grupları +
[V'nin grubu]; metin "Fiş kilitli dönemde (L ve öncesi kilitli); ters kayıt fişin kendi tarihiyle (V tarihi) yazılır." + engelleyen yoksa "Önce Dönem Kilidi'nde … Dᵥ yazıp Kilitle'yi
seçin." (bugünkü metin AYNEN) / varsa "Önce daha geç günü düzelten Fiş N ters kaydedilmeli: (1) … (k) Dönem Kilidi'nde … Dᵥ yazıp Kilitle'yi seçin." İpucunun ilk kilit günü = en geç
Dᵢ → PUT'ta KABUL.

## 4. Tablo (testler bundan; 2.5.1'in GERÇEK koduyla üretilmiş veride, iki TZ)

Fiş kümeleri: {F1} (D 31.12.2025) ve {F1, F2} (D1 31.12.2025, D2 31.10.2025). Kilit yerleri: tek fişte 30.11.2025 (L < D), 31.12.2025 (L = D), 31.03.2026 (L > D); iki fişte
15.10.2025 (L < D2), 31.10.2025 (L = D2), 30.11.2025 (D2 < L < D1), 31.12.2025 (L = D1), 31.03.2026 (L > D1). Hedefler: her Dᵢ, Dᵢ − 1, Dᵢ + 1, L − 1, kaldır (yinelenen tek).
Her hücre AYRI kopyada (2.5.1 durumunun kopyası; güncel kodla açılır):
(i) kabul / ret — beklenen, testte karar metninden ayrı yazılmış kuralla (T boş ya da T < L iken T boş ya da T < Dᵢ olan etkin fiş var mı); (ii) ret ise `adimlar` SIRAYLA API'den yürütülür:
her adım 200, hiçbir kilit adımı kilidi ileri almaz, metin adımları yapısal adımlarla 1:1 (gün / fiş no metinde); son adım (hedef) 200; sonra 1–5 sınıfı "baştan − karma" farkı boş ya da
program yeni fişi öneriyor ve fiş yazılınca fark boş (iki kez sayılmaz); (iii) "en erken X" cümlesi ve `enErken` yalnız X < L iken; dönem günü = min(Dᵢ, L); (iv) kart = Kilidi Kaldır
409 iletisi; her kilitli fişin ipucu adımları yürütülür — ilk kilit günü KABUL, sonunda fişin Ters Kaydet'i 200; kabul hücrelerinde 200, kilit veri tabanında, fiş sayısı aynı.

## 5. NASIL BOZULUR (testler ve mutantlar bu listeden)

1. Kilit adımı koşulsuz (bugünkü DÜŞÜK-1) ya da `lockAt` yukarı taşınır → ileri adım (S6). Tablo (ii) "ileri adım yok" + adım sayısı.
2. "En erken" cümlesi E ≥ L iken de yazılır (BM-K4A-2) → (iii).
3. İpucu öteki etkin fişi saymaz (DÜŞÜK-2) → ipucunun kilit günü 409 → (iv).
4. Fiş sırası ters (en erkenden başlar) → ikinci kilit adımı ileri ya da 409 → (ii).
5. Sınırda < ↔ ≤ (kilit adımı L = Dᵢ'de de yazılır → aynı güne gereksiz adım; ya da ipucu L = Dᵥ'yi kilitli sayar) → (ii) adım sayısı / (iv).
6. Dönem günü yine Dᵢ (L < Dᵢ iken) → (iii).
7. İstemci kendi hesabını sürdürür (sunucu alanını okumaz) → e2e ipucu metni sunucununkiyle aynı mı.
8. Kural değişir (kabul / ret kayar) → (i) her hücrede.
9. Eski sürümden gelen veri (2.5.1: kilit fişin gününün altında, iki etkin fiş) → tablo verisi 2.5.1'in gerçek kodundan.
10. Saat dilimi → TZ=UTC ve TZ=Europe/Istanbul.
11. Komşular (yalnız okunur): devir ön denetiminin kural farkı adımı (`server/lib/devir/**` — D4c TUR 2), mobil özet / Operatör Merkezi kilit okuması, Geri Yükle sonrası kart,
    şirket sıfırlama yolu (app.mjs kilit kaldırma).
