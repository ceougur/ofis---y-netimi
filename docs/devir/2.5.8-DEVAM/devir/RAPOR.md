# 2.5.8 / devir — rapor (taslak)

Taban: 5e0fc9d3e · dal ajan-258-devir · yedek claude/ajan-258-devir. SÜREN KOŞU: 2.000 carili hız ölçümü, iki e2e.

## 1. SONUÇ
(yazılıyor) Biten adım: 0 (ET-58), 0b (ET-27), 1 (S8), 2 (4-p1.7), 3 (A24), 4 (ET-47 a, b), 5 (ET-57), 6 (4-p1.11; ilk denemede tuttu).

## 2. Kabul tablosu
| Adım | Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|---|
| ET-58 | Devri Yenile; faturalar 500 ve 1.000, 1.000'likten 300 iade (arşiv kimliğiyle) | 200 / 1.000, gecikmiş 200 | 500 / 700, gecikmiş 500 | 500 / 700, 500 |
| ET-58 | Taksitli 900, 300 iade: kart toplamı | 900 | 600 | 600 |
| ET-58 | 10 masa satışı, 3'ü iade, sonra asıl fatura iptal | 200; borç −300, stok 23 | 409; borç 700, stok 13 | 409 |
| ET-58 | Oturumda 1.000 → 500 düzeltilen faturadan 800 iade | 200, borç −300 | 400, borç 500 | ret |
| ET-58 | Oturumda iptal edilen faturadan 800 iade | 200, borç −800 | 400, borç 0 | ret (*) |
| ET-27 | Ocak'ta silinen iade; oturumda Aralık faturası iptal | 409, Bitir durur | 200, Bitir biter, borç 0 | borç 0 |
| S8 | Borç Yaz 300, alış 300, satış 50, alıştan iade 50; 2027'de tahsilat 250, ödeme 250; ikinci devirden sonra Açık Faturalar | satır yok | satış 50 | satış 50 (bakiye 100) |
| 4-p1.7 | 2026: müşteriye 100 ödeme, 900 satış, 600 tahsilat; Ocak: 600 satış, ondan 50 iade | 400 / 550 | 350 / 600 | 350 / 600 |
| 4-p1.7 | aynı, Kasım satışı taksitli: kart Kalan | 400 | 350 | 350 |
| 4-p1.7 | stoktan satış iadesi 50, 50 geri ödeme, sonra 600 satış | 400 / 600 | 350 / 600 | 350 / 600 |
| 4-p1.7 | tedarikçi: stoktan alış iadesi 50 | 400 / 600 | 350 / 600 | 350 / 600 |
| A24 | 31.12'de satış 400 ↔ alış 400; Ocak'ta Kapatılacak Fatura | liste boş | iki belge de seçilir | devirsiz = seçilir |
| A24 | satış 4.000, alış 1.500; Ocak satışı 2.000 alışla mahsup: yeni satışın kalanı / Gecikmiş | 2.000 / 2.500 (aday yok) | 500 / 4.000 | 500 / 4.000 |
| A24 | satış 400 ve 600, alış 1.000; 600'lük fatura ödenir: açık satış | 600 | 400 | 400 |
| ET-47 b | satış 400, Alacak Yaz 600; Ocak satışı 900 mahsup: aday / kalan / Gecikmiş | 200 / 700 / 0 | 600 / 300 / 400 | 600 / 300 / 400 |
| ET-47 b | satış da 600 | aday yok | 600 | 600 |
| ET-47 a | Mahsup Et'te geçen yılın faturası | "Borç Yaz · 01.01.2027 · Devir: FIS… " | "Satış Faturası FIS… · belge günü" | devirsizdeki ad |
| ET-47 | mahsuba giren Alacak Yaz 600, Devri Yenile oturumunda silinir / 300'e iner | yok (mahsup yapılamıyordu) | Bitir çakışma cümlesiyle durur, sayılar aynı kalır | S-YEN-1 = A |
| ET-57 alıcı | kilitli yıl ya da ay: satış 400, alış 400; yeni satış 1.000 ile 400 mahsup. Vade Takip ve Zil / Yaşlandırma gecikmişi | yok / 0 | 400 mahsup günüyle / 400 | 400 / 400 |
| ET-57 satıcı | satış 12.000, alış 1.200; yeni alış 12.000 mahsup. Vade Takip, Zil | yok | 1.200 "Ödenecek Borç" | 1.200 |
| ET-57 | Nakit Akışı: kesilen kısım | yeni faturanın vadesinde | mahsup gününde, bir kez | bir kez |
| 4-p1.11 | alış 360, tahsilat 100, ödeme 410; iade 140 (08.01.2027), ödeme 540; ikinci devir; 14.01.2028 borç 450: Vade Gecikme | 407 | 381 | 381 |

