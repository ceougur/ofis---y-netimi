# UD #4586 mutabakat kırmızısı — yerel yeniden üretim (11.12.2026, ana oturum)

- Son aday 93bd20bb3 (kod 1289379b6). GitHub iş günlükleri: is-149769497786.log (tohum 4), is-149769497893.log (tohum 5),
  is-149769497958.log (tohum 6), is-149769497746.log (tohum 7) — `gh api repos/ceougur/ofis---y-netimi/actions/jobs/<iş>/logs`.
- kos-iz.mjs: test/mutabakat/kos.mjs ile AYNI çağrı (bankPickLegacy, motorNow, her işlemde doğrulama, eşzamanlı 60, POS açık),
  yalnız veri klasörü koşudan sonra saklanır. Kullanım (aday ağacında, TZ=UTC, HUKUK_LICENSE_URL=http://127.0.0.1:9):
  `node kos-iz.mjs <kod ağacı> <tohum> 5000 <veri klasörü>`.
- incele.mjs: saklanan veri tabanını yalnız okur (kilit ayarı + izi, asıl fatura, bağlı iadeler — işaret / kesimler, kart).
- t5-yerel.out: tohum 5 yerelde AYNI uyuşmazlık (işlem 3010, FIS2026000000082, program 758,07 · model 1.888,39; kilit 17.09).
- t5-incele.txt: iade IAD5-18 işaretli (lockAwareReturn true), geri ödemeli (79,29 nakit + 523,68 banka), kart 1.888,39 → 758,07
  kesilmiş (plan.trimmed, ownCutItems) — kalan borç ve vadeler kuralla aynı, kartın toplamı ve taksit satırları farklı.
- iz-yama.diff: ayrı kopyaya (ana-yk/ud-iz) eklenen geçici iz satırları (UD_IZ=1) — programa GİRMEZ.
- t4-yerel.out / t6-yerel.out: tohum 4 (işlem 3983, FIS2026000000028) ve tohum 6 (işlem 4286, FIS2026000000197) yerelde GitHub ile BİREBİR.
- t4-incele.txt / t6-incele.txt: iadeler işaretli (lockAwareReturn true); tohum 4 tam tutarlı iade (1.144,17, kendi POS geri ödemesi 51,79) tamamen
  ödenmiş faturaya → kart 572,51 → 52,64; tohum 6 iade alacağı 8.220,78, kendi nakit geri ödemesi 3.902,94, faturanın açığı 1.265 → kart 8.297 → 7.032.
- t5-izli.out: tohum 5 izli kopyada (UD_IZ=1) — işlem 3010'un iadesinde retarget: lockAware true, keptReturn true, önce açık 1.888,39,
  sonra açık 0 ve FAZLA (excess) 1.130,32; ownTarget: open 0 + keptAmount 1.888,39 − excess 1.130,32 = 758,07 → kart 758,07'ye kesildi.
- KÖK NEDEN (11.12 ~06:30 UTC): server/routes/invoices.mjs ownTarget = max(0, açık + lockKeptAmount − excess (+ eski kapama iadeleri)).
  lockKeptAmount kilitten sonra yazılmış işaretli iadenin YALNIZ asıl faturayı kapatan kısmını geri ekler; iadenin (kendi geri ödemesinden
  sonra) faturanın açığını AŞAN kısmı (K1: artanı en eski borca) asıl faturanın 'excess' değerine girer ve hedeften DÜŞÜLÜR → kart küçülür.
  Kilit testleri (kilit4b3 / kilit4b4) yalnız geri ödemesiz ve açığın içinde kalan iadeyi deniyor (excess 0) — kapsam açığı.
- surum-karsilastir.mjs + sk-UTC.out / sk-Europe-Istanbul.out (11.12 06:34 UTC): 2.5.1'in GERÇEK kodu (etiket v2.5.1, surumler.mjs bootVersion) ↔ son aday,
  kilit 4b-3 kurgusu (F 01.12.2026 900 = 3 × 300; kilit 31.12; iade 10.01.2027; bugün 15.01.2027), iki TZ aynı:
  B  (açık 600, iade 900, başka borç yok): 2.5.1 kart 300, fatura açığı 0 · 2.5.2 kart 600, fatura açığı 0 · kural: kart 900, açık 0.
  B2 (aynı + 01.11'de 1.000'lik eski açık borç): 2.5.1 kart 300, fatura açığı 0, eski borç 700, gecikmiş 700 · 2.5.2 kart 600, fatura açığı 300 (04.01 taksiti),
     eski borç 400, GECİKMİŞ 400 · kural: kart 900, fatura açığı 0, eski borç 700, gecikmiş 700. Bakiye üçünde 700 → 2.5.2 GERİLEME (gecikmiş 300 eksik).
  A  (tamamen ödenmiş, kart tahsilatıyla; iade 300): iki sürümde kart 900, açık 0 (kesilmedi).
  K  (açık 600, iade 300 — açığın içinde): 2.5.1 kart 600 · 2.5.2 kart 900 (kural çalışıyor).
- is-149769498119.log (tohum 8), is-149769497917.log (tohum 10): aynı sınıf. is-149769497617.log: kâhin cari — 17 / 17 'GÖ: Y35-7 etiketi (G8)'.
- GitHub iş günlükleri gh-is-<iş>.txt adıyla (.log uzantısı depoda yok sayılıyor; 42073ea06'da günlükler bu yüzden girmemişti — 11.12 06:4x'te eklendi): 149769497786 tohum 4, 149769497893 tohum 5, 149769497958 tohum 6, 149769497746 tohum 7, 149769498119 tohum 8, 149769497917 tohum 10, 149769497617 kâhin cari.
