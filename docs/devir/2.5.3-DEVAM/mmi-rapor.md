# MM-İ — Mali müşavir incelemesi (2.5.3) — RAPOR

Mali müşavir ajanı yazdı (12.12.2026). Kodu görmedim; programı ekrandan (Playwright, sahte saat) ve kullanıcıya açık API'yi kara kutu olarak kullandım.
**Bu rapor lisanslı bir SMMM'nin görüşü ya da onayı yerine geçmez; mevzuat yorumunda yanılabilirim.**

Taban: kendi çalışma ağacım `t253-taban` = 2b3282a3a (yayındaki 2.5.2 kodu). Veri: `/root/destek-ortam/mmi/veri1` (sahte saat 20.03.2026) ve
`/root/destek-ortam/mmi/veri2` (12.02.2026 → 05.03.2026). Lisans servisi ölü adres; e-Belge entegratör ayarı girilmedi (bütün faturalar Kâğıt Belge, FIS serisi).

## SONUÇ (özet)

Yedi konunun yedisi de ekrandan ölçüldü. Girdi dosyasındaki beş iddianın beşi DOĞRULANDI (iptal ters kayıt yazmıyor — madde tamamen siliniyor;
Alacak Yaz 770.90 / Borç Yaz 602.90; hizmet satışı "600 Yurt İçi Satışlar (Stok)"; gider türü listesinde finansman türü yok; Değersiz Alacak'ın KDV payı
ayrılmıyor), bir iddia KISMEN ÇÜRÜDÜ: Banka "Diğer Gider"in varsayılanı sunucuda 659 ama ekrandan girişte (tür "Diğer Gider" seçilince) **653 Komisyon
Giderleri**'ne yazılıyor (iddia dışı program hatası, ORTA). "Tanınmayan / boş gider türü → 770.90" önerisi uygulanmamış: 770'e düşüyor. Kullanıcıya
**6 soru** (S-MMI-1…5 ve 7); F-7 için soru yok, kararın yeterli olması bir koşula bağlı (653 hatası). Sınıflar: YÜKSEK 1, ORTA 4, DÜŞÜK 3.

Önemli not: 2.5.2'de **Gelir Tablosu, Bilanço ve Büyük Defter raporu yok** (Raporlar → Tüm Raporlar, 64 rapor; Ana Defter bölümünde yalnız Hesap Planı Mizanı,
Yevmiye Defteri, Defter Mutabakatı, Mutabakat Günlüğü). Gelir Tablosu satırları bu yüzden MSUGT biçimine (kural kitabı §7.1) göre yazıldı.
Yevmiye Defteri ekranı hesabın yalnız KODUNU gösterir (alt hesap .90 görünür), ADINI Hesap Planı Mizanı'ndan okudum (Mizan alt hesapları ana hesapta toplar).

---

## Konu 1 — Fatura İptal Et: iptal edilen faturanın defterdeki izi (öncelik 1)

**(a) Programda bugün ne oluyor (ölçüldü)**

Deneme 1 (veri1, saat 20.03.2026):
1. Fatura → + Yeni Fatura → Hizmet Satışı; cari Alfa Ticaret A.Ş.; tarih 05.03.2026; "Danışmanlık Hizmeti" 10.000 + %20 KDV; Açık Hesap → Faturayı Kaydet → FIS2026000000001, 12.000.
2. Yevmiye Defteri (Bu Yıl): Madde 1, Satır 3 — 05.03.2026 Satış faturası FIS2026000000001: **B 120 12.000 / A 600 10.000 / A 391 2.000** (ekran `rapor-y1.png`).
3. Fatura kartı → İptal Et → neden "Müşteri siparişi iptal etti" → İptal Et. Kart: "20.03.2026 … tarihinde iptal edildi … etkileri geri alındı" (`iptal-A-sonra.png`).
4. Yevmiye Defteri: **Madde 0, Satır 0 — "Bu dönemde kayıt yok"**; Hesap Planı Mizanı: kayıt yok (`rapor-y2.png`). Ters kayıt YOK; 05.03 maddesi defterden tamamen kalktı.

Deneme 2 (veri2 — ay değişimi + KDV mahsubu):
1. Saat 12.02.2026: alış (Gama, GT-0201, 11.02, Bakım ve Onarım 2.000 + 400 KDV) ve satış (Epsilon, FIS2026000000001, 10.02, 5.000 + 1.000 KDV).
2. Saat 05.03.2026: Raporlar → KDV Özeti → KDV Mahsup Fişi Oluştur → Şubat 2026 → fiş 28.02: **B 391 1.000 / A 191 400 / A 360 600** (`kdv-k1-mahsup.png`).
   (Şubat beyannamesinin 600 TL ödenecek KDV ile verildiğini varsayıyorum.)
3. 05.03.2026'da Şubat tarihli satış faturasını İptal Et.
4. Yevmiye (Bu Yıl): 10.02 satış maddesi **Şubat'tan silindi**; kalanlar: 11.02 alış (B 770 2.000, B 191 400 / A 320 2.400) ve 28.02 mahsup fişi (B 391 1.000 / A 191 400 / A 360 600)
   (`rapor-v2y1.png`). Mizan: **391 Hesaplanan KDV BORÇ bakiyesi 1.000**, 360 alacak 600, 600 hesabı yok (`rapor-v2m1.png`).
5. KDV Özeti: Şubat'ı bugünkü kayıtlarla yeniden hesaplıyor — Hesaplanan KDV 0, İndirilecek 400, Sonraki Döneme Devreden 400; not: "Mahsuptan Sonra Değişen Ay:
   Şubat 2026 (mahsup fişi güncel değil — mahsubu geri alıp yeniden mahsup edin)" (`kdv-k2.png`). Mart'ta hiçbir düzeltme satırı yok.
6. Kâğıt belgede iptale tarih sınırı yok: 15 gün (deneme 1) ve ay aşırı (deneme 2) iptaller kabul edildi. Kılavuza göre yalnız Dönem Kilidi engeller (kilitli dönemi DENEMEDİM).

