GERİLEME / KARARA AYKIRI bulgu VAR (2.5.4'ün KENDİ devri) — TASLAK, inceleme sürüyor

## B1 — ORTA — devirden önce Borçta Kalsın ile kapatılmış taksit kartının şüpheli payı 'en eski borç' sayılıyor (iddia 1'e ve S-KD3-3 = a'ya aykırı)
En küçük gerileme (KG2; 2.5.4'ün kendi devri): 01.12 kart 100 (vade 12.12) · 02.12 şüpheli 100 · 05.12 ikinci kart 300 (vade 10.01) · 10.12 şüpheli 150 · 15.12 ikinci kart Borçta Kalsın ile kapatılır · devir ·
08.01 ilk kart 10.06'ya yeniden dağıtılır. 20.01'de Gecikmiş: ikiz 150 · 2.5.3 150 · t254-son4a 150 · YENİ 50. Bakiye 400 ve şüpheli 250 hepsinde aynı.
Düzeltmenin kapsamadığı eş (KAP1): 01.12 fatura 400 (vade 10.06) · 02.12 şüpheli 400 · 05.12 kart 300 (vade 10.01) · 10.12 şüpheli 150 · 15.12 kart kapatılır · devir → Gecikmiş ikiz 150 · 2.5.3 0 · son4a 0 · YENİ 0.
Neden: server/lib/obligation-queue.mjs markOwnDays — kapalı kartın payı taksitine konmaz (devirPlaces boş) → own "" → devirDay "" → sure yine true → devirHoldDay "" her kayıttan eski sayılır; ilk kayıt onu alır.
Betik: /root/destek-ortam/dk5-supheli/betik/kosucu.mjs + yon2.mjs.
SÜREN KOŞU: düzeltme önerisinin denenmesi, ikinci rastgele seri.
