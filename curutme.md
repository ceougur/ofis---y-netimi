# 2.5.5 `gunluk` İŞ EMRİ — ÇÜRÜTME (bağımsız inceleme; yalnız okuma, koşu yok)
Program: rest-dene (ace3aad17). INV = server/routes/invoices.mjs, STK = server/routes/stock.mjs, CHQ = server/routes/cheques.mjs, HINV = client/assets/hof-invoices.js, HBNK = client/assets/hof-bank.js. "→ CÜMLE" iş emrine girecek cümledir. Sonuçlar koddan elle izlendi, denenmedi.

## 1 DÜZELTİLMESİ GEREKENLER
### (a) Yanlış sayı / veri
1. G4, devir. "§7: devir geçmişi okur, yeni satırlar olağan fiyat değişikliğidir" cümlesi yanlış sonuç veriyor. Devir, ürünün K günündeki fiyatını K'den sonraki İLK geçmiş satırının `old_price`'ından alır (server/lib/devir/plan-reader.mjs:161–170; arşiv kartına da yazılır, apply.mjs:311–316). 28.12'de 971'den yanlış alış, 05.01'de iptal: G4 geçmişe 971 → 99,10 yazar, devir K fiyatını 971 okur; değeri kart fiyatından hesaplanan üründe yeni yılın açılışı 21 × 971 = 20.391,00 olur, ekrandaki kart 99,10 der. Bugün de 20.391,00 çıkıyor (gerileme değil), ama G4 bunu düzeltmiş sayılıyor. Devri Yenile oturumunda arşivdeki alış iptal edilirse aynı hesap işler.
   → CÜMLE: "K'den önceki alış K'den sonra iptal edilirse devrin K fiyatı hâlâ yanlış alışınkidir; S-D4B1-1 = A (K'deki kart fiyatı) ile G4'ün hangisi geçer kullanıcıya sorulur, yanıta kadar BİLİNEN SINIR yazılır; §7'deki cümle silinir."
   Teknik not: `updated_at`'i değiştirmeden yazmak geçmişe satır düşürmez (tetikleyici koşulu migrations.mjs:1886–1888) ve basit örneği düzeltir; ama açık ürün kartı formunun sürüm denetimini (STK:322–332) kör eder ve araya Ocak alışı girmişse (971 → 120) yetmez.
2. G4, toplu silme / iptal. "§9: toplu silme doğru" yanlış: sıra yazım anına göre değil BELGE TARİHİNE göredir (INV:4558 iptal, INV:4736–4737 silme). Önce 512,50 (belge 07.12), sonra 530,00 (belge 01.12) yazılsın; ikisi seçilip silinince önce 07.12'lik gider (kart 530, dokunulmaz), sonra 530'luk gider → kart 512,50 kalır; doğrusu 43,25. "O yolların kendisi DEĞİŞMEZ" kuralı düzeltmeyi de engelliyor.
   → CÜMLE: "Toplu iptal ve silmede fiyat geri alma, belgelerin işlenme sırasından bağımsız olarak seçilen alışların `issued_at`'i en yeniden en eskiye yürütülür (belge sırası değişmez)."
3. G4, aynı fiyatla iki kez girilmiş alış (çift kayıt). İkinci kayıt geçmişe satır YAZMAZ (fiyat değişmedi). Önce eskisi silinir: (b) ikinciyi bulur, dokunmaz. Sonra ikincisi silinir: (c) satır yok, (d) `MIN(changed_at) <= since` → dokunmaz. İki yanlış alış da silinmiş, kart 512,50 (doğrusu 43,25). §9 yalnız farklı fiyatlı örneği yazıyor.
   → CÜMLE: "Aynı fiyatlı iki yanlış alış önce eskisi sonra yenisi silinirse kart o fiyatta kalır: ya kural bunu da kapatır ya da §9'a bu örnek sayısıyla (512,50 / 43,25) yazılır."
