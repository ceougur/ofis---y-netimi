# devir-fatura — ET-05, ET-06, ET-02 (S-258-13 = A)

SÜREN KOŞU: yok.

## 1. Sonuç
Üçü de yazıldı; göç yok, Devri Yenile hiçbirinde gerekmez (v2.5.5, 2.5.6, 2.5.7 koduyla devredilmiş dosya güncellemeyle hemen düzelir). Taban `d9b022c66`, dal `claude/ajan-258-devir-fatura`.

## 2. Kabul tablosu (elle beklenen = devredilmemiş ikiz = yeni)
| Örnek | Eski | Yeni |
|---|---|---|
| ET-05: 900'lük taksitli satış, 04.01'de 300 iade, devirden sonra iade iptal | kart 600, ayrıca 300 açık fatura | kart 900 |
| ET-05: aynı iade 100'e düzeltilir | kart 600 | kart 800; karttan 900 alınmaz, 800 alınır |
| ET-05: karttan 500 alınmış, iki 400'lük iade, ilki iptal | karttan tahsilat alınmaz | aynı (ikinci iade açılan yeri alır) |
| ET-06: kilitli ayda 900'lük satışa Kasım'da 300 iade, devir | karttan 900 alınabiliyor | sınır 600 (tahsilat penceresi, cari kartı, Cari Listesi) |
| ET-06: Mevcut Borç kartında aynısı | 900 | 600 |
| ET-02: bu yıl 2.100, geçen yıldan 1.400 + taksitli 800 + 600 açık | Fatura kutusu 2.100 | kutu = pencere = 4.900; vadesi geçmiş 2.200 |

ET-02'de rapor bağı: Açık Faturalar raporu taksitli faturayı göstermez (devredilmemiş dosyada da), bu yüzden kutu − taksitli kalan = rapor (4.900 − 800 = 4.100). Pencerenin cümlesi iki yeri de söyler.

## 3. Değişen dosyalar
`server/routes/invoices.mjs` (iade iptali / Düzenle, tutulan pay, liste, PDF, Excel) · `server/routes/plans.mjs` (sınır ve kart penceresi geçen yılın tahsilatını okur) · `server/lib/devir/history.mjs` (arşivdeki kilitli iadenin payı) · `server/lib/devir/open-items.mjs` (devreden belgeler) · `client/assets/hof-overview.js`, `hof-invoices.js`, `hof-workspace.js` · testler: `d1b-ocak-iadesi-devir-254`, `kilitli-iade-devir-siniri-258`, `devir-toplamlar-258`, `fixtures/devir-rastgele-iade-258`, `e2e/senaryo-devir-fatura-258` + ci.yml, release.yml, package.json satırı.

Plandan ayrılan bir yer: düzeltilen Ocak iadesi kartta "tutulmaz", kart yeniden kesilir. Böylece Toplam da ikizle aynı oldu (planın kabul ettiği 900 ↔ 800 farkı kalktı). Neden: tutma yolu, karta sığmamış ikinci iade varken karttan 100 fazla tahsilata izin veriyordu. Rastgele ikizin götürdüğü elle hücrede bulundu, eski kodda yoktu; düzeltildi (R1–R4). Mevcut Borç kartında tutma yolu kaldı.

## 4. Beklentisi değişen test
Yok.

## 5. Kanıt
- Yeni kodda (UTC): d1b 45/45, kilitli-iade 55/55, devir-toplamlar 11/11.
- Eski kodda (yalnız bu işin bölümleri): d1b 23'te 19 kırmızı, kilitli-iade 52'de 39, devir-toplamlar 6'da 3 (3 eski sürüm testi o kopyada etiket olmadığı için atlandı). Neden iletide okundu: devirli sayı elle beklenenden ayrı. Yeşil kalanlar eski kodda da doğru olan hücreler.
- Kâhin: kahin-defter 187 denetim, 0 fark. kahin-cari çıkış 1: 43.038/43.055; 17 farkın hepsi d62 senaryosunun A12, A15, A16 carilerinde (Değersiz reddi, 37.355 ↔ 42.355 kuruş) — görevde yazılı bilinen kırmızı; bu iş o yola dokunmuyor.
- Mutasyon: ET-05 9/10, ET-06 9/9, ET-02 11/12. Yaşayan ikisi eşdeğer: değişmeyen iadede kesilecek tutar zaten 0 (05-8); kartta net tahsilat eksiye düşürülemiyor, program reddediyor (02-10).
- Rastgele ikiz: 10 tohum × 20 cari, iptal, düzeltme, stoktan ve faturadan iade, silme, geri yükleme, karttan, avanslı ve çekle tahsilat. Kart / cari: 3.652 okuma, eskide 581 ayrı, yenide 22 (düzelen 559, BOZULAN 0). Faturalar'ın açığı: 1.200 okuma, eskide 413 ayrı, yenide 6 (düzelen 407, BOZULAN 0). Kalan 28'in hepsi Mevcut Borç kartlı iki cariden (3-16, 9-19), 6. bölümde.
- ET-02 süzgeç matrisi: sekme × ödeme durumu, cari, tarih, arama, belge türü; Ocak, Mart + Devri Yenile, ikinci devir: devirli = ikiz.
- Komşular: 96 dosya 1.263 test UTC, 21 dosya 297 test İstanbul saati; hepsi geçti, atlanan 0. Ekran: senaryo-devir-fatura-258 19, kutular-256 85, d5t3-b5 29, devir-254 25; hepsi geçti.
- HIZ (2.000 cari, devreden 4.667 açık fatura; eski → yeni, ortanca): kutu 5 → 72 ms, yazımdan sonra 39 → 104 ms; pencere 10 → 70 ms; arama 7 → 142 ms; tek cari 2 → 4 ms. Ölçümde yük 4,1–4,8 / 4 çekirdekti: ders 52'ye göre geçerli ölçüm DEĞİL, yalnız büyüklük fikri verir.

