# KİLİT TUR 4b-1 — ana oturum ekran yürüyüşü (03.12.2026 ~17:15 UTC)
Kaynak: ekran-yeni-U/01–07 (senaryo-kilit4b1-252, yeni kod t252-k4b1-uc, 2.5.1 verisi). Yedi görüntünün yedisine BAKILDI.
- 01 S5 kart (kilit 31.03.2026, iki fiş): Kilidi Kaldır pasif, nedeni görünür; "en erken 31.12.2025"; adımlar (1) 31.12.2025 Kilitle (2) 2026-000001 Ters Kaydet (3) 31.10.2025 Kilitle (4) 2025-000001 Ters Kaydet (5) Kilidi Kaldır — sıra mantıklı (ters kayıt fiş tarihine yazılır, fiş açık dönemde olmalı).
- 02 Kural Farkı ipucu: her fişte kendi önkoşulu; 2025-000001 için "önce daha geç günü düzelten 2026-000001" — tutarlı; Ters Kaydet pasif + neden yazılı.
- 03 adım 1 sonrası (kilit 31.12.2025): kart adımları bir azaldı, "şimdiki gününden (31.12.2025) daha geriye alınamaz" — tutarlı. Görüntüde yapışkan üst çubuk kartın başlığının üstüne binmiş: tam sayfa ekran görüntüsünün yapay sonucu (kaydırılmış sayfa), ürün hatası değil.
- 04 adım 2 sonrası: yalnız 2025-000001 kaldı, ipucu "önce 31.10.2025 Kilitle" — tutarlı.
- 05 S6 (2.5.1 verisi, kilit 15.10.2025 fiş günlerinin altında): dönem şimdiki kilitten hesaplanıyor (S-DKK4A-1 = A), ileri adım YOK; adımlar iki Ters Kaydet + Kilidi Kaldır — fişler açık dönemde olduğu için doğru.
- 06 S6 30.09.2025 ret: ileti + "Kopyala"; aynı adımlar, son adım "30.09.2025 Kilitle" — tutarlı.
- 07 adımlar sonrası: üç bildirim (iki ters kayıt + kilit), Kural Farkı Düzeltme yeni fiş önerisi 500 B 13.000 / 602 B 2.000 / 519 A 15.000 = farkı doğuran üç kaydın toplamı (10.000 + 3.000 + 2.000), toplam dengede; Fişi Kaydet pasif + "Kaydetmek için onay kutusunu işaretleyin."
- Tarih kutusu aa/gg/yyyy görünüyor: başsız tarayıcının en-US dili (test ortamı — ders 14); Türkçe Windows'ta gg.aa.yyyy.
SONUÇ: mantık boşluğu / tutarsız sayı / İngilizce ileti GÖRÜLMEDİ. Görünüm: uyarı rengi ve düğme stilleri komşularla aynı (ders 57).