(*) Görev metni 409 yazıyor; program iptal edilmiş faturaya iadeyi her yerde 400 ile reddeder ("İptal edilmiş ya da taslak faturanın iadesi olmaz."). İlk satırdaki davranışla aynı kaldı, kod değiştirilmedi.

## 3. Değişen dosyalar
- `server/routes/invoices.mjs`: oturumda açık yılın faturası arşivden ikinci kez sunulmaz (ET-58); Kapatılacak Fatura ve Mahsup Et'te satırı yazılmamış açık eski belgeler (A24); mahsup adaylarının adı, günü ve tam tutarı (ET-47).
- `server/lib/devir/open-items.mjs`: `reopenedOf`, `openReopened` (0,00 TL kalem, seçimin kendi işleminde; ay kilitliyse gün = kilit + 1), `pastManualEntries`.
- `server/routes/accounts.mjs`, `cheques.mjs`: bağ satırı yazılmamış belgeye de kurulur; geri yüklemede kalem yeniden yazılır; taksitli fatura 409. Vade Takip ve Zil'e kesilen mahsup (ET-57).
- `server/lib/receivable-aging.mjs`: kesilen mahsup mahsup gününün hareketi (ET-57); geçmişteki alıştan iade açık tutarıyla (4-p1.11).
- `server/lib/devir/history.mjs`: ikinci devirde belge satırı geçmişe yazılır (S8); yeni yılda iadesi olan cari geçmişiyle okunur (4-p1.7).
- `server/lib/devir/renew.mjs`: 0,00 TL kalem devrin yazdığı sayılmaz; mahsuba giren Alacak / Borç Yaz silinir ya da küçülürse çakışma (S-YEN-1 = A). `server/routes/devir.mjs`: silinmiş iade oturumda aranmaz (ET-27).
- `server/lib/integrity.mjs`: hiç devir satırı olmayan devirli dosya da tanınır (bütün carileri netleşmiş şirket).
- Göç, yeni tablo, yeni paket yok. `obligation-queue.mjs` ve devir-sayi'nin dosyalarına dokunulmadı.

## 4. Beklentisi değişen testler
| Test | Eski | Yeni | Karar |
|---|---|---|---|
| devir-gecmis-255 P23 | satırı olmayan kalem seçilemez, liste [] | seçilir, [300,00] | S-KD3-3 = a, D1 adım 3 |
| devir-kta-is9-mahsup A | "Borç Yaz" | "Satış Faturası FIS2026…" | S-258-13 = A |
| devir-kta-is9-mahsup D | "Alacak Yaz" | "Alış Faturası …" | S-258-13 = A |
| kilit4b2-iade-mahsup-252, S-KS35-6 (2 sınama × 2 giriş) | takvim 250 + 150 (gecikmiş 550) | takvim 250 + 150 + kesilen 150 = 550 | S-258-14 = A (S96 = A) |

