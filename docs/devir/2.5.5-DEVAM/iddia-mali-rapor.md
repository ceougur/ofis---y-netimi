# İddia sınaması — mali (8499a3f30)

Sonuç: 56 iddia; 49 DOGRU, 1 YANLIS, 3 YANILTICI, 3 DENENMEDI. Bulgu 5 (ORTA 2, DUSUK 3); para, KDV, defter ya da devir sayısı bozan bulgu yok.
Betik ve çıktılar: `/root/destek-ortam/iddia-255/mali/betik/{b1–b10,e1–e5}.mjs`, `../{b,e}*.txt`, ekranlar `../ekran/`. Satır numaraları docs/2.5.5-DEGISIKLIKLER.md'nindir.

| Satır | İddia | Hüküm (kanıt) |
|---|---|---|
| 36 | Neden kutusu: Diğer / İndirim / İskonto; indirim 700 → 611 700 | DOGRU (e1, b2) |
| 37–38 | Değersiz Alacak Var penceresi, Yine de Kaydet / Vazgeç; bakiye tam 0'da sormaz | DOGRU (e1, b2) |
| 39–41 | Kutu işaretsiz gelir; 10.080'de pay 1.680: 659 B 8.400, 191 B 1.680, 128 A 10.080; KDV Özeti'nde ayrı satır; faturasız ve KDV'siz alacakta kapalı, nedeni yazar | DOGRU (b1, b2, e1) |
| 42 | Borç Yaz / Alacak Yaz formlarının yazısı | DOGRU (e1) |
| 43 | Çek / Senet'e tarih ve açıklama geçer (Tahsilat ve Ödeme) | DOGRU (e1) |
| 44 | Devredilmiş yılda faturası olan kart "faturası yok" demez | YANLIS (e2) — Bulgu 1 |
| 45 | Tablodaki Kayıt tıklanınca tabloda açılır (cari, taksit) | DOGRU (e3, e4) |
| 49–50 | Mali Tablolar'ın yeri, önceki dönem, ekran = PDF = Excel, Durum nedenleri | DOGRU (e1, e2) |
| 51–52 | Büyük Defter, tek cari, Yevmiye Hesap süzgeci | DOGRU (b4, e1) |
| 53–54 | Kayda Git yedi hedef; hesap satırında Büyük Defter düğmesi | DOGRU (e1, e2). Not: çekin alındı / verildi satırı cariyi, tahsil satırı evrakı açar; 621, 153, 159 satırlarında düğme yok |
| 55 | "Kayıtlar değişti", Ön İzle ile yenilenir | DOGRU (e1) |
| 56 | Defter Türü bir kez sorulur | DOGRU (e1) |
| 57 | Alınan / verilen ve giriş / çıkış ayrı TOPLAM | DOGRU (e1) |
| 183 | Aynı caride iki bozuk Değersiz satırı: silme 409 | DOGRU (b4) |
| 194–195 | Peşin fatura sonraki ay iptal: 31.10'da 120 = 1.200, iptal günü 0; Satış Faturaları 0, Gelir Tablosu 1.000 | DOGRU (b2) |
| 196 | İade iptali: aradaki gün 128 6.000 → 12.000 | DOGRU (b2) |
| 197 | Amortisman, reeskont, vergi karşılığı yok | DOGRU (dipnot, e1) |
| 198 | Büyük Defter 600 Devreden 4.000 = Mizan | DOGRU (b3, b4) |
| 202–203 | Kilitliyken normal, kilitsizken sıradaki borç | YANILTICI (b4, b5) — Bulgu 3 |
| 204–205 | Devir durur; kilit 31 Aralık'a alınınca biter | DOGRU (b5); programın iletisi: Bulgu 4 |
| 206–207 | Üç sırada Mutabakat uyarır, ne yapılacağını yazar | YANILTICI (b7–b10) — Bulgu 2 |
| 208 | Çek kilitten sonra kalanın üstüne çıkarılabilir | YANILTICI (b4, b5) — Bulgu 5 |
| 209 | Gece yarısı: pencere 05.11, kayıt 06.11, kartta 06.11 | DOGRU (e5, TZ=Europe/Istanbul) |
| 210 | Karttaki faturada pay yok | DOGRU (b3) |
| 211–212 | İade / düzeltmede pay küçülmez, uyarı yok; sil–gir–yaz yolu doğru (479,86 → 50,00); iki yıla bölme | DOGRU (b2, b3; dört örnekte fark 0) |
| 213 | Çok kayıt, devirden sonra pay yok, nedeni yazar (2.5.4 ile devredilmişte de) | DOGRU (b7) |
| 227 | Ödeme günü şüpheliye alma 600 → 200; ertesi gün 600 | DOGRU (b3) |
| 228 | Geçen yılın Değersiz'i Tahsil Edilen'de | DOGRU (b8) |
| 229 | Devirden sonra iade kabul, 1.680 ikinci kez | DOGRU (b7) |
| 239–240 | Sonradan tahsilde KDV düzeltmesi yazılmaz | DOGRU (e3) |
| 242 | Türsüz gider ve Diğer nedenli Alacak Yaz → genel yönetim | DOGRU (b2, e1) |
| 243 | Aralık faturasının Ocak iptali 31.12'ye | DOGRU (b4) |
| 244 | Defter Türü başlığı ve uyarıyı belirler | DOGRU (e2) |

## Bulgular
1. ORTA · satır 44 · Devirden sonra faturası ödenmiş, taksitli satılmış ya da tamamı şüphelide olan caride kart hâlâ "Bu carinin faturası yok." yazıyor (client/assets/hof-accounts.js:647 yalnız `devir-…-kalem-inv:` satırına bakar). 2.5.4 ile devredilmiş dosyada da aynı.
2. ORTA · satır 206–207 · Şüpheliden Çıkar'dan önceki tarihe tahsilat 409: "kayıt defterler arasında sapma oluşturacaktı … yöneticinize bildirin". İki şart yeter; ne yapılacağı yazmıyor. 2.5.4'te de aynı.
3. DUSUK · satır 202–203 · İadesiz faturada kilitsizken de fazlası normal borçtan düşer (şüpheli 600); cümle yalnız iadeli faturada doğru (kilitli 500, kilitsiz 300).
4. DUSUK · satır 204–205 · Devir durunca program "yeniden denense de aynı yerde durur" diyor; belgedeki yol işliyor.
5. DUSUK · satır 208 · İadesiz faturada çek de 409 alıyor; yalnız iadeli faturada büyütülüyor (2.5.4 orada da reddediyordu).

## Denenmeyenler
- Satır 54–55 ve 197: büyük dosyada bekleme / "bir dakika" (hacim ölçümü yapılmadı).
- Satır 241: Kira ve Maaş'ta stopaj / bordro.
- Satır 206–207'nin Mutabakat uyarısı: üç sıra 30'dan çok düzende denendi, uyarı ÜRETİLEMEDİ.
