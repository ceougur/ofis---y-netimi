# PG — Gider Ödemesi (Karşılığını da Yaz) plan raporu (2.5.2; yalnız belge)

## SONUÇ
Cariye ödeme yapılan 14 yol koddan çıkarıldı. Bunların 10'unda, borcu olmayan cariye yapılan ödeme bugün ödeme gününde vadeli "Tahsil Edilecek Borç"
(verilen avans) kalemi oluyor ve ertesi gün zilde gecikmiş görünüyor. Bu yollar: cari kartı Ödeme'nin üç yolu, Çek / Senet verme ve ciro, faturayı aşan
ödeme, mobil, zilden Ödeme Gir, POS İadesi ve POS komisyon tahsili. Kasa ve Banka giderlerinde cari olmadığı için böyle bir kalem oluşmuyor. "Banka'dan
cari ödemesi" diye ayrı bir yol yok; bu, cari kartındaki Havale / EFT yoludur. Onaylı yedi madde koda karşı tasarlandı. Karşılık, ödemeye bağlı ayrı bir
Alacak satırı olarak yazılır. Ödemeyle tek işlemde kaydedilir, düzeltilir, silinir ve geri alınır. Tek borç sırasında ikisi birlikte netleşir; hiçbir
yolda bağsız kayıt kalmıyor. Dokuz para / defter sorusu öneri ve sayı örnekleriyle yazıldı. Hepsinin yanıtına kadar kod ve kâhin bekler (ders 43). Program
bu turda ÇALIŞTIRILMADI: disk boş 1,5 GB (5 GB kuralının altında), başlangıçta yük 8,26 / 4 idi. Ölçüm yerine kod ve programın kendi testleri kanıt olarak
kondu; bu nedenle ölçüm DOĞRULANMADI.

## YAZILAN BELGELER
- `docs/devir/2.5.2-DEVAM/pg-tasarim.md`: §1 yollar tablosu (`git grep` çıktısıyla), §2 bugünkü davranış, §3 tasarım (görünürlük, hatırlanma, tek işlem
  tablosu, Gider Türü, stopaj notu, toplu Karşılığını Yaz, kilit / devir, KDV, ekstre, yazım düzeni), §4 (a)(b)(c), §5 sorular, §6 baş mimar kararları,
  §7 paketleme (dosyalar, ekran senaryoları, hız bütçesi, mali müşavir, sıra), §8 kılavuz taslağı, §9 kâhin girdisi
- `docs/devir/2.5.2-DEVAM/pg-rapor.md` (bu dosya)

## KULLANICIYA SORULMALI (para / defter kuralı; 5 dk yetkisi YOK; ayrıntı ve sayılar pg-tasarim.md §5)
Ortak örnek: ev sahibine (Diğer, açık borcu yok) 16.10'da 9.000 TL havale. Bugün: bakiye Borçlu 9.000; Vade Takip'te "Tahsil Edilecek Borç 9.000";
zilde "Tahsilat alınmadı"; gider 0.
1. **S-PG-1 Gider Türü → hesap.**
   - A (öneri): Faturadaki gider türü listesi kullanılır, "Maaş ve Personel" eklenir; Demirbaş, Banka Masrafları ve POS Komisyonları listede yer almaz.
     Kira 770, Reklam 760, Diğer ya da türsüz 770.90. Örnekte gider 770'e 9.000, bakiye 0, Vade Takip 0.
   - B: Hesap her zaman 770.90 olur; tür yalnız açıklamaya yazılır. Reklam da Genel Yönetim satırına düşer.
   - Kör nokta (bilgi): Banka "Diğer Gider"in varsayılan hesabı 659'dur. Kira bu yoldan girilirse 659'a düşer; kılavuz taslağı "770'i seçin" diyor.
2. **S-PG-2 Gider Raporu (Türüne Göre) Gider Ödemelerini göstersin mi.**
   - A (öneri): Evet. Örnekte Ekim satırında "Kira 9.000" görünür.
   - B: Hayır; rapor yalnız faturaları gösterir, Kira 0 olur.
3. **S-PG-3 Açık borç varken aşan kısım.** Örnek: 3.000'lik açık Alacak Yaz + 12.000'lik ödeme.
   - A (öneri): Ödeme otomatik bölünür; 3.000 borcu kapatır, 9.000 karşılık yazılır, bakiye 0.
   - B: Açık borç varken kutu görünmez; kutusuz girilen 9.000 avans olur.
