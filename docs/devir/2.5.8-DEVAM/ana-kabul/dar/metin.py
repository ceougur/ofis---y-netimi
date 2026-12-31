"""Dar kontrol metnini üretir: python3 -I metin.py <paket> <eski ağaç> <yeni ağaç> <taban commit> <uç commit>  → dar/<paket>.md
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
    paket, eski, yeni, taban, uc = sys.argv[1:6]
    baslik, sorular, isler, ek_isler, bak = PAKETLER[paket]
    metin = SORULAR.read_text(encoding="utf8")
    bolum = [f"# DAR KONTROL — {paket}: {baslik}", "", "Önce `ORTAK.md` (aynı klasör) okunur ve uygulanır.", "",
             f"- YENİ ağaç: `{yeni}` ({uc[:9]})", f"- ESKİ ağaç: `{eski}` (2.5.7)",
             f"- FARK: `git -C {yeni} diff {taban} {uc} -- server client bulut test package.json`",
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
