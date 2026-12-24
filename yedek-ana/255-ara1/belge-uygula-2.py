# para-2 / para-3 / kart-ana satırları: sürüm belgesi + kılavuz. python3 -I belge-uygula-2.py <ağaç>
import sys, re
K = sys.argv[1]
def yaz(yol, isler):
    p = f"{K}/{yol}"; t = open(p, encoding="utf-8").read()
    for eski, yeni in isler:
        n = t.count(eski)
        if n != 1: sys.exit(f"{yol}: {n} kez bulundu: {eski[:90]!r}")
        t = t.replace(eski, yeni)
    open(p, "w", encoding="utf-8").write(t); print(yol, len(isler), "değişiklik")

D = "docs/2.5.5-DEGISIKLIKLER.md"
yaz(D, [
  ("faturanın tutarı değişince elle verilen vade ve notlar kalır. Yıl sonu devrinden sonra müşterilerin Gecikmiş Borç'u ve taksitleri, hiç devredilmemiş dosyadaki gibi görünür.",
   "faturanın tutarı değişince elle verilen vade ve notlar kalır; taksit kartının Kalan'ı Alacak Yaz'ı ve mahsubu da düşer. Yıl sonu devrinden sonra müşterilerin Gecikmiş Borç'u ve taksitleri,\nhiç devredilmemiş dosyadaki gibi görünür."),
  ("- **Tutar yanlışlıkla küçültülüp düzeltilirse** silinen taksitler eski vadesi ve notuyla geri gelir.\n",
   "- **Tutar yanlışlıkla küçültülüp düzeltilirse** silinen taksitler eski vadesi ve notuyla geri gelir.\n"
   "- **Taksit kartında Kalan doğru:** Alacak Yaz, aynı kişiden yapılan alış ya da Mahsup Et bir taksiti kapatınca kartın üstündeki Kalan da düşer; taksit satırlarının toplamıyla aynıdır. Bu tutarlar\n"
   "  **Alacak Yaz ile Kapanan** ve **Alış ile Kapanan** kutularında ayrı durur, Tahsil Edilen yalnız alınan paradır. Örnek: 900 TL'lik kart, 100 TL Alacak Yaz → Kalan 800 (önceden 900); 700 TL'lik kart,\n"
   "  müşteriden 110 TL'lik alış Mahsup Et ile düşülünce Kalan 590 (önceden 700).\n"
   "- **Aynı borç iki kez taksitlendirilmez:** Carinin Mevcut Borcu'ndan açılan yeni kartın sınırı, hiçbir karta girmemiş açık borçtur. Örnek: 600 TL'lik kartının 300'ünü ödemiş müşteriye 600 TL'lik yeni\n"
   "  fatura kesilince yeni kart 600 TL'ye kadar açılır (önceden 300 deyip durduruyordu). Borcu zaten bir kartta olan müşteriye aynı borç için ikinci kart açılmaz.\n"
   "- **Kapattığınız kartta borç duruyorsa** program yeni kart yerine o kartı Yeniden Aç ile açıp Otomatik Dağıt ile bölmenizi söyler. Kart geçen yıl kapatıldıysa yolu Devri Yenile'den geçer, cümle onu yazar.\n"),
  ("- **Fiyatı olmayan ürün:** 31 Aralık'ta kartında alış fiyatı bulunmayan ürün,",
   "- **Geçen yıl taksite sayılmış çek** yeni yılda karşılıksız çıkarsa o taksit yeniden açılır, kartın Kalan'ı büyür. Önceden kart ödenmiş görünmeyi sürdürüyordu.\n"
   "- **Bir taksiti silinmiş kart:** hiç para alınmadığı hâlde devirden sonra Tahsil Edilen'de tutar görünmez.\n"
   "- **Fiyatı olmayan ürün:** 31 Aralık'ta kartında alış fiyatı bulunmayan ürün,"),
  ("- Devredilmiş dosyada Bilanço, geçen yılın kârını yeni yılın kârından ayrı satırda gösterir.\n",
   "- Devredilmiş dosyada Bilanço, geçen yılın kârını yeni yılın kârından ayrı satırda gösterir.\n"
   "- **İkinci yıl devri** (2027'den 2028'e) hazır: bir kez devredilmiş dosya yeniden devredilince de müşteri, fatura, taksit, çek ve POS bilgileri devredilmemiş dosyayla aynıdır.\n"
   "  - Aralık'ta çekilip bankaya Ocak'ta geçen POS tahsilatı ve bankaya tahsile verilmiş çek devri durdurmaz.\n"
   "  - İade sınırı geçen yılların iadesini de sayar. Örnek: 4 adetlik faturadan iki yılda 4 adet iade edildiyse beşincisi kabul edilmez.\n"
   "  - İki yıl önceki fatura Açık Faturalar'da kendi numarası ve tutarıyla görünür.\n"
   "- **Geçen yılın kârı ya da zararı** yeni yıla 590 / 591'de gelir; bir sonraki devirde program onu 570 Geçmiş Yıllar Kârları'na ya da 580 Geçmiş Yıllar Zararları'na kendiliğinden, yılıyla aktarır.\n"
   ""),
  ("- Müşterinin birden çok şüpheli kaydı varken birine yıl sonu devrinden önce Değersiz Alacak yazıldıysa ve borçların KDV oranı aynı değilse (ya da faturasız borcu varsa), yeni yılda kalan için KDV payı\n"
   "  hesaplanmaz; pencere nedenini yazar. Payı müşavirinizle belirleyin.\n",
   "- Müşterinin birden çok şüpheli kaydı varken birine yıl sonu devrinden önce Değersiz Alacak yazıldıysa, yeni yılda kalan için KDV payı hesaplanmayabilir; pencere nedenini yazar. Payı müşavirinizle belirleyin.\n"
   "- Dönem Kilidi varken kilitli aydaki taksitli faturaya iade yazılıp yıl devredilirse, iade edilen tutar yeni yılda kartta İade ile Kapanan yerine Tahsil Edilen'de görünür ve ilk taksitin tahsilat formu\n"
   "  iadeyi düşmeden önerir; bakiye, Kalan ve Gecikmiş doğrudur.\n"
   "- Carinin Mevcut Borcu'ndan açılmış kartta taksitlere bölünmemiş tutar varken (ör. bir taksit silinmişse) kart seçmeden alınan para o tutarı kapatırsa kartın Kalan'ı düşmez, bakiye doğrudur (2.5.4'te de\n"
   "  öyle): Otomatik Dağıt'a basın, Kalan düzelir.\n"
   "- Geçen yıl Kartı Kapat ile kapatılmış kart yeni yılda açılmaz; borcunu yeniden taksitlendirmek için Devri Yenile gerekir.\n"),
])
H = "docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html"
yaz(H, [
  ("Alacaktan vazgeçecekseniz cari kartında <b>Alacak Yaz</b> ile ayrıca kaydedin. Gerekirse <b>Yeniden Aç</b>.</li>\n",
   "Alacaktan vazgeçecekseniz cari kartında <b>Alacak Yaz</b> ile ayrıca kaydedin. Kapattığınız kartın borcunu yeniden taksitlendirmek için yeni kart açmayın: <b>Yeniden Aç</b> → <b>Otomatik Dağıt</b>.</li>\n"
   "  <li><b>Kartın kutuları:</b> <b>Tahsil Edilen</b> yalnız alınan paradır. Alacak Yaz, alış ya da iadeyle kapanan kısım kendi kutusunda durur ve <b>Kalan</b>'dan düşer.</li>\n"),
])
