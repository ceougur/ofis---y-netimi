// Devir hücrelerinin ortak listesi (kabul-devir, kabul-devir-eski, kabul-devir-kayit okur). Beklenen ELLE; döküm her hücrenin üstünde. Kural: S2 (vade ↑, belge tarihi ↑, kayıt sırası ↑), S-KD3-3 = a.
// b = "Gecikmiş 20.01 / 20.02 · kartların açık taksitleri (kalan@vade) · bakiye · şüpheli".
import { kart, borcKarti, fat, taksitliFat, nakit, iade, borc, karttan, dagit, supheli, supheliCikar, supheliCikarGun, kapat, cekAl, cekKarsiliksiz } from "./ortak-kabul.mjs";
export const H = {
  // D01: 4×250, 12.12 4. taksite 250, 14.12 3. taksite 100 → açık 250, 250, 150, 0. 20.01'de yalnız 15.01'inki (250), 20.02'de ikisi (500). En eskiye yazan kod: 0 / 150.
  D01: { ad: "taksite yazılmış tahsilat", adim: [kart("a", "2026-12-02", 1000, 4, "2027-01-15"), karttan("2026-12-12", "a", 4, 250), karttan("2026-12-14", "a", 3, 100)], b: "250 / 500 · 250@15.01 250@15.02 150@15.03 · 650 · 0" },
  // D02: 3×250, 3.'ye 250; 08.01'de 1.'ye 250 KABUL → açık yalnız 15.02. En eskiye yazan kod 1. taksiti kapalı sanır, 409 verir.
  D02: { ad: "açık görünen taksite tahsilat", adim: [kart("a", "2026-12-02", 750, 3, "2027-01-15"), karttan("2026-12-12", "a", 3, 250), karttan("2027-01-08", "a", 1, 250)], b: "0 / 250 · 250@15.02 · 250 · 0" },
  // D03: tek tahsilat 3. taksitte 250; Taksit İadesi 100 ancak onu geri açar → 250, 250, 100.
  D03: { ad: "taksite yazılmış + Taksit İadesi", adim: [kart("a", "2026-12-02", 750, 3, "2027-01-15"), karttan("2026-12-12", "a", 3, 250), karttan("2027-01-12", "a", 0, 100, "out")], b: "250 / 500 · 250@15.01 250@15.02 100@15.03 · 600 · 0" },
  // D04 (bugün doğru, bekçi): fatura 400 bağsız 400 ile kapalı; 06.01 iade 150 → boşalan 150 sıradaki borca (kartın 1. taksiti 200 → 50).
  D04: { ad: "kapanmış faturaya yeni yılda iade", adim: [fat("f", "2026-11-10", 400, "2026-12-10"), nakit("2026-12-12", 400), kart("a", "2026-12-16", 400, 2, "2027-01-15"), iade("2027-01-06", "f", 150)], b: "50 / 250 · 50@15.01 200@15.02 · 250 · 0" },
  // D05: taksitli fatura 3×300, 3.'ye 250 → açık 300, 300, 50; iade 350 en eski vadeden: 300 + 50 → 0, 250, 50.
  D05: { ad: "taksite yazılmış + satıştan iade", adim: [taksitliFat("t", "2026-11-01", 900, 3, "2027-01-15"), karttan("2026-12-10", "t", 3, 250), iade("2027-01-12", "t", 350)], b: "0 / 250 · 250@15.02 50@15.03 · 300 · 0" },
  // D06: kart a 200 karttan kapandı. 28.12 bağsız 150: açık b (bugünkü vadesi 01.03) ve fatura 300 (12.01) → fatura 150 kalır. 08.01 b'den 400 → b 100. Parayı 31.12'deki yerinde (b) bırakan kod: Gecikmiş 250.
  D06: { ad: "kapanmış kart + yeniden dağıtım + karttan tahsilat", adim: [kart("a", "2026-11-01", 200, 1, "2026-12-15"), kart("b", "2026-11-05", 500, 2, "2027-01-10"), karttan("2026-12-10", "a", 1, 200), fat("f", "2026-12-20", 300, "2027-01-12"), nakit("2026-12-28", 150), dagit("2027-01-06", "b", 1, "2027-03-01"), karttan("2027-01-08", "b", 0, 400)], b: "150 / 150 · 0 | 100@01.03 · 250 · 0" },
  // D07: bağsız 350; kart 400 01.03'e alınınca sıra fatura (15.01) 250, sonra kart 100 → kart 300. Parayı kartta bırakan: 250 / 250, kart 50.
  D07: { ad: "bağsız para + ileri alınan kart", adim: [kart("a", "2026-12-01", 400, 1, "2027-01-12"), fat("f", "2026-12-05", 250, "2027-01-15"), nakit("2026-12-20", 350), dagit("2027-01-06", "a", 1, "2027-03-01")], b: "0 / 0 · 300@01.03 · 300 · 0" },
  // D08: 31.12'de fatura (25.01) kapalı, kart (10.02) açık. Kart 10.01'e çekilince 250 karta döner → kart 50 (10.01), fatura 250 (25.01) yeniden açılır: 50 / 300. Eski yerde bırakan 300 / 300.
  D08: { ad: "bağsız para + erkene alınan kart (fatura yeniden açılır)", adim: [kart("a", "2026-11-01", 300, 1, "2027-02-10"), fat("f", "2026-11-05", 250, "2027-01-25"), nakit("2026-11-10", 250), dagit("2027-01-06", "a", 1, "2027-01-10")], b: "50 / 300 · 50@10.01 · 300 · 0" },
  // D09: 10.11'de ortada a 250 ve b 350; a'nın bugünkü vadesi 01.03, b'ninki 01.02 → b 350, a 50. c 20.11'de doğdu, para bitmişti.
  D09: { ad: "üç kart, araya giren para", adim: [kart("a", "2026-11-01", 250, 1, "2027-01-10"), kart("b", "2026-11-05", 350, 1, "2027-02-01"), nakit("2026-11-10", 400), kart("c", "2026-11-20", 450, 1, "2027-01-15"), dagit("2027-01-06", "a", 1, "2027-03-01")], b: "450 / 450 · 200@01.03 | 0 | 450@15.01 · 650 · 0" },
  // D10: şüpheli 200 en eski vadeli borcu tutar; kart 01.03'e alınınca o fatura (10.01) olur → faturanın şüphesiz kısmı 50 gecikir.
  D10: { ad: "şüpheli + ileri alınan kart", adim: [fat("f", "2026-11-20", 250, "2027-01-10"), kart("a", "2026-12-01", 350, 1, "2027-01-05"), supheli("2026-12-28", 200), dagit("2027-01-06", "a", 1, "2027-03-01")], b: "50 / 50 · 350@01.03 · 600 · 200" },
  // D11: 4×200, 4.'ye 200; şüpheli 200, 08.01'de çıkarılır → 200, 200, 200 açık.
  D11: { ad: "taksite yazılmış + şüpheliden çıkarma", adim: [kart("a", "2026-12-01", 800, 4, "2027-01-10"), karttan("2026-12-10", "a", 4, 200), supheli("2026-12-28", 200), supheliCikar("2027-01-08")], b: "200 / 400 · 200@10.01 200@10.02 200@10.03 · 600 · 0" },
  // D12: 250'lik çek 28.12'de 1. taksiti 50'ye indirir. S11 (kullanıcı): evrak kilitli dönemde alınmış, karşılıksız kilitten sonra → kapanış DEĞİŞMEZ, karşılıksızın tamamı ayrı borç (vade 12.01).
  // 20.01: 50 + 250 = 300; 20.02: 600. Eşini bulup kapanışı geri alan kod (kilitsizin kuralı S8): kart 300@15.01. Ters kaydı iki kez sayan: 550 / 850.
  D12: { ad: "Aralık çeki Ocak'ta karşılıksız", adim: [kart("a", "2026-12-01", 600, 2, "2027-01-15"), cekAl("2026-12-28", 250, "2027-01-11"), cekKarsiliksiz("2027-01-12")], b: "300 / 600 · 50@15.01 300@15.02 · 600 · 0" },
  // D13: devirden önce yazılmış 03.01 tahsilatı. 2.'ye 200; 150 en eskiye → 50, 0, 200.
  D13: { ad: "Ocak tahsilatı devirden önce yazılmış", adim: [kart("a", "2026-12-01", 600, 3, "2027-01-10"), karttan("2026-12-20", "a", 2, 200), nakit("2027-01-03", 150)], b: "50 / 50 · 50@10.01 200@10.03 · 250 · 0" },
  // D14 (bekçi): bugün doğru olan sıradan müşteri: fatura 500 − bağsız 200 = 300.
  D14: { ad: "sıradan müşteri (bugün doğru)", adim: [fat("f", "2026-12-01", 500, "2027-01-10"), nakit("2026-12-28", 200)], b: "300 / 300 ·  · 300 · 0" },
  // D15 / D16: AYNI ADLI iki cari. Birinde 2. taksite 200 (→ 200, 0), öbüründe bağsız 120 (→ 80, 200).
  D15: { cariAdi: "Aynı Adlı", ad: "aynı adlı 1: taksite yazılmış", adim: [kart("a", "2026-12-01", 400, 2, "2027-01-15"), karttan("2026-12-11", "a", 2, 200)], b: "200 / 200 · 200@15.01 · 200 · 0" },
  D16: { cariAdi: "Aynı Adlı", ad: "aynı adlı 2: bağsız", adim: [kart("a", "2026-12-01", 400, 2, "2027-01-15"), nakit("2026-12-11", 120)], b: "80 / 280 · 80@15.01 200@15.02 · 280 · 0" },
  D17: { ad: "hareketsiz cari", adim: [], b: "0 / 0 ·  · 0 · 0" },
  // D18: ileri tarihli borç: 10.02.2027 vadeli Borç Yaz 180 (kaydı Aralık'ta) + 2. taksite 150 → 1. taksit 150; 20.02'de 150 + 180 = 330.
  D18: { ad: "ileri vadeli borç + taksite yazılmış", adim: [kart("a", "2026-12-01", 300, 2, "2027-01-15"), borc("2026-12-05", 180, "2027-02-10"), karttan("2026-12-11", "a", 2, 150)], b: "150 / 330 · 150@15.01 · 330 · 0" },
  // D19: Mevcut Borç kartı (09.12'de açılır, Kayıt Tarihi 05.12) kapsadığı son borcun gününde (08.12) doğar; 07.12'nin 60'lık kaydı o gün ortada açık borç bulamaz (100 karta geçti), sonra doğanlardan vadesi en önce geleni
  // (fatura 90, 08.01) tutar → 90 − 60 = 30; 20.02'de + 150. Kartın gününü Kayıt Tarihi sayan kod kaydı karta yazar: 90 / 180 (taban 2.5.4'ün son kodu: ace3aad17).
  D19: { ad: "geriye tarihli Mevcut Borç kartı + şüpheli", adim: [fat("f1", "2026-12-01", 100, "2027-01-20"), supheli("2026-12-07", 60), fat("f2", "2026-12-08", 200, "2027-01-12"), borcKarti("a", "2026-12-09", "2026-12-05", 300, 2, "2027-02-15"), fat("f3", "2026-12-10", 90, "2027-01-08")],
    b: "30 / 180 · 150@15.02 150@15.03 · 390 · 60" },
  // D20–D27: devirden ÖNCE 'Borçta Kalsın' ile kapatılmış kart (2.5.4 S-254-DK5 = A). Kapanan kartın kendi satırı okunmaz (yalnız Gecikmiş, bakiye, şüpheli ve açık kartlar).
  // D20: 02.12'nin 100'ü o gün ortadaki tek borcu (a) tutar; 10.12'nin 150'si kart b'nin (10.01) yarısını. b'nin şüphesiz 150'si gecikir; a 10.06'da ve tamamı şüpheli. Kapalı kartın payını en eski borç sayan kod: 50.
  D20: { ad: "kapatılmış kart + iki şüpheli kayıt + ileri alınan ilk kart", adim: [kart("a", "2026-12-01", 100, 1, "2026-12-12"), supheli("2026-12-02", 100), kart("b", "2026-12-05", 300, 1, "2027-01-10"), supheli("2026-12-10", 150), kapat("2026-12-15", "b"), dagit("2027-01-08", "a", 1, "2027-06-10")], b: "150 / 150 · 100@10.06 · 400 · 250" },
  // D21: 02.12'nin 400'ü faturayı (10.06) tutar, 10.12'nin 150'si kartın yarısını → 300 − 150 = 150. Payı en eski sayan kod ilk kaydı karta yazar: 0.
  D21: { ad: "vadesi uzak fatura + kapatılmış kart", adim: [fat("f", "2026-12-01", 400, "2027-06-10"), supheli("2026-12-02", 400), kart("a", "2026-12-05", 300, 1, "2027-01-10"), supheli("2026-12-10", 150), kapat("2026-12-15", "a")], b: "150 / 150 ·  · 700 · 550" },
  // D22: 10.12'nin 150'si 1. taksiti tutar; 08.01'de çıkarılınca kartın 300'ü şüphesiz. Kapatılan kartın kalanı kapatmanın ertesi gününden gecikir (S205 = A, kullanıcı) → 300 / 300; faturanın 100'ü şüphelide. Taksit vadesinde bırakan kod 150 / 300.
  D22: { ad: "kapatılmış kart, ikinci kayıt Ocak'ta çıkarılır", adim: [fat("f", "2026-12-01", 400, "2027-06-10"), supheli("2026-12-02", 100), kart("a", "2026-12-05", 300, 2, "2027-01-10"), supheli("2026-12-10", 150), kapat("2026-12-15", "a"), supheliCikarGun("2027-01-08", "2026-12-10")], b: "300 / 300 ·  · 700 · 100" },
  // D23 (2.5.4'te kapandı, bekçi): 300 karta, 150 faturaya; kart tek taksitle 10.07'ye → 300 − 150 = 150.
  D23: { ad: "yeniden dağıtılan kartın payı + ikinci kayıt faturada", adim: [kart("a", "2026-12-01", 300, 3, "2027-06-10"), supheli("2026-12-02", 300), fat("f", "2026-12-05", 300, "2027-01-10"), supheli("2026-12-10", 150), dagit("2027-01-08", "a", 1, "2027-07-10")], b: "150 / 150 · 300@10.07 · 600 · 450" },
  // D24 (bekçi): D21, kart devirden SONRA kapatılır.
  D24: { ad: "kart devirden sonra kapatılır", adim: [fat("f", "2026-12-01", 400, "2027-06-10"), supheli("2026-12-02", 400), kart("a", "2026-12-05", 300, 1, "2027-01-10"), supheli("2026-12-10", 150), kapat("2027-01-08", "a")], b: "150 / 150 ·  · 700 · 550" },
  // D25 (bekçi): D20, ikinci kart hiç kapatılmaz.
  D25: { ad: "iki kart, iki şüpheli kayıt, kapatma yok", adim: [kart("a", "2026-12-01", 100, 1, "2026-12-12"), supheli("2026-12-02", 100), kart("b", "2026-12-05", 300, 1, "2027-01-10"), supheli("2026-12-10", 150), dagit("2027-01-08", "a", 1, "2027-06-10")], b: "150 / 150 · 100@10.06 | 300@10.01 · 400 · 250" },
  // D26: D21 + 12.01 o faturaya bağlı 300. Fatura 400'ün tamamı şüpheli (02.12) → 300'ün hepsi şüpheliden düşer: 550 − 300 = 250, bakiye 400. Payı en eski sayan kod faturanın payını 250 bulur: şüpheli 300, Gecikmiş 0.
  D26: { ad: "kapatılmış kart + şüpheli faturaya bağlı tahsilat", adim: [fat("f", "2026-12-01", 400, "2027-06-10"), supheli("2026-12-02", 400), kart("a", "2026-12-05", 300, 1, "2027-01-10"), supheli("2026-12-10", 150), kapat("2026-12-15", "a"), nakit("2027-01-12", 300, "f")], b: "150 / 150 ·  · 400 · 250" },
  // D27: D20 + 20.12 fatura 500 (05.01) + 22.12 şüpheli 300 + 12.01 faturaya bağlı 200. 300'ün 150'si b'nin kalanını, 150'si faturayı tutar → bağlı 200'ün 150'si şüpheliden: 550 − 150 = 400; bakiye 700.
  // Gecikmiş = (b 300 + fatura 300) − (150 + 150) = 300; a (10.06) tümüyle şüpheli. Payı en eski sayan kod: şüpheli 350, Gecikmiş 250.
  D27: { ad: "iki kart + üç şüpheli kayıt + faturaya bağlı tahsilat", adim: [kart("a", "2026-12-01", 100, 1, "2026-12-12"), supheli("2026-12-02", 100), kart("b", "2026-12-05", 300, 1, "2027-01-10"), supheli("2026-12-10", 150), kapat("2026-12-15", "b"), fat("f", "2026-12-20", 500, "2027-01-05"), supheli("2026-12-22", 300), dagit("2027-01-08", "a", 1, "2027-06-10"), nakit("2027-01-12", 200, "f")], b: "300 / 300 · 100@10.06 · 700 · 400" },
};
