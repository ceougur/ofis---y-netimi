# HÜKÜM: YÜKSEK bulgu YOK · ORTA bulgu VAR (3) — taban 2bf8999d2, eski kod t255-zemin, 2.5.4 = v2.5.4 etiketi

## Bulgular
**B1 · ORTA · GERİLEME (P1) — geçmişi okunan caride Açık Faturalar ve Kapatılacak Fatura eksik kalan gösterir.**
`server/lib/devir/history.mjs:461-469` (`translateDevir` son döngüsü): fatura durumu, kalemin NET açığı + yalnız KENDİ yeni yıl netleşmesiyle sınırlanıyor. İki belirti, tek kök (döngü kapatılan özel kopyada ikisi de ikizle aynı oldu):
- (a) 10.11 satış 500 → 20.11 faturaya bağlı tahsilat 500 → 15.12 iade 200 → devir. Açık Faturalar 05.01: ikiz "IAD… Borç (Satıştan İade) 200,00", eski kod aynı satır, YENİ kod satır YOK. (İade kalemi `result.entries`'te yok → kalan 0'a iniyor.) Peşin alınmış malın iadesi günlük iştir; yalnız devir yeter, yeni yılda işlem gerekmez.
- (b) 12.11 satış 500 (vade 31.12), 21.12 satış 300 (vade 10.02) → devir → 08.01 ilkinden iade 100 → 10.01 alış 400 → 15.01 tahsilat 100. Açık Faturalar 20.01, ikinci fatura: ikiz 300, eski 300, YENİ 200; Kapatılacak Fatura'da da 200. Alacak Yaz ile de aynı. (Alış ilk faturayı netleştirince tahsilat ikinciye kayıyor; `later` yalnız o kalemin kendi kapanışına bakıyor.)
- En küçük düzeltme: `result.entries`'te satırı olmayan kalemde sınır uygulanmasın; `later` kalem değil cari toplamı olsun.

