YÜKSEK / ORTA VAR (2) — YÜKSEK 0 · ORTA 2 (ikisi de 2.5.3 yayınında da var; bu sürümün getirdiği YÜKSEK / ORTA YOK)

# para1 — mali müşavir gözü (t254-son5 = ace3aad17), 20.12.2026 benzetim gününe kadar

Kodu görmeden, ekrandan. Lisanslı bir SMMM'nin görüşü yerine geçmez.

## BULGULAR

### B1 · ORTA · Alış faturası silinince / iptal edilince ürünün Alış Fiyatı silinen faturadaki yanlış fiyatta kalıyor
- Ekran: Fatura → Sil (İptal Et) · Stok kartı · Stok Durumu · Ürün Bazında Satış ve Kârlılık.
- Adımlar (21.11.2026): DET3 21 adet, Alış Fiyatı 99,10 (son geçerli alış). Vadi İçecek'e Stoğa Mal Alışı V-61: DET3 6 adet, birim fiyat yanlışlıkla 971 →
  Faturayı Kaydet → aynı kartta Sil. Sonra Işık Yurt'a DET3 2 adet satış.
- Beklenen: silme penceresi "Bütün etkileri birlikte geri alınır (stok, …)" diyor → Alış Fiyatı 99,10, stok değeri 21 × 99,10 = 2.081,10; satışın maliyeti 198,20.
- Görülen: adet 21'e döner ama Alış Fiyatı 971,00 kalır, stok değeri 20.391,00 (fark 18.309,90); hareketlerde 971'lik satır yoktur, nereden geldiği görülmez.
  Sonraki satışın maliyeti 2 × 971 = 1.942 yazılır; kârlılıkta DET3 kârı −1.233,12 ve satışa DONAR.
- Düzenle ile fiyat düzeltilince (971 → 99,10) Alış Fiyatı doğru düzelir; yalnız Sil ve İptal Et geri çevirmez.
- 2.5.3: AYNI (öğe: 21 × 99,10 = 2.081,10 → sil → 21 × 971 = 20.391; iptal de aynı). Yayında da var.
- Ne sıklıkta: yanlış fiyatlı alış silinince / iptal edilince — ayda bir düzeyinde (her silinen alışta, fiyat öncekinden farklıysa).
- Etkisi: stok değeri (Stok, Stok Durumu, Kategoriye Göre Stok Değeri), satış ekranındaki Maliyet, sonraki satışların kârı. Mizan, cari, KDV, stok ADEDİ doğru.
- En küçük öneri: silme / iptalde ürünün Alış Fiyatı hâlâ bu faturanın yazdığı değerse, kalan son geçerli alışın (yoksa faturadan önceki) fiyatına dönsün.
- Resim: s10-para1-kanit/b1-karlilik.jpg

### B2 · ORTA · Taksitli faturanın tutarı düzeltilince taksit kartı baştan açılıyor: elle verilen vade, kart notu, grup, sıra no, telefon sessizce siliniyor
- Ekran: Fatura → Düzenle (Taksitlendir seçili) · Taksit kartı.
- Adımlar (05.12.2026): Ege Lokanta'ya DET3 5 × 139,99 satış, 3 taksit, ilk vade 12.12 (839,94). Taksit kartında 2. taksit ✎: vade 12.01 → 25.01.2027, tutar 179,98,
  açıklama "söz verdi"; 3. taksit 379,98; kart Düzenle → Bilgi Notu "kefil: Ali". Sonra faturada yalnız birim fiyat 139,99 → 141,99 → Değişiklikleri Kaydet.
- Beklenen: yalnız tutar etkisi (+12,00); müşteriyle konuşulan 25.01 vadesi, not, grup, sıra no, telefon kalır ya da onay penceresi bunların silineceğini söyler.
- Görülen: taksitler 283,98 × 3, 2. taksit yine 12.01.2027; "söz verdi" ve "kefil: Ali" yok. API ile ikinci örnekte grup "Servis A" → boş, sıra no 77 → 9, telefon → boş.
  Onay penceresi yalnız "taksit … kayıtları geri alınır, yenileri yazılır" diyor; elle verilen vadenin / notun gideceğini söylemiyor.