## 5. Dişler
- Eski kodda kırmızı (hepsi beklenen nedenle): iade-oturum-tek-satir 5 / 7 · devir-ikinci-yil-257 yeni hücre · devir-yeni-yil-iadesi 5 / 6 · devir-netlesmis-belge ilk 21 sınamanın 21'i (listede yok, aday yok, 200,00'ü aşamaz) · mahsup-kesilen-kisim 29 / 48 (kalan 19: kilitsiz ikiz ve kaldırılmış mahsup) · yaslandirma-ikinci-devir 2 / 6 (407 ≠ 381).
- Mutasyon: 14 elle; 13'ü yakalandı (12, 13 ve 14 ilk koşuda yaşadı, eksik hücreler eklendi). Yaşayan 1: Yaşlandırma'da kesilen kısmın `skip` denetimi (Vade Takip kalemi bakiyeden zaten düşülüyor; koruma).
- Rastgele ikiz (devirli ↔ 31.12 kilitli, iki yıl, her adım ve her sayı): tohum 21–32, 40'ar cari, 480 cari; 254 bağlı kayıt, 275 mahsup; ayrılan 0. Kalıcı testte tohum 21 ve 22, 30'ar cari: eski kodda 21 ve 20 cari ayrı, yenide 0 (BOZULAN 0).

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN
- Yeni testler UTC ve Europe/Istanbul'da yeşil: iade-oturum-tek-satir 7, devir-yeni-yil-iadesi 6, devir-netlesmis-belge 29, mahsup-kesilen-kisim 48, yaslandirma-ikinci-devir 6; devir-ikinci-yil-257 13.
- Komşular: 59 dosya / 804 sınama (UTC, ET-57'den önce) ve 124 dosya / 1.920 sınama (İstanbul, son kod; bütün mutabakat ve güvenilirlik testleri, ders 58 tarayıcıları dahil): atlanan 0; tek kırmızı dosya kilit4b2 (§4), güncel beklentiyle 18 / 18.
- Kâhinler: kahin-cari 246 senaryo, 43.055 denetim, 0 fark (412 bilinen sınır, 0 yapım aşaması); kahin-defter 187 denetim, 0 fark.
- Üç dosya türü: yeni devir, ikinci devir, v2.5.5 / v2.5.6 / v2.5.7 koduyla devredilmiş dosya (kalıcı test). Eski dosyada A24, ET-47, ET-57 ve 4-p1.7 güncellemeyle hemen çalışır, Devri Yenile gerekmez; Devri Yenile de sayıları değiştirmez. S8 geçmişe yazılan kaydı düzelttiği için bir sonraki devirde ya da Devri Yenile'de işler.
- "Sadece Bakiyeyi Aktar" (v2.5.7 ile devredilmiş): eski belge listede yoktur (bugünkü gibi), yeni işler ve Devri Yenile sorunsuz; teste bağlanmadı.
- Ekran 1366×768 ve 390×844: Kapatılacak Fatura, Mahsup Et, fatura kartı, cari kartı, Vade Takip, Bildirimler; görüntülere bakıldı, taşma yok.

DENENMEYEN
- Tam `npm test`, bütün e2e yığını, 100 binlik ölçüm, Windows (ana oturum / CI). Yetkisi kısıtlı kullanıcıda Nakit Akışı. Telefon uygulaması ekranı. WhatsApp hatırlatma tutarı (Gecikmiş'ten okunur, değişmedi).

BİLİNEN SINIRLAR
- Seçilen eski belge cari hareketlerinde 0,00 TL'lik satır olarak görünür (bakiye değişmez).
- Devri Yenile oturumunda, yeni yılda mahsup edilmiş eski FATURA iptal edilirse Bitir durmaz; mahsup düşer, yeni fatura yeniden açık görünür (devredilmemiş dosyadaki sayılar, Mutabakat yeşil).
- Silinmiş iadenin faturası iptal edilirken "iade-iptali" iletisi "iptal ettiğiniz" der; metin devir-sayi'nin dosyasında (iletiler.mjs), dokunulmadı.

## 7. Yeni bulgular (düzeltilmedi, sorulacak)
1. **Açık alıştan iade Mahsup Et'te aday oluyor (yalnız devirli dosya, eskiden beri).** Örnek: Aralık'ta tedarikçiden 500'lük mal, ödendi, 200'lük iade; devir; Ocak'ta 900'lük alış. Devredilmemiş dosyada Mahsup Et listesi boş; devirlide "Borç Yaz · 200" çıkar, mahsup yapılabilir. Bakiye (−700), Gecikmiş ve Açık Faturalar aynı kalır. A (ÖNERİ): listede çıkmasın, devirsizdeki gibi. B: "Alıştan İade" adıyla çıksın. C: uç nokta, böyle kalsın.
2. **Mahsuptan sonra fatura kartındaki ad eski.** Mahsup Et penceresi "Alış Faturası A-12 · 10.12.2026" gösteriyor; mahsuptan sonra "Bu Faturayı Kapatanlar"da "Mahsup · Alacak Yaz 01.01.2027 (Devir: A-12 (10.12.2026))" yazıyor. Sayı doğru. A (ÖNERİ): kartta da "Mahsup · Alış Faturası A-12". B: böyle kalsın. C: pencere de eski adına dönsün.

## 8. Kılavuz ve sürüm notu için ekranda değişen sözler
- Mahsup Et › Karşı Belge: geçen yılın faturası "Satış Faturası <no>" / "Alış Faturası <no>" ve belge günüyle; Alacak Yaz / Borç Yaz kendi günü ve mahsupları düşülmüş tam tutarıyla. Önceden "Alacak Yaz / Borç Yaz · 01.01.… · Devir: …".
- Kapatılacak Fatura: 31 Aralık'ta karşı belgeyle netleşmiş eski faturalar da listede ("Arşiv 2026 · FIS… · Kalan …").
- Vade Takip, Bildirimler, Takvim: yeni satır "Tahsil Edilecek Borç" / "Ödenecek Borç", açıklama "Mahsup Et" (mahsuba yazılan açıklama varsa o).
- Yeni pencere, düğme, sütun yok.
