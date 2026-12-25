> GEÇTİ (24.12.2026 16:08 UTC): bu taslak artık düzenlenmez; güncel metin `docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html`, dal claude/ajan-255-kilavuz-ana (son aday kapısında birleşir).

# Kılavuz değişiklikleri — taslak (2.5.5)

Kaynak: `docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html` (511 satır; PDF bugün 33 sayfa). Satır numaraları bugünkü dosyanındır; değişiklikler ALTTAN ÜSTE işlenirse kaymaz.
Tahmin: 34, en çok 35 sayfa (yeni görüntü eklenmezse 34). Kesin sayı PDF üretilince görülür. Her parça "EKLE", "DEĞİŞTİR" ya da "KALDIR" diye başlar.

## Kapak ve son satır (satır 14 ve 508)

DEĞİŞTİR — iki yerde yalnız sürüm numarası: `Sürüm 2.5.4` → `Sürüm 2.5.5`, `DestekOfis 2.5.4 ·` → `DestekOfis 2.5.5 ·`.

## 4. Kayıtla Çalışmak

EKLE — "İşlem Geçmişi" maddesinden (satır 107) sonra:

```html
  <li><b>Görüşme notu:</b> karttaki kutuya yazıp <b>Notu Kaydet</b>'e basın; “kaydedildi” bildirimi çıkınca not bütün bilgisayarlarda görünür. Bildirim “kaydedilmedi” derse not başka bir bilgisayarda değişmiştir: yazınızı kopyalayın, listeden başka bir kayda, sonra yine bu kayda tıklayın ve son nota ekleyin.</li>
```

## 6. Uyarılar

EKLE — "Kayda Git / Fatura Kartını Aç / Cariyi Aç" maddesinden sonra (bölümün üçüncü maddesi):

```html
  <li><b>Karşılığını Yaz:</b> <b>Karşılığı Girilmedi</b> başlığındaki ödemeler gider ya da avanstır. Giderse bu düğmeyle türünü seçip yazın; avanssa bir şey yapmayın (9. bölüm).</li>
```

## 8. Banka

### Banka Raporları, Ayarlar ve Yetkiler (h3, satır 218)

DEĞİŞTİR — raporların sırası (ilk maddenin son cümlesi):

```html
Raporlar <b>Cari · Kasa · Stok · Fatura · Çek / Senet · Taksit · Banka · Mali Tablolar · Ana Defter · Kayıtlar · Ofis</b> sırasıyla listelenir.
```

DEĞİŞTİR — "Kimler kullanır" maddesindeki yetki listesinin sonu: `<i>Komisyon Oranlarını Değiştirme</i>.` →

```html
<i>Komisyon Oranlarını Değiştirme</i>, <i>POS Geçişini Onaylama</i> (POS'unuz <b>Elle Onay</b> ile çalışıyorsa gelen parayı onaylayan kişiye açın).
```

## 9. Cari

DEĞİŞTİR — "Hareket girin" maddesinin (satır 232) sonuna bir cümle eklenir:

```html
 Faturalı alım ve satışı Fatura'dan girin; <b>Borç Yaz</b> ve <b>Alacak Yaz</b> faturasız düzeltme içindir.
```

KALDIR — "Faturasız gider ödemesi (kira vb.): …" maddesi (satır 242). Yerine aşağıdaki alt başlık gelir.

EKLE — "Mükellef Sorgula" maddesinden sonra, "İade bedelini geri ödeme" ile aynı listeye:

```html
  <li><b>Müşteriye indirim:</b> faturasız indirimde <b>Alacak Yaz</b> → <b>Neden</b>: <i>İndirim / İskonto</i>.</li>
```

EKLE — "Ticari Şüpheli Alacaklar" başlığından (satır 248) hemen önce:

