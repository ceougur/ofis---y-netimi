# KİLİT PAKETİ raporu — S-T4-1 = A, S-KD2-3 = A, BM-T5-3, S-KD3-1 = a (2.5.1; taslak, adım adım yazılır)

Taban: `t251-kilit-taban` (d183d780 — çalışma dalı + D3 tur 1–5 birleşimi). Dal: `worktree-agent-a532fd824fd23d232`.

## 0. NASIL BOZULUR (koddan ÖNCE yazıldı; testler buradan)

Sınıf kısaltmaları: **K** = Dönem Kilidi günü (örneklerde 31.12.2026), **bağ** = faturaya bağlı tahsilat / ödeme (Kapatılacak Fatura), iade → asıl fatura, Mahsup Et, kart tahsilatı.
"Kilit anındaki durum" = BAŞ MİMAR OKUMASI: K'ye kadarki kayıtlar, bağsız ödemeler kendi tarihlerindeki sırayla, kilitten sonraki bağ HENÜZ YOKKEN.

### S-T4-1 = A (tek borç sırasının kilit sınırı)
| # | Bozulma | Beklenen (karar) | Test |
|---|---|---|---|
| t-1 | Kilitli dönemde iade (bağlı) + bağsız tahsilatla kapanmış faturaya kilitten SONRA bağlı tahsilat (tohum 11 eşdeğeri) — bağ, bağsız kapanışı kaydırır | A: bağ faturada 0 alır, tamamı bağsız gibi vadesi en önce gelen açık borca (kapatanlarda "Bağsız (kilitli dönemde kapanmıştı)"); 280,00 / 1.245,40; gecikmiş (≤19.01) 280,00; bakiye 1.525,40 | (a) |
| t-2 | Aynı biçim iadesiz (yalnız bağsız tahsilat kapatmış) — bugün doğru; düzeltme bunu bozar | değişmez (172,00 / 800,00) | (b) |
| t-3 | Kısmi: kilit anında açık kısım > 0; bağ bundan BÜYÜK — fazlası faturada kalır | bağ yalnız kilit anındaki açık kısmı kapatır, fazlası bağsız | (c-büyük) |
| t-4 | Kısmi; bağ açık kısımdan KÜÇÜK — düzeltme bağı gereğinden fazla keser | bağın tamamı faturaya | (c-küçük) |
| t-5 | Kilitten sonra Mahsup Et (ana belge kilitli dönemde) — mahsup kilit anındaki bağsız kapanışı kaydırır | mahsup da bağdır: yalnız kilit anındaki açık kısım | (d) |
| t-6 | Ödenecek (tedarikçi) yönü unutulur: alış faturası iade + bağsız ödemeyle kapanmış, kilitten sonra bağlı ödeme | aynı kural (A), aynı sayıların aynası | (e) |
| t-7 | Kilitten sonra kısmi POS iadesi, POS tahsilatı kilitli dönemde (S-KD3-1 = a) — kilitli dönemin kapanışı değişir | iade ayrı kalem (vade = iade günü); kilitli dönemde kapanan fatura açılmaz; kilitsiz dönemde S-SUR-1 = B AYNEN | (f) |
| t-8 | Kilit kaldırılınca kural sürer | kilit izi olmayan (ya da bağ anında kilit olmayan) bağ önceliği aynen (eşdeğerlik) | eşdeğerlik |
| t-9 | Kilitsiz veride davranış değişir (eşdeğerlik) | kilit izi olmayan her girdide sonuç birebir aynı | eşdeğerlik (tohumlu) |
| t-10 | Kilit aç → yeniden kilitle; kilidi geriye çekme / ileri alma | kural yazım anındaki kilitle (B12 — bugünkü düzen); BAŞ MİMAR 20:57 okuması (bağın TARİHİ) ile ayrışma ölçülür, düzen değişmek zorundaysa KODLANMAZ → KULLANICIYA SORULMALI | ölçüm |
| t-11 | Aynı gün birden çok bağ aynı faturaya | toplamları kilit anındaki açık kısmı aşmaz (ilk yazılan önce) | (g) |
| t-12 | Kart tahsilatı (taksit) kilitli dönemde bağsız kapanmış taksite | aynı ölçüm (kart bağları da `linkCap`) — gerileme yok | komşu (tyk-kilit-taksitli) |
| t-13 | Bağın silinmesi / değiştirilmesi (bağı kaldır → yeniden bağla) | bağın anı = düzeltmenin anı (O-1, bugünkü düzen); sonuç yeni anın kilidiyle | komşu (tyk-tur2a O-1) |
| t-14 | Silinenler'den geri yükleme / yedek geri yükleme / iki şirket | kuyruk saf işlev, girdi veri tabanından: geri yüklenen veri aynı sonucu verir; şirketler ayrı | komşu + (h) |
| t-15 | Eski sürüm (v2.5.0) verisi | v2.5.0'ın gerçek koduyla sınıf sınıf; fark yalnız S-T4-1 / S-KD3-1 sınıflarında | iş 5 |
| t-16 | Devir: tohum 11 farkı | D3 gerçek veri "BEKLENEN FARK (S-T4-1)" sayacı 0; açıklanmamış 0 | iş 6 |
| t-17 | Hız: ölçüm geçişi öğe başına ağır okuma ekler | kilit geçmişi toplu okunur (bugünkü önbellek); kuyrukta yeni geçiş yok | hız |

### S-KD2-3 = A (Kilidi Aç reddi) ve BM-T5-3
| # | Bozulma | Beklenen | Test |
|---|---|---|---|
| k-1 | Etkin Kural Farkı Düzeltme Fişi varken Kilidi Kaldır geçer → fark ikinci kez düzeltilir (602 / 519 iki kez) | 409 + dört alanlı Türkçe ileti; kilit DEĞİŞMEZ (veri tabanından); ikinci fiş yazılamaz | API |
| k-2 | Kısmi açma (kilidi geriye çekme) reddedilmez | KD3-4 (BAŞ MİMAR KABUL): etkin fiş varken HER açma (kilit geriye) reddedilir | API |
| k-3 | İleri alma / aynı güne yeniden kaydetme yanlışlıkla reddedilir | geçer (açma değil) | API |
| k-4 | Fiş ters kaydedildikten sonra Kilidi Aç hâlâ reddedilir | geçer | API |
| k-5 | Ret yalnız ekranda (istemci) — sunucuda yok | sunucu reddeder (yanıt kodu + gövde) | API |
| k-6 | Ekranda düğme etkin görünür, neden yazmaz | düğme pasif + görünür neden yazısı (kalıcı ürün kararı) | ekran senaryosu |
| k-7 | İleti iç kod / İngilizce / ISO tarih içerir | dört alan Türkçe; fiş numarası, tutar, dönem sayıyla | API + tarama |
| k-8 | Devir ön denetimi "Kilidi Açıp Yeniden Kilitleyin" iletisinin 1. adımı etkin fiş varken reddedilecek adımı söyler (BM-T5-3) | etkin fiş varken 1. adım "önce düzeltme fişini Ters Kaydet"; fiş yokken ileti AYNEN | devir testi |
| k-9 | İki kişi aynı anda: biri fişi ters kaydederken öbürü kilidi açar | ret kararı işlemin içinde, yazımla aynı anda okunur | API |
| k-10 | Ters kayıt da ters kaydedilmiş (fiş yeniden etkin) | etkin sayılır (ret) | API (postedRuleDiffCorrections tanımı) |
