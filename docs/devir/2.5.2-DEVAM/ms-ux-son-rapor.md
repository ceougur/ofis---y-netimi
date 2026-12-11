# 2.5.2 SON ADAY — Mali müşavir S + UI/UX raporu

Taban: t252-b2 = 04fa11d18 (son aday). Ajan kodu görmez. Program ekrandan (Playwright) ve kullanıcıya açık API'den kara kutu olarak kullanıldı.
Ben lisanslı bir SMMM değilim. Aşağıdaki görüşler bir SMMM'nin imzalı görüşünün yerine geçmez; emin olmadığım yerler ayrıca belirtildi.

SÜREN KOŞU: yok (11.12.2026 ~01:35 UTC). Açtığım bütün program sunucuları kapatıldı; 2.5.1 kopya ağacı kaldırıldı.

## SONUÇ

Bir yıllık veride devir doğru çalıştı:
- Açılış fişi her hesapta kapanışla aynı ve kendi hesabımla birebir (fark 0). Dönem net kârı 59.139,33.
- 2027 raporları, devirli ve devirsiz dosyada 27 raporun hepsinde aynı bakiyeyi verdi. Uzman ilk kabul testi geçti.
- Devri Geri Al dosyayı devirsiz hâline birebir döndürdü. Yeniden devir ilk devirle aynı.
- 2.5.1'in gerçek koduyla üretilmiş veri, adayla açılınca sayılarını korudu; devir de doğru açılış kurdu.

**YÜKSEK YOK. Bir ORTA bulgu var (MM-1):** Devri Yenile'nin düzeltme oturumunda Bitir ön denetimde durunca oturum kapanıyor. Oturumda girilen düzeltme (geç gelen Aralık faturası, KDV'li) uyarısız atılıyor. İleti "Verileriniz değişmedi" diyor ve kapalı arşivde yapılamayacak adımlar öneriyor. Bu bir veri kaybı ve devredilen yılın KDV / defter sayısında eksik kayıt riski. Doğru yol (yeni oturum → faturayı yeniden gir → Aralık mahsubunu Geri Al → yeniden mahsup → Bitir) denenip çalıştığı görüldü. Vazgeç de doğru çalıştı.

Geri kalan her şey DÜŞÜK (ileti, görünüm, yazım) → BİLİNEN SINIR + 2.5.3.

## VERİ DÜZENİ (DENENEN)

Ana veri:
- Şirket 001, 2026 yılı, sahte saat.
- Veri ekrandan girildi: cari, fatura, KDV mahsup Ocak / Aralık, Dönem Kilidi, devir sihirbazı. Hızlandırmak için ekranın kullandığı uçlar da kullanıldı (kara kutu).
- İşlem listesi ve kendi hesabım: `ms-ux-son-kanit/kendi-hesap-2026.md`.