```html
<h3>Gider Ödemesi (Kira, Maaş, Elektrik)</h3>
<ol class="steps">
  <li>Ödediğiniz kişinin cari kartında (türü <i>Tedarikçi</i> ya da <i>Diğer</i>) <b>− Ödeme</b> → tutarı ve ödeme yolunu yazın.</li>
  <li><b>Gider Ödemesi (Karşılığını da Yaz)</b>'ı işaretleyin, <b>Gider Türü</b>'nü seçin → kaydedin. Gider de yazılır, cari bakiyesi açık kalmaz. O kişiye borcunuz varsa ödeme önce borcu kapatır, yalnız kalanı gider olur; kutu da ancak ödeme borcunuzu aşınca görünür.</li>
  <li>Her ay ödüyorsanız <b>Bu caride hep işaretli gelsin</b>'i de işaretleyin.</li>
  <li>Ödemenin bir kısmı avanssa iki ayrı ödeme girin: gider olanı kutuyla, avansı kutusuz.</li>
</ol>
<ul>
  <li><b>Kutuyu unuttuysanız:</b> cari kartında ödemenin satırındaki <b>Karşılığını Yaz</b>. Hepsi için <b>Raporlar → Vade Takip</b> → <i>Verilen Avanslar</i> → <b>Seçilenlerin Karşılığını Yaz</b> → ödemeleri ve türlerini seçin.</li>
  <li><b>Düzeltmek için</b> karşılık satırındaki <b>Ödemeyi Aç</b>'a basın; ödemeyi silerseniz karşılığı da silinir.</li>
  <li><b>Çekle ya da senetle ödüyorsanız</b> önce <b>Alacak Yaz</b> ile borcu girin, sonra çeki verin.</li>
  <li><b>KDV'li faturanız varsa</b> bu kutuyu kullanmayın: <b>Fatura → Hizmet ve Gider Alışı</b>. Kira ve maaşta net ödeme yazılır; stopaj ve bordro için mali müşavirinize danışın.</li>
  <li><b>Kişiyi izlemeyecekseniz:</b> Banka'da <b>+ Diğer İşlem</b> → <i>Diğer Gider</i> (her ay tekrarlanan için <b>+ Planlı İşlem</b>).</li>
</ul>
```

### Ticari Şüpheli Alacaklar (h3)

EKLE — "Değersiz Alacak Yaz" maddesinden sonra:

```html
  <li><b>“Değersiz Alacak Var” sorusu:</b> değersiz yazılmış müşteriye <b>Alacak Yaz</b> girerken çıkar. Alacak gerçekten doğduysa <b>Yine de Kaydet</b>; değersiz yazdığınız tutarın indirimiyse <b>Vazgeç</b>.</li>
```

Aynı maddedeki "Değersiz alacağın KDV payını mali müşaviriniz elle kaydeder." cümlesi ŞİMDİLİK KALIR (son koda bağlı; rapora bakın).

## 10. Taksitler

EKLE — son listede "Taksit numarası" maddesinden sonra:

```html
  <li><b>Taksitli faturanın tutarı değişirse:</b> elle verdiğiniz vade ve notlar kalır, fark son taksite yazılır. Formda taksit sayısını, ilk vadeyi ya da aralığı da değiştirirseniz taksitler yeniden bölünür.</li>
```

## 11. Stok

EKLE — "Kritik seviye" maddesinden önce:

```html
  <li><b>Alış Fiyatı</b> son alışınızdan gelir. Yanlış fiyatla girdiğiniz alışı iptal ettiyseniz ya da sildiyseniz ürün kartındaki <b>Alış Fiyatı</b>'nı elle düzeltin; yıl sonu devri de bu fiyatı kullanır.</li>
```

## 12. Çek / Senet

EKLE — "Yanlış işlem" maddesinden sonra:

```html
  <li><b>Numara, banka ya da vade yanlışsa:</b> evrak kartında <b>Düzenle</b> ile düzeltin; cari ekstresinde de yenilenir.</li>
```

## 13. Fatura

DEĞİŞTİR — "Düzeltme" maddesinin (satır 323, 6. adım) sonuna bir cümle eklenir:

```html
 <i>Bu fatura siz bakarken değişti</i> yazarsa faturayı başka biri düzeltmiştir: kartı yeniden açın, son hâlini görüp düzeltmenizi yazın.
```

DEĞİŞTİR — "Sonradan tahsilat / ödeme" maddesinin tamamı:

```html
  <li><b>Sonradan tahsilat / ödeme:</b> fatura kartında <b>+ Tahsilat Ekle</b> (alışta <b>+ Ödeme Yap</b>) → yolu seçin; <b>POS</b>'ta taksit sayısını da seçersiniz. Kayıt bu faturayı kapatır. Form müşterinin borcunun faturadan az olduğunu yazarsa farkı fatura kartındaki <b>Mahsup Et</b> ile düşebilirsiniz. Taksitli faturanın tahsilatı taksit kartına girilir.</li>
```

EKLE — "İade" maddesinden sonra:

