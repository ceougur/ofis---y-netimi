# DK-D2T2 raporu (TASLAK — hüküm verilmedi)

Fark: `t254-d1t2..t254-yen3` (`renew.mjs` LIVE_BOND / bondsOfNewYear, `iletiler.mjs` kalemNedeni).

SÜREN KOŞU: kendi sınıf listesi betiği `/root/destek-ortam/dk-d2t2/sinif.test.mjs` (yeni: `yeni.log`, eski: `eski.log`); makine sırasında bekliyor (yuk-yer).

Kod okuması (kanıt değil): ölü bağ artık `bonds` kümesinde olmadığından 5. adım onu '' + arşiv başvurusuna çevirmez; silinmiş evrakın `cheque_events.invoice_id`'si ve iptal
edilmiş iadenin `original_id`'si dosyada olmayan kaleme bakar. Evrak geri yüklenince `routes/cheques.mjs` restoreDeleted bağı denetleyip boşaltır — betikle denenecek.
