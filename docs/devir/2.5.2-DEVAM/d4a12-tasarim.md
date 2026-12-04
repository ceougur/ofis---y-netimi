# D4a TUR 12 — İş 0: yeniden üretim + nasıl bozulur + kısa tasarım (koddan ÖNCE)

Taban t252-d4a12-taban = 4c27bbf25. Betikler TUR 10'un `docs/kanit/2026-12-04/d4a10-is0/e8b-sifirla.mjs.txt` ve `e2b-devirli.mjs.txt` (AYNEN, kendi klasörüme kopyalanıp
koşuldu); ham çıktı `docs/kanit/2026-12-04/d4a12-is0/` (iki TZ, çıkış 0; TUR 10'un çıktısıyla yalnız rastgele kimlik / süre farkı).

## (a) 5a — tabanda sıfırlama (devirli; iki kip, iki TZ aynı)
| ölçü | sıfırlamadan önce | Tüm Hareketleri Sil | Tümünü Sıfırla |
|---|---|---|---|
| vat_openings | 1 satır (190, 800,00) | AYNI kalıyor | AYNI kalıyor |
| archive_refs | 0 (bu veride devir başvuru yazmıyor) | 0 | 0 |
| devir.years | 2026 / 31.12.2026 | AYNI | AYNI |
| dönem kilidi | 31.12.2026 | '' | '' |
| Hesap Mizanı 2027 | — | 190 800 B / 519 800 A | 190 800 B / 519 800 A |
| KDV Özeti 2027 | — | Önceki Dönemden Devreden 800 | aynı |
| Mutabakat | yeşil | yeşil (sessiz) | yeşil |
| Kilidi Kaldır | — | devirBase 31.12.2026, kaldırma reddi | aynı |
| 2026 tarihli kasa gideri | — | 409 devir-closed | 409 devir-closed |
Sıfırlamadan sonra Devri Geri Al: bu turda GÖZLENMEDİ (zaman) — D4c TUR 2'ye not (rapor §D4c).

## (b) 5b — tabanda cümleler (e2b, iki TZ aynı)
- kapalı kartlı cari türü: 409 `period-locked` "Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem) hareketi var; cari türü değiştirilemez. Kapanmış dönemin mizanı değişirdi. Gerekirse yönetici dönem kilidini açmalı."
- Ocak'ta işlem görmüş devir evrakı (DK-1) coreNote: "İşlem görmüş evrakta yalnız vade, no, banka ve açıklama değiştirilebilir. Tutar, cari ve tarih için önce son işlemi geri alın. Evrak kapatılmış (kilitli) dönemde alındı (05.12.2026); işlem geri alınsa da tutar, cari ve tarih için yönetici dönem kilidini açmalı."
- açık kalemli / kartlı / tedarikçi cari türü: 409 `devir-account-type` (TUR 9'da düzelmiş — değişmez); işlem görmemiş devir evrakı: devir cümlesi (doğru — örnek).

## (c) 5c — devir satırı
Cari detayında devir satırı `editable: true` (ekranda Düzelt / Sil görünür); silme isteği 409 `devir-row` "Bu cari hareketi 01.01.2027 tarihli devir açılış satırıdır; değiştirilemez. …" (AYNEN kalacak). İstemci `client/assets/hof-accounts.js:557` düğmeleri yalnız `entry.editable` ile çiziyor → istemci değişikliği GEREKMEZ.

## (d) 5d — Genel Bakış
Tabanda Kasa 'Bu Ay' giriş devirli 59.100 ↔ devirsiz 3.200 (fark 55.900 = devrin kasa açılışı); bakiye iki tarafta 58.800. Banka görünümünün 'Bu Ay'ı (`flows`) açılış türünü (opening) zaten saymıyor; kasa özeti (`summary`) devrin `cash_entries` açılış satırını sayıyor.

## (e) İş 2 / 3 / S — tabanda TUR 11'in ölçümleri (rapor X TABLOSU, B4 S10) AYNEN geçerli; bu turda yeniden koşulmadı (bkz. rapor — İş 2 / 3 / S bu turda yapılamadı).

## (f) NASIL BOZULUR (5a–5d)
| iş | bozma | beklenen | testte |
|---|---|---|---|
| 5a | iki kip | iki kipte tablolar boş, kilit = taban | evet (movements + all) |
| 5a | kilit K'den ileride (03.01.2027) | kilit K'ye iner | evet |
| 5a | sıfırla → geri yükle → yeniden sıfırla | geri yüklemede KDV açılışı / başvuru / kilit 03.01.2027 geri; ikinci sıfırlamada yine taban | evet |
| 5a | devirsiz dosya | kilit '' (bugünkü) | evet |
| 5a | iki şirket (öbürü değişmez) | sıfırlama yalnız kendi dosyası | HAYIR — DENENMEYEN (kod şirket dosyasına bağlı; değişiklik `store`'un tek dosyasında) |
| 5b | kapalı kartlı cari | devir cümlesi | evet |
| 5b | açık / kartlı / tedarikçi | TUR 9 cümlesi AYNEN (assertTypeFree önce) | e2b ile gözlem |
| 5b | işlem görmüş / görmemiş evrak | işlem görmüşte yeni devir cümlesi; görmemişte bugünkü | işlem görmüş evet |
| 5c | devir satırı / sıradan satır / doğrudan istek | false / true / 409 devir-row | evet |
| 5d | kasa / banka; devirsiz | kasa devir açılışı sayılmaz; banka zaten saymıyor; devirsiz AYNEN | evet (kasa + banka alanı) |
| tümü | gece yarısı İstanbul ↔ UTC | iki TZ aynı | evet |
| tümü | v2.5.1'den gelen veri | — | DENENMEYEN |

## (g) DERS 59 — testin başında yazılı; rapordaki DERS 59 TABLOSU.

## Kısa tasarım
- 5a: `resetData` MOVEMENT_TABLES'a `vat_openings`, `archive_refs`; devir tabanı varsa kilit, devrin yolu `period.setLock(K)` + `pruneThrough(K)` ile tabana konur (iki kip; 'Tümünü Sıfırla'nın ayar silme döngüsünden SONRA). Devirsiz dosyada kod yolu bugünkü.
  DÜZELTME (100 bin devirli veride görüldü, ilk sürüm 24bc4ae43): kilit sıfırlama işleminde K'de BIRAKILINCA (kilit == taban) mutabakat kapısı 'kapanmış dönemin satırları silindi' diye sıfırlamayı 409 `ledger-integrity` / `period-lock` ile geri alıyordu. Son hâl: sıfırlama işleminde kilit bugünkü gibi kalkar (işlem geçmişine `lockedUntil: <taban>`), kilit + `pruneThrough` sıfırlama işlemi bittikten sonra AYRI işlemde (devirdeki sıra: önce satırlar, sonra kilit). Testte 'kilit tam K'deyken Tümünü Sıfırla' durumu eklendi.
- 5b: `accounts.mjs` tür yolunda `assertTypeFree`'den sonra yeni `assertTypeDevirBase` (tabanın ≤ gününde hareket / kart — `lockedSince`'in tanımı `movedThrough`'a ayrıldı, davranış aynen) → devir cümlesi (aynı kod `devir-account-type`); `cheques.mjs` işlem görmüş evrak dalında devir cümlesi kilit cümlesinden önce.
- 5c: cari detayında devir tabanı varsa `devir_run`'lı satırlar `editable: false`.
- 5d: `money-lines.mjs summary` — devir yılı kaydı varsa devrin işlem başlıklarının (`fin_events.devir_run`) satırları 'Bu Ay' giriş / çıkıştan (genel ve kasa) dışarıda; devirsizde SQL aynen.
