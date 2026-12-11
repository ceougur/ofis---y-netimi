# Dar kontrol dk-ud4586e — rapor taslağı (2.5.2 UD #4586 devam 4: kesim kaydı + K8)

Fark: `git diff 4a40408b3..f7beac70c -- . ':!docs'`. Taban 4a40408b3. İncelemeci yalnız hata arar; kod / test dosyasına dokunmaz.

SONUÇ: (taslak — sürüyor)

SÜREN KOŞU: yok (sonda 1 ve sonda 2 bitti; sonda 3 yazılıyor)

## ARA BULGULAR (taslak)

### B-1 (DÜŞÜK — BİTİŞ ÇİZGİSİ ölçüsüyle para sayısı yanlışı DEĞİL): K8 devirli dosyada uygulanmıyor — devirli ≠ devirsiz
- Yer: `server/routes/invoices.mjs` ownCardHeld (fark +2482 civarı): aday sorgusu `invoices i WHERE i.plan_id = ? ... r.original_id = i.id` — devirli dosyada asıl fatura arşivde, iadenin `original_id`'i boş (arşiv başvurusu), sorgu boş → pay null → `assertRoom` ve ayrıntı eski hesap.
- Betik: `docs/kanit/2026-12-11/dk-ud4586e/sonda2.mjs` (B3 verisi; devirsiz + programın kendi devriyle devirli kopya; K 31.12.2026; 10.01.2027 1 adet iade; 12.01 sırayla 700 / 600 / 100). Çıktı `s2-yeni-utc.jsonl`, eski kod `s2-eski-utc.jsonl`.
- Sayılar (f7beac70c): devirsiz 700 → 409 plan-overpay, 600 → 200, 100 → 409 plan-paid; ayrıntı ownNext 01.03 / 300, kendi kalan 600. DEVİRLİ: 700 → 200 (bakiye 900, gecikmiş 900, kendi kalan 200), 600 → 409 plan-overpay, 100 → 200 (bakiye 800, gecikmiş 800); ayrıntı ownNext 01.02 / 300, kendi kalan 900 — yani devirli dosya 4a40408b3'ün davranışında (eski kodda devirsiz de aynı: 700 kabul). Gösterilen kart (900 / 900 / 0), bakiye ve gecikmiş her adımda kuyruktan, kendi içinde tutarlı (para doğru — fazla tutar carinin eski borcunu kapatıyor).
- Eski kodda: devirli ve devirsiz ikisi de 700 kabul (gerileme DEĞİL; K8'in devirli kapsamı eksik).
- Sınıf: K8 kökeninde DÜŞÜK (para doğru); devirli eksiği de para doğru → DÜŞÜK, BİLİNEN SINIR + 2.5.3 (kullanıcı K8'i bu turda istediği için baş mimara bilgi). En küçük düzeltme: ownCardHeld'in aday sorgusu ud4586c'nin arşiv başvurusu çözümüyle (iadenin arşiv bağından kartın faturasını bulan mevcut yol) genişletilir — kapsam dışı, ayrı ajan / 2.5.3.

### B-2 (DÜŞÜK — uç durum; yol bağımlılığı): iki işaretli iadeden biri kilit kalkıkken iptal edilip kilit yeniden konup yeniden kaldırılınca kalan iadenin kestiği taksit değişiyor
- Betik: `sonda1.mjs` hücre `iki-iade` (D 1.000; F 900 = 3 × 300; kilit 31.12; R1 10.01 ve R2 20.01, ikisi 1 adet işaretli; bugün 15.03.2027). Çıktı `s1-yeni-utc.jsonl`.
- Sayılar: kaldır → kart 01.04:300, kayıt R1 01.02:300 · R2 01.03:300 ✓; R1 iptal → kart 01.02:300 01.04:300 (S238 = A: R1'in taksiti geri — 2.5.1'in bu sıradaki sonucu da bu) ✓; 31.12 → 3 × 300 ✓ (yalnız R2'li baştan yazımla aynı); YENİDEN kaldır → kart 01.03:300 01.04:300, R2'nin yeni kaydı 01.02:300 — bir önceki kilitsiz hâl (01.02 / 01.04) ile aynı DEĞİL. 15.03'te gecikmiş iki hâlde 1.300 (fark yok); 01.02–28.02 arasındaki bir 'bugün'de 01.02 açık / kapalı → gecikmiş 1.300 ↔ 1.000 (fark 300). Bakiye, F açığı, D aynı.
- Değerlendirme: yeni hâl "aynı kayıtlar o kilitle baştan yazılınca" (yalnız R2) ile aynı (`tek-iade-20.01-s` kaldır: 01.03 / 01.04); 2.5.1'in kendisi yola bağlı (R2'nin kesimi yazıldığı andaki karttan). Kural metinleri (S238 = A, KS35-1 = A) bu sırayı ayırmıyor. Uç (aynı faturaya kilitten sonra iki iade + kilit kalkıkken birinin iptali + kilit döngüsü). DÜŞÜK; istenirse 'KULLANICIYA SORULMALI' (raporun sonunda).

