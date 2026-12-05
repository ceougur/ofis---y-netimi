# KİLİT TUR 4b-3 — rapor (taslak; adım adım)

SÜREN KOŞU: yok

## 1. BM 1 — devirli dosyada Mahsup Et (S-K4B2-4 = A) — YAPILDI
- Kod: server/lib/obligation-queue.mjs (Mahsup Et 0. adımı: devir kalemi / arşivdeki karşı belge için tek taraflı kural; `offsetShares` sayılmayan alanı), server/lib/devir/plan-reader.mjs
  (offsetReservations: pay ≤K belgenin KENDİ kapanışından). Fikstür test/fixtures/devir-d3-esdeger.mjs: devrin yazdığı kalem kimliği + mahsup bağları apply.mjs 9. adımı gibi.
- devir-d3-bag / tarih / mahsup: 19/19 UTC, 19/19 İstanbul (docs/kanit/2026-12-05/kilit4b3-devir3-utc.*, -ist.*).
- Değişen elle beklentiler (hepsi BM-SORU-15 (4) / S-K3-1 = A / S-KS35-6 = A / S-K4B2-1 = A — kullanıcı kararı; ders 40):
  - devir-d3-mahsup: M1 01.01 400 → 250 (29.01 = 400, 01.02 = 550 aynı); açık kalemler M1 / M3 / M5 / M7 (≤K alış / Alacak Yaz K'de satışı netlemiş kalır — ayrılmaz);
    ayırım listesi M1 / M3 / M5 ×2 / M7 düştü; bu mahsupların ≤K bağı arşiv başvurusu. M2 / M6 / M9 / M10 / 002 AYNI.
  - devir-d3-bag: B2 FB4 bağı açık kalem → arşiv başvurusu; B2 açık kalemi FB5 250 (önce FB4 −150 + FB5 400); S-T2-1 örneği 01.01 400 → 250, 01.02 550 aynı.
  - devir-d3-tarih (a): program 17.01 400 → 250 (kesilen 150 vadesi 17.01 — o gün gecikmiş değil), ayırım hiç yok, geriye dönük 400 ×4 → 250 · 250 · 250 · 400 · 550.
    (b): Kasım satışı K'de kapanmış → ayırım yok, K satırı yok (önce 150 ayırım + iki seçenekte satırlar); bakiye −150 ve devirli = devirsiz AYNI.
