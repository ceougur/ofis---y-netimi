GERİLEME / KARARA AYKIRI bulgu VAR (taslak — inceleme sürüyor)

- B1 (YÜKSEK, kabul / ret): kalkan kaleme bağlı Mahsup Et varken ilk Devri Yenile geçer, İKİNCİ Yenile 'Yenilemeden Sonra Mutabakat Tutmadı' deyip kalıcı durur; bağlı tahsilat / çekte künye sessizce silinir. server/lib/devir/renew.mjs:359-368 (başvuru devir_run = runId ile yazılıyor, sonraki yenilemenin 4. adımı siliyor). Betik /root/destek-ortam/dk-d1b2/b1.mjs.
- B2 (DÜŞÜK): kalemi sürüm farkıyla kalkan faturayı kullanıcı oturumda iptal eder / başka cariye taşırsa Yenile durmaz (eski kod durur). renew.mjs:158-163. Betik c1.mjs 6, 7b.
- (a) düzeltmesiz Yenile 2.5.3 tabanı 2 × 40 cari: yenilenen = taze devir 80 / 80, iki kez = aynı, Geri Al = devir öncesi 80 / 80. 2.5.2 tabanında Yenile program tarafından reddedilir (sema-farki; eski kodda da).
SÜREN KOŞU: kilit, iade düzenle / iptal, ikinci devir, Mutabakat'ın dişi, ekran.
