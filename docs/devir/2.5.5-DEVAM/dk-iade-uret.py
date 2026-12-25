# 2.5.5 S-255-39 = A turunun TEK dar kontrol metni (dk-iade-1). Kural bölümleri dk-olcu-1-istem.txt'ten AYNEN alınır. Kullanım: python3 -I dk-iade-uret.py (göndermeden önce okunur — ders 56)
import os
B = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(B, "dk-olcu-1-istem.txt"), encoding="utf-8").read()


def bir(a, b):
    global t
    assert t.count(a) == 1, (t.count(a), a[:90])
    t = t.replace(a, b)


def arasi(bas, son, yeni):
    global t
    assert t.count(bas) == 1 and t.count(son) >= 1, (bas[:60], son[:60])
    i = t.index(bas)
    j = t.index(son, i)
    t = t[:i] + yeni + t[j:]


arasi("Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL", "## Kapsam (yalnız bu fark)",
      """Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. TEK farkı incelersin: "Gider Ödemesi"nde İADE BORCU (iki küçük değişiklik) ve taksit makbuzunda uzun ad. Bu bir PARA KURALIDIR ve programın para çekirdeğine (tek borç sırası) dokunur. BAKIŞIN: devredilmiş dosya = devredilmemiş dosya, ve kutuyu kullanmayan hiçbir şeyin değişmemesi. Yalnız HATA ararsın.

""")
bir("`git reset --hard fa3c50780`", "`git reset --hard afd22f5a7`")
arasi("`git diff 97186b3a4..fa3c50780 --", "## Kararlar", """`git diff 9232e1cd3..afd22f5a7 -- server test`   ÖNCEKİ kod: 9232e1cd3 (ayrı kopyada). Yayındaki sürüm: etiket `v2.5.4` (Gider Ödemesi orada yoktur; `test/guvenilirlik/surumler.mjs` `bootVersion("v2.5.4", …)` gerçek kodunu açar).

""")
bir("- BAŞ MİMAR YORUMU (değerlendir):", """- S-KD3-3 = a (KULLANICI): devredilmiş dosya, devredilmemiş dosyayla AYNI davranır (devirli = devirsiz).
- S-255-39 = A (KULLANICI, 25.12.2026, AYNEN: "A"; sorulan iki örnek): (1) "10.000'lik satış yaptınız, ödemeden malın hepsini iade etti. Sonra size 50.000 borç para verdi. Siz de ona 20.000 kira ödediniz. Gider 20.000 olmalı." (2) "Birinden 10.000'lik malı iade aldınız, parasını henüz vermediniz ve yılı devrettiniz. Ocak'ta ona 12.000 ödeyip kutuyu işaretlediniz. 10.000 borcunuz kapanmalı, 2.000 gider yazılmalı."
- İADE BORCU (BAŞ MİMAR YORUMU; değerlendir): iade borcu, kişiden o satış için gerçekten alınmış para kadardır; satışın tahsil edilmemiş kısmını kapatan iade borç doğurmaz. İade gününe kadar (o gün dahil) alınmış ve boşta kalmış para o satışındır; iadeden SONRA alınan para değildir.
- BAŞ MİMAR YORUMU (değerlendir):""")
arasi("| No | Adım | Beklenen | Önceki kod |", "## Yöntem (sırayla)", """| No | Adım | Beklenen | Önceki kod |
|---|---|---|---|
| 1 | 01.09 satış 10.000; 05.09 tam iade; 10.09 Tahsilat 50.000; 20.09 ve 20.10 işaretli Ödeme 20.000 | gider 20.000 / 20.000; bakiye hep −50.000 | gider 10.000 / 20.000; bakiye −40.000 |
| 2 | 01.09 satış 10.000; 05.09 iade 4.000; 06.09 Tahsilat 6.000; 10.09 Tahsilat 50.000; 20.09 işaretli Ödeme 20.000 | gider 20.000; bakiye −50.000; fatura kapalı | gider 16.000; bakiye −46.000 |
| 3 | 01.09 satış 10.000; 02.09 Tahsilat 6.000; 05.09 tam iade; 20.09 işaretli Ödeme 12.000 (üçü aynı günde de) | gider 6.000; bakiye 0 | aynı |
| 4 | 01.09 satış 10.000 ve satış 5.000; 02.09 Tahsilat 8.000; 05.09 ikisine de tam iade; 20.09 işaretli Ödeme 20.000 | gider 12.000; bakiye 0 | aynı |
| 5 | 02.11.2026 satış 10.000; 03.11 Tahsilat 10.000; 05.11 tam iade; yıl DEVREDİLİR; 20.01.2027 işaretli Ödeme 12.000 (baştan / sonradan) | gider 2.000; bakiye 0 | baştan: gider 12.000, bakiye −10.000 |
| 6 | 5'in aynısı, Tahsilat 6.000 (bağlı / bağsız) · iade 4.000 (tahsilat 10.000) | gider 6.000 · 8.000; bakiye 0 | baştan: 12.000 · 12.000 |

""")
bir("1. Kodu OKUMADAN ÖNCE kendi küçük hesabını yaz (Python ya da JS; programdan hiçbir modül içe aktarılmaz): yalnız yukarıdaki kararlardan, cari için bakiye, açık borç, alınan para, gider. 2. Rastgele işlem dizileri (satış, alış, iade, Borç / Alacak Yaz, tahsilat, ödeme; faturaya bağlı ve bağsız; aynı gün ve ayrı gün; kısmi ve tam iade; çek / senet; taksitli) + işaretli ödeme (baştan / sonradan / araya kayıt girdikten sonra); program ↔ senin hesabın. Ayrışan her hâli en küçük örneğe indir. 3. Sonra kodu oku ve iddiaları çürütmeye çalış.",
    "1. İKİZ DOSYA: aynı kayıtlar iki şirkete (ya da iki dosyaya) girilir, yalnız biri devredilir; rastgele işlem dizileri (satış, alış, satıştan ve alıştan iade — tam ve kısmi —, Borç / Alacak Yaz, tahsilat, ödeme; bağlı ve bağsız; bir kısmı 2026'da, bir kısmı Ocak'ta) + Ocak'ta iki işaretli ödeme (baştan / sonradan): açık borç, alınan para, gider, bakiye, fatura kalanları iki dosyada AYNI mı. 2. ESKİ ↔ YENİ KOD: işaretli ödemesi OLMAYAN rastgele carilerde bütün okumalar (kart, Vade Takip, Açık Faturalar, yaşlandırma) birebir aynı mı. 3. Ayrışan her hâli en küçük örneğe indir, sonra kodu oku ve iddiaları çürütmeye çalış.")
