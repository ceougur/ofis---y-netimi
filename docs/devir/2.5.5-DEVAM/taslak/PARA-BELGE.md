GEÇTİ (19:02 UTC 24.12.2026): satırlar 22d8f3e4e ile sürüm belgesine ve kılavuza işlendi; son metin orada.

# para-2 / para-3 birleşince sürüm belgesine ve kılavuza girecek satırlar (TASLAK, 16:48 UTC 24.12.2026)

Birleşimden sonra her satır programda yürütülüp sayısı denetlenir, sonra `docs/2.5.5-DEGISIKLIKLER.md` ve kılavuza (dal claude/ajan-255-kilavuz-ana) işlenir; işlenince bu dosyanın başına GEÇTİ yazılır.

## docs/2.5.5-DEGISIKLIKLER.md §5 (Fatura düzenleme, tahsilat ve taksitler) — para-3
- **Taksit kartında Kalan doğru:** Alacak Yaz ya da aynı kişiden yapılan alış bir taksiti kapatınca kartın Kalan'ı da düşer. Bu tutarlar **Alacak Yaz ile Kapanan** ve **Alış ile Kapanan** kutularında ayrı
  durur; Tahsil Edilen yalnız alınan paradır. Örnek: 900 TL'lik kart, 100 TL Alacak Yaz → Kalan 800 (önceden 900).
- **Aynı borç iki kez taksitlendirilmez:** Carinin Mevcut Borcu'ndan açılan yeni kartın sınırı, hiçbir karta girmemiş açık borçtur. Örnek: 600 TL'lik kartı olan müşteriye 600 TL'lik yeni fatura kesilince yeni
  kart 600 TL'ye kadar açılır (önceden 300 deyip durduruyordu). Kapattığınız bir kartta borç duruyorsa program o kartı Yeniden Aç ile açıp Otomatik Dağıt ile bölmenizi söyler.
- **Geçen yıl taksite sayılmış çek** yeni yılda karşılıksız çıkarsa o taksit yeniden açılır, kartın Kalan'ı büyür (önceden cariye ayrı borç yazılıyordu).

## docs/2.5.5-DEGISIKLIKLER.md §8 (Yıl Sonu Devri) — para-2
- **İkinci yıl devri** (2027'den 2028'e) hazır: bir kez devredilmiş dosya yeniden devredilince de müşteri, fatura, taksit, çek ve POS bilgileri devredilmemiş dosyayla aynıdır.
  - Aralık'ta çekilip bankaya Ocak'ta geçen POS tahsilatı ve bankaya tahsile verilmiş çek devri durdurmaz.
  - İade sınırı geçen yılların iadesini de sayar. Örnek: 3 adetlik faturadan iki yılda 3 adet iade edildiyse dördüncüsü kabul edilmez.
  - İki yıl önceki fatura Açık Faturalar'da kendi numarası ve tutarıyla görünür; Alacak Yaşlandırma günü ilk belgeden sayar.
- **Geçen yılın kârı ya da zararı** yeni yıla 590 / 591'de gelir; bir sonraki devirde program onu 570 Geçmiş Yıllar Kârları'na ya da 580 Geçmiş Yıllar Zararları'na kendiliğinden, yılıyla aktarır.

## Kılavuz §10 (Taksitler), "Kartı Kapat" satırından sonra
- <li><b>Kartın kutuları:</b> <b>Tahsil Edilen</b> yalnız alınan paradır. Alacak Yaz, alış ya da iadeyle kapanan kısım kendi kutusunda durur ve <b>Kalan</b>'dan düşer.</li>
- "Kartı Kapat" satırının sonu: "Kapattığınız kartın borcunu yeniden taksitlendirmek için yeni kart açmayın: <b>Yeniden Aç</b> → <b>Otomatik Dağıt</b>."

## BİLİNEN SINIRLAR (KDV payı; S-255-35 = A) — yalnız sürüm belgesine; kılavuza GİRMEZ (kullanıcı, AYNEN: "klavuza ekleme yapma ama")
- Değersiz Alacak'ta KDV payı iki yıla bölünerek yazılırsa toplam en çok 1 kuruş oynar.
- İki ayrı KDV oranlı faturanın bir kısmı değersiz yazıldıktan sonra yüksek oranlı mal iade edilirse indirilen KDV payı kendiliğinden küçülmez: önce Değersiz satırını silin, iadeyi girin, sonra yeniden yazın.
