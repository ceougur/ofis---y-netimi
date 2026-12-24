<!-- dk-go-3 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T12:21:41 UTC) -->

YÜKSEK / ORTA bulgu VAR (YÜKSEK 0, ORTA 5, DÜŞÜK 3). İncelenen t255-go-2 (05e92aa28); önceki kod 89abbb2ad ayrı kopyada. ORTA'lar gerçek programda üretildi; 4 dışındakiler iki kodda yan yana koşuldu (4'ün eski cümlesi farktan).

1. ORTA (Z2) — hof-accounts.js:1298. Düzelt'te kutu kaldırılınca yazılan avans tutarı yanlış. Ödeme 9.000, sonradan 4.000 açık borç: cümle "9.000,00 TL … avans olarak kalır" der, kayıttan sonra avans 5.000. Tutar 9.000 → 5.000 yapılıp kutu kaldırılınca da 9.000 der, avans 5.000. Eskide cümle yoktu. Öneri: ikinci yarı tutar söylemesin.
2. ORTA (Z2) — :1625. İki ters cümle Kaydet'e kadar birlikte durur. Borç 3.000 (20.10); 12.000 işaretli → tutar 2.000 → tarih en son 16.10: "…tamamı gider karşılığı yazılır, sonraki tarihli borcunuz açık kalır" + "…açık borcundan başlayarak kapatır". Eskide ikincisi yok. Öneri: kapama notu açık borç yanıtında ve yazarken de tazelensin.
3. ORTA (Z4, turun kendi kararına aykırı) — :1516. Toplu pencerede yanıtı düşen denemeden sonra tür ve kutu sessizce sıfırlanır: Yakıt seçilen 3.000, yeniden işaretlenip basılınca Diğer Giderler yazıldı. Eskide tür duruyor ama pencere çıkmazdaydı. Öneri: bu dalda da seçimler korunsun.
4. ORTA (Z5) — expense-payment.mjs:138. Devredilmiş dosyada her ödemeye "Devri Yenile'yi kullanın" der; Müşteri carisinde oturumda da "Müşteri carisi" diye yazılamaz (S-KS35-3). Çek ve faturaya bağlı fazlalık da oturumda yazılamıyor. Öneri: bu nedenler 'devir'den önce sınansın.
5. ORTA, seyrek (Z1) — :1378. İlk borç yanıtı düşer, kutu işaretlenir, tarih değişir, ikinci yanıt gelmeden Kaydet: işaret kaybolur. Yeni: karşılık yok, bakiye −1.000; eski: karşılık 2.000, bakiye −3.000.
6. DÜŞÜK: (a) tek ödemelik pencerede "Önceki denemeniz kaydedilmişti" hiç görünmez; (b) Müşteri'ye dönmüş, karşılığı 0 olan ödemede "karşılığı da değişir" der, değişmez; (c) işaretsiz 12.000 ve sonraki 3.000 borçta 9.000'lik avans söylenmez (eskide avans cümlesi vardı).

İDDİALAR
- Z1 KISMEN (5 dışında; eşitte gizli, 1 kuruş fazlada görünür). Z2 ÇÜRÜDÜ (1, 2). Z3 DOĞRU (dokunmadan kaydet dört hâlde veriyi değiştirmedi).
- Z4 ÇÜRÜDÜ (3); çift karşılık, çıkmaz, kayan seçim yok. Z5 KISMEN: Tedarikçi / Diğer'de iki yol da doğru, mutabakat tamam; 2.5.4 ile ve bu kodla devredilmişte aynı.
- Z6 DOĞRU; faturadan ödemede metin de değişti, doğru. Z7 yalnız kod okundu.
- Z8: gider-formu 1, 2 ve 5'i, senaryo 3'ü, toplu testi 4'ü geçirir.

KARAR ÇELİŞKİSİ: anahtar sözcükle arandı, eski karara aykırılık yok; 4 yalnız S-KS35-3 ile uyuşmuyor. KULLANICIYA SORULMALI: yok. DOĞRULANMADI: yok.
SONRAKİ SÜRÜME: toplu pencerede yalnız Yazılamayanlar kalınca hiçbir cümle çıkmaz (eskide de aynı); yenileme de düşerse "hiçbiri yazılmadı" görünmez (eskide koşulmadı).
DENENMEYEN: devredilmiş ana şirket (001; ikinci şirkette denendi) ve devredilmiş dosyanın ekranı; açılış bakiyesiyle alacaklı cari (betik kuramadı); iade seçimi; faturaya bağlı ödemede dokunmadan kaydet; çok banka hesabı; 4+ değişen ödemenin adı; telefon sayfası; takvim kartının ekranı; Windows; tam npm test ve paketin testleri.

Rapor: /home/user/ofis---y-netimi/.claude/worktrees/agent-a10f7dd833dff5f9d/docs/devir/2.5.5-DEVAM/dk-go-3-rapor.md
Betik, çıktı ve resimler: /root/destek-ortam/dk-go-3/ (betik/, *.log, resim/; önceki kod eski/)
Yedek dalı claude/ajan-255-dk-go-3, uç 4dc6279a2; süren koşum yok.
