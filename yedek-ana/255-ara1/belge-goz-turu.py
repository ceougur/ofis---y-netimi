import sys
K = sys.argv[1] + "/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:160])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)
degis("docs/2.5.5-DEGISIKLIKLER.md", [
    ("""  Ödeme borcunuzu aşmıyorsa kutu görünmez.
""", """  Ödeme borcunuzu aşmıyorsa kutu görünmez. O kişinin size de borcu varsa (ör. ona sattığınız mal) o ayrı durur; ödemeniz yalnız sizin borcunuzu kapatır.
"""),
    ("""  işaretlemezseniz ödeme borcunuzdan düşer, 30.000 TL kalır. Form hangisinin olacağını yazar; kutuyu sonradan ödemenin Düzelt penceresinden işaretlemek de aynı sonucu verir.
""", """  işaretlemezseniz ödeme borcunuzdan düşer, 30.000 TL kalır. Form ne kadarının gider yazılacağını kaydetmeden önce söyler; kutuyu sonradan ödemenin Düzelt penceresinden işaretlemek de
  aynı sonucu verir.
"""),
    ("""  kaldırmanız (ör. depozito) seçimi değiştirmez; kapatmak için bu kutunun kendi işaretini kaldırın.
""", """  kaldırmanız (ör. depozito, o kişiden aldığınız borcun geri ödemesi) seçimi değiştirmez; kapatmak için bu kutunun kendi işaretini kaldırın.
"""),
    ("""  müşteriden 110 TL'lik alış Mahsup Et ile düşülünce Kalan 590 (önceden 700).
""", """  müşteriden 110 TL'lik alış yazılınca Kalan 590 (önceden 700). Makbuz ve Taksit Ekstresi de bu tutarları kendi adıyla yazar.
"""),
    ("""- **Bir taksiti silinmiş kart:** hiç para""", """- **Excel'den yüklenmiş açık çek ve senet** artık devri durdurmaz. Önceden, cariye işlenmeden yüklenmiş evrak 31 Aralık'ta kapanmamışsa program "Devir Denetimi Tutmadı" deyip duruyordu.
- **Geçen yıl ciro ettiğiniz çek ya da senet** yeni yılda karşılıksız çıkarsa kartından işaretlenir. Önceden program kaydı geri çeviriyordu.
- **Bir taksiti silinmiş kart:** hiç para"""),
    ("""ya da 580 Geçmiş Yıllar Zararları'na kendiliğinden, yılıyla aktarır.
""", """ya da 580 Geçmiş Yıllar Zararları'na kendiliğinden, yılıyla aktarır.
  Müşaviriniz tutarı yıl içinde Açılış Eşleştirme ile kendisi aktardıysa ikinci kez aktarılmaz.
"""),
    ("""- Taksitli faturada tutarla birlikte taksit sayısı,""", """- Devredilmiş dosyada, geçen yıl hem para aldığınız hem borçlandığınız kişiye kutusuz ödeme önce o borcu kapatır; devredilmemiş dosyada en eski olanı. Bakiye aynıdır.
- Aynı kişiyle geçen yıldan hem açık satış hem açık alış faturanız varsa, devirden sonra Açık Faturalar yalnız aradaki farkı gösterir, öbür fatura Mahsup Et'te seçilemez. Bakiye, Gecikmiş ve ekstre doğrudur.
- Taksitli faturası ve ayrıca Mevcut Borç kartı olan müşteride, kartın gününe ya da öncesine sonradan yazılmış Alacak Yaz / alıştan sonra taksitli faturadan iade alınırsa, aynı tutar iki kartta birden
  "ile Kapanan" görünebilir. Bakiye ve Gecikmiş doğrudur.
- "Sadece Bakiyeyi Aktar" ile devredilen dosyada, geçen yıl Alacak Yaz ya da alışla kapanan taksitler Tahsil Edilen'de görünür; Kalan doğrudur.
- İkinci devirden sonra (2028) 2027'nin Devri Yenile'si açıkken 2026 faturasına kalan miktardan fazla iade girilebilir; program uyarmaz.
- Taksitli faturada tutarla birlikte taksit sayısı,"""),
])
t = open(K + "CHANGELOG.md", encoding="utf-8").read()
i = t.index("## 2.5.4 —"); bas = t[:i]
a = "yıl sonu devrinden sonra Gecikmiş Borç v"
assert bas.count(a) == 1
print(bas[bas.index(a) - 20: bas.index(a) + 420])
