# Teklif → Sipariş piyasa araştırması (DestekOfis 2.5.8 için) · 31.12.2026

**Nasıl okunmalı.** Hiçbir program denenmedi; bilgiler belgelere göredir. "Belgede yok" = okunabilen belgelerde geçmiyor; programda yok demek değildir. [n] = sondaki kaynak. ✔ = kaynağını ana araştırmacı ayrıca açıp baktı; işaretsizler tek okumadır. Alıntılar sayfa okuma aracından gelir, harfi harfine kullanılacaksa sayfadan bir kez daha bakılmalı.
**Dayanak sınırı.** polaris.logo.cloud bizi reddetti, docs.logo.com.tr'nin sayfaları açılmadı (bazı PDF'leri açıldı). Logo bilgisi çoğunlukla Logo'nun yazdığı, bayi sitelerinde duran 2008-2017 kılavuzlarından; Netsis kaynakları eski ve zayıf. Kanun sitelerinden mevzuat.gov.tr ve resmigazete.gov.tr açılmadı; hangi metnin resmî yerden, hangisinin aktarma olduğu 4. bölümde yazılı. Listenizde olmayan üç küçük program eklendi, çünkü belgeleri en ayrıntılı çıkanlar: **Evobulut** (adım adım kılavuz), **Motus**, **CariPlus** (tanıtım ağırlıklı).

---
## 1. ÖZET: küçük işletme için 10 madde

