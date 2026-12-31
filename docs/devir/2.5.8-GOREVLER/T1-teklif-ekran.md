# 2.5.8 / TEKLİF — ekran: teklif ve sipariş pencereleri

Ad: `teklif-ekran` · Dal: `ajan-258-teklif-ekran` · Taban: teklif-sunucu ajanının SÖZLEŞME commit'i (uzakta olduğu görülür). Sunucu ajanı AYNI ANDA yazıyor: yeni commit'lerini `git fetch origin claude/ajan-258-teklif-sunucu && git merge --no-edit FETCH_HEAD` ile alırsınız (her adımın başında); sunucu dosyalarına (`server/**`) dokunmazsınız, sözleşmede eksik ya da çelişki bulursanız rapora yazarsınız, kendiniz değiştirmezsiniz. Bir uç henüz yoksa ekranı sözleşmeye göre yazıp sahte yanıtla denersiniz; kabul, gerçek uçla koşulmadan yazılmaz. Önce `ORTAK-KOD.md`, `docs/devir/2.5.8-TEKLIF-PLANI.md` (tamamı), `plan-arastirma/teklif/harita-ekran.md`, sonra `docs/devir/2.5.8-DEVAM/teklif-sunucu/SOZLESME.md`.
2.5.8'in içindedir (S-258-6 = B, tek sürüm); çalışma dalına ana oturum alır. `hof-invoices.js`'te aynı anda KART A ve STOK-BANKA çalışıyor: orada yalnız `TABS` çevresi ve "+ Yeni" kaydı değişir.

