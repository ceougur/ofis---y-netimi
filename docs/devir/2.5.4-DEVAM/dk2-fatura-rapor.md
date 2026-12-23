HÜKÜM (taslak): GERİLEME / KARARA AYKIRI bulgu VAR — B1 ve B2 (kabul → ret; ikisi de seyrek)

Betikler ve ham çıktı: /root/destek-ortam/dk2-fatura/betik/ ve /root/destek-ortam/dk2-fatura/*.txt (yeni = t254-son3, eski = t254-son1, v253 = yayındaki 2.5.3)

## Bulgular
B1. Çek kartında vadesi fatura tarihinden önceye düzeltilmiş çekli satış faturası, hiçbir şey değiştirilmeden kaydedilemiyor.
  Satış 05.10.2026, faturayla alınan çek 400 TL, vade 15.12 → çek kartında vade 03.10 (200, kabul) → Faturayı Düzenle → Kaydet.
  2.5.3 ve eski: 200 (vade sessizce 15.12'ye, keşideci cariye döner). Yeni: 400 cheque-due-before-issue "1. evrakın vadesi (03.10.2026) fatura tarihinden (05.10.2026) önce olamaz." (a-cek A1)
B2. Çek kartında "Yine de" onayıyla başka çekle aynı no verilmiş çekin faturası kaydedilemiyor.
  2.5.3 ve eski: 200 (no sessizce eskisine döner). Yeni: 409 cheque-duplicate "Çek No ORTAK (X Bank) zaten kayıtlı." (a-cek A2)

## Sonraki sürüme (2.5.3'te de aynı)
S1. Vergi numarası olmayan carili faturada cari değiştirilince belgenin alıcı bilgisi (party_json) ve çekin keşidecisi eski carinin adıyla kalıyor (a5.mjs).

## SÜREN KOŞU
c-hesap, d-dokunma (üç sürüm), u-ekran (yeni + eski)