4. G4 (c) ile (d) arası boşluk. Fiyat geçmişi 2.5.2 ile başladı; ondan önceki alışlarda belgenin kendi satırı yoktur ama ürünün SONRAKİ bir satırı olabilir. Eski alış 512,50; sonra 530'luk alış girilip silinmiş (satırlar 512,50 → 530, 530 → 512,50); eski alış silinince (c) en eski satırın `old_price`'ı olan 512,50'yi "yazar", (d)'nin kalan alışa (61,40) bakan kolu hiç çalışmaz.
   → CÜMLE: "(c)'de bulunan `old_price` silinen fiyatla aynıysa (< 0,005) satır yok sayılır ve (d)'nin 'belge geçmişten eski' koluna geçilir."
5. G4 (d) "kalan SON fiyatlı alış girişi": son, tarihe göre mi yazıldığı ana göre mi? (b) yazıldığı anı kullanıyor. → CÜMLE: "Son = yazıldığı an (`issued_at` / `created_at`) en yeni olan."
6. G7, sıra. `sameReturn(existing, doc, payment)` madde 20'deki yerde yazılamaz: `undoReturnCuts` INV:1346'da, `payment` ancak INV:1348'de doğuyor; ayrıca `writeIssued` eski kalemleri :3742'den önce siliyor (`DELETE FROM invoice_lines`), orada yeniden karşılaştırılırsa yeni kalemler kendileriyle karşılaştırılır ve değişmiş iade 'aynı' çıkar.
   → CÜMLE: "`paymentInput` çağrısı `reverseEffects`'ten sonra, `undoReturnCuts`'tan önceye alınır; `sameReturn` bir kez editInvoice'ta, kalemler silinmeden okunmuş `before` ile hesaplanır ve sonucu `writeIssued`'a bayrak olarak verilir."
7. G7, ölçünün cümlesi iki anlamlı: "kalemlerin (…) ve peşin geri ödemenin toplamı aynı" toplam karşılaştırması diye okunabilir (2 × 150 ↔ 1 × 300 'aynı' çıkar). S-255-11 = A "miktar, fiyat" diyor. → CÜMLE: "Kalemler tek tek karşılaştırılır (asıl kalem / ürün, miktar, birim fiyat, iskonto, KDV; satır sırası önemsiz, sayı eşit); yalnız peşin geri ödeme toplamla karşılaştırılır."
8. G2, sessiz ezme sürüyor: fatura formunun yazdığı çek bilgisi. Düzenle açıkken çek kartından vade 15.12 → 30.12 yapılırsa yalnız `cheques` güncellenir (CHQ:656), faturanın `updated_at`'i değişmez; ilk kişi yalnız notu kaydedince evrak formdaki eski vade / no / banka ile yeniden yazılır (INV:3705–3712). 2.5.4'ün `paymentView` düzeltmesi yalnız yeniden açılan formu korur. G6 ile cari satırı da eskiye döner.
   → CÜMLE: "`detail().updatedAt` ve `assertFresh`, faturanın ve kendi evrakının (`cheques.invoice_id`) `updated_at`'lerinden en yenisini karşılaştırır; alınmazsa BİLİNEN SINIR yazılır."
9. G3 (b) A, tutar AZALIRSA "sondan geriye" kesmenin kaynağı yok. S-255-16 (2.5.5-IS-LISTESI.md:48) yalnız artışı soruyor ("fark son taksite yazılır"). Var olan kararlar başka yön söylüyor: S249 = A azaltmada kart yeniden kurulur (2.5.0-IS-LISTESI.md:605, :651); karar (4) küçülmeyi vadesi EN ÖNCE gelen taksitten başlatır (server/routes/plans.mjs:848–859). 500 örneği üç yolda farklı: 300 · 200 / 200 · 300 / eşit bölme. Para kuralı (ders 43).
   → CÜMLE: "S-255-16 sorulurken azalış da örneğiyle sorulur (900 → 500); yanıtta azalış yoksa (b) yalnız artış için yazılır, azalışta bugünkü yeni plan kurulur."