Sonuç: iddia DOĞRULANDI — iptal ters kayıt yazmıyor; faturanın maddesi kendi (geçmiş) tarihinden siliniyor. Bu, kural kitabının G-7 / F-15 kuralıyla
aynıdır ("madde hiç yok sayılır"); yani programın hatası değil, **kuralın kendisi** mevzuat açısından tartışmalı.

**(b) Mevzuat**
- VUK md. 217 (Yanlış kayıtların düzeltilmesi): "Yevmiye defteri maddelerinde yapılan yanlışlar ancak muhasebe kaidelerine göre düzeltilebilir. … Defterlere
  geçirilen bir kaydı kazımak, çizmek veya silmek suretiyle okunamaz bir hale getirmek yasaktır." — https://www.mevzuat.gov.tr/mevzuatmetin/1.4.213.pdf (erişim 12.12.2026).
- VUK md. 219 (kayıt zamanı: 10 gün; fişle yürütülen kayıtta 45 gün) — aynı bağlantı. Programın yevmiyesi yasal defter değildir (kitap §7.5 (1)), ama mali
  müşavir bu yevmiyeyi e-Defter'e aktarırsa geçmiş ayın kaydı aktarımdan sonra değişmiş olur.
- KDVK md. 35: "… işlemin gerçekleşmemesi, işlemden vazgeçilmesi veya sair sebeplerle matrahta değişiklik vukubulduğu hallerde, vergiye tabi işlemleri yapmış
  olan mükellef bunlar için borçlandığı vergiyi … **değişikliğin vukubulduğu dönem içinde** düzeltilir." — https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3065.pdf (erişim 12.12.2026).
