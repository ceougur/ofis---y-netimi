(TASLAK) YÜKSEK / ORTA bulgu VAR

## B1 — ORTA (E2/E3; kilitli ay): iptal edilmiş faturası olan carinin türü kilitli aya rağmen değişiyor; Bilanço iki yandan 6.000 TL şişiyor, Mutabakat uyarıya düşüyor
Adım: 10.02 satış 5.000 + KDV (120 6.000) → 05.03 İptal Et → Dönem Kilidi 28.02 → cari türü Müşteri → Satıcı (200; iptalsiz kontrol carisi 409 period-locked).
Yeni: 05.03 mizanı 120 7.200 / 320 −6.000 (önce 120 1.200); Bilanço Ticari Alacaklar 7.200, Ticari Borçlar 6.000; Yevmiye'de ters kayıt 320'ye; Mutabakat 'Kural Değişikliği Farkı' 6.000.
Eski (t255-birlesim-3): 120 1.200, 320 yok, Mutabakat temiz.
Kök: server/routes/accounts.mjs:1127 movedThrough yalnız account_entries / plans okur; iptal edilen faturanın cari satırı silinmiştir, defter maddesi durur. Öneri: aynı EXISTS'e `invoices WHERE account_id = ?1 AND cancel_date <> '' AND issue_date <= ?2`.
Betik: /root/destek-ortam/dk-fatura-ekran/b/a2.mjs, çıktı a2.log
SÜREN KOŞU: tarayıcı yürüyüşü

## B2 — ORTA (E1, gün dönümü): kart 05.03 23:50'de açıldı, 06.03 08:30'da İptal Et → pencere '05.03.2026 tarihiyle ters kayıt yazılır', yazılan cancel_date 2026-03-06 (b/e1.mjs, e1.log; ekran/yeni/gun-donumu-pencere.png). Kök: cancelEntryNotice kart açılırken gelir (invoices.mjs:1582), pencere bayat doc'u kullanır (hof-invoices.js:3080, 3107). Öneri: cancelForm / localCancelForm açılmadan kartı yeniden oku.
## B3 — ORTA/DÜŞÜK (E3): Yevmiye PDF'inde '191 (KDV İndirim Dönemi: Nisan…' — hücre dört satırda kesilir, yıl okunmaz; ekran ve Excel tam. (e1.log, ekran/yeni/yevmiye.pdf)

## Ara hüküm (13:43): E4 (düzenle, taslak, kopya, iade), E5 liste yenileme, E6 (e-Arşiv, e-SMM, Hata, belirsiz, yarıda kalan, 8 gün), E8 ekrandan ÇÜRÜTÜLEMEDİ (b/e2.mjs, b/e3.mjs). SÜREN KOŞU: a3 (Silinenler, dönem süzgeci, 2.5.4 dosyası, banka masrafı), e4 (izler, toplu, telefon).
