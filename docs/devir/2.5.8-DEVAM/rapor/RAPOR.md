# 2.5.8 — RAPOR ajanı (D2-rapor)

## 1. Sonuç
ET-44, ET-10, a3 / a4 / a13, ET-35 ve ET-26 yapıldı (S-258-14, 15, 16 = A). Taban `d9b022c66`, dal `claude/ajan-258-rapor`. Göç yok, hiçbir defter / kapama / KDV hesabı değişmedi; yalnız raporların gösterdiği ve iki uyarı değişti. Bir yeni bulgu var (B1), düzeltilmedi, soruluyor.

## 2. Kabul tablosu
| Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|
| ET-44: 600'lük kart, 100 tahsilat, 150 Alacak Yaz | 600 / 100 / 350 (150 yok) | + Alacak Yaz ile Kapanan 150 | 600 = 100+150+350 |
| ET-44: Değersiz (900) · alış (1.200) · kilitli dönem iadesi (800) | 170 · 330 · 400 görünmüyor | kendi sütununda | 200+170+530 · 330+870 · 400+400 |
| ET-44: böyle kapanan kart yok | – | sütunlar eskisi gibi | aynı |
| ET-10: plan örneği | 12.200 | 12.720 | Gelir Tablosu gideri 12.320 + demirbaş ve iptal farkı 400 |
| ET-10: test dosyası, Ekim | yalnız fatura + gider ödemesi | 14.310,75 | Gelir Tablosu 11.310,75 + demirbaş 3.000 |
| a3: Büyük Defter 100, tahsilat satırı | Cari boş | "Ayşe Demir · No" | cari yazar, bakiye aynı |
| a4: 3 satış, 1 iptal | TOPLAM Satış 4 belge | 2 belge | 2; matrah aynı (300) |
| a13: Birleşik Rapor | "Toplam Cari Alacak / Borç" | "Toplam Alacak / Borç (Çek / Senet Dahil)" | sayı aynı |
| ET-35: Aralık'a 320 KDV'li alış, devir yenilendi | Bilanço nedeni boş | "Ocak 2027: Devreden KDV 1.120,00 TL iken 1.440,00 TL" | mahsup yenilenince neden kalkar (190 0, 360 1.560) |
| ET-26: Ekim mahsubu eski, Kasım seçildi | uyarı yok | "Ekim 2026 (mahsup fişi güncel değil — mahsubu geri alıp yeniden mahsup edin)." | uyarır, durdurmaz, sayı aynı |

