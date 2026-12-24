<!-- dk-kdv ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T17:51:33 UTC) -->

**YÜKSEK / ORTA bulgu VAR: B1 ve B2 YÜKSEK, B3 ORTA (üçü taslaktakiler). Yeni YÜKSEK / ORTA yok, 5 yeni DÜŞÜK var.**

**Üç bulgunun kısa hâli**
- **B1 (K3, K1):** Devir, yazılmış Değersiz satırını en eski borçtan düşüyor (`plan.mjs:254`). Örnek: 1.680 yerine 1.180.
  - 4 şart: devirden önce Değersiz satırı; şüphelide kalan borç; satırın borcunun vadesi kalandan geç; kalan borçların KDV oranı farklı ya da biri faturasız.
  - Ek bilgi: kayıtlar sırayla ve silmesiz yazılsa da oluşuyor (tohum 119: 56,06 ↔ 102,77).
- **B2 (K1):** yaz, sil, yeniden yaz, geri yükle: A'dan 1.833,34 pay alınıyor, A'nın KDV'si 1.000. Önceki kodda da aynı.
- **B3 (K5):** tarih yılıyla birlikte elle yazılınca işaret kalkıyor, pay 0 yazılıyor. Önceki kodda işaret yine kalkıyor (yalnız bu adım koşuldu).

**Bunların dışında gördüklerim (hepsi DÜŞÜK)**
- **B4 (K4), farkla geldi:** Hiç faturası olmayan borcun kartında kutu "hangi faturadan geldiği ayrılamıyor" diyor. Doğrusu "faturadan doğmadığı"; pay iki durumda da 0. **3 şart:** Borç Yaz + Mevcut Borcu Taksitlendir + şüpheli. Öneri: "…taksitlendirildiği için faturasıyla eşleştirilemiyor; KDV payı yok."
- **B5 (K1):** İlk şüpheli kayıt silinip daha geç günle yeniden alınırsa pay 1.000 yerine 83,33 (eksik indirim). Önceki kodda da aynı. **5 şart:** farklı oranlı iki fatura + iki kayıt + ikincisi önce kutulu yazılmış + ilki silinmiş + geç günle yeniden alınmış. SONRAKİ SÜRÜME.
- **B6 (K1):** Payı alınmış faturanın KDV'si düzenlemeyle düşerse (1.000 → 545,45) alınan pay kalıyor, uyarı yok. Kullanıcıya sorulan iade durumunun (152,17) başka yolu; önceki kodda da aynı. **3 şart:** kutulu yazım + fatura düzenleme + KDV'nin düşmesi.
- **B7 (K5):** Onay açıkken başka kullanıcı aynı kayda yazarsa onay 333,33 der, yazılan 666,67. Bildirim doğru payı söylüyor. **3 şart:** iki kullanıcı + aynı kayıt + açık onay. Önceki kodda denenmedi. SONRAKİ SÜRÜME.
- **B8 (K5):** Payı olmayan tutardan sonra yenisi yazılıp hemen kutuya tıklanırsa tıklama boşa gidiyor; kutu sonra açılıyor ama işaretsiz. **3 şart:** karışık alacak + önce payı olmayan tutar + hemen tıklama. Önceki kodda denenmedi. SONRAKİ SÜRÜME.

**İddialar**
- **K1 çürütüldü** (B2, devirde B1). Bunların, B5 ve B6'nın dışında tuttu: kendi modelimle 150 cari / 415 yazımda 0 fark, 0 aşım; tamamı yazılan 12 caride pay tam KDV. Modelin dişi: önceki kodda 104 yazımda 16 fark.
- **K2 tutuyor:** 25 cari, 38 kutusuz satır. Önceki kodla 0 fark; v2.5.4 ile yalnız eklenen yeni alanlar farklı.
- **K3 çürütüldü** (B1): bu kodun devrinde 60 rastgele carinin 4'ü farklı. 2.5.4 devrinde silmesiz 30 caride 0, ama elle kurulan üç örnek (S2, S4, S5) farklı.
- **K4** B4 dışında tutuyor (14 durum). **K5 çürütüldü** (B3); tuş tuş tutar, Tab, Enter, yavaş ağ ve Vazgeç doğru.
- **K6:** yaklaşık 930 satırlık caride saniye düzeyinde yavaşlama yok (form 9–55 ms, kutulu yazım 148–188 ms). Yük 4,7–5,0 iken ölçüldü, kabul ölçümü sayılmaz.
- **T1:** Devir testi yalnız sırayla yazıyor (B1 geçer). Geri yükleme testi araya yeniden yazım koymuyor (B2 geçer). Ekran testi tarihten sonra kutuya yeniden tıklıyor (B3'ü örter).

**Karar çelişkisi:** yeni kararlarla çelişen eski karar bulunmadı; B1 "devirli = devirsiz" ilkesine (BM-UD4586-DVR-1 = A) aykırı.
**İşleyiş:** kutuyu kullanmayan ofiste değişiklik yok; karşılıksız çekli ve avanslı müşteride pay doğru.
**KULLANICIYA SORULMALI:** yeni soru yok; B6 iade sorusuna eklensin.

**DENENMEYEN:** Dönem Kilidi'nde üreteç (ilk koşu süre sınırında kesildi, yinelemesini durdurdum; sonuç yok), iki yıl üst üste devir, Devri Yenile, 2.5.4 devrinde silmeli rastgele akış, tevkifatlı fatura (denememde tevkifat işlenmedi), binlerce satırlık cari ve kilitli hız ölçümü, telefon genişliği, Karşılık ile payın birlikte defter satırları.

Süren koşum yok; geçici veriyi sildim (disk boş 12 GB).
Yedek dalının ucu: `claude/ajan-255-dk-kdv` = e94cdec0203903b9925c3945dd047da2ddd083a1
Rapor: /home/user/ofis---y-netimi/.claude/worktrees/agent-a10526ef6c4d68bab/docs/devir/2.5.5-DEVAM/dk-kdv-rapor.md
Betikler ve ham çıktı: /root/destek-ortam/dk-kdv/b ve /root/destek-ortam/dk-kdv/cikti
