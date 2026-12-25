YÜKSEK YOK · ORTA bulgu VAR (2: İ-1, V-1)

Kapsam: 8499a3f30 → 1cb3008b8, yalnız Ç, V, İ, C işleri; K2, K3, K4, K7, K10, T1. Betikler ve çıktılar: /root/destek-ortam/dk-inceleme-2/hesap/ (c.mjs, v.mjs, i.mjs, k.mjs; cikti/).

## V-1 (ORTA; K3'e aykırı: yalnız cümle değil, soru da değişti) — aylık stopajı olan ofiste cümle erken kalkıyor, her ay boş yere "Ödenecek Vergiyi Aşıyor" soruluyor
Kaç şart (3): (1) dosya 2.5.4 ile devredilmiş, Devri Yenile yapılmamış (GERÇEK sınıf); (2) Aralık'tan devreden stopaj borcu var; (3) yeni yılda da her ay stopajlı kira faturası var ve ödenen KDV'lerin
toplamı devreden borcu geçti (Şubat sonu). (2) ve (3) kiracı ofisin olağan ayları.
Adımlar (v.mjs V3b; devreden KDV 800 + stopaj 200; aylık kira 1.000, stopaj 200; aylık KDV 400): 26.01 stopaj 200 · 28.01 KDV 800 · 30.01 kira · 05.02 Ocak mahsubu 400 · 26.02 stopaj 200 · 27.02 kira ·
28.02 KDV 400 · 05.03 Şubat mahsubu 400 · 26.03 stopaj 200.
| An | önceki kod 8499a3f30 | yeni 1cb3008b8 | devredilmemiş ikiz (doğru) |
|---|---|---|---|
| 28.02 sonrası pencere | KDV 200, Muhtasar 0, "200 türlere ayrılmadı" | KDV 200, Muhtasar 0, cümle YOK | KDV 0, Muhtasar 200 |
| 26.03 stopaj 200 öde | sormaz | 409 tax-exceeds "Muhtasar ve Stopaj … 0,00 TL; ödenen 200,00 TL bu bakiyeyi aşıyor" | sormaz |
| 26.04 stopaj 200 öde | sormaz | yine sorar | sormaz |
Kira ayın 1'inde girilirse aynı soru 26.04'te çıkar (V3a). Toplam, Mizan 360 ve yazılan kayıt üçünde de doğru; çıkış "Yine de Kaydet" ya da Devri Yenile (V7: 500 / 150 diye doğru ayrılıyor).
Yer: server/routes/tax.mjs:109 (unsplit) → :116 (exceedsCheck, room = b.muhtasar + b.unsplit). Kök: Ocak'ta ödenen stopaj, yeni yılın kira stopajı girilmişse devredenden düşmüyor (lib/tax-shares.mjs:31
spreadUnsplit yalnız eksiye düşen kısmı alır); ödenen bütün KDV ise (yeni yılınki de) devredenden düşülüyor. Payın yanlış yerde kalması ESKİ, cümlenin ve sorusuz payın sıfırlanması YENİ.
En küçük düzeltme (kopyada denendi, cikti/oneri-V.diff, v-oneri.txt): devredenin stopaj payı ay sırasıyla — M ayında ödenen stopaj, M'den önceki ayların bu yılki stopajını aştığı kadar devredendendir (en büyük
aşım). V1, V3a, V3b'de 26.01'den sonraki bütün sayılar devredilmemiş ikizle aynı, soru çıkmıyor (denemede yalnız Kasa'dan ödeme okundu; banka da eklenmeli).

## İ-1 (ORTA; K4'e ve S-255-42 = A'ya aykırı) — iadeden sonra başka alışını tam ödeyen kullanıcıda iade alacağının uyarısı kayboldu; Tümünü Seç onu gider yazdırıyor
Kaç şart (3): (1) ödenmiş alıştan iade var, parası geri alınmamış; (2) aynı tedarikçinin başka bir alışı (iadeden önce ya da sonra) iadeden SONRA mahsup edilmeden tam tutarıyla ödenmiş; (3) Karşılığını Yaz'da
Tümünü Seç. Üçü de sürekli alış yapılan tedarikçide olağan. Gider ve alacak sayısını bozduğu için uç durum elemesine girmez.
Adımlar (j.mjs J2): 01.10 alış 1.200 · 05.10 ödeme 1.200 · 10.10 alıştan iade 360 · 15.10 yeni alış 600 · 20.10 ödeme 600 → Karşılığını Yaz → Tümünü Seç → yaz.
| | önceki kod 8499a3f30 | yeni 1cb3008b8 |
|---|---|---|
| 20.10 satırı, kalan 360 | uyarı 360, seçilmez | uyarı YOK, seçilir |
| yazınca | hiçbir şey yazılmaz; tedarikçi 360 borçlu, 770 = 1.200 | gider 360 yazılır; bakiye 0, 770 = 1.560 (iade alacağı silinir) |
J1 (iki açık alış, biri iade, öbürü sonradan ödenir) ve J3 (iadeden sonra iki alış) aynı. Avans yokken bütün kalan iade alacağıdır.
Yer: server/lib/expense-payment.mjs:213-214 — ödeme ne iadeli faturayı kapatmış ne de son iade gününden önce olduğu için sıraya girmiyor; kalan `due` hiçbir satıra yazılmadan atılıyor.
En küçük düzeltme (kopyada denendi, cikti/oneri-I.diff): ikinci gruba, iadeden sonra olup BAŞKA BİR BORCU KAPATMIŞ ödeme de girsin (`closuresOf(line:<ödeme>).length`). J1–J3 yeniden uyarıyor; İ1 (700) ve
İ2 (500) hücreleri ve i.mjs'in öbür 16 durumu değişmiyor; gider-odemesi-toplu-255 10 / 10.

## Ç — hücreler ve komşular (c.mjs; 1cb3008b8 / 8499a3f30 / v2.5.4)
Ç1: bakiye 700, Tahsil Edilen 100, Kalan 700. Ç2: bakiye 600, Kalan 600, Tahsil Edilen 180 (v2.5.4 aynı); yalnız not: Kalan 780, Tahsil Edilen 0. Bulgu yok.
Komşular (iki evrak birden, biri büyür biri küçülür, silinip yenisi, aynı tutarlı iki senet, büyüyen + aynı tutarlı yeni, 120 → 300 → 120, arada tahsilat, arada satış, taksitli fatura, cari değişen, iki fatura satış ve
alış yönü, ciro, şüpheli, kilitli dönem): bakiye, Kalan, taksit kalanları ve fatura açıkları v2.5.4 ile aynı ya da S-255-12'ye göre doğru; mutabakat yeşil, Mizan 0. Yalnız ekstrede aynı günün satır sırası oynar.

## V — hücre V1 ve komşular
V1: 26.01'den sonra KDV 0, 05.02'de KDV 400, cümle yok; yarım ödemede cümle 500 yazar; olmayan 400'lük stopaj sorulur (önceki kod sormuyordu). Devri Yenile'den sonra türler doğru.

## İ — hücreler
İ1: 700'de uyarı yok, seçilir. İ2: uyarı yalnız 360'ta, Tümünü Seç 500. Tek pencere = toplu pencere (bütün durumlar). Kısmi iade parası 260'a düşürür; çekle ödenmiş alışta avans temiz.

## C — hücre C1 ve komşular (k.mjs)
Satış, alış, makbuz, satıştan iade, alıştan iade; 31.12'nin kendisi; 31.12'de Kasım belgesi; aynı yıl; KDV İndirim Dönemi Ocak olan alış; KDV'siz belge; kilit 30.11 / 31.12: cümle ile İptal Et aynı sonucu verdi
(gün 31.12.2026 yazıldı ya da aynı nedenle 409). Yazılan yol yürütüldü: Aralık geri al → iptal 31.12 → yeniden mahsup.

## İddialar
K2 DOĞRU · K3 YANLIŞ (V-1: toplam, Mizan, kayıt aynı; ama aşım sorusu da değişti) · K4 YANLIŞ (İ-1: uyarı yalnız yer değiştirmedi, kayboldu) · K7 DOĞRU (koşulan bütün dosyalarda) · K10 DOĞRU.
T1: yeni testlerin geçirdiği yanlış kod: (a) V-1 (testte yeni yılın kira stopajı yok), (b) İ-1, (c) son iade yerine İLK iadenin günü (mutant yaşadı), (d) büyüyen çek kuralının alışta uygulanmaması (mutant yaşadı).
Öldü: makbuzda "iade faturası kesin" yazan mutant. (Bu kopyada 0p testi git olmadığı için düştü; hüküm değildir.)

Karar çelişkisi: İ-1 ↔ S-255-42 = A ("iade alacağı olabilecek satırda uyarı yazar, Tümünü Seç onu seçmez"); V-1 ↔ S-KD3-3 = a (devirli = devirsiz). Ç ve C'de yok. Kullanıcıya sorulacak yok: iki düzeltme de var olan karara uyar.

SONRAKİ SÜRÜME: Ocak da mahsup edilmişse C'nin yolu "Aralık mahsubunu geri alın" der, program önce Ocak'ı ister (iletisi açık; İptal Et'in cümlesi önceden de böyleydi) · devreden borç "Diğer Vergi" türüyle ödenirse
KDV satırı onu ödenmemiş gösterir (önceki kodda da) · T1 (c) ve (d) için test.
DENENMEYEN: 100.000 satırda Karşılığını Yaz'ın süresi · ekran (tarayıcı) · Bankadan ödenen vergiyle V-1 · v2.5.4'te İ (pencere orada yok).