Devredilmiş dosya / arşiv yılı: gider arşivde 110, yeni yılda 25 (ikisi de Gelir Tablosu'na eşit; kapanış ve açılış maddesi gider yazılmaz). Kart arşivde 600 = 100+150+350, yeni yılda 600 = 140+170+290.
Süre (2.001 cari, 24.003 cari kaydı, 4.001 Kasa satırı; ortak makinede yük ~6, ölçüm yalnız fikir verir): Gider Raporu 13 / 3 / 2 ms → 342 / 231 / 214 ms; Hesap Mizanı aynı koşuda 346 ms. Göze görünür yavaşlama yok.

## 3. Değişen dosyalar
- `server/routes/report-center.mjs`: Taksit Kartları sütunları; Gider Raporu'nun faturasız giderleri defterden (`otherExpenses`); KDV Özeti'nde iptal satırının belge sayısı eksi.
- `server/lib/account-ledger.mjs`, `server/routes/reports-defter.mjs`: Kasa / Banka satırında maddenin tek carisi. Maddede iki cari varsa boş kalır; cari süzgeci ona bakmaz.
- `server/routes/companies.mjs`: iki ad. `server/lib/financial-vat-facts.mjs`: ET-35. `server/routes/tax.mjs`: ET-26.
- Yeni testler: `test/gider-raporu-258`, `test/rapor-yazilari-258`, `test/kdv-mahsup-eskiyen-258`; `test/raporlar-224`'e ET-44 bölümü.

Plandan ayrılan üç yer: (1) sütun adı "İade ile Kapanan" değil **"İade / Değersiz ile Kapanan"**: Değersiz de aynı tutarda durur, Taksit Ekstresi PDF'i de bu adı kullanır. (2) ET-26 uyarısı, devredeni eskiyen ayı da (Devri Yenile sonrası) söyler; yalnız kendi KDV'si değişeni değil. (3) Demirbaş / iptal açıklaması rapor açıklamasında değil, yalnız böyle kayıt varken çıkan notta (ekranda açıklama kesiliyordu).

## 4. Beklentisi değişen testler
Karar S-258-14 = A: `raporlar-224` "gider-raporu" 2.000 → 2.050 ve `raporlar-210-banka` 2.100 → 2.150 (ikisinde de 50 TL'lik kırtasiye Kasa çıkışı artık raporda). Başka beklenti değişmedi.

## 5. Kırmızılar ve mutasyon
Taban kopyasında (`d9b022c66`), nedenleri okundu: ET-44 1/3 düştü (sütun yok) · gider-raporu 7/9 (faturasız gider satırları yok; devir hücresi dahil) · rapor-yazilari 5/6 (cari boş, belge 4, eski adlar) · kdv-mahsup-eskiyen 5/6 (neden / uyarı boş). Yeşil kalanlar davranışı koruyan hücreler.
Elle mutasyon: 19 / 19 yakalandı (gider 7, kart 2, yazı 2, ET-35 4, ET-26 4). Rastgele dizi koşulmadı (para çekirdeğine dokunulmadı).

## 6. Denenen / denenmeyen / bilinen sınırlar
DENENEN: 88 test dosyası, ayrı ayrı, TZ=UTC: hepsi geçti (çıkış 0, atlanan 0). İçinde planın listesi, bütün `kdv-ozeti-*`, KDV'li devir testleri, `mali-tablo-*`, bütün `test/*-258` ve kaynak tarayıcılar var. TZ=Europe/Istanbul: üç yeni test ve raporlar-224 geçti. Ekran senaryoları: 220 (25/25), mali-tablo-255 (85/85), kdv-zincir-251 (12/12), ktb-sirayla-mahsup-252 (19/19). Boş dönem, tek kayıt, tek gün, Tüm Zamanlar, ileri tarihli hareket, yetkisiz kullanıcı (403), devredilmiş dosya ve arşiv yılı denendi.
Ekran görüntüsüne bakıldı (1366×768 ve 390×844; sayfa hatası 0): Gider Raporu, Taksit Kartları, Büyük Defter, KDV Özeti, KDV Mahsup Fişi, Bilanço (ET-35 cümlesi). Birleşik Rapor'un yalnız PDF'ine bakıldı.
DENENMEYEN: tam `npm test`, bütün e2e, Windows, 100 binlik ölçüm (yasak / ana oturumda); Yönetim › Birleşik Rapor penceresi ekranda (yalnız sunucu yanıtı, PDF ve Excel); "Kapatılan Taksit Kartı" gideri (yalnız eski kural kartında doğar, hücresi yok).
BİLİNEN SINIRLAR:
- Fazla tahsilatlı kartta (500'lük kart, 650 ödenen) satır eşitliği tutmaz; önceden de böyleydi.
- Stoktan iade kartın Toplam'ını küçültür, ayrı sütuna düşmez (700 → 490).
- Başka ayda iptal edilen gider faturasını Gider Raporu hiç göstermez, Gelir Tablosu iptal gününde ters yazar; not bunu söyler.
- KDV Mahsup Fişi penceresinde ay kutusu alttaki cümleye, düğmeler alttaki açıklamaya değiyor (`client/assets/hof-tax.js`; bu pakette ekran dosyasına dokunulmadı). Görünüm; ekran ajanına.

## 7. Yeni bulgu
**B1 — Eskiyen Ocak mahsubu düzeltilmeden ikinci yıl devri yapılınca program susuyor.** Örnek (koşuldu): 2026 devredildi, Ocak 2027 KDV mahsubu yapıldı. Sonra Aralık 2026'nın 320 TL KDV'li alışı iptal edilip devir yenilendi. Ocak mahsubu yenilenmeden 31.12.2027 devri yapıldı: devir geçti, bu konuda hiçbir şey yazmadı. 2028 açılışı Devreden KDV −320, Ödenecek 1.880; doğrusu 0 ve 2.200. Ters yönde (320'lik alış eklenince) +320 ve 1.880; doğrusu 0 ve 1.560. 2028 Bilanço'sunda neden de yazmaz.
Neden: devir ön denetimi (`server/lib/devir/preflight.mjs`, `kdvMahsupSonrasiAylar`) yalnız ayın kendi KDV'sinin değişip değişmediğine bakıyor, geçen yıldan devredenin değiştiğine bakmıyor.
Soru: Ocak mahsubu eski devredenle duruyorken yıl devri istenirse ne olsun?
- **A (öneri):** devir dursun; ayı, eski ve yeni devreden tutarını ve "mahsubu geri alıp yeniden mahsup edin"i yazsın. Kendi KDV'si değişen ayda bugün de böyle davranılıyor.
- B: yalnız uyarsın, kullanıcı isterse devretsin.
- C: uç nokta, böyle kalsın (bilinen sınır yazılır).

## 8. Kılavuz ve sürüm notu için değişen sözler
- Kılavuz HTML:409 artık YANLIŞ: "Faturasız öbür giderler (…) yalnız Gelir Tablosu'ndadır." Öneri: "Gider Raporu (Türüne Göre) gider faturalarını, Gider Ödemesi'ni ve faturasız giderleri (Kasa çıkışı, banka masrafı, Diğer Gider, Alacak Yaz) türüne göre gösterir."
- HTML:410'a eklenebilir: "Alacak Yaz, iade ya da alışla kapanan tutar kendi sütununda yazar."
- HTML:381'e eklenebilir: "Önceki bir ayın mahsubu eskidiyse pencere o ayı yazar; önce onu geri alıp yeniden mahsup edin."
- Ekranda yeni sözler: Taksit Kartları'nda "İade / Değersiz ile Kapanan", "Alacak Yaz ile Kapanan", "Alış ile Kapanan"; Gider Raporu'nda "Kasa Çıkışı", "Banka ile Ödeme", "Kredi Kartı ile Ödeme", "Diğer Gider", "Alacak Yaz", "Değersiz Alacak", "Banka Masrafları", "POS ve Ödeme Kuruluşu Komisyonları"…; Birleşik Rapor'da "Toplam Alacak / Borç (Çek / Senet Dahil)".
- Sürüm notu: "Gider Raporu bütün giderleri gösterir; Taksit Kartları'nda tahsilat dışında kapanan tutar ayrı sütunda."
