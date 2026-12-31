# 2.5.8 / WHATSAPP — bağlantı kendiliğinden yenilensin (16/1) ve eşitleme yazısı (16/2)

Ad: `whatsapp` · Dal: `ajan-258-whatsapp` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `docs/devir/2.5.8-GOREVLER/ORTAK-KOD.md` okunur.
Bu iş ayrı dalda ve TEK BAŞINA yayımlanabilir kalır: başka 2.5.8 paketinin koduna bağlanmaz. Son gün 16.02.2027; iç hedef Ocak ortası.

## Ne yapılacak
Ayrıntı ve gerekçe: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/whatsapp/plan.md` "16/1" ve "16/2" (tamamı okunur).
1. KAPICI (`bulut/kapi/wa-bagla.mjs`): imzalı uç `POST /v1/ofis/<ofis>/wa/yenile`. `ofisIstegi` + geçerli lisans + `hizDenetle`; Meta'ya `fb_exchange_token`, sonra `debug_token` (geçerli mi, iki WhatsApp izni var mı). Yanıt `waSifrele` ile şifreli + `expires_in`. Kovaya ve günlüğe hiçbir şey yazılmaz. Bağlama yanıtına da `expires_in` eklenir.
2. PROGRAM (`server/lib/whatsapp/connection.mjs`): `renewIfDue()`. Koşul: "WhatsApp'ı Bağla" ile bağlı, lisans yazılabilir, süre dolmamış, bitişe ≤ 30 gün, son denemeden ≥ 24 saat. Yeni anahtarla bir okuma tutarsa TEK yazımda anahtar + bitiş değişir; arada kayıt değiştiyse yazılmaz; tutmazsa eskisi aynen kalır, ertesi gün yeniden denenir.
3. ZAMANLAMA (`queue.mjs` bakım turu + günde bir tarama): az açılan ikinci şirket (002) de yenilenir.
4. "Bağlantıyı Sına" 30 günü beklemeden yenilemeyi dener (anahtar ≥ 24 saatlikse); yenileme düşse de sınama sonucu değişmez.
5. EKRAN (`client/assets/hof-whatsapp-ayar.js`): Bağlantı Süresi "… tarihine kadar · kendiliğinden yenilenir"; deneme düştüyse kısa neden + "her gün yeniden denenir". Son 7 gün uyarısı, Süresi Doldu ve Yeniden Bağla aynen. Başarıda bildirim yok, işlem geçmişine tek satır.
6. 16/2: aynı numara yeniden bağlanınca Meta 135000 derse ve ilk bağlanışta eşitleme tutmuşsa "ilk bağlanışta yapıldı, yeniden gerekmiyor"; ilk bağlanışta tutmadıysa ya da başka hata koduysa bugünkü uyarı.

## Bağlayıcı kararlar (AYNEN)
- WhatsApp yenilemesi 16.02.2027'den ÖNCE yayında; canlı kapıcıya yükleme ayrıca kullanıcı onayı ister — ajan canlı hiçbir servise istek göndermez, dağıtım yapmaz.
- BAŞ MİMAR YORUMU (dar kontrolde değerlendirilecek): eski anahtar kapıcıya yalnız HTTPS içinde gider; bugün Meta'ya da öyle gidiyor.
- "KİME KAÇ KEZ" ilkesi değişmez; bu iş ileti göndermez. Uçsuz (eski) kapıcı "uç yok" sayılır: 200 + HTML başarı değildir.

## BEKLER
20 (Meta arızasında seyrek sorma; S-258-24), ET-39 (yurt dışı numaranın sonundaki "(2)" ve "-12"; S-258-22), ET-51 (gönderim kaydı bozulunca program açılsın; S-258-23): kullanıcı yanıtı "YANITLAR"da yazılı değilse dokunulmaz.
Planlar: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/whatsapp/plan.md` (20) · `…/isler/rapor-ek/plan.md` (ET-39, ET-51). Her biri ayrı commit; 16 bunlarsız da tek başına yayımlanabilir kalır.
ET-51'in e-Belge yarısı (aynı soru, S-258-23; ayrı commit): kullanım kaydı bozulunca program açılmıyor (denendi: `…/isler/son-ad-stok/plan.md` S7a, `s7.mjs`, `s7c.mjs`; ana oturum yayın kodunda gördü). Dosya kenara alınır, sayaç şirketlerden yeniden kurulur, yönetici bir kez bilgilendirilir. Yer: `server/lib/einvoice/kullanim-defteri.mjs` openUsageLedger. S4 (27.10.2026) durur: Yedekten Geri Yükle ve Şirket Verisini Sıfırla sayacı etkilemez. Dosya taşıyan test yazıldığı gün Windows'ta koşar (ders 48).

## YANITLAR (ana oturum doldurdu)
- S-258-24 = A (öneri) · Meta'ya günde 2.000 soru: Meta "hayır" dedikçe program daha seyrek sorsun, en çok 10 dakikada bir. Asıl neden, bilgiler gelince ayrıca aranır.
- S-258-22 = A (öneri) · Yurt dışı telefonun sonundaki ek: Sondaki "(2)" ya da "-12" numaraya katılmasın, ileti doğru kişiye gitsin.
- S-258-23 = A (öneri) · Bozulan kayıt yüzünden program açılmıyor: Program açılsın. WhatsApp kaydı bozulduysa yalnız gönderim kapalı dursun, nedeni yazsın; yönetici tek düğmeyle açsın, kimseye ikinci kez ileti gitmez (tek istisna: aynı gün şirket eski bir yedekten de geri yüklendiyse). e-Fatura sayacı bozulduysa program onu kayıtlarınızdan yeniden kursun.

## Bitti ölçüsü
`test/whatsapp-yenileme-258.test.mjs` ve `test/kapi-wa-yenile-258.test.mjs` planda sayılan bütün hücrelerle; whatsapp-w7-bagla-248'e dört hücre. Sahte Meta dolmuş anahtarı ve başka uygulamanınkini reddeder (ders 61). Planın "Komşular" listesi yeşil; adı planda geçmeyenler: whatsapp-213, eh3-yurt-disi-numara-254, whatsapp-w3-saklama-250, whatsapp-u5-teslim-denemesi-gocu-248, whatsapp-tur1-bildirim-yolu-250, whatsapp-w5-sablon, whatsapp-w1a-goc-250, whatsapp-tur3-250, whatsapp-bs1-hata-kodu-250, whatsapp-g1-graph-surum-250. Ekran görüntüsü: Bağlantı Süresi'nin üç hâli (yenilenir, deneme düştü, son 7 gün).
Raporda ayrıca: canlıya yükleme adımları (sıra: önce kapıcı, sonra yayın), geri alma yolu, ilk gerçek sınamanın adımları (planın "İLK GERÇEK SINAMA" bölümünden, tarihleriyle).
