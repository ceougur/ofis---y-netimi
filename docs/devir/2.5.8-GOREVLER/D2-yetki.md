# 2.5.8 / YETKİ — kimin neyi gördüğü (11, ET-52, ET-30)

Ad: `yetki` · Dal: `ajan-258-yetki` · Taban: MOBİL, KART A ve DEVİR-BELGE birleştikten sonraki commit (ana oturum verir; aynı uçlar). ÖBÜR OTURUMDA yazılıyor (31.12.2026; tabanı ve teslim düzeni `OBUR-OTURUM.md` "ÜÇÜNCÜ İŞ"): burada ajan başlatılmaz. Önce `ORTAK-KOD.md` okunur. Para çekirdeği DEĞİL. GÖÇ YOK (not ve görev kaydının sayfası, 2.5.6'da görevde olduğu gibi var olan alanda saklanır; saklanamıyorsa durup yazın).
Planlar: `plan-arastirma/isler/kart-ekran/plan.md` "11" (`is11` taraması) · `…/rapor-ek/plan.md` "ET-52" ve "ET-30".

## Sıra (her adım ayrı commit)
1. **11** (S-258-19): Taksit Kartlarını Görme yetkisi olmayan kişi taksit kartının adını, tutarını ve sıradaki taksidi HİÇBİR yanıtta görmez; Bakiye ve Gecikmiş Borç görünür. Yalnız ekranda gizlemek yetmez: bütün GET uçları ayırt edici ad ve tutarla taranır, izinli yerler testte adıyla yazılır. Yetkili kişinin yanıtı önce / sonra aynı. PDF, Excel, Hızlı Arama, zil, İşlem Geçmişi, mobil de.
2. **ET-52** (S-258-20): (a) şirket kutuları boş kişi hiçbir şirketi göremez; giriş ekranı ne olduğunu ve kime başvuracağını yazar; en az bir yönetici her zaman bütün şirketleri görür (kimse kilitlenmez) · (b) Birleşik Rapor yetkisi olan muhasebecide düğme görünür · (c) avukat, yıl devredilince "geçen yıl arşivde" notunu görür. Beklentisi değişen: kucuk-255 E12-8 (S-258-20 = A).
3. **ET-30** (S-258-21): aynı dosya numarası iki sayfadaysa yeni yazılan görüşme notu, telefon ve haciz yalnız kendi kişisinde görünür; eskiler ikisinde de kalır, yanında "kime ait olduğu belli değil" yazar. Sil / geri yükle, sayfa yeniden yükleme, sayfa adı değişmesi, devredilmiş dosya. 2.5.6'nın görev çözümüyle (S-256-8) aynı yol.

## YANITLAR (ana oturum doldurdu)
- S-258-19 = A (öneri) · Taksit yetkisi olmayan personel: Taksit kartının adı, tutarı ve sıradaki taksit gizlensin; Bakiye ve Gecikmiş Borç görünsün (müşteriye borcunu söyleyebilsin).
- S-258-20 = A (öneri) · Yetkide üç küçük açık: Üçü de düzelsin. Kutusu boş kişi hiçbir şirketi göremez; böyle bir personeliniz varsa güncellemeden sonra kutusunu işaretlersiniz.
- S-258-21 = A (öneri) · Aynı dosya numarası iki kişide: Yeni yazılanlar yalnız kendi kişisinde görünsün. Eskilerin sahibi bilinmiyor; ikisinde de kalsın, yanında "kime ait olduğu belli değil" yazsın.

## Bitti ölçüsü
- Yeni testler: `test/taksit-yetkisi-258.test.mjs` (bütün uçların taraması kalıcı), `test/not-sayfasi-258.test.mjs`, `test/yetki-257.test.mjs` yanına ET-52 satırları. Her rol (yönetici, muhasebe, avukat, personel) × şirket kutusu dolu / boş.
- "Nasıl bozulur?": son yöneticinin kutusu boşaltılır · yetki açık pencerede kaldırılır · iki şirketli kişi · uzak (mobil) cihaz · yetkisiz kişinin eski bağlantısı · liste toplamı gizlenen tutarı ele verir.
- Komşular: yetki-257, yetki-243-muhasebe-finans, sirket-yetkisi-adres-254, kayit-gecmisi-yetki-255, gorev-sayfasi-257, gorusme-notu-255, mobil testler; e2e senaryo-kucuk-255.
