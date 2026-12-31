# 2.5.8 planı — kart-sayi (İş 1, İş 2)

Taban: yayındaki v2.5.7 kodu. Kısaltma: kart sayıları "Toplam / Tahsil Edilen / İade ile / Alacak Yaz ile / Alış ile / Kalan". Bütün betik ve çıktılar bu klasörde.
"Kısmen" = kartın tutarının yalnız bir kısmı taksitlere bölünmüş. Ortak örnek: birinci kart 600 (borcu 01.05 vadeli, 300'ü 01.12'ye taksit), ikinci kart 600 (borcu 01.06 vadeli, 300'ü 01.01'e taksit).

| Kalem | Sonuç |
|---|---|
| 1 (S-257-8) iki kart da kısmen | YAPILIR (kural yeni değil); 1-K ile birlikte. Gecikmiş Borç bazı müşterilerde artar, kullanıcıya bir cümleyle söylenir |
| 1-İ stoktan iade bir kartı bütünüyle bitirince | SORULUR (yeni bulgu, aynı satırda; tam bölünmüş kartlarda da var) |
| 1-K karttan alınan, o kartın taksitlerini aşan para | SORULUR (yeni bulgu, para kuralı) |
| 2 stoktan iade silinince Gecikmiş | ÇIKSIN (2.5.7'de düzelmiş); yalnız kalıcı test eklenir |

## Kâğıt: kartın sayıları ile cari bakiyesi arasındaki bağ

| No | Kural | Dayanak |
|---|---|---|
| K0 | Bakiye = borçlar − (tahsilat + Alacak Yaz + alış + iade). Kart bakiyeyi değiştirmez. | temel |
| K1 | Kart Toplamı = açılıştaki tutar − iade / iptal / silinen borç kesintisi. | S-256-10 = A, S-256-7 = A |
| K2 | Toplam = Tahsil Edilen + İade ile + Alacak Yaz ile + Alış ile + Kalan. | S129 = A, S151 = B, S158 = A, S-254-KART-KALAN = B, S-255-9 = A |
| K3 | Bölünmemiş kısım, alttaki borçta o borcun vadesiyle bekler; onu kapatan para kartın Kalan'ından düşer. | 2.5.7 S1 = A (A32), S143 = C; docs/2.5.0-IS-LISTESI.md:764 |
| K4 | Bütün borç kartlardaysa açık kartların Kalan toplamı = bakiye (eksi bakiyede 0). Kartsız borç varsa para bugünkü sırayla dağılır. | K0 + K2'den çıkar |
| K5 | Her kart KENDİ borcunu taşır. Ölçü kartın TUTARIDIR, bölünmüş kısmı değil. | S110 = A (docs/2.5.0-IS-LISTESI.md:465), S120 = A (:475) |
| K6 | İade kartı yalnız iade kadar küçültür; iade kendi küçülttüğü kartın borcunu kapatır, öbür kartı ödemez. | S-256-10 = A; obligation-queue.mjs:1802 |
| K7 | Taksite bölmek borcu değiştirmez: bölünmemiş 300, kendi vadesinde tek taksit yapılsa Kalan ve Gecikmiş aynı çıkar. | K3'ün sonucu; rastgele denetimin ikizi |

Tablo (`tablo.mjs`, 46 satır; beklenenler elle; Gecikmiş 20.01, "Mayıs" 15.05). Seçilen satırlar:

| Satır | Bakiye | Beklenen: kart 1 Kalan · kart 2 Kalan · Mayıs Gecikmiş | Bugün | Düzeltme |
|---|---|---|---|---|
| 01–03 tek kart (tam / kısmen / hiç), 350 | 250 | 250 | 250 | 250 |
| 05 iki kart TAM, 700 | 500 | 200 · 300 · 500 | doğru | doğru |
| 06 iki kart kısmen, 700 | 500 | 200 · 300 · 200 | 300 · 300 · **0** | doğru |
| 07 aynı, 1.000 | 200 | 0 · 200 · 0 | 300 · 300 · 0 | doğru |
| 08 aynı, 1.200 (tamamı) | 0 | 0 · 0 · 0 | **300 · 300** · 0 | doğru |
| 09 aynı, 1.500 (fazla) | −300 | 0 · 0 · 0 | 300 · 300 · 0 | doğru |
| 10 vadesiz borçlar, 700 | 500 | 200 · 300 · 500 | **500 · 600** · 500 | doğru |
| 11 iki kart HİÇ, 700 | 500 | 0 · 500 · 0 | doğru | doğru |
| 12 Alacak Yaz 700 | 500 | 200 · 300 · 200 | 300 · 300 · 0 | doğru |
| 13 alış 300 + tahsilat 700 | 200 | 0 · 200 · 0 | 300 · 300 · 0 | doğru |
| 16 700, sonra stoktan iade 200 | 300 | 200 · 100 · 200 | **0 · 300 · 0** | doğru |
| 17 fatura, 700, ikinciden 200 iade | 300 | 0 · 300 · 0 | 0 · 300 (iade iki kez) · 0 | doğru |
| 18 fatura, 700, ikinci fatura iptal | −100 | 0 · 0 · 0 | doğru | doğru |
| 19 400, ikinci borç silinir | 200 | 200 · 0 · 200 | 200 · 0, kart 1 Toplam 500 | doğru |
| 20 700 yazılıp silinir | 1.200 | 600 · 600 · 900 | 600 · 600 · **600** | doğru |
| 23 bölünen 200 / 450, 800 | 400 | 250 · 150 · 250 | 250 · 150 · **0** | doğru |
| 28 iki kart TAM, stoktan iade 800 | 400 | 400 · 0 (20.01 Gecikmiş 300) | **200** · 0 (Gecikmiş 100) | doğru (1-İ) |
| 36 A faturası tam bölünmüş, bütünüyle iade; B kısmen, 200 alındı | 130 | 0 · 130, B Tahsil Edilen 200 | doğru | doğru |
| 14 ikinci KARTTAN 500 | 700 | soru 1-K | 400 · 100 (toplam 500) | 1-K'yi bekler |

46 satırda doğru: v2.5.7 21 · düzeltme 38 · düzeltme + 1-K A 45 (`tablo-son-kopyab / kopyat / kopyak.txt`). Düzeltmede kalan 8: yedisi (14, 27, 29, 31, 32, 33, 34) 1-K'yi bekler; 21 tek borcun iki karta bölünmesi: kart toplamı bakiyeyle
tutuyor, hangi kartın önce düştüğüne kural yok, bugünkü gibi kaldı. Satır 28'de Gecikmiş 300: kart S162 = B gereği sondan küçülüyor, ilk taksit 300 açık kalıyor.

### 1) İki kartı da kısmen bölünmüş müşteride para kartların Kalan'ından düşmüyor (S-257-8 = A)
- BUGÜN: müşterinin 600'lük iki borcu iki ayrı kartta, her kartın 300'ü taksitli. 1.200 aldınız, borç bitti; kartlarda 300 + 300 borç duruyor (`docs/devir/2.5.7-DENETIM/ornek/iki-kismen-kart.mjs`, tablo 08).
  700 alınınca borç 500, kartlarda 600. YENİ: yalnız Kalan değil Gecikmiş Borç da yanlış. 700 alınmış müşteride 15 Mayıs'ta Gecikmiş 0 yazıyor, doğrusu 200 (tablo 06); hatırlatma tutarı da oradan geliyor.
  Sıklık: seyrek (aynı müşteride iki "Mevcut Borç" kartı ve ikisi de eksik bölünmüş). Zarar: ödenmiş borç açık görünür ya da vadesi geçmiş borç görünmez. v2.5.6'da da var.
- NEDEN VE YERİ: dört yer, bir de döküm sırası.
  (a) Kart açılırken "hangi borcu taşıyor" sorusu kartın tutarı yerine bölünmüş kısmıyla soruluyor: `server/lib/obligation-queue.mjs:1611` ve `server/lib/invoice-settle.mjs:606` (`cap`); karar `server/lib/cover-scope.mjs:54, 58`. İkinci kartın 300'ü birinci kartın bölünmemiş 300'üne eşit düşünce ikinci kart birincinin borcunu alıyor.
  (b) Birinci kartın bölünmemiş kısmına ayrılan borç (`wholeHeld`) ikinci kartın taksitlerine verilebiliyor: `obligation-queue.mjs:1638-1641`, `invoice-settle.mjs:665-670`.
  (c) Stoktan iade, sıradaki borç başka kartın bölünmemiş kısmıysa o kartı da ödüyor: `obligation-queue.mjs:1779-1787, 1802-1804` (`toShrunkDebt`).
  (d) Stoktan iade kartı küçültürken açık taksit kalmayınca bölünmemiş kısım dururken ödenmiş taksiti kesiyor: `server/routes/plans.mjs:917-956` (`cutTargets`).
  (e) Kart doğru borcu seçince "Tahsil / İade" dökümü borç listesinin sırasını değiştiriyor (tablo 36: Tahsil 200 yerine 90 + İade 110): `obligation-queue.mjs`, `coverShares` (`debts`).
- ÇÖZÜM (`deneme.patch`, üç dosya): (a) `cap` = kartın tutarı (kuyrukta `coverTotal` + bölünmemiş kısım, kapama defterinde `Math.max(plan.total, plan.gross)`); (b) kart önce başka kartın bölünmemiş payı DIŞINDA kalan borcu alır, yetmezse ondan; kapama defteri aynı payı (`wholeHeld`) tutar;
  (c) iade o payı kapatmaz ve kendi küçülttüğü kartın borcuna gider; (d) `cutTargets`'a `unsplit`: yalnız stoktan iadede artan önce bölünmemiş kısımdan düşer; (e) döküm, çok kartlı müşterideki "önce kartın kendi borcu" sırasını eksik bölünmüş tek kartta da kullanır.
  Kod ajanına: kuyruk `[...chosen, ...candidates]`, denemede kapama defteri yalnız `chosen` üzerinden bölünmemiş payı ayırıyor; ikisi eşitlensin.
  KARŞILAŞTIRILAN YOLLAR: "Kalan'ı tek yerde kur" (yalnız gösterilen Kalan'ı yeniden hesapla): tabloda 23 / 45 (36. satır eklenmeden), Gecikmiş yanlış kalır, 06'da kartlar 0 · 0 yazar; ÖNERİLMEZ (`tablo-gosterim-yolu.txt`). "Bölünmemiş kısmı gizli taksit yap": fatura listesinde borcun o kısmının görünmesi bozulur (accounts.mjs:155-160), daha büyük iş; denenmedi, ÖNERİLMEZ.
- DENEME (düzeltmesiz ↔ düzeltilmiş; son kod): `iki-kismen-kart.mjs` 9 satırın hepsi FARK'sız (`son7.txt`). `fuzz-ikiz.mjs` (her dizi iki müşteride: biri eksik bölünmüş, ikizi tam bölünmüş):
  Dokuz tohum, 464 müşteri (`ozet.txt`): Kalan toplamı ≠ bakiye 27 → 2 (düzelen 25, BOZULAN 0) · Gecikmiş ≠ ikiz 80 → 2 (düzelen 78, BOZULAN 0) · kart sayıları düzelen 50, BOZULAN 0. Yanında kartsız borç da olan 97 müşteri: Gecikmiş düzelen 20, BOZULAN 0.
  Karttan tahsilatlı iki tohum (201, 202; 96 müşteri): düzeltme tek başına Kalan düzelen 7 / BOZULAN 1 (201/47: bugün rastlantıyla tutuyor; 1-K sınıfı) · düzeltme + 1-K A: Kalan 18 / 0, Gecikmiş 24 / 0, kart sayıları 28 / 0. Bu yüzden 1 ve 1-K birlikte önerilir.
  Kod ajanı yamayı değiştirirse tablo 36, `c7b-tur3-kart-250` ve tohum 13, 14, 103, 201, 202 yeniden koşulur (ara denemelerde bozulan buralarda çıktı).
  2.5.7'nin `fuzz.mjs`'i (tohum 24, 31, 33, 41; 60'ar dizi) iki kodda da sorunlu 0 (`kuyruk5.txt`, `son10.txt`). `test/ikiz/kos.mjs` 200 dizi: 200 aynı, 0 farklı; `test/mutabakat/kos.mjs` 1.000 işlem, tohum 4: tutarlı. 2.5.7 ile devredilmiş dosya düzeltilmiş kodla Devri Yenile'siz doğru okunuyor, Mutabakat Testi geçiyor (`eski-devir.mjs`, `son10.txt`).
  S-257-6a (`ornek-k31-*.txt`): kartların Kalan toplamı 150 → 90, bakiye 70; kendiliğinden iyileşir, tam düzelmez. Öbür sekiz örnek dizi (S-257-6b dahil) değişmedi.
- AYNI KODU KULLANAN YOLLAR: kart penceresi, Taksitler listesi, PDF, ekstre, makbuz (`routes/plans.mjs`) · cari kartı, Cari Listesi, Excel (`routes/accounts.mjs`, `lib/accounts.mjs`) · Raporlar (`lib/finance-report.mjs`, `lib/receivable-aging.mjs`) · takvim, zil, Vade Takip, WhatsApp tutarı, mobil (Gecikmiş'ten) ·
  stoktan iade (`routes/stock.mjs:430`), iade / iptal / Düzenle (`routes/invoices.mjs:3336, 3553`), Borç Yaz silme (`routes/plans.mjs:2483, 2540, 2562`) · devir, Devri Yenile (`lib/devir/history, plan-reader, open-items, apply, renew`) · Mutabakat Testi · şüpheli alacak (`lib/bank/doubtful.mjs`).
- NASIL BOZULUR?: ikinci kart birinciden önce ya da aynı gün · üç kart · eşit iki borç · borç fatura / Borç Yaz / vadesiz · para karttan / cariden / kart açılmadan önce · eksik, tam, fazla tutar · iade → sil → geri yükle · borç silinir ya da azaltılır · kart silinir, aynı adla yeniden açılır · bölünmemiş kısım sonradan bölünür · devirli = devirsiz ·
  eski sürümle devredilmiş dosya · iki kişi aynı anda · tahsilat devirden önce / sonra · davalık yapılan pay.
- TESTLER: yeni `test/kart-iki-kismen-258.test.mjs` (taslağı bu klasörde; 9 hücre × devirli / devirsiz = 18; bugünkü kodda 18 kırmızı, düzeltmede 18 yeşil). Eklenecek: tablo 13, 16, 18, 20, 22, 23, 28, 36 ve İş 2'nin M1–M7'si.
  Hangi yanlış kod geçerdi? Yalnız gösterimi düzelten kod 06'nın Kalan'ını tutturabilir, Mayıs Gecikmiş 200'de düşer · yalnız (a)'yı düzelten iki faturalı 700'de düşer · payları hep eşit sayan 23'te düşer · iadeyi öbür karta da düşen 16 ve 28'de düşer · dökümü yanlış borçtan okuyan 36'da düşer.
  Komşu (son düzeltmede koşuldu, `son9.txt`; liste `komsu.txt`): 94 dosya, 1.414 / 1.414 geçti, atlanan 0. Başlıcaları `kart-kismen-bolunmus-257`, `kart-bolunmemis-257`, `kart-borc-iade-257`, `kart-kucultme-257`, `c7b-tur3-kart-250`, `devir-gecmis-255`.
  Koşulacak: tam `npm test` (bir kez), `test:kahin-cari`, `test:kahin-defter`, `test:mutabakat`, `test:guvenilirlik`, `test:ikiz`, para çekirdeği mutasyonu.
- ÇELİŞKİ DENETİMİ: S110 = A, S120 = A (ölçü kart tutarı) → düzeltme bu kararların uygulanışı, yeni kural değil. S123 = C (:273, elle borcu aşan kapasite) → kural konmadı; düzeltme yalnız BAŞKA kartın payını dışarıda tutar. S162 = B (:244), S166 = B (:242), S169 = C (:236), S170 = B (:237) bilinen sınırları aynen.
  S129, S143, S151, S158, S-254-KART-KALAN, S-255-9, S-256-7, S-256-10, BM-255-AVANS-SIRASI (docs/devir/2.5.5-IS-LISTESI.md:108) bakıldı; aykırı yok. Kapama sırası (önce hangi vade) değişmiyor; değişen, hangi borcun hangi kartta olduğu.
- DOSYALAR: `server/lib/obligation-queue.mjs`, `server/lib/invoice-settle.mjs`, `server/routes/plans.mjs`; `test/kart-iki-kismen-258.test.mjs`.
- BOYUT VE RİSK: orta (62 satır eklenen + çıkan), PARA ÇEKİRDEĞİ. Dar kontrol + tam test + kâhin şart. 1-İ ve 1-K aynı ajana, aynı turda; `obligation-queue.mjs` ya da `invoice-settle.mjs`'e dokunan öbür işle aynı anda verilmez.
- SONUÇ: YAPILIR.

### 1-İ) Stoktan iade bir kartı bütünüyle bitirince artan, öbür kartta iki kez düşüyor (yeni bulgu)
- BUGÜN: iki borç 600 + 600, iki kart da TAM bölünmüş. Stoktan 800 iade: borç 400 kaldı; ikinci kart kapandı, birinci kart "Toplam 400, İade ile 200, Kalan 200" yazıyor (tablo 28). Doğrusu Kalan 400. 20 Ocak'ta Gecikmiş 100 yazıyor; kartın ilk taksiti 300 ve hiç ödenmemiş, doğrusu 300.
  Seyrek (iki kartlı müşteri, bir kartı aşan faturasız iade). v2.5.7'de var.
- NEDEN VE YERİ: `obligation-queue.mjs:1779-1787`. İade biten kartın borcunu arıyor; kart bittiği için bulamıyor, tutar sıradaki taksite, yani öbür karta gidiyor. Öbür kart zaten 200 küçülmüştü.
- ÇÖZÜM: iadenin karttan kestiği payın kendi kartının borcuna gitmeyen kısmı, sıradaki taksite değil kartların dışında kalan borca yazılır; iadenin zaten kapattığı borç bu paydan düşülür (`deneme.patch`, meet içindeki `room`). İkinci koşul şart: onsuz hâl S140 = A'yı tutan `c7b-tur3-kart-250`'yi kırıyor (denendi, `son4-yF.txt`).
  Rastgele denetimin tam bölünmüş 464 ikizinden 13'ünde sayı değişti: 8'inde bugün kartların toplamı borcu tutmuyordu, şimdi tutuyor; 5'i alacaklı müşteri, Kalan 0, yalnız döküm değişti.
  "Hayır" denirse parça yalnız eksik bölünmüş kartı olan müşteride çalıştırılır. O biçim son kodda ölçülmedi; parça hiç konmazsa bir müşteride (13/15) bugün tutan Kalan toplamı bozuluyor (`son3.txt`), ÖNERİLMEZ.
- AYNI KODU KULLANAN YOLLAR, NASIL BOZULUR?, DOSYALAR: İş 1 ile aynı. Ek: iade silinir / düzeltilir, üç kart, iade iki kartı da bitirir.
- TESTLER: tablo 28 kalıcı teste girer. "Yalnız İade ile sütununu sıfırlayan kod" Gecikmiş 300'de düşer.
- ÇELİŞKİ DENETİMİ: S-256-10 = A (iade kartı yalnız iade kadar küçültür) bunu istiyor. S162 = B / S166 = B (kartın sondan küçülmesi) değişmiyor: birinci kart yine sondan küçülüyor. S170 = B: başka KARTSIZ borç varken; bu örnekte yok.
- BOYUT VE RİSK: küçük, PARA ÇEKİRDEĞİ; İş 1 ile birlikte.
- SORU: Müşterinin 600'er liralık iki kartı var, hiç ödeme yok. 800 liralık mal geri geldi, 400 lira borcu kaldı. İkinci kart kapandı. Birinci kart bugün Kalan 200 yazıyor.
  A (ÖNERİ): birinci kart Kalan 400 yazsın, borçla aynı olsun; 20 Ocak'ta Gecikmiş 100 yerine 300 olur (vadesi geçmiş ilk taksit 300). Nedeni: aynı iade iki kez sayılıyor.
  B: yalnız eksik bölünmüş kartlarda düzelsin, tam bölünmüşler bugünkü gibi kalsın.
  C: Uç nokta, böyle kalsın. (Kod ajanına not: C'de eksik bölünmüş bir müşteride bugün tutan toplam bozulabilir; yukarıda 13/15.)
- SONUÇ: SORULUR.

### 1-K) Karttan alınan para o kartın taksitlerini aşınca iki kartta birden sayılıyor (yeni bulgu)
- BUGÜN: ortak örnekte ikinci kartın içinden + Tahsilat ile 500 alındı. Borç 700. Birinci kart 200 / Kalan 400, ikinci kart 500 / Kalan 100: kartlar toplamı 500, 200 TL iki yerde (tablo 14). 600 alınırsa birinci kart 300 / 300 yazar, oysa ona para verilmedi (tablo 34). Birinci kart tam bölünmüş olsa da aynı (27). Bazen olur: ikinci kart eksik bölünmüş olmalı.
- NEDEN VE YERİ: `obligation-queue.mjs:1512` artanı (`card-excess`) carinin sıradaki borcuna gönderiyor; `routes/plans.mjs:441` aynı parayı kartın kendi bölünmemiş kısmına da sayıyor.
- ÇÖZÜM (A): artan önce o kartın kendi borcuna (`wholeFrom`) gider, sonra sıradakine (`deneme-soru-A.patch`, 12 satır). Tabloda 14, 27, 29, 31–34 doğru. Rastgele denetim: İş 1'deki DENEME, BOZULAN 0 (`son9.txt`).
- AYNI KODU KULLANAN YOLLAR, DOSYALAR: İş 1 ile aynı (`obligation-queue.mjs`).
- NASIL BOZULUR?: karttan tahsilat silinir, düzeltilir · Fazlasını Avans Yaz · taksit sonradan eklenir · devirden önce / sonra · davalık pay.
- TESTLER: tablo 14, 27, 31–34 kalıcı teste girer. "Yalnız gösterimi düzelten kod" (B) Gecikmiş 300'de düşer.
- ÇELİŞKİ DENETİMİ: S169 = C (docs/2.5.0-IS-LISTESI.md:236) yalnız kartın kalanını AŞAN "Fazlasını Avans Yaz" içindir; burada para kartın kalanını aşmıyor. Kılavuz (docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html:293): "Tutar en eski açık taksite sayılır, fazlası sonrakine geçer." Tam bölünmüş kart bugün A gibi çalışıyor.
- BOYUT VE RİSK: küçük, PARA ÇEKİRDEĞİ, kapama sırasını değiştirir; İş 1 ile birlikte.
- SORU: Müşterinin 600'er liralık iki kartı var; her birinin 300'ü taksitli, kalanı taksitsiz. İkinci kartın içinden 500 lira aldınız, borç 700 kaldı. Bugün kartlarda toplam 500 borç görünüyor: 200 lira iki kartta birden sayılıyor.
  A (ÖNERİ): karttan alınan para o kartta kalsın. İkinci kart Kalan 100, birinci kart Kalan 600; 20 Ocak'ta Gecikmiş 300. Nedeni: kart tamamen taksitli olsaydı program bugün de böyle yapıyor.
  B: para sırası bugünkü gibi, yalnız yazı düzelsin. İkinci kart Kalan 300, birinci kart Kalan 400; Gecikmiş 100. İkinci karttan 500 alındığı hâlde kart 300 yazar.
  C: Uç nokta, böyle kalsın.
- SONUÇ: SORULUR.

### 2) Stoktan iade silinince bölünmemiş kısımdan kesilen pay vadeli yazılıyor
- BUGÜN: YENİDEN ÜRETİLEMEDİ, 2.5.7'de düzelmiş. Borç 900, kartın 300'ü taksitli, 700 iade yazılıp silindi: v2.5.6'da Gecikmiş 700, v2.5.7'de 300 (doğru). Yedi hâl (M1–M7: silme, taksitsiz kart, 100'e düzeltme, faturayla iade iptali, araya tahsilat, iki kart, sil–geri yükle–sil) v2.5.6'da 7 / 7 yanlış (`tablo-son-v256.txt`), v2.5.7'de 20 Ocak sayıları 7 / 7 doğru (`tablo-son-kopyab.txt`).
  M6'nın (iki kısmen kart) yalnız Mayıs Gecikmiş'i yanlış: 600, doğrusu 900; o İş 1'in kökü, İş 1 ile düzeliyor.
- NEDEN VE YERİ: düzeltme 361619393 commit'inde (28.12.2026): `server/routes/stock.mjs:442-453` (`undoReturnCuts`, `unplanned`) ve `server/lib/plans.mjs:230` (`unplannedCut`). Liste satırı (docs/devir/2.5.7-IS-LISTESI.md:263) o commit'ten önceki nottan taşınmış.
- ÇÖZÜM: kod değişmez.
- AYNI KODU KULLANAN YOLLAR: stok hareketi silme / düzeltme / geri yükleme, iade faturası iptali; dördü de M1–M7'de koşuldu.
- NASIL BOZULUR?: v2.5.6'da yapılmış iadenin 2.5.8'de silinmesi. Kesim kaydında taksit listesi yoksa `unplannedCut` 0 döner; bu hâl denenmedi.
- TESTLER: kalıcı test YOK (`kart-borc-iade-257`'nin stoktan iade hücreleri tam bölünmüş kart). M1–M7 yeni teste girer. "Kesileni hep son taksite yazan kod" M1'de (700 ≠ 300), "bölünmemiş kısmı hiç geri vermeyen kod" Toplam 900'de düşer.
- ÇELİŞKİ DENETİMİ: S238 = A (iade iptali aynı taksitlere geri yazar), ikiz ilkesi; aykırı yok.
- DOSYALAR: yalnız `test/kart-iki-kismen-258.test.mjs`.
- BOYUT VE RİSK: küçük, risksiz; İş 1'in ajanına.
- SONUÇ: ÇIKSIN (iş listesinden düşer; testi İş 1'e eklenir).

## Bu işlerin dışında görülen (düzeltilmedi)
- Borcu silinmiş kart, iade silinince geri büyüyor: Borç Yaz 600 + kart 600, stoktan iade 400, Borç Yaz silinir, iade silinir → bakiye 0, kart Toplam 400 / Kalan 400 (durumu kapalı). Yanında 300 kartsız borç varsa bakiye 300, kart 100 / 100. `borcsuz-kart.mjs`, `borcsuz-kart.txt`. Seyrek. Rastgele denetimde 101/31 ve 103/25 bu sınıftan; düzeltme bunu değiştirmiyor.
- Kart açılmadan önce alınmış para (BM-255-AVANS-SIRASI alanı): 15/37 (130, ikizi 0) ve 101/14'te (150, ikizi 130) Gecikmiş ikizden ayrılıyor; bugün de düzeltmede de aynı, kovalanmadı.

## Denenmeyen
Tam `npm test` · `test:kahin-cari` / `kahin-defter` · mutasyon · ekran · iki kişi aynı anda · büyük veride hız · yedekten geri yükleme · v2.5.5 / v2.5.6 ile devredilmiş dosya (yalnız v2.5.7 denendi).
