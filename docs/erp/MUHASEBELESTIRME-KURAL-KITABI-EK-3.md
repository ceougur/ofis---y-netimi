# Muhasebeleştirme Kural Kitabı — EK-3: 2.5.5'e Giren Kurallar (iptal, değersiz alacak KDV payı, KDV indirim dönemi, mali tablolar, defterler, Gider Ödemesi, iskonto)

> **Bu ek programın kodu görülmeden yazıldı.** Program çalıştırılmadı. Kitap, EK-1, EK-2 ve EK-2B'nin hükümleri burada değiştirilmediği yerde aynen geçerlidir.

Durum: TASLAK. Kodu görmeyen mali müşavir ajanı, temas noktası P, 23.12.2026. S-MMI-1, 2, 3, 4, 5, 7 (= A) ve S-PG-1 … S-PG-9 kullanıcı kararıdır, yeniden AÇILMAZ; bu ek yalnız onların yanıtlamadığı köşeleri yazar.

Sınıflar: **TÜRETİLDİ** (karar / kitap / mevzuattan tek okuma) · **SINIFLAMA** (hesap, ad, sunum; net kâr ve borç değişmez) · **SORU** (iki okuma; kullanıcı karar verir, yanıta kadar kâhin iki dallı).
Cümlenin kaynağı: **[M]** mevzuatın birincil metni okundu · **[Mi]** mevzuat, yalnız ikincil kaynak / arama özeti · **[Y]** yaygın program belgesi (arama özeti) · **[G]** bu ajanın görüşü.