4. **S-PG-4 Çek / Senetle ödeme.**
   - A (öneri): Kutu görünmez; form "önce Alacak Yaz, sonra çek" der.
   - B: Kutu evrakla bağlı olur (evrak silinir / geri alınırsa karşılık da gider; karşılıksız dönerse karşılık kalır).
   - C: Uç durum böyle kalsın (BİLİNEN SINIR).
5. **S-PG-5 Toplu Karşılığını Yaz: tarih ve kilitli dönem.** Örnek: dönem 31.10'a kadar kilitli.
   - A (öneri): Ödemenin tarihi kullanılır. Kilitli dönemdeki kalem "Dönem kilitli" diye ayrı listelenir ve yazılmaz.
   - B: Bugünün tarihi kullanılır. Gider Aralık'a düşer; Ekim mizanında cari borçlu 9.000 kalır.
6. **S-PG-6 Karşılıksız ödeme önerileri (a)/(b)/(c).**
   - A (öneri): (a) bilgi satırı (ayrı bir soru penceresi değil); (b) avans kaleminin etiketi "Verilen Avans (Karşılığı Girilmedi)", zil grubu
     "Karşılığı Girilmedi", düğme "Karşılığını Yaz"; (c) kılavuz. Sayılar aynı kalır, yalnız metin değişir. S96'nın etiket metni bu kalem için değişir.
   - B: Yalnız (a) ve (c) yapılır; metin bugünkü gibi kalır.
7. **S-PG-7 Mobil Ödeme.**
   - A (öneri): Kutu mobilde de görünür ve carinin varsayılanıyla gelir; bakiye 0 olur.
   - B: Mobilde kutu yoktur; ödeme avans olarak kalır, masaüstünde Karşılığını Yaz ile kapatılır.
8. **S-PG-8 Düzeltmede karşılık tutarı.** Örnek: 12.000 → 10.000.
   - A (öneri): Kayıttaki bölünme korunur; karşılık 7.000 olur.
   - B: O anki açık borca göre yeniden hesaplanır. Arada 2.000'lik Alacak Yaz girilmişse karşılık 5.000 olur.
   - C: Uç durum böyle kalsın.
9. **S-PG-9 Devirden önceki karşılığı girilmemiş avans.**
   - A: Devirli dosyada yeni yılın tarihiyle Karşılığını Yaz.
   - B (öneri): Devir ön izlemesinde bilgi satırı gösterilir (devir durmaz).
   - C: Uç durum böyle kalsın.

Öneriyle uygulanacaklar (para kuralı değil; bilgi diye gösterilir, §5.10):
- Kutu yalnız Tedarikçi ve Diğer türlü caride görünür.
- Fatura ya da iade seçiliyken ve POS İadesi'nde kutu gizlenir.
- Cari varsayılanı carinin kaydında tutulur ("Bu caride hep işaretli gelsin").
- Karşılık ödemeden önce yazılır.
- Ekstrede satırın adı "Gider Karşılığı · <Tür>" olur.
- Toplu yazım tek işlemdir.

## BAŞ MİMAR KARARI GEREKİYOR (pg-tasarim.md §6)
- **BM-PG-1:** Karşılığın tek borç sırasındaki bağı. Öneri: bağ, sıranın ve fatura kapamasının girdisinde kurulsun. Çift, girdiden birlikte çıkar; yeni
  kapama sırası gerekmez. Bağsız bırakılırsa iki bozulma yolu var:
  - Aynı gün bir Borç Yaz varsa S97 netleşmesi karşılığı onunla netleştirir ve ödeme yine avans olur.
  - Ödemeden önceye tarihli olarak sonradan girilen alış faturasını ödeme FIFO ile kapatır; karşılık "Ödenecek Borç" olarak açık kalır.
- **BM-PG-2:** GÖ kod turu TEK BORÇ SIRASI ZİNCİRİ'nin sonuna girsin (KİLİT → D4a-2 → Ç5-C → GÖ). Gerekçe: tek borç sırası girdisine ve defter rotasına
  dokunuyor. Takvim sıkışırsa alternatif GÖ-A / GÖ-B bölmesi; öneri tek tur.
- **BM-PG-3:** Göç: karşılık satırına gider türü kodu, cariye Gider Ödemesi varsayılanı. Tek göçte iki kolon; numara ana oturumdan.

## PLANIN ESKİYEN YERLERİ
1. 28.11 yanıtındaki "Banka '+ Diğer İşlem → Diğer Gider'" yolu varsayılan olarak 659'a yazar; kira için Hesap 770 seçilmeli. Kılavuz taslağı bunu
   yazıyor.
2. "Gider Türü (Kira, Maaş, Diğer)": programın gider türü listesinde Maaş yok. Ayrıca fatura giderleri 770'e yazılıyor, "ilk adımda 770.90" ise
   Sınıflandırılmamış alt hesap. Tutarlılık S-PG-1'de soruluyor.