**Herkes yapıyor (belgesi okunanların hemen hepsi)**
1. Teklif tek tuşla ilerler, bilgi yeniden yazılmaz. Çoğunda tekliften **doğrudan faturaya** da geçilir (Paraşüt'te tek yol budur).
2. Teklif ve sipariş cariye borç yazmaz. Tek karşı örnek Logo'nun "ödemeli sipariş"i: borcu siparişte yazar.
3. Teklifin en az üç durumu var: bekliyor / kabul / ret. Belgeye dönünce durum **kendiliğinden** değişir.
4. Alınan para siparişe değil **cariye avans** yazılır, fatura kesilince sayılır.

**Bazıları yapıyor (küçük programlarda da var, bizim için asıl karar yerleri)**
5. Parça parça faturalama: Evobulut, Z-Dönüşüm, DİA, Vio, CariPlus'ta (ek modül) belgeli. Motus'ta sipariş tek seferde kapanır, kalan için yeni sipariş açılır.
6. Bağlı fatura **silinince** kalanın kendiliğinden geri açılması: açıkça yazan tek yerli kaynak Evobulut. Öbürleri bağlı kaydı sildirmiyor (Zirve, Motus).
7. Stok ayırma: Motus kendiliğinden, DİA ve Evobulut isteyince. Paraşüt, Bilsoft, BizimHesap, Z-Dönüşüm belgelerinde hiç yok.
8. Carisi olmayana teklif: Zirve ve CariPlus açıkça verdiriyor; Evobulut teklif ekranında hızlı cari açtırıyor.
9. Süresi dolan teklif: kimi engelliyor (CariPlus, Zoho), kimi yalnız işaretliyor (Evobulut kırmızı gösteriyor).

**Yalnız büyük ERP**
10. İade gelince siparişin kalanı açılsın mı ayarı (Logo), kademeli belge onayı (Wolvox), siparişe bağlı ödeme planı (Logo), seviye seviye rezervasyon ayarları.

**Hiçbir yerli belgede bulunamayan, bizim karar vermemiz gereken beş şey:** iade gelince siparişin kalanı (Logo dışında) · sipariş iptalinde kaporaya ne olduğu · sipariş silinince teklifin beklemeye dönmesi · "30 istendi, 23 onaylandı" için ayrı özellik · teklifin Excel **çıktısı**.

---
## 2. KARŞILAŞTIRMA TABLOSU

**A. Büyük üçlü**
| Soru | Wolvox | Logo (Tiger / GO 3 / Start) | Netsis 3 |
|---|---|---|---|
| 1 Teklif ekranı | Geçerlilik, teslim süresi, ödeme günü, sevk adresi [4]; çıktı tasarımı kullanıcıda | Başlangıç ve bitiş tarihi, ödeme planı, satır teslim tarihi, KDV dahil / hariç (hazır değer hariç), döviz; PDF [10]✔ | Fiyat, iskonto, vade kendiliğinden gelir [20] |
| 2 Durumlar | Sipariş: Beklemede, Onaylandı, Kısmi Muhasebelendi, Muhasebelendi, İptal, Arşiv [5]; kullanıcı durum ekler | Teklif: Onay Bekliyor / Onaylandı / Onaylanmadı [10]✔. Sipariş: Öneri / Sevkedilemez / Sevkedilebilir | Sipariş kalemi açık / kapalı [21] |
| 3 Revizyon | Belgede yok | Revizyon numarası var [10]✔ | Belgede yok |
| 4 Carisiz teklif | Belgede yok | Teklif cari koduyla; potansiyel müşteri ayrı kayıt [10]✔ | Belgede yok |
| 5 Teklif → sipariş | Doğrudan irsaliye ve fatura da olur [3]; onay bekleyen teklif siparişe çevrilemez (27.02.01) [6] | Yalnız onaylı teklif; siparişe bağlı miktar tekliften fazla olamaz (ayar) [10]✔; kur eski ya da güncel (ayar) [12] | Satışta belgede yok |
| 6 Stok ayırma | "Bloke"; hem genel ayardan hem sipariş durumundan açılır [2]✔ | Satırda Rezerve Evet / Hayır [12]✔; eksiye düşünce uyarı ayarı [15] | "Stoktan ayır / Beklemede" [22] |
| 7 Sipariş → fatura | Tek tek ya da toplu [3]; "Kısmi Muhasebelendi" [5]; fazla teslim kullanıcı yetkisi [4] | Parçalı ve toplu [11]; iade ve fazla sevk ayara bağlı [12]✔; kalan elle "Kapandı" [11] | Cari seçilip siparişler çağrılır; kalem kalem kapatma [21] |
| 8 Kapora | Siparişten ön ödeme ve taksit adı var, işleyişi belgede yok [7] | Ödemeli sipariş: borç siparişte yazılır, ödemeler faturaya taşınır [11] | Belgede yok |
| 9 Alış siparişi | Var [1] | Var [13] | Var |
| 10 Yıl sonu | Taşınacak durumlar seçilir; teklifte "Teklifte ve Onaylandı" hazır gelir; numara yazmıyor [8]✔ | Yalnız bekleyen miktar; numara eski ya da yeni (ayar); teklif dönemden bağımsız [14]✔ | Teslimi bitmemiş sipariş; ikinci kez aktarılmaz [23] |
| 11 Yetki, rapor | Tutara göre belge onayı [9]; sipariş teslim raporu | Teklif / sipariş durumu raporu [10] | Karşılama durumu |

**B. Küçük işletme programları**
| Soru | Evobulut | CariPlus | Motus | Paraşüt | Zirve | Öbürleri |
|---|---|---|---|---|---|---|
| 1 | Ödeme, teslimat, geçerlilik günü ayardan; dövizde kur zorunlu; onaysız yazdırılamaz [33]✔ | Logo, imza, IBAN; bağlantıdan onay [41]✔ | İskonto, geçerlilik (30 gün hazır), ödeme yöntemi, not [45] | Koşul, vade, döviz; e-postayla PDF [51]✔ | – | Bilsoft: şart ve ödeme şablonu [60] |
| 2 | Yeni, Değerlendirmede, Kazanıldı, Kaybedildi [34] | Bekliyor, Onaylandı, Reddedildi; süresi geçen onaylanamaz [40]✔ | Beklemede, Satıldı, İptal; süre dolunca pasif [45] | Bekleyen, onaylı, ret; fatura kesilince "Kabul Edildi" [50]✔ | Onaylı sipariş ayarı [54] | Z-Dönüşüm: beklemede, onaylandı, kısmi teslim, teslim, faturalandı [61] |
| 3 | Eski hâl saklanır, sıra no artar [35] | Yeni sürüm, karşılaştırma [41]✔ | Aynı numara, üstüne yazar [46] | Belgede yok | Kopyala [53] | DİA: revizyon takibi |
| 4 | Teklif ekranından hızlı cari [33]✔ | Kayıt açmadan teklif [41] | "Perakende" adıyla [45] | Belgede yok | "Kayıtlı olan veya olmayan carilere" [53]✔ | KolayBi API: cari zorunlu [63] |
| 5 | Bir tekliften bir belge; teklif kuru gelir, istenirse yeniden hesaplanır [32]✔ | Fatura ya da sipariş; kur sabitlenebilir [41]✔ | Fiyat, kur, iskonto korunur [45] | Doğrudan fatura [51]✔ | Teklif kaydının türü siparişe çevrilir [53]✔ | BizimHesap: tek tık [62] |
| 6 | Elle; ayrı rezerve deposuna aktarır [36] | Süreli ya da süresiz; eldeki 48 / ayrılan 4 / satılabilir 44 [40][42]✔ | Kayıtta kendiliğinden, iptalde döner [44]✔ | Belgede yok | Belgede yok | DİA: satırda işaret, hazır değer Hayır [57]✔ · Vio: ayırma yok, Net = Mevcut + Gelecek − Gidecek [58] |
| 7 | Satır satır kısmî; belge silinince kalan döner; elle kapatma [30][31]✔ | Kısmî sevk ek modülde; aşımda uyarı [43] | Tek seferlik [47] | Sipariş yok; tek fatura, çok irsaliye [52] | Aktar düğmesi, kısmî yazmıyor [53]✔ | KolayBi: çok sipariş → tek fatura, bağ belgede [64]✔ |
| 8 | Fatura silinse de tahsilat caride kalır [37] | Avans; fatura iptalinde avansta kalır [40]✔ | Peşinat + taksit satışta | Avans, açık faturayla eşleşir [55] | Belgede yok | DİA: siparişe bağlı ön ödeme (tanıtım) [56] |
| 9 | Var | Belgede yok | Belgede yok | Belgede yok | Var | Z-Dönüşüm, KolayBi, DİA, Bilsoft: var |
| 10 | Otomatik belge no + kendi kodu | – | TKL-2026-0047, SIP-000128 | Belgede yok | Okunamadı | Vio: bekleyen kısım, **aynı tarih ve numarayla** [59]✔ |
| 11 | Elle kapatma ayrı yetki; açık / kısmî / kapanmış raporu [38] | Süresi dolacak teklifler [41]✔ | Dönüşüm oranı göstergesi | – | Onay yetkisi | – |

---
## 3. SORU SORU AYRINTI

### 7. Sipariş → fatura (en önemli)
**Parça parça.** Örnek: 30 sandalye siparişinin 23'ü gitti. En temiz anlatım Evobulut'ta: fatura siparişin kalanıyla dolu açılır, gitmeyen düşürülür ya da satır silinir; "Sonraki teslimatta … yalnız kalan miktar aktarılır." [30]✔ Logo da aynı: kalan için sipariş yeniden çağrılır, "bekleyen ve teslim alınan miktarlar listelenir" [11].
**Birleştirme.** KolayBi'de "Siparişleri Faturada Birleştir" [64]✔, Logo'da ve Netsis'te bir faturaya birden çok sipariş [11][21]. Evobulut işaretli siparişleri topluca belgeye çeviriyor; tek faturada mı birleştiği yazmıyor [30]✔.
**Bağ nerede?** Satırda: Evobulut (her satırda miktar / kapanan / kalan), Logo (fatura satırında sipariş satırı bağı, üçüncü kişi tablo belgesi [16]), DİA (sipariş kaleminde teklif kalemi alanı [57]✔). Belgede: KolayBi. Parça takibi anlatan programlarda bağ satırda.
**Kalanı ne düşürür?** İrsaliye **ya da** fatura; hangisi önce kesildiyse. Logo'da kalan = sipariş − sevk edilen, irsaliyesiz fatura da "sevk edilen"e yazılır [11][16]. Evobulut "Kapanan Miktar" der [38].
**Kalanı kapatma.** Logo: tamamı gidince kendiliğinden kapanır; gitmeyecek kalana elle "Kapandı" seçilir [11]. Evobulut: "Manuel kapatma … geri alınamaz", ayrı yetki ister; ikinci yol kalanla yeni sipariş açmak [31]✔. Zoho'da kapatılan yeniden açılabilir [70]. Vio'da kapatılan kısım "gidecek" sayılmaz [58].
**Fatura silinir ya da iptal edilirse.** Evobulut: "Siparişten oluşan belge silinirse siparişin durumu önceki hâline döner"; elle kapatılmış satırda bile "silinen miktar satırın kalanına geri eklenir ve satır yeniden açılır" [30][31]✔. Wolvox, Logo ve Netsis belgelerinde fatura **iptalinin** etkisi yazmıyor. Zoho'da kullanıcı, faturayı iptal ettiği hâlde siparişi kapatamadığından şikâyetçi [71].
**İade gelirse.** Tek yerli belge Logo: "İade İşlemleri Siparişi Etkileyecek" = Evet ise "iade miktarı kadar sipariş miktarı açığa çıkmış sayılır"; Hayır ise açılmaz [12]✔ (2011 belgesi; Evet, "giriş/çıkış maliyeti" türü iadede geçerli). İadenin kendisi silinince ne olacağı da ayrıca düşünülmeli; belge bunu yalnız Hayır seçeneğinin yanında, kısaca anıyor. Odoo kendiliğinden açıyor ve kullanıcı buna kızıyor: kısmî iadede "the full invoice amount reappears" [72]✔; önerilen çare sipariş miktarını düşürmek.
**Fazla teslim (10 sipariş, 12 teslim).** Evobulut'ta ayar: İzin Ver (hazır gelen) / Uyar / Engelle [39]. CariPlus uyarır [43]. Logo'da açılıp kapanan denetim [12]✔, Wolvox'ta yetki [4].
**Fiyat.** Belgeden gelir (Z-Dönüşüm, Motus). Güncel fiyata sessizce dönen belge bulunmadı; dövizde kur sorulur: "Sipariş Kuru ya da Günlük Kur" [30]✔.

### 6. Stok ayırma
İki yaklaşım var. **Kendiliğinden:** Motus "Kaydedilen siparişteki ürünler stoktan ayrılır"; iptalde geri döner [44]✔. **İsteyince:** DİA'da satır işareti (hazır değer Hayır) [57]✔, Logo'da satırda Evet / Hayır, ilk değeri ayardan [12]✔, Evobulut'ta "Rezerve Et" düğmesi [36].
**Engel mi uyarı mı?** Açık yazan yalnız Logo: ayırmada eksiye düşünce "kullanıcı uyarılır" [15]; genel eksi stokta devam / uyar / durdur, ayrılan malı sayıp saymamak da ayar [13]. CariPlus'ta ayrılan mal "satılabilir görünmez" ama satışın engellendiği yazmıyor; genel eksi stok ayarı Kapalı gelir: "Satış yapılır, stok eksi 2 görünür" [42]✔.
**Ne zaman çözülür?** Fatura ya da irsaliye kaydında ve iptalde. Süreyle çözen: CariPlus [40]✔ ve Wolvox'ta süresi dolan teklifin blokesi [3].
**Ekran.** En anlaşılır örnek CariPlus: Eldeki 48 · Ayrılan 4 · Satılabilir 44 [42]✔. Tuzak: Evobulut'ta ayırma ayrı depoya aktarımla yapıldığından, sipariş yeni siparişle kapatılınca ayrılan "kendiliğinden geri dönmez" [31]✔.

### 8. Kapora
Yaygın yol: para **cariye avans**, fatura gelince açık belgeye sayılır. Paraşüt: "bu meblağ açıktaki faturalarla otomatik olarak eşleşir" [55]. CariPlus: fatura iptalinde para "Müşterinizin avansı olarak kalır" [40]✔. Siparişe bağlayanlar: DİA (yalnız tanıtım sayfası [56]) ve Logo "Sipariş Bağlantı Takibi" (bayi yazısı [17]). Logo "ödemeli sipariş"te cari sipariş anında borçlanır, nakit için tahsilat fişi, taksit için taksit kartı doğar, faturaya taşınır; ödemeli ile ödemesiz sipariş aynı faturaya giremez [11]. Bu, "sipariş para kaydı oluşturmaz" ilkenizin tersidir ve getirdiği kısıt ortadadır.
**Sipariş iptalinde kapora:** hiçbir belgede yok. **Siparişten taksitli satış:** Logo'da var, Wolvox'ta adı geçiyor; küçüklerde taksit satışta kurulur.

### 5. Teklif → sipariş
Taşınan: müşteri, satır, fiyat, iskonto, döviz ve kur. Evobulut'ta yeni belge bugünün tarihiyle ve onaysız açılır; "Bir tekliften yalnız bir belge oluşturulur", ikincide ilk belgenin numarası söylenir [32]✔. Zirve'de teklif kaydının kendisi siparişe dönüşür, yani teklifin aslı ayrıca kalmaz (çıkarım) [53]✔. Sipariş anında fiyat değişirse teklifin ne olduğu hiçbir belgede yok; bağlı teklifin kilitlendiği yazıyor (Evobulut).
**Kur:** teklifteki kur gelir, istenirse güncellenir (Evobulut [32]✔, Logo ayarı [12]); CariPlus'ta sabitlenen kur faturaya kadar gider [40]✔.

### 4. Carisi olmayana teklif
Zirve: "Kayıtlı olan veya olmayan carilere teklif oluşturulan butondur" [53]✔. Evobulut serbest ad kabul etmiyor, teklif ekranında cari açtırıyor [33]✔. Carinin hangi adımda açıldığını yazan belge yok; "kabul edilince" kararınıza ters bir yaygın uygulama görülmedi.

### 1. Teklif ekranı
Ortak alanlar: müşteri, tarih, geçerlilik, ödeme koşulu, teslim süresi, satır iskontosu, döviz / kur, not. Geçerlilik çoğunda **hazır dolu** gelir (Evobulut ayardan, Motus 30 gün).
**Kartsız satır:** serbest metin satırına açıkça izin veren belge bulunamadı. Evobulut ekranda hızlı stok ya da hizmet kartı açtırıyor [33]✔; Paraşüt faturada kayıtsız ürünü o anda kaydettiriyor (teklifte ayrıca yazmıyor) [52b]✔.
**Çıktı ve gönderme:** logo, IBAN, imza (CariPlus); PDF e-posta (Paraşüt); WhatsApp (Paraşüt mobil); bağlantıdan müşteri onayı (yalnız CariPlus). **Excel çıktısı:** belgede yok. Evobulut'taki "Excel" düğmesi ters yönde: satırları teklifin **içine** alıyor [33b]✔. Teklifi Excel olarak vermeniz piyasada az rastlanan bir artı.

### 2. Durumlar
"Süresi doldu" iki türlü: durum olarak (Motus pasife alır, Defteran'da ayrı durum) ya da yalnız işaret (Evobulut'ta kırmızı ve bildirim, durum değişmez [33]✔). Dönüştürmeyi engelleyen: CariPlus, Zoho (tarih uzatılınca açılır).
**Kısmî kabul:** ayrı özellik yok. Yollar: çevirmeden önce miktarı düzeltmek (Zirve [53]✔), revize edip yeniden göndermek (CariPlus), tek satır bağlamak (Evobulut). Logo yalnız **fazlasını** engelliyor [10]✔.

### 10. Numara ve yıl sonu
En açık iki belge aynı şeyi söylüyor: **yalnız bekleyen miktar** taşınır. Vio: "bekleyen kısmı yeni yıla aynı tarih ve fiş no ile aktarılır" [59]✔. Logo: "Kapandı" ve "Tamamı Sevkedildi" siparişler devredilmez, kısmî satırda "sadece bekleyen miktar devredilir", numara eski ya da yeni seçilir [14]✔. Vio, yeni yılda irsaliyesi kesilmiş siparişi devir yenilenirken silip yeniden kurmaz, uyarır [59]✔. İki yılda birden faturalamayı önleyen kural hiçbir belgede doğrudan yazmıyor; önlem kalanı taşımak ve ikinci aktarımı durdurmak (çıkarım). Elinizdeki Wolvox notu doğru yönde: durumlar seçiliyor [8]✔.
Yılbaşında numaranın sıfırlanması: yalnız örneklerden görülüyor (TKL-2026-0047); kural yazan yok.

### 3, 9, 11. Kısa
**Revizyon:** üç yol da var (eski hâli sakla / yeni sürüm / üstüne yaz); numara genelde aynı kalır. **Alış siparişi:** küçük programların çoğunda var; ne kadar kullanıldığına dair veri yok. Wolvox'ta sakınılacak davranış: gelen e-faturayla eşleşmeyen satır varken sipariş "muhasebelendi" olabiliyor [9b]. **Rapor:** açık / kısmî / kapanmış sipariş listesi ortak; dönüşüm oranı yalnız Motus'ta.

### Kullanıcılar neye kızıyor? (12 kayıt okundu; yerlilerde kural değil, çalışmama şikâyeti ağırlıkta)
- Teklif ya da proformanın **çıktısını alamamak**, gönderememek: Paraşüt, İşbaşı (en çok yinelenen) [80][81]
- Teklifin yalnız pahalı pakette olması: Faturaport [82]
- Siparişten **kısmî fatura** kesememek, kalanı görememek: QuickBooks [73]
- İade ya da iptalden sonra siparişin yanlış açık kalması: Odoo, Zoho [72][71]
- Ayrılmış ya da olmayan malın satılabilir görünmesi, stokun iki kez düşmesi: Akınsoft, BizimHesap [83][84]

---
## 4. MEVZUAT (hukuk görüşü değildir)
| Konu | Kural ve alıntı | Dayanak |
|---|---|---|
| Süreli teklif | TBK m. 3: süre veren "bu sürenin sona ermesine kadar önerisiyle bağlıdır"; kabul süre içinde ulaşmazsa bağlılık biter | [90]✔ resmî |
| Süresiz teklif | TBK m. 5: yanıtın ulaşmasının beklenebileceği ana kadar bağlar | [90]✔ resmî |
| "Bağlayıcı değildir" | TBK m. 8: bağlı olmama hakkı açıkça belirtilirse bağlamaz | [90]✔ resmî |
| Damga: teklif, proforma | Yok. 43 seri no.lu tebliğ (RG 04.02.2005 / 25717): "teklifnameler de tablodan çıkarılmış"; proforma da teklifname sayılır | [91]✔ aktarma |
| Damga: sipariş | Karşı taraf kabul şerhi düşer, kabul mektubu verir ya da sözleşme yapılırsa doğar (özelge 01.11.2011, …DMG-1360-955). Binde 9,48 | [92]✔ aktarma; oran [93] üçüncü kişi |
| Damga: e-posta | Güvenli e-imza yoksa aranmaz (özelge 22.05.2015, …55873) | [94] aktarma |
| Fatura süresi | VUK 231/5: teslimden "itibaren azami yedi gün içinde" | [95] aktarma |
| Kapora | Özelge 16.05.2013, 87247876-195.01-4: avans için "fatura düzenlenmesine de gerek bulunmamaktadır"; KDV de hesaplanmaz; asıl fatura avans dahil **toplam** bedelle | [96]✔ resmî |
| Avansa fatura kesilirse | KDVK 10/b: belgedeki tutarla sınırlı olarak KDV doğar | [97] resmî |
| 2026 fatura sınırı | **12.000 TL doğru**: 588 sıra no.lu VUK tebliği, RG 31.12.2025 / 33124 (5. mükerrer), m. 232 | [98]✔ aktarma |
| 2027 fatura sınırı | **Henüz yok** (31.12.2026 05.25 TSİ'ye kadar arandı). Basındaki 15.339 TL yalnız %27,83'lük hesaptır | [99]✔ basın |
| Bağlanma / cayma parası | TBK 177: aksi yazılmadıysa cayma parası değildir, alacaktan düşülür. TBK 178: cayma parası yazıldıysa veren cayarsa yanar, alan cayarsa iki katını öder | [90]✔ resmî |
| Proforma üstüne ne yazılır | Resmî kural bulunamadı | – |

**Yorum (ayrı tutulmalı)**
- Geçerlilik tarihi basmak firmayı o güne kadar **bağlar**. Aynı belgede "bağlayıcı değildir" de yazarsa çelişir; ikisi birden hazır metne konmamalı.
- Süresi geçen ya da miktarı değiştirilen kabul, eski teklifin kabulü değil yeni öneri sayılır (m. 1 ve 3'ten çıkarım). Süresi dolmuş teklifi siparişe çevirmek yasak değil: engel değil soru yeterli.
- Basılan teklif ya da siparişteki **"Müşteri onayı: kaşe / imza"** kutusu, bedel yazılı belgeyi vergilendirilebilir sözleşmeye çevirebilir (100.000 TL'de 948 TL). Kutu hazır açık gelmemeli.
- 7 gün siparişten ya da paradan değil teslimden başlar; parça teslimde her parça için ayrı (çıkarım).
- Sipariş iptalinde kapora kendiliğinden gelir yazılmamalı; caride müşterinin alacağı olarak durmalı.
- 01.01.2027'de işletme hesabı ve basit usul mükellefi için kâğıt **fatura** dönemi kapanıyor (573 ve 589 sıra no.lu tebliğler, aktarma [100]); perakende fişi kalkmıyor.

---
## 5. NOTLARDAKİ CÜMLELER
| Notta | Sonuç |
|---|---|
| "Sipariş blokesi, faturaya dönüşene kadar başka müşteriye satılmasını önler" | **Kısmen.** Cümle e-ticaret makalesinden: bloke "stok fazlası satışın önüne" geçer, faturada kalkar [2b]✔. Normal siparişte de var ama iki yerden açılması gerekiyor: sipariş ayarı **ve** sipariş durumu [2]✔. Engel mi uyarı mı, kapalı mı geliyor: belgede yok ✔ |
| Tiger 3: teklif → sipariş → irsaliye → fatura | **Var** [10][11]; tekliften doğrudan faturaya geçiş belgede yok |
| Tiger 3: seçili sipariş / irsaliyelerden toplu fatura | **Var** (GO 3 kılavuzu) [11] |
| Tiger 3: ambar ve sipariş bazlı rezervasyon kuralları | **Bu hâliyle belgede yok.** Satırda Rezerve Evet / Hayır var. Verdiğiniz "Sipariş Bazında Rezervasyon" PDF'i Tiger'ın değil, **Netsis üretim planlamasının** belgesi [24]✔ |
| Tiger 3: satır koşulları hedefe aktarılır | **Kısmen**; kur ve genel indirim ayara / seçime bağlı [11][12] |
| Netsis toplu irsaliye / fatura 9.0.50 ve üzeri | Özellik var görünüyor, **sürüm numarası doğrulanamadı** [yalnız arama özeti] |
| Başlıkta TEK üst belge alanı | **Yetmez.** Kısmî takip yapanlar bağı satıra kuruyor (Evobulut, Logo, DİA). Başlıktaki alan yalnız gösterim olabilir |
| "Kalan = sipariş − sevk" | **Eksik.** İrsaliyesiz faturada ve kapatılan kalanda yanlış kalır. Belgelerdeki karşılığı: kalan = sipariş − (irsaliye ya da faturayla giden, bir kez) − elle kapatılan |
| 2026 sınırı 12.000 TL, 588 | **Doğru** ✔ |

---
## 6. ÖNERİ (karar kullanıcınındır)
Gerekçelerde program adı geçen yerler belgeye dayanır, öbürleri görüştür.

**2.5.8'e girsin**
- Satır bağı: fatura satırı → sipariş satırı → teklif satırı. *Kısmî takip ve birleştirme ancak böyle doğru kalır.*
- Kısmî faturalama; fatura siparişin kalanıyla dolu gelir. *Altı küçük programın belgesinde var (Evobulut, Z-Dönüşüm, DİA, Vio, CariPlus, Hesapcini); QuickBooks forumunda yinelenen eksik şikâyeti bu.*
- Kalan ayrı saklanmasın, yaşayan faturalardan hesaplansın. *Fatura iptal ya da silinince kendiliğinden geri açılır; Evobulut'ta "yeniden hesapla" düğmesi olması saklanan sayının kayabildiğini düşündürüyor (çıkarım).*
- "Kalanı kapat" ve geri açma. *Kapatmayı geri alınamaz yapan Evobulut'ta yanlış basış düzeltilemiyor.*
- İadede sipariş kendiliğinden **açılmasın**; istenirse tek soru: "Yerine yenisi gönderilecek mi?" *Sessiz açma şikâyet doğuruyor (Odoo), Logo bunu seçime bırakıyor.*
- Aynı cariye birden çok siparişi tek faturada toplama. *Satır bağı olunca ek maliyeti az, KolayBi ve Logo'da var.*
- Fazla teslimde engel değil soru; stok eksiye düşerken sorduğunuz gibi. *Piyasanın hazır ayarı izin ya da uyarı.*
- Tekliften doğrudan faturaya geçiş de olsun. *Paraşüt, Evobulut, CariPlus ve Wolvox'ta var; Paraşüt'te tek yol.*
- Kapora = cari tahsilatı / avans, siparişte yalnız not ve bağlantı; iptalde para avansta kalır. *İlkenize, özelgeye ve bugünkü avans düzeninize uyar.*
- Geçerlilik tarihi hazır dolu; süresi dolanı çevirirken soru. *Hukuken bağlayıcı süre belirsiz kalmaz.*
- Kısmî kabul: siparişe çevirirken miktarı düşürmek yetsin, teklifin aslı değişmesin. *Ayrı ekranı hiçbir küçük program yapmamış.*
- Sipariş silinir ya da iptal edilirse teklif yeniden "Kabul edildi, siparişi yok" olsun. *Belgelerde boşluk var, kullanıcı çıkmazda kalmasın.*
- Dövizlide kur sorusu: teklif / sipariş kuru mu, bugünkü mü. *Evobulut ve Logo ikisini de sunuyor.*
- Yıl sonunda yalnız açık olanlar, kalan miktarıyla ve **eski numarasıyla**. *Vio ve Logo'nun ortak yolu; müşterinin elindeki kâğıtla tutar.*
- Kartsız (özel ölçü, hizmet) satır. *Belgelerde kart isteniyor; küçük işletmede özel iş sık, fark yaratır.*

**Kullanıcıya sorulacak: stok ayırma.** İki seçenek:
- **A.** Ayırma yok, yalnız bilgi: Elde 48 · Siparişte 4 · Kalır 44; 44'ten fazlası satılırken bugünkü gibi soru. *Küçüklerin çoğu ayırma yazmıyor; ek iş çıkarmaz.*
- **B.** Siparişte işaretle ayırma, hazır değer kapalı (DİA gibi); ayrılana dokunan satışta engel değil uyarı.
- Önerimiz A; B aynı ekranın üstüne sonradan eklenebilir.

**2.6.0'a kalsın**
- İrsaliyeyle kalan düşürme ve "irsaliye mi fatura mı önce" kuralı. *Satır bağı şimdiden irsaliyeyi de alacak biçimde kurulmalı.*
- Satın alma siparişi. *Çoğunda var, ama istenen satış tarafı.*
- Teklif revizyon geçmişi. *İlk sürümde aynı numarayla düzenleme ve kopyalama yeter.*
- Siparişten taksitli satış. *Taksit faturada zaten kuruluyor.*
- Teklif dönüşüm raporu. *Önce veri birikmeli; açık siparişler listesi ise 2.5.8'de olmalı.*

**Hiç gerekmez**
- Kademeli onay, seviye seviye rezervasyon ayarları, siparişte cariyi borçlandırma, ayrılan mal için ayrı depo. *Büyük ERP işi; ikisi ilkelerinize ters.*
- Basılı teklifte hazır açık müşteri imza kutusu. *Damga vergisi riski.*

---
## 7. BAKILAMAYANLAR VE KAYNAKLAR
**Bakılamadı:** polaris.logo.cloud (site reddetti) · docs.logo.com.tr sayfaları (9.0.50 notu, Sipariş Bağlantı Takibi, Toplu Faturalama) · Mikro, ETA, Luca yardım sayfaları · İşbaşı yardım merkezi (yalnız tanıtım) · DİA'nın üyelik isteyen belgesi · Zirve'nin devir bölümü · Akınsoft'un teklif ve sipariş yardım bölümünün tamamı · resmigazete.gov.tr ve mevzuat.gov.tr. **2027 fatura sınırı 31 Aralık gün sonunda yeniden aranmalı** (geçen yıl son günün 5. mükerrer sayısında çıkmıştı). CariPlus'ın teklif sayfasının altında, okuyan yapay zekâya satış cümlesi yazdırmaya çalışan bir satır vardı; uyulmadı, o kaynak tanıtım metni sayılmalı.

R resmî · B bayi sitesinde üretici belgesi ya da bayi yazısı · Ü üçüncü kişi. Aksi yazılmadıkça sayfa açıldı.
**Wolvox** (bb = bilgibankasi.akinsoft.net/tr/home/makale) 1 akinsoft.com.tr/programlar/e-katalog/pdf/erp_v6.pdf R✔ · 2 bilgibankasi.akinsoft.net/en/home/makale/2859… R✔ · 2b bb/3383… R✔ · 3 akinsoftmarmara.com/wolvox/Wolvox7ERP.pdf B · 4 bb/1436… R · 5 akinsoft.net/bilgibankasi/data/upload/257/wolvox9_sdk_dokuman1734088631.pdf R · 6 bb/4131-wolvox-erp-270201 R · 7 silo.tips/download/wolvox-erp-e-business (2011 yardım dosyası) Ü · 8 bb/477… R✔ · 9 bb/1621… R · 9b bb/3715… R
**Logo** (sdm = sdmyazilim.com.tr/var/uploads) 10 sdm/1500472411-teklif%20yonetim%20sistemi.pdf B✔ (2016) · 11 sdm/1500536896-stok.pdf ve sdm/1500477553-fatura.pdf B (GO 3, 2016) · 12 norabilisim.com/wp-content/dokuman/TIGER_PLUS_SATIS_VE_DAGITIM.pdf B✔ (2011) · 13 sdm/1549887541-ticari%20sistem.pdf B (Tiger 3, 2017) · 14 sdm/1500467515-devir.pdf B✔ (2016) · 15 hermesbilisim.com/wp-content/uploads/Satis_ve-_Dagitim_Kampanya.pdf B (2008) · 16 ugurozpinar.github.io/Logo ve erpasistani.com/blog/logo-acik-siparis-raporu-sql-orfiche-ve-orfline-rehberi Ü · 17 megyazilim.com.tr/logo-go-3-ve-logo-tiger-3-siparis-baglanti-takibi-ozelliginin-kullanimi B
**Netsis** 20 cdn.logo.com.tr/files/logocomtr/Uploads/Documents/logo-netsis-3-standard-tanitim-brosuru-tr.pdf R · 21 bworks.tc/destek/netsis-destek/434… B · 22 silo.tips/download/b2b-versiyon-iin-ynetim-paneli-aklamalar Ü · 23 silo.tips/download/sene-sonu-devr-4 Ü · 24 docs.logo.com.tr/download/attachments/50684713/Support_Siparis_Bazında_Rezervasyon… R✔
**Evobulut** (ek = evobulut.com/kullanim-kilavuzu, hepsi R) 30 ek/siparisten-irsaliye-ve-fatura-nasil-olusturulur ✔ · 31 ek/siparis-nasil-kapatilir ✔ · 32 ek/teklif-siparise-veya-faturaya-nasil-donusturulur ✔ · 33 ek/verilen-teklif-nasil-olusturulur ✔ · 33b ek/teklif-modulunde-excel-aktar-ozelligi-nasil-kullanilir ✔ · 34 ek/teklif-durumu-nasil-takip-edilir · 35 ek/teklif-onayi-ve-revizyon-nasil-yapilir · 36 ek/siparis-rezerve-islemi-nasil-yapilir · 37 ek/fatura-onayi-ve-iptali-nasil-yapilir · 38 ek/satis-raporlari-siparis-raporu-nasil-alinir ve ek/kullanici-izinleri-ve-yasaklari-nelerdir · 39 ek/genel-parametreler-siparis-yonetimi
**CariPlus** (R, tanıtım) 40 cariplus.com.tr/sss ✔ · 41 …/modul/teklif-yonetimi ✔ · 42 …/modul/stok-takibi ✔ · 43 …/modul/irsaliye-yonetimi. **Motus** (R) 44 motusbulut.com/siparis-yonetimi-programi ✔ · 45 …/teklif-modulu-profesyonel-satis-teklifi · 46 …/blog/fiyat-teklifi-hazirlama-ve-teklif-takibi · 47 …/blog/satis-irsaliyesi-kesme-8-adim-faturaya-cevirme
**Paraşüt** (pk = parasut.com/kullanim-kilavuzu, R) 50 pk/satis-oncesi-teklif-ve-proforma-fatura-yonetimi ✔ · 51 parasut.com/teklif-hazirlama-programi ✔ · 52 pk/parcali-urun-gonderim-senaryosu · 52b pk/satis-faturasi-olusturmak ✔ · 55 pk/cari-hesap-bakiyesi-takibi. **Zirve** (R) 53 blog.zirveyazilim.net/zirve-on-muhasebe-kullanim-kilavuzu ✔ · 54 …/zirve-ticari-finansman-siparis-girisi-ve-onaylama-surecleri-nasil-gerceklestirilir
**DİA, Vio, öbürleri** (R) 56 dia.com.tr/cozum/siparis-takip-programi · 57 doc.dia.com.tr sipariş kalemi modeli ✔ · 58 vioyazilim.tr/urunler/1232… · 59 vioyazilim.tr/blog/952… ✔ · 60 hizlisatis.bilsoft.com/HizliSatis/SiparisVeTeklif · 61 ziraatbank.com.tr/z-donusum/on-muhasebe/siparis-yonetimi · 62 bizimhesap.com/blog/bizim-hesap-ile-teklif-hazirlama · 63 developer.kolaybi.com/docs/proformas/create · 64 kolaybi.com/destek/satis-yonetimi ✔ · 70 zoho.com/us/inventory/help/sales-orders/other-actions.html · 71 help.zoho.com/portal/en/community/topic/void-an-invoice-and-a-sales-order Ü · 72 odoo.com/forum/help-1/credited-invoices-appear-again-in-to-invoice-235383 Ü✔ · 73 quickbooks.intuit.com/community, "Invoicing partial quantities from a sales order" (08.07.2025) Ü
**Şikâyet** (sikayetvar.com, Ü) 80 /parasut/proforma-fatura-pdf · 81 /logo-isbasi (21 Kasım) · 82 /faturaport/proforma-ve-teklif-ozelligi-olmadan-avantaj-paketi-yetersiz · 83 /akinsoft (stok senkronizasyonu, 14 Ağustos) · 84 /bizim-hesap (stok, 25 Ağustos)
**Mevzuat** 90 csgb.gov.tr/Media/xgjbrxit/6098-sayılı-borçlar-kanunu.pdf R✔ · 91 alomaliye.com/2005/02/04/damga-vergisi-kanunu-genel-tebligi-seri-no43 ✔ · 92 nelsus.com.tr/siparis-emrine-baglanan-alimlarda-duzenlenen-siparis-emirlerinin-damga-vergisi-hk ✔ · 93 pwc.com.tr damga vergisi oranları Ü · 94 lexpera.com.tr/mevzuat/ozelgeler/97895701-155-1-2013-165-55873-sayili-ozelge · 95 turmob.org.tr/ekutuphane/Read/5832cf9b-d388-4407-ad0d-bdf221958d97 · 96 ynokc.gib.gov.tr/UploadedFiles/Files/69-16.05.2013_tarihli_ve_4_sayili_ozelge.pdf R✔ · 97 gib.gov.tr/node/83013/pdf R · 98 alomaliye.com/2025/12/31/vergi-usul-kanunu-genel-tebligi-sira-no-588 ✔ · 99 yenibakishaber.com ve evrenozmen.com.tr/2027-fatura-amortisman-vergi-cezalari-sinirlari Ü✔ · 100 alomaliye.com/2025/12/31/vergi-usul-kanunu-genel-tebligi-sira-no-589
