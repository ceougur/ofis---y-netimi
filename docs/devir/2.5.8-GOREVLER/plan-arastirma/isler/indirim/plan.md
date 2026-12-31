### 21) Taksitte pazarlık indirimi (S-258-5 = A; önce yeniden inceleme)

Betikler bu klasörde (`node <betik> <ağaç>`). Bugünkü program: `uret.mjs` → `uret.txt` (88 hücre; süre sınırına takıldı, kalanı `uret2.txt`), `cift.mjs`, `kural.mjs`, `devir.mjs`.
Denemeler (yalnız kopyada, yama dosyaları duruyor): A'nın kendisi `a-deneme.mjs` + `deneme.patch` · daha basit yol `b-deneme.mjs`, `c-deneme.mjs`, `bagli.mjs`, `son.mjs` + `deneme-tek-kayit.patch` (deneme.patch'in üstüne).

**SONUÇ KISA:** bulgu doğru ve bildirilenden ağır: Mevcut Borç kartında Toplam düşürülünce indirim yapılan 1.200 TL aynı gün Gecikmiş Borç'a geçiyor ve WhatsApp hatırlatmasında müşteriden isteniyor.
A'nın yazıldığı hâli (Toplam'ı düşür + cariye Alacak Yaz) üç yerde yetmiyor; aynı isteği karşılayan daha basit bir yol denendi ve bütün kartlarda doğru çıktı → kararın biçimi değişeceği için SORULUR.

#### BUGÜN (12.000 TL, 6 × 2.000, 1. taksit ödenmiş, indirim 1.200; doğrusu: kart 8.800 = cari 8.800, hatırlatma 0)
| Yol | Taksit kalanları (2–6) | Kart Kalan / cari | Gecikmiş ve hatırlatma |
|---|---|---|---|
| Düzenle → Toplam 10.800, Mevcut Borç | 2.000 · 2.000 · 2.000 · 2.000 · 800 + "Taksitlerin toplamı … fazla" uyarısı | 8.800 / **10.000** | **1.200** |
| aynı, Yeni Borç kartı | aynı, uyarı aynı | 8.800 / 8.800 | 0 |
| Otomatik Dağıt 10.800 / 6, Mevcut Borç | 1.600 · 1.800 × 4 | 8.800 / **10.000** | **1.200** |
| aynı, Yeni Borç | 1.600 · 1.800 × 4 | 8.800 / 8.800 | 0 |
| Alacak Yaz (İndirim), üç kart türü | 800 · 2.000 × 4 (indirim ayrı gün yazılınca) | 8.800 / 8.800 | 0 |
| Taksiti tek tek 1.760'a indir, Mevcut Borç | 1.760 × 5, "az" uyarısı | 10.000 / 10.000 | **1.200** |
| aynı, Yeni Borç / fatura kartı | 1. taksit 1.200 yeniden açılır (ödenen 2.000'in 800'ü bölünmemiş kısma gider) | 10.000 / 10.000 | 0 |
| Borç Yaz satırını 10.800 yap | 800 · 2.000 × 4 | 8.800 / 8.800 | 0 |
| Fatura kartı: Düzenle, Otomatik Dağıt | 409 (tutar faturadan gelir) | — | — |
| Fatura Düzenle | tahsilat varsa 409; yoksa 6 × 1.800; elle vadelide 2.000 × 5 + 800 | eşit | 0 |
- Hatırlatma, borcun vadesi yoksa ya da geçmişse çıkar (tablodaki hâl). Borcun ileri vadesi varsa 1.200 o güne kadar gecikmiş görünmez, cari yine 10.000'dir (`devir.txt` "ikiz MBgeç").
- Gecikmiş taksitte (1. taksit 5 gün gecikmiş) Mevcut Borç + Toplam: kartta geciken 2.000, caride ve hatırlatmada 3.200. Alacak Yaz'da 800 / 800.
- Elle vade ve not: Düzenle ve Alacak Yaz'da durur, Otomatik Dağıt'ta silinir.
- Son taksitten büyük indirim (2.500): Toplam'la son taksit 0, beşinci 1.500; Mevcut Borç'ta hatırlatma 2.500. Kalanın tamamı (10.000): kart Kalan 0, cari 10.000, hatırlatma 10.000.
- İndirimden sonra 2.000 tahsilat hiçbir yolda farkı kapatmıyor (`uret.txt` "+ 2.000 tahsilat" satırları).
- Aynı gün: Mevcut Borç'ta borç + kart + indirim aynı günse Alacak Yaz son taksitten düşer (2.000 × 4 + 800; S97 = A). Yeni Borç ve fatura kartında aynı gün de sıradaki taksitten (`c.txt`). Müşterinin "son kısma ekliyor" dediği: Düzenle ya da bu aynı gün hâli.
- Sıklık: pazarlık her ofiste; Mevcut Borç kartı (veresiye satış → taksit) da sık. Kayıp: indirim yapılan para müşteriden yeniden istenir.
- Ekran ve PDF okundu (`ekran3.mjs`; `ekran/indirim-bugun.png`): taksit ekstresinde üstte 10.800, taksit toplamı 12.000; cari ekstresinde 10.000.

