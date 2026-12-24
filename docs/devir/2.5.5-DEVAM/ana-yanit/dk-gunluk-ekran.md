<!-- dk-gunluk-ekran ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T06:01:06 UTC) -->

**YÜKSEK bulgu YOK, ORTA bulgu VAR (1), DÜŞÜK 2.** İncelenen: 348032878; önceki kod t255-taban.

**ORTA-1: "Kredi Kartına İade"de yeni cümle, reddedilecek kaydı "görünür" diye anlatıyor (E5'e aykırı)**
- Örnek: kartın açılışı 24.11.2026. Tedarikçi carisi › Tahsilat › POS, "Kredi Kartına İade" işaretli, 10,00, tarih 20.11.2026.
- Yeni kod, tek kart: "…karta yazılmaz; Banka › Hesabı Atanmamış Eski Hareketler'de görünür." Kaydet → **400** "Kredi Kartına İade için etkin bir kredi kartı hesabı gerekir…".
- Yeni kod, iki kart: "listeden “Hesapsız (Açılıştan Önce)” seçin." O seçilince de aynı 400.
- Eski kod: "Bonus kredi kartına yazılır." ve aynı 400. Ret eskiden de vardı; yanlış olan yeni cümle.
- Yer: `client/assets/hof-bank.js:3183`; sunucu kuralı `server/routes/accounts.mjs:1494` (Yargıç 2.3.0 #6). Aynı tür yanlış cümle 2.4.9'da da ORTA sayılmış (`docs/2.4.9-IS-LISTESI.md:188`).
- En küçük düzeltme: `linked`e `|| (box.dataset.bankPick === "card" && Boolean(form.querySelector('input[name="cardRefund"]')?.checked))`. Ayrı kopyada denedim: tek ve iki kartta "tarihi düzeltin." çıktı.

**DÜŞÜK-1 (bu farkla geldi):** 12 gün vadeli caride tamamı peşin taslak "VADE 20.12.2026" gösteriyor, kaydedilince 08.12.2026 oluyor (`hof-invoices.js:2868`).
**DÜŞÜK-2 (eskiden de var):** Tedarikçiye İade formunun yardım yazısı "Alış fiyatı ₺0,07", kutu 0,0745 (`hof-stock.js:381`).

**İddialar**
- E1, E2, E3, E4: DOĞRU.
- E5: ORTA-1 dışında doğru; titreme yok, dar yetkili kullanıcı da cümleyi görüyor.
- E6: DOĞRU; gelen belge ön izlemesi yalnız koddan okundu.
- E7: DÜŞÜK-1 dışında doğru.
- E8: denenen formlarda bozulma yok; Kasa penceresi denenmedi.

**Testin dişi:** Üç mutant aynı kopyadayken G1 G5 G9 69 geçti, 1 kaldı. Kalan, bilinen üst açıklama maddesi; üç mutant da yaşıyor. Bu koşuyu siz yaptınız, çıktısını okudum; mutantların etkisini kendi betiklerimle gördüm.
- M1: vadede tam tarih koruması yok → tarih boşaltılınca sayfa hatası "Invalid time value".
- M2: Düzenle'de bağlı peşin satır bağsız sayılıyor → "tarihi düzeltin" yerine "Hesapsız seçin".
- M3: mahsup yetkisi olmayana "₺0,00'yi Mahsup Et".

**Karar çelişkisi:** terim aramasıyla bulunmadı. **KULLANICIYA SORULMALI:** yok. **DOĞRULANMADI:** yok.

**SONRAKİ SÜRÜME:** M1–M3 sınamaları; DÜŞÜK-2; telefonda fatura formu taşması (497 / 352 piksel, eskide aynı); Düzenle'de Vazgeç'in karta değil listeye dönmesi.

**DENENMEYEN:** gelen e-Fatura ön izlemesi ekranda; Tahsilat Takvimi şeridinden tıklama (zilden denendi); Devir Kapanışı öncesi tarih; e-Belge açıkken Düzenle / kesim; kayıt kartından tahsilat düzeltme; Kasa penceresi.

**Dosyalar**
- Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-aff58e5c29a44c591/docs/devir/2.5.5-DEVAM/dk-gunluk-ekran-rapor.md`
- Betikler ve çıktılar: `/root/destek-ortam/dk-gunluk-ekran/b` ve `/root/destek-ortam/dk-gunluk-ekran/g`. ORTA-1: `b/e7.mjs iade`.
- `/root/destek-ortam/dk-gunluk-ekran/eski` ve `/root/destek-ortam/dk-gunluk-ekran/mutant` çalışma ağaçlarını silmedim.

**Yedek dalı ucu:** `claude/ajan-255-dk-gunluk-ekran` = 58832c498. Süren koşum yok.
