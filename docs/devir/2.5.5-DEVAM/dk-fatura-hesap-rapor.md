# DK fatura — HESAP (t255-birlesim-4 = 53343c969; önceki kod t255-birlesim-3 = 7e184a2b3)
**YÜKSEK / ORTA bulgu YOK.** İki DÜŞÜK. Süren koşu yok.

## DÜŞÜK
**D1 — Cari değiştirilen stoklu faturanın İKİNCİ düzenlemesi stok kartındaki yerini kaybeder** (H5'e ve "cari değişirse … stok yerinde kalır" kararına aykırı).
Örnek (aynı gün 02.02): A'dan stoklu alış 10, müşteriye satış 4. (1) alışın carisi B yapılır → stok kartı `+10 → 10, −4 → 6` (doğru). (2) aynı fatura yalnız notu değiştirilip kaydedilir → `−4 → −4, +10 → 6`.
Neden: `server/routes/invoices.mjs:1371` stokun yerini cari satırının anından okur; cari değişince o satır yeni ana yazılmıştır. Önceki kodda stok satırı daha ilk düzenlemede sona kayıyordu (`−4, +10`); gerileme değil, yarım kalan düzeltme. Miktar, bakiye, maliyet değişmez (yıllık ortalama); yalnız ara bakiye ve sıra.
En küçük düzeltme: stok için an, faturanın kendi stok hareketinden (yoksa cari satırından) okunur.
**D2 — Geçen yılın belgesi, Aralık mahsupsuz ama SONRAKİ ay mahsupluyken iptal edilir; 391 / 191 artığı kalır** (H2 / H3'ün kenarı; S-255-1'in metnine uygun).
Örnek: 10.11.2026 satış 1.000 + 200, Kasım mahsuplu; Aralık'ta KDV hareketi yok (mahsup zaten yapılamaz); Ocak 2027 mahsuplu; 10.02.2027'de iptal kabul edilir, ters kayıt 31.12.2026. Sonuç 391'de 200 borç; Şubat ön izlemesi devreden 0, uyarı yok; Aralık'a mahsup "Sonraki ay(lar) mahsup edilmiş" diye reddedilir.
Eski ↔ yeni: artık iki kodda da aynı (391 200; alışta 191 −200). Fark: eskide mahsup listesinde Kasım "Güncel Değil" idi, yenide bütün satırlar güncel; uyarı yalnız KDV Özeti'nde ("Mahsup Edilmemiş Ay" Aralık 2026). Alışta da böyle.
Yer: `server/routes/invoices.mjs` assertCancelYear yalnız Aralık'ın mahsubuna bakar. Yol var: sonraki mahsupları geri al, Aralık'tan başlayarak yeniden yap.

## İddialar
- H1 TUTTU: kendi üretecim, 10 tohum (yıl içi 2, 3, 4, 12; yıl geçişi 101–103, 111–113) hata 0; ayrıca 1 ve 11 betiğimin geçersiz faturasıyla koptu, 5 ve 13 süre sınırına takıldı (sonuç değil). Her iptalde önceki günlerin mizanı, Gelir Tablosu, Bilançosu ve KDV Özeti ayları iptalden önceki fotoğrafla, dosyanın sonu hiç kesilmemiş ikizle karşılaştırıldı. Formda peşin / çekte yalnız para ve cari hesapları kıyas dışı (bilinen).
- H2 TUTTU, kenarı D2: mahsup fişi = elle yürütülen zincir = KDV Özeti; hiçbir fiş 'Güncel Değil' olmadı. Dönemi Ocak'a bırakılmış Aralık alışı Ocak mahsubundan sonra iptal edilince azalış Şubat mahsubunda bir kez düşüyor.
- H3 TUTTU, kenarı D2: iptalli dosya ↔ ikizi: bu kodla 25 tohum (25 devir, 23 Devri Yenile, 25 ikinci devir), v2.5.4'ün gerçek koduyla devredilmiş 22 tohum (22 / 21 / 22): hata 0. Aralık mahsuplu 19 iptalin hepsi 409, mizan değişmedi. Sonraki ay da mahsupluysa ret cümlesindeki 'Aralık'ı geri al' adımı önce Ocak'ı geri aldırır (kendi cümlesiyle).
- H4 TUTTU: v2.5.4'ün gerçek koduyla 6 dosya (67 iptal, 30 sil, 27 geri yükleme, ters kaydedilen masraf, mahsup, kilit), 339 ölçü: bütün sayılar aynı, mutabakat yeşil. Farklı çıkan yalnız yazı: 191 dönem etiketi ve Gider Raporu'nun önceki paketteki 'Gider Ödemesi' kolonu.
- H5 TUTTU, D1 dışında: 148 tohum (150'nin 2'si betiğimin geçersiz tutarıyla koptu; ilk 40'ın 7'sinde yalnız yaşlandırma raporu farklıydı: betik iki fotoğraf arasında günü ilerletiyordu, düzeltilince sonraki 108'de fark yok; rastgele cari; peşin, çek, ciro, taksit, iade, döviz, şüpheli), her fatura düzenlenir: açıklar, ekstre, kasa, stok, kart, mizan, şüpheli aynı. Önceki kodda aynı betik 10 tohumda 15 fark. Düzenlemesiz 35 dosyada iki kodun çıktısı bayt bayt aynı.
- H6 TUTTU (sunucu): 13 tür değeri denendi; finance 780, other 770, boş / tanınmayan 770.90, demirbaş 255, komisyon 653; Gider Raporu toplamı 1.300 = defter.
- T1: 9 mutanttan 3'ü öldü. Paketin beş testinde YAŞAYAN: KDV Özeti'nde neti 0 olan ay süzgeci (tax.mjs months), İşlem Kartı süzgeci (movements.mjs), kilit alanında cancel_date (integrity-scope.mjs), devir dönem haritasının K sınırı (plan-reader.mjs), ilk satır yerine son satırın anı, iade kaleminin hesabı. Son ikisi ve K sınırı bu verilerde eşdeğer olabilir. Öbür test dosyalarının yakalayıp yakalamadığı DENENMEDİ.
## Karar çelişkisi
GECMIS-KARARLAR, 2.* iş listeleri, BANKA-MODULU-PLAN ve C7B tasarımı düzenli ifadeyle arandı (baştan sona okunmadı): aykırı karar bulunmadı. KG-7 ('191 belge tarihinde kalır') ve F-06 (760 / 770 / 780) ile uyumlu.
## KULLANICIYA SORULMALI (D2)
Kasım faturasını Şubat'ta iptal ediyorsunuz; Aralık'ın KDV mahsubu yok ama Ocak'ınki yapılmış. A: Program iptali durdursun, 'önce Ocak mahsubunu geri alın' desin. B: İptal olsun, mahsup penceresi 'Aralık mahsup edilmeli' diye uyarsın. C: Uç durum böyle kalsın (BİLİNEN SINIR). Öneri: C bu sürümde, B sonraki sürümde (KDV Özeti zaten uyarıyor).
## SONRAKİ SÜRÜME
D1, D2, yaşayan mutantların testleri.
## DOĞRULANMADI
Gelen e-Fatura içe aktarılınca stoksuz kalem kullanıcı seçmeden 'Diğer Giderler' / 770 olur (invoices.mjs:6631; önceki kodla aynı) — S-MMI-4'ün 'boş tür 770.90'a' sözüne uyup uymadığı; yalnız koddan okundu. Yazım anı tam eşit iki fatura (sahte duran saat) düzenlenince ödeme yine kayar; gerçek saatte üretilmedi.
## DENENMEYEN
Ekranlar; e-Belge (EDM) iptali; tekrarlayan fatura ve kopyanın gider hesabı; türü boş ve 770'te duran eski kalem (v2.0.15–v2.5.4 arasında bakılan 7 sürüm böyle kalem yazmıyor); üç ve daha çok yıl; stok hareketi olmayan Bilanço karşılaştırması peşinli / çekli iptalde; Windows; hız.
