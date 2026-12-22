# 2.5.4 `para` paketi — iş emri (D1b → D1 → D5 → P1 EKİ → D4)
Kod tabanı: 2.5.3 son adayı (1b62dd023). Satır numaraları orada doğrulandı. "KOŞULDU" = kopyada denendi, bölüm 5'in hücreleri yeşil. K = kapanış günü (31.12.2026).

## 1 KARARLAR
- S-MSUX-1 = A (kullanıcı 21.12.2026: "Önerini uygula, 2.5.4'te düzeltilsin"): devirden önce Şüpheli Alacaklar'a alınmış faturalar devirli dosyada da Açık Faturalar'da ve + Tahsilat'ın 'Kapatılacak Fatura' seçiminde görünür.
- S-254-D1 = A (öneriyle uygulanır): eski sürümle devredilmiş dosyada liste bugünkü gibi + ne yapılacağını söyleyen cümle; Devri Yenile'den sonra tam.
- S-DKKS413-1 = A (kullanıcı 22.12: "ÖNERİNİ UYGULA"): devirden önce yazılmış Ocak iadesinde de devirli = devirsiz (D1b).
- S-P1-IKIKEZ = A (kullanıcı 22.12: "önerini uygula"): 900'lük kartta doğrusu 600; kilit kalkınca kart ikinci kez küçülmez.
- S-D5-1 = A (kullanıcı: "Hepsinde öneri"): 2.5.2'nin yazdığı eski kart kendiliğinden onarılmaz, 'Kartı Düzenle' ile düzeltilir (BİLİNEN SINIR).
- Süren dayanak: S-KD3-3 = a (devirli = devirsiz) · S-KLDK-2 = A ("iadenin tutarı bağsız gibi en eski borca") · KS41-2 = B, KS42-1 = A (kilitli iadede Mevcut Borç kartı küçülmez, görünen Kalan düşer) · KS42-4 = A (kesilen taksit iadenin kaydından) · S-P1C-1 = B (kilit geri konunca ilk kilitli hâl) · S118 = B (form önerisi ve sınırı kartın kendi hesabından) · S-G1C-NOT-1 = B, S151 = B (not yalnız gerçek avans payını söyler).
- BAŞ MİMAR KARARI (çürütmenin düzeltmeleri kabul): not metninde yalnız avans payı; avans ölçüsü kart toplamından net fark. BAŞ MİMAR KARARI (22.12.2026): 3-D1 adım 1'in biçimi (0 tutarlı kalem), 3-D4 adım 3'ün "carinin alacağıyla" sözü, D1b'nin yazma tarafında yapılması.

## 2 BUGÜN NASIL
- **D1:** `server/lib/devir/plan.mjs:350` `if (!(amount > 0)) continue;` — K'de tümü şüpheli faturaya açık kalem satırı yazılmaz; kısmen şüphelide satır yalnız şüpheli dışı kısımdır. Şüpheli pay `devir-<yıl>-supheli-<kayıt>:<n>k` parçasında, faturanın kimliği yok (241, 251-292). Açık Faturalar (`server/lib/devir/open-items.mjs:24, 59-130`), seçici (`server/routes/invoices.mjs:4100-4125`), bağ (`server/routes/accounts.mjs:1276-1290`) ve kuyruk (`server/lib/obligation-queue.mjs:216, 352`) yalnız `devir-<yıl>-kalem-inv:<fatura>` satırını tanır. Sonuç: liste boş; Y'ye bağlı tahsilat 404 "Kapatılacak fatura bu caride bulunamadı."; Mahsup Et 409.
- **D1b:** `server/lib/devir/plan-reader.mjs:764-774` K kuyruğunu K sonrası iadeyi görmeden kurar; bağsız para önce faturayı kapatır, iadenin artanı başka borca gider (devirli kart Kalan 300 / Gecikmiş 700 ↔ devirsiz 0 / 1.000).
- **D5:** `obligation-queue.mjs:666` `let capped = prepaid;` — kilit sınırlı geçiş, sınırsız geçişin KIRPMA ölçümünü (`trim`, 585-593) devralır; karttan 1 TL bile tahsil edilmişse kilitli iade en eski yerine SON taksiti kapatır.
- **P1:** `server/routes/plans.mjs:1041` `trimCovers` kilitli iadenin (`keptCovers`) henüz kesilmemiş payını bilmiyor; ikinci olayda (Ocak iadesi / iptali, ikinci kartın iadesi) kartı bir kez keser, kilit kalkınca `server/routes/invoices.mjs:2942` `relockCovers` aynı payı yeniden keser → 600 yerine 300; iki kartta ilk kart 0, tahsilat 409.
- **D4:** `client/assets/hof-plans.js:809, 821` not = sınır − kuyruk kalanı, hepsine "Carinin avansı" der (100 avans + 300 stok iadesinde 400 yazar; alış netleşmesinde de). 815-820 cümlede `nextAdv` satır farkından okur, `returned` yoksa koşulsuz "carinin avansıyla". 842 listede durum yok. `plans.mjs:2104-2118` `forCase` `withHeld` çağırmaz: kayıt sayfası iadeyle kapanmış 1. taksiti önerir ve ₺ düğmesini açık bırakır (kart penceresi 2. taksit). `totals.collectLeft` (plans.mjs:592, accounts.mjs:321) gösterge olmayan sınırdır, toplamların içinde.

