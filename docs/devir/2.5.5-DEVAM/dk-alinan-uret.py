# S-255-37 = A'nın (cariden alınmış para, Gider Ödemesi) bağımsız DAR KONTROL metni: dk-alinan-istem.txt. Kurallar ve rapor biçimi dk-son-6'nın metninden (önce dk-para-uret-2.py koşulur).
# Kullanım: python3 -I dk-alinan-uret.py <birleşik ağacın commit'i>   (göndermeden önce okunur — ders 56)
import os
import sys

B = os.path.dirname(os.path.abspath(__file__))
UC = sys.argv[1]
s6 = open(os.path.join(B, "dk-son-6-istem.txt"), encoding="utf-8").read()
KURAL = s6[s6.index("## Kurallar\n"):s6.index("## Rapor (")].rstrip("\n").replace("dk-son-6", "dk-alinan")
RAPOR = s6[s6.index("## Rapor ("):].rstrip("\n").replace("dk-son-6", "dk-alinan")
ORTAK = s6[s6.index("- 2.5.3 ve öncesiyle devredilmiş gerçek dosya YOKTUR"):s6.index("ANA OTURUM KOŞTU")].rstrip("\n")
assert UC in s6 and "git reset --hard " + UC in s6
METIN = f"""Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. TEK farkı incelersin: ofisin bir kişiden ALDIĞI para, o kişiye yapılan "Gider Ödemesi"nde artık açık borç sayılmaz. Bu bir PARA KURALIDIR. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
Kendi ağacın: `git fetch origin claude/ajan-255-aday-ana`, `git reset --hard {UC}`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK). Ağaç bütün 2.5.5 kodunu taşır (yayımlanacak program budur); yalnız aşağıdaki fark senin.
`git diff 3586de4c6..84b0e6e35 -- server client test`   ÖNCEKİ kod: 3586de4c6 (ayrı kopyada). Yayındaki sürüm: etiket `v2.5.4` (`test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.4", …)` gerçek kodunu açar).

## Kararlar
- S-255-37 = A (KULLANICI, 24.12.2026, AYNEN: "Önerini uygula"). Sorunun metni: "Ortak ofise 50.000 verdi (Tahsilat), sonra ona 20.000 maaş ödeniyor. BUGÜN kutu görünmez, ödeme borcu 30.000'e indirir, gider yazılmaz. A (öneri): alınan para açık borç sayılmaz; kutu görünür, işaretlenirse ödemenin tamamı gider yazılır ve borç 50.000 kalır, işaretlenmezse bugünkü gibi borcu kapatır. B: böyle kalsın."
- S-PG-3 = A (KULLANICI, 02.12.2026; geçerli): "carinin açık 'ödenecek' kalemlerinin toplamı; önce açık borç kapanır, kalan karşılık olur". Alış faturası, Alacak Yaz, açılış ve iade borcu ESKİSİ GİBİ önce kapanır.
- S-PG-6 / S-PG-8 = A (KULLANICI; geçerli): kutu sonradan (Düzelt) işaretlenince karşılık ödemenin açık kalan kısmı kadar yazılır; işaretli ödeme düzeltilince karşılığı da düzelir.
- KULLANICI (28.11.2026; geçerli): kutu "yalnız carinin bizim borcumuz olan açık kalemi yoksa ya da tutar onu aşıyorsa" görünür; kutu yalnız Tedarikçi ve Diğer carilerde vardır.
- BAŞ MİMAR YORUMU (değerlendir): kutu SONRADAN Düzelt'ten işaretlenince de sonuç, baştan işaretli girilmiş ödemeyle AYNIDIR: ödemenin açık kalanı + alınan parayı kapatan kısmı gider yazılır, o günün açık borcu yine önce kapanır, alınan para borç olarak geri açılır.

## Elle hesaplanmış hücreler (tutarlar TL; cari "Diğer", hepsi nakit; bakiye eksi = biz borçluyuz)
| No | Adım | Beklenen | Önceki kod |
|---|---|---|---|
| 1 | 01.12 Tahsilat 50.000; 10.12 Ödeme 20.000, kutu İŞARETLİ (Maaş ve Personel) | gider 20.000; bakiye −50.000; Kasa 30.000 | kutu yok; bakiye −30.000, gider 0 |
| 2 | 1, kutu İŞARETSİZ | gider 0; bakiye −30.000; Kasa 30.000 | aynı |
| 3 | 01.12 Tahsilat 50.000; 05.12 alış faturası 8.000; 10.12 Ödeme 20.000 işaretli | fatura kapanır, gider 12.000; bakiye −50.000 | gider 0 |
| 4 | 01.12 Tahsilat 10.000; 02.12 Alacak Yaz 5.000; 10.12 Ödeme 7.000 işaretli | Alacak Yaz kapanır, gider 2.000; bakiye −10.000 | gider 0 |
| 5 | 2'den sonra ödeme Düzelt'ten işaretlenir | gider 20.000; bakiye −50.000 (1 ile aynı) | gider 0 |
| 6 | 2; 15.12 alış faturası 8.000; sonra ödeme Düzelt'ten işaretlenir | gider 20.000; bakiye −58.000; fatura 8.000 açık | — |
| 7 | 5'ten sonra işaret kaldırılır | gider 0; bakiye −30.000 | — |
| 8 | 01.12 Ödeme (avans) 5.000; 03.12 cari 5.000'i geri verir (Tahsilat); 10.12 Ödeme 3.000 işaretli | geri alınan avans "alınan para" DEĞİLDİR: gider 3.000; bakiye 0; formda "bu cariden aldığınız" cümlesi çıkmaz | gider 3.000 |
| 9 | 01.12 Tahsilat 50.000; 10.12 Ödeme 70.000 işaretsiz | bakiye 20.000 (cari bize borçlu) | aynı |
| 10 | 1'in tahsilatı 2026'da; Yıl Sonu Devri; 15.01.2027 Ödeme 20.000 işaretli (ve işaretsiz ikizi) | devredilmemiş ikizle AYNI: gider 20.000, bakiye −50.000 (işaretsiz: 0 ve −30.000) | — |

## İddialar (her birine hüküm ver)
(G1) KUTUYU KULLANMAYAN HİÇBİR ŞEY DEĞİŞMEZ: işaretsiz ödeme, fatura seçerek ödeme, taksitli borcun ödenmesi, Kasa ve Banka'dan ödeme, çek / senet / kredi kartıyla ödeme, müşteriye iade, Tahsilat, Alacak / Borç Yaz; bakiye, Gecikmiş, Açık Faturalar, Alacak Yaşlandırma, Cari Ekstre, Mizan önceki kodla aynı.
(G2) Alış faturası, Alacak Yaz, açılış, iade borcu, taksitli borç ESKİSİ GİBİ önce kapanır; aynı gün birden çok kayıt, ileri tarihli kayıt, geçmiş tarihli ödeme, kısmen geri verilmiş alınan para, çekle / havaleyle alınan para, iki ayrı alınan paranın olduğu cari dahil.
(G3) İşaretli ödemenin düzeltilmesi (tutar, tarih, yol, cari değişimi), silinmesi, Silinenler'den geri yüklenmesi, iki kez kaydetme, "Karşılığını Yaz" listesi, Dönem Kilidi, telefondan ödeme: gider karşılığı, bakiye ve defter hep aynı tutarı söyler; hayalet karşılık ya da çift gider oluşmaz.
(G4) DEVİRLİ = DEVİRSİZ: alınan para geçen yıldan devrettiyse, ödeme devirden önce / sonraysa, Devri Yenile ve Devri Geri Al'dan sonra da aynı.
(G5) Formdaki cümle kaydın gerçek sonucunu söyler: tutar, tarih, kutu ve tür hangi sırayla, hangi hızda değişirse değişsin eski günün cümlesi kalmaz; cümlenin söylediği tutar ile kaydedince yazılan tutar aynıdır; Düzelt penceresindeki cümle yanıltmaz.
(G6) Mutabakat Testi her adımda yeşil; Mizan dengeli; gider doğru hesapta; alınan para borç hesabında kalır.
(T1) Yeni testin (`test/gider-alinan-para-255.test.mjs`) dişi: hangi yanlış kodu geçirirdi?

## Bilinenler (bulgu sayma)
{ORTAK}
ANA OTURUM KOŞTU (yeniden koşma): farktaki yeni testler iki saat diliminde ve önceki koddaki kırmızıları, gider testleri, ekran senaryosu `test/e2e/senaryo-gider-odemesi-255.mjs`, iki bağımsız hesap modeli (Gider Ödemesi senaryoları).

{KURAL}

{RAPOR}
"""
open(os.path.join(B, "dk-alinan-istem.txt"), "w", encoding="utf-8").write(METIN)
print("dk-alinan", len(METIN))
