# Son kart turu (31.12.2026) — K1–K5

Bütün betikler bu klasörde; `node <betik> <ağaç>`. Bugünkü sayılar yayındaki v2.5.7 kodundan (`*.txt`), denemeler kendi kopyamdan (`*-yeni.txt`).
KDV'siz örnekler; tutarlar TL. Dört düzeltme denemesi (K1, K2, K3, K5) aynı kopyada birlikte koşuldu.

### K1) Faturanın taksit kartında Kalan, gerçek borçtan az görünüyor
1. KOŞU (`k1.mjs` → `k1.txt`; `k1b.mjs` → `k1b.txt`): 12.000'lik taksitli fatura, 6 × 2.000. Neden "5 taksit silmek" değil: **kartta bırakılan taksitlerin toplamından fazla para alınınca** fazlası iki kez sayılıyor.
   - 5 taksit silindi, 4.000 alındı: Tahsil 6.000 / Kalan 6.000, cari ve fatura 8.000. · 4 taksit silindi, 5.000 alındı: 6.000 / 6.000, cari 7.000; 6.000 alındı: 8.000 / 4.000, cari 6.000.
   - 2 taksitli, 1'i silindi, 7.000 alındı: 8.000 / 4.000, cari 5.000. · **Silmeden**, son 4 taksit 500'e indirildi, 7.000 alındı: 8.000 / 4.000, cari 5.000. Kart penceresi, Taksitler listesi ve cari kartı üçü de yanlış; devirden sonra da sürüyor. Ekstre ve makbuzdaki "Kalan borç" da aynı sayıyı basar (plans.mjs:1855, 1863; okundu, koşulmadı).
   - Yeni Borç ve Mevcut Borç kartlarında aynı adımların hepsi doğru.
2. DOĞRUSU: Tahsil = alınan para, Kalan = 12.000 − alınan = cari = faturanın açığı. Eldeki örnekte 1–4 taksit silinince doğru çıkması, 4.000'in kalan taksitlerin toplamını aşmamasındandı.
3. SIKLIK: bazen. Taksiti silen ya da tutarını düşüren ve toplu para alan ofiste. Kayıp: karta bakan, müşteriden 2.000 eksik ister. Cari, fatura, Gecikmiş Borç doğru. Otomatik Dağıt'ta olmaz (toplam hep tutar); Fatura Düzenle tahsilat varken zaten kapalı (`indirim/plan.md`).
4. ÇARE (koşuldu): kartta Otomatik Dağıt → 8.000 / 4.000, cari 4.000 (`k1b.txt`). Kullanıcı yanlışı görmezse yapmaz.
5. NEDEN: `server/routes/plans.mjs:441` (`shownTotals`). "Bölünmemiş kısma yazılan para" yalnız Mevcut Borç kartında ayrıca eklenmeli; faturanın kartı da aynı işareti (`coversBalance`) taşıdığı için ona da ekleniyor, oysa o para zaten sayılmış. v2.5.0'dan beri (366. satır).
   Mutabakat Testi görmüyor: kartın kendi hesabını (`ownRemaining`, burada doğru 8.000) okuyor, gösterileni değil. ÇÖZÜM denendi, tek satır: koşul `tyk?.coverage?.has(plan.id)` (`deneme-k1.patch`). Bütün satırlar doğru; komşu testler kart-bolunmemis 48, kart-kismen-bolunmus 16, kart-kucultme 66, kart-kalan-sinir 34, plans 12, hepsi geçti. Bozduğu görülmedi.
6. KARAR: S129 = A (kod notu plans.mjs:339): "taksit kartının penceresindeki 'Tahsil Edilen' / 'Kalan' … TEK KUYRUKTAN gösterilir". Bulgu bu karara AYKIRI; düzeltme kararı değiştirmez.
7. SONUÇ: **SORULUR** (para çekirdeği değil, gösterim; K2 ile aynı ajan).

SORU: 12.000 TL'lik faturayı 6 taksite böldünüz; müşteri daralttı, son dört taksiti 500'e indirdiniz, 7.000 TL aldınız. Müşterinin borcu 5.000, taksit kartı "Kalan 4.000" yazıyor.
- **A (ÖNERİ)** Kart da 5.000 yazsın. Bedeli yok: başka sayı değişmez, soru çıkmaz.
- **B** Kart, taksitlerin toplamı tutarı karşılamayınca Otomatik Dağıt'a yönlendirsin; sayı yine o zamana kadar yanlış kalır.
- **C** Uç durum, böyle kalsın.

