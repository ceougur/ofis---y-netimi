"""Dar kontrol metnini üretir: python3 -I metin.py <paket> <eski ağaç> <yeni ağaç> <taban commit> <uç commit> [2.5.7 ağacı] [--fark <taban>..<uç>]… [--agac <commit>]  → dar/<paket>.md
Kararlar 2.5.8-SORULAR.md'den AYNEN alınır (kullanıcının gördüğü soru, örnek ve seçilen şık); paketin soru numaraları ve bakılacak yerler aşağıdaki tabloda."""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[5]
SORULAR = KOK / "docs/devir/2.5.8-SORULAR.md"
# Çok satırlı sorularda satırların iş numarası (sorunun Dayanak'ındaki sıra).
SATIR = {
    13: ["ET-58", "ET-02", "ET-03", "ET-01", "ET-05", "ET-06", "ET-56", "ET-47", "ET-07", "ET-27"],
    14: ["ET-59", "ET-60", "ET-57", "1-İ", "ET-14", "ET-28", "ET-64", "ET-10", "ET-44"],
    42: ["2-p3.184", "1-k1.92", "6-p5.5", "3-p2.8", "4-p1.7", "4-p1.11", "T1-23"],
    37: ["ET-63", "2-p3:186", "borcu silinmiş kart", "kalsın", "kalsın", "kalsın"],
}
# paket: (başlık, soru numaraları, bu paketteki satırlar (boş = hepsi), sorusu olmayan işler (kararı 2.5.7'nin kapsamında), bakılacak yerler)
PAKETLER = {
    "whatsapp": ("WhatsApp bağlantısı kendiliğinden yenilensin; üç küçük düzeltme", [24, 22, 23], [],
                 ["16/1: bağlı WhatsApp hesabının Meta izni süresi dolmadan kendiliğinden yenilenir; kullanıcı her 60 günde bir yeniden bağlanmaz.", "16/2: yeniden bağlanınca geçmiş iletilerin eşitlenmesi sürerken ekranda ne olduğu yazar."],
                 "kime kaç kez ilkesi (kesin almadıysa sayılmaz · almış olabilirse elenir · aldıysa aynı dönemde elenir) her yeni yolda aynen mi · yenileme yarıda kesilirse, iki süreç aynı anda yenilerse, saat geri alınırsa, bilgisayar uyursa · süresi bitmiş bağlantıda ileti ne oluyor · kod ya da gizli bilgi günlüğe, Destek Dosyası'na, yanıta sızıyor mu · yedekten geri yüklenen eski bağlantı · yetkisiz kullanıcı · yurt dışı ve yurt içi numara biçimleri"),
    "devir": ("Yıl sonu devrinden sonra belge ve bağ", [13, 14, 42], ["ET-58", "ET-27", "ET-47", "ET-57", "4-p1.7", "4-p1.11"],
              ["3: 31 Aralık'ta karşılıklı kapanmış belge yeni yılda Kapatılacak Fatura'da, çekte ve Mahsup Et'te seçilebilir.", "4: ikinci devirden sonra Açık Faturalar'da görünmeyen küçük belge görünür."],
              "devirli = devirsiz ikizi: aynı dizi iki dosyada, her sayı aynı mı · Devri Yenile açıkken ve bittikten sonra · ikinci devir · arşiv yılı ekranı · iade, iade iptali, silme, geri yükleme · Dönem Kilidi · 2.5.5–2.5.7 ile devredilmiş dosya güncellenince"),
    "devir-sayi": ("Devirden sonra ekrandaki toplamlar ve devrin kendisi", [13, 11, 41], ["ET-03", "ET-01", "ET-07", "ET-56"], [],
                   "aynı sayı bütün ekranlarda aynı mı (cari kartı, liste, ekstre, rapor, PDF, Excel, mobil) · şüpheli alacakta aynı gün ve ertesi gün tahsilat, karttan ve çekle · devir ile güncellemenin aynı açılışa gelmesi, yarıda kesilme · devri durduran nedenin cümlesi: ne oldu, neden duruyor, ne yapmalı, nereye gidilecek"),
    "kart-a": ("Taksit kartı, parça A", [14, 10, 42], ["ET-60", "1-İ", "2-p3.184"],
               ["1: iki kartı da kısmen bölünmüş müşteride kartların Kalan toplamı bakiyeyi aşmaz (1.200 ödendi, bakiye 0 iken kartlarda 300 + 300 görünmez).", "10: faturada taksit planı değişince elle verilen vade ve notun silineceğini pencere söyler (davranış değişmez)."],
               "kartın Tutar / Alınan / Kalan / Durum dörtlüsü bütün ekranlarda aynı mı · iki kart yan yana, kısmen bölünmüş kart · karttan ve carinin kartından tahsilat karışık · kart küçülmesinden sonra silineni geri yükleme · cari borcu hiç değişmemeli · gecikmiş borç · düzelenin yanında BOZULAN müşteri (rastgele dizide bugün tutan sayı bozulmamalı, ders 64)"),
    "kart-b": ("Taksit kartı, parça B", [49, 12, 14, 37, 8, 7, 30], ["ET-14", "ET-28", "ET-59", "2-p3:186", "borcu silinmiş kart"], [],
               "indirim: cari borcu, kart, fatura, KDV, rapor ve ekstre birlikte · indirimin geri alınması ve silinmesi · Borç Tarihi değişince gecikme, dönem raporları, kilitli dönem · geçen yılın kapalı kartını yeni yılda açmak · listelenen kartlarda hiçbir sayı kendiliğinden değişmemeli"),
    "kart-c": ("Mahsup Et ilk taksitten düşsün", [9], [], [], "eski mahsuplar · kilitli dönem · devredilmiş dosya · borç değişmemeli, yalnız gecikmiş değişebilir"),
    "teklif": ("Teklif ve sipariş, sunucu ve ekran", [44, 45, 46, 47, 52], [],
               ["S-258-47 önce A idi; kullanıcı 31.12.2026'da C yaptı (AYNEN: \"teklif modülü için sol menüde bir ikon olacaksa, banka ikonunun altına koyalım\" · \"fatura penceresinin üstünden de yapılabilsin. orda da kalsın buton\").",
                "Teklif ve sipariş hiçbir para, stok, defter, KDV kaydı YAZMAZ (kullanıcının ilkesi: cariye borç yazmaz, para kaydı oluşturmaz).", "S-258-3 (AYNEN): \"teklif kabul edilirse cari oluşturulsun. cari de olan kişiye zaten teklif verilebilsin\" · \"teklifte tabela adı da olsun\" · \"Kendi tabelamız\" · \"şirketin hazırladığı teklifi pdf ve excel olarak da alabilmesini sağla\".",
                "\"Faturaya Dönüştür\", \"Kaydet ve Hemen Faturala\" ve faturadaki kapora kutusu (S-258-44, 45, 51, 54, 55, 56) SONRAKİ pakettedir; bu pakette kapalı ve nedeni yazılıdır, eksik olmaları bulgu değildir."],
               "kayıttan önce ve sonra bütün dosyayı karşılaştırın · iki kişi aynı anda kabul · istek yinelenmesi · numara sırası ve yıl · silme ve geri yükleme · Şirket Verisini Sıfırla · yedek, eski yedek, yıl sonu devri, Devri Yenile · yetki ve lisansı bitmiş ofis · fatura, fiş ve makbuz çıktısı bayt bayt aynı mı · başka caride kayıtlı bilgiyi yetkisiz kişiye gösterme · ekran: formu dolu kayıtla açıp dokunmadan kaydetmek hiçbir şeyi değiştirmemeli; klavye ve insan hızı; yavaş ağda çift kayıt; ekrandaki toplam = kaydedilen toplam = PDF = Excel; dövizli belge; dar ekran · sol menü: yeni Teklif simgesi, her ekran boyunda sığma, adını değiştirme, yetkisiz kullanıcı, Hızlı Arama, klavyeyle gezinme"),
    "teklif-sunucu": ("Teklif ve sipariş, sunucu", [44, 45, 46, 47, 52], [],
                      ["Teklif ve sipariş hiçbir para, stok, defter, KDV kaydı YAZMAZ (kullanıcının ilkesi: cariye borç yazmaz, para kaydı oluşturmaz).", "S-258-3 (AYNEN): \"teklif kabul edilirse cari oluşturulsun. cari de olan kişiye zaten teklif verilebilsin\" · \"teklifte tabela adı da olsun\" · \"Kendi tabelamız\"."],
                      "kayıttan önce ve sonra bütün dosyayı karşılaştırın · iki kişi aynı anda kabul · istek yinelenmesi · numara sırası ve yıl · silme ve geri yükleme · Şirket Verisini Sıfırla · yedek, eski yedek, yıl sonu devri, Devri Yenile · yetki ve lisansı bitmiş ofis · fatura, fiş ve makbuz çıktısı bayt bayt aynı mı · başka caride kayıtlı bilgiyi yetkisiz kişiye gösterme"),
    "duzeltme-1": ("Bulgu düzeltmeleri 1: yurt dışı numaranın eki, Devri Geri Al sayımı, kabulde cari önerisi, teklif ekranı", [22, 47, 52], [],
                   ["Aşağıdaki hatalar düzeltildi. Her biri için iki soru: düzeltme gerçekten tam mı, yanında başka bir şeyi bozdu mu?",
                    "HATA 1 (WhatsApp, üç okuyucu: sunucu, Belge Paylaş kutusu, cari kartı): yurt dışı numaranın sonundaki ek \" - 12\", \"( 2 )\", üç haneli ek ve \"+(47) …\" yazımında numaraya katılıyordu. Beklenen: S-258-22 = A; Türk numaralarının okunuşu hiç değişmez.",
                    "HATA 2 (Devri Geri Al): 2.5.7 ile yapılmış devirden sonra yazılan teklif ve siparişler, geri almadan önce gösterilen \"devirden sonra girilen kayıt\" sayısında yoktu; kullanıcı \"kayıt yok\" görüp belgelerini kaybederdi. Beklenen: eklenen, değişen ve silinen kayıtlar bugünkü kurallarla, teklif ve sipariş dahil sayılır; hiçbir kayıt iki kez sayılmaz.",
                    "HATA 3 (teklifin kabulü): \"Bu Müşteri Kayıtlı Olabilir\" önerisi, telefonu cari kartında başka biçimde yazılmış müşteriyi bulmuyordu. Beklenen: aynı numara hangi biçimde yazılırsa yazılsın önerilir; başka numara önerilmez.",
                    "HATA 4 (teklif ve sipariş formu): ürün adı hızlı yazılıp Enter'a basılınca önceki harflerin listesindeki ilk ürün satıra geliyordu. HATA 5: Stok Kodu / barkod + Enter'ın yanıtı beklenirken yazılan miktarın rakamları karışıyordu. Beklenen: satırdaki ürün, fiyat ve miktar kullanıcının yazdığıdır.",
                    "HATA 6 (form ve kabul penceresi, sunucu): 31.11.2026 gibi olmayan gün sessizce bugüne, Süresiz'e ya da boşa dönüyordu. HATA 7 (kabul): listeden seçilmemiş cari adı sessizce yeni cari açıyordu. HATA 8 (kabul): miktarı boş kalan kalem siparişten sessizce düşüyordu. Beklenen: hepsinde kaydetmez, ne yapılacağını söyler.",
                    "HATA 9: carisi silinmiş teklif dokunulmadan kaydedilince posta kodu, ülke ve cari bağı siliniyordu. Beklenen: dokunulmadan kaydet hiçbir bilgiyi değiştirmez. HATA 10: süresi dolmuş teklif cari silmeyi engelliyordu; engel yalnız bekleyen teklif ve açık siparişte olmalı.",
                    "HATA 11: dolu form açıkken Hızlı Arama'dan başka belgeye geçilince yazılanlar sorulmadan siliniyordu. HATA 12: 1024 genişlikte KDV \"%10\" yerine \"%1\" gibi okunuyordu.",
                    "\"Faturaya Dönüştür\", \"Kaydet ve Hemen Faturala\" ve faturadaki kapora kutusu sonraki pakettedir; eksik olmaları bulgu değildir."],
                   "numara: ülke kodlu ve kodsuz, 7–15 haneli, ayraçlı (boşluk, tire, nokta, eğik çizgi, parantez), bir hücrede iki numara, \"dahili 12\", İtalya'nın sıfırı, İskandinav ve Körfez numaraları; kısa numaranın son öbeği kesilmemeli; üç okuyucu her örnekte aynı sonucu vermeli · numarası düzelen kişide kime kaç kez ilkesi (daha önce giden ileti, işteki sıra) · sayım: 2.5.5, 2.5.6, 2.5.7 ve bu sürümle devredilmiş dosya; belge devirden önce yazılıp sonra silinmiş ya da değişmiş; numarası arşivle ortak satırlar · aday önerisi: aynı numaralı iki cari, sabit hat, yurt dışı, numarası eksik cari, cari yetkisi olmayan kişi, binlerce caride süre · form: insan hızı, Tab, fare, Enter; aynı adlı iki ürün; ürün bağlıyken adını değiştirme; yavaş ve sırası değişen yanıt; Kaydet'e yanıt beklenirken basma · tarih kutusu: yarım yazılan gün, silinen gün, 29 Şubat, Geçerlilik boş (Süresiz) kalabilmeli · her tür kayıt dolu formla açılıp dokunulmadan kaydedilince hiçbir bilgi değişmemeli (cariye bağlı, elle yazılan, carisi silinmiş, siparişi silinmiş, reddedilmiş, dövizli) · başka kişinin bu arada değiştirdiği belge · sunucuya doğrudan boş, null ya da eksik alan gönderilmesi"),
    "kurtarma-1": ("Silinenler: bütün liste, arama, süzgeç, sayfalama", [], [],
                   ["15/4 (kullanıcı, 26.12.2026, AYNEN: \"silinenleri yedekten kurtarabilmeliyiz ayrıca. bu sanki mevcut gibi ama kapsamlı olmalı.\"): Yönetim › Silinenler'de liste 1.000 satırda kesilmez; arama (numara, ad, tutar, tarih), Tür, Kişi, iki tarih ve sayfalama vardır. Tür listesinde Cariler, Çek / Senet, Stok, Şüpheli Alacak, Teklif ve Sipariş de bulunur; cari hareketi \"Tahsilat ve Kasa\"da da çıkar.",
                    "Geri Yükle'nin davranışı DEĞİŞMEDİ: silinen faturanın bütün etkileriyle dönmesi ve öbür adımlar sonraki pakettedir, eksik olmaları bulgu değildir."],
                   "sorgusuz istek 2.5.7'nin düz dizisini aynen verir mi · toplam = bütün sayfaların satırı, her süzgeçte ve süzgeçler birlikte · 1.000'den çok silinende sıra ve sayfa geçişi · arama: Türkçe harf, kuruşlu ve kuruşsuz tutar, tarih, belge ve makbuz numarası · saat dilimi (gece yarısından sonra silinen) · aynı adlı iki kişi, silinmiş kullanıcı · iki şirket, arşiv yılı · yetkisiz kullanıcı ne öğrenebilir · bozuk ya da eski sürümden kalma satır"),
    "duzeltme-2": ("Bulgu düzeltmeleri 2: kabulde cari önerisi ve seçimi, yurt dışı numaranın boyu", [22, 47, 52], [],
                   ["Aşağıdaki üç hata düzeltildi. Her biri için iki soru: düzeltme gerçekten tam mı, yanında başka bir şeyi bozdu mu?",
                    "HATA 1 (teklifin kabulü): carinin telefonu \"0532/1112233\" ya da \"0532 - 111 22 33\" biçiminde yazılıysa aynı numaralı müşteri önerilmiyor, ikinci cari açılıyordu; yalnız alan kodu ayrı iki numara birbirine öneriliyordu. Beklenen: aynı numara hangi biçimde yazılırsa yazılsın önerilir, başka numara önerilmez.",
                    "HATA 2 (teklifin kabulü): bir aday işaretliyken cari kutusuna yazılıp listeden seçilmeyen ad sessizce yok sayılıyor, sipariş işaretli müşteriye gidiyordu. Beklenen: kaydetmez, ne yapılacağını söyler.",
                    "HATA 3 (WhatsApp ve cari kartı): tireyle yazılmış Meksika ve Finlandiya numarasının son iki hanesi kesiliyordu. Beklenen: numara tam okunur, S-258-22 = A'nın ek kuralı bozulmaz; Türk numaralarının okunuşu hiç değişmez."],
                   "numaranın üç okuyucusu (sunucu, Belge Paylaş kutusu, cari kartı) her örnekte aynı sonucu vermeli · bir hücrede iki numara · ülke kodsuz ve sıfırsız yazım · kabulde aday işaretli + kutu dolu + kutu temizlenmiş · aynı numaralı iki cari · yetkisiz kullanıcının gördüğü öneri"),
}


