# 2.5.5 — İddia sınaması: "oteki" (ara kayıt, 25.12.2026)

Kapsam: `docs/2.5.5-DEGISIKLIKLER.md` §6, §9, BİLİNEN SINIRLAR 230 ve 232–236; `CHANGELOG.md` 2.5.5. Program 8499a3f30. SÜREN KOŞU: a5 (API), b2 (ekran).

| No | İddia | Hüküm | Kanıt |
|---|---|---|---|
| 6.1 | Çek no / banka / vade düzeltilince ekstre, taksit kartı, fatura ödemesi yenilenir; elle yazılan açıklama değişmez | DOGRU | 3 çek (karta, faturaya bağlı, faturayla), ciro, karşılıksız, tahsil, devir sonrası |
| 6.3 | 500 + 77,25 → bankadan 577,25 | DOGRU | Ziraat 10.000 → 9.422,75; kredi 6.000 → 5.500; 780 = 77,25; Ocak faizi 60 → 560 çıktı |
| 6.4 | POS geçişinin komisyonu ayrıca çıkış sayılmaz | DOGRU | 1.000 POS, %2: transfer girişi 980, çıkış 0 |
| 9.1 | Görüşme Notu: iki / üç kişi, yavaş ağ, kesinti | DOGRU | 1,5 / 1,8 sn gecikmeyle aynı anda basış; üç yazı da kaldı |
| 9.1b | "Vazgeçerseniz yazınız … kutuda durur" (penceredeki cümle) | YANILTICI | yanıt gelmeden başka kayda geçilirse yazı kaybolur |
| 9.2 | Stoktan Satış: ad + Tab ürünü bağlar | YANILTICI | adı 25'ten çok üründe geçen ürün bağlanmaz (B-1); 1,5 ve 4 sn gecikmede doğru |
| 230 | Planlı kredi faizi Vade Takip / takvimde yok, yalnız anapara | DOGRU | 500 |
| 231 | Düzenlenen faturada satıcı bilgisi yenilenir | DOGRU | düzenlenen yeni ünvan, düzenlenmeyen eski |
| 233b | Başka bilgisayarda yazılan not kart yeniden açılınca görünür | DOGRU | ekran |
| 235–236 | Düzelen beş sınır (aynı gün iki fatura, iade açıklaması, devirden sonra değişen kart, karttan önce alınan para, eski Kayıt Tarihi) | DOGRU | v2.5.4 ile yan yana: [500,0] ↔ [0,500]; 100 ↔ 200; 50 ↔ 200 |
