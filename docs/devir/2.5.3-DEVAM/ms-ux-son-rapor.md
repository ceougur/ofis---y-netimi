# 2.5.3 SON ADAY — Mali müşavir S + UI/UX incelemesi

Taban: t253-son-aday (c0f543b20). 21.12.2026 19:04–21:05 UTC. Kodu görmeyen inceleme; program yalnız ekrandan ve kullanıcıya açık API'den (kara kutu)
kullanıldı. Lisanslı SMMM görüşünün yerine geçmez.

## SONUÇ (3–5 cümle)
Kilitten sonraki iade ve taksit kararlarının (KS41 / KS42 / KS43, S-P1C-1) on örneğinin hepsi ekranda kararın sayısıyla AYNI; KDV mahsup çizelgem ekranla
birebir, mahsuptan sonra değişen ay devri dört alanlı Türkçe iletiyle durduruyor ve 'Ne Yapmalı' adımları ekrandan uygulanınca devir yapılıyor; uzman ilk kabul testi
(6.000 / 1.000 / 5.000, asıl vade) ve açılış = kapanış (67.961 = 67.961) tutuyor; 2.5.2 verisi güncellemede bakiyeleri ve raporları koruyor. İki ORTA bulgu var:
**ORTA-1** devirli dosyada şüpheliye alınmış faturalar Açık Faturalar raporundan ve 'Kapatılacak Fatura' kutusundan kayboluyor (2.5.2'den beri VAR; S-KD3-3 = a ile
çelişiyor); **ORTA-2** kılavuzun önerdiği gibi yıl sonuna kadar kilitlenip devredilmiş dosyada Devri Yenile oturumu hiçbir 2026 kaydını kabul etmiyor ve ret iletisinin
önerdiği kilit değişikliği oturumda yapılamıyor (çıkmaz; tek çıkış Devri Geri Al). UI/UX'te **ORTA-3** (karar ölçütünden: DEVİR NEDEN DURDU): iki sekmede ön izlemeden
sonra kayıt girilince program devri doğru biçimde durduruyor ama ekran nedeni göstermeden Ön Denetim'e dönüyor; geri kalanlar DÜŞÜK. Para / defter / KDV sayısı yanlışı
GÖRÜLMEDİ.

## MALİ MÜŞAVİR BULGULARI

### ORTA-1 — Devirli dosyada şüpheli alacağa alınmış faturalar 'Açık Faturalar ve Yaşlandırma'dan ve tahsilattaki 'Kapatılacak Fatura'dan kayboluyor
- Ekran: Raporlar → Tüm Raporlar → Açık Faturalar ve Yaşlandırma; cari kartı → + Tahsilat.
- Adımlar: veri D — Delta Ticaret'e 01.07.2026 3.600 ve 01.08.2026 2.400 satış faturası; 02.11.2026 Şüpheli Alacak 6.000 (EKRANDAN); kilit 31.12.2026; devir 05.01.2027
  'Borç ve Alacakları Aktar' (aynı sonuç 'Sadece Bakiyeyi Aktar'da). Saat 05.01.2027 10:15, devirsiz kopya aynı saatle.
- Beklenen ↔ görülen: devirli = devirsiz (S-KD3-3 = a) ↔ devirlide Delta'nın iki faturası listede YOK; Açık Alacak 7.400,00 ↔ devirsiz 13.400,00. Delta '+ Tahsilat'
  formunda 'Kapatılacak Fatura' kutusu hiç çıkmıyor (devirsizde iki fatura listeleniyor). İkinci veri (E-dv, 'Şüpheli Müşteri' 1.200): devirli Açık Alacak 200 ↔
  devirden önce 1.400. Cari Mizanı, Alacak Yaşlandırma, Şüpheli Alacaklar devirli = devirsiz (bakiye ve dilim doğru; asıl vadeler korunmuş).
- Önceden var mı: 2.5.2 kodunun kendi devrinde de aynı (v252 worktree, ham devir/edv252.json: Şüpheli Müşteri faturası listede yok) → ÖNCEDEN VAR.
- Dayanak: kararlar S-KD3-3 = a (Açık Faturalar devirli = devirsiz); kural kitabı 128 Şüpheli Ticari Alacaklar (fatura alacağı şüpheliye alınsa da tahsil edilene ya
  da değersiz sayılana kadar açık kalır).
- Etki: para / defter sayısı doğru; ama yeni yılda şüpheli alacağın hangi faturadan geldiği ve tahsilatın hangi faturayı kapatacağı görünmüyor — fatura bazlı izleme
  (ve tahsilatta fatura kapama) devirle kopuyor. Kararın ekranda uygulanmaması → ORTA.
- En küçük öneri: devir açılışında şüpheliye alınmış faturalar da 'arşiv faturası' olarak Açık Faturalar'a ve 'Kapatılacak Fatura' seçeneğine girsin (Beta'daki
  normal fatura gibi: 'Arşiv 2026 · FIS… · Kalan').
- Kanıt: devir/r-devirli.json, r-devirsiz.json, devirli-devirsiz-fark.txt, edv.json, edv252.json; ekran/d-delta-devirli-*.png, d-delta-devirsiz-*.png.

### ORTA-2 — Kilitli devredilmiş yılda Devri Yenile çıkmazı (ayrıntı bölüm (6))
Özet: kılavuzun 'Devirden önce geçen yıla Dönem Kilidi koyun' önerisiyle 31.12.2026'ya kilitlenip devredilen dosyada Devri Yenile oturumu açılıyor ama 30.12.2026
tarihli her kayıt 'kilitli dönem' diye reddediliyor; iletinin 'Dönem Kilidi'ni 29.12.2026'ya alın' önerisi oturumda 403 / 'Şirket Bakımda' ile yapılamıyor. Kontrol
deneyinde (kilit 30.11) aynı kayıt kabul edildi ve Bitir → yeniden açılış Zeta açılışını −1.100 → −1.200 doğru güncelledi. Devir ön denetimi de 'Geç gelen Aralık
belgesi devirden sonra yalnız Devri Yenile ile girilebilir' diyor. Para bozulmuyor; tek çıkış Devri Geri Al (çalışıyor, bölüm 6). Kanıt: ekran/yn*.png, betik/yn*.mjs.

### Mali müşavir — DÜŞÜK / GÖRÜŞ (BİLİNEN SINIR + 2.5.4)
- 360 adı ekranda yer yer 'Ödenecek Vergi ve Fonlar (Tevkifat, Stopaj)' (Devir Raporu), KDV penceresinde 'Ödenecek Vergi ve Fonlar'; hizmet satışı '600 Yurt İçi
  Satışlar (Stok)' — S-MMI-3 = A (Tek Düzen adı, 2.5.4) ile aynı konu.
- Banka Masrafı alt türleri 'EFT (770) … POS Komisyonu (653)' — S-MMI-4 = A ve MM-İ (b) ile aynı konu (GÖRÜŞ).
- Devir Raporu Kapanış bölümünde 'Fark' sütunu kapanış tutarını gösteriyor (600 −26.333,33; 590 11.333,33) — sözcük sorun izlenimi veriyor (DÜŞÜK).
- Alıştan iadede KDV 391'e yazılıyor (kural kitabı F-08 ile uyumlu; yaygın uygulamada 191'i azaltan kayıt da görülür) — GÖRÜŞ, bulgu değil.
- Cari Listesi: bakiyesi 0 olan 'Ahmet Yılmaz' (No 3) Borç / Alacak devirli 0 / 0 ↔ devirsiz 5.500 / 5.500 ('Borç ve Alacakları Aktar' seçiliyken). S-P4B-1 'fark
  yalnız Sadece Bakiye'de' diyor; bakiyesi kapanmış cari devre girmediği için burada da fark var — bakiye doğru, DÜŞÜK (S-P4B-1 kapsamının dar yazılması).