### K2) Taksitli faturada indirim: borç bitiyor, fatura "Vadesi Geçti 1.200" kalıyor
1. KOŞU (`k2.mjs` → `k2.txt`, `k2b.mjs` → `k2b.txt`): 12.000, 6 taksit, 2.000 ödendi, Alacak Yaz 1.200, sonra 8.800 alındı.
| | İndirimden sonra | 8.800 de alınınca |
|---|---|---|
| Kart Kalan / cari | 8.800 / 8.800 | 0 (Tamamlandı) / 0 |
| Fatura listesi ve penceresi | açık **10.000**, Taksitte | açık **1.200**, **Vadesi Geçti**; "Açık" süzgecinde ve liste özetinde (açık 1.200, gecikmiş 1.200) |
| Açık Faturalar raporu, Yaşlandırma, takvim, hatırlatma | doğru (rapor taksitli faturayı yazmaz) | boş, 0 (doğru) |
2. DOĞRUSU: fatura açığı = kartın Kalan'ı: 8.800, sonra 0 / Ödendi.
3. SIKLIK: taksitli faturada pazarlık yapan her ofiste. Fatura listesinde ödenmiş müşteri sonsuza kadar gecikmiş görünür; hatırlatma gitmez.
4. ÇARE: Mahsup Et **409**, Alacak Yaz'ı faturaya bağlama **400**, Tahsilat'ı faturaya bağlama **409**. Çalışan tek yol (koşuldu): Alacak Yaz silinip iade faturası kesilmesi (40 adetten 4'ü; tek kalemde 0,1 adet → kart 10.800 / 8.800, sonunda Ödendi). Bu iade faturası demektir, satış ve KDV de değişir; indirimin karşılığı değildir.
5. NEDEN: faturanın durumu "Alacak ödeme değildir" kuralıyla ayrı hesaplanır (`server/lib/invoice-settle.mjs:17`); kart 2.5.5'ten beri Alacak Yaz'ı düşer (`plans.mjs:448`), fatura satırı düşmez (`server/routes/invoices.mjs:989` `shownState`: kendi kartı olan faturayı olduğu gibi bırakır).
   ÇÖZÜM denendi (`deneme-k2.patch`): kuyruk, kartı kapatan Alacak Yaz payını fatura satırına yazar; `shownState` gösterilen açıktan düşer, 0'da "Ödendi". Sonuç 8.800 → 0 Ödendi; satır silinince 1.200 geri geldi. Testler: alacak-nedeni 6, fatura-liste 4, tyk-ekranlar 13, tyk-önbellek 7, şüpheli-kuyruk-defter 32, tyk-kilit-taksitli 1, kart-borc-gorunum 26, hepsi geçti.
   Fatura penceresine "Alacak Yaz ile Kapanan 1.200" satırı da gerekir (yapılmadı). İndirimi faturaya bağlı yazmak gerekmez.
6. KARAR: S-254-KART-KALAN = B (2.5.4-IS-LISTESI.md:83): "taksit kartının üstündeki Kalan, cariye yazılan Alacak Yaz'ı düşmüyor (kart 900, Alacak Yaz 100 → Kalan 900, borç 800); … 2.5.5'te düzeltilir". 2.0.17 kuralı (2.4.5-IS-LISTESI.md:72): "elle yazılan Alacak ödeme değildir". İki karar taksitli faturada çakışıyor; taksitsiz faturada kural ve Mahsup Et aynen kalır.
7. SONUÇ: **SORULUR** (S-258-5 indirim işiyle birlikte; o iş yapılsa da bu ayrıca gerekir).

SORU: Ayşe Hanım'ın 12.000 TL'lik taksitli faturasında 1.200 indirim yaptınız, kalanını aldınız. Borcu 0, kartı "Tamamlandı"; ama Fatura listesinde o fatura 1.200 TL "Vadesi Geçti" diye duruyor ve bugün kapatmanın yolu yok.
- **A (ÖNERİ)** Taksitli faturada indirim kartın Kalan'ından düştüğü gibi faturadan da düşsün; fatura "Ödendi" olsun. Bedeli: eski dosyalarda da böyle faturaların açığı ve liste özeti güncellemeyle azalır; Alacak Yaz'ı indirim dışında bir nedenle yazdıysanız o da faturayı kapatmış görünür (kart bugün zaten öyle). Taksitsiz faturada hiçbir şey değişmez.
- **B** Taksitli faturada da Mahsup Et açılsın; her indirimde siz ayrıca basarsınız.
- **C** Böyle kalsın.

### K3) Aralık'ta kapatılan kart Ocak'ta yeniden taksite bağlanamıyor
1. KOŞU (`k3.mjs` → `k3.txt`; Mevcut Borç, Yeni Borç, fatura kartı): 12.000, 4.000 ödendi, 20.12'de Kartı Kapat, devir, 12 Ocak.
   - Başta: cari 8.000, Gecikmiş 8.000, hatırlatma 8.000. Yeniden Aç: **409**. "+ Taksit Planı → Carinin Mevcut Borcu" 8.000: **400** "taksitlendirilecek borcu yok … o kart yeni yılda açılmaz … Devri Yenile".
   - "Yeni Borç" 8.000: **kabul edilir, uyarı yok**; cari **16.000** olur, Gecikmiş 8.000 kalır (borç iki kez).
   - Devredilmemiş ikizde: Yeniden Aç + Otomatik Dağıt 200; cari 8.000, Gecikmiş 0.
2. DOĞRUSU: ikizdeki gibi. Durum sayıları (8.000) doğru; yanlış olan yolun kapalı olması ve "Yeni Borç" tuzağı.
3. SIKLIK: Ocak–Şubat'ta, kartı kapatıp sonra yeniden anlaşan ofiste. Kayıp: müşteriye taksit yapılmışken 8.000 "gecikmiş" hatırlatılır ya da borç iki kez yazılır.
4. ÇARE (koşuldu, `k3-yenile.txt`): yönetici Devri Yenile ile geçen yılı açar, Yeniden Aç, Otomatik Dağıt, Bitir → Gecikmiş 0. İkinci yol: Alacak Yaz + aynı tutarda Yeni Borç kartı; cari ve Gecikmiş doğru, ama yeni satış ve indirim gibi görünür (Gelir Tablosu okunmadı) → önerilmez.
5. NEDEN: `server/routes/plans.mjs:1244` `closedInDevir`, `:1367`. ÇÖZÜM denendi (`deneme-k1-k3.patch`): yalnız kalanı borçta duran kartta ve tutar / cari / Kayıt Tarihi değişmiyorsa Yeniden Aç serbest. Üç kart türünde devirli = devirsiz; ardından 1.000 tahsilat ve Devri Yenile: "done", sayılar aynı, Mutabakat temiz (`k3b-yeni.txt`). Koşulmadı: ikinci devir, Devri Geri Al, kalanı düşülmüş eski kart (kapalı kalır).
6. KARAR: BM-255-KAPALI-KART (2.5.5-IS-LISTESI.md:331, BAŞ MİMAR KARARI): "Kapalı kart yeni yılda açılmaz (2.5.2 BM-DKDV (3), baş mimar kararı; gevşetmek Devri Yenile'yi etkiler → SONRAKİ SÜRÜME adayı)". Kullanıcı kararı bulunamadı (2.5.2–2.5.8 listeleri arandı).
7. SONUÇ: **SORULUR**.

SORU: Müşteri Aralık'ta ödeyemedi, kartını kapattınız, 8.000 borcu durdu. Ocak'ta "dört taksite bölelim" dedi. Program kartı açtırmıyor, yeni kart da yaptırmıyor; geçen yılı yeniden açmanızı istiyor.
- **A (ÖNERİ)** Kart yeni yılda da Yeniden Aç ile açılsın, Otomatik Dağıt ile bölünsün. Bedeli: geçen yılın arşivinde kart "Kapalı", yeni yılda "Açık" görünür; geçen yılın sayıları değişmez.
- **B** Kart kapalı kalsın, "Carinin Mevcut Borcu" ile yeni kart açılabilsin. Daha büyük iş: aynı borç iki kartta durur (denenmedi).
- **C** Böyle kalsın; Devri Yenile ile yapılır.

### K4) Kod notunda sınır diye bırakılan üç durum
**K4a — KDV mahsubunda azalışın ayı** (`server/lib/vat-carry.mjs:18`)
1. KOŞU (`k4a.mjs onceki|kendi`): Aralık 2025 alışının KDV'si mahsuptan sonra 60, Ekim 2026'nınki 80 azaldı; Aralık 2026 fişi ikisini de düştü (200 − 140 = 60, ödenecek 940). Sonra ya Aralık 2025 30, ya Ekim 2026 10 daha azaldı.
   Program Aralık 2026'yı "değişti, bugünkü 30 / 50" diye işaretledi; Ocak mahsubu etkilenmedi. Geri alıp yeniden yapınca ödenecek 970 / 950, 191 = 0, 360 = 3.190 / 3.170.
2. DOĞRUSU: 710 + 710 + 970 + 800 = 3.190; 710 + 710 + 950 + 800 = 3.170. Tuttu. Tek iz: fiş yeniden yapılmadan önce 191 satırlarının ay bölünmesi 120 / 60 yerine 150 / 90 görünür; fişin toplamı (60) değişmez.
3. Çok seyrek; kayıp yok. 4. Çare: programın söylediği Geri Al + yeniden (koşuldu). 5. Düzeltme gerekmez. 6. S4 = A, KB2-5 = A (vat-carry.mjs:6–8). 7. SONUÇ: **DÜŞER**.

**K4b — alış iadesi ve Dönem Kilidi** (`server/lib/obligation-queue.mjs:162`)
1. KOŞU (`k4b.mjs` → `k4b.txt`): 900 ve 300'lük iki alış, ödeme 300 / 750 / 900 / 1.100, iade 300; kilit yok / varken / sonradan / varken-sonra kalktı; sonra devir, Ocak'ta yeni 600 fatura ve 250 ödeme. Aynı adımlar satışta (işareti olan taraf) yürütüldü.
2. DOĞRUSU: alış = satışın aynası. Devirden sonra 48 karşılaştırmanın 48'i aynı; devirden önce açık tutarlar ve bakiye de aynı (`k4b.txt`'teki "AYNA FARKI" yazıları yalnız betiğin alış tarafında Gecikmiş alanını yanlış okumasından). Mutabakat dördünde temiz.
3. Seyrek, kayıp yok. 4–5. Gerekmez. 6. S-KTA2-1 = B (2.5.2-IS-LISTESI.md:351) yalnız satış iadesi için; alış BM-KTA2-R (8). 7. SONUÇ: **DÜŞER**.

