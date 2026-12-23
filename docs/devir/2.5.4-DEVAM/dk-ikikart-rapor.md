GERİLEME VAR (taslak — koşular sürüyor)

# Dar kontrol: 2.5.4 `ikikart` (t254-birlesik4..t254-ikikart)
## BULGU 1 — ORTA (gerileme): ödeme kartların HEPSİNDEN SONRA alınmışsa, devirden sonra kart kapatılınca / taksitleri yeniden dağıtılınca kartların kalanı artık devirsizden farklı
Karar (AYNEN): "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR". Neden: devirsiz dosya K öncesi ödemeyi kartların BUGÜNKÜ vadeleriyle yeniden dağıtır; yeni kod K günündeki dağılımı
(devirShare) dondurur (server/lib/obligation-queue.mjs:295-308). Eski kod "en geç vadeden geriye" kuralını bugünkü vadelere uyguladığı için bu sınıfta doğruydu.
Yeniden üretim (R1): 01.12 satış 900 (3 × 300; 01.02, 01.03, 01.04) → 10.12 satış 600 (2 × 300; 15.01, 15.02) → 25.12 bağsız tahsilat 600 → 05.01 devir → 10.01 ilk kart Kapat (Borçta Kalsın).
20.01: devirsiz ve ESKİ kod A 300 / B 600, WhatsApp gecikmiş 1 / 300; YENİ kod A 600 / B 300, WhatsApp gecikmiş 0 / 0. R2 (10.01 yerine B yeniden dağıtılır, ilk vade 05.03): siz = eski A 300 / B 600; yeni A 600 / B 300.
Tarama: PROFIL=temiz tohum 31, 110 müşteride 2 (77, 82) — bütün alanlar eskide eşit; 82'de Gecikmiş 0 → 295,78.
SÜREN KOŞU: sup 21, degis 41, Devri Yenile / Geri Al / ikinci yıl / v2.5.3