- Dokunmadan ve yalnız fatura notu değişince kart KORUNUR (0 fark); yalnız tutar değişince kaybolur. Karttan tahsilat alınmışsa Düzenle zaten kapalıdır.
- 2.5.3: AYNI (aynı adımlar API ile iki sürümde yan yana). Yayında da var.
- Ne sıklıkta: ayda bir ya da daha seyrek (taksitli fatura + kartı elle düzenlenmiş + sonra faturanın kalemi / tutarı düzeltilmiş + henüz tahsilat yok).
- Etkisi: Gecikmiş Borç / takvim / Ödeme Hatırlatma günü yanlış vadeyle çıkar; grup boşalınca Grup Bazında Tahsilat'ta yer değiştirir. Bakiye ve defter doğru.
- En küçük öneri: kart kimlik bilgileri (not, grup, alt grup, sıra no, telefon, tablodaki kayıt) her durumda taşınsın. Taksit satırları için KULLANICIYA SORULMALI:
  (A) taksit sayısı / ilk vade / aralık değişmediyse elle verilen vadeler ve açıklamalar kalsın, fark son açık taksite yazılsın — ÖNERİ; örnekte 279,98 · 179,98 (25.01) · 391,98;
  (B) bugünkü gibi eşit bölünsün ama onay penceresi "elle verdiğiniz vadeler silinecek" desin; örnekte 283,98 × 3.
- Resim: s10-para1-kanit/b2-kart-once-sonra.jpg (üst: önce, alt: fiyat değişince)

## §10 SATIRLARI (160 kez önce / sonra bütün cari, fatura, çek, kart, stok, kasa, banka, mizan dökümü karşılaştırıldı)
| Satır | Yürünen adımlar | Elle hesap ↔ ekran | Dokunmadan kaydet |
|---|---|---|---|
| 2 Cari | yeni, kart düzenle, Borç / Alacak Yaz, Tahsilat (nakit, havale, POS), Ödeme (nakit, havale, kart), hareket düzenle / yol değiştir / sil / geri yükle, ekstre, ayrıntılı ekstre | hepsi tuttu | Cari Kartı ×5; Hareketi Düzenle (borç, alacak, nakit, havale, POS, açılış; ödeme nakit / havale / kart; faturaya bağlı tahsilat ve ödeme): 0 (yalnız boş ülke → "Türkiye") |
| 3 Taksit | yeni borç kartı, mevcut borcu taksitlendir (239,65 / 3 = 79,88 · 79,88 · 79,89), Otomatik Dağıt ×4, vade / tutar düzenle, karttan tahsilat, taksit sil, Kartı Kapat → Yeniden Aç, tahsilat ve kart sil → geri yükle, toplam 1.000 → 1.100 | hepsi tuttu | Kartı Düzenle, Taksiti Düzenle, taksit tahsilatı: 0 |
| 4 Fatura | satış, alış, hizmet, gider, kira + stopaj, SMM, taslak, ileri vade, peşin, çekli, POS'lu, taksitli, KDV dahil + genel iskonto, ciro ile ödeme, kendi çekimizle ödeme; düzenle, iptal, sil, geri yükle; iadeler (kısmi, alıştan, hizmet, taksitli, ödenmiş, sonuna kadar); Kapatılacak Fatura, + Tahsilat Ekle, + Ödeme Yap, Mahsup Et; PDF | tutmayan 2: B1, B2; kalanı tuttu | 19 belge (satış, alış, gider, kira, hizmet, SMM, taslak, beş iade; bağlı tahsilat, mahsup, ciro, karşılıksız çek varken de): bilgi değişmedi; yalnız D6'daki sıra |
| 5 Çek / Senet | çek ve senet al / ver, tutar düzenle, ciro, tahsile ver, tahsil, öde, karşılıksız (portföyden ve cirodan), son işlemi geri al, sil → geri yükle | hepsi tuttu | çek / senet penceresi (portföyde, ciro edilmiş, tahsil edilmiş, ödenmiş, verilen): 0 |

Taksitli FIS…11'in ilk dokunmadan kaydında tek fark, aynı gün içindeki satır sırasıydı (yürüyen bakiye); toplamlar aynı.