3. "Banka'dan cari ödemesi" ayrı bir yol değil: Banka penceresinde cari alanı yok. Cari ödemesi cari kartının Havale / EFT yoludur; Banka'dan Ters
   Kaydet'e de kapalıdır.
4. Plan listesinde olmayan yollar: fatura kartı Ödeme Yap'ın aşan kısmı, mobil Ödeme, zilden Ödeme Gir, Portföyden Ciro, POS İadesi.
5. "Vade Takip'teki verilen avans satırından": bugün avans kalemi Borç Yaz kalemlerinden ayırt edilmiyor (aynı etiket ve kaynak). Ayırt edici alan
   gerekir (S-PG-6'dan bağımsız olarak düğme için de).
6. WhatsApp: hatırlatma bugün yalnız gecikmiş taksiti olan cariye gidiyor. Ev sahibi tek başına hatırlatma almıyor; ama taksidi de olan carinin
   hatırlatma tutarına avans ekleniyor. Ç5-C bunu değiştirecek.
7. İş listesindeki iki ön koşul eksik:
   - KC-35 yalnız cari kâhini diyor; Gider Ödemesi defter kuralı muhasebe kâhinine de girer, aynı pakete eklenmeli.
   - GÖ'nün ön koşuluna (PG + KC-35) BM-PG-2 kabul edilirse Ç5-C de eklenir.

## ÖNERİLEN PAKETLEME VE SIRA
1. PG soruları kullanıcıya iletilir.
2. Yanıtlar gelir.
3. Mali müşavir kısa temas yapar (kural kitabına C-04 satırı ve gider türü → hesap görüşü).
4. KC-35 TOPLU bakımı yapılır: cari kâhini ile muhasebe kâhini, POS iadesi dil adımıyla birlikte.
5. GÖ kod turu zincirin sonunda yapılır. Dokunduğu dosyalar ve ekran senaryoları pg-tasarim.md §7.1–§7.2'de.
6. Ana oturum yeniden koşar, hız kabul ölçümünü yapar (değişen okuma yolları §7.3) ve ekran yürüyüşünü yapar.
7. Dar kontrol yapılır.

## KÂHİN BAKIMINA GİRDİ (pg-tasarim.md §9; program dosya / alan adı yok)
- Cari kâhini G1–G10 ve senaryo önerileri. Aynı gün netleşme, geriye tarihli fatura, silme / geri alma, eski avansa sonradan karşılık ve kilitli dönem
  senaryoları dahil.
- Muhasebe kâhini M1–M5.
- WhatsApp kâhini: kural değişmez, yalnız gecikmiş tutarı değişir. Bir senaryo eklenir.
- Yanıt gelene kadar kâhin "[S-PG-n yanıtı]" satırlarını iki dallı kurar.

## DOĞRULANMADI
- Yolların programda uçtan uca ölçümü (§2) yapılmadı. Nedeni disk (1,5 GB boş) ve yük. Kanıt olarak kod, kâhin senaryoları d17 / d18 / d22 / d23,
  test/tyk-tur2b2-250.test.mjs:290 ve kullanıcının 28.11 gözlemi kullanıldı.
- Yaygın programların (Mikro, Netsis, Logo, AKINSOFT) bu konudaki davranışı: belgeleri okunmadı, dayanak yazılmadı.
- "Tahsil Edilecek Borç" metnini okuyan 46 dosyanın hangilerinin avans kalemi içerdiği sayılmadı; kâhin bakımı ve kod turu sayacak.

## SONRAKİ SÜRÜME (20.11 kuralı)
- Banka "Diğer Gider" varsayılan hesabının (659) kira gibi genel giderlerde yanlış satıra düşmesi bu planın kapsamı dışında (kör nokta). İstenirse ayrı
  soru olur.

## ORTAM
- Başlangıç: yük 8,26 / 4 çekirdek, bellek boş 9 GB, disk boş 1,5 GB.
- Ara okuma: yük 2,17, disk 1,5 GB.
- Disk 5 GB kuralının altında; bu ajan veri yazmadı, yalnız iki belge yazdı. Ana oturumun dikkatine.

## COMMIT LİSTESİ VE DAL UCU
- cb9358afc — PG tasarımı (pg-tasarim.md)
- (bu dosyanın commit'i) — PG raporu
- Taban t252-pg-taban = 9f560d9f; yedek dalı claude/ajan-252-pg (ucu son iletide `git ls-remote` ile). Çalışma dalına / master'a / etikete push YOK.