**K4c — Mevcut Borç kartının günü ve şüpheli alacak** (`server/lib/obligation-queue.mjs:470`)
1. KOŞU (`k4c.mjs` → `k4c.txt`): Kayıt Tarihi (05.11) kapsadığı borçtan (20.11) eski kart; araya başka borç, fatura ya da ikinci kart; 15.11 tarihli şüpheli kayıt. 9 dizi × 4 an (devirden önce, sonra, cariden 200, karttan 300).
2. DOĞRUSU: devirli = devirsiz. **36 karşılaştırma, fark 0** (bakiye, Gecikmiş, şüpheli, hatırlatma, taksit taksit kalan).
3. Çok seyrek. 4–5. Gerekmez. 6. S-254-IKI-SUPHELI = A (aynı dosya, 468). 7. SONUÇ: **DÜŞER** (ikinci devir koşulmadı).

### K5) Hem alıcı hem satıcı olan cari: iki yönde iade varsa ödenmiş faturalar "Vadesi Geçti" görünüyor
1. KOŞU (`k5b.mjs` → `k5b.txt`, `k5c.mjs` → `k5c.txt`, `k5.mjs`): satış 1.000 (tahsil edildi), alış 800 (ödendi), ödemelerde fatura seçilmedi. Satıştan 300, alıştan 200 iade.
   - Ekran: **SATIŞ 1.000 → açık 100, ALIŞ 800 → açık 200, ikisi de "Vadesi Geçti"**; Açık Faturalar'da da, iadeler 0. Takvimde "Ödenecek Fatura 100". Cari −100 (doğru), Gecikmiş 0, hatırlatma 0. İki iade de 200 olunca cari 0 iken liste özeti açık 400, gecikmiş 400. Yedi farklı tutarın yedisinde de iadesi düşülünce tamamı ödenmiş en az bir fatura açık göründü.
   - Kod notunun söylediği asıl durum (iki yönde AÇIK iade): peşin ya da "Kapatılacak Fatura" seçilerek girilen ödemelerde belge adları da tutarlar da doğru (300 ve 200; Ödeme 100, Tahsilat 50 sonra 200 ve 150).