## UI/UX BULGULARI

### ORTA-3 — Ön izlemeden sonra kayıt girilince devir durduruluyor ama ekran nedeni göstermiyor (DEVİR NEDEN DURDU)
- Ekran: Yönetim → Yıl Sonu Devri (sihirbaz), iki sekme.
- Adımlar (veri D, saat 05.01.2027 11:40 ve 11:50; betik ts1.mjs / ts2.mjs): sekme A sihirbazı Onay adımına getirir; sekme B Dönem Kilidi'ni 30.11.2026'ya alır,
  Zeta'ya 30.12.2026 Alacak Yaz 100 (ikinci denemede 50) girer, kilidi 31.12.2026'ya geri koyar; sekme A şirket kodunu yazıp Devri Başlat.
- Beklenen ↔ görülen: devir durmalı ve neden dört alanla yazılmalı ↔ sunucu doğru biçimde 409 'Ön İzlemeden Sonra Kayıt Girildi' (Ne Oldu / Yapılacaklar tam Türkçe,
  'Verileriniz değişmedi') döndürüyor, ancak ekran 0,7 sn içinde sessizce Ön Denetim'e dönüp yeni ön izleme başlatıyor; 0,7 / 1,5 / 3 / 15 sn'lik görüntülerde bu
  ileti YOK. Kullanıcı neden yeniden başladığını göremiyor.
- Dayanak: DEVİR NEDEN DURDU ürün kuralı (kullanıcı 27.11.2026: 'devri durduran HER neden … kullanıcıya açık Türkçe cümleyle yazılır').
- Etki: veri / para yok (devir eski sayılarla YAPILMADI ✓); kararın ekranda uygulanmaması ölçütüyle ORTA, etkisi küçük.
- En küçük öneri: Ön Denetim adımının üstünde sunucunun döndürdüğü 'Ön İzlemeden Sonra Kayıt Girildi' kartını göster.
- Kanıt: ekran/ts1-sonuc.png, ts2-700.png, ts2-1500.png, ts2-3000.png.

### UI/UX — DÜŞÜK (BİLİNEN SINIR + 2.5.4)
1. Taksit '+ Tahsilat' formu 'sıradaki 1. taksit (iade / değersiz ile kapalı görünüyor)' derken 'Hangi Taksite' listesi aynı taksidi 'kalan ₺300' gösteriyor (veri C).
2. Kapsayan kartta iadenin kapattığı taksit durum sütununda 'Ödendi' yazıyor (iade tahsilat değil).
3. Yevmiye 'İşlem' sütununda cümle düzeninde adlar ('Satıştan iade faturası', 'Banka fişi', 'Kasa açılışı', 'Cari (devir açılışı)'), raporda 'Devir · KDV açılışı' —
   yazım düzeni (UX-10 'evrak' Ocak raporlarında artık görünmüyor ✓).
4. Fatura listesinde kendi kartlı faturada 'Açık ₺300', kapsayan kartlıda '—' (veri C).
5. Kapalı kartta 'TAKSİT PLANI 2 taksit · 20.01.2027 – 20.01.2027' (aralık tek gün).
6. Devir ön denetiminin KDV iletisinin 4. adımı 'Ön İzleme'yi yeniden başlatın' diyor; düğmenin adı 'Yeniden Denetle'.
7. Devir Onay adımında 'Onaylamak İçin Şirket Kodu' kutusu '001' ile dolu geliyor (bilinçli yazdırma amacı zayıf).
8. Devir Raporu PDF'inin üst bilgi kutularında metin kesiliyor ('Borç ve Alacaklar…', '590 / 591 vergi ön…').
9. Beta 'Kapatılacak Fatura' seçeneği 'Kalan ₺6.000,00' yazıyor, o anki açık 5.000 (02.01 bağsız tahsilat düşülmemiş; iki dosyada sonuç aynı, para farkı yok).
10. Banka sayfası, atanmamış eski hareket varken her açılışta Kurulum Sihirbazı'nı 1. adımdan açıyor (çift hesap riski; veri değişmiyor).
11. Diğer Gider ipucu cümlesinin sonunda nokta yok.
12. Devri Geri Al sonrası yeniden açılışta 'Devir geri alındı' sonuç bildirimi yok (kart 'sonucu kontrol edin' diyor).
13. 390 px: sayfa artık yana kaymıyor (scrollWidth 390 = 390 ✓, UX-1'in ilk yarısı düzelmiş); Durum tablosu kart içinde yana kayıyor (489 / 320 px) — 'İşlemler'
    sütunu (Devri Yenile, Devir Raporu) ilk bakışta görünmüyor; Devir Raporu 390 px'te ~7.000 px uzunluğunda (UX-1'in ikinci yarısı sürüyor). Kanıt ekran/ui1-*.png.
14. Cari Mizanı 2026 süzgeci devirli çalışma yılında tek garip satır (Epsilon 0) gösteriyor.
15. UX-11 (bilinen): KDV Mahsup penceresinde dönem seçicisi komşu düğmelerden küçük (DERS 57 tablosu).

