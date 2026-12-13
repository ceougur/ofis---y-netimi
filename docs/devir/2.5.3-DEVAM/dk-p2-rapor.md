# DAR KONTROL P2 + P2b — RAPOR (TASLAK; ajan dk-p2)

Fark: `git diff t253-kucuk1..t253-p2b -- . ':!docs' ':!test/bagimsiz'` (t253-p2b = 5323a7d62). Betikler ve ham çıktılar: `docs/kanit/2026-12-13/dk-p2/`.
Eski kod kopyaları: /root/destek-ortam/dk-p2/eski (t253-kucuk1 = 72e090251), /root/destek-ortam/dk-p2/v252 (t253-taban = 2b3282a3a, 2.5.2'nin kodu).

SÜREN KOŞU: yok (kısa betikler ön planda).

## BULGULAR

### Y-1 (YÜKSEK) — 2.5.2 ile devredilmiş dosyada açılış artığı, önceki yılın MAHSUPSUZ ayının 191'i ile netleşiyor: S-P2-ESKI-B = A yarım uygulanıyor
- Madde: NE ARA (c); BAŞ MİMAR YORUMU (P2-a) komşusu. Dosya: `server/lib/vat-carry.mjs` `vatOpeningResidue` (açılışın yılına göre BÜTÜN dönem hücreleri `rest` toplamında netleşiyor — `for (const [year, cells] …) { let rest = Σ cells … }`), okuyucuları `server/routes/tax.mjs` figureTable (`opening`), `server/lib/devir/plan-reader.mjs` kdvMahsupsuzAylar.
- Veri (2.5.2'nin GERÇEK koduyla, API'den — `s2-uret-v252.mjs`, KOK = t253-taban): S-KDVB-1 yolu (Kasım 2026 satış 1.000 + 200 mahsup; Aralık satış 500 + 100, alış A1 300 + 60, Aralık mahsubu 40; Ocak satış 200 + 40; A1 iptal; Ocak mahsubu 2.5.2'de İ −60 / ödenecek 100; 2.5.2'nin kendi devri K 31.12.2026). KIP V1: ek olarak 05.12.2025 alış 50 + KDV 10, 2025'te HİÇ mahsup yok (kullanıcı KDV mahsubunu 2026'da kullanmaya başlamış — 2.5.2 devri bunu 'önceki yıl mahsupsuz ay' UYARISIYLA geçirir). KIP V2: aynı alış 400 + KDV 80. KIP V0: 2025 kaydı yok (denetim eşi).
- 2.5.2'nin açılışı (vat_openings): V0 [191 @ 2026-12 −60,00]; V1 [191 @ 2025-12 +10,00, 191 @ 2026-12 −60,00]; V2 [191 @ 2025-12 +80,00, 191 @ 2026-12 −60,00].
- Yeni kod (t253-p2b) ile açılış (`s2-ac.mjs`; Europe/Istanbul ve UTC AYNI — `s2-ac-cikti-istanbul.txt`, `s2-ac-cikti-utc.txt`):
  | Kip | Ocak 2027 listede | KDV Özeti Ocak Ödenecek | Geri Al → ön izleme İ / ödenecek | yeniden mahsup ödenecek | mizan 360 / 191 (sonra) |
  |---|---|---|---|---|---|
  | V0 | Etkin | 100,00 | −60 / 100 | 100 | −340 / 0 (DOĞRU — kararla aynı) |
  | V1 | **Mahsuptan Sonra Değişti** | **90,00** | −50 / 90 | **90** | −330 / 0 |
  | V2 | **Mahsuptan Sonra Değişti** | **40,00** | 0 / 40 | **40** | −280 / +20 |
  Eski kod t253-kucuk1: V0 ve V1'de Ocak 'Mahsuptan Sonra Değişti', yeniden mahsup 40 (2.5.2'nin bilinen sınırı — P2b'nin kapattığı yol). Yani GERİLEME DEĞİL; P2b'nin S-P2-ESKI-B = A düzeltmesi önceki yılda mahsupsuz İndirilecek KDV'si olan dosyada YARIM (V1: 10 TL eksik) ya da HİÇ (V2: 60 TL eksik — eskisiyle aynı) çalışıyor.
- Karar metni: S-P2-ESKI-B = A — "'Mahsuptan Sonra Değişti' görünmez; Geri Al + yeniden mahsupta açılıştaki dönem etiketli 191 artığı yine Ocak'a taşınır" (sayılar bugünkü gibi: Ocak 100). V1 / V2'de işaret GÖRÜNÜYOR ve yeniden mahsup 90 / 40 yazıyor; V1'de ayrıca 2025'in mahsupsuz İndirilecek KDV'si (10,00 — S-D4A8-2 = B'ye göre yeni yılda mahsup edilemeyen bilinen fark) Ocak 2027'nin mahsubunda sessizce düşülüyor (mizan 191 +10 → 0).
- Kök neden: açılış artığı yılın bütün dönem hücrelerinin NET toplamı olarak okunuyor; 2.5.2 devri önceki yılların mahsupsuz aylarının 191'ini de dönem etiketiyle açılışa yazdığı için (S-D4A8-2 = B) bu artı hücreler 2.5.2 artığını yiyor. Yorumdaki gerekçe (yıl içi S4 çiftlerinin birbirini götürmesi) yalnız K yılının hücreleri için doğru.
- En küçük düzeltme önerisi: netleştirmeyi yalnız açılışın yılından bir önceki yılın (K) dönem hücreleriyle sınırla (2.5.2'nin artığı K'nin Aralık'ı; S4 çiftleri de K içinde) — K−1 ve öncesinin hücreleri (mahsupsuz ay bilinen farkı) artığa katılmaz. Kabul: V0 / V1 / V2 üçünde Ocak Etkin, yeniden mahsup 100, V1'de mizan 191 +10 kalır.
- İKİNCİ DEVİR HAKSIZ DURUR (`s2b-ikinci-devir.mjs`, çıktı `s2b-cikti-istanbul.txt`; bugün 05.02.2028, K 31.12.2027, Ocak 2027 mahsubuna DOKUNULMADAN): V0 durdurur [] (doğru); V1 DURDURUR — kod kdv-mahsup-sonrasi-degisti, ayrinti ['2027-01'], neOldu AYNEN: "Ocak 2027 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: İndirilecek KDV -60,00 TL iken -50,00 TL oldu (10,00 TL arttı)." — Ocak'a hiçbir kayıt girilmedi (cümle yanlış; DEVİR NEDEN DURDU ölçüsünde 'ne oldu' gerçeği söylemiyor, eksi tutar '-60,00 TL' biçiminde); adımlar (Ocak Geri Al → yeniden mahsup) izlenirse ödenecek 90 (yukarıdaki tablo).
- Etki: kullanıcı program kendisi 'Mahsuptan Sonra Değişti' gösterdiği için Geri Al + yeniden mahsup yapar → mahsup fişi ve 360 V1'de 10 TL, V2'de 60 TL eksik (KDV beyanına giden tutar). Koşul: 2.5.2 ile devredilmiş + S-KDVB-1 yoluna düşmüş + önceki yılda mahsupsuz İndirilecek KDV'li ay. Sınıf YÜKSEK (mahsup fişine / 360'a giden tutar yanlış, işaret kullanıcıyı yanlış adıma götürüyor).
