# 2.5.2 D4c TUR 3 — RAPOR (TASLAK; her bölüm yazıldıkça commit + yedek dalı `claude/ajan-252-d4c3`)

Taban `t252-d4c3-taban` = fddd92c56. Tasarım notu `docs/devir/2.5.2-DEVAM/d4c3-tasarim.md`.

SÜREN KOŞU: yok (taslak 05.12.2026).

## 0. Değişen gözlenebilir davranışlar (önce → sonra)

1. **Yönetim › Yıl Sonu Devri › Devri Yenile — 001** (yayın kapısı): önce 001'de "Devri Yenile 001'de yapılamaz" iletisiyle reddediliyordu → şimdi 002'deki gibi oturum açılır, Bitir'de
   düzeltilmiş arşiv yerine konur, yeni yıl dosyası **program yeniden başlatılınca** devreye girer (iş yanıtı `asama: "yeniden-baslatma-bekliyor"`, `sonuc.yenidenBaslatma`; uyarı
   "Program Yeniden Başlatılınca Uygulanacak" cümleleri). Yeniden başlatmaya kadar 001'e yazma kapalı (bakım). Uygulanamazsa önceki çift kalır + dört alanlı cümle ("Devri Yenileme
   Program Açılırken Uygulanamadı").
2. **Yıl Sonu Devri durum yanıtı**: her arşiv satırında `yenile: { mumkun, durum: hazir | suruyor | yeniden-baslatma-bekliyor | engel, neden }` ve kökte `sonYenile` (001'in son
   yeniden başlatmalı yenilemesinin sonucu). `yenile:yenile-001` kodu KALKTI.
3. **Raporlar › Açık Faturalar ve Yaşlandırma / Genel Bakış (Açık Alacak, Açık Borç, gecikmiş) / Şirketler Özeti** — devirli dosyada: önce K'de açık kalan faturalar hiç görünmüyordu
   (0) → şimdi devirsiz eşdeğeriyle aynı (fatura no, tarih, asıl vade, kalan tek borç sırasından).
4. **Alacak Yaşlandırma** — devirli dosyada: önce devir fatura kalemi "Faturasız Alacak" sütununa düşüyor, faturasız Kasım borcu kayboluyordu (1.000 Faturasız, hepsi Vadesi Gelmemiş)
   → şimdi devirsizle aynı (fatura 800 Vadesi Gelmemiş, Faturasız 200 61–90 Gün).
5. **Genel Bakış › Nakit Kasa 'Bugün'** — 1 Ocak'ta yapılan devirde: önce devir kasa açılışı Bugün girişinde sayılıyordu (50.250) → şimdi yalnız gerçek giriş (250); 'Bu Ay' ve bakiye aynen.
6. **Devri Geri Al ön bilgisi**: sayım listesine iki açılış tablosu eklendi (devrin satırları sayılmadığı için ekranda görünür bir fark yok; kullanıcı satırı ileride olursa sayılır).

(Bölümler aşağıda doldurulur.)