### (b) Bozulan kullanım
10. G2, haksız 409 (kullanıcının KENDİ kaydı). `/edit`'te denetim geçer, `confirmDraft` EDM'de olmayan taslağı temizler ve `updated_at`'i kalıcı değiştirir (INV:4469 → clearE :5192–5199, ayrı işlem); ardından `editInvoice` stok / Kasa / banka sorusu döner. Ekran soruyu onaylatıp AYNI gövdeyi yeniden gönderir (HINV:2582 `withStockForce`; client/assets/hof-core.js:516–541) → 409 "siz bakarken değişti". Formdaki bir hatayı düzeltip yeniden kaydetmek de aynı.
    → CÜMLE: "`confirmDraft`'ın 'EDM'de yok' temizliği satırın `updated_at`'ini değiştirmez (`clearE`'ye seçenek; Durum Sorgula'nınki aynen)."
11. G2, Durum Sorgula: `/e-refresh` durum DEĞİŞMESE de `setE` ile `updated_at` yazar (INV:6129, :5172–5173); EDM taslağı düzenlenirken başkası durum sorarsa haksız ret. İş emri yalnız "durum değişmişse de ret" diyor. → CÜMLE: "Durum ve ileti aynıysa sorgu `updated_at`'i değiştirmez; yapılmazsa BİLİNEN SINIR'a yazılır." (Dikkat: `draftStale` INV:1576 `updated_at > e_at` ölçüsünü okur.)
12. G2, programın kendi kalıbı kullanılmıyor: ortak sürüm denetimi (server/lib/row-version.mjs) dururken yerel `assertFresh`; oradaki 'yanıtı kopan kendi kaydı 409 almasın' kararı (row-version.mjs:11–12, STK:327–331, 2.5.0 birleşik tur 4) §9'daki G2 sınırının tersidir. → CÜMLE: "Bu ayrılık §9'da gerekçesiyle yazılır: ürün kartında kapatılmış yol faturada açık kalıyor."
13. G9, cümle bu formlarda YANLIŞ: tek hesapta kimlik gönderilmez, ama (i) satırın önceden hesabı varsa (cari / taksit / kayıt / stok hareketini Düzelt, faturayı Düzenle) tarih açılıştan önceye alınınca sunucu hesapsız yazmaz, 409 verir (server/lib/bank/module-ref.mjs:112–115; fatura `previous` INV:1348); (ii) verilen çekin ödemesinde sunucu çekin kendi hesabını kullanır, yine 409 (CHQ:699–700). Ekran ise "Hesabı Atanmamış'ta görünür" der; tek hesapta 'Hesapsız' seçeneği de yoktur (HBNK:2954).
    → CÜMLE: "Bağlı satırın düzeltmesinde ve verilen çekin ödemesinde 'görünür' cümlesi yazılmaz; o formlarda yalnız 'Bu tarihten önceki … bu hesaba yazılmaz; tarihi düzeltin.' denir."
14. G9, Banka ve Kasa Görüntüleme yetkisi olmayan kullanıcıda cümle HİÇ çıkmaz: `syncBalances` bakiye yoksa ilk satırda döner (HBNK:3163–3165), tarih değişince çağrılan `reloadBalances` de öyle (:3181–3182); banka bakiyesi yalnız `bank.view`'a, Kasa'nınki Kasa yetkisine gelir (server/routes/bank.mjs:91–103). Yanlış "… yazılır." cümlesi tam bu kullanıcıda kalır. Ağ hatasında da eski cümle durur (:3186).
    → CÜMLE: "Açılış cümlesi ayrı işlevdedir; `syncBalances`'ın erken dönüşünden önce ve tarih değişiminde bakiye isteği beklenmeden çağrılır." Fatura formunda da aynı: `reloadInvoiceBalances` (HINV:1560–1563) banka bakiyesi yoksa döner; orada yalnız Banka Görüntüleme'nin yokluğu yeter.
