<!-- dk-kucuk-e2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T09:48:12 UTC) -->

**HÜKÜM: YÜKSEK bulgu YOK, ORTA bulgu VAR (2).** İncelenen fark a92a40d50..0856c9717; aşağıda "eski" = a92a40d50.

**ORTA-1 (F5, bu farkın getirdiği gerileme): kaydedilemeyen not yeniden basınca da yazılmıyor.**
- Adımlar: "ilk not" kaydedilir. Kutu "Müvekkil 5.000 TL ödeyecek" yapılır, bağlantı kesikken Notu Kaydet'e basılır ve hata bildirimi gelir. Bağlantı gelip eşitleme dönünce aynı kutuda yeniden basılır.
- Eski: veri tabanında v2 "Müvekkil 5.000 TL ödeyecek". Yeni: "Not değişmedi. Kutudaki yazıyı değiştirmediniz…", veri tabanında v1 "ilk not"; sayfa yenilenince yazılan kaybolur.
- Arada eşitleme dönmezse iki kod da yazmıyor; eski "kaydedildi", yeni "değiştirmediniz" diyor.
- Neden: `app-b419c601a3.js` içindeki `dt()`, `hofB0.current` değerini sunucu yanıtından önce koyuyor; `hof-boot.js:158` catch'i yalnız bildirim veriyor.
- Düzeltme: catch'te yerel değer öncekine dönsün ve "gönderilemedi" işareti konsun; `dt()` işaret varken yeniden göndersin.

**ORTA-2 (F4, eskide de aynı; düzeltme eksik, düğme 2.5.4'te yok): tek çalışma sayfasında Kayda Git başka kişiyi açıyor.**
- (a) Çok sekmeli Excel: 2026/12 "Dosyalar" sekmesinde Nil Er, "Arşiv" sekmesinde Mehmet Başka → Nil Er açılıyor.
- (b) "Rehber" sayfasındaki 2026/12'ye görev verilip o sayfa silinince düğme yine Nil Er'i açıyor.
- Yer: `hof-workspace.js:845-860, 879-880`. Düzeltme: anahtar birden çok sekmede geçiyorsa düğme çizilmesin; (a) kapanır. (b) için görevin sayfasını saklamak gerekir.

**İddialar**
- **F1 doğru:** 2.0.26 → 2.5.4 gerçek göçünden 19 kullanıcı dokunmadan kaydedildi; değişen yeni 0, eski 6. Kutu kapalıyken ekranda neden, sunucuda 403; açıkken onay çalıştı.
- **F2 doğru:** 12 hücrede tek sekme ve doğru şirket. Bakım, programın kütüğünden açıldı.
- **F3 doğru:** 2.5.4 ile devredilmiş 001 ve 002'de Bitir, 002'de Vazgeç sonrası arşiv kilidi 31.12.2026.
- **F4 kısmen yanlış** (ORTA-2). **F5 kısmen yanlış** (ORTA-1; öbür 10 adım doğru).
- **F6 doğru:** 262.440 yazılışta yalnız 39'lu numaralar değişti; okuyucular yalnız bozuk yazılışta ayrışıyor (eskide de).
- **F7 doğru:** 4 metin × 7 cari durumu; işlev kaynaktan koşuldu.
- **F8 doğru:** dört rolün yetkileri 2.5.4 ile aynı; ekranların tamamı gezilmedi.

**DÜŞÜK**
- "+225 (0)7…" ve "+378 (0)549…" gibi numaralar 2.5.4'e göre sıfırını yitiriyor (a92a40d50'den beri). Bu ülkelerde sıfırın gerektiği bilgim, belgeden okunmadı.
- "+39 (0) 347…" İtalyan cebi 390347… oluyor.
- Silinmiş kaydın görevinde silindiği yazmıyor.

**Karar çelişkisi:** Aykırılık yok. `GECMIS-KARARLAR.md:920-923` "Kayda Git = uyarının sayfasına geç + o kaydı listede seç" diyor; görevde çok sayfada düğme hiç çizilmediği için bunun yarısı eksik. Telefon ve WhatsApp kararları ayrıca aranmadı.

**KULLANICIYA SORULMALI:** "Rehber"deki 2026/12 için görev verdiniz, "Dosyalar"da aynı numara başka kişi.
- A) Görev, sayfasını ve sekmesini saklasın (sonraki sürüm).
- B) Aynı numara iki sekmedeyse düğme çıkmasın, silinmiş sayfa BİLİNEN SINIR olsun.
- Önerim: bu sürümde B, sonraki sürümde A.

**SONRAKİ SÜRÜME (yeni ve eski aynı)**
- Yetki paneli açıkken öbür yöneticinin kaldırdığı yetki, dokunmadan kaydedince geri geliyor.
- Serbest sayfa satırına bağlı görevde "serbest:…" iç kodu görünüyor.

**SÜRÜM NOTU ÖNERİSİ:** 2.5.4'te yetki penceresinden kaydedilen avukat / muhasebe kullanıcısı POS onay yetkisini sessizce yitirmiş oluyor. Güncelleme geri vermiyor; yönetici kutudan açmalı.

**DOĞRULANMADI:** yok. **DENENMEYEN:** gerçek devir işi sürerken bakım penceresi, yalnız bir şirkete yetkili kullanıcı (kısıt kurulamadı), 001 Vazgeç, 390 piksel, Windows, WhatsApp metninin pencerede okunması.

**Yedek dalı:** `claude/ajan-255-dk-kucuk-e2`, uç 262eca524. Rapor `docs/devir/2.5.5-DEVAM/dk-kucuk-e2-rapor.md`, betikler `dk-kucuk-e2-betik/`; ham çıktılar `/root/destek-ortam/dk-kucuk-e2/*.log`. Yeniden koşmadan önce `/root/destek-ortam/dk-kucuk-e2/tmp` açılmalı (sildim). Süren koşum yok. Disk boş 7,8 GB.
