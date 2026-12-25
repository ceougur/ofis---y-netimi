<!-- dk-fatura-hesap ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T14:27:03 UTC) -->

**YÜKSEK / ORTA bulgu YOK.** İki DÜŞÜK var. İncelenen kod: t255-birlesim-4 = 53343c969. Süren koşum yok.

**D1 (DÜŞÜK, H5 ve "stok yerinde kalır" kararı):** Carisi değiştirilmiş stoklu fatura ikinci kez düzenlenince stok kartındaki yerini kaybeder.
- Örnek: aynı gün alış 10, satış 4. Alışın carisi değişir: `+10 → 10, −4 → 6` (doğru). Sonra yalnız not değişir: `−4 → −4, +10 → 6`.
- Önceki kodda satır ilk düzenlemede kayıyordu, yani gerileme değil. Miktar ve bakiye doğru kalıyor.
- Yer: `server/routes/invoices.mjs:1371`, stokun anı cari satırından okunuyor. Öneri: faturanın kendi stok hareketinden okunsun.

**D2 (DÜŞÜK, H2 / H3 kenarı; S-255-1 metnine uygun):** Kasım 2026 faturası (200 KDV) mahsuplu, Aralık mahsupsuz, Ocak 2027 mahsuplu; Şubat'ta iptal kabul ediliyor.
- Ters kayıt 31.12'ye yazılıyor. 391'de 200 borç (alışta 191'de 200 alacak) kalıyor, Şubat ön izlemesi uyarmıyor. Düzelmesi için sonraki mahsuplar geri alınmalı.
- Artık önceki kodda da aynı. Fark: Aralık'ta KDV hareketi yoksa eskiden Kasım fişi "Güncel Değil" derdi; şimdi uyarı yalnız KDV Özeti'nde ("Mahsup Edilmemiş Ay").
- Yer: `invoices.mjs:4010` `assertCancelYear`, yalnız Aralık'ın mahsubuna bakıyor.

**İddialar**
- **H1 tuttu:** kendi üretecimle 10 tohum, hata 0. Önceki günlerin mizanı, Gelir Tablosu, Bilanço ve KDV ayları değişmedi; dosya sonu ikizle aynı. 4 tohum sonuç vermedi (2'si betiğimin hatası, 2'si süre sınırı).
- **H2 tuttu**, D2 dışında: fiş = elle zincir = KDV Özeti.
- **H3 tuttu**, D2 dışında:
  - Bu kodla 25 tohum: 25 devir, 23 Devri Yenile, 25 ikinci devir; hata 0.
  - v2.5.4'ün gerçek devriyle 22 tohum: 22 / 21 / 22; hata 0.
- **H4 tuttu:** v2.5.4 ile yazılmış 6 dosyada (67 iptal, 30 sil, 27 geri yükleme) 339 ölçüde bütün sayılar aynı, mutabakat yeşil.
- **H5 tuttu**, D1 dışında: 148 tohumda düzenlemeden kaynaklanan fark yok. İlk 40'ın 7'sinde yaşlandırma farkı çıktı; betiğim iki okuma arasında günü ilerletiyordu. Düzeltip sonraki 108'de fark görmedim, o 7'yi yeniden koşmadım. Önceki kodda 10 tohumda 15 fark var. Düzenlemesiz 35 dosyada iki kodun çıktısı bayt bayt aynı.
- **H6 sunucuda tuttu:** 13 tür değeri denendi, Gider Raporu 1.300 = defter.
- **T1:** 9 mutanttan 3'ü öldü, 6'sı bu beş testte yaşadı: `tax.mjs` ay süzgeci, `movements.mjs` İşlem Kartı süzgeci, `integrity-scope.mjs` kilit alanı, `plan-reader.mjs` K sınırı, `firstMove` sırası, iade kaleminin hesabı. Son üçü eşdeğer olabilir. Öbür testlerin yakalayıp yakalamadığı denenmedi.

**Karar çelişkisi:** bulunmadı. Belgeler arandı, baştan sona okunmadı.

**KULLANICIYA SORULMALI (D2):** "Kasım faturasını Şubat'ta iptal ediyorsunuz; Aralık'ın KDV mahsubu yok ama Ocak'ınki yapılmış."
- A: Program iptali durdursun, önce Ocak mahsubunu geri aldırsın.
- B: İptal olsun, mahsup penceresi "Aralık mahsup edilmeli" diye uyarsın.
- C: Uç durum böyle kalsın (BİLİNEN SINIR).
- Önerim: bu sürümde C, sonraki sürümde B.

**SONRAKİ SÜRÜME:** D1, D2, yaşayan mutantların testleri.

**DOĞRULANMADI:**
- Gelen e-Fatura'nın stoksuz kalemi tür seçilmeden "Diğer Giderler" / 770 oluyor (`invoices.mjs:6631`, önceki kodla aynı). S-MMI-4'ün "boş tür 770.90'a" sözüne uyup uymadığını siz değerlendirin; yalnız koddan okudum.
- Yazım anı birebir eşit iki faturada düzenleme ödemeyi yine kaydırıyor. Bunu yalnız duran sahte saatle ürettim.

**DENENMEYEN:** ekranlar, EDM iptali, tekrarlayan fatura ve kopyanın gider hesabı, 770'te duran boş türlü eski kalem, peşinli / çekli iptalde Bilanço karşılaştırması, Windows, hız.

**Yedek dalı:** `claude/ajan-255-dk-fatura-hesap` = 935a24a22. Rapor `docs/devir/2.5.5-DEVAM/dk-fatura-hesap-rapor.md`, betikler `docs/devir/2.5.5-DEVAM/dk-fatura-hesap/`. Ham günlükler yalnız `/root/destek-ortam/dk-fatura-hesap/*.log` içinde, depoda değil.
