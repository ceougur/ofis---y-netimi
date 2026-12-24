<!-- dk-tablo-ekran ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T06:52:49 UTC) -->

**HÜKÜM: ORTA bulgu VAR (7). YÜKSEK YOK.** Taban 1a52d95f9, eski kod t255-zemin, devir v2.5.4'ün gerçek koduyla yapıldı.

**ORTA**
1. **S6, KDV mahsubu:** KDV Mahsup Fişi yazılınca "Kayıtlar değişti" çıkmıyor (başka kullanıcıdan da aynı ekrandan da). Ekranda 391 = 24.691.857,90, sunucuda 500,00. Kasa, fatura, banka, şüpheli, stok, çek, taksit ve ayar yazımında çıkıyor. Neden: tax.mjs:366/470/488 `ledger` yayımlıyor, overview.mjs:34 ve hof-core.js:744 bunu tanımıyor. Kural Farkı Fişi de aynı yolda (kod okundu, koşulmadı).
2. **S6, hesap sürerken yazım:** Not ilk açılışta hiç çıkmıyor; Ön İzle'de çıkıp eski sonuç gelince siliniyor. Ekranda 148.196.766,20, sunucuda 148.196.776,20. hof-report-center.js:648 ve :723.
3. **S1, PDF:** TOPLAM etiketi kesiliyor. "TOPLAM Satış İadesi" → "TOPLAM Satış", "TOPLAM Karşılıksız / İade" → "TOPLAM Karşılıksız /". report-pdf.mjs:298 en çok 2 satır yazıyor. Eski kodda bu satırlar yoktu.
4. **S7, üst üste binme:** Stok Hareketleri'nde dört, Çek / Senet Hareketleri'nde altı TOPLAM satırı kaydırma başında üst üste; yalnız sonuncusu okunuyor. hof-ui.css:9008.
5. **S7, 390 px:** Yevmiye ve Büyük Defter sağdan kesik. Hesap seçicisi boş şirkette bile 390 px, görünen alan 316. Yevmiye için gerileme.
6. **S7, 1366 / 1440:** Büyük Defter taşıyor. Hesap 120'de 145 / 74 px; 1366'da Bakiye kesik, Yön ve "Kayda Git" görünmüyor.
7. **S4 (sınırda):** Kasa satırında "Kayda Git", Kasa'yı "Bu Ay" ile açıyor; nisan maaşı listede yok. hof-report-center.js:666.

**DÜŞÜK**
- Hesap Planı Mizanı'nda "Büyük Defter" düğmesi yok (S3'ün o yarısı boşa düşüyor).
- Büyük Defter'de cari seçiliyken hesap 100 yapılınca rapor yerine uyarı cümlesi geliyor.

**İddialar**
- S1, S4, S6, S7 ÇÜRÜDÜ; S3 KISMEN; S2, S5, S8, S10 DOĞRU.
- S9: aykırı ad görülmedi, tarama sistematik değil.
- 120 saniye cümlesi ve yeniden deneme çalışıyor.
- Devredilmiş dosyada arşiv sayıları tutuyor (-200 / 4.000; 46.400 / 4.800).

**e2e'nin dişi:** `senaryo-mali-tablo-255.mjs` yedi ORTA'nın hepsiyle geçer. "Kayda Git"e basmıyor, telefonda yalnız Gelir Tablosu'nu açıyor, PDF açmıyor, notu yalnız Kasa yazımıyla deniyor.

**Karar çelişkisi (anahtar sözcükle arandı)**
- Bulgu 7, kullanıcının eski "Kayda Git … o kayda gitmiyor" şikâyetine benziyor (GECMIS-KARARLAR 921).
- Bulgu 4, SONRAYA bırakılmıştı (GECMIS-KARARLAR 2506); fark onu üç rapora daha taşıyor.

**KULLANICIYA SORULMALI:** Büyük Defter'de nisan maaşında "Kayda Git"e basınca: A) Kasa o günle açılsın (önerim); B) Bu Ay ile açılsın, düğme "Kasa'yı Aç" olsun.

**SONRAKİ SÜRÜME:** Banka Raporları yetkisi olmayan kullanıcı, verilen çekin açıklamasında banka adını okuyor (C14). Koda göre Yevmiye'de eskiden de vardı.

**DOĞRULANMADI:** Üç haneli alt hesap kodu (102.100) Excel'de sayıya dönüyor; programın böyle kod verip vermediğine bakılmadı.

**DENENMEYEN:** POS satışlı veri, silinmiş kaydın "Kayda Git"i, "Aktif ile Pasif eşit değil" uyarısı, Kural Farkı fişli tablo, 20.000 satırı aşan PDF, ikinci şirket, Windows.

**Kanıt:** Son koşuların hepsi çıkış 0, ama betikler geçti / kaldı saymıyor; hükümler dökümden ve resimlerden okundu. Süren işim yok.
- Rapor (düzeltme önerileriyle): /home/user/ofis---y-netimi/.claude/worktrees/agent-a41d3f2b8e70095db/docs/devir/2.5.5-DEVAM/dk-tablo-ekran-rapor.md
- Betik, günlük, resim: /root/destek-ortam/dk-tablo-ekran/ (yalnız orada, yedek dalında değil)
- Yedek dalı: claude/ajan-255-dk-tablo-ekran, uç c66f89ca6