def soru(metin, no, isler):
    m = re.search(rf"^### S-258-{no} · .*?(?=^### S-258-|^## )", metin, re.S | re.M)
    if not m:
        raise SystemExit(f"S-258-{no} bulunamadı")
    satirlar = m.group(0).split("\nDayanak:")[0].rstrip().split("\n")
    if no not in SATIR:
        return "\n".join(satirlar)
    ilk = next(i for i, s in enumerate(satirlar) if s.startswith("|---")) + 1
    son = next((i for i in range(ilk, len(satirlar)) if not satirlar[i].startswith("|")), len(satirlar))
    if son - ilk != len(SATIR[no]):
        raise SystemExit(f"S-258-{no}: tabloda {son - ilk} satır var, numara listesinde {len(SATIR[no])}")
    for i, kod in zip(range(ilk, son), SATIR[no]):
        durum = kod if not isler or kod in isler else f"{kod}; başka pakette"
        satirlar[i] = "| [" + durum + "] " + satirlar[i][2:]
    return "\n".join(satirlar)


def yanit(no):
    for yol in sorted((KOK / "docs/devir/2.5.8-GOREVLER").glob("*.md")):
        m = re.search(rf"^- S-258-{no} = ([A-C]).*$", yol.read_text(encoding="utf8"), re.M)
        if m:
            return m.group(1)
    raise SystemExit(f"S-258-{no}: yanıt bulunamadı")


