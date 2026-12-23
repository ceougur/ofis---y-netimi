# DK3 — fatura ek farkı (t254-son3..t254-son4a) — TASLAK

HÜKÜM (taslak): GERİLEME / KARARA AYKIRI bulgu VAR

## B1 — YÜKSEK (kabul / ret farkı) — iddia (2)'ye aykırı: Düzenle'de bir çekin no'su AYNI faturadaki sonraki çekin no'suna çevrilince sessizce kabul ediliyor
Betik `/root/destek-ortam/dk3-fatura/betik/cek.mjs` (çıktılar cek-yeni / cek-eski / cek-s253.txt). Satış 1.000 TL, 2 çek: A100 300 TL + A200 250 TL (aynı banka). Düzenle → 1. satırın no'su A200 → Kaydet.
- 2.5.3: 409 cheque-duplicate · eski (son3): 409 cheque-duplicate · yeni (son4a): 200, iki çek de A200 (300 + 250 TL), soru / uyarı yok.
- Aynı sonuç: no + banka birlikte 2. satırınkine çevrilince (A4), çek → senet çevrilip aynı no'lu senedin yanına düşünce (A5), yeni satır eski satırdan önce gönderilirse (A7).
- 2. satır 1. satırın no'suna çevrilirse yeni kod da 409 verir: sonuç satır sırasına bağlı.
- Kök neden: `server/routes/cheques.mjs:1140`. Evrak sırayla yazılır; değişen 1. satır denetlenirken eski kardeşi geri alınmış, yenisi henüz yazılmamıştır; değişmeyen 2. satır ise artık hiç denetlenmez.
- En küçük düzeltme: değişen / yeni satırların denetimini bütün evrak yazıldıktan SONRA yapmak (`assertUnique(input, created.id)`); onaylanmış ve değişmeyen çift, yer değiştirme (A3) kabul kalır.

## Ara sonuç (sunucu yolları)
- (3) ve (4): cari.mjs (kaydedilmiş, taslak PUT / issue / Seçilenleri Kaydet, tekrarlayan, alış, gider, SMM, çekli, taksitli, ciro'lu, taslak iade; belge = liste = kart = PDF metni = PDF adı; Mutabakat temiz; bakiye / stok / numara eskiyle aynı) ve ebelge.mjs (sahte EDM: gönderilen alıcı = yeni cari; tür kilidi aynı) — bulgu yok.
- (1) sunucu: pasif.mjs — üç sürüm aynı. Ekran karşılaştırması sürüyor.