15. G9 "listeden ELLE hesap seçilmişse": çok bankada varsayılan hesap kendiliğinden seçili gelir (HBNK:2957) ve kayıtta 409 alır. → CÜMLE: "Ölçü elle seçmek değil, seçim kutusunda bir hesabın seçili olmasıdır."
16. G3 (b) 26. madde kendisiyle çelişiyor: önce "YALNIZ tutar farklı", sonra "fatura tarihi değiştiyse kartın kayıt tarihi yeni tarih olur". Bugün tarih değişince kart yeniden kurulur (INV:3725 `doc.date === edit.issueDate`). → CÜMLE: "Tarih de değişmişse ne olacağı tek cümleyle: kart korunur mu, yeni plan mı."

### (c) Metin
17. G9'daki yer adı: ekranda "Hesabı Atanmamış Eski Hareketler" (HBNK:359, :641; var olan not :3024). → CÜMLE: "Cümle ekrandaki tam adı kullanır."
18. G5 13: 'vade günü olmayan cari' için ayarlardaki varsayılan Vade Günü de geçerlidir (INV:4344). → CÜMLE: "Kutu, cari VE ayarlarda gün yoksa boşalır."

## 2 ATLANAN KOMŞULAR
Aramalar: `UPDATE invoices`, `updated_at`, `stock_price_history|cutPricesOf`, `\.flows\(`, `attachPicker`, `startForm\(\{`, `pos_settlement`, payment_json kesim alanları, "hesabına yazılır|data-bank-single|İşlemden Sonra" (test).
- G4: devir okuyucusu (madde 1). Stok › Giriş'in fiyatı hareketi Düzelt'ten değiştirilince kart izlemez (STK:583); 512,50 girilip 51,25'e düzeltilen, sonra silinen harekette fiyatlar tutmadığı için kart 512,50 kalır → BİLİNEN SINIR'a.
- G4 dar listesinde yok: `duzenle-korunur-254` (Alış Fiyatı ve geçmiş sayısı), `devir-d4a6-stok-degeri`, `devir-d4a6-v251-zincir`, `devir-d4c3-g`.
- G7 dar listesinde yok: `izt3-stok-iade-canli-250`.
- G8 dar listesinde POS testi yok: `banka-220-pos-valor`, `banka-220-pos-kabul`, `banka-220-pos-iz3`, `pos-komisyon-satis-gunu-250`. `banka-210-hiz-esdegerlik:328` eski `flows` ile birebir karşılaştırır; verisinde POS geçişi görülmedi, yeşil kalması beklenir.
- G9 ekran listesinde yok: `senaryo-tahsile-ver-220`, `senaryo-pos-kart-249` (ikisi de hesap satırını okuyor).
- G1: çağıranlar tam (kart, Takvim, zil → `payDoc` HINV:4107, hof-promises.js:181).
- G2: form açan yollar tam (HINV:2849–2851 kart, :4078 gelen kutusu taslağı); kart yanıtı `detail`'dir.

## 3 KABUL HÜCRELERİ
Yeniden hesaplanan ve TUTAN: G1-1…3, G3-1…4 (681,45 / 4 = 170,36 × 3 + 170,37; 654,50 / 4 aşağı yuvarlanır, lib/plans.mjs:51), G4-1…7, G4-9, G5-1…5, G7-2, G7-3 (kesim sırası karar (4) ile izlendi), G8-1…4.
Belirsiz / zayıf:
- G4-8: belge tarihleri yazılmamış; ikisi aynı ya da artan tarihliyse yanlış kod da geçer. İkinci veri: önce yazılan 07.12, sonra yazılan 01.12 → beklenen 43,25.
- G7-1 ve G7-2: iadenin 150'lik tahsilattan ÖNCE yazıldığı söylenmeli; sıra değişirse kesilen taksit değişir.
- G2-3: çek bağlamak 200 doğru, ama çekin vadesini değiştirmek (madde 8) sınanmıyor.
Eksik hücreler:
- G2: EDM'de olmayan taslak + Kasa / stok sorusu + "Yine de Kaydet" → 200 (denetimi doğru yere koyup damgayı korumayan kod 409 verir). G2-5 bunu yakalamaz.
- G4: aynı fiyatlı çift alış, önce eskisi sonra yenisi silinir; 28.12 alışı 05.01'de iptal + devir (2.081,10 ↔ 20.391,00); geçmişte sonraki satırı olan eski belge (61,40 ↔ 512,50); iskontolu / KDV dahil / dövizli alış; aynı ürün bir faturada iki kalem (50 ve 55 → önceki fiyat).
- G7: toplamı aynı, miktarı ve fiyatı farklı iade (1 × 300 → 2 × 150) bugünkü yolda kalmalı; arşivdeki faturaya ve kilit varken yazılmış iadenin yalnız notu değişir, sonra kilit kalkar → düzeltilmemiş iadeyle aynı kart.
- G9: Banka ve Kasa Görüntüleme yetkisi olmayan kullanıcı; bağlı hareketin tarihini açılıştan önceye almak; çok bankada varsayılan hesap seçili.
- G3: S-255-16 azalışı (madde 9); tarih + tutar birlikte değişir.
- G5: varsayılan Vade Günü ayarlı, carisi günsüz.

