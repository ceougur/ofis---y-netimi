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
