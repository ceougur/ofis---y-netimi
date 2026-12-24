# dk-devir-2 — rapor (taslak; SÜREN KOŞU: c-yeni, ab-yeni)
## E — tek caride iki bozuk Değersiz satırı: yazılan yol çalışmıyor (yeni kod a3a095fce, betik /root/destek-ortam/dk-devir-2/b/e.mjs)
- Yazı: "Ali Can: 25.10.2026 tarihli 600,00 TL …; Ali Can: 26.10.2026 tarihli 700,00 TL … Ne yapmalı: önce bu satırı silin".
- 600'ü sil → 409 "önce o 26.10.2026 tarihli 700,00 TL satırını silin"; 700'ü sil → 409 "önce o 25.10.2026 tarihli 600,00 TL satırını silin". Program yeniden açılınca da 409. Aynı / ayrı şüpheli kayıtta aynı.
- Önceki koddaki yazı ve ret: koşulacak (eski kopya).
## C — geçen yılın kârı (betik b/c.mjs, çıktı b/c-yeni.log, çıkış 0); C1, C2, C3 (zarar, ters, alacak), K3 (2027 zararı) hücreleri TUTTU
- **ORTA C-1 (K2borc519):** 2026 kârı 100.000 devredildi; 2027'de 519'un 5.000 BORÇ bakiyesi Açılış Eşleştirme ile 590'a (590 B 5.000 / 519 A 5.000; ekranın önerdiği taraf Borç) yazıldı; 2027 kârı 80.000; ikinci devir.
  Yeni: 570.2026 95.000, 590 80.000. S-DKDV-1 = B ("590'a yazılan tutar YILIN kârının parçası") ile beklenen: 570.2026 100.000, 590 75.000. Aynı fişin ALACAK eşi (C3alacak) yıla yazılıyor (85.000): iki yön iki ayrı kural.
- **ORTA C-2 (K1ikiFis):** aynı yılda 590 A 2.000 / 519 ve 590 B 100.000 / 570 A 103.000: yeni 570.2026 2.000 + 590 80.000; beklenen 590 82.000, aktarım yok. Neden: financial-statements.mjs priorResultsOf fişleri yıl içinde NETLEYEREK okuyor.
- Önceki kodun aynı hücreleri: c-eski koşusu sırada.
