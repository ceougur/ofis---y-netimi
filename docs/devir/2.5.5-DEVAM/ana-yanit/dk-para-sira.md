<!-- dk-para-sira ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T10:15:36 UTC) -->

# HÜKÜM: YÜKSEK bulgu YOK · ORTA bulgu VAR (3)
Taban 2bf8999d2, eski kod t255-zemin, 2.5.4 = v2.5.4 etiketi. Tam rapor: yedek dalı `claude/ajan-255-dk-para-sira`, uç f6bd1706a, `docs/devir/2.5.5-DEVAM/dk-para-sira-rapor.md`; betikler yanındaki `dk-para-sira-betik/`.

**B1 · ORTA · GERİLEME (P1): geçmişi okunan caride Açık Faturalar eksik kalan gösterir.**
Yer: `server/lib/devir/history.mjs:461-469` (`translateDevir` son döngüsü). Döngü özel kopyada kapatılınca iki belirti de ikizle aynı oldu.
- (a) Kasım'da satış 500, faturaya bağlı tahsilat 500, Aralık'ta iade 200, devir. 05.01'de "Borç (Satıştan İade) 200,00" satırı ikizde ve eski kodda VAR, yenide YOK. Yeni yılda işlem gerekmez.
- (b) 2026'da satış 500 (vade 31.12) ve satış 300 (vade 10.02), devir. Ocak'ta ilkinden iade 100, alış 400, tahsilat 100. İkinci faturanın kalanı ikiz 300, eski 300, yeni 200. Kapatılacak Fatura'da da 200; Alacak Yaz ile de aynı.
- Düzeltme: `result.entries`'te satırı olmayan kalemde sınır uygulanmasın; `later` kalemin değil carinin toplamı olsun.

**B2 · ORTA · yarım düzeltme (P7): devirli kartta açık taksit reddediliyor, ödenmiş taksit kabul ediliyor.**
- Satış 400 (100 peşin, 3 × 100), Aralık'ta 3. taksite 200, devir, Haziran'da iade 50. Ekran 2. taksiti "Kalan 50" gösterir.
- 2. taksite 50: ikiz 200, yeni 409 "Seçilen 2. taksit ödendi". 3. taksite 10: ikiz 409, yeni 200. Önerilen taksit de 3.
- Kabul / ret eski kodda da böyleydi, ama ekranla tutarlıydı; şimdi ekran düzeldi, kural düzelmedi.
- Yer: `server/routes/plans.mjs:572-573` (`withHeld`), `:1492` (`roomOf`), `:1549`. İade payı varken `heldLedger` geçmişsiz kuruluyor. Düzeltme: taksit dağılımına `withPastEntries` verilsin.

**B3 · ORTA (tetiği seyrek, etkisi bütün şirket) (P9): tek carinin geçmiş satırı bozuksa program yeniden açıldığında ŞİRKET AÇILMIYOR.**
- Denenen bütün ekranlar ve başka cariye tahsilat 500 veriyor. İletinin önerdiği Devri Yenile de aynı 500 (`server/routes/devir.mjs:1317`): çıkmaz. Program açıkken bozulursa yalnız o cari 500.
- `history.mjs:179` fırlatıyor; toplu okuma (`obligation-input.mjs:372`, `:436`; `invoices.mjs:846`) yakalamıyor. Düzeltme: hata cari başına tutulsun.

**İddialar**
- P1 TUTMUYOR (B1). Kendi rastgele üretecimle 331 cari, 8 tohum; ilk yılda B1, B2 ve aşağıdaki netleşme farkı dışında ekranda görünen yeni sayı farkı yok.
- P2 denendiği kadar TUTUYOR: gerçek 2.5.4 ile devredilen dosya iki kodla sürdürüldü, 209 cari, fark 0. Kapatılmış kart istisnası ve Devri Yenile sonrası denenmedi.
- P3 TUTUYOR: 286 carinin 11'i ayrıştı, 11'i de istisna sınıfında (işlem türü süzgeciyle; elle hesaplanmadı).
- P4 kısmen: ikiz karşılaştırması dolaylı sınadı, "hep oku" kopyası ayrıca koşulmadı.
- P5 TUTUYOR (4 hücre; Excel açılmadı). P6: rastgele dizilerde fark yok; POS ve banka denenmedi.
- P7 TUTMUYOR (B2; 161 kartın 3'ü). P8 TUTUYOR: Mutabakat hep yeşil, Mizan hesapları 7 tohumda ikizle aynı; Bilanço açılmadı.
- P9: kişisel bilgi yok; bozuk satır kısmı TUTMUYOR (B3).
- P10: rastgele test ikizle Açık Faturalar'ı ve satırın kendi kalanını karşılaştırmıyor (B1, B2'yi geçirdi); P32 yeniden açılışı denemiyor (B3'ü geçirdi). Mutasyon koşulmadı.

**Karar çelişkisi:** S-K4B2-4 = A ("≤K belgenin K'deki netleşmesi yerinde kalır") yüzünden Aralık'ta satış ↔ alış netleşmiş caride Açık Faturalar devirlide net, ikizde brüt. Eski kodda da böyle; bulgu saymadım, ama S-KD3-3 = a'nın "AYNI" sözüyle örtüşmüyor. Önerim: eski karar kalsın.

**Kullanıcıya sorulmalı:** yok.

**Sonraki sürüme (eski kodda da aynı):**
- İkinci devirden sonra, eski yılın taksitli faturasına 2027'de yazılan iade "Tahsil Edilen" görünür ve taksitin kendi kalanı büyür (100 yerine 200).
- İkinci devirden sonra, bölünmemiş kalanı olan kartın Kalan'ı ikizden küçük (600 ↔ 250); bakiye ve Gecikmiş aynı.
- Borcu olmayan cariye Aralık'ta yazılan Alacak Yaz ikizde Vade Takip'te "ödenecek", devirlide yok.

**Doğrulanmadı:** yok. **Denenmeyen:** POS ve banka yolları, Devri Yenile sonrası sayılar, eşzamanlı iki istek, binlerce satırlı cari, saat dilimi, stok iadesi, ekranın kendisi (yalnız API okundu).

Süren koşum yok. `/root/destek-ortam/dk-para-sira` yeniden koşu için duruyor.