## KULLANICIYA SORULMALI
- ORTA-2 (devir akışı; para / kapama kuralı değil): kilitli devredilmiş yılda Devri Yenile nasıl çalışsın?
  A (ÖNERİ): düzeltme oturumunda arşivin Dönem Kilidi oturumun KOPYASINDA değiştirilebilsin (Bitir'de yeni yılın kilidi devir gününde kalır); ret iletisi oturumda
  uygulanabilir yolu yazsın. B: oturum açılırken arşivin kilidi kopyada kendiliğinden kaldırılsın, açılış kartı 'oturumda 31.12.2026 ve öncesi düzeltilebilir' desin
  (kilitten önceki dönemler de açılır — beyanname verilmiş aylar için risk). C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — kılavuz 'kilitli yılda
  Devri Yenile için önce Devri Geri Al' diye düzeltilir. Sayılar: kontrol deneyinde (kilit 30.11) Devri Yenile Zeta açılışını −1.100 → −1.200 doğru güncelledi; 31.12
  kilitte aynı 100 TL kayıt girilemiyor. Yaygın programlarda nasıl: belgesini okumadım — dayanak yazılmadı.
- ORTA-1 için yeni kural sorusu yok (S-KD3-3 = a kararı var); düzeltme zamanı (2.5.3 / 2.5.4) kullanıcıda — ÖNCEDEN VAR olduğu için.

---
# AYRINTI (bölüm bölüm)

## KOŞU DÜZENİ
- Bütün koşular bitti (sunucular kapatıldı). Kanıt: docs/devir/2.5.3-DEVAM/ms-ux-son-kanit/ (ekran/, betik/, devir/, v252/).

## (1) KİLİTTEN SONRAKİ İADE VE TAKSİT — ara sonuç (19:31 UTC)

Veri B (şirket 001, sıfırdan, sunucu saati 20.01.2027 10:00 +03): yedi müşteri, faturalar 3 × 250 + %20 KDV = 900 TL (ya da 2 × 250 → 600), API ile girildi;
Dönem Kilidi 31.12.2026 EKRANDAN (Yönetim → Sistem); kilitten sonra iadeler 10.01.2027; sınır / avans adımları EKRANDAN (insan hızında yazım, Tab, düğme).
Betikler: ms-ux-son-kanit/betik/ (s1–s3 veri, u2 karttan tahsilat formu, u5 Kartı Kapat, kart.mjs kart okuma).

### KARAR ÖRNEKLERİ TABLOSU (bölüm 1)

| Karar | Örnek (benim verim) | Kararın sayısı | Ekranın sayısı | Aynı mı |
|---|---|---|---|---|
| KS41-1 = B | Kaya Mobilya: F 900 taksitli (15.12 / 15.01 / 15.02), 10.12 Borç Yaz 200, 15.12 karttan 300, kilit 31.12, 10.01 tam iade | bakiye −100; aşan kısım avans, iade belgesinde açık 0 | bakiye −100 (Alacaklı 100); İAD açık 0 / kapanan 900; kart 900 / Tahsil 300 / İade 600 / Kalan 0 | EVET |
| KS41-2 = B | Demir Yapı: F 900 açık + kapsayan Mevcut Borç kartı 900 (15.01 / 15.02 / 15.03), kilit, 10.01 iade 300, 20.01 karttan 700 | kart 900 / Kalan 600; 700 'Kalanı Aşan Tutar' reddi; bakiye 600 | kart Toplam 900 / İade ile Kapanan 300 / Kalan 600; 700 → 'Kalanı Aşan Tutar' penceresi ('görünen Kalan'ı 600,00 TL … fazlası 100,00 TL; yeni tahsilat yazılmaz'); bakiye 600 | EVET |
| KS42-2 = A + KS43-1 = A | Demir Yapı, aynı 700 → Fazlasını Avans Yaz | fazla 100 avans; iade belgesinde açık 0; bakiye −100; Tahsil Edilen 700 | Tahsil Edilen 700; Kalan 0; bakiye −100; İAD açık 0 | EVET |
| KS41-3 = A | Çelik Gıda (kilitsiz, 2027 faturası): F 900 taksitli, 06.01 karttan 300, Borç Yaz 1.000, 10.01 tam iade | kart 300 / 300 / 0; bakiye 700 | kart Toplam 300 / Tahsil 300 / Kalan 0; bakiye 700 | EVET |
| KS41-4 = A | Koç Ltd (kilitsiz): F 600 taksitli 2 × 300, karttan 700 + Fazlasını Avans Yaz | kalan kadarı kartı kapatır, artanı avans | kart 600 kapandı, 'Kalan · fazla ₺100,00', Tahsil 700, bakiye −100 | EVET |
| KS41-5 = A | Yıldız Otomotiv: Kartı Kapat → karta tahsilat | kapalı karta girilemez | ekranda + Tahsilat yok; API 409 'Bu taksit kartı kapatıldı (Kartı Kapat); kapalı karta tahsilat girilmez …' | EVET |
| KS42-1 = A | Arslan Tekstil: F 900 açık + kapsayan kart 900 (01.02 / 01.03 / 01.04), kilit, 05.01 kart seçilmeden 100, 10.01 iade 300, 20.01 karttan 550 | görünen Kalan 500; 550 RET; bakiye 500 | Kalan 500; 550 → 'Kalanı Aşan Tutar' (görünen Kalan 500, fazlası 50); bakiye 500 | EVET |
| KS42-3 = A | Yıldız Otomotiv: Kartı Kapat → Yeniden Aç → 300 | normal sınırla KABUL | 200 OK, kart Kalan 300 | EVET |
| KS42-4 = A | Şahin İnşaat: F 900 taksitli, kilit, 05.01 kart seçilmeden 300, 10.01 tam iade, sonra Kilidi Kaldır | kart iade kaydına göre küçülür: Toplam 0, 300 avans, bakiye −300 | kilit kaldırılınca kart Toplam 0; bakiye −300 (kilitliyken kart 900 / İade 900) | EVET |
| S-P1C-1 = B | kilit yeniden 31.12'ye konunca | kart ilk kilitteki hâline döner | Kaya 300 → 900 / İade 600; Demir 600 → 900; Şahin 0 → 900 / İade 900; bakiyeler AYNI | EVET |

Sessiz para hareketi: kilidi kaldırma ve yeniden koyma öncesi / sonrası yedi carinin bakiyesi birebir aynı (−100, −100, 700, 300, 300, −300, −100).
Yevmiye (10.01.2027, iade fişleri): 610 B 750 / 191 B 150 / 120 A 900 (kısmi: 250 / 50 / 300) — kural kitabı F-07 ile aynı, iade kendi gününde (kilitli döneme
yazılmıyor). Cari Mizanı 2027: devir 3.500 + borç 3.100 − alacak 5.900 = 700 = bakiyeler toplamı.


## (2) KDV VE DEVİR ÖN DENETİMİ — ara sonuç (19:50 UTC)

Veri D (yeni klasör, sunucu saati 05.01.2027 10:00 +03): 8 cari (iki 'Ahmet Yılmaz' dahil), banka hesabı (Kurulum Sihirbazı EKRANDAN: açılış 01.01.2026 50.000),
KDV %20 / %10 / %1 satış ve alış, taksitli satış (%1), POS tahsilatı 28.12.2026 (bankaya geçmemiş), şüpheli alacak (iki faturaya düşen 6.000, EKRANDAN),
alıştan iade 28.12.2026 (Aralık mahsubundan SONRA), uzman testi verisi (Beta Yapı). Betikler ms-ux-son-kanit/betik/d0–d3, sup, kdv1–3, dv1–dv5.

Kendi KDV çizelgem (önce yazıldı) ↔ ekran 'Sırayla Mahsup Et' onay tablosu — BİREBİR AYNI:

| Ay | 391 | 191 | Kullanılan devreden | Sonuç (benim) | Sonuç (ekran) |
|---|---|---|---|---|---|
| Mart 2026 | 500,00 | 2.000,00 | 0 | Devreden 1.500,00 | Devreden 1.500,00 |
| Haziran | 400,00 | 0 | 1.500,00 | Devreden 1.100,00 | aynı |
| Temmuz | 600,00 | 0 | 1.100,00 | Devreden 500,00 | aynı |
| Ağustos | 400,00 | 0 | 500,00 | Devreden 100,00 | aynı |
| Eylül | 60,00 | 0 | 100,00 | Devreden 40,00 | aynı |
| Kasım | 0 | 100,00 | 40,00 | Devreden 140,00 | aynı |
| Aralık | 1.666,67 | 1.000,00 | 140,00 | Ödenecek 526,67 | Ödenecek 526,67 |

Mahsuptan sonra 28.12 alıştan iade (net 1.000, KDV 200; kural kitabı F-08: 391 A) → KDV Mahsup Fişi listesinde Aralık 'Mahsuptan Sonra Değişti' + Geri Al
(B 241 düzelmiş görünüyor). Devir Ön Denetimi DURDU, tek neden, DÖRT ALAN TAM:
- Ne Oldu: 'Aralık 2026 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: Hesaplanan KDV 1.666,67 TL iken 1.866,67 TL oldu (200,00 TL arttı).'
- Neden Duruyor: 'Devredilen yılın ayları yeni yıl dosyasında kapalıdır; mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz … Verileriniz değişmedi.'
- Ne Yapmalı: (1) kilit 30.11.2026'ya geri al, (2) KDV Mahsup Fişi listesinde Aralık Geri Al, (3) Aralık'ı yeniden mahsup et, (4) Yıl Sonu Devri'ne dön.
- Nereye: 'Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur' (UX-8 düzelmiş: Tüm Raporlar basamağı ve raporun tam adı var).
ADIMLAR EKRANDAN UYGULANDI: kilit 30.11 (EKRANDAN) → Geri Al (onay penceresi 'Mahsubu Geri Al') → Aralık yeniden: 391 1.866,67 / 191 1.000,00 / 190 140,00 /
360 726,67 (benim: 1.866,67 − 1.000 − 140 = 726,67 ✓) → kilit 31.12 → Yeniden Denetle: 'Devri durduran neden yok'. Kanıt: ekran/dv2-0.png, kdv-geri-dlg.png, kdv-yeni-sonra.png, dv3-0.png.
Not (DÜŞÜK): 4. adım 'Ön İzleme'yi yeniden başlatın' diyor; ekrandaki düğme 'Yeniden Denetle' (kılavuz da 'Yeniden Denetle' diyor).
Not (GÖRÜŞ): alıştan iadede KDV'nin 391'e (Hesaplanan) yazılması kural kitabı F-08 ile uyumlu; yaygın uygulamada 191'i azaltan kayıt da görülür — karar değil, bulgu değil.
DENENMEYEN (bu bölümde): mahsuptan sonra 191 AZALIŞI (kalemsiz iade KB2-4 999,99 → 833,33 + 166,66 dahil) — ekranda 'kalemsiz iade' yolunu bulamadım
(iade penceresi asıl faturanın satırlarından açılıyor); Ocak mahsubu (devirden önce); iki yıl önceki azalış; Devri Yenile'de Bitir durması (B 244).

## (3) BİR YIL + DEVİR — ara sonuç (19:55 UTC)

Devirden önce sunucu kapalıyken `cp -a veri/D veri/D-devirsiz` (ve D-bakiye). Yıl Sonu Devri EKRANDAN: Başlangıç (31.12.2026) → Ön Denetim (0 neden, 2 uyarı) →
Seçenekler (Borç ve Alacakları Aktar) → Ön İzleme (PDF + Excel indirildi) → Onay (şirket kodu kutusu '001' ile DOLU geliyor) → Devri Başlat → 'Devir Tamamlandı'
→ program kapatılıp açıldı (ekran 'bu kurulumda program kendiliğinden yeniden başlayamıyor' dedi).

UZMAN İLK KABUL TESTİ (AYNEN): Beta Yapı — 10.12.2026 fatura 10.000,00 (8.333,33 + %20), 20.12 tahsilat 4.000, 02.01.2027 banka tahsilatı 1.000, devir 05.01.2027.
Cari Mizanı Ocak 2027: Devir 6.000,00 / Alacak 1.000,00 / Bakiye 5.000,00 ✓; Açık Faturalar: Vade 10.12.2026 (asıl), Kalan 5.000,00, 26 gün ✓; Alacak Yaşlandırma
1–30 Gün 5.000,00 ✓ (devirsizle aynı). Cari Ekstre devirlide 'Devir — Borç Toplamı 4.000 / Alacak Toplamı 4.000 / Devir: FIS…006 6.000' + Ocak 1.000 → 5.000 B (UX-5 bilinen etiket).

AÇILIŞ = KAPANIŞ TABLOSU (benim çizelgem ↔ Devir Raporu Hesaplar bölümü; ekran = PDF = Excel aynı sayılar):

| Hesap | Benim kapanışım 31.12.2026 | Devir Raporu arşiv | Yeni yıl açılış | 
|---|---|---|---|
| 100 Kasa | 5.500 + 2.020 + 4.000 = 11.520,00 | 11.520,00 | 11.520,00 |
| 102.01 Banka | 50.000 − 12.000 + 1 = 38.001,00 | 38.001,00 | 38.001,00 |
| 108 POS (bankaya geçmemiş) | 2.020,00 | 2.020,00 | 2.020,00 |
| 120 Ahmet Yılmaz (No 4) / Beta / Epsilon / Deneme | 2.400 / 6.000 / 2.020 / −1 | aynı | aynı |
| 120 Ahmet Yılmaz (No 3) | 0 (açılmaz) | yok | yok |
| 128 Delta (şüpheli) | 6.000,00 | 6.000,00 | 6.000,00 |
| 320 Gama / Zeta | −4.800 / −1.100 | aynı | aynı |
| 360 Ödenecek KDV | −726,67 | −726,67 | −726,67 |
| 190 / 191 / 391 | 0 / 0 / 0 | listede yok (0) | — |
| 519 | −50.000,00 | −50.000,00 | −50.000,00 |
| 590 Dönem Net Kârı | satış 26.333,33 − gider 15.000 = 11.333,33 (A) | −11.333,33 | −11.333,33 |
| TOPLAM borç = alacak | 67.961,00 = 67.961,00 | 67.961,00 = 67.961,00 | aynı |

Gelir tablosu hesapları (600 −26.333,33, 770 15.000) Kapanış bölümünde 590'a kapanmış ✓ (dönem kârı 590'da kalıyor — kılavuz: 570'e aktarım mali müşavirin işi).

DEVİRLİ = DEVİRSİZ TABLOSU (aynı saat 05.01.2027 10:15, aynı istek; ham: devir/r-devirli.json, r-devirsiz.json, devirli-devirsiz-fark.txt):

| Rapor (Ocak 2027) | Sonuç |
|---|---|
| Cari Mizanı | AYNI (satırlar, TOPLAM, özet) |
| Alacak Yaşlandırma | AYNI (UX-7 düzelmiş: şüpheli 'Faturasız Alacak' sütununda değil) |
| Şüpheli Alacaklar / Taksit Kartları / Geciken Taksitler / Kasa Hareketleri / KDV Özeti Ocak | AYNI |
| Açık Faturalar ve Yaşlandırma | FARKLI — devirlide Delta'nın şüpheliye alınmış iki faturası (3.600 + 2.400) YOK; Açık Alacak 7.400,00 ↔ devirsiz 13.400,00 → BULGU ORTA-1 |
| Cari Listesi ve Bakiyeler | FARKLI — bakiyesi 0 olan 'Ahmet Yılmaz' (No 3) Borç / Alacak devirli 0 / 0 ↔ devirsiz 5.500 / 5.500 ('Borç ve Alacakları Aktar' seçiliyken); bakiye aynı → DÜŞÜK |
| Hesap Planı Mizanı | açılış fişi Ocak'ın Borç / Alacak sütununda (devirsizde Devir sütunu); bakiyeler aynı; 600 / 770 devirsizde açık (kapanış yok) — beklenen fark |
| Banka Bakiye | açılış devirlide 'Açılış ve Devir Düzeltmesi' sütununda, devirsizde 'Dönem Başı'; dönem sonu aynı (39.001) |
| Cari Ekstre (Beta) | devirli açılış satırlarıyla, devirsiz 'Dönem başı bakiye 6.000'; son bakiye aynı 5.000 |
| Yevmiye | devirlide 13 maddelik açılış (beklenen) |

### (3) ek gözlemler — devir sonrası (20:00 UTC)
- ORTA-1'in ikinci yüzü: devirli dosyada Delta'ya '+ Tahsilat' formunda 'Kapatılacak Fatura' kutusu HİÇ yok (devirsizde iki fatura listeleniyor; Beta'da
  devirli kutu 'Arşiv 2026 · FIS…006 · Kalan ₺6.000,00' gösteriyor). Delta kartında Faturalar '0 — Bu carinin faturası yok', hareketler 'Devir: Şüpheli Alacak
  (Kayıt 02.11.2026 · Kalem 01.07.2026) · Vade 01.07.2026' (asıl vadeler korunmuş; yaşlandırma doğru). Kanıt: ekran/d-delta-devirli-*.png, d-delta-devirsiz-*.png.
- Beta devirli 'Kapatılacak Fatura' seçeneği 'Kalan ₺6.000,00' yazıyor; o anki açık 5.000 (02.01 bağsız 1.000 düşülmemiş; devirsizde 'açık ₺5.000,00').
  Her iki dosyada 6.000 tahsilat aynı sonucu verdi (cari 1.000 alacaklı) → para farkı yok, yalnız seçenek metni → DÜŞÜK.
- 'Sadece Bakiyeyi Aktar' (ayrı kopya D-bakiye): Cari Mizanı, Alacak Yaşlandırma, Şüpheli, Taksit, KDV Ocak devirsizle AYNI; Cari Listesi Borç / Alacak farkı
  S-P4B-1 = A ile beklenen; Açık Faturalar'da Delta eksikliği burada da var (ORTA-1).
- Muhasebe rolü: Yönetim paneli 'Bu sayfa yöneticiler içindir' (devir işlemi yok; ön izleme isteği 403 'Bu işlem için yetkiniz yok.'); şirket seçicide
  '001 · Şirket 1 · 2026 (Arşiv)' → arşiv şeridinde 'Devir Raporu - PDF' İNDİ (200, PDF; 'Hazırlayan: Mehmet Muhasebe'). Personel: aynı ret.
  Arşiv görünümünde gecikme hatırlatma bandı YOK (UX-12 düzelmiş). Kanıt: ekran/d-rol-*.png, devir/devir-raporu-muhasebe.pdf.
- Devir Tamamlandı ekranı: 'Devir öncesi yedek: 21.12.2026 22:47 — Devir Öncesi Yedek (2026)' (UX-2 düzelmiş; tarih gerçek saatten — test ortamı sahte saati).
  Aynı ekranda 'Devir Anı 05.01.2027 10:06' ↔ rapor içinde 'Ön İzlemenin Hazırlandığı An 05.01.2027 saat 07:06', PDF başlığı 'Oluşturma: … 07:21':
  sunucu saat dilimi UTC olan test ortamında iki saat — UX-4 sınıfı, gerçek kurulumda DOĞRULANMADI (ders 14).
- Onay adımında 'Onaylamak İçin Şirket Kodu' kutusu '001' ile DOLU geliyor (bilinçli onay için yazdırma amacı zayıflıyor) → DÜŞÜK / GÖRÜŞ.
- PDF'in üst bilgi kutularında metin kesiliyor ('Borç ve Alacaklar…', '590 / 591 vergi ön…') → DÜŞÜK. İç tablo adı / İngilizce / ISO tarih: PDF ve Excel'de YOK.
- 360'ın adı 'Ödenecek Vergi ve Fonlar (Tevkifat, Stopaj)' — içinde Ödenecek KDV duruyor; hizmet satışı '600 Yurt İçi Satışlar (Stok)' adıyla → GÖRÜŞ / DÜŞÜK (ad).
- Kapanış bölümünde 'Fark' sütunu 600 için −26.333,33, 590 için 11.333,33 gösteriyor (kapanışın kendisi; hata değil ama 'Fark' sözcüğü sorun izlenimi veriyor) → DÜŞÜK.

## (4) 2.5.2 VERİSİ — sonuç (20:00 UTC)

v2.5.2 (bad65977a) ayrı worktree'de çalıştırıldı (veri E, saat 20.01.2027): Kapsayan Müşteri (açık fatura 900 + kapsayan Mevcut Borç kartı), Kendi Kart Müşteri
(taksitli 900), Kart Seçilmeden Müşteri (taksitli 900 + 20.12 kart seçilmeden 300), POS Müşterisi (600 fatura, 15.12 POS 400), Şüpheli Müşteri (1.200, şüpheli),
Kasım Tedarikçi (alış 2.400); KDV Sırayla Mahsup (Kasım devreden 400, Aralık ödenecek 350 — benim hesabım 750 − 400 = 350 ✓); kilit 31.12; 10.01.2027
kısmi iade (300) Kapsayan ve Kendi Kart'a, tam iade Kart Seçilmeden'e; 15.01 karttan 300 Kapsayan ve Kendi Kart'a. Sunucu kapalıyken kopya → son aday koduyla
açıldı (göç 68 uygulandı, günlükte Türkçe). İkisi de 05.03.2027 saatiyle okundu (ham: v252/e-252.json, e-son.json).

2.5.2 VERİSİ TABLOSU

| Ölçü | 2.5.2 | Son aday (güncellenmiş) | Değerlendirme |
|---|---|---|---|
| Cari bakiyeleri (6 cari) | 300 / 300 / −300 / 200 / 1.200 / −2.400 | AYNI | ✓ |
| Cari Mizanı 2026 ve 2027, Hesap Planı Mizanı 2026 ve 2027, KDV Özeti 2026, Alacak Yaşlandırma, Geciken Taksitler, Şüpheli | — | AYNI (satır, TOPLAM, özet) | ✓ |
| Kendi Kart: taksitler | 01.02 öd 300 · 01.03 öd 300 · 01.04 kalan 300; Ödenen 600 | 01.02 İADE 300 · 01.03 öd 300 · 01.04 kalan 300; Ödenen 300 | F-5 = A (iade kestiği taksitte), 'iade tahsilat sayılmaz' ✓ |
| Kart Seçilmeden: taksitler | üçü 'ödendi' (Ödenen 900) | 01.02 öd 300 (cari tahsilatı) · 01.03 / 01.04 İADE; Ödenen 300, Tamamlandı | KS42-4 = A (kilitli) ✓ |
| Kapsayan: taksitler | Toplam 600: 01.02 öd 300 · 01.04 kalan 300 (01.03 iadeyle kesilmiş) | AYNI (Toplam 600) | BİLİNEN SINIR P1F-KAPSAYAN-KARTSIZ (S-DKP1G-1 = C) ✓ — not: aynı işlem 2.5.3'te sıfırdan girilince kart 'Toplam 900 / İade ile Kapanan 300' gösteriliyor; güncellenen dosyada 'Toplam 600' (kalan aynı 300) |
| Taksit Kartları raporu | Ödenen 900 | Ödenen 600 | 2.5.3'ün 'iade tahsilat sayılmaz' kuralı ✓ |
| Açık Faturalar | Kart Seçilmeden'in iade belgesi açık 300 (Açık Borç 2.700) | iade belgesi listede yok (Açık Borç 2.400) | KS41-1 = B (aşan kısım avans, iade belgesinde açık 0) ✓; cari bakiye aynı |
| Cari kartı Gecikmiş (Kendi Kart, 05.03) | — | ₺0,00 (ekran) | ✓ |

DENENMEYEN (4): 2.5.2 ile devir yapılmış dosya — kullanıcı kararı BM-253-SORU-11 ('2.5.2 ile devir yapan yok'), S-P2D-2 = C; zaman önceliği. Banka hesabı / POS'un
bankaya geçişi 2.5.2'de kurulmadı (POS 'Hesabı Atanmamış' olarak kaldı).

## (5) BANKA '+ DİĞER İŞLEM' → DİĞER GİDER, '+ PLANLI İŞLEM', KILAVUZ — sonuç (20:10 UTC)

Veri D (devirli çalışma yılı, saat 05.01.2027). EKRANDAN (betik bd0–bd3, bp1; ekran bd*.png, bp1-form.png):
- '+ Diğer İşlem' → tür 'Diğer Gider': 'Gider Hesabı' seçicisi 653 / 656 / 659 / 770 / 780; varsayılan **659** ✓; ipucu 'Kira, elektrik gibi genel giderlerde 770 seçin' ✓
  (cümle sonunda nokta yok — DÜŞÜK, yazım).
- 04.01.2027 1.500,00 'Ocak kirası' 659 ile kaydedildi (BNK-2027-000006). 'Düzelt' → hesap 770: 'İşlemi Düzelt … tek işlemde' açıklamasıyla ters kayıt
  (000007) + yeni kayıt (000008).
- Hesap Planı Mizanı Ocak 2027: 659 Borç 1.500 / Alacak 1.500 = 0; 770 Borç 1.500; 102.01 bakiye 37.501,00 (38.001 + 1.000 Beta − 1.500 = 37.501 ✓).
  Yevmiye: 6 satır (659 B / 102 A; 102 B / 659 A; 770 B / 102 A) ✓. Banka Hareket raporu üç satır, bakiye aynı ✓.
- '+ Planlı İşlem' → 'Diğer Gider': aynı hesap seçicisi + 659 varsayılan + aynı ipucu ✓ ('Gerçekleştir' penceresi DENENMEDİ).
- 'Banka Masrafı' türünde alt türler 'EFT (770) … POS Komisyonu (653)' — GÖRÜŞ: komisyon / masrafın 653 ya da 780'e mi, 770'e mi gideceği işletmeye göre değişir;
  S-MMI-4 (2.5.4'e bırakılan) ile aynı konu, bulgu değil.
- Kılavuz 'Faturasız gider ödemesi' bölümündeki adlar (+ Diğer İşlem → Diğer Gider, + Planlı İşlem, Hizmet ve Gider Alışı, Alacak Yaz, − Ödeme) ekrandaki
  düğme ve seçeneklerle birebir ✓.
- DÜŞÜK (UX): Banka sayfası, atanmamış eski hareket (bankaya geçmemiş POS) varken her açılışta Kurulum Sihirbazı'nı 1. adımdan yeniden açıyor; 'Bu Adımı Atla'
  bir önizleme isteği atıyor, veri değişmiyor (D-sihirbaz kopyasında denendi: hesap / hareket sayısı aynı). Her açılışta 'yeni hesap aç' adımını görmek çift
  banka hesabı açma riskini artırır (kanıt ekran/sz-adim0..2.png).

## (6) DEVRİ YENİLE / DEVRİ GERİ AL — sonuç (20:30 UTC)

### ORTA-2 — Kilitli devredilmiş yılda Devri Yenile hiçbir 2026 kaydını düzeltemiyor; iletinin önerdiği yol oturumda yapılamıyor (ÇIKMAZ)
- Veri D: kılavuzun 'Devirden önce … geçen yıla Dönem Kilidi koyun' cümlesine uyularak (KDV adımlarından sonra) Dönem Kilidi 31.12.2026; devir
  05.01.2027 'Devir Tamamlandı'.
- Yıl Sonu Devri → Devri Yenile → uyarı kutusu + Gerekçe → 'Düzeltme Oturumunu Aç' (oturum açıldı: '05.01.2027 12:35'e kadar', 'Devri Yenile öncesi yedek …').
  'Düzeltme Oturumuna Git' → EKRANDAN Zeta Kırtasiye → Alacak Yaz 100,00, 30.12.2026 → RED: 'Hareket 30.12.2026 tarihli; 31.12.2026 ve öncesi kapatılmış
  (kilitli) dönemdir … yönetici dönem kilidini açmalı: Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 29.12.2026 yazıp Kilitle'yi seçmeli … Gidilecek yer:
  Yönetim › Sistem › Dönem Kilidi.' Aynı tarihli fatura da aynı ret.
- İletinin önerdiği yol yapılamıyor: oturumda Dönem Kilidi değişikliği API'de 403 '2026 devir düzeltme oturumunda yalnız fatura, cari, kasa, stok, çek / senet,
  taksit, banka ve KDV mahsup kayıtları düzeltilir; bu işlem oturumda yapılamaz.'; ekrandan Kilitle → 'Şirket Bakımda' penceresi; çalışma dosyasında ise
  'Kilidi Kaldır kullanılamıyor … devir gününden'. Kılavuzun kendi örneği ('Aralık faturasının tutarı') bu dosyada YAPILAMIYOR.
- KONTROL DENEYİ (fark kilide bağlı mı): aynı verinin devirsiz kopyasında kilit 30.11.2026'ya alınıp devir yapıldı (D-kilitsiz) → Devri Yenile oturumunda aynı
  30.12.2026 Alacak Yaz 100 KABUL ('Alacak Yaz kaydedildi. Bakiye ₺1.200,00 Alacaklı.'); Bitir → 'Düzeltmeyi Bitir' onayı → 'Devir Yenilemesi Hazırlandı'
  (devri durduran neden yok) → program yeniden açılınca 2027 açılışında Zeta −1.200 ✓ (önce −1.100), satır 'Yenilendi 05.01.2027 10:24'. Yani Devri Yenile
  çalışıyor; yalnız devirden önce yıl sonuna kadar kilitlenmiş (önerilen düzen) dosyada çıkmaza giriyor.
- Beklenen ↔ görülen: kılavuz 'devri geri almadan düzeltebilirsiniz' ↔ önerilen düzende düzeltilemiyor; iletideki 'ne yapmalı' oturumda uygulanamıyor
  (DEVİR NEDEN DURDU kuralı: 'ne yapmalı' uygulanabilir olmalı).
- Dayanak: kararlar §1 / kılavuz 'Devri Yenile (geçen yılı devirden sonra düzeltmek)' ve 'Devirden önce: … Dönem Kilidi koyun'; DEVİR NEDEN DURDU kuralı. Kararlarda
  bilinen madde olarak bulunamadı.
- Etki: devrin yenilenememesi (görev metnindeki YÜKSEK / ORTA ölçütü 'devrin … geri alınamaması / yapılamaması'na yakın). Para / defter sayısı bozulmuyor; tek çıkış
  Devri Geri Al (yalnız son devir; devirden sonra girilen kayıtlar şirketten çıkar). ORTA.
- En küçük öneri (iki seçenek, karar kullanıcıda): (a) düzeltme oturumunda arşivin kendi Dönem Kilidi oturumun kopyasında değiştirilebilsin (Bitir'de yeni yılın
  kilidi zaten devir gününde kalır); ya da (b) Devri Yenile oturumu açılırken arşivin kilidi kopyada kendiliğinden kaldırılsın / açılış ekranında 'kilit X'e kadar,
  oturumda Y'den sonrası düzeltilir' yazsın ve ret iletisinin 'ne yapmalı'sı oturumda uygulanabilir yolu (Vazgeç → Devri Geri Al …) söylesin.
- Kanıt: ekran/yn1-pencere.png, yn2-acik.png, yn4-oturum.png, yn6-kilit.png, yn8-oturum-kayit.png (D, ret); yn9-kilitsiz.png, yn11-oturum.png, yn12-bitir*.png,
  yn13-sonra.png (kontrol); betik/yn1–yn13.mjs.

### Devri Geri Al (veri D, düzeltme oturumundan Vazgeç sonrasında)
- Vazgeç → 'Düzeltmeden Vazgeç' onayı → 'Düzeltmeden Vazgeçildi' kartı dört alanlı ✓.
- Devri Geri Al penceresi: Şirket, Geri Alınacak Yıl 2026, Son İşlem Tarihi 31.12.2026, Devir Anı 05.01.2027 10:06, 'Dönülecek Yedek 21.12.2026 22:47 — Devir Öncesi
  Yedek (2026) · Ofis yöneticisi 1,6 MB' ✓ (UX-2 biçimi), 'Devirden Sonra Girilen Kayıtlar' tablosu (Cari Hareketleri 1, Banka ve POS 3, TOPLAM 4) + '4 kaydın
  kaybolmasını kabul ediyorum' kutusu ✓, 'Onay İçin GERİ AL Yazın', Parolanız (maskeli), Gerekçe; Geri Al alanlar dolmadan pasif ✓.
- Durum bandı (UX-3): 'Devri geri alma hazırlandı; program yeniden başlatılmayı bekliyor · Ofis yöneticisi · 21.12.2026 23:20' + 'Program Yeniden Başlatılınca
  Uygulanacak' dört alanlı kart ✓. Program yeniden açılınca: 'Bu şirketin henüz devri yapılmadı', bakiyeler devirden önceki tek dosya hâli (Beta 5.000 = 10.000
  − 4.000 − 1.000 ✓; devirden sonra girilen 6.000 tahsilat çıkmış ✓; Zeta −1.100).
- DÜŞÜK: yeniden açılışta 'Devir geri alındı' sonuç bildirimi yok (kart 'Açılışta … sonucu kontrol edin' diyor; ekranda sonuç satırı görünmüyor). Kanıt
  ekran/yn16-gerial.png, yn17-gerial-*.png, yn18-gerial-sonuc.png.
- UX-4 sınıfı: aynı pencerede 'Devir Anı' sahte program saatinden, 'Dönülecek Yedek' ve durum bandı gerçek saatten — test ortamının sahte saatinden; gerçek
  kurulumda DOĞRULANMADI (ders 14).

### ORTA-1 ek: önceden var mı
2.5.2 kodunun kendi devrinde (v252 worktree, veri E-dv252, ham devir/edv252.json): Açık Faturalar'da Şüpheli Müşteri'nin 1.200'lük faturası YOK (yalnız POS
Müşterisi 200 Alacak) → ORTA-1 2.5.2'den beri VAR (ÖNCEDEN VAR); son aday E-dv'de aynı (Açık Alacak 200 ↔ devirden önce 1.400). Kararlar S-KD3-3 = a
('Açık Faturalar devirli = devirsiz') ile çelişiyor.

---
# TABLOLAR VE KAPANIŞ

## BİLİNEN SINIRLARA GÖRÜŞ
| Sınır | Gözlem / görüş |
|---|---|
| EK (G1c) — akan saatte kapsayan kartta iade son (3.) taksite yazılabiliyor | Veri C'de yeniden görüldü: kilitten sonraki kısmi iade, sonraki kart tahsilatıyla 1. taksitten 3. taksite kayıyor; 05.03.2027'de cari kartı Gecikmiş 300 ↔ kendi kartında 0 (bakiye aynı 300). Etkisi gecikmiş sayısı ve hatırlatma; tahsilat izlemede kullanıcıyı yanıltabilir → 2.5.4'te öncelikli (GÖRÜŞ). |
| P1F-KAPSAYAN-KARTSIZ (S-DKP1G-1 = C) | 2.5.2 verisinde aynen görüldü (Toplam 600 ↔ sıfırdan 900 / İade 300; kalan aynı). Fark vadeler geçince kapanıyor; kabul edilebilir. |
| S-P1-GOC-1 = B | Denenen 2.5.2 iadeleri 'okunabilir' sınıftaydı (dağılım F-5 = A ile yeniden kuruldu); 'okunamaz' sınıf DENENMEDİ. |
| S-P2D-2 = C | 2.5.2 ile devredilmiş dosya yok (kullanıcı kararı); görüşüm: kararla uyumlu, risk düşük. |
| S-G1C-NOT-1 = B | 'Carinin avansı' notu denenmedi; benzer biçimde 1. maddedeki 'kapalı görünüyor' ↔ 'kalan ₺300' çelişkisi görüldü — aynı ekranın metin tutarsızlıkları 2.5.4'te birlikte ele alınmalı. |
| S-P345E-1 / S-DKP345E-FREN / S-P345F-1 | Şüpheli + iki devir kartı / ikinci devir verisi kurulmadı → DENENMEDİ; görüş: bakiye, Mizan ve rapor toplamı aynı kaldığı sürece gösterim sınırı olarak kabul edilebilir, ama 'Gecikmiş' farkı tahsilat takibini etkiler — 2.5.4'te devir açılışının tahsilat türünü tutması (kararın 'tam çözüm'ü) öncelikli. |
| S-G1-TAM-FREN = A | Ekrandan ayırt edilemez (iç düzen); görüş yok. |
| S-MMI-1…7 (2.5.4) | Bu turda görülen 360 / 600 adları ve Banka Masrafı hesapları S-MMI-3 / S-MMI-4 ile aynı; 2.5.4'te birlikte. İptal edilen faturanın defter izi (S-MMI-1) DENENMEDİ. |

## 2.5.3 DÜZELTMELERİ TABLOSU (kararlar §3 — ekranda)
| Madde | Sonuç |
|---|---|
| B 241 (mahsuptan sonra değişen ay) | DÜZELMİŞ: 'Mahsuptan Sonra Değişti' + Geri Al; devir dört alanla duruyor |
| MM-2 / UX-8 / UX-9 (kilit iletileri) | UX-8 DÜZELMİŞ (Tüm Raporlar basamağı + raporun tam adı); oturum içi kilit reddi dört alanlı ama 'ne yapmalı'sı uygulanamıyor → ORTA-2 |
| UX-1 (390 px) | KISMEN: sayfa yana kaymıyor; tablo kart içinde kayıyor, Devir Raporu çok uzun |
| UX-2 (ham yedek adı) | DÜZELMİŞ ('21.12.2026 22:47 — Devir Öncesi Yedek (2026)') |
| UX-3 (durum bandı etiketi) | DÜZELMİŞ ('Devri geri alma hazırlandı; program yeniden başlatılmayı bekliyor') |
| UX-4 (iki saat) | DOĞRULANMADI — test ortamı sahte saat / UTC; gerçek kurulumda bakılmalı (ders 14) |
| UX-5 (Sadece Bakiye metni) | ekstre 'Devir — Borç / Alacak Toplamı' etiketi görüldü; ayrıca DENENMEDİ |
| UX-6 (Cari Listesi Borç / Alacak) | karar A (böyle kalsın) uygulanmış; bakiyesi 0 carideki fark DÜŞÜK olarak yazıldı |
| UX-7 (şüpheli 'Faturasız Alacak' sütununda) | DÜZELMİŞ |
| UX-10 ('evrak') | Ocak raporlarında görünmüyor → DÜZELMİŞ görünüyor (yalnız dört rapor tarandı) |
| UX-11 (ders 57) | SÜRÜYOR (bilinen B 232): KDV dönem seçicisi 12,5 px / 32 px |
| UX-12 (arşivde hatırlatma bandı) | DÜZELMİŞ |
| B 186 (c) tarih kutusu yerel biçim | SÜRÜYOR (bilinen) |
| B 214 (Fatura Tutarı) | DÜZELMİŞ (2.5.2'de 200, son adayda 600) |
| B 244 (Devri Yenile Bitir) | Kilitsiz dosyada Bitir → 'Devir Yenilemesi Hazırlandı', yeniden açılışta doğru açılış; KDV'de durma senaryosu DENENMEDİ |
| Banka Diğer İşlem → Diğer Gider (659, ipucu, Düzelt → 770) | ÇALIŞIYOR (bölüm 5) |
| Stok açılış sütunu | DENENMEDİ |

## DERS 57 TABLOSU (getComputedStyle; veri D, 1400 px; betik d57.mjs)
| Denetim | Yazı ailesi | Punto | Yükseklik | Çerçeve | Köşe |
|---|---|---|---|---|---|
| Dönem Kilidi tarih kutusu | DM Sans | 14 px | 44 px | 1 px açık yeşil | 10 px |
| Aynı karttaki öbür kutular (metin, seçim) | DM Sans | 14 px | 44 px | aynı | 10 px |
| Kilitle / Kaydet (birincil) | DM Sans | 13 px | 40 px | saydam | 10 px |
| Kilidi Kaldır / Açılış Eşleştirme (ikincil) | DM Sans | 13 px | 40 px | açık yeşil | 10 px |
| Kopyala (küçük) | DM Sans | 12 px | 32 px | açık yeşil | 10 px |
| KDV Mahsup — 'Mahsup Edilecek Ay' seçicisi | DM Sans | **12,5 px** | **32 px** | açık yeşil | **9 px** |
| KDV Mahsup — Kapat / Sırayla Mahsup Et / Mahsup Fişini Oluştur | DM Sans | 13 px | 40 px | — | 10 px |
| KDV Mahsup — satır 'Geri Al' | DM Sans | 12 px | 32 px | açık kırmızı | 10 px |
Değerlendirme: Dönem Kilidi kutusu karttaki öbür kutularla aynı (44 px kutu / 40 px düğme sitenin genel düzeni); KDV seçicisi tek başına farklı (UX-11, bilinen).

## DERS 59 TABLOSU (verinin ayırt ediciliği)
| Beklenen sayı | Hangi yanlış yol farklı sonuç verirdi |
|---|---|
| Uzman testi açılış 6.000 / Ocak 1.000 / güncel 5.000 | devir gününde (05.01) tahsilatı açılışa katmak → açılış 5.000; tahsilatı yok saymak → 6.000 güncel |
| Yaşlandırma vadesi 10.12.2026, 26 gün | vade yerine devir günü → 0 gün; fatura yerine tahsilat tarihi → farklı gün |
| KDV Aralık 526,67 → 726,67 | devreden 140'ı kullanmamak → 666,67 / 866,67; mahsuptan sonraki iadeyi saymamak → 526,67 kalır (iadenin 391 artışı ya da 191 azalışı olarak yazılması aynı 726,67'yi verir — bu veri o ikisini ayırt ETMEZ) |
| Kilitten sonraki iade (KS41-1) bakiye −100 | aşanı iade belgesinde açık bırakmak → iade belgesinde açık 100 ve bakiye aynı ama Açık Faturalar farklı |
| KS42-1 görünen Kalan 500 | kart seçilmeden 100'ü saymamak → 600; iadeyi saymamak → 800 |
| Devri Yenile Zeta −1.100 → −1.200 | düzeltmeyi uygulamamak → −1.100; iki kez uygulamak → −1.300 |
| Açılış = kapanış 67.961 | 590 yerine 600 / 770 açık bırakmak → toplam farklı |

## SONRAKİ SÜRÜME (önerilen yeni denetim / özellik — 2.5.4 listesine)
- Devir Onay adımında şirket kodu kutusu boş gelsin (bilinçli onay).
- Banka Kurulum Sihirbazı'nın her açılışta yeniden açılmaması (bir kez 'sonra' denince Genel Bakış'ta hatırlatma kartı).
- Devri Geri Al'dan sonra açılışta sonuç kartı ('2026 devri geri alındı; dönülen yedek …').
- 390 px'te Yıl Sonu Devri tablosunun satır kartına dönüşmesi; Devir Raporu'nun dar ekranda katlanır bölümleri.
- Devir Raporu PDF'inde 'Fark' sütun adının 'Kapanış Tutarı' gibi değiştirilmesi.

## DOĞRULANMADI
- UX-4 / bütün 'iki saat' gözlemleri: test sunucusu UTC ve sahte program saatiyle; gerçek kurulumda (Windows, yerel saat) bakılmadı (ders 14).
- Yaygın programların (Logo, Mikro, Netsis, Akınsoft) bu konulardaki davranışı: belgeleri okunmadı, dayanak yazılmadı.
- Mevzuat bağlantıları: bu turda yeni mevzuat dayanağı gerekmedi; kural kitabı (F-07, F-08, 128) dayanak alındı.

## DENENMEYEN (nedeniyle)
- Mahsuptan sonra 191 AZALIŞI / kalemsiz iade (KB2-4 999,99 → 833,33 + 166,66): ekranda 'kalemsiz iade' yolu bulunamadı (iade penceresi faturanın satırlarından açılıyor).
- Ocak mahsubu (devirden önce), iki yıl önceki azalış, ikinci devir (2028): süre.
- Devri Yenile'de KDV yüzünden Bitir'in durması (B 244 dili): süre; yalnız başarılı Bitir denendi.
- 2.5.2 ile devredilmiş dosya: kullanıcı kararı BM-253-SORU-11.
- İki şirket (002) kısa gerilemesi, Arşivi Aç ile arşiv içi gezinti: süre.
- Stok, stok açılış sütunu, çek / senet, sipariş avansı, POS'un bankaya geçişi, Planlı İşlem 'Gerçekleştir': süre.
- S-P345 ailesi verisi (iki devir kartı + şüpheli pay, ikinci devir): süre.
- Klavye: Esc (pencere kapanıyor ✓), Tab + insan hızı (bölüm 1 formlarında ✓); Enter ile gönderme ayrıca denenmedi.

## OKUNAN DOSYALAR
docs/devir/2.5.3-DEVAM/ms-ux-son-istem.txt; docs/devir/2.5.3-DEVAM/ms-ux-son-kararlar.md; CLAUDE.md; .claude/agents/mali-musavir.md; docs/erp/MALI-MUSAVIR-AJANI.md;
docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md (3-F / H / V / M / N, F-07, F-08); docs/2.5.3-DEGISIKLIKLER.md; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md (ilk ~4.000 karakter);
docs/devir/2.5.2-DEVAM/ms-ux-son-kararlar.md (kısmi); docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html (metne çevrilip ilgili bölümler). Programın kodu, testler, araçlar,
iş listeleri ve öbür ajanların dalları OKUNMADI; başlatıcı yalnız çalıştırıldı.

## YEDEK DALI
`git ls-remote origin claude/ajan-253-ms-ux-son` (bu bölüm eklenmeden önce): 352cf212c62457dd7a5e76dc4371991cf0158ec6. Bu bölümü ekleyen commit de aynı dala
gönderildi (hash'i teslim iletisinde). Temizlik: sunucular pid ile kapatıldı, v252 worktree'si kaldırıldı, /root/destek-ortam/ms-ux-son/tmp silindi.
Ortam sonda: yük 0,15 / 4 çekirdek, disk boş 37 GB.