## Bağımsızlık beyanı
- **Okunan depo dosyaları:** görev metni; `CLAUDE.md` (oturumla yüklendi); `docs/erp/MALI-MUSAVIR-AJANI.md`; `docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (tamamı); `-EK-1.md` satır 225–275, 301–347 ve başlıklar;
  `-EK-2.md` satır 1–57, 164–170, 178–209 ve başlıklar; `-EK-2B.md` satır 1–110, 143–160, 200–292 ve başlıklar; `docs/devir/2.5.3-DEVAM/mmi-rapor.md` satır 250–320;
  `docs/devir/2.5.2-DEVAM/kc35-kararlar.md` satır 16–63 ve 103–115; 2.5.4 aday kılavuzunun yalnız metni (sözcük aramasıyla çıkan satırlar + 155–160, 215–245).
- **Görülen ama açılmayan:** görev metninin klasöründeki öbür dosyaların yalnız ADLARI (klasör listesi).
- `server/`, `client/`, `test/`, `tools/`, `docs/kanit/`, git geçmişi, iş listeleri ve başka ajanların notları açılmadı, aranmadı. Program çalıştırılmadı.
- **Ağ:** mevzuat.gov.tr ve resmigazete.gov.tr PDF'leri indirildi, metinleri okundu (§K). `cdn.gib.gov.tr`, `docs.logo.com.tr`, `blog.zirveyazilim.net`, `cdn.eta.com.tr`, `turmob.org.tr`, `alomaliye.com`,
  `muhasebetr.com`, `atauni.edu.tr` ad çözülemedi, `gib.gov.tr` yanıt vermedi → bu siteler yalnız ARAMA ÖZETİYLE. Sayılı örnekler küçük bir betikle denetlendi (borç = alacak, aktif = pasif).

## 0. Özet

| # | Konu | Sınıf | Kural (kısa) |
|---|---|---|---|
| A0 | İptalin maddesi | TÜRETİLDİ (S-MMI-1) | Asıl madde yerinde; iptal gününde aynı hesaplarla ters madde. Fatura ayı kilitli olsa da olur, iptal günü açık olmalı |
| A1 | Ekstrede iptal edilen fatura | **SORU (E3-S1)** | Öneri: fatura + iptal satırı görünür; yoksa ara tarihte cari toplamı ≠ 120 |
| A2 | Aralık faturası, Ocak iptali: dönem | **SORU (E3-S2)** | Öneri: her durumda iptal günü (KDV Ocak); pencerede yıl sınırı uyarısı |
| A2 | Aynı durumda hesap | **SORU (E3-S3)** | Öneri: 610 (arşiv faturasının iadesiyle aynı). 680 olamaz |
| A3 | Aynı ay, alış iptali, ayrı tahsilat, maliyet | TÜRETİLDİ | Net 0 · 191 alacak, dönem = max(iptal ayı, indirim dönemi) · tahsilat avans · maliyet maddesi yok |
| A3 | Formdaki peşinin iptali | **SORU (E3-S4)** | Öneri: peşinin de iptal gününde ters kaydı (geçmiş ayın kasası değişmez) |
| B | Değersiz alacakta KDV payı | TÜRETİLDİ + **SORU (E3-S5)** | Kalan (değersiz − karşılık − pay) artıysa 659, EKSİYSE 644 alacak; beyannamede 111. Sonradan tahsilat → soru |
| C | KDV indirim dönemi | TÜRETİLDİ | Gider faturanın yılı; KDV seçilen ay; arada 191'de bekler; en geç izleyen yılın Aralık'ı |
| D | Gelir Tablosu / Bilanço | SINIFLAMA | MSUGT Ek Tablo 1–4; tutarı olmayan satır yok; ara dönem kârı "Dönem Net Kârı (Zararı)" + vergi notu |
| E | Yevmiye / Büyük Defter | TÜRETİLDİ + SINIFLAMA | Asgari alanlar tebliğden; madde no yıl başından, rapor aralığından değil |
| F | Gider Ödemesi | TÜRETİLDİ (S-PG) | B 770 / 760 / 770.90, KDV yok; stopajlı kira ve ücrette karşılık yalnız NET'i yazar → uyarı |
| G | İndirim / İskonto | TÜRETİLDİ (S-MMI-2) | B 611; KDV değişmez; Satış İndirimleri (−) |

## A. İptal edilen fatura (S-MMI-1 = A)
### A0. Temel madde — TÜRETİLDİ
F = fatura tarihi, I = iptal günü (I ≥ F). F-15'in (kitap) yerine geçer. **Yalnız güncellemeden sonraki iptallerde**; eski iptallere fiş yazılmaz (karar metni).

| Olay | Tarih | Borç | Alacak | Tutar |
|---|---|---|---|---|
| Asıl satış (F-01) | F | CH | 600; 391 | değişmez, silinmez |
| Satış iptali | I | 600; 391 | CH | asıl maddenin aynısı, ters yönde (601, tevkifat, birden çok oran dahil) |

- Dayanak: KDVK 35 — "işlemin gerçekleşmemesi, işlemden vazgeçilmesi" hâlinde vergi "değişikliğin vukubulduğu dönem içinde düzeltilir" [M]; KDV GUT III/C-6.1 aynı ("vergilendirme dönemi içinde") [M];
  VUK 217 — yevmiye yanlışı "ancak muhasebe kaidelerine göre düzeltilebilir", kaydı silmek yasak [M]; MSUGT 391 — "işlemden vazgeçilen … KDV'nin izlendiği hesap … Düzeltmeler bu hesaba borç kaydedilir" [M].
- **Kilit:** F kilitli dönemdeyse iptal YAPILIR (madde I'ya yazılır, kilitli ay değişmez); I kilitli dönemdeyse yapılmaz. (Karar gerekçesi "yeni engel getirmez, verilmiş beyannameyi bozmaz"dan türetildi; GÖSTERİLECEK, §J.)
- **Açıklama:** "İptal — <belge no> (<F>)"; asıl madde ile ters madde birbirini gösterir. Aynı gün (I = F): önce asıl, sonra ters madde.
- **KDV Özeti ↔ beyanname:** defterde 391 borçlanır, özette "İptal Edilen Satış Faturası" −K. Resmî beyannamede ise aynı tutar **"İndirimler" tablosu 103 kodlu** "Satıştan İade Edilen, İşlemi Gerçekleşmeyen veya
  İşleminden Vazgeçilen Mal ve Hizmetler Nedeniyle İndirilmesi Gereken KDV" satırına yazılır (GUT'ta indirimli oran bölümünde tarif edilir) [M]. Ödenecek / devreden KDV aynıdır. Özete ipucu önerilir:
  "Beyannamede İndirimler 103 satırına yazılır; Hesaplanan KDV'den düşülmez." (F ve I aynı aydaysa beyannameye hiç yazılmaz [G].)
- **Eksi Hesaplanan KDV:** I ayında başka satış yoksa ayın H'si eksidir (−K). Mahsup (V-01) formülü DEĞİŞMEZ: net = İ + D − H; H = −1.000, İ = 0, D = 0 → B 190 1.000 / A 391 1.000. H sıfıra kırpılmaz.
- **Sayılı örnek:** Ocak alış KDV'si 2.000 (devreden 2.000). 10.02 satış 5.000 + 1.000; 20.02 satış 8.000 + 1.600; Şubat mahsubu: 2.600 − 2.000 → ödenecek 600. 05.03'te 10.02 faturası iptal; Mart'ta başka fatura yok.

| Tarih | 120 | 600 (alacak) | 391 | 190 | 360 |
|---|---|---|---|---|---|
| 28.02 (mahsuptan sonra) | 15.600 | 13.000 | 0 | 0 | 600 |
| 31.03 (vergi ödendi, Mart mahsubundan sonra) | 9.600 | 8.000 | 0 | 1.000 | 0 |

- Gelir Tablosu: Şubat Brüt Satışlar 13.000; Mart −5.000 (parantezle); yıl 8.000. Bilanço 28.02: Alıcılar 15.600.

### A1. O tarihli cari ekstresi — SORU (E3-S1)
- **Değişmez (hangi seçenek olursa olsun hedef):** her t için Σ cari bakiyesi(t) = 120 + 320 + 336 + 128 bakiyesi(t) (kitap §8). t ≥ I'da iki seçenek de tutar; **F ≤ t < I'da yalnız ekstrede faturanın görünmesi tutar**.
- Örnek (tek fatura 10.02, 6.000; iptal 05.03): 28.02 mizanı 120 = 6.000. Ekstre faturayı hiç göstermezse 28.02 cari toplamı 0 → **6.000 mutabakat farkı** (programda hata yokken "Fark Var").
- Güncel ekranlar (bugünkü bakiye, Vade Takip, Ödeme Hatırlatma, Anlık Durum) iki seçenekte de AYNI: iptal edilmiş fatura açık kalem değildir.
- Ciro: "Satış Faturaları" raporu iptal edileni saymıyorsa Şubat cirosu 8.000, Gelir Tablosu Şubat'ı 13.000 görünür → raporda "İptal Edilen Faturalar" ayrı satırla bilgi olarak gösterilsin (SINIFLAMA / SUNUM) [G].
- Yaygın programda: Logo cari hesap ekstresinde ve hareket dökümünde "Fişler" süzgeci İptal Edilmeyenler / İptal Edilenler / Hepsi [Y]; iptal edilmiş ve yeniden muhasebeleştirilmiş fişe otomatik düzeltme kaydı [Y].
  İkinci üreticinin belgesi okunamadı → "yaygın" iddiası GÖRÜŞ.

### A2. Yıl sınırı (28.12.2026 satışı, 03.01.2027 iptali)
**(a) Dönem — SORU (E3-S2).** İki okuma var:
1. **İptal günü (Ocak):** KDVK 35 dönemi "değişikliğin vukubulduğu dönem" diye belirler [M]; iptal 03.01'de vuku bulur. S-MMI-1'in aynısıdır.
2. **Aralık:** MSUGT gelir tablosu ilkesi (a): "gerçekleşmemiş satışlar … gerçekleşmiş gibi … gösterilmemelidir … dönem sonunda doğru hesap kesimi" [M]. Satış HİÇ gerçekleşmediyse (yanlış kesilmiş belge) 2026 geliri
   doğmamıştır. Aralık beyannamesi verilmeden iptal edilen faturayı Aralık'a hiç yazmamak uygulamada görülür [G; belgesi bulunamadı → DOĞRULANMADI].
- Fark yalnız ZAMAN farkıdır: birinci okumada 2026 geliri fazla, 2027 geliri o kadar eksik (vergi önce ödenir, sonra düzelir); eksik beyan doğmaz [G].

**(b) 2026 devredildikten sonra hangi hesap — SORU (E3-S3).** Arşivdeki asıl madde değişmez; madde yeni yılda I tarihlidir, KDV satırı üç seçenekte de B 391 K:

| Hesap | MSUGT tanımı | Sonuç |
|---|---|---|
| **610 Satıştan İadeler** | "Satılan malların iade edilen bölümünün fatura tutarları" [M] | F-09 (arşiv faturasının iadesi) ile aynı satır; yeni yılın Brüt Satışlar'ı bozulmaz |
| 681 Önceki Dönem Gider ve Zararları | "Önceki döneme ait olan … sonradan ortaya çıkan tutarlar" [M] | Sözü uyar; ama olağandışı bölüme düşer, "geçmiş yıl gideri" diye kabul edilmeme (KKEG) tartışması [Mi] |
| 600 | asıl kayıt hesabı | 2027'de o satış hiç yoktu → Brüt Satışlar eksilir, az satışlı ayda eksiye düşer |
| 680 | "Çalışmayan Kısım Gider ve Zararları" [M] | **UYGULANAMAZ** (üretimde çalışılmayan kapasite) |
| 153 | bazı yazarlar önceki yıl iadesi için önerir [Mi] | Program aralıklı envanterle çalışır; satış iadesi 153'e yazılmaz (kitap F-07) → önerilmez |

- **Kural (seçenekten bağımsız, TÜRETİLDİ):** hesap, devrin yapılıp yapılmadığına DEĞİL yıl(I) > yıl(F) olmasına bağlıdır; yoksa devirli ↔ devirsiz dosya ayrışır (kitap §6 ve EK-1 M2 ilkesi).
- Cari: iptal, K+1'e açık kalem olarak gelen faturayı (N-10) kapatır; kısmen tahsil edilmişse artan kısım avanstır.

**(c) KDV dönemi — TÜRETİLDİ (E3-S2 = A dalı):** Ocak; B 391 1.000. Aralık'ın verilmiş beyannamesi ve mahsubu değişmez. E3-S2 = B dalında (fatura ayı açıkken) Aralık.

**Sayılı örnek (mal maliyeti 3.000; satış 5.000 + 1.000):** iptal günü okumasında 2026: 600 = 5.000, 621 = 3.000, kâr +2.000, Aralık H = 1.000. 2027: B 610 5.000, B 391 1.000 / A 120 6.000; mal 03.01'de stoğa döner → 2027 satışların
maliyeti 3.000 azalır; 2027 kâr etkisi −2.000; Ocak H = −1.000. İki yıl toplamı 0.

### A3. Öteki köşeler
1. **Aynı ay içinde (TÜRETİLDİ):** iki madde de yazılır; ayın 600, 391, 120 neti 0; KDV Özeti'nde +K ve −K. Yevmiye toplamı iki kat büyür (hata değildir).
2. **Alış faturasının iptali (TÜRETİLDİ):** I tarihli **B CH (M + K − T), B 360 (T, S varsa) / A 153 ya da gider hesabı (M), A 191 (K)**. KDVK 35 alıcıya da "indirme hakkı bulunan vergiyi" aynı dönemde düzelttirir [M].
   - **191 satırının KDV dönemi = max(I'nın ayı, faturanın KDV İndirim Dönemi).** Yoksa bir ayın İ'si eksiye, öbürününki fazlaya kayar. Örnek: 20.11 alış, K 200, indirim dönemi Aralık; 25.11'de iptal → ters satır Aralık
     etiketli; Kasım İ = 0, Aralık İ = 200 − 200 = 0.
   - Defterde 191 alacak (EK-1 M8.6: NET 191). Beyannamede "Diğer İşlemler" 504 "Alınan Malların İadesi, Gerçekleşmeyen İşlemler" satırı [Mi — DOĞRULANMADI; 2026'da satırlar yenilendi].
   - Birim maliyet (kitap §5.1): iptal edilen alış, "dönem alış iadesi" gibi M'den ve miktardan düşer. Yıl sınırında yeni yılın iadesidir. Gider alışında yıl sınırında da ilgili gider hesabı alacaklanır (F-08, F-09 ile aynı).
3. **Ayrıca girilmiş tahsilat / ödeme (TÜRETİLDİ; EK-1 M10, S5 = A):** tahsilatın maddesi kendi tarihinde AYNEN kalır, bağı çözülür. Örnek: 10.02 fatura 6.000, 15.02 havale 6.000, 05.03 iptal → 15.02'de 0 olan cari iptalle 6.000 alacaklı olur;
   Bilanço'da Pasif III.D 340 Alınan Sipariş Avansları 6.000 (kitap §7.3). Banka değişmez.
4. **Fatura formunda girilmiş peşin — SORU (E3-S4).** EK-1 M10 bu peşinin faturayla birlikte iptal edileceğini söyler; ama tarihini söylemez (o karar silme düzenine göreydi).
5. **Satılan malın maliyeti (TÜRETİLDİ):** satış iptalinde maliyet maddesi YOK (aralıklı envanter). Miktar stoğa **I gününde** girer (F'te değil), böylece t < I tahmini satışların maliyeti ile o günkü 600 aynı satışı anlatır.
   Yeni yılda o ürünün açılışı ve alışı yoksa birim maliyet KG-10 A (kartın alış fiyatı).
6. **Engeller değişmez:** iadesi olan fatura önce iadesi; Değersiz yazılmış caride iptal reddi (S-MMI-7 metni). e-Arşiv / e-SMM iptali 8 gün, iletimden (ürün kararı).

## B. Değersiz alacakta KDV payı (S-MMI-5 = A)
### B1. Madde — TÜRETİLDİ (kararın yazmadığı köşe: karşılık büyükse)
W = değersiz yazılan tutar; R = kullanılan karşılık = min(W, mevcut 129); P = KDV payı (kutu işaretsizse 0); **Z = W − R − P**.

| Tarih | Borç | Alacak | Kalem |
|---|---|---|---|
| Değersiz yazılma günü | 129 R; 191 P; Z > 0 ise 659 Z | 128 W; **Z < 0 ise 644 \|Z\|** | GT G (659), GT F (644); Bilanço I.C, I.H |

- **Neden 644:** KDVK 29/4 parantezi — karşılıkla gider yazılmış KDV'nin indirilebilmesi için "gelir olarak dikkate alınması ŞARTTIR" [M]. Karşılık tam ayrılmışsa (en sık durum) 659 kalmaz; fazlalık gelir yazılmazsa madde
  dengelenmez ya da şart yerine gelmez. MSUGT 644: "ayrılan karşılıklardan iptal edilen tutarlar" [M].

| Durum (W = 10.080, P = 1.680) | 129 borç | 191 borç | 659 borç | 644 alacak | 128 alacak | Net gider (654 + 659 − 644) |
|---|---|---|---|---|---|---|
| Karşılık 0 | 0 | 1.680 | 8.400 | 0 | 10.080 | 8.400 |
| Karşılık 6.000 (kararın örneği) | 6.000 | 1.680 | 2.400 | 0 | 10.080 | 8.400 |
| Karşılık 9.000 | 9.000 | 1.680 | 0 | 600 | 10.080 | 8.400 |
| Karşılık 10.080 (tam) | 10.080 | 1.680 | 0 | 1.680 | 10.080 | 8.400 |

- **Değişmez:** her karşılık düzeyinde net gider = W − P. Kutu işaretsizken net gider = W (bugünkü gibi).
- MSUGT 129 açıklaması karşılığı aşan zararı "681 Önceki Dönem Gider ve Zararları"na yazar [M]; kitap KG-21 ve kullanıcının örneği 659'dur. Net kâr aynı; karar yeniden AÇILMAZ → SONRAKİ SÜRÜME (gerçek SMMM incelemesinde sorulsun).

### B2. Beyanname ve dönem — TÜRETİLDİ
- **1 No.lu KDV Beyannamesi → "İndirimler" kulakçığı → "İndirimler" tablosu → 111 "Değersiz Hale Gelen Alacaklara İlişkin İndirilecek KDV"**; borçlunun bilgilerini içeren ek form da doldurulur (KDV GUT III/C-1) [M].
- Dönem: "alacağın zarar yazıldığı" ay [M]; 191 satırının KDV dönemi = değersiz yazılma günü'nün ayı. V-01'de o ayın İ'sine girer. KDV Özeti'nde ayrı satır: "Değersiz Alacak KDV İndirimi (KDVK 29/4)".
- Vesika: "kazai bir hükme veya kanaat verici bir vesikaya göre tahsiline artık imkân kalmayan" (VUK 322) [M]; vesikanın tarihi ile yazım yılı aynı olmalı [Mi]. Form vesika tarihini / açıklamasını istemeli (yazı alanı yeter) [G].
- Borçlu taraf: indirdiği KDV'yi 505 satırında beyan eder (GUT III/C-2.1 d) [M] → program için olay yok.
- Serbest meslek erbabında değersiz alacak ve bu indirim uygulanmaz [Mi] → Defter Türü Serbest Meslek ise kutu kapalı ve nedeni yazılı olmalı (GÖSTERİLECEK).

### B3. Payın hesabı — TÜRETİLDİ
1. **Fatura başına:** P_f = W_f × (o faturada satıcının BEYAN ETTİĞİ KDV) ÷ (o faturanın cariye yazılan tutarı). Tevkifatlı satışta pay = (K − T) ÷ (M + K − T): 29/4 "hesaplanan VE beyan edilen" der [M]. Birden çok oranlı faturada
   faturanın toplam KDV'si; faturaya bağlı satıştan iade varsa ikisi de iade düşülmüş hâliyle.
2. **Faturasız kısım 0:** Borç Yaz, Excel / elle açılış, faturasız taksit kartı, vade farkı dekontu. Kalan karışıksa W, şüpheli kuyruğundaki sırayla kalemlere dağılır (EK-1 M13; J-03 tahsilatıyla aynı sıra), pay yalnız fatura kalemlerinden.
   Örnek: şüpheli 8.000 = Borç Yaz 2.000 (vadesi önce) + fatura 6.000 (5.000 + 1.000). Değersiz 5.000 → 2.000 (pay 0) + 3.000 (pay 500) → P = 500.
3. **Kısmi yazım ve kuruş:** pay BİRİKİMLİ hesaplanır: P_n = yuvarla(birikimli W × K ÷ T) − önceki paylar (kuruşa, yarım yukarı). Son parçada toplam tam K olur, aşmaz.
   Örnek: fatura 1.000,00 (KDV 166,67); üç parça 333,33 + 333,33 + 333,34 → paylar 55,56 + 55,55 + 55,56 = 166,67 (ayrı ayrı yuvarlansa 166,68 → 1 kuruş fazla indirim).
4. **Kısmi yazımda karşılık:** R = min(W, 129) (kitap J-05 "karşılık kadar"). Örnek: şüpheli 10.080, karşılık 6.000; önce 4.032 değersiz: B 129 4.032, B 191 672 / A 128 4.032, A 644 672; sonra 6.048: B 129 1.968, B 191 1.008, B 659 3.072 /
   A 128 6.048. Toplam 6.000 + 3.072 − 672 = 8.400.
5. **Devirden gelen fatura kalemi (GÖSTERİLECEK):** kararın "açılıştan doğan alacakta pay 0" sözünün gerekçesi "KDV beyan edilmemiş"tir. Geçen yılın faturasından Yıl Sonu Devri'yle gelen açık kalemin KDV'si beyan EDİLMİŞTİR → pay arşivdeki
   faturadan hesaplanır (F-09'daki arşiv başvurusu). Şüpheli alacaklar çoğunlukla yıl aşar; 0 yazılırsa özellik en çok gereken yerde çalışmaz. Faturası bulunamayan kalemde 0 + "faturası bulunamadı" yazısı.
6. Kısmi TAHSİLATIN önce matraha mı KDV'ye mi sayıldığını düzenleyen hüküm bulunamadı → karar metnindeki orantı uygulanır; DOĞRULANMADI.

### B4. Karşılık (654 / 129) — TÜRETİLDİ
Karşılık ayrılırken (J-02) KDV AYRILMAZ; karşılık KDV dahil tutar üzerinden ayrılabilir, 191'e hiçbir şey yazılmaz (indirim yalnız değersizde, 29/4) [M]. Şüpheliden tahsilat (J-03) ve çözülme (J-04) değişmez.

### B5. Değersiz yazılan alacak sonradan tahsil edilirse — SORU (E3-S5)
- Gelir: VUK 323 şüpheli için "tahsil edildikleri dönemde kâr-zarar hesabına" [M]; MSUGT 129: daha önce düşülen alacağın tahsili "671 Önceki Dönem Gelir ve Kârları" [M].
- KDV: indirilen payın tahsilatta geri verileceğini açıkça yazan hüküm ve beyanname satırı BULUNAMADI (KDVK 29/4 ve GUT III/C-1'de yok) → DOĞRULANMADI. Mantık olarak geri verilmesi gerekir [G]: KDV'yi alıcı ödemiş olur.

## C. Alış faturasında KDV indirim dönemi (KDVK 29/3; KG-7 = A, EK-1 M8) — TÜRETİLDİ
1. **Gider ve cari borç faturanın tarihinde** (dönemsellik): GUT III/C-1 "dönemsellik ilkesi gereği vergiyi doğuran olayın gerçekleştiği hesap dönemine ilişkin kazancın tespitinde dikkate alınması mümkün" [M].
2. **KDV seçilen ayda:** 29/3 "takvim yılını takip eden takvim yılı aşılmamak şartıyla, ilgili vesikaların kanuni defterlere kaydedildiği vergilendirme döneminde" [M].
3. **Seçilebilir aralık:** faturanın ayı ≤ dönem ≤ **izleyen yılın Aralık'ı**. 28.12.2026 faturası için son dönem Aralık 2027; Ocak 2028 reddedilir (GUT III/C-5.6 örneği: 28.08.2018 faturası Ocak 2020'de indirilemez [M]).
4. **Nerede bekler:** **191'de, dönem etiketiyle**. 190'a atılmaz (190 mahsup edilmiş devredendir); 192'ye atılmaz (MSUGT: yalnız "teşvikli yatırım mallarının ithalinde … ertelenen KDV" [M]); gidere yazılmaz.
   Bilanço 31.12: Dönen Varlıklar → Diğer Dönen Varlıklar → İndirilecek KDV. Devirde K+1'e aynı etiketle açılır. 191'in alt hesabında bekletme de görülür [Mi].
5. İndirim dönemi gelmemiş 191 bakiyesi "mahsup yapılmamış ay" uyarısı ya da Kesin Değil nedeni DEĞİLDİR (EK-2 soru 34'ün kapsamı etiketi ≤ önceki yıl olan bakiyedir).

**Örnek 1 (yıl sınırı):** 28.12.2026 danışmanlık 4.000 + 800, defter kaydı 08.01.2027, dönem Ocak 2027. Madde 28.12.2026: B 770 4.000, B 191 800 (Ocak 2027) / A 320 4.800. 2026 Gelir Tablosu Genel Yönetim Giderleri 4.000;
Aralık KDV Özeti İ'ye 0; 31.12 Bilanço İndirilecek KDV 800, Satıcılar 4.800; Ocak 2027 İ = 800 + Ocak alışları.
**Örnek 2 (yıl içi):** 25.11 alış 1.000 + 200, dönem Aralık. Kasım: B 153 1.000, B 191 200 / A 320 1.200; Kasım mahsubu bu 200'ü ALMAZ, 30.11 mizanında 191 = 200; Aralık mahsubu alır, 191 = 0.
- **Uyarı (kılavuz cümlesi önerisi):** "KDV, faturanın deftere kaydedildiği ayda indirilir; kaydı gerekçesiz geciktirmek usulsüzlük cezasına yol açabilir (VUK 219: 10 gün)." GUT aynı uyarıyı yapar [M].
- 2026 devredildikten sonra gelen 28.12.2026 faturası: Devri Yenile (kılavuz); dönem yine Ocak ya da sonrası seçilebilir. KDVK 30 kapsamındaki KDV (ör. binek otomobil alımı) hiçbir ay indirilmez [M].

## D. Gelir Tablosu ve Bilanço ekranları — SINIFLAMA (sayılar kitap §4 ve §7'den)
### D1. MSUGT'nin istediği (RG 26.12.1992 / 21447 mük., Ek Tablo 1–4) [M]
- İki biçim vardır: **Özet** (yalnız harfli satırlar) ve **Ayrıntılı** (alt satırlarla). İki tutar sütunu: solda **Önceki Dönem**, sağda **Cari Dönem**. Başlıkta "İşletme", tablo adı ve para birimi; altta DİPNOTLAR.
- "Gelir Tablosu hesapları arasında mahsup yapılamaz"; "Tutarı olmayan kalemler gelir tablosunda yer almaz"; bilanço hesapları arasında da mahsup yok; "Diğer" kalemi grubunun **%20'sini aşarsa** ayrı başlıkla gösterilir.
- Bilanço sırası: aktif en likitten en az likide, pasif en kısa vadeliden en uzuna; kısa / uzun vade ayrımı bir yıl.
- Dönem sonucu satırı bilançoda **"F — Dönem Net Kârı (Zararı)"**; geçmiş yıl zararı ve dönem zararı özkaynakta İNDİRİM kalemidir.

### D2. Gelir Tablosu satırları (sıra değişmez)
A Brüt Satışlar (1 Yurtiçi Satışlar 600 · 2 Yurtdışı Satışlar 601 · 3 Diğer Gelirler 602) → B Satış İndirimleri (−) (1 Satıştan İadeler 610 · 2 Satış İskontoları 611 · 3 Diğer İndirimler 612) → **C Net Satışlar** →
D Satışların Maliyeti (−) (2 Satılan Ticari Mallar Maliyeti 621) → **Brüt Satış Kârı veya Zararı** → E Faaliyet Giderleri (−) (2 Pazarlama, Satış ve Dağıtım 760 · 3 Genel Yönetim 770) → **Faaliyet Kârı veya Zararı** →
F Diğer Faaliyetlerden Olağan Gelir ve Kârlar (642, 644, 649) → G … Olağan Gider ve Zararlar (−) (653, 654, 659) → H Finansman Giderleri (−) (780) → **Olağan Kâr veya Zarar** → I Olağandışı Gelir ve Kârlar (671, 679) →
J Olağandışı Gider ve Zararlar (−) (681, 689) → **Dönem Kârı veya Zararı** → K Dönem Kârı Vergi ve Diğer Yasal Yükümlülük Karşılıkları (−) → **Dönem Net Kârı veya Zararı**.

### D3. Gösterim kuralları (MSUGT susuyor → GÖRÜŞ)
1. **Eksi tutar parantezle:** (600,00). Adında (−) olan kalem ve alt satırı parantezle; sonuç satırı zararsa parantezle. Excel'de gerçek eksi sayı + parantez biçimi. (MSUGT özkaynak değişim tablosunda "parantez içinde gösterilerek eksi" der [M].)
2. **Sıfır satır:** Cari ve Önceki Dönem'in İKİSİ de 0 ise alt satır ve harfli satır atlanır; koyu ara toplamlar ve Aktif / Pasif Toplamı 0 olsa da hep yazılır. Harfler atlanan satır yüzünden KAYMAZ.
3. **Önceki Dönem sütunu:** Gelir Tablosu'nda geçen yılın AYNI aralığı (01.01–30.06.2026 ↔ 2027); Bilanço'da geçen yılın 31 Aralık'ı. Veri yoksa ya da arşiv okunamıyorsa **"—"** + dipnot; 0 yazılmaz.
   Devirli dosyada geçen yılın Gelir Tablosu arşivden, kapanış maddeleri hariç okunur.
4. **Ara dönem bilançosu:** satır adı MSUGT'deki gibi **"Dönem Net Kârı (Zararı)"**, altında küçük yazı "01.01–30.06.2027, kapanış öncesi, vergi karşılığı ayrılmamış". 590 / 591 hesap kodu yazılmaz (kayıt değil, hesaplanmış satır; kitap §4).
   Değer = 1 Ocak'tan o güne Gelir Tablosu'nun Dönem Net Kârı. MSUGT 590'ı "vergi sonrası net kâr" diye tanımlar [M] → not zorunlu.
5. **Vergi karşılığı 0 iken** Gelir Tablosu'nda K satırı atlanır, son satırın altına: "Gelir / kurumlar vergisi karşılığı ayrılmamıştır; gösterilen kâr vergi öncesidir."
6. **İptal:** ara dönemde eksi Brüt Satışlar olabilir (A0 Mart); satır atlanmaz, parantezle yazılır; dipnot "Önceki ayda kesilip bu dönemde iptal edilen faturalar: … TL".

### D4. Çıktının başlığı ve en az dipnotlar
- **Başlık:** unvan (şahısta ad soyad / işletme adı) · tablo adı · Gelir Tablosu'nda "01.01.2027 – 30.06.2027", Bilanço'da "30.06.2027 Tarihli" · "Tutarlar Türk Lirasıdır (TL)" · düzenlenme tarihi · sayfa no · varsa "Kesin Değil" nedenleri.
- **En az dipnot:** (1) nitelik: kitap §7.5 (1) cümlesi; (2) vergi karşılığı (D3.5); (3) yapılmayan değerlemeler: amortisman, reeskont, tahakkuk, kur (kitap §7.5 (2)); (4) stok değerleme yöntemi: ağırlıklı ortalama, tahminiyse sözü
  (MSUGT bilanço dipnotu 17, gelir tablosu 9 [M]); (5) dönemin karşılık giderleri toplamı (gelir tablosu 2 [M]); (6) önceki döneme ait gelir ve giderlerin tutarı ve kaynağı (gelir tablosu 12 [M]); (7) kredilerin vade ayrımı yok;
  (8) sınıflandırılmamış gelir / gider tutarı; (9) %20'yi aşan "Diğer" kalemi. MSUGT'nin 30 + 13 dipnotunun kalanı (kefalet, sigorta, döviz, hisse) programda verisi olmadığından yazılmaz; "eksiksiz MSUGT dipnotu" DENMEZ.

### D5. Küçük işletme için sade biçim ve sayılı örnek
Varsayılan "Sade": Özet tablonun satırları + yalnız tutarı olan alt satırlar; "Ayrıntılı" düğmesi hesap kodlarını açar [G]. Örnek 01.01–30.06.2027 (açılış kasa 20.000 / sermaye 20.000; Ocak alış 10.000 + 2.000; A0'daki iki satış ve iptal;
15.03 iskonto 600; 26.03 KDV ödemesi 600; 10.04 nakit Gider Ödemesi (kira) 3.000; 30.06 tahmini satışların maliyeti 5.000). İlk yıl → Önceki Dönem "—".

| Gelir Tablosu | Önceki Dönem | Cari Dönem | | Bilanço 30.06.2027 | Cari Dönem |
|---|---|---|---|---|---|
| A Brüt Satışlar | — | 8.000,00 | | AKTİF — I Dönen Varlıklar | 31.400,00 |
| B Satış İndirimleri (−): Satış İskontoları | — | (600,00) | | A Hazır Değerler: Kasa | 16.400,00 |
| **C Net Satışlar** | — | 7.400,00 | | C Ticari Alacaklar: Alıcılar | 9.000,00 |
| D Satışların Maliyeti (−) (Tahmini) | — | (5.000,00) | | E Stoklar: Ticari Mallar (Tahmini) | 5.000,00 |
| **Brüt Satış Kârı** | — | 2.400,00 | | H Diğer Dönen Varlıklar: Devreden KDV | 1.000,00 |
| E Faaliyet Giderleri (−): Genel Yönetim | — | (3.000,00) | | **AKTİF TOPLAMI** | **31.400,00** |
| **Faaliyet Zararı** | — | (600,00) | | PASİF — I Kısa Vadeli: B Ticari Borçlar: Satıcılar | 12.000,00 |
| **Olağan Zarar** | — | (600,00) | | III Özkaynaklar: A Ödenmiş Sermaye | 20.000,00 |
| **Dönem Zararı** | — | (600,00) | | F Dönem Net Kârı (Zararı) (kapanış ve vergi öncesi) | (600,00) |
| **Dönem Net Zararı** | — | (600,00) | | **PASİF TOPLAMI** | **31.400,00** |

Not: MSUGT ek tablosunda pasifin bölümleri I Kısa Vadeli, II Uzun Vadeli, III Özkaynaklar'dır; kitap §7.2'deki III / IV / V hesap SINIFI numarasıdır. Çıktıda I / II / III yazılır (yalnız ad) [M].

## E. Yevmiye Defteri ve Büyük Defter çıktısı
1. **Asgari alanlar [M]:** yevmiye maddesinde madde sıra numarası, tarih, borçlu hesap, alacaklı hesap, tutar, dayanak belgenin türü ile varsa tarihi ve sayısı (Ticari Defterlere İlişkin Tebliğ md. 6/2); defteri kebirde tarih, yevmiye madde sıra
   numarası, tutar, toplu hesaplarda yardımcı hesabın adı (md. 7/2). Yevmiye tarih sırasıyla ve madde hâlinde (VUK 183), kebir yevmiyeden (VUK 184).
2. **Yevmiye sütunları (öneri):** Madde No · Tarih · Belge (Türü, Tarihi, No) · Hesap Kodu · Hesap Adı (cari / banka alt hesabıyla) · Açıklama · Borç · Alacak. Borçlu satırlar önce. Her maddenin altında madde toplamı; sayfa sonunda
   **"Nakledilen"**, sonraki sayfa başında **"Nakli Yekûn"** (o sayfaya kadarki birikimli borç ve alacak); sonda **GENEL TOPLAM** (borç = alacak).
3. **Büyük Defter sütunları (öneri):** hesap başına başlık (kod + ad); **Devreden** satırı; Tarih · Madde No · Belge · Cari / Alt Hesap · Açıklama · Borç · Alacak · Bakiye · (B / A). Hesap sonunda **Dönem Toplamı** ve **Devreden Dahil Toplam**;
   bakiye eksiyle değil B / A harfiyle. Sayfa bölününce "Nakledilen / Nakli Yekûn". Mikro'nun kebir tarifinde hesap adı, yevmiye tarihi ve no, borç / alacak, açıklama; Logo'da kebir numarası yevmiye numaralamasından [Y].
4. **Madde No (TÜRETİLDİ):** yıl başından (1 Ocak = 1) tarih + gün içi sınıf sırasıyla (G-4) müteselsil; **rapor aralığından bağımsız**: Mart yevmiyesi yalnız Mart'ı gösterse de numaralar yılın numarasıdır ve Büyük Defter aynı numarayı yazar.
   Açık döneme geriye tarihli kayıt girilirse sonraki numaralar kayar → çıktıya "Numaralar düzenlenme anındadır; yasal defter değildir." Bir maddenin satırları bölünmüş hesapta aynı numarayı taşır.
5. **Devreden:** bilanço hesabında aralıktan önceki bütün bakiyedir (devirli dosyada açılış dahil); 6 / 7 sınıfında yalnız o yılın 1 Ocak'ından aralık başına kadarki hareket (önceki yılın sonucu devredene karışmaz).
6. **Çapraz denetim (§H):** Büyük Defter hesap bakiyesi = Mizan bakiyesi; Σ Büyük Defter dönem borcu = Yevmiye genel toplamı.

**Örnek (120 Alıcılar, 01.03–31.03.2027, A0 + iskonto):** Devreden 15.600 B · 05.03 "İptal — (10.02)" alacak 6.000 → 9.600 B · 15.03 "Alacak Yaz — İndirim / İskonto" alacak 600 → 9.000 B · Dönem Toplamı borç 0, alacak 6.600 ·
Devreden Dahil Toplam borç 15.600, alacak 6.600, bakiye 9.000 B.

## F. Gider Ödemesi karşılığının hesapları (S-PG-1 = A) — TÜRETİLDİ

| Gider Türü | Hesap | Gelir Tablosu |
|---|---|---|
| Kira; Elektrik, Su ve Doğalgaz; İnternet ve Telefon; Kırtasiye ve Ofis Malzemesi; Yakıt ve Ulaşım; Bakım ve Onarım; Danışmanlık, Muhasebe ve Hukuk; Yemek ve İkram; Sigorta; Yazılım ve Abonelik; Temizlik ve Güvenlik; **Maaş ve Personel** | 770 | E.3 Genel Yönetim Giderleri (−) |
| **Reklam ve Pazarlama**; Nakliye ve Kargo | 760 | E.2 Pazarlama, Satış ve Dağıtım Giderleri (−) |
| **Diğer Giderler**, tür seçilmemiş | 770.90 | E.3 içinde "Sınıflandırılmamış" alt satır |
| Demirbaş; Banka Masrafları; POS ve Ödeme Kuruluşu Komisyonları | YOK (seçilemez) | Demirbaş: Hizmet ve Gider Alışı faturası → 255 (Bilanço; gider değil) |

- **Maddeler (aynı tarih; karşılık önce):** B gider hesabı C / A CH C · B CH Ö / A 100 ya da 102.NN ya da 309.NN Ö. C = Ö − o gün açık borç (≥ 0). Örnek: açık 3.000, ödeme 12.000 (kira, havale) → B 770 9.000 / A 336 9.000; B 336 12.000 / A 102 12.000;
  336: 3.000 + 9.000 − 12.000 = 0; o günün gideri 9.000.
- **KDV YOK:** indirim ancak faturada ayrıca gösterilen ve deftere kaydedilen KDV içindir (KDVK 34) [M]. KDV Özeti'nde satır doğmaz. Faturası sonra gelirse alış faturası ikinci gider yazar → karşılık silinmeli (çift gider uyarısı) [G].
- **Belge:** kayıtların "tevsiki mecburidir" (VUK 227) [M]; belgesiz gider vergi matrahında kabul edilmeyebilir → kılavuz cümlesi.
- **Stopaj notu (sayıyı değiştirmez, kılavuz / form yardımı):** gerçek kişiden kiralanan işyerinde kiracı işletme brüt kiradan gelir vergisi keser (GVK 94/1, bent 5-a) [M]; oran %20 [Mi]. Gider Ödemesi yalnız ÖDENEN neti yazar.
  Örnek: brüt 10.000, ödenen 8.000 → program B 770 8.000; doğrusu B 770 10.000 / A 336 8.000 / A 360 2.000 → gider 2.000 eksik, 360 eksik. Öneri cümle: "Stopajlı kirada Hizmet ve Gider Alışı'nda stopajı da girin; Gider Ödemesi yalnız ödediğiniz neti gider yazar."
- **Maaş notu:** aynı nedenle yalnız net ücret gider olur; gelir vergisi, damga, SGK ve işveren payı (bordro) yazılmaz. Bordroyu mali müşavir kaydediyorsa Maaş ve Personel türü iki kez gider doğurur [G]. "Borç 335 Personele Borçlar'da değil, carinin türünün hesabında (336) görünür."

## G. Alacak Yaz "İndirim / İskonto" (S-MMI-2 = A) — TÜRETİLDİ
- **Madde:** B 611 Satış İskontoları / A 120; tarih = işlem günü; tutar = yazılanın TAMAMI (KDV ayrılmaz). Yalnız Müşteri türlü caride; "Diğer" (varsayılan) → 770.90. Eski kayıtlar değişmez. Düzeltmede neden değişirse açık dönemde madde yeniden türetilir.
- **Gelir Tablosu:** B Satış İndirimleri (−) → 2 Satış İskontoları (−); Net Satışlar düşer. MSUGT 611: faturanın düzenlenip "satışın gerçekleşmesinden sonra yapılan her türlü" iskonto [M] → sınıf doğru.
- **KDV'ye etkisi yok:** 391 ve KDV Özeti değişmez. KDVK 25/a yalnız "fatura ve benzeri vesikalarda gösterilen" iskontoyu matrahtan çıkarır; GUT III/A-6.1 sonradan dekontla bildirilen iskontonun bundan yararlanamayacağını, sonradan yapılan
  iskontoda düzeltmenin ALICININ satıcıya keseceği fatura / benzeri belgeyle, ilk satışın oranıyla yapılacağını söyler [M].
- **Form cümlesi (önerilen):** "Bu kayıt KDV'yi değiştirmez. İndirimin KDV'sini de düzeltmek istiyorsanız müşteriniz size indirim faturası kessin, siz de onu Fatura'dan girin."
- **Örnek:** 1.750 → B 611 1.750 / A 120 1.750; satış 8.000 ise Net Satışlar 6.250; Hesaplanan KDV 1.600 aynı. Müşteri belge keserse KDV dahil 1.750 = 1.458,33 + 291,67: B 611 1.458,33, B 191 291,67 / A 120 1.750 (Alacak Yaz KULLANILMAZ).

## H. Kâhine yeni olay satırları ve değişmezler

| # | Olay | Tarih | Borç | Alacak | Tutar / not |
|---|---|---|---|---|---|
| F-15a | Satış iptali, yıl(I) = yıl(F) | I | 600 / 601; 391 | CH | asıl tutarlar; F-15'in yerini alır |
| F-15b | Satış iptali, yıl(I) > yıl(F) | I (E3-S2) | 610 (E3-S3); 391 | CH | devirli = devirsiz |
| F-15c | Alış iptali | I | CH; 360 | 153 / gider; 191 | 191 dönemi = max(I ayı, indirim dönemi) |
| F-15d | Formdaki peşinin iptali | I (E3-S4) | CH | peşinin ÖY'si | alışta ters yön |
| F-15e | Ayrı girilmiş tahsilatın bağı çözülür | — | — | — | madde yok; avans |
| J-05' | Değersiz Alacak | işlem tarihi | 129 R; 191 P; 659 Z⁺ | 128 W; 644 Z⁻ | Z = W − R − P; P = 0 ise eski J-05 |
| J-07 | Değersizden Tahsilat | işlem tarihi | ÖY | 671; 391 | yalnız E3-S5 = A |
| C-02a | Alacak Yaz, İndirim / İskonto | işlem tarihi | 611 | 120 | KDV yok |
| PG-1 / PG-2 | Gider Ödemesi karşılığı / ödemesi | ödeme tarihi | 770 / 760 / 770.90 · CH | CH · ÖY | karşılık önce |

**Değişmezler:** (1) İptalden sonra t < I için her rapor iptalden ÖNCE alınan aynı tarihli raporla birebir aynıdır (120, 600, 391, KDV Özeti, stok; E3-S1 = A ise ekstre; E3-S4 = A ise kasa / banka). (2) t ≥ I'da CH ve (KDV hesaplarının neti + ödenmiş KDV) fatura hiç girilmemiş
gibidir (A0: 190 1.000 − ödenen 600 = 400; fatura olmasaydı 190 = 400); 600 yalnız yıl toplamında. (3) Kapanmış ayın mahsup fişi iptalle değişmez, 391 / 191 hiçbir ayın mahsubundan sonra artık bırakmaz. (4) Σ cari(t) = 120 + 320 + 336 + 128 (t), her t. (5) Değersiz: 654 + 659 − 644 (o alacağa ait) = W − P;
Σ P ≤ faturanın beyan edilen KDV'si, tam yazımda eşit. (6) 191 bakiyesi = Σ henüz mahsup edilmemiş dönem etiketli KDV; her etiket fatura ayı ile izleyen yılın Aralık'ı arasında. (7) Gider Ödemesi ve İndirim / İskonto kaydı 191, 391, 190'ı değiştirmez.
(8) Aktif = Pasif, ara dönemde de; Bilanço dönem satırı = Gelir Tablosu (1 Ocak → t). (9) Mizan = Büyük Defter = Yevmiye toplamı; aynı maddenin numarası üç raporda aynı.
**Ayırt edici veri (ders 59):** A0 örneğinde iki satış (5.000 ve 8.000) ve boş Mart; B'de karşılık 0 / 6.000 / 9.000 / 10.080; C'de gider ayı ≠ KDV ayı. Yalnız 6.000 karşılıkla deneyen test 644 dalını GÖRMEZ.

## I. KULLANICIYA SORULACAKLAR
**E3-S1 — İptal edilen fatura cari ekstresinde görünsün mü?** Örnek: 10.02 fatura 6.000, 05.03 iptal. Deftere göre 28.02'de müşteri 6.000 borçludur; bugün ekstrede fatura hiç yok.
- **A (ÖNERİ):** Ekstrede iki satır: 10.02 fatura +6.000, 05.03 "İptal" −6.000. 28.02 tarihli ekstre 6.000 = mizan; bugünkü bakiye 0. Ekstrede "İptalleri Gizle" süzgeci olabilir; yalnız faturası da iptali de dönemin içinde olan çifti gizler, bakiye değişmez. Eski iptaller görünmez kalır.
- **B:** Bugünkü gibi hiç görünmesin. 28.02 tarihli cari toplamı 0, mizan 6.000 → Defter Mutabakatı'nda "iptal edilmiş faturalar 6.000" diye açıklanan fark satırı gerekir.
- **Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).** Yaygın programda: Logo'da ekstre süzgeci İptal Edilmeyenler / İptal Edilenler / Hepsi (arama özeti); başka üreticide belge okunamadı.

**E3-S2 — Aralık faturası Ocak'ta iptal edilirse kayıt hangi aya?** Örnek: 28.12.2026 satış 5.000 + 1.000 (mal maliyeti 3.000), 03.01.2027 iptal; Aralık beyannamesi henüz verilmemiş.
- **A (ÖNERİ):** Her zaman iptal günü: Aralık KDV'si 1.000 beyan edilir, Ocak'ta −1.000; 2026 kârı 2.000 fazla, 2027 2.000 eksik. Tek kural, kapanmış aya dokunmaz. İptal penceresi söyler: "Fatura geçen yıla ait; satış hiç gerçekleşmediyse 2026 gelirini mali müşavirinizle düzeltin."
- **B:** Fatura ayı açıksa (kilitsiz, KDV mahsubu yapılmamış, devredilmemiş) "Satış Hiç Gerçekleşmedi" seçeneği: ters kayıt 31.12'ye yazılır; Aralık KDV'si 0, 2026 kârı 0. Öbür durumlarda A.
- **Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır):** A, uyarı cümlesi olmadan. Yaygın programda: belge bulunamadı — GÖRÜŞ: fiş tarihini kullanıcı seçer.

**E3-S3 — Geçen yılın satışı bu yıl iptal edilirse hangi hesap?** (Kâr ve KDV üç şıkta aynı; yalnız satırı değişir.) Örnek: 2027 satışları 20.000, iptal edilen 2026 faturası 5.000.
- **A (ÖNERİ):** 610 Satıştan İadeler → Brüt Satışlar 20.000, Satış İndirimleri (5.000), Net 15.000. Geçen yılın faturasına kesilen iade ile aynı satır.
- **B:** 600 → Brüt Satışlar 15.000 (yıl içi iptalle aynı hesap; satış azsa eksi görünür).
- **C:** 681 Önceki Dönem Gider ve Zararları → Net Satışlar 20.000, Olağandışı Giderler (5.000). Yaygın programda: Logo düzeltme fişi asıl hesapları eksi tutarla yazar (arama özeti, yıl ayrımı yazmıyor); yazarlar 610 / 681 / 153 diye ayrışıyor.

**E3-S4 — Fatura formunda girilen peşin, iptalde hangi güne düşsün?** Örnek: 10.02 nakit satış 6.000 (peşin formda), 05.03 iptal.
- **A (ÖNERİ):** İptal gününde ters hareket: kasa 10.02 +6.000, 05.03 −6.000. Şubat kasası ve mizanı değişmez.
- **B:** Peşin 10.02'den silinsin: 28.02 kasası geriye dönük 6.000 düşer, o gün mizanda müşteri 6.000 borçlu görünür (parayı ödemişken); kilitli ayda uygulanamaz.
- **C:** Peşin kasada kalsın, müşteri 6.000 alacaklı olsun; para verilince ayrıca − Ödeme girilir (önceki S5 = A kararını değiştirir). Yaygın programda: belge okunamadı — GÖRÜŞ.

**E3-S5 — Değersiz yazılıp KDV'si indirilen alacak sonradan tahsil edilirse?** Örnek: 10.080 değersiz (KDV payı 1.680 indirildi), iki yıl sonra 3.024 tahsil edildi.
- **A:** Yeni işlem "Değersizden Tahsilat": B 100 3.024 / A 671 2.520 / A 391 504 (3.024 × 1.680 ÷ 10.080). KDV'nin geri verileceği satır mevzuatta BULUNAMADI.
- **B (bu sürüm için ÖNERİ) — Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır):** normal tahsilat girilir, cari 3.024 alacaklı görünür; kılavuzda cümle: "Değersiz yazdığınız alacak sonradan ödenirse gelir ve KDV kaydını mali müşaviriniz yapar."
- Yaygın programda: belge bulunamadı. Gerekçe: seyrek; KDV satırı doğrulanmadan otomatik kayıt yanlış beyana götürebilir. A, gerçek SMMM görüşünden sonra ayrı sürümde.

## J. BAŞ MİMAR KARARI olarak gösterilecekler (soru değil)
(1) Fatura ayı kilitliyken iptal yapılabilir, iptal günü açık olmalı (A0). (2) Alış iptalinde 191 dönemi = max(iptal ayı, indirim dönemi) (A3.2). (3) Değersizde Z < 0 → 644 (B1). (4) Devirden gelen fatura kaleminde pay arşiv faturasından (B3.5).
(5) Serbest Meslek defterinde KDV payı kutusu kapalı (B2). (6) Önceki Dönem sütunu: Gelir Tablosu aynı aralık, Bilanço 31 Aralık; veri yoksa "—" (D3.3). (7) Madde No yıl başından (E4).

## K. DOĞRULANMADI, açık noktalar ve kaynaklar
**DOĞRULANMADI:** Aralık beyannamesi verilmeden Ocak'ta iptalde Aralık'a yazma uygulaması (özelge bulunamadı) · önceki yıl satış iptalinde / iadesinde 610 – 681 – 153 için resmî görüş · alış iptalinin 504 satırı ve 2026'da yenilenen beyanname satırları ·
değersizden sonraki tahsilatta KDV · kısmi tahsilatın KDV'ye orantısı · işyeri kira stopajı oranı %20 (birincil karar metni okunmadı) · serbest meslekte değersiz alacak KDV'si (yalnız arama özeti) · "yaygın program" iddiaları (iki üretici koşulu karşılanamadı) → GÖRÜŞ.
**Açık nokta (kâhinde gözlem senaryosu):** Devri Yenile oturumunda 2026 faturasının iptali (iptal günü yeni yıldadır) · iptalin geri alınması varsa ters maddenin hâli · iptal edilen faturanın Silinenler'e taşınması. Kural metni yok; tahmin edilmedi.
**SONRAKİ SÜRÜME:** 659 ↔ 681 (B1); Bilanço / Gelir Tablosu satışa sunulmadan önce gerçek SMMM incelemesi. **DENENMEYEN:** program kullanılmadı.

**Birincil metin (erişim 23.12.2026):**
- KDVK (3065) md. 25/a, 29/3, 29/4, 30, 34, 35: https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3065.pdf
- KDV Genel Uygulama Tebliği III/A-6.1, III/C-1, III/C-2.1 (d), III/C-5.6, III/C-6.1 ve 103 satırı (indirimli oran bölümü): https://www.mevzuat.gov.tr/File/GeneratePdf?mevzuatNo=19631&mevzuatTur=Teblig&mevzuatTertip=5
- VUK (213) md. 183, 184, 217, 219, 227, 322, 323: https://www.mevzuat.gov.tr/mevzuatmetin/1.4.213.pdf · GVK (193) md. 94: https://www.mevzuat.gov.tr/mevzuatmetin/1.4.193.pdf
- Ticari Defterlere İlişkin Tebliğ md. 6, 7: https://mevzuat.gov.tr/File/GeneratePdf?mevzuatNo=16859&mevzuatTur=Teblig&mevzuatTertip=5
- MSUGT Sıra No 1 (ilkeler; bilanço ve gelir tablosu biçimi, dipnotlar, Ek Tablo 1–4; 129, 191, 192, 391, 590, 610, 611, 644, 671, 680, 681): https://www.resmigazete.gov.tr/arsiv/21447_1.pdf (1992 metni; sonraki değişiklikleri taranmadı)

**Yalnız arama özeti (erişim 23.12.2026):** Logo iptal / düzeltme fişi https://docs.logo.com.tr/pages/viewpage.action?pageId=22274000 ; Logo ekstre süzgeci https://docs.logo.com.tr/display/TENTKD/Cari+Hesap+Ekstre ;
Logo kebir https://docs.logo.com.tr/display/N3EntegreKD/Defteri+Kebir ; Mikro kebir https://www.mikro.com.tr/defter-i-kebir-nedir-defter-i-kebir-ne-ise-yarar/ ; değersiz alacakta KDV kayıtları https://www.muhasebetr.com/yazarlarimiz/yunusdogru/021/ ,
https://www.muhasebetr.com/yazarlarimiz/necdetdogruc/022/ ; serbest meslek ve değersiz alacak https://www.muhasebenews.com/?p=164401 ; önceki yıl iadesi https://www.muhasebetr.com/yazarlarimiz/ismailnamli/006/ ,
https://forum.alomaliye.com/konular/onceki-seneden-iade.52403/ ; 504 satırı https://www.muhasebenews.com/duzenledigimiz-iade-mal-faturasini-nasil-kayit-edecegiz/ ; 2026 beyanname satırları
https://www.pwc.com.tr/tr/hizmetlerimiz/vergi/dolayli-vergi/bultenler/kdv-otv-bultenleri/2026/1-no-lu-kdv-beyannamesine-eklenen-satirlarin-duzenlenmesi.html ; kira stopajı https://intvrg.gib.gov.tr/hazirbeyan/assets/pdf/DUYURU_UNIVERSAL_2026_2026_Kira_Geliri.pdf

**Sınır:** Bu ajan lisanslı bir SMMM değildir; çıktısı mali müşavir görüşü ya da onayı yerine geçmez, mevzuat yorumunda yanılabilir.