Kapsanan türler:
- Cariler: müşteri, tedarikçi, aynı adlı iki cari (Mehmet Yılmaz × 2, farklı telefon).
- Faturalar: %20 / %10 / %1 KDV'li satış ve alış; gider faturası (770); satış iadesi (610 / 191); alış iadesi (153 / 391).
- Ödeme ve tahsilat: nakit, havale, POS, alınan çek, verilen çek, çekin bankadan tahsili; taksitli satış (3 taksit).
- Stok (ağırlıklı ortalama), şüpheli alacak (128).
- KDV ve kilit: Ocak–Aralık KDV Mahsup Fişi; Dönem Kilidi 30.11.2026.
- 31.12 POS satışı (valör 1 iş günü, bankaya 2027'de geçer).
- Uzman ilk kabul testi: Beta 10.12 satış 10.000, 4.000 tahsil, 02.01.2027 tahsilat 1.000.

Kopyalar:
- DEVİRSİZ: Aralık mahsubundan ve 02.01 tahsilatından sonra, devirden önce.
- DEVİRLİ: Borç ve Alacakları Aktar, kesim 31.12.2026, devir 05.01.2027.
- B: Sadece Bakiyeyi Aktar → Geri Al → yeniden devir → Devri Yenile için aynı devir öncesi hâl.

Ek veriler:
- 2.5.1: v2.5.1 etiketinin gerçek koduyla, ayrı kopya ağacında üretildi. Sonra kopyası adayla açılıp devredildi.
- İki şirket: 002 "İkinci Şirket".
- Roller: Muhasebe ve Personel kullanıcıları.

## AÇILIŞ = KAPANIŞ TABLOSU (Borç ve Alacakları Aktar; kesim 31.12.2026, devir 05.01.2027)

Kendi hesabım (ms-ux-son-kanit/kendi-hesap-2026.md) ↔ programın 2026 arşiv mizanı (kapanıştan sonra) ↔ 2027 açılış fişi / Hesap Planı Mizanı:

| Hesap | Kendi hesabım 31.12.2026 | Arşiv mizanı 31.12.2026 | 2027 açılış satırı | Fark |
|---|---|---|---|---|
| 100 Kasa | 12.010,00 B | 12.010,00 B | 12.010,00 B (Kasa açılışı) | 0 |
| 101 Alınan Çekler | 5.000,00 B | 5.000,00 B | 5.000,00 B (Çek / Senet · C-0002) | 0 |
| 102 Bankalar | 28.754,00 B | 28.754,00 B | 28.754,00 B (Banka fişi) | 0 |
| 103 Verilen Çekler | 12.000,00 A | 12.000,00 A | 12.000,00 A (V-0001) | 0 |
| 108 POS | 2.352,00 B (net) | 2.352,00 B | 2.400 B brüt + 48 A ters komisyon = 2.352 (S-D4A11-2 = A) | 0 |
| 120 Alıcılar (net) | 17.000,00 B | 17.000,00 B | Cari başına net satırlar: 7.400 + 6.000 + 7.200 − 3.600 = 17.000 | 0 |
| 128 Şüpheli | 1.100,00 B | 1.100,00 B | 1.100,00 B | 0 |
| 153 Ticari Mallar | 16.000,00 B | 16.000,00 B | 16.000,00 B (8 Adet × 2.000) | 0 |
| 190 Devreden KDV | 623,33 B | 623,33 B | 623,33 B | 0 |
| 320 Satıcılar | 2.600,00 A | 2.600,00 A | 2.600,00 A | 0 |
| 360 Ödenecek Vergi | 9.100,00 A | 9.100,00 A | 9.100,00 A | 0 |
| 590 Dönem Net Kârı | 59.139,33 A | 59.139,33 A | 59.139,33 A (Açılış Fişi · Fiş 2027-000001) | 0 |
| 519 Eşleştirilecek Açılış | — | — | Borç 86.487,33 = Alacak 86.487,33, bakiye 0 | 0 |

Arşivdeki kapanış maddeleri (2026-000001 … 006):
- Dönem sonu stok değerlemesi: 621 / 153 12.000.
- 7/A yansıtma: 632 B / 771 A 21.000 ve 771 B / 770 A.
- Sonuç hesapları → 690: 600 B 95.333,33; 610, 621, 632, 653 A; 690 A 59.139,33.
- 690 → 692, sonra 692 → 590.
- Sıralama TDHP ile uyumlu. Sonuç hesaplarının hepsi 0.

Devir Raporu (Ön İzleme):
- Her hesapta arşiv = yeni yıl, FARK 0.
- Dönem net kârı 59.139,33 = kendi hesabım.
- Borç bakiyeli toplam = alacak bakiyeli toplam.

Devri Yenile sonrası (geç gelen Aralık faturası: Delta, 28.12.2026, 500 + %20, nakit), ikinci oturumda yeni açılış:

| Hesap | Program | Kendi hesabım |
|---|---|---|
| 100 | 11.410,00 | 12.010 − 600 |
| 190 | 723,33 | 623,33 + 100 |
| 590 | 58.639,33 | 59.139,33 − 500 |
| 519 bakiye | 0 | 0 |

- Açılış fişi numarası yine 2027-000001; sayıların hepsi kendi hesabımla aynı.
- Arşivde 770 21.500 ve 590 58.639,33.

2.5.1 VERİSİ (v2.5.1 gerçek koduyla üretildi):
- Kayıtlar: Alfa Eski 15.11 nakit satış 1.200; Beta Eski 10.12 satış 12.000 (vade 20.01.2027); 4.000 tahsil; Kasım mahsubu; kilit 30.11.
- Adayla açılış (göç uygulandı): 9 rapor 2.5.1 ile BİREBİR AYNI. Raporlar: Hesap Planı Mizanı, Cari Listesi, Açık Faturalar, KDV Özeti, Cari Mizanı, Alacak Yaşlandırma, Cari Bazında Tahsilat, Kasa Hareketleri, Yevmiye.
- Devir 05.01.2027'de yapıldı; Aralık mahsubu sihirbazdan önce yapılmıştı. "Devir Tamamlandı", durduran neden 0.

| Hesap | 2027 açılış | Kendi hesabım |
|---|---|---|
| 100 | 5.200 | 1.200 + 4.000 |
| 120 | 8.000 | Beta Eski açık kalem |
| 360 | 2.200 A | |
| 590 | 11.000 A | |
| 519 | 0 | |

- Arşiv mizanı: 600 / 690 / 692 sıfır, 590 11.000; borç = alacak 53.600.
- Beta Eski ekstresi: "Devir: FIS2026000000002 (10.12.2026) 8.000"; Açık Faturalar'da asıl vade 20.01.2027.
- Kanıt: ms-ux-son-kanit/rapor/v251, dokum/dv251.txt, goruntu/dv251-05-bitti.png.

## DEVİRLİ = DEVİRSİZ TABLOSU (2027 Ocak; 27 rapor)

Aynı devir öncesi kopyadan: DEVİRSİZ (devir yok) ↔ DEVİRLİ (Borç ve Alacakları Aktar). Ham dosyalar ms-ux-son-kanit/rapor/karsi1 (OZET.json).

| Rapor | Toplam / bakiye aynı mı | Fark ve değerlendirme |
|---|---|---|
| Cari Mizanı, Şüpheli Alacaklar, Kasa Hareketleri, Çek / Senet Portföyü, Stok Durumu, KDV Özeti, Cari Bazında Tahsilat, Satış Faturaları, Taksit Kartları, Taksit Vadeleri, Grup Bazında Tahsilat ve Gecikme, POS Ödeme Takvimi, Kasa Aylık, Banka Nakit Akış, Ba-Bs, Banka Hareket (toplam) | AYNI | — |
| Cari Listesi | Bakiye AYNI (net 14.500) | Borç / Alacak sütunları devirlide açılış satırlarından geliyor (kararla uyumlu; bkz. UX-6) |
| Cari Ekstresi (Beta, uzman kabul testi) | Dönem sonu AYNI (5.000 B) | Devirsizde Devir 6.000 → 5.000. Devirlide Devir 0 + bilgi satırları + "Devir: FIS2026000000011 (10.12.2026) 6.000" → 5.000 |
| Açık Faturalar | Kalanlar AYNI (şüpheliye alınmış Epsilon kalemi hariç) | Devirsiz, şüpheliye alınmış FIS2026000000008'i hâlâ açık fatura listeliyor (13.500); devirli listelemiyor (12.400). Fatura Tutarı devirlide kalan tutar (bilinen sınır §8) |
| Alacak Yaşlandırma | Dilimler ve Toplam AYNI (25.700) | Devirlide Epsilon 1.100 "Faturasız Alacak" sütununda da görünüyor (devirsizde boş) — bkz. UX-7 |
| Banka Bakiye | Dönem Sonu AYNI (32.106) | Devirlide Dönem Başı 0 + "Açılış ve Devir Düzeltmesi" 28.754 |
| Stok Hareketleri / Stok Özeti, Cari Hareketleri, Hesap Planı Mizanı | Bakiye AYNI | Devirlide açılış hareketleri dönem içinde görünüyor (bilinen sınır §8 / beklenen) |

Uzman ilk kabul testi — GEÇTİ:
- Beta açılış 6.000, Ocak tahsilatı 1.000, güncel bakiye 5.000.
- Açık Faturalar'da FIS2026000000011: vade 20.01.2027 (asıl vade), kalan 5.000, "Vadesi Gelmemiş".

İKİ SEÇENEĞİN FARKI (karsi-sb): 'Sadece Bakiyeyi Aktar' ↔ 'Borç ve Alacakları Aktar'.
- AYNI olanlar: Hesap Planı Mizanı, Cari Mizanı, Açık Faturalar, Alacak Yaşlandırma, Taksit ve bütün para raporları.
- Fark 1: ekstre / cari hareketlerindeki "Devir — Borç Toplamı / Alacak Toplamı" bilgi satırları. Borç ve Alacakları Aktar'da var, Sadece Bakiye'de yok.
- Fark 2: Cari Listesi'nin Borç / Alacak sütunları.
- Açık kalemler iki seçenekte de asıl tarih ve vadeyle geçiyor (karar S-T5-1 = A ile uyumlu). Bkz. UX-5 (seçenek metni).

GERİ AL: Sadece Bakiye devri Devri Geri Al ile geri alındı. 27 rapor hem 2027 Ocak'ta hem 2026 tam yılda DEVİRSİZ kopyayla birebir AYNI (karsi-geri, karsi-geri-2026).

YENİDEN DEVİR (geri almadan sonra, Borç ve Alacakları Aktar):
- İlk devirle 27 raporda AYNI.
- Tek fark banka açılış işleminin numarası: BNK-2027-000006 ↔ 000004. Geri alınan devrin numaraları kullanılmış sayılıyor. Bu, mevcut "silinen numara kullanılmış sayılır" kararıyla uyumlu; bulgu değil.

## DİĞER DENETİMLER (DENENEN)

Arşiv faturasına yeni yılda tahsilat (veri DEVİRLİ):
- Tahsilat penceresinin Kapatılacak Fatura listesi:
  - "Arşiv 2026 · FIS2026000000003 · 10.02.2026 · Kalan ₺200,00"
  - "Arşiv 2026 · FIS2026000000010 · 10.10.2026 · Kalan ₺7.200,00"
- 05.01.2027'de FIS…010'a 1.000 nakit tahsilat girildi:
  - FIS…010 kalan 6.200; FIS…003 200'de kaldı.
  - Yaşlandırma güncellendi; Cari Bazında Tahsilat'ta Alfa 1.000.
  - Kendi hesabımla aynı.

Devredilmiş yılın faturasına 2027'de Satıştan İade (FIS…010, 1 Adet = 3.600):
- Fatura seçim listesinde "2026 (Devredilmiş Yıl) — salt okunur" yazıyor; iade edilebilir miktar doğru (FIS…004'te önceki iadeden sonra 2 Adet).
- Yeni belge IAD2027000000001. Yevmiye: 610 B 3.000 / 191 B 600 / 120 A 3.600 (KDV Kanunu md. 35'e uygun: düzeltme iadenin olduğu dönemde).
- FIS…010 kalan 2.600 (önce açık kalem kapanıyor).
- KDV Özeti Ocak: −600; devreden 623,33 + 600 = 1.223,33.
- Stok 9 Adet 18.000.

Dönem Kilidi (devirden sonra kilit 31.12.2026):
- 31.12.2026 tarihli tahsilat reddedildi; ileti dört alanlı (Ne Oldu / Neden / Ne Yapmalı / Nereye).
- Kilidi kaldırma reddedildi; ileti verildi.
- Kilit 03.01.2027'ye alınınca 02.01 tarihli giriş reddedildi; ileti eski kısa biçimde (bkz. UX-9). Kilit sonra 31.12.2026'ya geri alındı.
- Sistem kartında "Mutabakat: 89 denetim tamam".

İki şirket:
- 002'de 2026-12-20 tarihli fatura girilebildi (002 devredilmedi, kilidi yok). 002'de 2027 tahsilatı girildi.
- 002'nin carisi ve toplamları 001'den ayrı.
- 002'nin devir sekmesi "Bu şirketin henüz devri yapılmadı" diyor, Başlat açık. 002 Ön İzleme sonuna kadar koştu (uygulanmadı).
- 001'in devri ve arşivi 002'yi etkilemedi.

Roller:
- Muhasebe kullanıcısı: devir uçları, Dönem Kilidi ve Devir Raporu kapalı (403). Arşiv raporlarını okuyabiliyor. Tamamlanmamış ay için mahsup reddi 409.
- Personel kullanıcısı: hepsi kapalı.

İki sekme (kısmen): Devri Yenile oturumu sürerken başka sayfadan yazma denendi. 503 "devir yenileniyor; kayıt girilemez" döndü; veri bozulmadı.

Devri Yenile → Vazgeç (veri B, üçüncü oturum yenile-2026-effb3f47):
- Oturumda ikinci geç fatura girildi: DLT2026000000003, 29.12.2026, 300 + %20.
- Vazgeç'e basıldı. Onay penceresi: "Oturumda yapılan düzeltmeler silinir; şirketin verisi ve arşivi oturumdan önceki hâlinde kalır. Vazgeçilsin mi?" Düğmeler: Oturuma Dön / Vazgeç.
- Vazgeç onaylandı. Ekran: "Düzeltmeden Vazgeçildi", dört alan dolu, "düzeltme oturumunda yaptıklarınız uygulanmadı".
- Arşivde DLT2026000000003 yok. 2027 ve 2026 mizanları önceki yenilemeyle aynı (100 11.410; 190 723,33; 590 58.639,33; 519 0; 770 21.500).
- Doğru davrandı; ileti açık.
- Kılavuzun 'Yıl Sonu Devri' bölümündeki "Oturuma Dön" bu onay penceresinde var. Kılavuzun anlattığı öbür adımlar (Yeniden Denetle, Cari Bakiye Tipi, 'Arşiv 2026 · …' kalemleri, Devri Geri Al, Devri Yenile) ekranla uyumlu. Eksik: Bitir durunca ne olacağı (MM-1).
- Kanıt: goruntu/vaz1-01-vazgec-onay.png, vaz2-01-vazgec-sonra.png, dokum/vaz-oturum.txt, rapor/vazgec.

## MALİ MÜŞAVİR BULGULARI

### MM-1 — ORTA — Devri Yenile durunca oturumda girilen düzeltme uyarısız atılıyor; ileti yanıltıcı

Ekran: Yönetim › Yıl Sonu Devri › Devri Yenile (düzeltme oturumu) → Bitir.

Adımlar (veri B, devirli; Aralık 2026 mahsup edilmiş):
1. Devri Yenile → uyarıyı onayla, gerekçe yaz → "Düzeltme Oturumuna Git". Oturum: yenile-2026-f75c11c8, 2 saat.
2. Oturumda arşiv 2026'ya geç gelen faturayı gir: Delta, 28.12.2026, DLT2026000000002, ofis gideri 500 + %20 KDV, nakit 600.
3. Bitir.

Beklenen (kendi hesabım ve karar §3 (a)):
- 'Bitir' yeniden üretir. Ön denetim durursa oturum ya açık kalır, ya da kullanıcıya girdiği düzeltmenin atıldığı açıkça söylenir.
- Karar metni yalnız 'Vazgeç' ve süre aşımında yedekten dönüşü yazıyor. Bitir'in durması karar metninde yok.

Görülen:
- Bitir "Devri Yenileme Durdu" ile durdu: "Mahsuptan Sonra Değişen KDV Ayı Var", dört alanı dolu, İndirilecek KDV 0 → 100.
- Oturum kapandı (durum 'stopped', oturum adresi yok). Arşivde DLT2026000000002 YOK: girilen fatura atılmış.
- İletinin genel kısmı "devir başlatılmadı, yedek de alınmadı. Verileriniz değişmedi" diyor ve "Ön İzleme'yi yeniden başlatın" öneriyor.
- Neden kısmı şunları öneriyor: "Aralık 2026 satırında Geri Al'ı seçin. Aralık 2026'yı yeniden mahsup edin. Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın."
- Oturum kapandığı için arşiv salt okunur. Bu adımlar yapılamıyor; Yenile'de Ön İzleme de yok.
- Kılavuz bu durumu anlatmıyor.
- Karşılaştırma: Vazgeç'te program aynı sonucu (oturum kopyası atılır) onay penceresiyle ve "düzeltme oturumunda yaptıklarınız uygulanmadı" cümlesiyle açıkça söylüyor. Bitir'in durmasında bu cümle yok; tersine "Verileriniz değişmedi" yazıyor.
- Ek: başlıkta "Devri Durduran Nedenler 2", metinde "1 neden var".

Doğru yol: yeni oturum (yenile-2026-02e9a171) → faturayı yeniden gir → oturumda KDV Mahsup Fişi penceresinde Aralık "Mahsuptan Sonra Değişti" → Geri Al → yeniden mahsup → Bitir. Bu yol çalıştı:
- Mahsup: 391 B 2.066,67 / 191 A 100 / 190 B 723,33 / 190 A 2.690.
- Sonuç: "Devir Yenilemesi Hazırlandı"; yeniden başlatınca sayılar doğru (açılış tablosu yukarıda).

Dayanak:
- VUK md. 219: muameleler defterlere zamanında kaydedilir, on günden fazla geciktirilemez. Geç gelen faturanın deftere girmesi yükümlülüktür. https://www.mevzuat.gov.tr/MevzuatMetin/1.4.213.pdf (erişim 11.12.2026)
- KDV Kanunu md. 29/3: indirim hakkı, vergiyi doğuran olayın takvim yılını izleyen yıl aşılmadan, belgenin kanuni defterlere kaydedildiği dönemde kullanılır. https://www.mevzuat.gov.tr/MevzuatMetin/1.5.3065.pdf (erişim 11.12.2026)
- Karar §3 (a) (ms-ux-son-kararlar.md, satır 106).

Etkisi:
- Kullanıcı faturayı girdiğini ve Yenile'nin "durduğunu" görür. "Verileriniz değişmedi" cümlesi yüzünden girdiğinin durduğunu sanar ve yeniden denemeden oturumu bırakabilir.
- Sonuçta 2026 defterinde ve Aralık KDV'sinde fatura yok (indirilecek KDV 100, gider 500 eksik), 2027 açılışı eski hâliyle kalır.
- Bu veri kaybı ve defter / KDV sayısında eksik kayıt riskidir. Devir yenilenebilir, ama yalnız deneme yanılmayla.

En küçük öneri: kural kullanıcıya sorulmalı (aşağıda). İki seçenekte de iletideki "Ön İzleme'yi yeniden başlatın" yönlendirmesi Yenile'ye göre yazılır: "oturumdaki KDV Mahsup penceresinde …".

Kanıt: ms-ux-son-kanit/dokum/yen11.txt (durma ekranının tam metni), yen12–15.txt, goruntu/yen12-01-oturum-mahsup.png.

### MM-2 — DÜŞÜK (GÖRÜŞ) — Dönem Kilidi iletilerinin yönlendirmesi birbirini tutmuyor

Ekran: kilitli devredilmiş güne kayıt / Dönem Kilidi'ni kaldırma.

Görülen:
- 31.12.2026 tarihli kayıt reddinde "Devri Yenile" öneriliyor.
- Kilidi kaldırma reddinde düzeltme için "Devri Geri Al" öneriliyor ve "dönem kilidi açılsa da bu kural sürer" deniyor.
- Kilit devir gününden ileri alınınca (03.01.2027) ret iletisi eski kısa biçimde: dört alan yok.

Etkisi: para yok. Kullanıcı iki farklı yol görür.

Öneri (2.5.3): her iki iletide önce Devri Yenile (geç gelen belge), sonra Devri Geri Al (yapısal hata). Yeni yıldaki kilit reddi de dört alanlı.

Kanıt: istek-kil*.txt günlükleri (klasörde değil); goruntu/kil4-01-kilitonay.png, olc6-01-sistem-kilit.png.

### MM-3 — DÜŞÜK (GÖRÜŞ) — Arşivde "Defter Türü (Arşivin): Seçilmedi"; kapanış bilançosu / envanter kaydı yok; yevmiyede madde numarası sütunu yok

- Devir Raporu'nda arşivin defter türü "Seçilmedi" görünüyor. e-Defter / kâğıt ayrımı arşive yazılmıyor.
- Kapanış maddeleri arşivde var. Ama bilanço günündeki envanter / bilanço özeti ekransız (Gelir Tablosu / Bilanço ekransız olması bulgu değil). VUK md. 185 ve 192'ye göre envanter defterine kaydı kullanıcı / SMMM ayrıca yapar.
- Yevmiyede fiş numarası var, ayrıca "madde no" sütunu yok. VUK md. 183, yevmiyenin "tarih sırasiyle ve madde halinde tertipli" olmasını ister. Fiş numarası madde numarası yerine geçebilir — GÖRÜŞ.
- Dayanak: VUK md. 183, 185, 192 — https://www.mevzuat.gov.tr/MevzuatMetin/1.4.213.pdf (erişim 11.12.2026).
- Etkisi: para yok.
- Öneri (2.5.3): arşivin defter türü devir sırasında sorulsun ya da şirket ayarından yazılsın.

### MM-4 — DÜŞÜK (GÖRÜŞ) — Muhasebe rolü Devir Raporu'nu göremiyor

- Muhasebe kullanıcısı arşiv raporlarını okuyabiliyor, Devir Raporu kapalı (403).
- Dış SMMM genelde bu rolle girer. Devir Raporu açılış = kapanış kanıtıdır.
- Öneri (2.5.3): yalnız okuma izni. Ürün kararı kullanıcıda.

## UI/UX BULGULARI (hepsi DÜŞÜK → BİLİNEN SINIR + 2.5.3)

- UX-1 — Yıl Sonu Devri kartı 390 px'te taşıyor:
  - Admin › Yıl Sonu Devri kartı 522 px'e yayılıyor; sayfa yana kayıyor.
  - Devir Raporu ve Arşiv bandı 390 px'te kaymıyor; Devir Raporu tablosu çok uzun ve dar.
  - Kanıt: goruntu/m390-01..04.
- UX-2 — Ham yedek adı görünüyor: Devir Tamamlandı ekranında ve Devir Raporu'nda "2026-12-11T00-21-27-882Z-devir-oncesi-2026" (ISO tarih, 'Z') yazıyor. Öneri: "11.12.2026 03:21 — Devir Öncesi Yedek (2026)". Kanıt: sihirbaz/dv4-6.txt.
- UX-3 — Geri Al sonrası bant yanlış etiketli: Devri Geri Al'dan sonra durum bandı "Devri Yenile: Program Yeniden Başlatılınca Uygulanacak" ve "hazırlanmış bir yıl sonu devri işlemi" diyor. Öneri: "Devri Geri Al: …". Kanıt: dokum/geri2.txt, goruntu/geri2-03-geri-al-sonra.png.
- UX-4 — Aynı yedek iki saatle görünüyor: Geri Al penceresinde aynı yedek "11.12.2026 00:31" ve "11.12.2026 03:31" diye geçiyor. Bu UTC ↔ yerel saat farkı; test ortamı UTC. Gerçek kurulumda DOĞRULANMADI (ders 14).
- UX-5 — Sadece Bakiye seçeneğinin metni davranışla uyuşmuyor:
  - Metin "Her cari için tek açılış satırı … açık kalemlerin ayrıntısı arşivde kalır" diyor. Oysa açık faturalar tek tek ve asıl vadeyle geçiyor; bu davranış S-T5-1 = A ile doğru.
  - Ekstre etiketleri tutarsız: biri "Devir: FIS…011", öbürü "Devir Bakiyesi".
  - "Devir — Borç / Alacak Toplamı" bilgi satırı yılın borç toplamını değil, kapanmış kısmı gösteriyor (açık kalem ayrı satır). Toplamları doğru; ad yanıltıcı (GÖRÜŞ).
  - Kanıt: dokum/sb1.txt, rapor/karsi-sb.
- UX-6 — Cari Listesi Borç / Alacak sütunları: devirlide açılış satırlarından geliyor, bakiye aynı. Kullanıcı 2027 Ocak'ta yüksek "Borç" görür. Kararla uyumlu, görünüm notu. Kanıt: rapor/karsi1.
- UX-7 — Alacak Yaşlandırma'da şüpheli alacak iki kez görünüyor gibi: devirlide Epsilon 1.100 "Faturasız Alacak" sütununda da var (devirsizde boş); toplam aynı. Kanıt: rapor/karsi1.
- UX-8 — Ön denetim iletisinin "Nereye" yolu eksik: "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" yazıyor; ekrandaki yolda "Tüm Raporlar" basamağı ve raporun tam adı yok.
- UX-9 — Kilit iletileri tutarsız: Dönem Kilidi reddinin iki biçimi (dört alanlı / eski kısa) ve yönlendirme farkı. Bkz. MM-2.
- UX-10 — "Devir · evrak No V-0001": "evrak" küçük harf (yazım düzeni).
- UX-11 — Kontrol boyutları komşusundan farklı: KDV Mahsup penceresindeki dönem seçicisi 12,5 px / 32 px; aynı penceredeki düğmeler 13 px / 40 px, öbür form seçicileri 14 px / 44 px. Dönem Kilidi tarih kutusu 46 px; yanındaki düğmeler 40 px. Bkz. DERS 57 tablosu.
- UX-12 — Arşivde hatırlatma bandı: arşiv görünümünde "ÖDEME YAPILMADI · 355 GÜN GECİKTİ Gama" hatırlatması çıkıyor. Salt okunur arşivde hatırlatma anlamsız. Kanıt: goruntu/m390-04-m390-arsiv.png.
- UX-13 — Yenile durma ekranının sayısı ve yönlendirmesi tutmuyor: başlıkta "Devri Durduran Nedenler 2", metinde "1 neden"; yönlendirme Ön İzleme'ye. Bkz. MM-1.

§8'de zaten yazılı olduğu için bulgu SAYILMAYANLAR (görüldü):
- Devir Raporu 'Hareketler' bölümünde iç tablo adları (account_entries …).
- İade formunda "En çok null Adet".
- Yevmiyede "Kasa açılışı" küçük harf.
- Açık Faturalar'ın devirlide Fatura Tutarı.

## KULLANICIYA SORULMALI

### S-MS-1 — Devri Yenile'de Bitir ön denetimde durunca oturumda girilen düzeltmeler ne olsun? (MM-1)

- A (ÖNERİ): Oturum açık kalır (süresi içinde). Durma ekranı "Düzeltme Oturumuna Dön" düğmesi verir. Kullanıcı aynı oturumda Aralık mahsubunu Geri Al + yeniden mahsup eder ve Bitir'e yeniden basar. Girdiği fatura kaybolmaz.
- B: Oturum bugünkü gibi kapanır ve yedekten döner. Ama ileti açıkça şunu der: "Oturumda girdiğiniz kayıtlar (ör. DLT2026000000002) geri alındı. Yeni bir Devri Yenile oturumu açıp yeniden girin; oturum içinde KDV Mahsup Fişi penceresinde Aralık'ı Geri Al ve yeniden mahsup edin; sonra Bitir." "Verileriniz değişmedi" cümlesi kalkar.
- Uç durum maddesi önermiyorum: geç gelen Aralık faturası Yenile'nin en olası kullanım nedeni ve KDV'li olduğu için mahsup durması neredeyse her seferinde çıkar.
- Yaygın programlarda: okunmadı (belgesi okunmadı; dayanak gösterilmez).

## AÇIK SORULARA VE B-5'E GÖRÜŞ (hepsi GÖRÜŞ; SMMM görüşü değildir)

### S-BRLD-1 — Devirden sonra açık alıştan iade belgesinin Alacak Yaşlandırma dilimi

- Alacak yaşlandırma bir iç yönetim raporudur; dilimleri düzenleyen bir mevzuat maddesi bulamadım. Dayanak: GÖRÜŞ.
- Alacak iade belgesinin tarihinde (16.12.2026) doğar. Muhasebe mantığıyla belge günü esas alınır. Bu yüzden A (devirsiz de 1–30 Gün; kart ile tutarlı) doğru yöndür.
- Bakiye, kart, Açık Faturalar ve defter iki dosyada aynı; fark yalnız dilim. Uç durum olduğu için öneri C (BİLİNEN SINIR, 2.5.3'te A) mali açıdan kabul edilebilir.
- Bu durumu ekranda yeniden üretmedim (DENENMEYEN); görüş karar metnindeki örneğe dayanır.

### S-BRLD-2 — Şüpheli payı birden çok kaleme düşen caride devirden sonra yaşlandırma dilimleri

- VUK md. 323: "Bu karşılığın hangi alacaklara ait olduğu karşılık hesabında gösterilir." https://www.mevzuat.gov.tr/MevzuatMetin/1.4.213.pdf (erişim 11.12.2026).
- Kanun karşılığın alacak (kalem) bazında izlenmesini istiyor. Bu, A'yı (şüpheli devir satırının kalemlere bölünmesi) destekler: hangi faturanın ne kadarının şüpheli olduğu devirde kaybolmaz.
- Ancak bugünkü toplam, şüpheli sütunu, bakiye ve defter iki dosyada aynı. Karşılığın hangi alacağa ait olduğu da arşivde (2026 kayıtlarında) duruyor.
- Bu yüzden 2.5.2 için C (BİLİNEN SINIR) kabul edilebilir. 2.5.3'te A'nın, VUK 323'teki "hangi alacağa ait" şartı gerekçesiyle yeniden ele alınmasını öneririm.
- Ekranda yeniden üretmedim (DENENMEYEN).

### KS39-1 — Kilit geri alınıp yeniden konunca kilitten sonraki POS iadesinin ayrı kalemi

- Mevzuatta doğrudan karşılığı yok. Dayanak: GÖRÜŞ.
- Dönem Kilidi bir iç kontroldür. Gösterimin kilidin BUGÜNKÜ hâline bakması (A) tutarlı ve tekrarlanabilir: aynı kilit → aynı görünüm. B'de görünüm geçmiş işlem sırasına bağlı kalır, bu da denetimde açıklanması zor bir durumdur.
- Üç seçenekte bakiye, gecikmiş ve defter aynı. A'yı (programın bugünkü davranışı) destekliyorum.
- Ekranda yeniden üretmedim (DENENMEYEN).

### B-5 — Devri Yenile'de yeniden yazılan açılış fişi AYNI numarayı (2027-000001) alıyor

- Gördüm: Yenile sonrası açılış fişi yine 2027-000001, tutarları yeni.
- VUK md. 183: yevmiye "tarih sırasiyle ve madde halinde tertipli" olur, sayfaları müteselsil numaralıdır. https://www.mevzuat.gov.tr/MevzuatMetin/1.4.213.pdf (erişim 11.12.2026).
- Açılış maddesinin yılın ilk maddesi olarak aynı numarayla kalması sırayı bozmaz. Yeni numara verip eskisini boş bırakmak sıra boşluğu yaratırdı. Bu yüzden aynı numara uygundur (GÖRÜŞ).
- Şart: Ocak yevmiyesi basılmış ya da e-Defter beratı alınmışsa, açılış tutarının değişmesi bir düzeltme işlemidir. Program Yenile uyarısında beyanname / e-Defter etkisini zaten söylüyor (gördüm).
- e-Defter'de yeniden yazılan maddenin nasıl düzeltileceği (e-Defter Uygulama Kılavuzu / Genel Tebliğ) — DOĞRULANMADI (resmî metni bu oturumda okumadım).
- Değişikliğin izini sürmek için Devir Raporu'na "Yenileme: … tarihinde, gerekçe …" satırı yazılması iyi olur. 2.5.3 önerisi, GÖRÜŞ.

## DERS 57 TABLOSU (getComputedStyle; aynı satırdaki komşuyla)

| Ekran | Denetim | Yazı ailesi / punto | Yükseklik | Köşe | Komşusuyla | Not |
|---|---|---|---|---|---|---|
| Tahsilat penceresi (arşiv faturası) | seçiciler ve kutular | DM Sans 14 px | 44 px | 10 px | uyumlu | — |
| Tahsilat penceresi | düğmeler | 13 px | 40 px | — | uyumlu | — |
| KDV Mahsup Fişi Oluştur | dönem seçicisi | 12,5 px | 32 px | — | FARKLI | form seçicileri 14 px / 44 px — UX-11 |
| KDV Mahsup Fişi Oluştur | düğmeler | 13 px | 40 px | — | uyumlu | — |
| Rapor Merkezi | tarih kutuları, seçiciler | 12,5 px | 32 px | 9 px | uyumlu | Ön İzle 12 px / 32 px; dönem çipleri 12 px / 28 px (hap) |
| Cari sayfası | Tahsilat Dönemi seçicisi, tarih kutusu, öbür süzgeçler | 13 px | 36 px | 9 px | uyumlu (çerçeve rgb(217,230,222) aynı) | Yazdır Manrope 12,5 px (önceden de) |
| Sistem › Dönem Kilidi | tarih kutusu ↔ düğmeler | 14 px | 46 px ↔ 40 px | — | FARKLI | UX-11; önceki sürümde de var mı DOĞRULANMADI |
| Devri Geri Al penceresi | kutu / metin alanı / düğmeler | — | 44 / 96 / 40 px | — | uyumlu | — |
| Yıl Sonu Devri durum satırı | satır düğmeleri | 12 px | 32 px | — | uyumlu | — |

Kanıt: goruntu/olc3-01-rm-tahsilat.png, olc5-01-cari-tahsilat-donemi.png, olc6-01-sistem-kilit.png, art1-01-tah-pencere.png, kdv7-02-mahsupocak.png. Sayısal çıktılar o koşuların konsol çıktısında; ayrı dosyaya yazılmadı.

## DOĞRULANMADI

- UX-4: 00:31 / 03:31 saat farkının gerçek kurulumda (Türkiye saat dilimi) görünüp görünmediği. Test ortamı UTC, ders 14.
- Lisans deneme bandının "salt okunur" demesine rağmen yazmanın çalışması: test ortamı yapısı (lisans servisi kapalı). Bulgu sayılmadı.
- Muhasebe Sistemi Uygulama Genel Tebliği (Sıra No 1, TDHP, 590 / 690 / 692 işleyişi): resmî metni bu oturumda okuyamadım. Kapanış maddelerinin TDHP sırasına uygunluğu bilgime dayanır.
- e-Defter'de yenilenen açılış maddesinin düzeltilmesi (B-5).
- 2.5.1 verisinde devir öncesi Aralık mahsupsuz durmasının ileti metni: API yapısı yüzünden okunamadı. Mahsuptan sonra durduran neden 0 görüldü.
- Dönem Kilidi tarih kutusu yükseklik farkının önceki sürümde de olup olmadığı.

## DENENMEYEN (nedeniyle)

- Kesinti: 11.12.2026 ~00:24 UTC'de kapsayıcı yeniden başladı. Açtığım sunucular ve tarayıcı kapandı. O ana kadarki karşılaştırma (27 rapor, 55 dosya) dosyadaydı; yarım çıktı yoktu. Sunucular aynı veriyle yeniden açıldı, kesilen yürüyüş olmadığı için yeniden koşulan adım yok.
- Devri Yenile'nin 2 saatlik süre aşımı: sahte saatle beklemek süre kısıtına sığmadı. Vazgeç DENENDİ, doğru.
- İki sekmede aynı anda devir / Geri Al (tam iki sekme testi): yalnız Yenile sırasında başka sayfadan yazma denendi.
- Formlarda klavye (Tab) ve insan hızında giriş: zaman; formlar araçla dolduruldu.
- Devir Raporu PDF çıktısı: yalnız Excel ön izlemesi indirildi (dv5-devir-raporu-onizleme.xlsx).
- 002'de devrin uygulanması: yalnız Ön İzleme.
- 2.5.1 verisinde Sadece Bakiye seçeneği, Geri Al ve Yenile: yalnız Borç ve Alacakları Aktar.
- S-BRLD-1, S-BRLD-2 ve KS39-1 örneklerinin ekranda yeniden üretilmesi: görüş karar metnindeki örneklere dayanır.
- Muhasebe rolünün ekran yürüyüşü: yalnız API ile.
- Windows, gerçek Türkiye saat dilimi, gerçek lisans: test ortamı dışı.
- Grup Özeti ve Tahsilat Dönemi'nin devirli dosyadaki işlevi: yalnız görünüm ölçümü yapıldı; sayıları 27 raporluk karşılaştırmada (Grup Bazında Tahsilat) AYNI.

## OKUNAN DOSYALAR

- /home/user/ofis---y-netimi/docs/devir/2.5.2-DEVAM/ms-ux-son-istem.txt
- /home/user/ofis---y-netimi/docs/devir/2.5.2-DEVAM/ms-ux-son-kararlar.md (katlanmış kopyası kendi klasörümde)
- /home/user/ofis---y-netimi/CLAUDE.md
- /home/user/ofis---y-netimi/docs/erp/MALI-MUSAVIR-AJANI.md
- /home/user/ofis---y-netimi/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md
- /home/user/ofis---y-netimi/docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html ('Yıl Sonu Devri' ve ilgili bölümler, metne çevrilmiş kopya)
- /home/user/ofis---y-netimi/docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md, -EK-1.md, -EK-2.md, -EK-2B.md (ilgili bölümler)
- /home/user/ofis---y-netimi/docs/devir/2.5.1-DEVAM/ms-kararlar.md ve m2-kararlar.md (ilk 60 katlanmış satır)
- /home/user/ofis---y-netimi/docs/devir/DEVIR-PLANI.md (başlıklar ve ilk 160 satır)
- Resmî mevzuat: VUK (1.4.213.pdf) md. 175, 183, 185, 186, 192, 215, 219, 323; KDV Kanunu (1.5.3065.pdf) md. 29/3, 35 — mevzuat.gov.tr, erişim 11.12.2026.
- Kod, test, git geçmişi, başka ajanların dosyaları OKUNMADI. Başlatıcı arac/baslat.mjs yalnız çalıştırıldı.