## Yapılacak
1. **Yer** (S-258-47 = A): Fatura penceresinin üstünde Faturalar · Teklifler · Siparişler; "+ Yeni" menüsünde ve Hızlı Arama'da "Yeni Teklif". (31.12.2026 11.23: sol menü kalemini ana oturum ekledi, S-258-47 = C.) Bu pakette sol menüye kalem EKLENMEZ (menü sırası ve sığması testlerle kilitli).
2. **`client/assets/hof-teklif.js`**: liste (durum süzgeci, tarih, arama, alt TOPLAM, 200'er sayfa, PDF / Excel), form, belge görünümü. Kalem satırı sade yazılır: stoktan öneri (barkod + Enter, Tab), serbest satır, miktar, birim, fiyat, iskonto, KDV. Çalışan fatura formu ORTAKLAŞTIRILMAZ, ona dokunulmaz.
3. **Alıcı**: "Cariden Seç" ya da elle Firma / Ad Soyad, Yetkili, Telefon, E-Posta, Adres, İl, İlçe, Vergi Dairesi, Vergi No. Yalnız ad zorunlu.
3b. **Teklifsiz sipariş** (S-258-52 = A): Siparişler'de "+ Yeni Sipariş"; aynı form, üstte cari seçimi (fatura formundaki gibi, zorunlu; elle alıcı alanları görünmez), tarih adı "Sipariş Tarihi", geçerlilik yok, "Kaydet". "+ Yeni" menüsüne ve Hızlı Arama'ya yalnız "Yeni Teklif" konur.
4. **Koşullar**: Teklif Tarihi, Geçerlilik Tarihi (hazır 15 gün), Ödeme Koşulu, Teslim, Not. Döviz seçilince "Kur" kutusu çıkar ve İSTEĞE BAĞLIDIR (sözleşmedeki `rate`; boş kaydedilir, uyarı yok). Listede alt TOPLAM para birimi başına ayrı satırdır (`totals.byCurrency`).
5. **Kabul penceresi**: önerilen cari(ler) adı, telefonu, vergi no'suyla; "Yeni Cari Aç"; kalem miktarları düşürülebilir; "Kaydet" ve "Kaydet ve Hemen Faturala". Süresi dolmuşsa soru.
6. **Sipariş görünümü**: Sipariş / Faturalanan / Kalan kolonları, bağlı faturalar (tıklayınca açılır), "Taslakta" bilgisi, "+ Tahsilat" (bugünkü pencere, açıklaması dolu), Kalanı Kapat / Yeniden Aç. "Faturaya Dönüştür" düğmesi `HOF.invoices.fromOrder(id)` çağırır; bu işlev teklif-fatura ajanının işidir, o gelene kadar düğme pasif ve nedeni yazılı durur (yayına böyle çıkmaz).
7. **Paylaşma**: PDF, Excel, Yazdır, WhatsApp, E-Posta: fatura penceresindeki kalıp (dosya iner, hazır metinli sohbet açılır). Metin tarihe uygun: "15.01.2027 tarihine kadar geçerlidir."
8. **Görünmezlik**: `LEDGER_PATHS`, `ARCHIVE_READ_PERMISSIONS`, `ARCHIVE_WRITE_FLAGS`, yetki gizleme kuralı, arşiv yılında salt okunur.
9. **"Siparişte" bilgisi** (S-258-46 = A): açık siparişi olan üründe Stok listesinde / kartında ve teklif ile fatura formunun ürün önerisinde "Elde 10 · Siparişte 8 · Kalır 2". Sayı sunucunun alanından gelir, ekranda hesaplanmaz; açık siparişi olmayan üründe hiçbir şey değişmez; satışı durdurmaz.
10. **Kılavuz metni** (HTML'e DOKUNULMAZ): `docs/devir/2.5.8-DEVAM/teklif-ekran/KILAVUZ.md`; yeri 13. Fatura içinde, e-Fatura başlığından önce.

## Görünüm
1366 × 768'de kaydırmadan başlık + ilk kalemler görünür; 390 × 844'te yana taşma yok (kalem satırı karta dönüşür). Kolonlar kendi sınıfıyla (`.hof-inv-lines`'ın `nth-child` genişlikleri kullanılmaz). Yeni düğme ve kutular komşusuyla aynı görünür (ders 57), hesaplanmış stille tutulur.

## Testler
`test/e2e/senaryo-teklif-258.mjs`: gerçek tıklama, insan hızı ve Tab ile: elle yazılan firmaya teklif → PDF / Excel → kabul (yeni cari) · cariden teklif → kabul · teklifsiz sipariş ("+ Yeni Sipariş", carisiz kaydedilemez) · aynı adlı iki kişi · ret ve geri alma · süresi dolmuş · yetkisiz kullanıcı · lisansı bitmiş ofis · iki kullanıcı aynı teklifte. Dört yere yazılır (package.json, ci.yml adımı, `--beklenen`, release.yml).
Dokunmadan Kaydet: teklif ve sipariş pencereleri için yeni adım ve `test/duzenleme-pencereleri.test.mjs` satırı. Ayrıca yazim-duzeni, insight, banka-210-arayuz, asset-version, senaryo-211 (gezintiye yeni pencere eklenir, elle koşulur), senaryo-215, senaryo-ana-ekran-256 yeşil.

## YANITLAR (ana oturum doldurdu)
- S-258-47 = C (önce A idi; kullanıcı 31.12.2026 11.23'te değiştirdi, AYNEN: "teklif modülü için sol menüde bir ikon olacaksa, banka ikonunun altına koyalım" · "fatura penceresinin üstünden de yapılabilsin. orda da kalsın buton") · Teklifler nerede açılsın?: Fatura penceresinin üstünde Faturalar · Teklifler · Siparişler KALIR, + Yeni menüsünde de Teklif olur; ayrıca sol menüde Banka simgesinin hemen altında Teklif simgesi (ana oturum yaptı, d70c4c4f9).
- S-258-52 = A (öneri; AYNEN "a şıkkı") · Teklif yazmadan sipariş: Siparişler'de "+ Yeni Sipariş" de olsun, aynı form, cari baştan seçilir.
- S-258-46 = A (öneri) · Siparişteki mal stokta nasıl görünsün?: Ürünün yanında "Elde 10 · Siparişte 8 · Kalır 2" yazsın; satış durmaz.

