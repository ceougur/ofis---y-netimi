# İddia sınaması — mali (8499a3f30)

Durum: ARA KAYIT. Betikler `/root/destek-ortam/iddia-255/mali/betik/b1–b9.mjs`, çıktılar `../b*.txt`. SÜREN KOŞU: ekran betiği.

| Satır | İddia | Hüküm |
|---|---|---|
| 36 | Alacak Yaz İndirim → Gelir Tablosu satış indirimi (700 → 611 700) | DOGRU |
| 37–38 | Alacaklı duruma getiren Alacak Yaz sorulur; tam sınırda (bakiye 0) sorulmaz | DOGRU |
| 39–41 | 10.080 / 1.680: 659 B 8.400, 191 B 1.680, 128 A 10.080; KDV Özeti'nde ayrı satır; faturasız / KDV'siz alacakta kapalı ve nedeni | DOGRU |
| 183 | Aynı caride iki bozuk Değersiz satırı: silme 409 | DOGRU |
| 194–195 | Peşin fatura sonraki ay iptal: 31.10 mizanı 120 = 1.200, iptal günü 0 | DOGRU |
| 196 | Satıştan iade iptali: aradaki gün 128 6.000 → 12.000 | DOGRU |
| 198 | Büyük Defter 600 Devreden 4.000 = Mizan | DOGRU |
| 202–203 | Kilitli: normal borç; kilitsiz: sıradaki borç | YANILTICI (yalnız iadeli faturada; iadesizde kilitsizken de normal borçtan) |
| 204–205 | Devir durur; 31 Aralık'a alınca biter | DOGRU; programın kendi yazısı "yeniden denense de aynı yerde durur" diyor |
| 206–208 | Üç sırada Mutabakat uyarır | Üretilemedi; "Şüpheliden Çıkar + geriye tarihli tahsilat" UYARMIYOR, kaydı reddediyor |
| 209 | Çek kilitten sonra büyütülür | DOGRU (iadeli faturada; iadesizde reddediyor) |
| 210 | Karttaki fatura: pay yok, nedeni yazar | DOGRU |
| 211–212 | KDV'si düşen fatura / yüksek oranlı iade: pay küçülmez, uyarı yok; sil–gir–yaz yolu doğru payı verir | DOGRU |
| 212 | İki yıla bölme en çok 1 kuruş | DOGRU (4 örnekte fark 0) |
| 213 | Çok kayıt, devirden sonra pay yok, nedeni yazar (2.5.4 devirlisinde de) | DOGRU |
| 227 | Ödeme günü şüpheliye alma: 600 → 200; ertesi gün 600 | DOGRU |
| 228 | Devirden sonra geçen yılın Değersiz'i Tahsil Edilen'de | DOGRU |
| 229 | Devirden sonra iade kabul, KDV ikinci kez 1.680 | DOGRU |
| 243 | Aralık faturasının Ocak iptali 31.12'ye | DOGRU |