- e-Arşiv / e-Fatura iptal düzeni (VUK Genel Tebliği 509; e-Arşiv'de 8 gün; Temel e-Faturada iptal portalı, Ticari'de RED yanıtı): **DOĞRULANMADI**
  (gib.gov.tr bu oturumun ağından erişilemedi; ikincil kaynak: https://www.muhasebenews.com/e-fatura-iptali-nasil-yapilir/ , erişim 12.12.2026).

**(c) Yaygın uygulama** — GÖRÜŞ. Logo belgesi (docs.logo.com.tr) bu oturumun ağından açılamadı; Mikro, Netsis, Luca, Zirve, ETA, Wolvox belgesi bulunamadı.
İkincil kaynak (muhasebe yayını, program değil): reddedilen / iptal edilen faturanın kayda alınmışsa "muhasebe kayıt ve düzeltme kurallarına göre ters kayıtla"
düzeltileceği yazılıyor — https://www.muhasebenews.com/e-fatura-iptali-icin-alternatif-yontemlerden-bazilari/ (erişim 12.12.2026). Benim görüşüm: ticari
programlarda iptal edilen belgenin muhasebe fişi, fiş henüz deftere (e-Defter) aktarılmamışsa silinir, aktarılmışsa ters fişle kapatılır; DOĞRULANMADI.

**(d) Sınıf: YÜKSEK.** Etkisi: (1) KDV — mahsubu yapılmış (beyan edilmiş) ayın 391'i program içinde değişiyor; KDV Özeti verilmiş beyannameyle uyuşmuyor ve
"mahsubu geri al" yönlendirmesi beyan edilmiş ayı yeniden yazdırıyor; KDVK 35'e göre düzeltme iptal ayında olmalıydı. (2) Defter — geçmiş ayın yevmiye
maddesi iz bırakmadan kayboluyor (VUK 217 ilkesi); 391 hesabında ters (borç) bakiye. (3) Müşteri — cari ekstresinde iptal izi var, defterde yok.

**(e) Soru: S-MMI-1** (Soru Metinleri bölümünde).

---

## Konu 2 — Cari kartındaki "Alacak Yaz" / "Borç Yaz" karşı hesapları (öncelik 2)

**(a) Ölçüldü (veri1)** — cari kartı → Borç Yaz / Alacak Yaz (formda yalnız Tutar, Tarih, Vade, Beklenen Ödeme, Açıklama; KDV ve hesap seçimi YOK):

| Tarih | Cari (tür) | İşlem | Tutar | Yevmiye (ekran) |
|---|---|---|---|---|
| 12.03 | Beta (müşteri) | Borç Yaz "Ek hizmet bedeli farkı" | 3.250 | B 120 3.250 / A **602.90** 3.250 |
| 15.03 | Beta (müşteri) | Alacak Yaz "Fiyat indirimi" | 1.750 | B **770.90** 1.750 / A 120 1.750 |
| 16.03 | Gama (tedarikçi) | Alacak Yaz "Nakliye hizmeti" | 2.480 | B **770.90** 2.480 / A 320 2.480 |
| 17.03 | Gama (tedarikçi) | Borç Yaz "Tedarikçiden alınan prim" | 640 | B 320 640 / A **602.90** 640 |

(`rapor-y3.png`; Mizan `rapor-m3.png`: 602 "Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları)" 3.890 alacak; 770 "Genel Yönetim Giderleri" 4.230 borç.)
İddia DOĞRULANDI; müşteri / tedarikçi ayrımı yok. Ek gözlem: Alacak Yaz formunun yardım metni **"Siz cariye borçlanırsınız (ör. alınan mal, hizmet faturası)"**
diyor (`cari-beta-alacak-form.png`) — faturalı alımı Alış Faturası yerine Alacak Yaz ile girmeye yönlendiriyor; bu yolda KDV (191) hiç ayrılmaz, gider 770.90'a düşer.

**(b) Mevzuat**
- TDHP (MSUGT Sıra No 1, RG 26.12.1992 / 21447 mük.): 611 Satış İskontoları, 602 Diğer Gelirler, 770 Genel Yönetim Giderleri, 649 Diğer Olağan Gelir ve Kârlar —
  resmî metin **DOĞRULANMADI** (mevzuat.gov.tr'de tebliğ metnine ulaşılamadı; ikincil: https://www.alomaliye.com/2000/12/16/2-seri-no-lu-muhasebe-sistemi-uygulama-genel-tebligi/ , erişim 12.12.2026).
- KDVK md. 35 (matrah değişikliği — fiyat indirimi KDV'yi düzeltmek için belgeyle olmalı): bağlantı yukarıda.
- VUK md. 322 (değersiz alacak yalnız kazai hüküm / kanaat verici vesikayla gider): https://www.mevzuat.gov.tr/mevzuatmetin/1.4.213.pdf (erişim 12.12.2026). Belgesiz
  "alacaktan vazgeçme" bu kapsamda değildir; vergi açısından kanunen kabul edilmeyen gider olabilir — GÖRÜŞ.

**(c) Yaygın uygulama** — GÖRÜŞ (program belgesi okunamadı). Yaygın programlarda cari "borç / alacak dekontu" kullanıcıya karşı hesabı seçtirir ya da
tanımlı bir varsayılan muhasebe koduna bağlar; sabit tek hesap kullanmaz.

**(d) Sınıf: ORTA.** Dönem kârı değişmez ama Gelir Tablosu sınıflaması yanlış olabilir: müşteriye verilen indirim "Faaliyet Giderleri"nde (770) görünür, "Satış
İndirimleri"nde (611) değil; tedarikçiden alınan prim "Brüt Satışlar"da (602) görünür. Yardım metni KDV indirimini kaybettirebilir (beyanname).

**(e) Soru: S-MMI-2.**

---

## Konu 3 — Hizmet (stoksuz kalem) satışının hesabı ve adı (öncelik 3)

**(a) Ölçüldü:** Hizmet Satışı senaryosu, kalem "Danışmanlık Hizmeti" (stokta yok) → yevmiye A **600** 10.000; Hesap Planı Mizanı'nda hesap adı
**"600 Yurt İçi Satışlar (Stok)"** (`rapor-m1.png`). Aynı şey Delta'ya "Proje Hizmeti" 8.400 satışında (A 600 8.400). İddia DOĞRULANDI: hesap KODU doğru (600),
ADI yanlış yönlendiriyor. Ek: 602'nin adı "Diğer Gelirler (**Hizmet**, Taksitli Satış, Kayıt Tahsilatları)" — fatura ile yapılan hizmet satışı 602'ye gitmediği
hâlde adında "Hizmet" geçiyor; mali müşavir hizmet gelirini 602'de arar.

**(b) Mevzuat:** TDHP'de 600 hesabının adı "Yurt İçi Satışlar"; açıklamasına göre esas faaliyet konusu mal VE hizmet satışları — resmî metin **DOĞRULANMADI**
(ikincil: https://www.muhasebenews.com/hizmet-geliri-faturasini-hangi-hesapta-takip-etmeliyiz/ , erişim 12.12.2026).

**(c) Yaygın uygulama:** GÖRÜŞ — yaygın programlar hesap planını TDHP adıyla getirir; mal / hizmet ayrımı alt hesapla (600.01 / 600.02 gibi) yapılır.

**(d) Sınıf: DÜŞÜK** (tutar ve hesap kodu doğru; yalnız ad — mali müşavirin okuyuşunu ve aktarımı yanıltabilir).

**(e) Soru: S-MMI-3** (yalnız ad; tutar / fiş değişmez — kullanıcı isterse "böyle kalsın").

---

## Konu 4 — Fatura gider türü → hesap (öncelik 4)

**(a) Ölçüldü (veri1):** Fatura → + Yeni Fatura → Hizmet ve Gider Alışı formunda her satırda "Gider Türü" kutusu; **17 seçenek, varsayılan "Diğer Giderler"**
(boş bırakılamaz) (`k10-gideralis.png`). Her tür için Gama'dan ayrı fatura (19.03.2026, farklı tutar, %20 KDV) girdim (ilk Kira faturası ekrandan, kalanlar
kullanıcıya açık API ile); yevmiye `cikti/yevmiye-veri1-gider-turleri.txt`, Mizan `rapor-m4.png`:

| Gider Türü | Tutar | Gider hesabı |
|---|---|---|
| Kira | 9.000 (ekrandan) ve 1.010 | 770 |
| Elektrik, Su ve Doğalgaz | 1.020 | 770 |
| İnternet ve Telefon | 1.030 | 770 |
| Kırtasiye ve Ofis Malzemesi | 1.040 | 770 |
| Yakıt ve Ulaşım | 1.050 | 770 |
| Bakım ve Onarım | 1.060 | 770 |
| Danışmanlık, Muhasebe ve Hukuk | 1.070 | 770 |
| Yemek ve İkram | 1.080 | 770 |
| Sigorta | 1.090 | 770 |
| Yazılım ve Abonelik | 1.100 | 770 |
| Temizlik ve Güvenlik | 1.110 | 770 |
| Reklam ve Pazarlama | 1.120 | 760 |
| Nakliye ve Kargo | 1.130 | 760 |
| Demirbaş (Bilgisayar, Mobilya, Cihaz) | 1.140 | 255 |
| Banka Masrafları | 1.150 | 770 |
| POS ve Ödeme Kuruluşu Komisyonları | 1.160 | 653 |
| Diğer Giderler (varsayılan) | 1.170 | 770 |
| (API) tür boş | 1.180 | 770 |
| (API) tanınmayan değer | 1.190 | 770 |

Her faturada KDV 191'e, toplam 320'ye. Bulgular: (1) **finansman türü yok** (kredi / leasing / faktoring faizi faturası → 780 seçilemez) — iddia DOĞRULANDI;
(2) **boş ve tanınmayan tür 770'e** düşüyor, 770.90'a değil — M14 / EK-2 S.38 ("eşlemede olmayan değer → 770.90") uygulanmamış; (3) "Ceza / Gecikme Zammı" (689)
türü yok; (4) POS komisyonu 653'e (MSUGT'de "Diğer Faaliyetlerden Olağan Gider ve Zararlar" grubu) gidiyor — kural kitabı bu konuda "uygulama birliği yok" diyor,
soru yazmadım; (5) VUK 313 haddi altı demirbaşı doğrudan gider yazma türü yok (255'e gider).

**(b) Mevzuat:** TDHP 780 Finansman Giderleri / 653 Komisyon Giderleri / 689 Diğer Olağandışı Gider ve Zararlar açıklamaları — **DOĞRULANMADI** (resmî tebliğ metni
açılamadı). Finansman giderinin ayrı izlenmesinin vergi önemi (KVK md. 11/1-i ve GVK md. 41/9 finansman gider kısıtlaması) — **DOĞRULANMADI** (madde metnini açmadım).
KDVK md. 30 (indirilemeyecek KDV; (e) bendi değersiz alacak) — https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3065.pdf (erişim 12.12.2026).

**(c) Yaygın uygulama:** GÖRÜŞ — yaygın programlarda masraf / hizmet kartına muhasebe kodu tanımlanır, finansman masrafı ayrı kartla 780'e bağlanır.

**(d) Sınıf: ORTA** (finansman türünün yokluğu: Gelir Tablosu'nda finansman gideri "Faaliyet Giderleri"nde görünür; vergi açısından finansman giderinin ayrı
izlenmesi gerekir); boş / tanınmayan türün 770'e düşmesi **DÜŞÜK** (dönem kârı ve Gelir Tablosu grubu aynı, yalnız .90 dipnotu kaybolur).

**(e) Soru: S-MMI-4.**

---

## Konu 5 — Değersiz Alacak'ın KDV payı (KDVK 29/4) (öncelik 5)

**(a) Ölçüldü (veri1):** Delta Yapı A.Ş.: Hizmet Satışı 08.03.2026 FIS2026000000002, 8.400 + 1.680 KDV = 10.080 (B 120 10.080 / A 600 8.400 / A 391 1.680);
10.03 Şüpheli Alacağa Al 10.080 (Dava) → B 128 / A 120 10.080; 12.03 Karşılık Ayır 6.000 → B 654 / A 129 6.000; 20.03 Değersiz Alacak Yaz 10.080 →
**B 129 6.000, B 659 4.080 / A 128 10.080** (`cikti/yevmiye-veri1-tum.txt`, form `sup-degersiz-form.png`). KDV payı 1.680 191'e AYRILMADI — iddia DOĞRULANDI.
Kılavuzda not var: "Değersiz alacağın KDV payının indirimi (KDVK 29/4) program tarafından yapılmaz; mali müşaviriniz elle kaydeder."

**(b) Mevzuat (DOĞRULANDI, resmî metin):**
- KDVK md. 29/4 (Ek: 29/3/2018-7104/8 md.): "Vergi Usul Kanununun 322 nci maddesine göre değersiz hale gelen alacaklara ilişkin hesaplanan ve beyan edilen katma değer
  vergisi, alacağın zarar yazıldığı vergilendirme döneminde indirim konusu yapılabilir (Şu kadar ki Vergi Usul Kanununun 323 üncü maddesine göre karşılık ayrılmak
  suretiyle gelir veya kurumlar vergisi matrahının tespitinde gider olarak dikkate alınan katma değer vergisinin bu fıkra kapsamında indirim konusu yapılabilmesi için
  gelir veya kurumlar vergisi matrahının tespitinde gelir olarak dikkate alınması şarttır.)."
- KDVK md. 30/e (Ek: 7104/9 md.; yürürlük 1/1/2019 — dipnot 87): alıcı tarafında "değersiz hale gelen alacaklara ilişkin alıcı tarafından ödenmeyen katma değer vergisi" indirilemez.
  Kaynak: https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3065.pdf (erişim 12.12.2026). (29/4'ün yürürlük dipnotunu metinde ayrıca okuyamadım — DOĞRULANMADI.)
- VUK md. 322 (değersiz alacak: kazai hüküm ya da kanaat verici vesika; "mukayyet kıymetleriyle zarara geçirilerek yok edilirler") ve md. 323 (şüpheli alacak; 2026 tutarı
  25.000 TL, 588 Sıra No.lu VUK GT dipnotu) — https://www.mevzuat.gov.tr/mevzuatmetin/1.4.213.pdf (erişim 12.12.2026).
- Koşullar (metinden): (1) alacak VUK 322'ye göre değersiz olmalı (program bunu bilmez — kullanıcının beyanı); (2) KDV "hesaplanan ve beyan edilen" olmalı (faturalı
  satıştan doğan alacak; Borç Yaz / açılış bakiyesi gibi faturasız alacakta pay yok); (3) indirim "zarar yazıldığı dönemde"; (4) karşılık ayrılıp KDV gider yazıldıysa o KDV gelir
  yazılmalı. KDV beyannamesinde hangi satıra yazılacağı ve KDV Genel Uygulama Tebliği'ndeki kayıt örneği — **DOĞRULANMADI** (gib.gov.tr erişilemedi).

**(c) Yaygın uygulama:** GÖRÜŞ (program belgesi bulunamadı).

**(d) Sınıf: ORTA** (özellik eksikliği; kılavuz notu var; elle düzeltme gerekir — 1.680'lik indirim program dışında kalırsa KDV Özeti ve 191 eksik).

**(e) Soru: S-MMI-5** — 2.5.1 kararı S-MS251-2 = A (sonraki sürümde seçenek) VERİLDİ; mevzuat dayanağı artık doğrulandı. Soru yalnız uygulamanın ayrıntısı içindir.

---

## Konu 6 — Banka "Diğer Gider" 659 varsayılanı (öncelik 6; KARAR VERİLDİ: F-7 = A)

**(a) Ölçüldü (veri1):**
1. Banka → Hareketler → + Diğer İşlem: form **İşlem Türü "Diğer Gelir"** ile açılıyor; hesap kutusu "Gelişmiş Seçenekler" (kapalı) altında, değeri 649 (`banka4-acilis.png`).
2. İşlem Türü klavyeyle "Diğer Gider" seçildi: kapalı bölmedeki hesap kutusu **"653 · Komisyon Giderleri"**ne geçti (seçenekler 653 / 656 / 659 / 770 / 780; ilk seçenek
   seçili kalıyor) (`banka4-digergider-653.png`).
3. 19.03 "Mart ofis kirası (faturasız)" 9.000 Kaydet → yevmiye **B 653 9.000 / A 102.01 9.000** (`cikti/yevmiye-veri1-tum.txt`).
4. Karşılaştırma (kara kutu API, hesap verilmeden): 20.03 1.234 → **B 659** / A 102.01 (`rapor-y6.png`). Yani sunucunun varsayılanı 659; ekrandan girişte gönderilen hesap 653.

Sonuç: F-7 kararının dayanağı ("varsayılan 659") ekrandan girişte geçerli DEĞİL — **iddia dışı program hatası (ORTA)**, aşağıda "Programın hataları" bölümünde.

**(b) Mevzuat:** TDHP 659 "Diğer Olağan Gider ve Zararlar" (esas faaliyet dışı), 770 Genel Yönetim Giderleri — resmî metin DOĞRULANMADI. Kira, elektrik gibi
giderler esas faaliyetin genel yönetim gideridir (770) — GÖRÜŞ.

**(c) Yaygın uygulama:** kural kitabı KG-22: "programlar arasında birlik yok" — GÖRÜŞ.

**(d) Görüş (karar yeterli mi):** F-7 = A (659 kalır + formda ipucu "Kira, elektrik gibi genel giderlerde 770 seçin") **iki koşulla yeterli**: (1) 653 hatası
düzeltilir (Diğer Gider seçilince 659 gelir); (2) ipucu ve hesap kutusu "Gelişmiş Seçenekler"in DIŞINDA, görünür olur — bugün kutu kapalı bölmede olduğundan
kullanıcı hangi hesaba yazıldığını görmüyor; ipucu kapalı bölmede kalırsa etkisiz olur. Gerekçe: dönem kârı değişmez; yanlış seçimde gider "Faaliyet Giderleri"
yerine "Diğer Faaliyetlerden Olağan Gider ve Zararlar"da görünür (faaliyet kârı şişer) — mali müşavir yıl sonunda düzeltebilir; kalıcı dipnot §7.5 (3) zaten var.
**Kararın yeniden açılmasını önermiyorum** (soru yazmadım); (1) ve (2) programın / görünümün düzeltmesidir, defter kuralı değildir.

---

## Konu 7 — Değersiz Alacak yazılmış caride "son bakiye eksiye düşmesin" (öncelik 7; GÖRÜŞ)

**(a) Ölçüldü (veri1, Delta — bakiye 0 iken):**
1. FIS2026000000002 (10.080) İptal Et → **REDDEDİLDİ**, açık Türkçe ileti: "Fatura iptal edilemez: bu caride 20.03.2026 tarihli 10.080,00 TL Değersiz Alacak satırı var;
   iptalden sonra cari 10.080,00 TL alacaklı (eksi bakiye) olurdu … Ne yapmalı: … Hiçbir şey kaydedilmedi." (`iptal-delta-sonra.png`).
2. Alacak Yaz 500 (20.03, "Sonradan verilen indirim") → **KABUL**; cari 500 alacaklı (eksi), defter B 770.90 500 / A 120 500 (2.5.1 S-M2T5-1 = A çizgisi: yeni Alacak Yaz kapsam dışı).

**(b) Mevzuat:** VUK md. 322 — değersiz alacak "mukayyet kıymetiyle" zarara geçirilir; zarar yazılan tutar alacağın kayıtlı değerini aşamaz (metinden çıkarım; GÖRÜŞ).

**(c) Görüş:** "Geçmişi değiştiren" işlemlerde (iptal, iade, tutar düşürme, silme) ret kuralı yerindedir: değersiz yazılan zarar, sonradan ortadan kalkan bir alacağa
dayanmış olur. Yeni Alacak Yaz serbest kalmalı (aynı kişi tedarikçi de olabilir, gerçek borç doğabilir). Ancak Alacak Yaz, değersiz yazılmış alacağa ilişkin bir
"indirim / vazgeçme" ise ortada yeni bir olay yoktur (alacak zaten zarar yazıldı); kayıt hiç yapılmamalıdır — bugün ise cariye 500 TL borçlu görünür ve 770.90'a
ikinci kez gider yazılır. Program bu iki durumu ayırt edemez; en küçük öneri: Değersiz'li caride eksiye düşüren yeni Alacak Yaz'da **uyarı + onay**. Sınıf **DÜŞÜK** (uç durum).

**(e) Soru: S-MMI-7** (uç durum seçeneğiyle).

---

## Programın hataları (iddia dışı)

**H-1 — ORTA — Banka → + Diğer İşlem → İşlem Türü "Diğer Gider" seçilince hesap 653 Komisyon Giderleri oluyor (beklenen 659).**
Adımlar: Banka → Hareketler → + Diğer İşlem → İşlem Türü'nde Diğer Gider (klavye ya da fare) → Tutar 9.000, Tarih 19.03.2026 → Kaydet.
Beklenen (kural kitabı K-12, F-7 kararı, sunucunun hesap verilmeyen istekteki davranışı): B 659 9.000 / A 102.01 9.000. Görülen: **B 653 9.000** / A 102.01 9.000.
Hesap kutusu "Gelişmiş Seçenekler" kapalıyken görünmüyor. Etkisi: Mizan'da Komisyon Giderleri şişer (POS komisyonları da 653'te — iki farklı nitelik aynı hesapta);
Gelir Tablosu grubu (G) ve kâr aynı. En küçük öneri: tür "Diğer Gider"e geçince hesap 659'a kurulsun (ve "Diğer Gelir"e dönünce 649); hesap ve ipucu görünür olsun.
Ekran görüntüsü: `ekran/banka4-acilis.png`, `ekran/banka4-digergider-653.png`. (Kasa'daki benzer formu DENEMEDİM.)

**H-2 — DÜŞÜK — Boş / tanınmayan gider türü 770'e düşüyor (karar EK-2 S.38 / E17: tanınmayan → 770.90).** Ekrandan girişte tür boş bırakılamadığından yalnız eski veri /
API yolunu etkiler. Sonraki sürüm.

---

## SORU METİNLERİ (kullanıcıya aynen gösterilebilir)

**S-MMI-1 — İptal edilen faturanın defterdeki izi (YÜKSEK; para / KDV kuralı — ders 43)**
Bugün: Fatura İptal Et, faturanın yevmiye maddesini kendi tarihinden SİLİYOR, ters kayıt yazmıyor. Örnek: 10.02 tarihli 5.000 + 1.000 KDV satış faturası, Şubat KDV
mahsubu (ödenecek 600) yapıldıktan sonra 05.03'te iptal edildi → Şubat yevmiyesinden satış maddesi kayboldu, mahsup fişi kaldı; Mizan'da 391 Hesaplanan KDV 1.000
BORÇ bakiye verdi; KDV Özeti Şubat'ı 391 = 0 gösterip "mahsubu geri alın" diyor (beyan edilmiş ayı yeniden yazdırır). Mart'ta düzeltme yok.
- **A (ÖNERİ) — İptal, iptal tarihinde ters kayıt yazsın.** Asıl madde yerinde kalır: 10.02 B 120 6.000 / A 600 5.000 / A 391 1.000; iptal günü 05.03: B 600 5.000,
  B 391 1.000 / A 120 6.000. KDV Özeti: Şubat değişmez (Hesaplanan 1.000, ödenecek 600); Mart'ta "İptal Edilen Satış Faturası" satırıyla Hesaplanan KDV −1.000
  (Mart devreden / ödenecek buna göre). Gelir Tablosu (MSUGT): Brüt Satışlar yıllık toplamda değişmez (Şubat +5.000, Mart −5.000). Aynı ay içinde iptalde de iki madde
  yazılır, net sıfır. Eski kayıtlar: daha önce iptal edilmiş faturalar için geriye dönük fiş yazılmaz (geçmiş ve kilitli dönem değişmez); yeni kural güncellemeden
  sonraki iptallere uygulanır.
- **B — Bugünkü silme kalsın, ama mahsubu yapılmış ya da kilitli aydaki faturanın İptal Et'i reddedilsin.** İleti: "Bu faturanın ayının KDV mahsubu yapıldı; iptal yerine
  iade faturası kesin (ya da mahsubu geri alıp iptal edin)." Örnekte iptal reddedilir; kullanıcı Satıştan İade keserse 05.03'te B 610 5.000, B 391 1.000 / A 120 6.000
  (iade yolu bugün nasıl kaydediyor DENEMEDİM). Mahsupsuz aydaki iptal bugünkü gibi iz bırakmadan siler. Eski kayıtlar değişmez.
- Yaygın programlarda nasıl: belge okunamadı — GÖRÜŞ: deftere aktarılmamış fiş silinir, aktarılmış fiş ters kayıtla kapatılır. Dayanak: VUK md. 217 ("kaydı silmek
  suretiyle okunamaz hâle getirmek yasaktır", yanlış "muhasebe kaidelerine göre" düzeltilir) ve KDVK md. 35 (matrah değişikliği "değişikliğin vukubulduğu dönem içinde").
- Öneri gerekçesi: A, KDVK 35 ile aynı dönemi kullanır, verilmiş beyannameyi bozmaz, yevmiyede iz bırakır, yeni engel getirmez. B daha az kod ister ama e-Arşiv'in 8 günlük
  iptal süresinde ay dönümünü kullanıcıya iade faturasıyla çözdürür.

**S-MMI-2 — Cari kartındaki Alacak Yaz / Borç Yaz'ın karşı hesabı (ORTA; defter kuralı — ders 43)**
Bugün: her carideki Alacak Yaz → B 770.90 Genel Yönetim Giderleri (Sınıflandırılmamış); Borç Yaz → A 602.90 Diğer Gelirler; müşteri / tedarikçi ayrımı ve KDV yok.
Örnek: müşteriye 1.750 "Fiyat indirimi" → B 770.90 1.750 / A 120; tedarikçiden 640 "prim" → B 320 / A 602.90 640. Alacak Yaz formunun yardım metni "(ör. alınan mal,
hizmet faturası)" diyor — faturalı alımı bu yoldan girmek KDV indirimini kaybettirir.
- **A (ÖNERİ) — Hesap bugünkü gibi kalır, yalnız müşteride Alacak Yaz'a "Neden" seçimi eklenir: "İndirim / İskonto" → B 611 Satış İskontoları; "Diğer" (varsayılan)
  → 770.90.** Ayrıca yardım metni düzeltilir: "Faturalı alım ve satışı Fatura'dan girin; Alacak Yaz / Borç Yaz faturasız düzeltme içindir (KDV ayrılmaz)."
  Örnek: 1.750 indirim "İndirim / İskonto" seçilirse B 611 1.750 / A 120 1.750 → Gelir Tablosu'nda "Satış İndirimleri (−)" satırı; "Diğer"de bugünkü gibi.
  Eski kayıtlar değişmez (yalnız yeni kayıtlar; kilitli dönem dokunulmaz).
- **B — Hesaplar böyle kalsın; yalnız yardım metni düzeltilsin.** Gelir Tablosu'nda indirimler Faaliyet Giderleri'nde (770) kalır; mali müşavir yıl sonunda elle sınıflar.
- Yaygın programlarda nasıl: belge okunamadı — GÖRÜŞ: borç / alacak dekontunda karşı hesap seçilir ya da tanımlı koda bağlanır.
- Not: faturasız indirim KDV'yi düzeltmez (KDVK 35 belge ister); A bu yüzden KDV satırı eklemez.

**S-MMI-3 — Hizmet satışının hesabının adı (DÜŞÜK; yalnız ad)**
Bugün: fatura ile hizmet satışı doğru olarak 600'e yazılıyor, ama hesabın adı "600 Yurt İçi Satışlar (Stok)"; 602'nin adı "Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt
Tahsilatları)". Örnek: 10.000'lik danışmanlık faturası Mizan'da "Yurt İçi Satışlar (Stok)" satırında.
- **A (ÖNERİ) — Adlar Tek Düzen adıyla: "600 Yurt İçi Satışlar"; 602'nin adından "Hizmet" çıkar ("Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)").** Tutar, fiş,
  eski kayıt değişmez; Mizan / Yevmiye PDF ve Excel başlıkları yeni adla.
- **B — 600 altında iki alt hesap: 600.01 Mal Satışları, 600.02 Hizmet Satışları** (yeni kayıtlar; eski kayıtlar 600'de kalır — dönem içinde iki yerde görünür).
- **Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).**
- Yaygın programlarda nasıl: GÖRÜŞ — hesap planı Tek Düzen adıyla gelir, mal / hizmet ayrımı alt hesapla.

**S-MMI-4 — Gider türü listesi: finansman gideri ve tanınmayan tür (ORTA; defter kuralı — ders 43)**
Bugün: Hizmet ve Gider Alışı'nda 17 tür var; finansman türü yok. Örnek: leasing şirketinin 2.500 faiz + 500 KDV faturası "Diğer Giderler"le → B 770 2.500, B 191 500 /
A 320 3.000 (Faaliyet Giderleri'nde görünür). Ayrıca tür boş ya da tanınmayan değerse 770'e düşüyor (önceki karar 770.90 diyordu).
- **A (ÖNERİ) — Listeye "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)" türü eklensin → 780.** Örnek: B 780 2.500, B 191 500 / A 320 3.000 → Gelir Tablosu'nda
  "Finansman Giderleri (−)". Tanınmayan / boş tür 770.90'a (önceki karar). Eski faturalar değişmez; Düzenle ile türü değiştirilen açık dönem faturası yeniden yazılır.
- **B — A + "Ceza, Gecikme Zammı (KKEG)" türü → 689** (Olağandışı Gider ve Zararlar; vergi açısından gider kabul edilmez).
- **Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)** — faiz çoğunlukla Banka → Faiz Gideri ile (780) girilir; faturalı faiz seyrek.
- Yaygın programlarda nasıl: GÖRÜŞ — masraf kartına muhasebe kodu bağlanır, finansman masrafı ayrı kartla 780.

**S-MMI-5 — Değersiz Alacak'ın KDV payı: 2.5.1 kararının ayrıntısı (ORTA; KDV kuralı — ders 43)**
Karar verildi (2.5.1, S-MS251-2 = A): sonraki sürümde Değersiz Alacak Yaz formunda "KDV Payını İndirilecek KDV'ye Al (KDVK 29/4)" seçeneği. Mevzuat artık doğrulandı
(KDVK md. 29/4, 7104 s. Kanun; mevzuat.gov.tr). Bugün: 10.080 (8.400 + 1.680 KDV) alacak, 6.000 karşılıklı → B 129 6.000, B 659 4.080 / A 128 10.080; KDV payı ayrılmıyor.
- **A (ÖNERİ) — Kutu varsayılan İŞARETSİZ; işaretlenince pay faturadan orantılı (değersiz tutar × faturanın KDV'si / KDV dahil toplamı), yalnız faturalı alacakta.**
  Örnek işaretli: B 129 6.000, B 191 1.680, B 659 2.400 / A 128 10.080 → toplam gider 6.000 + 2.400 = 8.400 (yalnız matrah; karşılıktaki KDV payı böylece gelir
  sayılmış olur — 29/4 parantez şartı); KDV Özeti'nde yazıldığı ayda "Değersiz Alacak KDV İndirimi (KDVK 29/4)" 1.680. Borç Yaz / açılıştan doğan alacakta pay 0
  (KDV beyan edilmemiş). Form uyarısı: "Yalnız kazai hüküm ya da kanaat verici vesikayla değersiz hâle gelen alacakta (VUK 322)." Eski Değersiz satırları değişmez.
- **B — Kutu varsayılan İŞARETLİ** (aynı kayıt; vesikası olmayan kullanıcı yanlışlıkla indirim alabilir).
- **C — 2.5.1 kararı geri alınsın; bugünkü gibi kalsın + kılavuz notu** (indirim mali müşavirce elle: B 191 1.680 / A 659 1.680 gibi).
- Yaygın programlarda nasıl: belge bulunamadı — GÖRÜŞ. KDV beyannamesinde hangi satır ve KDV GUT'taki kayıt örneği DOĞRULANMADI (gib.gov.tr erişilemedi).

**S-MMI-7 — Değersiz Alacak'lı caride yeni Alacak Yaz eksi bakiyeye düşürürse (DÜŞÜK; uç durum)**
Bugün: değersiz yazılmış (bakiye 0) caride iptal / iade / silme reddediliyor (ileti açık), ama yeni Alacak Yaz 500 kabul ediliyor → cari 500 alacaklı, B 770.90 500 / A 120 500.
- **A (ÖNERİ) — Kaydedilir ama önce uyarı + onay:** "Bu caride Değersiz Alacak var; bu kayıt cariyi 500 TL alacaklı yapacak. Alacak gerçekten doğduysa onaylayın; değersiz
  yazılan alacağa ilişkin bir indirimse kaydetmeyin." Defter bugünkü gibi.
- **B — Bugünkü gibi sessiz kabul.**
- **Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).**
- Yaygın programlarda nasıl: GÖRÜŞ — belge okunamadı.

(F-7 / Banka Diğer Gider için soru YOK: karar verildi; yeterli olması H-1'in düzeltilmesine ve ipucunun görünür olmasına bağlı — Konu 6 (d).)

---

## YÜKSEK / ORTA / DÜŞÜK

| No | Sınıf | Ekran / rapor | Özet | Soru |
|---|---|---|---|---|
| K1 | YÜKSEK | Fatura → İptal Et; Yevmiye; Mizan; KDV Özeti | İptal geçmiş ayın maddesini siler; mahsuplu ayda 391 ters bakiye, KDV Özeti beyan edilmiş ayı değiştirir | S-MMI-1 |
| K2 | ORTA | Cari kartı → Alacak Yaz / Borç Yaz; Yevmiye | Sabit 770.90 / 602.90; indirim Faaliyet Gideri'nde; yardım metni faturalı alımı buraya yönlendiriyor | S-MMI-2 |
| K4 | ORTA | Fatura → Hizmet ve Gider Alışı | Finansman (780) türü yok | S-MMI-4 |
| K5 | ORTA | Cari → Şüpheli Alacak → Değersiz Alacak Yaz | KDVK 29/4 indirimi yok (karar verildi, ayrıntı soruluyor) | S-MMI-5 |
| H-1 | ORTA | Banka → Diğer İşlem → Diğer Gider | Ekrandan giriş 653'e yazıyor (beklenen 659); hesap kapalı bölmede | — (düzeltme) |
| K3 | DÜŞÜK | Hesap Planı Mizanı | 600 adı "(Stok)"; 602 adında "Hizmet" | S-MMI-3 |
| H-2 | DÜŞÜK | Fatura (API / eski veri) | Boş / tanınmayan gider türü 770 (karar 770.90) | S-MMI-4 içinde |
| K7 | DÜŞÜK | Cari → Alacak Yaz (Değersiz'li cari) | Yeni Alacak Yaz cariyi sessizce eksiye düşürüyor | S-MMI-7 |

## DOĞRULANMADI

- Muhasebe Sistemi Uygulama Genel Tebliği (Sıra No 1) resmî metni: 600, 602, 611, 653, 659, 689, 770, 780 hesap adları / açıklamaları (mevzuat.gov.tr'de tebliğ metnine ulaşamadım; yalnız ikincil kaynak).
- VUK Genel Tebliği 509 (e-Fatura / e-Arşiv iptal ve 8 gün kuralı) — gib.gov.tr bu oturumun ağından erişilemedi (host çözülemedi).
- KDV Genel Uygulama Tebliği'nde değersiz alacak KDV indiriminin kayıt / beyanname satırı; KDVK 29/4'ün yürürlük dipnotu.
- KVK md. 11/1-i, GVK md. 41/9 (finansman gider kısıtlaması) — madde metnini açmadım.
- Yaygın programlar: docs.logo.com.tr bu oturumun ağından erişilemedi (host çözülemedi); Mikro, Netsis, Luca, Zirve, ETA, Wolvox belgesine ulaşamadım → bütün "yaygın uygulama" satırları GÖRÜŞ.
- VUK md. 215, 217, 219, 322, 323 ve KDVK md. 29/4, 30/e, 35: DOĞRULANDI (resmî PDF, mevzuat.gov.tr, 12.12.2026).

## DENENMEYEN

- Dönem Kilidi altındaki faturanın İptal Et'i (kılavuz "kilitli dönemde yapılamaz" diyor; denemedim).
- e-Arşiv / e-Fatura iptali (entegratör ayarı girilmedi — görev kuralı); yalnız Kâğıt Belge iptal edildi.
- Satıştan İade faturasının yevmiyesi (S-MMI-1 B seçeneğindeki 610 kaydı ölçülmedi).
- Stoktan Satış (stoklu kalem) hesabı — yalnız hizmet kalemli satış ölçüldü.
- Kasa'daki diğer gider / gelir formunun hesap varsayılanı (H-1'in komşusu).
- Gelir Tablosu / Bilanço / Büyük Defter: programda bu raporlar yok; PDF / Excel çıktıları indirilmedi (ekran okundu).
- Değersiz Alacak'ın karşılıksız (doğrudan) yazımı ve kısmi değersiz; karşılık ayrılmadan.

## SONRAKİ SÜRÜME

- Yevmiye Defteri ekranında hesap adı kolonu yok (yalnız kod); Mizan alt hesapları (602.90, 770.90) ayrı satır göstermiyor.
- POS ve Ödeme Kuruluşu Komisyonları gider türü 653'e (Diğer Faaliyetlerden Olağan Gider) gidiyor; kural kitabı "uygulama birliği yok" diyor — 760 de savunulabilir (GÖRÜŞ).
- VUK 313 haddi altı demirbaşı doğrudan gider yazma türü (kural kitabı M14'te 2.5.1 önerisi) listede yok.

## Kanıt dosyaları (çalışma ağacında `docs/devir/2.5.3-DEVAM/mmi-kanit/`)

- `ekran/` — rapor-y1, rapor-m1 (hizmet satışı 600 "(Stok)"), iptal-A-sonra, rapor-y2 (iptal sonrası boş yevmiye), rapor-y3 / rapor-m3 (Alacak / Borç Yaz),
  k10-gideralis (gider türü listesi), rapor-m4 (gider türleri mizanı), kdv-k1-mahsup, iptal-subat-sonra, rapor-v2y1 / rapor-v2m1 (Şubat maddesi silindi, 391 borç),
  kdv-k2 (KDV Özeti Şubat yeniden hesap), banka4-acilis / banka4-digergider-653 (H-1), sup-degersiz-form, iptal-delta-sonra (Değersiz'li caride iptal reddi),
  cari-beta-alacak-form (yardım metni).
- `cikti/yevmiye-veri1-gider-turleri.txt`, `cikti/yevmiye-veri1-tum.txt` — Yevmiye Defteri ekran metni.
- `betik/` — Playwright betiklerim (giriş parolası ortam değişkeninden; başlatıcı ana oturumun aracıdır, kopyalanmadı).