## 6. Denenen, denenmeyen, bilinen sınırlar
**Denenmeyen:** tam `npm test`, bütün ekran yığını, 100 binlik ölçüm, mutabakat 5.000, Windows (ana oturum / CI). Banka yetkisi olmayan kullanıcıyla iade iptali ayrıca denenmedi.

**Bilinen sınırlar**
- 2.5.7 ve öncesinde yazılmış Ocak iadesi, kartın taksitlere bölünmemiş kısmını kestiyse o kısım kayıtta yoktur: iptalde kart 900 yerine 800'e döner, 100 ayrı açık fatura kalır (toplam borç doğru).
- Mevcut Borç kartında düzeltilen Ocak iadesi: bakiye aynı; borcun kart / açık fatura bölünüşü ya da tahsilat sınırı ikizden ayrılabilir (ör. ikizde kart 300 + fatura 200, devirlide kart 500). Eski kod da ayrıydı.
- Vadesi gelmemiş faturanın bir kısmını geçen yıl Mevcut Borç kartı aldıysa Ödenmedi yerine Kısmi Ödendi süzgecinde sayılır; tutar aynıdır.
- Tamamı Mevcut Borç kartında olan devreden fatura (açığı 0) kutunun açıklamasındaki adede girmez; tutar aynıdır.

## 7. Yeni bulgular (düzeltilmedi, sorulmalı)
**B1. Ocak'ta iade alınmış, ödenmiş kart.** 900'lük kartın tamamı ödenmiş, 04.01'de 300 iade alınmış, devirden sonra 300 müşteriye karttan geri verilmiş. Kalan 0, bakiye 0; ama program karttan 300 daha tahsilata izin veriyor (devredilmemiş dosyada izin vermez). Eski kodda da aynı.
A) Karttan geri ödeme yazılınca da kart, sığmamış iade kadar kesilsin (ÖNERİ) · B) Yalnız uyarı çıksın · C) Uç nokta, böyle kalsın.

**B2. Mevcut Borç kartında "Fazlasını Avans Yaz".** Geçen yıl kilitliyken 300 iade alınmış; müşterinin karttan ayrı 400 borcu var; karttan 900 avanslı tahsilat, sonra 300 taksit iadesi. 20 Ocak'ta Gecikmiş 400 görünüyor, doğrusu 100 (kart kalanı 0 ↔ 300). Toplam borç doğru, eski kodda da aynı.
A) Bölünme kartın kendisine yazılsın (ÖNERİ; ayrı iş) · B) Devirli dosyada bu durumda avanslı tahsilat yerine cariden tahsilat istensin · C) Uç nokta, böyle kalsın.

**B3. Devirle ilgisiz: iki iadenin art arda iptali.** Karttan 500 alınmış, 400 + 400 iade, ikisi de yazılış sırasıyla iptal. Kart 900'e döner ama silinen 10.03 taksidi geri gelmez, 300'ü 10.02'ye eklenir: Şubat'ta Gecikmiş 400, ilk takvime göre 100. Devirli dosya da aynı yapıldı.
A) Taksitler ilk takvimine dönsün (ÖNERİ) · B) Uyarı yazılsın · C) Uç nokta, böyle kalsın.

## 8. Kılavuz ve sürüm notu için ekrandaki yeni sözler
- Faturalar: "Açık Bakiye'nin ₺2.800,00 tutarı geçen yıldan devreden 3 faturanındır; bu listede yer almaz, dökümü Açık Faturalar raporunda, taksitli olanlarınki Taksit Kartları penceresindedir." (iki ad da bağlantı; Finans Raporları yetkisi yoksa rapor adı düz yazı)
- PDF özeti: "Geçen Yıldan Devreden Açık". Excel: devreden varsa "Özet" sayfası (Açık (Listedeki Faturalar), Geçen Yıldan Devreden Açık, Açık Bakiye).
- Ana sayfadaki Fatura kutusunun ve soldaki Fatura düğmesinin rozeti devreden vadesi geçmiş faturaları da sayar.
