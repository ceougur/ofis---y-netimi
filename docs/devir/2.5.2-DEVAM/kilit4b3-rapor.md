# KİLİT TUR 4b-3 — rapor (taslak; adım adım)

SÜREN KOŞU: yok (sıradaki: W8 hücresi + mutasyon)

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

## 2. BM 2 — kilitten sonraki iade kilitli faturanın kartını küçültmez (S-KS35-2 = A + S-K4B2-3 = A) — YAPILDI (bd3368d)
- Kod: server/routes/invoices.mjs — iade belgesine `lockAwareReturn` işareti (payment_json; şema değişmez); ownTarget kilit kuralına giren iadenin
  kapattığını açığa geri ekler; retarget işaretli + kilitli iade için kapsayan kartı küçültmez. 2.5.1'in yazdığı iade (işaretsiz) olduğu gibi.
- Testler: test/kilit4b3-iade-kart-252.test.mjs (9 hücre; 2.5.1 fark bloğu), test/kilit4b3-devir-mahsup-252.test.mjs (5 hücre; S-K4B2-1 / -2 / -4, ikinci veri KISMI, satış yönü).

## 3. Kabul A — taban kırmızısı / yeni yeşili (iki saat dilimi)
- Taban (t252-k4b3-taban, ayrı kopya /dev/shm/kilit4b3-eski; yalnız yeni test dosyaları + güncel devir-d3 testleri + yeni fikstür — ders 51):
  UTC 16/33 (17 başarısız), İstanbul 16/33 (17 başarısız) — docs/kanit/2026-12-05/kilit4b3-taban-utc.*, -ist.*.
  Nedenler (günlükten okundu): devir-d3-bag / -mahsup / -tarih: devirli 01.01 400 ≠ 250, açık kalemde ≤K alış payı ayrılıyor, ayırım listesinde M1 / M3 / M5 / M7 var,
  bağ açık kaleme gidiyor (arşiv başvurusu değil), tarih (b) K satırı + 150 ayırım; kilit4b3-devir-mahsup: S-K4B2-4 01.01 400, KISMI ayırım 10000 ≠ 5000 ayrı kalem,
  satış yönü fatura durumu MHA / MHF3 1.000.000 açık; kilit4b3-iade-kart: tabanda kilitli iade kartı 900 → 600'e küçültüyor (taksit 300 · 300; bakiye 300 her ikisinde aynı), tahsilat düzenlemesinde de 600,
  iade Düzenle (1 → 2) kartı 300'e (tek taksit) indiriyor.
  Tabanda YEŞİL kalanlar (beklenen): kilitten önce / kilit gününde iade, kilit kaldırılınca, 2.5.1 fark bloğu, S-K4B2-1 550, S-K4B2-2.
- Yeni (bd3368d): UTC 14/14, İstanbul 14/14 — docs/kanit/2026-12-05/kilit4b3-yeni-utc.*, -ist.*.
