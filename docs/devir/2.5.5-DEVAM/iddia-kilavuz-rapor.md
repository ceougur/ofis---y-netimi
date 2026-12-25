# 2.5.5 — İddia sınaması: KILAVUZ

Sınanan program 8499a3f30 (karşılaştırma: v2.5.4). Betikler ve günlükler `/root/destek-ortam/iddia-255/kilavuz/` (k1–k10 API, u1–u7 ekran; ekran görüntüleri `ekran/`). Bütün mutabakatlar tamam.
Sonuç: 58 doğru, 2 yanlış, 6 yanıltıcı, 7 denenmedi. Kira / maaş, taksit, çek, mali tablo ve mobil adımları ekranda kılavuzdaki adla ve sırayla yürüdü.

## Bulgular
1. YANLIŞ · YÜKSEK · BELGE — s.486 (devir) "Dönem Kilidi koyun … yanlış fiyatlı alış varsa Alış Fiyatı'nı düzeltin": kilitten sonra (ya da kilitsiz) Ocak'ta düzeltilen fiyat devre girmez.
   Faturasız girişli ürün 100 × 10, yanlış alış 200 iptal → devir 20.000 (doğrusu 1.000). Düzelt, SONRA kilitle (ya da kilidi kaldırıp yeniden koy) → 1.000. v2.5.4 aynı (k5, k6).
2. YANLIŞ · ORTA · BELGE — s.351 "önceki ayların sayıları değişmez": Ekim faturası Kasım'da iptal → Ekim Satış Faturaları (kılavuzun Ciro'su) 1.000 → 0, Gelir Tablosu 1.000 kalır.
   Peşinatlı / stokluysa Ekim'in Kasa, Stok ve Bilanço sayıları da değişir. Değişmeyen: Gelir Tablosu, KDV Özeti (k2, k8).
3. YANILTICI · ORTA · BELGE — s.422 "Kesin Değil … nedenleri giderin (ör. yapılmamış KDV mahsubu)": stok satan işletmede "Satışların Maliyeti Tahminidir" yıl içinde giderilemez (k42 resminde de o yazıyor);
   bu yılın yapılmamış mahsubu Kesin Değil yapmaz, Bilanço'da yalnız Bilgi satırıdır (k3, u3).
4. YANILTICI · ORTA · BELGE — s.408 "Giderler türüne göre: Gider Raporu": kılavuzun öbür iki yolu (çek için Alacak Yaz, Banka'da Diğer Gider) bu rapora girmez. Çekle 7.000 kira → rapor 10.000, Gelir Tablosu 17.000 (k7);
   Banka Diğer Gider 5.000 → rapor 0 (u7).
5. YANILTICI · ORTA · PROGRAM — s.128 / 259: Stok kartından ↪ Tedarikçiye İade edilen (parası ödenmiş) malın 200 alacağı "Karşılığı Girilmedi"de iade uyarısı olmadan görünür, yazılınca gider olur ve alacak kapanır.
   Aynı iade faturayla yapılınca uyarı var (k10).
6. YANILTICI · ORTA · BELGE — s.108 Görüşme notu: kutu yalnız haciz takipli sektörde (ve dosya / borçlu / icra kolonlu tabloda) var; varsayılan sektörde kartta kutu ve Notu Kaydet yok (u5).
7. YANILTICI · DÜŞÜK · BELGE — s.272 "Değersiz Alacak Var" sorusu: müşterinin başka açık borcu tutarı karşılıyorsa çıkmaz (1.000 değersiz, 5.000 yeni fatura, 200 indirim → sorusuz) (k7).
8. YANILTICI · DÜŞÜK · BELGE — s.351 / 352 / 538 İptal Et: ay ya da geçen yıl Dönem Kilidi'ndeyse iptal reddedilir; ret yolu yazar ve yol işler (k7, k8). Kılavuz Ocak'ta kilit koydurduğu için sık.

## Doğru çıkanlar (kısa)
Gider Ödemesi (borç yok, borç 3.000 / ödeme 10.000 → gider 7.000, önceden 500 alınmış iki yol, hep işaretli, kutunun görünmesi, Karşılığını Yaz tek ve toplu, Ödemeyi Aç, silme), ödünç, çekle ödeme bakiyesi, indirim 611,
KDV payı 1.680, kart kutuları 300 / 100 / 800, Kartı Kapat → Yeniden Aç → Otomatik Dağıt, yeni kart reddi, taksitli fatura tutarı, çek Düzenle → ekstre, "siz bakarken değişti", POS taksit sayısı, Mahsup Et notu,
Sil / İptal nedenleri, geçen yıl iptali 31 Aralık ve mahsup sırası, Finansman Gideri 780, Görünüm → Önizle, KDV İndirim Dönemi yazısı, rapor grupları, Defter Türü sorusu, tek yıl, Büyük Defter ve Kayda Git,
Silinen fatura İptal Edildi, Şirket Yetkisi Yok ve çözümü, not çakışması, POS Geçişini Onaylama, devir uyarısı, yedek alınamazsa, telefondan kira.

## Denenmeyen
Bir ödemede gider + avans iki kayıt aynı caride; taksit sayısı değişince yeni bölünme (kart yenilendi, okunmadı); geçen yılın faturasına bu yıl iade (istek gövdem eksikti); Yevmiye Hesap süzgecinin sonucu (kutu görüldü);
+ Planlı İşlem formu; Elle Onay POS'ta onay işi; Devir sihirbazının ekranı (API ile sınandı).
