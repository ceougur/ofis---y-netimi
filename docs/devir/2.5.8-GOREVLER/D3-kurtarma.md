# 2.5.8 / KURTARMA — silinen kayıt geri gelsin (15/4, 15/1, 15/6, 15/2, 15/3)

Ad: `kurtarma` · Dal: `ajan-258-kurtarma` · Taban: KART C, DEVİR-FATURA ve TEKLİF fatura bağı birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. PARA ÇEKİRDEĞİ (15/1, 15/6, tek taksit, mahsup). GÖÇ YOK: silinen satırların önceki hâli Silinenler'in var olan içeriğine yazılır.
1. adım (15/4) para çekirdeği değildir ve hiçbir paketi beklemez; ana oturum onu tek başına, daha erken bir taban commit ile de verebilir ("YALNIZ 1. ADIM" yazarsa öbür adımlara dokunulmaz).
Plan: `plan-arastirma/isler/kurtarma/plan.md` (tamamı; engellerin bugünkü cümleleri tabloda). `deneme.patch` ürün kodu DEĞİLDİR, yolu gösterir: engel denetimleri ve POS kolu onda yok.

## Sıra (her adım ayrı commit)
1. **15/4**: Silinenler'de sınır kalkar; arama (numara, ad, tutar, tarih), Tür, Kişi, iki tarih, sayfalama. Tür listesine Cariler, Çek / Senet, Stok, Şüpheli Alacak, Teklif, Sipariş; cari hareketi "Tahsilat ve Kasa"da da çıkar. Sorgusuz istek bugünkü diziyi döner. Bileşenler Değişiklik Geçmişi'yle aynı görünür (ders 57).
2. **15/1** (S-258-31): silinen kaydedilmiş fatura kendi numarası, tarihi ve bütün etkileriyle döner. Plandaki yedi engelin hepsi HİÇBİR ŞEY yazılmadan önce denetlenir; cümle: ne oldu, neden, ne yapmalı. Sıra numara → kilit → tarih sırası olarak kalır. "Müşteriye İade Edildi" ile silinen POS'lu fatura da döner. 2.5.7 ve öncesinde silinen fatura bugünkü gibi "İptal Edildi" döner ve satırında bu yazar.
   Siparişten yazılmış fatura: kalan kendiliğinden düşer (plan `2.5.8-TEKLIF-PLANI.md` kural 3); o miktar bu arada başka faturayla kapanmışsa kural 6'nın sorusu sorulur ("Yine de Geri Yükle"). Siparişte karşılığı kalmayan satır (silinmiş, ürünü ya da birimi değişmiş) bağsız döner. Geri yüklenen fatura aynı gün yazılmış öbür kayıtlar arasındaki ESKİ yerine döner (bekleyen avans yer değiştirmez).
   Geri yüklenen İADE faturası, silinmeden önce kestiği kartlara yeniden dağıtılır ve ondan sonraki iadeler S-258-68 = A ile yeniden paylaştırılır (tabanda var: `server/lib/return-recut.mjs` `recutLater`; iptal ve silme yollarındaki gibi çağrılır). Asıl faturası taksitliyse S-258-62 = A: yalnız kendi işinin kartı.
   Tabandaki yeni kurallarla birlikte (ORTAK-KOD "Beşinci dalga"): geri yüklenen fatura da S-258-77 = A'ya girer (eski sırasını korur, sonraki iadeler yeniden paylaştırılır); kaporalı taksitli fatura aynı kaporayla, Tekrarla kurulu fatura aynı kuralla döner; yıl kapandıktan sonra yazılmış iade silinip dönünce kart ve kilit kalkınca kesilecek payı aynı olur (S-258-76 = A). Silme penceresinin "numara kullanılmış sayılır" sözü ve Silinenler'deki "İptal Edildi olarak döner" cümlesi yeni davranışa göre yazılır.
3. **15/6** (S-258-33): carisi silinmiş stok satışı "Önce cariyi geri yükleyin" der, yarım dönmez.
4. **15/2** (S-258-32): birlikte silinenler tek satırda; "Hepsini Geri Yükle": dönebilen döner, dönemeyenin yanında nedeni yazar. Yalnız toplu fatura silmede.
5. **15/3** (S-258-34): tek taksit, kaldırılan mahsup, banka hesabı, POS tanımı, boş taksit grubu Silinenler'e girer ve döner. Personel kartı 30 gün durur, sonra gerçekten silinir (belgelerin 30 gün yolu); satırını yalnız personel özlük yetkisi olan görür, sayısı ve adı başkasına, geçmişe, Destek Dosyası'na sızmaz.
   Belgeler arası: 15/5 (yedekten tek kayıt) YAPILMAZ (S-258-40 = A).

## YANITLAR (ana oturum doldurdu)
- S-258-31 = A (öneri) · Silinen kaydedilmiş fatura nasıl dönsün?: Kendi numarası ve tarihiyle, bütün etkileriyle dönsün. Engel varsa (dönem kilitli, numara başka faturada, o ayın KDV'si mahsup edilmiş) program nedenini yazsın.
- S-258-32 = A (öneri) · Birlikte silinenlerden biri dönemezse?: Dönebilenler dönsün (4.000 ve 1.500); dönemeyenin yanında nedeni yazsın.
- S-258-33 = A (öneri) · Müşterisi de silinmiş satış: Program "Önce cariyi geri yükleyin" desin. Tahsilat, çek ve faturada bugün zaten böyle.
- S-258-34 = A (öneri) · Silinen personel kartı: 30 gün Silinenler'de dursun, sonra gerçekten silinsin; yalnız personel yetkisi olan görsün.
- S-258-40 = A (öneri) · Yedekten tek kayıt geri alma: Şimdilik Silinenler yetsin; yedekten tek kayıt alma, bir müşteri isteyince ayrı iş olsun.

## Bitti ölçüsü
- Yeni testler: `test/silinenler-arama-258.test.mjs`, `test/fatura-geri-yukle-258.test.mjs`, `test/birlikte-geri-yukle-258.test.mjs`, `test/silinenler-yeni-turler-258.test.mjs`, e2e `senaryo-silinenler-258` (dört yere yazılır: package.json, ci.yml adımı, `--beklenen`, release.yml). İkiz üretecine yeni yollar: `fatura-`, `pesin-taksitli-`, `alis-`, `iade-sil-geri`, `tek-taksit-sil-geri`, `mahsup-kaldir-geri`, sipariş faturası.
- Rastgele ikiz: en az 200 dizi, iki tohum; sil → geri yükle ile hiç silinmemiş kuruşu kuruşuna aynı (bakiye, Gecikmiş, ekstre sırası, kart, Kasa, stok, fiyat, stok değeri, Ana Defter). Ayrılan dizi ancak karar numarasıyla istisnadır, sayısı yazılır.
- "Nasıl bozulur?" planın dört listesi + devredilmiş dosyada yeni yılın faturası + Devri Yenile oturumu + iki kişi aynı anda + iki kez sil–geri yükle + yarıda kesilme.
- Beklentisi BİLEREK değişen beş test planda adıyla yazılı (S-258-31 = A); başkası değişmez.
- Komşular: planın listeleri + bütün mutabakat ve güvenilirlik testleri (ders 60) + devir testleri. 5.000 silinmiş satırda liste ≤ 1 sn.
