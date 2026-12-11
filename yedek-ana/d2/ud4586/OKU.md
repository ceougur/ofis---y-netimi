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