```html
  <li><b>Sil mi, İptal Et mi?</b> Yanlışlıkla girdiğiniz faturayı <b>Sil</b> ile kaldırın. Vazgeçilen satışta <b>İptal Et</b>'i kullanın: fatura <b>İptal Edilenler</b>'de kalır, iptal gününe ters kayıt yazılır, önceki ayların sayıları değişmez. Silinemeyen faturanın nedeni kartta yazar.</li>
  <li><b>Geçen yılın faturasını iptal etmek:</b> ters kayıt 31 Aralık'a yazılır. Aralık'ın KDV mahsubunu yaptıysanız önce onu geri alın, faturayı iptal edin, mahsubu yeniden yapın; ya da bu yılın tarihiyle iade faturası kesin.</li>
  <li><b>Faiz, kredi, leasing, faktoring faturası:</b> <i>Hizmet ve Gider Alışı</i>'nda kalemin gider türünü <i>Finansman Gideri</i> seçin.</li>
```

### e-Fatura, e-Arşiv ve e-SMM (h3)

EKLE — "e-Faturada ölçü birimi" maddesinden sonra:

```html
  <li><b>Belgenin görünümü:</b> <b>Entegratör Ayarları → Görünüm</b>'de logo, banka hesapları ve kaşeyi seçin; <b>Önizle</b> örnek belgeyi gösterir.</li>
```

### KDV Mahsubu (h3)

DEĞİŞTİR — "KDV İndirim Dönemi" maddesinin (satır 356) sonuna bir cümle eklenir:

```html
 Yevmiye Defteri'nde KDV satırının yanında bu dönem yazar.
```

## 15. Raporlar

DEĞİŞTİR — "Vade Takip" maddesi:

```html
  <li><b>Vade Takip:</b> vadesi olan her açık kalem tek listede; satıra tıklayınca kaynağı açılır. <i>Verilen Avanslar</i>'ı seçince karşılığı girilmemiş ödemeleriniz kalır (9. bölüm).</li>
```

DEĞİŞTİR — "Ana Defter" maddesi:

```html
  <li><b>Ana Defter</b> (Tüm Raporlar içinde): <i>Hesap Planı Mizanı</i>, <i>Yevmiye Defteri</i>, <i>Büyük Defter</i> ve <i>Defter Mutabakatı</i>. Mutabakatta <b>Fark Var</b> görürseniz destek hattını arayın.</li>
```

DEĞİŞTİR — "Her rapor PDF ve Excel …" paragrafı (satır 374):

```html
<p>Her rapor <b>PDF</b> ve <b>Excel</b> düğmeleriyle iner. En alttaki <b>TOPLAM</b> satırı bütün satırların toplamıdır; alınan ile verilen ya da giriş ile çıkış aynı listedeyse her birinin kendi toplamı yazar.</p>
```

EKLE — "Kimler görür" paragrafından sonra, bölümün sonuna:

```html
<h3>Gelir Tablosu, Bilanço ve Büyük Defter</h3>
<ol class="steps">
  <li><b>Raporlar → Tüm Raporlar → Mali Tablolar</b>: <i>Gelir Tablosu</i>'nda dönemi (tek yıl içinde), <i>Bilanço</i>'da tarihi seçin → <b>Ön İzle</b>. Yanında önceki yıl görünür.</li>
  <li>Program <b>Defter Türü</b>'nü sorarsa mali müşavirinizin tuttuğu defteri seçin; emin değilseniz <b>Vazgeç</b>, sonra <b>Fatura Ayarları</b>'ndan seçersiniz.</li>
  <li><b>Durum</b>'da <i>Kesin Değil</i> yazıyorsa raporda sıralanan nedenleri giderin (ör. yapılmamış KDV mahsubu), sonra yeniden <b>Ön İzle</b>'ye basın.</li>
  <li><b>Bir hesabın hareketleri:</b> <i>Ana Defter → Büyük Defter</i> → hesabı ve dönemi seçin; müşteri ve tedarikçi hesaplarında tek cari de seçebilirsiniz. <b>Kayda Git</b> satırın kaydını açar. Yevmiye Defteri de <b>Hesap</b> kutusuyla tek hesaba süzülür.</li>
</ol>
<div class="box"><b class="t">Bilmeniz Gereken</b>Bu tablolar programdaki kayıtlarınızdan hazırlanır, yasal defter yerine geçmez. Bankaya ya da bir kuruma vermeden önce mali müşavirinize gösterin.</div>
```

EKLE — "Hangi sayı hangi raporda?" kutusunun (satır 375) listesine, "Taksitler" satırından önce:

```html
  <li><b>Kâr / zarar:</b> <i>Gelir Tablosu</i>. <b>Giderler türüne göre:</b> <i>Gider Raporu (Türüne Göre)</i>.</li>
```

## 17. Yönetici İçin

DEĞİŞTİR — "Silinenler" maddesinin (satır 402) sonu: `<b>Geri Yükle</b> eski yerine getirir.` →

```html
<b>Geri Yükle</b> eski yerine getirir. Silinen fatura ise <i>İptal Edildi</i> olarak döner; gerekiyorsa yeniden girin.
```

