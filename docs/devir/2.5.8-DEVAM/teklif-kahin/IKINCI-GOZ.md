# Teklif kâhini: ikinci göz raporu (2.5.8)

Denetlenen: `test/bagimsiz/siparis/` @ 249070a77. İkinci model (`ikinci_model.py`, ee78e37fc) yalnız kural metni ve OLAYLAR.md okunarak, model.py / oz-test.py / KARARLAR.md açılmadan yazıldı ve gönderildi.
G = T2-teklif-kahin-girdi.md satırı. Yük: ortak makine, tek süreç.

## 1. Sonuç
- Üreticinin kurduğu dizilerde SAYI, DURUM ve KABUL / RED farkı 0; yalnız red NEDENİ listesi ayrılıyor (B2).
- Üreticinin hiç kurmadığı hâllerde 1 MODEL HATASI (B1): taksitli taslağın kaydında düşen avans yanlış. 1 satırlık düzeltmeyle fark 0 (kopyada denendi).
- 15 kör nokta, 22 yanlış programdan 5'i elle senaryolardan geçiyor.

| Koşu | Dizi | Olay | Sayı / durum / hüküm farkı | Neden listesi farkı |
|---|---|---|---|---|
| `karsilastir.py --senaryolar` (elle beklenen 468 değer ↔ ikinci model de 0 fark) | 30 | 355 | 0 | 0 |
| `karsilastir.py --tohum 1-5 --dizi 1000 --islem 60 --kucult` (üretici tohumu t×100000+i) | 5.000 | 313.744 | 0 | 2.023 |
| `karsilastir.py --tohum 6 --dizi 200 --islem 200` | 200 | 41.648 | 0 | 287 |
| `karsilastir.py --tohum 7 --dizi 300 --islem 60 --devirsiz` | 300 | 16.708 | 0 | 73 |
| `kor_nokta.py --tohum 1-2 --dizi 1500 --islem 80` (kör noktaları kuran ayrı üretici) | 3.000 | 122.382 | 66 dizi, hepsi B1 | ayrı sayıldı |
| aynısı, model.py'nin bellekte düzeltilmiş kopyasıyla | 3.000 | 123.917 | 0 | – |

5.000 dizide karşılaştırılan değer 29.573.957. İkinci modelde düzeltme gerekmedi. Ham çıktılar: `ham-*.txt`. Fark bulan koşunun çıkış kodu 1'dir (beklenen).

## 2. Farklar
**B1 MODEL HATASI (para)**: G55 "bu fatura taksitsiz ... TEK bir borç olsaydı". `model.py:622` taslağı faturaya çevirirken `_avans_dus(f)`'yi `haric=ad` vermeden çağırıyor; faturanın kendi taksitleri ayrı borç gibi sıraya girip kaporayı alıyor.
En kısa dizi (`ek_diziler.json` 1f): cari_ac · tahsilat 5.000 (01.10) · taslak fatura 05.10, 30.000, 5 taksit, ilk vade 04.10, seçim işaretli · taslagi_kaydet. Model: düşen 0, 5 × 6.000. Doğrusu: düşen 5.000, 5 × 5.000.
İlk vade fatura GÜNÜYSE (1g, günlük iş: "ilk taksit bugün") model yanlış sayı vermiyor ama boşuna susuyor (düşen avans ve taksitler `null`). Aynı fatura taslaksız yazılınca düşen 5.000 (1d, 1b).
**B2 MODEL HATASI (yalnız neden listesi)**: OLAYLAR.md §3 "nedenler aynı anda geçerli BÜTÜN nedenlerdir" der; model ilk nedende duruyor. Program öbür geçerli nedeni gösterirse koşucu yanlış alarm verir.
En kısa dizi (ek 5): cari_ac · sipariş 10 adet · kalani_kapat · onaysız 250 adet fatura → model [siparis_kapali]; geçerli olan [siparis_kapali, fazla_onayi]. Aynı kalıp: yenileme + kapalı; dönmüş teklif + boş kabul / artırma / süre;
kapalı sipariş + cari, para birimi, faturalananın altı, faturalı satır; bağlı faturanın carisi + fazla; siparişi silinmiş + fazla. Çözüm ya nedenleri toplamak ya OLAYLAR.md'ye "ilk engel yazılır" demek.
**B3 GEREKSİZ SUSMA**: (a) taslaksız faturada da ilk vade fatura günüyse düşen kısmın ve ilk taksitin kalanı `null` (ek 1b); G56'ya göre düşen kısım tanım gereği kapanmıştır, 0 olmalı.
(b) Tamamlandı durumundaki siparişte cari değiştirme, faturalananın altına inme, faturalı satırı silme (ek 4a–4c): SORU 4 ne yanıtlanırsa yanıtlansın G37'ye göre red; model susuyor.
(c) Silinen fatura araya kayıt girdikten sonra geri yüklenince (ek 2) ve yalnız fatura tarihi değişince (ek 3) model susuyor; G58 "hiçbiri değişmediyse kart AYNEN kalır (araya başka kayıt girmiş olsa da)" diyor.
**B4** Taksitsiz siparişli fatura sonradan taksitlenir, seçim yazılmazsa model "senaryo bozuk" diye durur (ek 8); OLAYLAR.md bu zorunluluğu yazmıyor → S2.