KAPAMA (elle hesap ↔ ekran, hepsi tuttu):
- Avans 604,50 → üç fatura 300 / 450 / 600: kalan 745,50, Gecikmiş 145,50; 250 belirli faturaya, 200 diğerine: kalan 295,50; fazla 500: 204,50 Alacaklı.
- 500'lük faturaya bağlı 600: fatura Ödendi (500), 100 avans (Güneş 26,05 → 126,05 Alacaklı).
- Nakit 150,50 + çek 400 + açık 925,73 = 1.476,23; çek portföyden karşılıksız → açık 1.325,73; bu hâlde Düzenle / İptal açık Türkçe nedenle reddediliyor.
- Ciro edilen çek (500,20, V-70'e bağlı) karşılıksız → V-70 açık 226,09 → 726,29, Güneş +500,20; geri al → ilk hâl birebir.
- İki kalemli faturanın kısmi iadesi (3 × 118,30 + 200 × 0,2345, KDV'li 414,73; 14,73 nakit) → 525,73; iade 5 adede çıkarılınca 653,70 → 286,76; iade silinince 925,73.
- KDV dahil + %7,5 iskontolu 817,41'lik fatura üç iadeyle: 210,81 + 210,81 + 395,79 = 817,41.

SONDA (ekran, 20.12.2026; son iki adımdan önce ve sonra):
- Defter Mutabakatı (Mutabakat Testi) yeşil, bütün satırlar Tutarlı. Mizan 88.956,77 = 88.956,77.
- KDV: Satış 963,35 + Alıştan İade 39,64 = 391'in 1.002,99'u; Alış 456,09 + Satıştan İade 182,78 = 191'in 638,87'si (son 83,33 KDV'lik fatura öncesi). Kasım 544,39 ödenecek, elle aynı.
- Cari Listesi neti 3.068,27 = 120 (5.727,30) − 320 (2.659,03). Kasa Hareketleri = 100 = 10.031,51. Alınan çek portföyü 0 = 101; senet 180,35 = 121; verilen 200 / 611,11 = 103 / 321.

GÜNCELLEME (2.5.3 → bu kod, `cp -a` kopya, 20.12.2026):
- 2.5.3'te 11 cari, 5 stok, 16 fatura / iade, 5 çek-senet, 4 taksit kartı: avans, bağlı tahsilat, ciro, karşılıksız, mahsup, taksitli iade, iptal, şüpheli alacak, kapalı kart, açılışlar.
- Cari bakiyesi, Gecikmiş, kart kalanı, fatura açığı, kasa, banka, stok, mizan: DEĞİŞEN SAYI 0. Yükseltilen veride 4 fatura + kart + senet + cari dokunmadan kaydedildi: 0. Mutabakat yeşil.

## DÜŞÜK (tek satır; hiçbiri para / defter sayısını bozmuyor)
- D1 · Mahsup edilmiş fatura mahsup tutarının altına düşürülünce ret doğru ama iletisi anlaşılmaz ("defterler arasında sapma … yöneticinize bildirin"); "önce mahsubu kaldırın" demeli. 2.5.3 AYNI. Resim: d-mahsup-kucultme.jpg
- D2 · Mahsupta alış faturasının kartında karşı belge yerine kendi numarası yazıyor ("Mahsup · Alış V-60", V-60'ın kartında); hangi satışla kapandığı görünmüyor. 2.5.3 AYNI.
- D3 · Çek kartında vade / banka düzeltilince cari ekstresi ve "Bu Faturayı Kapatanlar" eski vade / bankayı yazmayı sürdürüyor. 2.5.3 AYNI.
- D4 · Fatura kartında kuruş altı birim fiyat iki haneyle görünüyor (0,2345 → ₺0,23); PDF ve tutar doğru. 2.5.3'e bakılmadı.
- D5 · Taslak kartında "Peşin ödeme yok" yazıyor, vade görünmüyor; taslağı açınca nakit ve vade yerinde. 2.5.3'e bakılmadı.
- D6 · Fatura yeniden kaydedilince aynı gün içindeki sırası değişiyor (yürüyen bakiye oynar, toplam aynı). 2.5.3'e bakılmadı.
- D7 · Taksit toplamı kart toplamından azken taksit tablosunun "Ödenen" toplamı (86,66) Tahsil Edilen'den (120) farklı; ekran farkı ayrıca söylüyor. 2.5.3'e bakılmadı.
- D8 · KDV dahil fatura parça parça iade edilince iade matrahı 574,95 (fatura 574,94), KDV 57,48 (57,49); toplam birebir. Yalnız yuvarlama. 2.5.3'e bakılmadı.

## DOĞRULANMADI
- B1'de yaygın programların silinen alıştan sonra son alış fiyatını nasıl hesapladığı belgeden okunmadı: öneri GÖRÜŞ'tür. Mevzuat iddiası içeren bulgu yok.

## DENENMEYEN
- Döviz (USD / EUR) fatura, KDV tevkifatlı satış, e-Belge gönderimi, POS İadesi: süre; e-Belge ayrıca yasak (dış servis).
- Cari Ekstre'nin PDF / Excel dosyasının içi (dosya inmedi — kendi betiğimin seçicisi; ekrandaki ekstre okundu), Yazdır, WhatsApp düğmeleri.
- Güncelleme verisinde POS ve şirket kredi kartı hareketi yoktu; 2.5.3 verisi oranın gerçek koduyla ama API'den girildi, ekrandan değil.
- Dönem Kilidi, yıl sonu devri, yetkili / yetkisiz kullanıcı, aynı anda iki kullanıcı: bu görevin satırlarında değil.
- Ana verinin hazırlığının bir bölümü (ilk cari, ürün, banka, kasa ekrandan; kalanı API'den).

## OKUDUĞUM DOSYALAR
s10-para1-istem.txt, docs/erp/MALI-MUSAVIR-AJANI.md, docs/2.5.4-DEGISIKLIKLER.md, CLAUDE.md, kılavuz PDF'i (bölüm 7–17), s10 araçları (s10.sh, yard.js, kit.mjs, repl.mjs). Kod, test, kanıt, git geçmişi, iş listesi ve başka rapor açılmadı.