2. DOĞRUSU: iki fatura da 0 / Ödendi. Yalnız satış ya da yalnız alış iadesi varken program zaten böyle yazıyor (aynı çıktı). Açıkların farkı cariyle tutuyor; adlar yanlış.
3. SIKLIK: seyrek; karşılıklı mal alıp veren iki esnaf, iki yönde iade. Kayıp: ödenmiş fatura için müşteri aranır.
4. ÇARE (koşuldu): iki ödemeyi Düzelt'ten kendi faturasına bağlamak → faturalar Ödendi, iadeler 300 ve 200 açık.
5. NEDEN: `server/lib/obligation-queue.mjs:588–642` `implicitRefunds` (aynı kural `invoice-settle.mjs:626–653`). İki yönün artan parası aynı anda ölçülüyor: tahsilatın artanı alış iadesinin, ödemenin artanı satış iadesinin geri ödemesi sayılıyor; ilki uygulanınca ikincinin artanı zaten kalmıyor.
   m5 örneğinde tek yönün artanı yetiyor: tahsilat yalnız satış iadesi yüzünden boşta kaldığı hâlde alış iadesinin geri ödemesi sayılıyor.
   ÇÖZÜM denendi (`deneme-k5.patch`): bir yönün kendi iadesi yüzünden boşta kalan para, karşı yönün iadesinin geri ödemesi sayılmaz; yalnız onu aşan sayılır. Yedi örneğin yedisi doğru (`k5c-yeni2.txt`); `k5b`de öbür beş dizinin hiçbir satırı değişmedi.
   İlk deneme ("önce büyük yön, sonra yeniden ölç", `deneme-k5-ilk.patch`) m5'i düzeltmedi, bırakıldı. Testler: tyk-250 50, tyk-iade-geri-odeme 2, stok-alis-iadesi 6 geçti; cari kâhini dört deneme birlikteyken 246 senaryo, 43.055 denetim, 0 fark (`kahin-k5-yeni.txt`, mutasyonsuz). CI bugünkü kodda da yeşil olduğuna göre bu durum kâhinde yok, senaryo eklenmeli. `invoice-settle.mjs`'deki eş kurala uygulanmadı (yazma yolları onu okur; birlikte değişmeli).
