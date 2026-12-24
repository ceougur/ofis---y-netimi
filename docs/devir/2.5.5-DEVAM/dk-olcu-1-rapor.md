YÜKSEK / ORTA bulgu VAR: 2 YÜKSEK, 1 ORTA (ORTA için BİLİNEN SINIR önerisi). Üçü de bu farkın getirdiği gerileme değil; önceki kodda da (97186b3a4) var. B-2 doğrudan karara aykırı, B-1'de iki karar metni çatışıyor.
İncelenen: fa3c50780. Betikler ve ham çıktılar: /root/destek-ortam/dk-olcu-1/

## B-1 (YÜKSEK, S-255-37 = A ve baş mimar yorumu (a)'ya aykırı): iade edilmiş faturanın tutarı alınan paradan "açık borç"a geçiyor
- Şartlar (3): (1) Diğer / Tedarikçi carisinde iade edilmiş fatura (tam ya da kısmi) · (2) aynı cariden faturaya bağlanmadan alınmış, geri verilmemiş para · (3) işaretli ödeme.
- Örnek ("Diğer"): 01.09 satış 10.000 · 05.09 tamamı iade · 10.09 Tahsilat 50.000 · 20.09 işaretli Ödeme 20.000.
- Beklenen: açık 0, alınan 50.000, gider 20.000, bakiye −50.000. Program: açık 10.000, alınan 40.000, gider 10.000, bakiye −40.000 (baştan = sonradan). Önceki kod: aynı. O sırada faturanın kalanı 0, Açık Faturalar ve Vade Takip boş: kullanıcı 10.000'lik borcu hiçbir ekranda göremez.
- Para önce, satış + iade sonra: aynı. Kısmi iade 4.000: açık 4.000, gider 16.000 (beklenen 20.000). Tedarikçide alış 12.000 / iade 3.000 / alınan 6.000: açık 12.000, alınan 3.000, gider 8.000 (beklenen 9.000 / 6.000 / 11.000).
- Yer: server/lib/obligation-queue.mjs unnet ve nettings (S95 geri alması fatura ↔ kendi iadesi çiftini de açıyor); ölçü server/lib/expense-payment.mjs:75 payableAt.
- Öneri: ölçüde fatura ↔ kendi iadesi çiftinin yeniden açılan kısmı "alınan"a sayılsın; kutusuz yol değişmesin.
- Karşı görüş: S95 metni böyle okunabilir (tahsilat önce KENDİ tarafının kalemini, yani satışı kapatır). Bu yüzden para kuralı sorusu aşağıda.
- Kanıt: hucre.mjs + h1.txt (A1, A2, A4, C1–C5), h2.txt (B1–B8); h1-yeni / h1-eski / h2-yeni / h2-eski.txt.

## B-2 (YÜKSEK, G3 + G4 + S-PG-3): devredilmiş dosyada geçen yılın iade borcu baştan işaretlemede "alınan para" sayılıyor
- Şartlar (4): (1) Diğer carisine satış, tahsil edilmiş (tam ya da kısmi) · (2) geçen yıl iade alınmış, parası geri verilmemiş · (3) yıl devredilmiş, yeni yılda o cariye başka bağsız ödeme yok · (4) kutu baştan işaretlenir. Para sayısı bozuk → uç durum elemesine girmez.
- Örnek: 02.11.2026 satış 10.000 · 03.11 Tahsilat 10.000 · 05.11 tamamı iade · devir · 20.01.2027 işaretli Ödeme 12.000.

| Hâl | Yeni: gider / bakiye | Önceki kod |
|---|---|---|
| devirsiz, baştan ve sonradan | 2.000 / 0 | aynı |
| devirli, SONRADAN | 2.000 / 0 | aynı |
| devirli, BAŞTAN | 12.000 / −10.000 | aynı |