arasi("(G1) KUTUYU KULLANMAYAN", "## Bilinenler (bulgu sayma)", """(H1) KUTUYU KULLANMAYAN HİÇBİR ŞEY DEĞİŞMEZ: işaretli ödemesi olmayan caride bütün okumalar önceki kodla aynı.
(H2) İade borcu ölçüde yalnız iade gününe kadar alınmış, geri verilmemiş para kadardır; sonradan alınan para borç sayılmaz; aynı para iki iadeye sayılmaz. Açık borç + alınan para = alacaklı bakiye.
(H3) DEVİRLİ = DEVİRSİZ, BAŞTAN = SONRADAN: geçen yılın iadesi, netleşmiş çiftleri, alınan parası, taksitli kartı; Devri Yenile'den sonra; ikinci yıl devrinden (2028) sonra; 'Sadece Bakiyeyi Aktar' ile (orada geçmiş yoksa ne olduğunu yaz).
(H4) Formdaki cümle = kaydedince olan (devredilmiş dosyada da).
(H5) HIZ: formun ön okuması artık carinin geçen yıl geçmişini her zaman açar. Geçen yılı 2.000+ hareketli tek carisi olan devredilmiş dosyada ön okuma süresi önceki kodla yan yana (en az 1 saniye VE en az %20 yavaşlama bulgudur).
(H6) Mutabakat Testi yeşil; Mizan dengeli.
(H7) Taksit makbuzu: kapanan tutarı olan kartta uzun ad (80 – 160 harf) eksiksiz ya da '…' ile, hiçbir yazı üst üste binmeden, imza satırı sayfada; kapananı olmayan makbuz önceki kodla yazı yazı aynı.
(T1) Yeni testlerin dişi (hücre 15'in son iki alt hücresi, 17, 18, uzun ad): hangi yanlış kodu geçirirdi?

""")
bir("· Karşılığını Yaz listesinin yalnız verilen avansı yazması.", "· Karşılığını Yaz listesinin yalnız verilen avansı yazması · işaretli ödemeyle AYNI gün, ondan sonra girilen satışın eski kapanmış satışı açması (olmayan Gecikmiş) · unutulmuş ödemelerin yeniden eskiye doğru işaretlenmesi · kapanmış Borç Yaz ↔ Alacak Yaz çiftinin üstüne alınan paranın Borç Yaz'ı kapatması (S95 = A gereği) · 2.5.4 ile devredilmiş dosyada Devri Yenile bir kez çalıştırılmadan önceki görünüm.")
t = t.replace("dk-olcu-1", "dk-iade-1")
bir("ANA YANIT en geç 35 dakikada (makinede tam test de koşuyor: az ama ayırt edici koşu seç)", "ANA YANIT en geç 40 dakikada (makinede tam test ve iki model karşılaştırması da koşuyor: az ama ayırt edici koşu seç)")
bir("farktaki yeni testler iki saat diliminde ve önceki koddaki kırmızıları, gider / devir / makbuz komşu testleri; tam `npm test` şu an koşuyor.", "farktaki yeni testler iki saat diliminde (21 / 21), önceki koddaki kırmızıları ve dört mutantı; gider / devir / makbuz komşu testleri ve tam `npm test` şu an koşuyor.")
open(os.path.join(B, "dk-iade-1-istem.txt"), "w", encoding="utf-8").write(t)
print("dk-iade-1-istem.txt", len(t))