DEĞİŞTİR — "Şirketler" maddesinin (satır 403) sonuna bir cümle eklenir:

```html
 Kullanıcı <i>Şirket Yetkisi Yok</i> yazısını görüyorsa <b>Kullanıcı Yetkileri</b>'nden ona bir şirket işaretleyin.
```

### Yıl Sonu Devri (h3)

DEĞİŞTİR — 1. adımın (satır 449, "Devirden önce: …") sonuna bir cümle eklenir:

```html
 İptal ettiğiniz yanlış fiyatlı alış varsa ürünün <b>Alış Fiyatı</b>'nı düzeltin.
```

DEĞİŞTİR — 3. adımın ("Ön Denetim") sonuna iki cümle eklenir:

```html
 <i>Karşılığı Girilmemiş Ödeme</i> uyarısında ödeme gider ise devirden önce <b>Karşılığını Yaz</b> ile kapatın; gerçekten avanssa bir şey yapmayın.
```

DEĞİŞTİR — 6. adımın ("Onay") sonuna bir cümle eklenir:

```html
 Yedek alınamazsa devir başlamaz, nedeni ekranda yazar (çoğunlukla diskte yer yoktur).
```

## 18. Telefondan Kullanım

DEĞİŞTİR — "Kayıt girmek" maddesinde `<b>Tahsilat Yeri</b>'ni seçin.` cümlesinden sonra bir cümle eklenir:

```html
 Kira gibi giderlerde <b>Ödeme Gir</b>'deki <b>Gider Ödemesi (Karşılığını da Yaz)</b> kutusunu işaretleyin.
```

## 19. Bir Sorun mu Var?

EKLE — "Kredi kartıyla ödeme banka bakiyesini düşürmedi" satırından önce:

```html
    <tr><td>Kira ödedim, ev sahibi bana borçlu görünüyor</td><td>Ödemenin karşılığı girilmemiş: cari kartında ödemenin satırındaki <b>Karşılığını Yaz</b>'a basın (9. bölüm).</td></tr>
    <tr><td>Fatura silinmiyor</td><td>Nedeni fatura kartında yazar. KDV mahsubu yapılmış ayın faturasında <b>İptal Et</b>'i kullanın (13. bölüm).</td></tr>
```

---

## Bugün yanlış ya da eksik kalmış cümleler

| Yer | Bugünkü cümle | Neden |
|---|---|---|
| 8. bölüm, raporların sırası (satır 220) | "… Banka · Ana Defter · Kayıtlar · Ofis" | "Mali Tablolar" grubu yok |
| 8. bölüm, yetkiler (satır 223) | liste "Komisyon Oranlarını Değiştirme" ile bitiyor | "POS Geçişini Onaylama" artık görünür |
| 9. bölüm (satır 242) | "… önce borcunuzu girin (… Alacak Yaz), sonra − Ödeme" | Aynı iş tek formla yapılıyor; iki kayıt yalnız çek / senette gerekir |
| 15. bölüm (satır 372) | Ana Defter listesi üç rapor | Büyük Defter eklendi |
| 15. bölüm (satır 374) | "En alttaki TOPLAM satırı bütün satırların toplamıdır." | Karışık listede birden çok TOPLAM satırı var |
| 15. bölüm (satır 370) | "Raporlar Bu Yıl ile açılır; … Tüm Zamanlar'ı seçin." | Bilanço bugünün tarihiyle açılır; Bilanço ve Gelir Tablosu'nda Tüm Zamanlar yok (yeni alt başlık bunu karşılıyor) |
| 17. bölüm, Silinenler (satır 402) | faturalar için de "Geri Yükle eski yerine getirir" | Silinen kaydedilmiş fatura etkisiz, "İptal Edildi" olarak döner; 2.5.4'te de böyleydi |

## Yenilenmesi gereken görüntüler

- `k11-rapor-al.jpg` (Vade Takip: süzgeçte Verilen Avanslar) ve `k12-rapor-merkezi.jpg` (listede Mali Tablolar).
- `k39-banka-kurumsal-kart.jpg` (Ödeme formu: Gider Ödemesi kutusu görünebilir), `k34-banka-hesap-secimi.jpg` (hesap kutusunun altındaki yazı), `k17-yetkiler.jpg` (yetki sayısı).
- `k08-kasa.jpg` yalnız dar pencerede çekildiyse (üst düğmeler alt satıra geçer).
- İSTEĞE BAĞLI YENİ (her biri sayfayı uzatır, 35 sınırı gözetilerek en çok ikisi): Gider Ödemesi işaretli Ödeme formu; Gelir Tablosu.