def main():
    # --fark <taban>..<uç> (yinelenebilir): paketin kodu ortak ağaca birden çok adımda girdiyse öbür aralıklar.
    ekler = [sys.argv[i + 1].split("..") for i, s in enumerate(sys.argv) if s == "--fark"]
    sys.argv = [s for i, s in enumerate(sys.argv) if s != "--fark" and sys.argv[i - 1] != "--fark"]
    # --agac <commit>: YENİ ağaç farkın ucunda değil, başka paketlerin de birleştiği ortak deneme ağacının bu commit'indeyse.
    agac = sys.argv[sys.argv.index("--agac") + 1] if "--agac" in sys.argv else ""
    if agac:
        yer = sys.argv.index("--agac")
        del sys.argv[yer:yer + 2]
    paket, eski, yeni, taban, uc = sys.argv[1:6]
    baslik, sorular, isler, ek_isler, bak = PAKETLER[paket]
    metin = SORULAR.read_text(encoding="utf8")
    bolum = [f"# DAR KONTROL — {paket}: {baslik}", "", "Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.", "",
             f"- YENİ ağaç: `{yeni}` " + (f"({agac[:9]}; ortak deneme ağacı: içinde sürümün başka paketleri de var, onlar bu incelemenin konusu değildir. Bir hata yalnız öbür paketle birlikteyken çıkıyorsa yine bulgudur, öyle yazın)" if agac else f"({uc[:9]})"), f"- ESKİ ağaç: `{eski}` ({'düzeltmeden önceki hâl, ' + taban[:9] if paket.startswith('duzeltme') else '2.5.7'})",
             f"- FARK: `git -C {yeni} diff {taban} {uc} -- server client bulut test package.json`",
             *[f"- FARK (aynı paket, sonraki adım): `git -C {yeni} diff {a} {b} -- server client bulut test package.json`" for a, b in ekler],
             *(["- 2.5.7 ağacı (müşterideki sürüm; \"ikisinde de\" ayrımı için): `" + sys.argv[6] + "`"] if len(sys.argv) > 6 else []),
             "- BAKILACAK YERLER (yön verir, sınırlamaz): " + bak, ""]
    if isler:
        bolum += ["Tablolarda köşeli ayraçtaki iş numarasını ana oturum ekledi. \"başka pakette\" yazan satırın yapılmamış olması bulgu değildir.", ""]
    if ek_isler:
        bolum += ["## SORUSU OLMAYAN İŞLER (kararı önceki sürümde verildi)", ""] + [f"- {s}" for s in ek_isler] + [""]
    bolum += ["## KULLANICININ YANITLADIĞI SORULAR (AYNEN; seçilen şık işaretli)", ""]
    for no in sorular:
        bolum += [soru(metin, no, isler), "", f"**KULLANICININ YANITI: {yanit(no)}**", ""]
    ek = Path(__file__).with_name(f"yorum-{paket}.md")
    bolum += ["## BAŞ MİMAR YORUMLARI (değerlendirin: karar metnine uyuyor mu?)", "", ek.read_text(encoding="utf8").strip() if ek.exists() else "Yok.", ""]
    cikti = Path(__file__).with_name(f"{paket}.md")
    cikti.write_text("\n".join(bolum), encoding="utf8")
    print(cikti, len(cikti.read_text(encoding="utf8")), "karakter")


main()
