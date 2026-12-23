# dk-son — dar kontrol raporu (TASLAK; süren)

GERİLEME bulgusu VAR (B-1, taslak).

## B-1 (ORTA) — İKİNCİ yıl devrinden sonra şüpheli payı olan fatura, aynı vadeli taksit kartının arkasına düşüyor
- Aykırı olduğu karar: S-KD3-3 = a "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR"; S-BRLD-2 = A "şüphelinin tuttuğu kalem, tutmadığından önce gelir"; iddia (4) "ikinci yıl devri aynen".
- En küçük örnek (betik /root/destek-ortam/dk-son/yonlu.mjs, senaryo iki-yil.json A): 01.12.2026 satış faturası 200 (vade 10.02.2028); 05.12.2026 taksit kartı 300, tek taksit (vade 10.02.2028);
  10.12.2026 şüpheliye 200; 05.01.2027 devir; 05.01.2028 ikinci devir; 10.01.2028 bağsız tahsilat 100.
- 15.01.2028: kartın Kalan'ı devirsiz 300 · 2.5.3 300 · eski (t254-aday) 300 · YENİ 200. Açık Faturalar'da faturanın kalanı 100 · (satır yok) · 100 · YENİ 200. Geciken Taksitler 300 · 300 · 300 · YENİ 200.
  Payın faturanın yalnız yarısı olduğu (B: Açık Faturalar 2.5.3'te de 100) ve vadesi 10.02.2027 olan (E) örneklerde de aynı.
- Kök: ikinci devir kalemin açıklamasına kendi belge gününü değil ilk devrin gününü yazar ("(01.01.2027)"; lib/devir/plan.mjs itemText → item.date); yeni sıra bu günü faturanın günü sayar
  (server/lib/obligation-queue.mjs markOwnDays 370–371) ve s2'de gün artık şüpheli önceliğinden (lead) ÖNCE gelir → 05.12.2026 günlü kart öne geçer.
- İkinci aykırı karar: S-P345D-1 = A (docs/devir/2.5.3-IS-LISTESI.md:168; kullanıcı 17.12, AYNEN: "Önerini uygula"): "ikinci devir yılın ekranlarını izler" — o sorunun verisi de budur (kart + aynı vadeli fatura, şüpheli faturada).
- Rastgele iki devirli seri (tohum 5 ve 6, 90 müşteri): yeni kodda gerileyen, 2.5.3'te ve eskide doğru 3 müşteri (takvim tutarı; ör. iy6/005: 150 yerine 200).
- Tek devirli seriler (360 müşteri; tohum 11–15, 21–23): GERİLEME 0.