**B2 · ORTA · yarım düzeltme (P7) — devirli kartta açık taksite tahsilat reddediliyor, ödenmiş taksite kabul ediliyor.**
10.11 satış 400 (100 peşin, 3 × 100) → 10.12 3. taksit seçilerek 200 → devir → 23.06 iade 50. Kart penceresi 2. taksiti "Kalan 50" gösterir (ikizle aynı). 2. taksite 50: ikiz 200; yeni 409 "Seçilen 2. taksit ödendi (kalan 0,00 TL)". 3. taksite 10 (ödenmiş): ikiz 409; yeni 200. Önerilen taksit de 3.
Sunucunun kabulü / reddi eski kodda da böyleydi; orada ekran da 2. taksiti kapalı gösteriyordu. Yeni kodda ekran düzeldi, kabul kuralı düzelmedi, ikisi çelişiyor.
`server/routes/plans.mjs:572-573` (`withHeld`) ve `:1492` (`roomOf`; `:1549`'da `own.ledger`): iade payı olan kartta `heldLedger` geçmişsiz `entriesOf` ile kuruluyor, `withPast`'ın sonucunu eziyor. Düzeltme: `heldLedger`'a taksit dağılımı için `withPastEntries` verilsin.

**B3 · ORTA (tetiği seyrek, etkisi bütün şirket) (P9) — bir carinin geçmiş satırı okunamıyorsa program yeniden açıldığında ŞİRKET AÇILMIYOR.**
Geçmişi okunan bir carinin `data`'sı kesildi, program kapatılıp açıldı: Cari Listesi, öbür cariler, Vade Takip, Nakit Akışı, takvim, raporlar, Ana Defter, Mutabakat ve başka cariye tahsilat → hepsi 500 "Carinin devir geçmişi okunamadı (cari “C1_”)". İletinin önerdiği Devri Yenile de aynı 500'ü veriyor (`routes/devir.mjs:1317` şirketi açamıyor) → çıkmaz. Program açıkken bozulursa öbür ekranlar 200, yalnız o cari 500.
Biçim sürümü tanınmayan satır da aynı sonucu veriyor (işaret "gerekir" sayılıyor), kaydı sıradan caride bile. `history.mjs:179` fırlatıyor, toplu okuma (`obligation-input.mjs:372`, `:436`; `invoices.mjs:846`) yakalamıyor. P32 testi yalnız açık programda tek carinin yanıtını okuyor.
Düzeltme: toplu okumada hata cari başına tutulsun (o cari "okunamadı"), şirketin açılışı ve Devri Yenile durmasın.

## İddialar
- P1 TUTMUYOR (B1). 331 rastgele cari / 8 tohumda ilk yılda bunların ve netleşme farkının (Karar çelişkisi) dışında ekranda görünen yeni sayı farkı çıkmadı (yanıtta ekranın okumadığı `overdueInstallments` alanı ayrışabiliyor); ikinci devirden sonra SONRAKİ SÜRÜME'deki iki fark var.
- P2 TUTUYOR (denenen kadar): gerçek v2.5.4 ile devredilen dosyanın iki kopyası aynı işlemlerle sürdürüldü; 209 cari, fark 0. Kapatılmış kart istisnası ve Devri Yenile sonrası ayrıca denenmedi.
- P3 TUTUYOR: eski ↔ yeni ikizde 286 carinin 11'i ayrıştı; 11'inde de bölünmüş taksitleri toplamı tutmayan kart + avans türü kayıt var (sınıf süzgeciyle bakıldı, tek tek elle hesaplanmadı).
- P4 kısmen: ikiz karşılaştırması dolaylı sınadı, okunmayan caride fark çıkmadı; "her zaman oku" kopyası ayrıca koşulmadı.
- P5 TUTUYOR: yeniden açılan 4 hücrede kart, Vade Takip, takvim ve Nakit Akışı aynı; ekstre PDF'i, Cari Ekstre raporu ve WhatsApp ekstresinde ek satır yok. Excel dosyası açılmadı.
- P6: rastgele dizilerde (bağlı tahsilat, şüpheli, çek) fark yok; POS ve banka denenmedi. · P7 TUTMUYOR (B2): 161 kartın 3'ü.
- P8 TUTUYOR: bütün koşularda Mutabakat yeşil; ilk 7 tohumda, işlemi iki tarafta farklı sonuçlanan üç cari çıkarılınca, 10x / 12x / 15x / 32x–34x / 68x bakiyeleri ikizle aynı. Bilanço açılmadı.
- P9: kişisel bilgi yok (4 satır açılıp okundu); bozuk satır TUTMUYOR (B3).
- P10: `devir-gecmis-rastgele-255` devirliyi ikizle Açık Faturalar ve satırın kendi kalanında karşılaştırmıyor (yalnız Gecikmiş, bakiye, şüpheli, taksit) → B1 ve B2'yi geçirdi; P32 yeniden açılışı denemiyor → B3'ü geçirdi. Mutasyon koşulmadı.

## Karar çelişkisi
S-K4B2-4 = A ("≤K belgenin K'deki netleşmesi yerinde kalır", 2.5.2 iş listesi:517) yüzünden Aralık'ta satış ↔ alış netleşmiş caride Açık Faturalar devirlide net, ikizde brüt (satış 500 / alış 300 → 200 ↔ 500 ve 300). Eski kodda da böyle; bulgu sayılmadı, ama S-KD3-3 = a'nın "AYNI" sözüyle birebir örtüşmüyor. Başka aykırılık görülmedi.

## Kullanıcıya sorulmalı
Yok (üç bulgu da verilmiş kararın uygulanması). İstenirse yukarıdaki netleşme farkı sorulur; önerim eski karar kalsın.

## Sonraki sürüme (eski kodda da aynı)
- İKİNCİ devir: eski yılın taksitli faturasına 2027'de yazılan iade 2028'de "İade ile Kapanan" yerine "Tahsil Edilen" görünür, taksitin kendi kalanı büyür (100 yerine 200). İlk devirde doğru.
- İKİNCİ devir: bölünmemiş kalanı olan kartın Kalan'ı ikizden küçük (600 ↔ 250). Bakiye ve Gecikmiş aynı.
- Aralık'ta borcu olmayan cariye yazılan Alacak Yaz ikizde Vade Takip / Nakit Akışı'nda "ödenecek", devirlide yok.

## Doğrulanmadı / denenmeyen
Doğrulanmadı: yok. Denenmeyen: POS ve banka yolları, Devri Yenile sonrası sayılar, eşzamanlı iki istek, binlerce satırlı cari, saat dilimi, stok iadesi, ekranın kendisi (yalnız API okundu), kâhin.
Betikler: `docs/devir/2.5.5-DEVAM/dk-para-sira-betik/`; ham çıktı `/root/destek-ortam/dk-para-sira/b/`.
