# 2.5.5 — dk-iade-1'in iki bulgusunun düzeltmesine dar kontrol metni (dk-iade-2). Kararlar ve kural bölümleri dk-iade-1-istem.txt'ten AYNEN. Kullanım: python3 -I dk-iade-uret-2.py
import os
B = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(B, "dk-iade-1-istem.txt"), encoding="utf-8").read()


def bir(a, b):
    global t
    assert t.count(a) == 1, (t.count(a), a[:90])
    t = t.replace(a, b)


def arasi(bas, son, yeni):
    global t
    assert t.count(bas) == 1, bas[:60]
    i = t.index(bas)
    j = t.index(son, i)
    t = t[:i] + yeni + t[j:]


arasi("Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL", "## Kapsam (yalnız bu fark)",
      """Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. TEK farkı incelersin: "Gider Ödemesi"nde İADE BORCU ölçüsünün son hâli. Bu bir PARA KURALIDIR ve programın para çekirdeğine (tek borç sırası) dokunur. BAKIŞIN: rastgele sınavda OLMAYAN kayıt türleri (çek / senet, Mahsup Et, taksitli kart, faturaya bağlı tahsilat ve ödeme, alıştan iade, açılış bakiyesi, silme / geri yükleme, tutar düzeltme) ve EKRAN. Yalnız HATA ararsın.

""")
bir("`git reset --hard afd22f5a7`", "`git reset --hard c4afc1595`")
arasi("`git diff 9232e1cd3..afd22f5a7 --", "## Kararlar", """`git diff 9232e1cd3..c4afc1595 -- server test/gider-alinan-para-255.test.mjs test/gider-hakem-255.test.mjs` (modellerin birleşimi bu farkın dışında)   ÖNCEKİ kod: 9232e1cd3 (ayrı kopyada). ARA SÜRÜM afd22f5a7'de iki hata vardı: aradaki ödemenin iadeye giden payı boştaki paradan düşmüyordu; devredilmiş dosyada sonradan işaretleme geçen yılı okumuyordu. İkisinin de kapandığını kendin göster.

""")
arasi("| No | Adım | Beklenen | Önceki kod |", "## Yöntem (sırayla)", """| No | Adım | Beklenen |
|---|---|---|
| 1 | 01.09 satış 10.000; 05.09 tam iade; 10.09 Tahsilat 50.000; 20.09 ve 20.10 işaretli Ödeme 20.000 | gider 20.000 / 20.000; bakiye hep −50.000 |
| 2 | 01.09 satış 10.000; 02.09 Tahsilat 6.000; 05.09 tam iade; 10.09 KUTUSUZ Ödeme 4.000; 20.09 işaretli Ödeme 12.000 | gider 10.000; bakiye 0 |
| 3 | 2'nin aynısı, 4.000 yerine işaretli Ödeme 12.000 (iki ay üst üste) | gider 6.000 / 12.000; bakiye 0 |
| 4 | 01.09 satış 10.000 ve 5.000; 02.09 Tahsilat 8.000; 05.09 ikisine de tam iade; iki ay işaretli Ödeme 20.000 | gider 12.000 / 20.000; bakiye 0 |
| 5 | 02.11.2026 satış 10.000; 03.11 Tahsilat 10.000; 05.11 tam iade; yıl DEVREDİLİR; 20.01.2027 ve 20.02.2027 işaretli Ödeme 12.000 (baştan / sonradan) | gider 2.000 / 12.000; bakiye 0 |
| 6 | 02.11.2026 Tahsilat 9.000; 05.11 alış 2.000; DEVİR; 10.01 KUTUSUZ Ödeme 1.000; 20.01 Ödeme 7.000 (baştan / sonradan) | gider 5.000; bakiye −8.000; iki yolda ve iki dosyada aynı |

""")
arasi("1. İKİZ DOSYA:", "## İddialar (her birine hüküm ver)", """1. Hücreleri kur (devirli ve devirsiz, baştan ve sonradan). 2. Hücrelere rastgele sınavda olmayan kayıt türlerini kat: iade edilen satışın parası çekle alınmış (sonra ciro / karşılıksız); tahsilat faturaya bağlı; satış taksitli; alış ile satış Mahsup Et'le kapatılmış; aradaki ödeme bir alış faturasına bağlı; alıştan iade ve geri tahsilat; carinin açılış bakiyesi; işaretli ödemenin tutarını düzelt, sil, geri yükle; iadeyi iptal et. Her birinde açık borç + alınan para = alacaklı bakiye mi, cümle = kayıt mı, devirli = devirsiz mi. 3. EKRAN: hücre 2 ve 5'i tarayıcıdan yürü (− Ödeme formu ve Düzelt penceresi; resme BAK, cümleyi OKU). 4. İşaretli ödemesi OLMAYAN carilerde eski ↔ yeni kod birebir mi (yukarıdaki kayıt türleriyle).

""")
arasi("(H1) KUTUYU KULLANMAYAN", "## Bilinenler (bulgu sayma)", """(K1) Ara sürümün iki hatası kapandı.
(K2) KUTUYU KULLANMAYAN HİÇBİR ŞEY DEĞİŞMEZ (önceki kodla aynı).
(K3) Yukarıdaki kayıt türlerinde de önceki kodun doğru verdiği hiçbir gider bozulmadı; devirli = devirsiz, baştan = sonradan.
(K4) Formdaki cümle = kaydedince olan; ekranda.
(K5) Mutabakat Testi yeşil; Mizan dengeli.
(T1) Yeni testlerin dişi: hangi yanlış kodu geçirirdi?

""")
bir("· kapanmış Borç Yaz ↔ Alacak Yaz çiftinin üstüne alınan paranın Borç Yaz'ı kapatması (S95 = A gereği)", "· iadeli kişide araya başka ödeme, satış ya da borç kaydı girmişse iade borcunun seyrek de olsa eksik ya da fazla sayılması (rastgele, iade ağırlıklı dizilerin yüzde 2'si; önceki kodda daha çoktu — yalnız ÖNCEKİ KODUN DOĞRU VERDİĞİ bir hâl bozulduysa bulgudur) · kapanmış Borç Yaz ↔ Alacak Yaz çiftinin üstüne alınan paranın Borç Yaz'ı kapatması (S95 = A gereği)")
bir("ANA OTURUM KOŞTU (yeniden koşma): farktaki yeni testler iki saat diliminde (21 / 21), önceki koddaki kırmızıları ve dört mutantı; gider / devir / makbuz komşu testleri ve tam `npm test` şu an koşuyor.", "ANA OTURUM KOŞTU (yeniden koşma): farktaki testler iki saat diliminde; programı görmeden yazılmış cari modeliyle 2.376 rastgele karşılaştırma (satış, alış, satıştan iade, Borç / Alacak Yaz, tahsilat, ödeme; bağsız; devirli ve devirsiz): önceki kodda 194, bugünkü kodda 56 ayrışma, bozulan 0; devirli = devirsiz 480 / 480. Tam `npm test` şu an koşuyor.")
t = t.replace("dk-iade-1", "dk-iade-2")
bir("ANA YANIT en geç 40 dakikada (makinede tam test ve iki model karşılaştırması da koşuyor: az ama ayırt edici koşu seç)", "ANA YANIT en geç 35 dakikada (makinede tam test de koşuyor: az ama ayırt edici koşu seç)")
open(os.path.join(B, "dk-iade-2-istem.txt"), "w", encoding="utf-8").write(t)
print("dk-iade-2-istem.txt", len(t))