## 4 KARAR ÇELİŞKİSİ
- G3 (b) azalış ↔ S249 = A ve karar (4): madde 9; sorulmadan yazılmaz.
- G4 ↔ S-D4B1-1 = A (K'deki kart fiyatı): madde 1; iş emrinin baktığı kararlar arasında yok (§4 listesinde yazılmamış).
- G2 §9 ↔ 2.5.0 birleşik tur 4 (yanıtı kopan kendi kaydı): madde 12.
- G7 ↔ karar (4) / C7B §20.4–20.5: S-255-11 = A ile daraltılmış, çelişki yok. G8 ↔ banka planı satır 306–307 ve 1258: uyumlu. G9 ↔ plan §10.3: kayıt kuralı değişmiyor, uyumlu. G5, G6: çelişen karar bulunmadı.

## 5 ÇÜRÜTÜLEMEYEN ANA MADDELER
- G1: seçici ve gövde (HINV:2913, :2925; HBNK `accountBody`); alışta kart ve havale gövdesi aynı kalıyor.
- G2'nin çekirdeği: üç yol sürüm bakmıyor (INV:4428, :4441, :4476); tahsilat, mahsup, çek bağlama `invoices.updated_at`'e dokunmuyor; kesim kaydı yazımları da (yalnız `payment_json`).
- G4'ün tek alış, araya giren alış, Düzenle ile fiyatı değişmiş alış, elle fiyat, hizmet kalemi ve Silinenler kolları.
- G5: Düzenle (`dueFollows`), kayıtlı taslak, Kopyala, peşin ↔ vadeli geçişi ve elle vade ayrımı.
- G6: metni taşıyan üç yer tam; tahsil / ödeme olayı cari satırı yazmıyor (lib/cheques.mjs:72–97); açıklama kilit izinde yok (lib/integrity-scope.mjs:52–66); evrak türü değişimi zaten `coreChanged` (CHQ:539).
- G7: dokuz kesim alanı tam; `heldLegacy` / `heldReplay` açılışta kalkıyor (INV:3372–3380).
- G8: sorgu ve ters kaydı; başka gider türü etkilenmiyor. G3 (a): alanların hepsi kartta ve `createForAccount` parametresinde var (plans.mjs:2220–2232); `plans.mjs`'e ekleme gerekmiyor.

## 6 GÖSTERİLEMEDİ / OKUNMADI
- G6 yazı değişikliğinin saklanan defter fişi açıklamasına ya da başka önbelleğe yansıması: okunmadı.
- G9'da forma gönderilen yapay `change` olayının başka form dinleyicilerini bozması: gösterilemedi.
- G7'de ödeme yolu (nakit ↔ havale) değişip toplam aynı kalınca kartın etkilenmesi: gösterilemedi.
- Devri Yenile oturumunun tamamı izlenmedi; madde 1'de yalnız ortak fiyat okuyucusu ve arşiv yazımı okundu.
- kabul-*, not.md, müşteri verisi açılmadı; hiçbir şey koşulmadı.

## SONRAKİ SÜRÜME
- Yok.