## 3 YAPILACAK
### D1b (önce; KOŞULDU — ana oturum, 22.12.2026: deneme yaması `para/deneme/yama-d1b.py`, ürün kodu değil)
1. `plan-reader.mjs` `offsetReservations` (447-486): K sonrası mahsupların yanında, K'den SONRA tarihli ve KİLİTSİZ yazılmış satıştan iadenin (kilit işareti 0 ya da yok) ≤K asıl faturasından aldığı pay da `cut` / `reserved` haritasına girer. Pay elle hesaplanmaz: kuyruk verir — `obligation-queue.mjs:408-433` `offsetShares` gibi sayılmayan, tembel bir alan (iade kimliği → kalem anahtarı → kuruş). `later` boş ama böyle iade varsa erken dönüş yapılmaz.
2. İade `rows` listesine GİRMEZ (o liste planda mahsup ayırmaları ve Devir Raporu olur).
3. YAZILMAYACAK YOL: yeni yılda iadeyi okuma tarafında karta uzatmak (1105-1111 / 1136'yı kilitsiz iadeye açmak) — kartta 'Tahsil Edilen' yerine 'İade ile Kapanan' görünür, P1 ailesinin gerilediği yer.
4. Denenen biçim: (a) kuyruk sonucuna `returnShares` (sayılmayan, tembel; NET geçişte `closure.mode === "linked"`, ters olmayan, ödeyen kalemi `note` + `origin === "invoice"` → iade kimliği → kalem anahtarı → kuruş); (b) `offsetReservations`: K sonrası satırlarda görünen, işareti 0 / yok, asıl faturası `docs`'ta olan `sale_return`'ler; `later` boş ama böyle iade varsa erken dönüş yok; payı `cut` + `reserved`'a, `rows`'a DEĞİL.
5. Ölçülen: `254-d1b` hücreleri V1, V7, S1 devirsizle aynı (önce 300 / 700); zor hâller `d1b-ana/hucre2.mjs` bugün ayrışan 7 hâlin 6'sı düzeldi (iki iade, Aralık + Ocak iadesi, iadeden sonra tahsilat, ikinci fatura, devirden sonra ikinci iade ve tahsilat); kalan W3, madde 7; kilitliyken yazılmış iade 16 / 16 zaten aynıydı ve değişmedi; devredilmemiş dosyada fark 0; eski sürümün devri `kabul-d1b-yenile.mjs`: bugün 4 / 8, D1b ile 8 / 8 (Devri Yenile düzeltir; bağın yeniden bağlanması D1 madde 7'den D1b'ye taşındı); komşu 215 dosya 2.007 geçti, 13 atlandı (git etiketi isteyen), düşen 0.
6. Testte bulunması gerekenler: V1 + V7 + S1, iki iadeli hücre (yalnız ilk iadeyi sayan yanlış kodu yalnız o yakalar), devirden sonra 400 tahsilat (W14), Devri Yenile. 'Yalnız kes, ayırma' ve 'erken dönüş' yanlışlarını V1 yakalar. Eşdeğer iki yanlış: kilit işareti süzgecini kaldırmak ve payı iade tutarından almak (hücrelerde aynı sayı) — süzgeç kalır, pay kuyruktan okunur.
7. KALAN FARK (bugün de var; B.2): devirden önce yazılmış Ocak iadesi devirden SONRA iptal edilirse bakiye / gecikmiş doğru, ama 600 karta dönmez, açık fatura olarak görünür (devirsizde kart 900 / kalan 600). Bu turda düzeltilmez.
### D1 (KOŞULDU; D1b'siz tabanda)
1. `plan.mjs:350`: tutarı 0 olan kalem, `item.key` `inv:` ile başlıyor + alacak yönü + `doubtful > 0` ise ATLANMAZ → `devir-<yıl>-kalem-inv:<fatura>` satırı 0,00 TL yazılır (asıl vade, "Devir: <no> (<gün>)"). Böylece bağ, seçici, iade künyesi, Mutabakat'ın JOIN'leri, Yenile kalemi bulur; ikinci devirde de (`inv:` kalemi) yeniden yazılır. `kalemSinifi === "fatura"` ölçüsü YETMEZ (ikinci devirde kalemi kaçırır).
2. Şüpheli parçanın eki, pay bir faturadansa `k` yerine `i.<kök fatura>`: `plan.mjs` 241 (kalıp `[kf]|[ti]\.[^:]+`), 256-290 (`i.` / `t.` öneki parçadan aynen okunur; kök = kalem anahtarının son `:` parçası — ikinci devirde değişmez). Ayrı faturaların payları birleşmez. Aynı kalıp: `server/lib/general-ledger.mjs:528`, `server/lib/receivable-aging.mjs:19, 24`. `obligation-queue.mjs:221-223` kalıpları değişmez (eki kısıtlamıyor; `t.` yalnız kart).
3. `obligation-queue.mjs`: yeni `joinDevirInvoices(input)`; `withDevir` (224) girişinde ve `doubtfulBefore`'da (1725; `withEditCuts` sonucuna — birleşme olduysa ardından `withDevir`) çağrılır. Her `…supheli-<kayıt>:<n>i.<fatura>` satırı aynı yılın, kimliği aynı faturayla biten kaleminin borcuna eklenir, parçanın borcu 0 yapılır; kalemin günü = kalem ve parça günlerinin en erkeni; kalem `devirKey = inv:<kalem>` ve şüpheli parça önceliği (`lead: 1`) alır.
   KRİTİK: kalem satırı dizide İLK PARÇANIN YERİNE taşınır ve `at` değerini ondan alır. Yapılmazsa aynı vadeli taksit + fatura sırası bozulur (devir-p345e-matris-253 M44 / M46 / M48 kırmızı — görüldü).
   Girdi kopyalanır, saklanan satırlar değişmez; parça yoksa AYNI nesne döner (devirsiz dosya ve hız).
4. `plan-reader.mjs:774`: `withReserved(...)` sonucu yeni `holdReserved(items, reservation, queued)`'dan geçer: kayıtların şüpheli toplamı − kalemlerdeki şüpheli toplamı > 0 ise artan, ayrılan payın kalemine (kalan − o kalemdeki şüpheli kadar) `doubtful` olarak konur. Yoksa devirden önce Mahsup Et / iade yapılmış şüpheli faturada 500 "faturasız" görünür (S12c). D1b'nin payı da aynı yoldan geçer.
5. `invoices.mjs:4996` Mahsup adayları: `…supheli-…:<n>i.` satırları aday DEĞİL; devir kaleminin `left` değeri `devirItemsOf`'un kalanından okunur (`<n>f` / Borç Yaz satırları bugünkü gibi).
6. Tutarı 0 kalemin görünümü: `open-items.mjs:109` ve `devirItemsOf` toplamı `max(kalan, tutar)` (yoksa ikinci devirde Fatura Tutarı 0,00); `accounts.mjs:332` ekrana / ekstreye giden (`withRemaining`) hareketlerde borcu ve alacağı 0 olan `devir-<yıl>-kalem-inv:` satırı yazılmaz — kuyruğun okuduğu ham satırlara DOKUNULMAZ; `plan.mjs:572` açık kalem sayısı ve 766 fatura sayımı yalnız tutarı > 0 olanlar.
7. (BAĞ BÖLÜMÜ D1b'DE YAPILDI: önceki devrin yazdığı bağ dosyadaki devir kalemlerinden okunur; D1'e yalnız son paragraf — `planItemsOf` / `oldItems` — kaldı.) Devri Yenile — `server/lib/devir/renew.mjs`: 188'den ÖNCE önceki çalışmanın `archive_refs` satırları okunur (`src_table <> 'cheques'`; anahtar tablo|satır|alan). 343'te simdiki değer '' ve bu kümedeyse bağı devir boşaltmış sayılır, yeni kaleme bağlanır. Yapılmazsa bağ sessizce kopar: Y'ye bağlı 1.000 X'ten düşer (görüldü: X 2.600 · Y 2.400; doğrusu 3.600 · 1.400). Neden: önceki plan YENİ kodla yeniden hesaplanıyor.
   `planItemsOf` ve `oldItems` (170-225): kalemin tutarına aynı faturanın `i.` parçaları eklenmeli — yoksa pay kalemden şüpheliye kayınca yanlış "yenile-cakisma" çıkabilir (KOŞULMADI).
8. S-254-D1 cümlesi — `server/routes/report-center.mjs:2632` Açık Faturalar: devrin yazdığı, eki `:<n>k` ya da eksiz şüpheli borç satırı varsa yıl başına `notes`: "2026'dan devreden 6.000,00 TL şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle yapıldı. Görmek için: Yönetim › Yıl Sonu Devri › Devri Yenile." (cari seçiliyse o carinin toplamı). `run` (3394) dönüşüne `notes` eklenir (bugün düşüyor). Ekran bu alanı çizmiyor: `client/assets/hof-report-center.js:437-439` özet kartlarının altına tek satır not; PDF / Excel'de de aynı cümle (KOŞULMADI: ekran, PDF, Excel). Yer adı: bölümün adı "Yıl Sonu Devri" (doğrulandı), plan taslağındaki "Yönetim → Devri Yenile" bu adla düzeltildi.
9. GÖÇ EKLENMEZ: şema numarası değişirse Devri Yenile başlamaz. YAZILMAYACAK YOL: yalnız listeye satır ekleyip satırı yazmamak (grup + başvuru) — Mahsup Et, iade künyesi ve ikinci devir bozulur.
10. (22.12.2026 14:05 UTC, kalıcı test yazılırken bulundu; deneme yamasında YOKTU) Bakiyesi yalnız şüpheliden oluşan carinin (120 bakiyesi 0) 0,00 TL'lik kalemi `open` listesine girince `accountRows` ayrıca "Devir — Borç Toplamı" ve "Alacak Toplamı" yazar (6.000 / 6.000; ekranda toplam borç 12.000). KURAL: toplam satırları yalnız bakiye ≠ 0 ya da tutarı > 0 olan kalem varsa (M12 aynen). Aynı ölçü sayımlarda: açık kalem ve fatura sayısı, açılış yazılan cari sayısı.
11. Rapor Merkezi › Tüm Cari Hareketleri ham satırları `allLedgers(numbered)` ile okur; 0 / 0 kalem satırı orada da gizlenir (kart / ekstre ile aynı kural, tek yardımcı).
12. Devri Yenile'nin çakışma ölçüsü (`planItemsOf` / `oldItems`): kalem tutarına aynı faturanın `i.` parçaları eklenir. ÜRETİLDİ: 2.000 şüpheli X'te, Y'ye bağlı 1.500; oturumda X'in vadesi Y'den sonraya alınınca pay Y'ye geçer, yalnız kaleme bakan ölçü "tahsilat 1.500, düzeltilen kalem 400 (önceki 2.400)" deyip durur.
13. Önceki devrin fatura kimliği taşımayan payı (`:<n>k`) bugünkü sürümün ikinci devrinde `k` yazılmaz (yoksa cümle 'bu devir eski sürümle yapıldı … Devri Yenile' diye yanlış yol gösterir): kimliği bilinmeyen fatura payı `i.` önekiyle yazılır, eşleşecek kalemi yoktur; yaşlandırma ve defter aynı okur.
14. Cümlenin yeri: ekranda özet kartlarının altındaki var olan not bloğu (KDV Özeti'nin 'is-note' görünümü), PDF'te özet kutularının altında yalnız ilk sayfada, Excel'de başlık satırlarının sonunda. `notes` yalnız doluysa yanıta girer (devirsiz dosyanın yanıtı bayt bayt aynı kalır).
### D5 (KOŞULDU)
`obligation-queue.mjs:666` → `let capped = trimless(prepaid);` — yalnız kırpma sıfırlanır, avans ölçümü korunur:
`const trimless = prepaid => { const out = new Map([...(prepaid || new Map())].filter(([, v]) => v.advance > 0).map(([k, v]) => [k, { advance: v.advance, trim: 0 }])); return out.size ? out : null; };`
YAZILMAYACAK: `capped` boş başlatmak (avanslı kartta sınır kalıcı küçülebilir); 556'daki `<=`'yi `<` yapmak (stok satışıyla aynı anda açılan kart eşitliğe muhtaç).
### P1 EKİ (KOŞULDU)
1. `invoices.mjs`: yeni `pendingCoverCuts(accountId)` → Map(kart → tutar): carinin kesilmiş satıştan iadelerinde `keptCovers`'ta olup `keptCutOf`'ta (kesim kaydı) OLMAYAN payların toplamı; tek sorgu, `keptCovers` geçen iade yoksa boş; modülün dönüşüne (6579) eklenir.
2. `plans.mjs:1041` `trimCovers` seçeneğine `keepShare = {}`: (a) kırpılan kartın `left`'i (1059) = min(Toplam, max(0, Toplam − ödenen − bekleyen pay)); (b) korunan kartta (1053) `keptShown` += min(görünen kalan, max(0, Toplam − ödenen − bekleyen pay − keepShare[kart])). Bekleyen pay = `pendingCoverCuts`, çağrı başına bir kez okunur.
3. `invoices.mjs:3172` çağrısı `{ keep: keptIds, keepShare: keptCovers }` (yazılmakta olan iadenin payı henüz kayıtta değil).
YAZILMAYACAK: `trimCovers`'ı kilit varken atlamak (T7a kırmızı) ya da `relockCovers`'ta ikinci kesimi yutmak (T4 ve iki kart ayrışır). Yan etki, kararlara uygun: ikinci olaydan sonra KİLİTLİ kartın Toplam'ı artık 900 kalır (bugün 600'e iniyordu); Kalan 600 aynı, Gecikmiş 300 → 0.
### D4 (KOŞULDU)
1. `collectLeft` toplamlardan kartın üst düzeyine: yazan `plans.mjs:592`, `accounts.mjs:321`; okuyan `hof-plans.js:800`, `hof-accounts.js:1637` — TEK commit, eski ad bırakılmaz (unutulan okuyucu hata vermeden 900 önerir).
2. `plans.mjs:2104` `forCase`: `withRoom(plan, withHeld(plan, …))` — kart penceresiyle aynı sıra; `ownRemaining` / `ownNext` de böylece tek kaynaktan.
3. `hof-plans.js:809-821`: `cardAdv = max(0, totals.paid − totals.ownPaid)`; not tutarı `min(covered, cardAdv)`, 0 ise not yok, metin AYNEN "Carinin avansı bu kartın X TL'sini kapatıyor."; `covered`'ın cümle başındaki işi aynen. Satır durumu tek yardımcı `rowState(row)`: fark = kendi kalan − görünen kalan; avans = min(fark, cardAdv, max(0, paid − ownPaid)); iade = min(kalan fark, returned); artan = "carinin alacağıyla" (alış netleşmesi / Alacak Yaz). Tek nedende bugünkü sözler AYNEN; iade + avans "iade / değersiz ve carinin avansıyla".
4. 842 'Hangi Taksite': `rowState` doluysa etiketin sonuna ` (…)`; sıra, değer, `kalan` sayısı değişmez.
5. 808: zil / Vade Takip'ten gelen `amount` da `capText`'ten geçer.
YAZILMAYACAK: `Σ max(0, paid − ownPaid)` (E6'da avans yokken avans yazar), `covered − returned` (E5 bozulur), iade tutarını nota eklemek (karar yalnız avans).

## 4 DOKUNULMAZ
Kapama sırası; cari bakiyesi, Kasa, defter toplamları; `f` ve `t.` parçaları; taksit kartının şüpheli payı; kilitli yazılmış iadenin kesim kaydı; devirsiz dosyanın yanıtı; göç / şema; 409 kuralları; devri durduran cümleler.

## 5 KABUL HÜCRELERİ (tutarlar elle; X = 3.600 vade 01.07, Y = 2.400 vade 01.08, ikisi şüpheli 6.000)
| No | Adım | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| S1 | devir | Açık Faturalar ve seçici X 3.600 · Y 2.400; bakiye 6.000, gecikmiş 0 | satır yazmayan |
| S2 | şüpheli 5.000 | X 3.600 · Y 2.400, gecikmiş 1.000 | yalnız şüpheli dışını (1.000) yazan |
| S5 / S6 | Y'ye bağlı 1.000 / bağsız 1.000 | X 3.600 · Y 1.400 / X 2.600 · Y 2.400 | bağı düşüren |
| S8 | bağlı 1.000 devirden önce | X 3.600 · Y 1.400 | bağı başvuruya çeviren |
| S9 | Y'ye 600 iade (önce / sonra) | X 3.600 · Y 1.800; iadenin asıl no / tarihi durur | künyeyi kaybeden |
| S12 / S13 | Mahsup 500 önce / sonra | X 3.600 · Y 1.900, faturasız 0 | `holdReserved`'sız; Mahsup'u 409 bırakan |
| S10, S11, S15, D1, D2 | Borç Yaz / kart / kart + fatura / şüphelisiz | devirsiz eşle aynı | kart ve faturasız parçayı kaleme katan |
| G1–G5 | bütün şirket | özet, Genel Bakış, 120 / 128, Mutabakat eşle aynı | toplamı bozan |
| N1, N5, N0 | eski sürümün devri → Yenile | önce cümle, sonra S1 ve S8 sayıları, cümle yok | 7. adımı atlayan |
| K2–K4 | kart 3 × 300, kilitli iade 300, karttan 100 / 1 / önce 100 | 1. taksit kapalı; Kalan 500 / 599 / 500; Gecikmiş 20.01 0, 20.02 200 / 299 / 200 | son taksite yazan |
| K6 / K7 | ayrıca Ocak faturası 900, vade 20.01 / 10.01 | Kalan 600 / 800; Gecikmiş 20.01 0 / 800 | iadeyi karta hapseden |
| T2–T4 | kilitli iade + Ocak satışı iadesi / iptali / tahsilatı + iadesi; kilit kalkar | Kalan ve sınır 600 / 600 / 300 = hiç kilitlenmemiş eş | iki kez kesen |
| IK | iki kart, iki iade | 600 + 600; K1'den 200 TL tahsilat kabul edilir | payı öbür karta yazan |
| T7 | iade yok; Ocak satışı, tahsilat, iptal | 600 | `trimCovers`'ı kapatan |
| E1–E6 | not: avans 100 + stok iadesi 300 / yalnız stok / yalnız alış / avans 300 / kilitli iade + avans 100 / avanssız karışık | 100,00 / avans yok / avans yok / 300,00 / 100,00 / avans yok | bütün farka avans diyen; satır satır toplayan |
| E7, E10, E11 | liste etiketi; kayıt sayfası | "… kalan ₺300,00 (₺150,00 kadarı iade / değersiz ile kapalı görünüyor)"; 2. taksit; ₺ yalnız 2. ve 3.'de | yalnız sınıra bakan |
| E12–E16 | dört yoldan tek taksitli 900, iade 300 | önerilen 600,00; 600,01 yazılmaz | okuyucusu unutulan yol |

## 6 TESTLER
- YENİ kalıcı: `test/d1-supheli-fatura-devir-254.test.mjs` (S, G, N), `test/d1b-ocak-iadesi-devir-254.test.mjs`, `test/d5-iade-son-taksit-254.test.mjs` (K), `test/p1-ikinci-kesim-254.test.mjs` (T, IK), `test/d4-tahsilat-formu-254.test.mjs` (alan + forCase); ekran E hücreleri `test/e2e/senaryo-g1-kart-253.mjs`'e adım.
- Beklentisi DEĞİŞECEK (görüldü): `devir-p4a-yaslandirma-253` (4 yer: `:<n>k` → `:<n>i.<fatura>`), `g1-tahsilat-siniri-253` (11 hücre: `totals.collectLeft` → üst düzey; `formu` kopyası da), `whatsapp-onizleme-olcek-248` (kapsayan kart özetinin alan listesine `collectLeft`), `tyk-tur2b1-250` (`head` istisnası kalkar, `view`'a `collectLeft` eklenir, kilitli iadeli kendi kart verisi girer).
- Alan testleri: `devir-*` (d3, d4, d5, p4a, p4b, p345*), `supheli-*`, `p1*-253`, `g1-*-253`, `tyk-*-250`, `mutabakat-*`, `bulgu-223`; `test:mutabakat`, `test:guvenilirlik`, `test:kahin-cari`, `test:kahin-defter`; e2e `senaryo-g1-kart-253`, `senaryo-tyk-tur2a-250`. Her adımdan sonra bir tam `npm test` (döngü freni). Hız: `buildObligations` ve Açık Faturalar büyük veride önce / sonra.

## 7 KOMŞULAR (`grep -rl` server + client + bulut)
- `-supheli-`: general-ledger, devir/plan, obligation-queue, receivable-aging, obligation-input (210-228 kaydın günü), routes/ledger; testte 52 dosya.
- `kalem-inv`: devir-worker, archive-invoices, plan-reader, open-items, obligation-queue, receivable-aging, integrity (796-871), routes/accounts, overview (211, 389), invoices; testte 27 dosya.
- `trimCovers(`: routes/plans (2329 iptal), stock:418, invoices (3172 iade, 3388 düzenleme). `keptCovers`: obligation-queue, obligation-input, plans, invoices.
- Kapatma sırası `runQueue`: `doubtfulBefore` (1724) → şüpheli alacak defteri (128 / 129) da D5'ten etkilenir. `withHeld` yalnız plans.mjs. Kapsama notu yalnız hof-plans.js.
- `collectLeft`: iki sunucu, iki istemci, iki test dosyası (bulut, mobil, araçlar okumuyor).

## 8 KILAVUZ
- Ticari Şüpheli Alacaklar (268-275): "Şüpheli alacağa aldığınız fatura yıl sonu devrinden sonra da Açık Faturalar'da ve Kapatılacak Fatura listesinde görünür."
- Yıl sonu bölümü (495): "Devri eski sürümle yaptıysanız bu faturalar için Yönetim › Yıl Sonu Devri › Devri Yenile'yi kullanın."
- Taksit tahsilatı (303): "Hangi Taksite listesinde iade ya da avansla kapalı görünen taksitin yanında nedeni yazar."
- Görüntüsü değişen ekran: Tahsilat Gir formu, Açık Faturalar raporu (yalnız eski devirde not). HTML değişince PDF aynı adayda üretilir.
- Sürüm notu: Mevcut Borç kartında kilitli iade + tahsilat olan kartların gecikmiş tutarı kendiliğinden düzelir; carinin daha eski başka borcu varsa kartın Kalan'ı da değişir (bakiye aynı).

## 9 BİLİNEN SINIRLAR
- 2.5.2'nin yazdığı bozuk kart 'Kartı Düzenle' ile düzeltilir. Eski devir, Yenile yapılana kadar eski görünümde (cümleyle).
- İkinci devirde fatura no yerine "Borç Yaz" ve devir günü görünür — şüphelisiz faturada da bugün böyle (son adayda görüldü).
- İki kart + iki kilitli iade + arada bağsız tahsilat 100: toplam 1.100 doğru, fazlalık kilit kalkınca K1'den (hiç kilitsizde K2'den) düşer. Aynı faturaya iki kilitli iadede kilit kalkınca 01.03 taksiti kalır (kilitsizde 01.04); bugün de böyle.

## 10 DOSYA ALANI
`server/lib/devir/plan.mjs` (doubtfulShares, doubtfulPieces, accountRows, sayımlar) · `devir/plan-reader.mjs` (offsetReservations, holdReserved) · `devir/open-items.mjs` · `devir/renew.mjs` (renewNewYear, planItemsOf) · `server/lib/obligation-queue.mjs` (joinDevirInvoices, withDevir, runQueue, doubtfulBefore, offsetShares) · `general-ledger.mjs` · `receivable-aging.mjs` · `server/routes/invoices.mjs` (devirItemsOf, offsetCandidates, pendingCoverCuts, retarget) · `routes/plans.mjs` (withRoom, forCase, trimCovers) · `routes/accounts.mjs` · `routes/report-center.mjs` · `client/assets/hof-plans.js` · `hof-accounts.js` · `hof-report-center.js` · kılavuz · bölüm 6'daki testler.