6. KARAR: 25.10.2026 (2.4.6-IS-LISTESI.md:60), kullanıcı "önerini uygula": "bağsız müşteriye Ödeme / tedarikçiden Tahsilat → önce K-b (açık iadeler ve elle Alacak arasında tek FIFO, en eski önce …) → artanı KS8.1 (kapatıcı iadenin geri ödemesi, kapattığı açık yeniden açılır) → fazlası avans". Sınır notu K9.1 (aynı belge :75) ajan önerisinin kabulü; kullanıcı sözü yok. Düzeltme sırayı değiştirmez, neyin "artan" sayıldığını daraltır; yine de kapama kuralı → ders 43, sorulur; kâhin ve rastgele dizi şart.
7. SONUÇ: **SORULUR** (para çekirdeği; ayrı ajan / en sona).

SORU: Mehmet Usta'ya 1.000 TL mal sattınız, ondan 800 TL mal aldınız; iki taraf da ödedi. O size 300 TL'lik, siz ona 200 TL'lik mal iade ettiniz. Ona 100 TL borçlusunuz, bu doğru; ama Fatura listesi ödenmiş iki faturayı "Vadesi Geçti" (100 ve 200) gösteriyor.
- **A (ÖNERİ)** Ödenmiş faturalar "Ödendi" kalsın; 100 TL cari bakiyesinde görünsün (tek yönlü iadede bugün olduğu gibi). Bedeli: para sırasının çekirdeğine dokunur, uzun sınama ister; eski dosyalarda böyle carilerin açık fatura listesi güncellemeyle değişir.
- **B** Sıra değişmesin; iki yönde iadesi olan caride program ödemeyi faturasına bağlamanızı hatırlatsın.
- **C** Uç durum, böyle kalsın (ödemeyi "Kapatılacak Fatura" ile girince doğru çıkıyor).

### DENENMEYEN
Ekran görüntüsü (sayılar programın ekranlara verdiği yanıtlardan) · tam `npm test` · hız · rastgele dizi · ikinci devir · mobil ekran · K2'de faturaya iptal / iade sonrası Alacak Yaz.