- Yani 10.000 fazla gider yazılıyor ve ödenmiş borç duruyor. Tahsilat 6.000 iken (tablonun 4. hücresi): devirli baştan 12.000 / −6.000, sonradan 6.000 / 0; önceki kodda baştan aynı, sonradan 2.000 / +4.000. Kısmi iade 4.000: baştan 12.000, sonradan 8.000. Bağlı tahsilatta da aynı.
- B-1'in carisi devirlide ters yönde ayrışır: baştan 20.000 / −50.000, sonradan 10.000 / −40.000.
- Kök neden: carinin geçen yıl geçmişi ancak yeni yılda KAYITLI bağsız ödeme varsa okunuyor (server/lib/devir/history.mjs:260-264). payableAt'in ölçüm satırı (server/lib/expense-payment.mjs:75-80) kayıtlı değil → geçmiş okunmuyor. Sonradan işaretlemede ödeme kayıtlı → okunuyor.
- Öneri: payableAt bu carinin geçmişini her zaman okutsun (historyNeeds'e "ölçüm" bilgisi).
- Kanıt: devir.mjs, devir2y.mjs (yeni), devir2e.mjs (önceki) + aynı adlı .txt.

## B-3 (ORTA, G2'ye aykırı; BİLİNEN SINIR önerisi): işaretli ödemeyle AYNI GÜN sonradan girilen satış, eski kapanmış satışı yeniden açıyor
- Şartlar (5): (1) aynı cariye hem alış hem satış, önceki bir günde netleşmiş · (2) alıştan sonra alınmış, geri verilmemiş para · (3) netleşmeden artan açık borç · (4) onu kapatan işaretli ödeme · (5) aynı gün, ödemeden sonra girilen satış.
- Örnek (Tedarikçi): 03.09 alış 10.000 · 05.09 Tahsilat 16.000 · 11.09 satış 7.000 · 26.09 işaretli Ödeme 11.000 (gider 8.000, bakiye −16.000) · 26.09 satış 6.000.
- Beklenen: bakiye −10.000, alınan 10.000, carinin borcu yok. Program: bakiye −10.000 (doğru), alınan 13.000; cari kartı Gecikmiş 3.000 (11.09'dan beri) ve hatırlatılacak borç 3.000. Satış ertesi gün girilirse doğru (10.000 / 0).
- Önceki kod daha kötü: aynı adımlarda Gecikmiş ve hatırlatılacak borç 10.000, gider 1.000.
- Yer: server/lib/obligation-queue.mjs:1716 — kaydedilmiş işaretli ödeme (measure değil) hâlâ unnet çağırıyor; aynı gün sırasında satış öne geçince ödemenin borç payı boşta kalıyor.
- Öneri: debtFirst satırı da netleşmeyi geri almasın, artanı alınan paradan düşsün. Bakiye, gider ve defter doğru olduğu için sınır olarak da bırakılabilir.
- Kanıt: hucre.mjs + h8.txt Q1, Q2; h8-yeni.txt, h8-eski.txt (rastgele koşuda R11-49).

## İddialar
- G1 TUTUYOR (sınanan kapsamda): 150 cari, 754 kutusuz işlem; cari kartı + Vade Takip dökümünde yeni ↔ önceki farkı yalnız rastgele kullanıcı kimliği; Açık Faturalar ve Alacak Yaşlandırma birebir.
- G2 ÇÜRÜDÜ: açık + alınan = alacaklı bakiye rastgele koşularda bir dizide bozuldu ve kapalı satış yeniden açıldı (B-3); ölçülen açık borcun kendisi de B-1'de yanlış. Baştan işaretlemede bakiye her denemede yalnız ölçülen açık borç kadar değişti.
- G3 devirsizde TUTUYOR; devirlide ÇÜRÜDÜ (B-2).
- G4 ÇÜRÜDÜ (B-2). Tablo 2, 3, 6 ile iadesi yeni yılda gelen 4 devirlide doğru.
- G5 tutar TUTUYOR (rastgele koşularda sapma yok). Kalan alınan para: 3 ayrı dizide sapma, hepsi iadeli (B-1 ailesi; ör. cümle 4.000, sonraki okuma 3.000 + 1.000 açık).
- G6 Mutabakat bütün koşularda yeşil, Mizan farkı 0. Giderin doğru alt hesaba gittiği ayrıca okunmadı.
- T1 EKSİK: yeni testler B-1, B-2 ve B-3'ü geçiriyor (iadeli hücreler yalnız devirsiz; 13'te iade yeni yılda, o da geçmişi okutuyor). `idle = Math.max(0, idle - take)` satırı silinince dosya yine 19 / 19 geçti.
- Elle tablo: altı hücreyi kendi hesabım aynen verdi. Programda 2, 3, 4 ve 6 (tek ay) koşuldu, tuttu; 1 ve 5 programda ayrıca koşulmadı.

## Rastgele karşılaştırma
Son tohum 77: 150 cari, 678 işlem, 188 işaretleme, 913 ölçüm. 9 caride fark: 7'si iadeli (B-1 ailesi), 2'si açıklanır (cari borçluyken alınan para önce eski Borç Yaz'ı kapatır). Önceki tohumlarda (2, 3, 11, 12) kalan farkların bir bölümü kendi hesabımın aynı gün sırası ve faturaya bağlı para kusurundandı, tek tek ayrıştırılmadı; 11 ile 12 büyük ölçüde aynı dizilerdir.

## Karar çelişkisi
S95 = A (docs/2.5.0-IS-LISTESI.md:878, AYNEN): "karşı yönlü kalemler netleştikten sonra gelen BAĞSIZ ödeme önce KENDİ tarafının kalemini kapatır, netleşme kalanlar arasında". Baş mimar yorumu (a) "satış ↔ kendi iadesi … yeniden açılıp borç sayılmaz" diyor. İade edilmiş faturada ikisi çatışır (B-1). Test 14b, Borç Yaz ↔ Alacak Yaz için S95 okumasını seçmiş.

## KULLANICIYA SORULMALI
Ortağınıza 10.000'lik mal sattınız, hepsini geri aldınız. Sonra ondan 50.000 borç para aldınız. Şimdi 20.000 maaşını "Gider Ödemesi" ile ödüyorsunuz.
- A (ÖNERİ): iade edilmiş satış bitmiştir. Gider 20.000, ona borcunuz 50.000 kalır.
- B: bugünkü gibi. Ödemenin 10.000'i eski iadeye sayılır, gider 10.000, borcunuz 40.000 kalır.
- C: uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).

## İşleyiş süzgeci
B-1 ortağından / tedarikçisinden para alan ve iadesi olan dosyada aylık maaş / kira giderini bir kez eksik yazar (ikinci ay doğru). B-2 yılın ilk ödemesinde gideri fazla yazar, ödenmiş iade borcunu açık bırakır.

B-3 borcu olmayan cariyi gecikmiş gösterip hatırlatma listesine sokabilir (tutar 3.000; gerçek ileti denenmedi).

## SONRAKİ SÜRÜME
- Tamamı iade edilmiş alış, aynı cariden alınmış para varken Açık Faturalar'da 12.000 açık görünüyor; 2.5.4'te de aynı (h3-v254.txt S2, S3; satışta S4).
- `idle` azalmasını tutan test yok (yukarıdaki mutant).

## DOĞRULANMADI
- B-2'de baştan işaretli ödeme kaydedilince geçmiş okunur hâle geldiğinden sonraki ölçünün değişmesi (koddan çıkarım, koşulmadı).

## DENENMEYEN
Ekran (form tarayıcıda açılmadı) · taksitli kart · Mahsup Et · şüpheli · Dönem Kilidi · Karşılığını Yaz · verilen çek · geriye tarihli kayıt girişi · silme / geri alma · 2.5.4 ile devredilmiş dosya · 'Sadece Bakiyeyi Aktar' · ikinci devir · süre ölçümü · ikinci saat dilimi · 84b0e6e35.
Yedek dalı: claude/ajan-255-dk-olcu-1