## 3. Kör noktalar (5.000 dizi; tam tablo 123 satır: `ham-sayim-5x1000.txt`)
Yalnız 20 dizinin altındakiler. "Elle" = o hâli kuran elle senaryo.
| Kural | Dizi | Olay | Elle |
|---|---|---|---|
| G57 ilk vade fatura günü · fatura gününden önce | 0 · 0 | 0 · 0 | YOK (B1 burada saklandı) |
| G58 yalnız fatura tarihi değişir | 0 | 0 | YOK |
| G15 geçerlilik günü düzenlenir | 0 | 0 | YOK |
| G58 peşin değişir | 0 | 0 | e25 |
| G8 kabulde cari açılır · G9 olmayan cari red | 0 · 0 | 0 · 0 | e01 · e05 |
| G26 birimi değişen satır kopar | 0 | 0 | e10 |
| G32 karışık sipariş red · bağlı faturanın carisi red | 0 · 0 | 0 · 0 | e07 · e09 |
| G37 para birimi red | 0 | 0 | e16 |
| G42 belge yılı yazıldığı yıldan başka · tarih başka yıla düzeltilir | 0 · 0 | 0 · 0 | e19 |
| G38 siparişi silinmiş faturayı geri yükleme red | 5 | 9 | e17 |
| G38 başka sipariş yaşarken geri yükleme red | 15 | 19 | e03 |
Üreticide bol, elle senaryoda hiç yok: siparişten ikinci taksitli faturaya avans (356 dizi), toplam değişince düşen avansın değişmesi (492), siparişsiz işaretlenmiş (1.655), carisiz teklife var olan cari (1.654).

## 4. Susulanlar (5.000 dizi)
Üreticinin model sustuğu için diziye almadığı deneme: 9.072 = taksit payının yuvarlanması 4.539 · tamamlanmış siparişi düzenleme 2.697 · iadeli faturaya dokunma 659 · eşit gün + vade 226 · fazla faturalanmış satır 212 ·
kapalı siparişin taslağı 232 (düzenleme 186, silme 38, geri yükleme 8) · reddedilmiş teklifi silme 160 · siparişi silinmiş teklif 126 · silinmiş taslakta fazla 97 · iptal / silinmiş faturalı satır 79 · geri yüklenen kart 31 · iptal kopyası 14.
Dizilerin içinde `sus` olayı 0; `null` değer 555.635 (ikinci modelin ayrıca sustuğu 240). Nedeni (cari × olay): iade 37.063, yuvarlama 15.046, peşinli iptal 8.182; yenileme aralığında durum 27.826 kez okunmadı.

## 5. Hangi yanlış program geçerdi? (`yanlis_program.py --dizi 400`; 22 yanlış, `ham-yanlis-program.txt`)
Elle senaryolardan GEÇENLER (rastgele 400 dizide yakalanma): y04 kapora ikinci taksitli faturada BİR DAHA düşer (149) · y21 yalnız toplam değişince düşen avans eski kalır (46) · y12 taksit aralığı yok sayılır (339) ·
y18 vadeli taksitsiz fatura kendi gününden sıraya girer (23) · y09 kapalı sipariş silinip geri gelince açık olur (3). Hepsi rastgelede yakalanıyor; öncelik y04 ve y21'e elle senaryo.

## 6. SORU (kural metni iki türlü ya da eksik)
S1 (yeni, G51 ↔ G55–56) İlk vade fatura gününden ÖNCE: 05.10 faturası, kapora 5.000, ilk taksit 04.10. Kapora "düşer" (5 × 5.000) ama sıraya göre hemen 04.10 taksitine gider ve düşen 5.000 yeniden borç görünür. Böyle mi, yoksa böyle vade reddedilir mi?
S2 (yeni, G52) Siparişten taksitsiz kesilmiş fatura ertesi gün 5 taksite çevrilirse "Önce Avansı Düş" işaretli mi gelir?
S3 (KARARLAR SORU 4) 100 adetlik sipariş tamamen faturalandı; müşteri 20 adet daha isterse sipariş 120 yapılabilir mi, yeni sipariş mi açılır? En sık ikinci susma nedeni.
S4 (KARARLAR SORU 9b) 100,00 ÷ 6: 16,66 × 5 + 16,70 mi, 16,67 × 5 + 16,65 mi? En sık susma nedeni; yanıt gelince 4.539 deneme sınanır olur.
S5 (KARARLAR SORU 9a) Kapora 13.000; AYNI GÜN 12.000 ve 24.000'lik iki taksitli fatura: ikincisine 1.000 mi düşer (yazılış sırası)?
S6 (KARARLAR SORU 13) B3 (c)'deki okuma (kart aynen kalır) onaylanmalı.

DENENMEYEN: programın kendisi (koşucu ana oturumda); satır iskontosu ve kalem yuvarlaması (G12 kapsam dışı); iadeli carinin parası. SONRAKİ SÜRÜME: yok.