#### NEDEN VE YERİ
- `server/routes/plans.mjs:1333` (PUT kart): yalnız `plans.total` yazar (1393), taksit satırlarına ve cariye dokunmaz. Otomatik Dağıt 1454, tutarı 1473'te aynı biçimde yazar.
- Mevcut Borç kartı cariye borç yazmaz, var olan borcu böler. Kart küçülünce aradaki 1.200 kartın dışına, borcun kendi satırına döner; vadesiz borç ertesi gün gecikmiştir (S1 = A) → hatırlatma (`server/routes/whatsapp.mjs:146`, `reminderDebt`).
- Son taksitin Kalan'ı kuyrukta sondan kırpıldığı için 800 görünür. Uyarı: `client/assets/hof-plans.js:495`. Form: 651 (alan), 755–767 (gönderim), Otomatik Dağıt penceresi 785–803, taksit düzeltme 806.
- Faturanın kartı: 1353'te ret. Devirle gelen kart: 1382'de ret (Otomatik Dağıt'ta 1468).

#### A'NIN GÖZDEN GEÇİRİLMESİ (her cümle)
1. **"Kalan taksitlere eşit böl / son taksitten düş"**: doğru. Eşit bölünen İNDİRİM olmalı (her açık taksitten 240), kalanın yeniden bölünmesi değil: yoksa kısmen ödenmiş ya da elle tutar verilmiş taksit büyüyebilir. Pay GÖRÜNEN kalandan hesaplanır; kartın kendi kalanından alınırsa kart seçilmeden 2.000 ödemiş müşteride 1.600 · 1.800 × 4 çıkıyor (`cift.txt` 15).
2. **"Mevcut Borç kartında indirim cari borcundan da düşer"** (Toplam 10.800 + Alacak Yaz 1.200), indirim İKİ KEZ düşebiliyor mu: **EVET, kartta.** Borcun vadesi taksitlerden sonraysa Alacak Yaz sıradaki taksiti kapatıyor, kartın bıraktığı 1.200 kendi vadesinde açık kalıyor: kart **7.600**, cari 8.800, 2. taksit **560** (`cift.txt` 3 ve 5). 2.5.7'nin stok iadesindeki aynı hata (S-256-10 = A; `server/lib/obligation-queue.mjs:1776–1793`).
   Aynı yama indirime de verilince 17 hücrenin beklenen yazılı 16'sı uyuyor (`a.txt`). Yani A da para çekirdeğine dokunur.
3. **Yazım yanlışı**: Yeni Borç'ta Toplam düzelir, cari kendiliğinden düşer. Mevcut Borç'ta yanlış olan borç satırıdır; Borç Yaz düzeltilince kart kendiliğinden küçülüyor (2.5.7, S-256-7 = A). Program tutarın neden düştüğünü bilemez → pencere nedeni sormalı.
4. **Alacak Yaz ile çelişki**: kullanıcı ayrıca Alacak Yaz da girerse cari iki kez düşer (7.600 = 7.600; `cift.txt` 10). Kılavuz bugün "faturasız indirimde Alacak Yaz" diyor (`docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html:249`) → kılavuz ve bildirim cümlesi birlikte değişmeli. Önce elle Alacak Yaz, sonra kartı küçültmek: borcun vadesi geçse 7.600 / 8.800 (`a.txt` 24).
5. **Otomatik Dağıt**: Toplam orada da düşürülebiliyor; aynı soru orada sorulmazsa 1.200 hatırlatması sürer.
6. **Kasa / KDV / Gelir Tablosu** (`kural.txt`): Kasa ve KDV değişmez (kod okundu, koşulmadı). Mevcut Borç + Toplam: Gelir Tablosu'nda hiçbir iz yok. Alacak Yaz: 611, indirimin yapıldığı ay. Yeni Borç + Toplam: 600.90 kartın Kayıt Tarihi ayında 12.000 → 10.800, yani GEÇMİŞ ayın satışı azalır.
7. **Geri alma**: A'da indirim satırı silinince kart 10.800'de kalır, 1.200 yeniden hatırlatılır (`cift.txt` 11) ve kart büyütülemez (`cover-grow`, plans.mjs:1385) → kesilen taksitlerin saklanıp geri yazılması gerekir (denendi, `a.txt` 19).
8. **Devir**: 2026'da açılmış kartta, devirden sonra Toplam 409 (`devir.txt`, üç kart). 2.5.8 Şubat'ta çıkınca açık kartların çoğu devredilmiş olur → A onlarda ÇALIŞMAZ. **Dönem Kilidi**: Yeni Borç'ta 409, Alacak Yaz aynı gün kabul. **Fatura kartı**: tutar kilitli, A hiç uygulanmaz.
9. **Yetki**: kart düzenleme `plans.manage`, Alacak Yaz `accounts.manage` (accounts.mjs:1502). İndirim ikisini de istemeli.
10. **Eski kararlar**: S97 = A ve elle vade kararı duruyor. DÜZELTME: elle vade kararının numarası iş listesinde ve koddaki açıklamada (invoices.mjs:3601) "S-255-10 = B" yazıyor; belgede bu karar **S-255-16 = A**'dır (2.5.5-IS-LISTESI.md:71, 125), S-255-10 = A "bulguyu kim düzeltir"dir (100).

#### DAHA BASİT YOL: TEK KAYIT (öneri)
Kartın Toplam'ı değişmez. Program cariye TEK satır yazar: Alacak Yaz, Neden İndirim / İskonto, bugünün tarihi; yanına hangi taksitten ne kadar düştüğünü kaydeder. Borç sırası o satırı en eski taksite değil, yazılı paylara uygular.
| | A (Toplam düşer + Alacak Yaz) | TEK KAYIT |
|---|---|---|
| Mevcut Borç / Yeni Borç | 5 × 1.760, 8.800 = 8.800 | aynı |
| Fatura kartı · devredilmiş kart · kilitli ayın Yeni Borç kartı | çalışmaz (409) | çalışır, aynı sayılar (`b.txt`, `son.txt`) |
| Borcun vadesi taksitlerden sonra | ek kural ister | kendiliğinden doğru |
| İndirim iki kez düşer mi | kart ve cari ayrı ayrı azaltılır, bağ kopabilir | tek satır, iki yer yok |
| Geri alma | satırı sil + kesilen taksitleri geri yaz | satırı sil, kart kendiliğinden 5 × 2.000 (`c.txt`) |
| Gelir Tablosu | Yeni Borç'ta geçmiş ayın satışı azalır | her kartta 611, bugünün ayı (`son.txt`: Kasım aynı, Aralık 611) |
| Aynı gün | eşit | eşit (kayıt sırası düzeltmesiyle) |
| Kartın üstü | Toplam 10.800 | Toplam 12.000 · Alacak Yaz ile Kapanan 1.200 · Kalan 8.800 |
Kanıt: `b.txt` 7 kart × 9 adım, devredilen dosya ile devredilmeyen ikizi arasında **fark 0**, iki dosyada Mutabakat Testi temiz. Taksit seçilerek 1.000 / 1.760 / 2.000 tahsilat doğru (`bagli.txt`). 25.01'de hatırlatma 1.760 (`son.txt`). Kuruş: 1.000,01 → 1.800 × 4 + 1.799,99.
Eksiği: (a) tahsilat formu kartın kendi kalanını önerir (S118 = B): 2. taksitte 1.760 yerine **2.000** yazar (`bagli.txt`); indirimli kısım öneriden ve sınırdan düşmeli. (b) Fatura listesinde açık tutar 10.000 kalır, Mahsup Et ister (`son.txt`). (c) İndirimden sonra Otomatik Dağıt paylaşımı bozar, indirim sıradaki taksite döner (`c.txt`): pay yeniden kurulmalı.

#### ÇÖZÜM (TEK KAYIT seçilirse)
1. `client/assets/hof-plans.js`: kart penceresine **İndirim** düğmesi. Düzenle ve Otomatik Dağıt'ta Toplam düşürülünce aynı pencere kendiliğinden açılır; "İndirim" seçilirse Toplam eski hâlinde kalır.
2. `server/routes/plans.mjs`: yeni uç `POST plans/:id/discount { amount, spread: equal|last, updatedAt, istek kimliği }`; pay görünen kalandan (`withQueue` + `queueBuild`), kuruş farkı son açık taksite, kalandan büyükse 400. Değersiz Alacak'lı caride Alacak Yaz'ın bugünkü sorusu aynen.
3. `server/routes/accounts.mjs`: satırı `addEntry` yazar (`glReason: "discount"`); paylar aynı işlemde ize yazılır (`stock.return.cuts` düzeninde, göç yok). Satır düzeltilip küçültülürse pay sırayla kısalır (1.000 → 1.760 × 4 + 1.960); öneri: paylar yeni tutara göre yeniden kurulsun.
4. `server/lib/obligation-input.mjs:371`: payları kuyruk girdisine ekler. `server/lib/obligation-queue.mjs`: `meet` (1794) önce yazılı payları kapatır; olay sırasında (1534) bu satır kartın açılışından sonra gelir. Aynı milisaniyede satır kartın önüne geçiyor (sahte sabit saatte görüldü) → eşitlikte de kart önce.
5. Otomatik Dağıt açık payı yeni taksitlere yeniden dağıtır. Tahsilat formunun önerisi ve sınırı indirimli kalandan.
6. "Tutarı Yanlış Yazmıştım" seçilirse: Yeni Borç'ta Toplam düşer, fark seçilen biçimde taksitlere işlenir. Mevcut Borç'ta kart küçülmeden önce "Borç satırını düzeltin; kart kendiliğinden küçülür" denir.

#### AYNI KODU KULLANAN YOLLAR
Kart penceresi, Taksitler listesi, cari kartı, zil / takvim / Vade Takip, nakit akışı, WhatsApp (elle ve otomatik), taksit ekstresi ve cari ekstre PDF / Excel, mobil özet ve mobil tahsilat, Rapor Merkezi: hepsi aynı kuyruktan okur (`lib/obligation-queue.mjs`). Ayrıca: devir (`lib/devir/plan.mjs`, `history.mjs:302` çevresi), Devri Yenile (`renew.mjs`), Silinenler'den satır geri yükleme (`accounts.mjs` `restoreEntry`), Mutabakat Testi (`lib/integrity.mjs`), tahsilat sınırı (`roomOf`), Değersiz / şüpheli kalan.

#### NASIL BOZULUR?
İndirim → tahsilat ve tersi · iki indirim · indirim, sonra satırı sil / geri yükle / düzelt / başka cariye taşı · taksiti sil ya da vadesini değiştir · Otomatik Dağıt · Kartı Kapat ve Yeniden Aç · kartı sil ve geri yükle · kalan kadar ve kalandan fazla · kuruş · kısmen ödenmiş ve gecikmiş taksit · iki kartlı cari · bölünmemiş kısmı olan kart · avanslı müşteri, sonradan fazla ödeme · stok iadesi / iade faturası sonrası · aynı gün, aynı milisaniye · iki kişi aynı anda, yanıtı kopan istek (iki satır yazılmaz) · indirim eski yılda → devir → ikinci devir → Devri Yenile · kilit kon / kaldır · 2.5.7 yedeği geri yükle · Alacak Yaz'ı elle de girme.

#### TESTLER
- Yeni `test/taksit-indirim-258.test.mjs`: 3 kart türü × (ödenmiş, gecikmiş, elle vade, kısmî) × (eşit, son) + yukarıdaki liste. Hangi yanlış kod geçerdi: "en eski taksite uygula" 1.760 hücresinde; "Toplam'ı da düşür" 12.000 / 8.800 hücresinde; "kartın kendi kalanından böl" kart seçilmeden ödemeli hücrede kırmızı olmalı. Geri alma ikizle sınanır.
- Yeni `test/taksit-indirim-devir-258.test.mjs` (devirli = devirsiz) ve e2e `test/e2e/senaryo-indirim-258.mjs` (pencere, Vazgeç, dokunmadan kaydet).
- Komşular: kart-kucultme-257, kart-borc-iade-257, kart-bolunmemis-257, kart-kismen-bolunmus-257, kart-borc-gorunum-257, kart-kalan-sinir-255, kart-avans-sirasi-255, alacak-nedeni-255, obligation-input-250, tyk-*, iki-kart-devir-254, plans, mobil ve WhatsApp hatırlatma testleri, mutabakat + güvenilirlik (ders 60), rastgele dizi (ders 64), `obligation-queue` mutasyonu. Kâhin: yeni kural olarak toplu cari kâhini bakımına.
- Denemede koşulan: A kopyasında kart-kucultme 66, kart-borc-iade 54, kart-bolunmemis 48, kart-kismen-bolunmus 16, kart-borc-gorunum 26, obligation-input 2, d5-iade-son-taksit 8, kart-kalan-sinir 34, tyk-son + tyk-kapanis 55, hepsi geçti. Tek kayıt kopyasında kart-kucultme 66, obligation-input 2, tyk-kapanis 35, plans 12, hepsi geçti (olay sırası düzeltmesi dahil).

#### ÇELİŞKİ DENETİMİ
S-258-5 = A (2.5.8-IS-LISTESI.md:64–76): amaç korunur, biçimi değişir → SORU. S97 = A (2.5.0-IS-LISTESI.md:878): yalnız paylı indirim satırına istisna; genel netleşme aynen. S118 = B (aynı belge 846): "önerilen tutar kartın kendi kalanından"; gerekçesi carinin avansıydı, indirim karta aittir → soruda yan yana yazıldı. S-MMI-2 = A (611) aynen. S-254-KART-KALAN = B (Alacak Yaz Kalan'dan düşer, kendi adıyla) aynen. S-256-10 = A, S-256-7 = A, S242 = A dokunulmaz. S-255-16 = A dokunulmaz. "Alacaktan vazgeçme cari kartında Alacak Yaz" (kılavuz 301) ile aynı kayıt.

#### DOSYALAR
Ürün: server/routes/plans.mjs, server/routes/accounts.mjs, server/lib/obligation-input.mjs, server/lib/obligation-queue.mjs, server/lib/audit-catalog.mjs, client/assets/hof-plans.js, docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html (+ PDF). Gerekirse server/lib/devir/history.mjs. Test: yukarıdaki üç yeni dosya.

#### BOYUT VE RİSK
Orta; **para çekirdeği** (kuyruk). 1, 2, 9 ve 10. işlerle aynı dosyalar → aynı ajan ya da onlardan SONRA. Yanıtı bekler. Bir tam `npm test` + dar kontrol + hız ölçümü (izden okuma yalnız Alacak Yaz satırı ve kartı olan caride).

#### KULLANICIYA GÖSTERİLECEK ÖRNEK (12.000, 6 taksit, biri ödenmiş, 1.200 indirim; metinler öneridir)
1. Taksit kartında **İndirim**'e basar (ya da Düzenle'de Toplam Tutar'ı 10.800 yazıp Kaydet der).
2. Pencere **Taksit İndirimi**: "Kartın kalanı 10.000,00 TL. İndirim müşterinin borcundan da düşer; ayrıca Alacak Yaz girmeyin."
   - *(yalnız Düzenle'den gelince)* **Tutar Neden Düşüyor?** İndirim Yaptım / Tutarı Yanlış Yazmıştım
   - **İndirim Tutarı (₺)**: 1.200,00
   - **Taksitlere Dağıtım**: Kalan Taksitlere Eşit Böl (5 taksit, her biri 1.760,00) / Son Taksitten Düş (son taksit 800,00)
   - Faturalı kartta ek satır: "Faturanın tutarı ve KDV'si değişmez."
   - Düğmeler: **Vazgeç**, **İndirimi Kaydet**
3. Bildirim: "1.200,00 TL indirim yazıldı. Kalan 8.800,00 TL."
| | İndirimden önce | Bugün (Düzenle) | Yeni (eşit) | Yeni (son taksitten) |
|---|---|---|---|---|
| Taksit 1 | ödendi | ödendi | ödendi | ödendi |
| Taksit 2–5 | 2.000 | 2.000 | 1.760 | 2.000 |
| Taksit 6 | 2.000 | 800 | 1.760 | 800 |
| Kartın Kalan'ı | 10.000 | 8.800 | 8.800 | 8.800 |
| Müşterinin borcu | 10.000 | **10.000** | 8.800 | 8.800 |
| Hatırlatmada istenen | 0 | **1.200** | 0 | 0 |
Geri alma: cari kartında "Taksit indirimi" satırı silinir, taksitler 2.000'e döner. Ekran görüntüsü (denemenin kart hâli, pencere yok): `ekran/indirim-yeni.png`.

#### SORU (S-258-5'in biçimi)
Eski karar: Toplam Tutar düşürülünce program sorsun; indirim taksitlere bölünsün, Mevcut Borç kartında cariden de düşsün.
Bulgu: bu yol geçen yıldan devredilmiş kartlarda ve faturalı kartlarda çalışmıyor (program tutarı değiştirtmiyor); Yeni Borç kartında da indirimi bugüne değil, satışın yapıldığı eski aya yazıyor.
Örnek: Ayşe Hanım'ın 12.000 TL'lik, 6 taksitli kartı var, birini ödedi, 1.200 TL indirim yaptınız.
- **A (ÖNERİ)** Kartta Toplam 12.000 kalır, yanında 1.200 indirim ayrı görünür, Kalan 8.800 olur; beş taksit 1.760'a iner (ya da son taksit 800). Müşterinin borcu 8.800. Her kartta çalışır, faturalı ve devredilmiş dahil; satırı silince eski hâline döner. Tahsilat formu da 1.760 önerir (bugünkü kuralla 2.000 önerirdi).
- **B** Eski kararın yazıldığı gibi: Toplam 10.800'e iner, taksitler ve borç aynı sayılar. Yalnız bu yıl açılmış, faturasız kartlarda çalışır; öbürlerinde Alacak Yaz kullanılır, indirim sıradaki taksitten düşer.
- **C** Program böyle kalsın; kılavuza "indirimi Alacak Yaz ile girin, Toplam Tutar'ı değiştirmeyin" yazılır. Hatırlatmada fazladan 1.200 istenmesi sürer.
Öneri nedeni: tek kayıt olduğu için indirim iki kez düşmez ve yılbaşından sonra elinizdeki kartların hepsinde çalışır.

#### SONUÇ: SORULUR (yanıt A ya da B ise YAPILIR)

#### BU İŞİN DIŞINDA GÖRÜLEN (düzeltilmedi)
- Taksitli faturanın kartında son 5 taksit silinip tek taksit kalınca, 4.000 TL alınmışken kart Tahsil 6.000 / Kalan 6.000, cari 8.000 (`fatura-taksit-sil.txt`). 1–4 taksit silinince ve Yeni Borç kartında doğru; Mutabakat Testi görmüyor. Seyrek; neden aranmadı.

#### DENENMEYEN
Pencerenin kendisi (yalnız metin önerisi) · ikinci devir ve Devri Yenile'de payların taşınması · Silinenler'den geri yükleme · şüpheli / Değersiz'li ve iki kartlı caride indirim · iki kişi aynı anda · mobil ekran · hız ölçümü · tam `npm test` · kart yeniden açma. Yaygın programların davranışı okunmadı, yazılmadı.
