# 2.5.8 / WHATSAPP — rapor

Taban 5e0fc9d3e · dal `ajan-258-whatsapp` (yedek `claude/ajan-258-whatsapp`). Durum: BİTTİ. Göç yok, yeni paket yok, canlı servise istek yok.

## 1. Sonuç
| İş | Commit | Ne oldu |
|---|---|---|
| 16/1 + 16/2 | 629b82732, ed5834491 | "WhatsApp'ı Bağla" ile bağlı ofisin süresi bitişe 30 gün kala kendiliğinden uzar (günde en çok bir deneme; Bağlantıyı Sına hemen dener). Aynı numara yeniden bağlanınca eşitleme adımı "tamamlanamadı" değil, "ilk bağlanışta yapıldı, yeniden gerekmiyor". TEK BAŞINA yayımlanabilir |
| 20 (S-258-24 = A) | 6bb46bb4b | Meta "hayır" dedikçe 1, 2, 4, 8, en çok 10 dakikada bir sorar |
| ET-39 (S-258-22 = A) | 27d2e1cfa | Yurt dışı numaranın sonundaki "(2)" / "-12" numaraya katılmaz; Veri Sağlığı doğru yurt dışı numarayı geçerli sayar |
| ET-51 (S-258-23 = A) | 7bf465014 | WhatsApp gönderim kaydı bozuksa program açılır, yalnız gönderim kapalıdır; düğme: Bozuk Kaydı Kenara Al |
| e-Belge yarısı (S-258-23) | 005f673bd | Bozuk sayaç kenara alınır, şirketlerden yeniden kurulur, yöneticiye bir kez pencere |

## 2. Kabul
- Süre: 31. gün istek yok, 30. gün var; başarısızsa eski anahtarla gönderim sürer; Elle Bağla'da 0 istek; kapalı 002 de yenilenir.
- Meta reddi sürerken 22 saatte şablon 1.311 → 134, sınır 961 → 99 istek; olağan sıklık değişmedi (24 saatte 174 / 28 / 345).
- "+49 1512 3456789 (2)" ve "-12" → 4915123456789, dört okuyucuda aynı; "+49 1512 34567-89" ve Türk numaraları aynen.
- Bozuk kayıt: giden ileti 0. Kenara alınınca Ali (almıştı) yeniden seçilemez, Veli'nin yarım işi kendiliğinden gitmez; sonra herkese birer = 3 ileti. Dosya düzelirse yarım iş bir kez sürer. İki şirket birlikte açılır.
- e-Belge: 2 + 1 gönderim → bozulma → yine 2 + 1; ikinci açılışta çift sayım yok, bildirim "Anladım"dan sonra çıkmaz.

## 3. Değişen dosyalar ve plandan ayrılan yerler
- 16: `bulut/kapi/wa-bagla.mjs`, `server/lib/whatsapp/{connection,embedded,queue}.mjs`, `mobile-ozet`, `mobile-sync`, `audit-catalog`, `server/app.mjs`, `routes/whatsapp.mjs`, `hof-whatsapp-ayar.js`. 20: `queue.mjs`. ET-39: `alici.mjs`, `insight/cells.mjs`, `hof-doc-share.js`, `hof-workspace.js`.
- S-258-23: `server/lib/db.mjs` (bozuk dosyayı tanı / kenara al), `whatsapp/{defter,hub,queue}.mjs`, `einvoice/kullanim-defteri.mjs`, `routes/{whatsapp,invoices}.mjs`, `app.mjs`, `hof-whatsapp-ayar.js`, `hof-invoices.js`.
- Bozuk Kaydı Kenara Al programı YENİDEN BAŞLATMAZ: yeni kayıt aynı anda açılır, kimsenin işi kesilmez.
- Planın "bağlantı, KVKK, geri yükleme, devir düğmeleri de kapansın" satırı UYGULANMADI: yanıt "yalnız gönderim kapalı dursun". Bozukken geri yükleme ve KVKK silme koşuldu: kenara alınınca eski iş canlanmadı, ikinci ileti gitmedi. Bozukken devir koşulmadı.
- Yalnız bir sayfası bozuk dosya da açılışta aranır (açılışa 100.000 iletilik kayıtta 92 ms): yoksa kayıt sağlam sanılıyordu (eski kodda görüldü).
- BAŞ MİMAR YORUMU (gösterilmeli): ofisin süresi dolan anahtarı yenilenmek için kapıcıya HTTPS içinde gider; kapıcı onu kovasına yazmaz (testte kovaya yazım 0).

## 4. Beklentisi değişen testler
- `senaryo-whatsapp-ayar-248` A7: "60 gün kaldı" → "kendiliğinden yenilenir" (16/1). Yeni adımlar A7b, A11.
- `createapp-acilis-geri-alma-249` T11: "bozuk WhatsApp defteriyle program açılmaz" S-258-23 ile kalktı; hücre uyumsuz şemaya çevrildi, dosya serbest bırakma denetimi aynen.

## 5. Kırmızı / yeşil / mutasyon
- Eski kodda kırmızı (nedeni okundu): yenileme 16/17 · kapi-wa-yenile 9/9 · w7-bagla 3 · cagri-sikligi 3/6 · numara-kurali 1 · insight 1 · bozuk-kayit 6/7 ("file is not a database") · edoc-bozuk-sayac 2/2 (aynı neden; olağan kurulum ön koşulu o kopyada çıkarıldı, uç eski kodda yok).
- Yeni kodda yeşil: yenileme 18, kapi-wa-yenile 9, w7-bagla 13, cagri-sikligi 6, numara-kurali 5, insight 31, bozuk-kayit 7, edoc-bozuk-sayac 2 (UTC ve İstanbul).
- Elle mutasyon: 26 + 7 + 5 + 9 + 5 = 52, hepsi yakalandı.

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN: planın ve görevin komşu listesi, kaydı açan testler, dk7, dk9, dk11–dk13, dk8'in üç dosyası, t-durum tablosu 98, createapp-acilis 23, edoc-kullanim dörtlüsü, şema kapısı 4, ders 58 beşlisi (5, 8, 6, 10, 65): son hâllerinde kırmızı yok. Ekran `node tools/kanit.mjs kos e2e-senaryo-whatsapp-ayar-248 …`: GEÇTİ 175/175. Ekran görüntüsüne bakıldı: Bağlantı Süresi'nin üç hâli, Gönderim Kapalı (1366 ve 390), onay penceresi, e-Belge penceresi (1366).
20'den önce koşulan 16 komşularının bir bölümü son commit'te yinelenmedi.
DENENMEYEN: Windows (dosya taşıyan iki yeni test CI'de ilk kez koşacak, ders 48) · gerçek Meta ve canlı kapıcı · tam `npm test`, öbür e2e'ler · bozukken yıl sonu devri · e-Belge penceresi 390 genişlikte.
BİLİNEN SINIRLAR:
- 30+ gün kapalı kalıp anahtarı dolan ofis elle yeniden bağlar. Kapıcıya ulaşılamazsa Bağlantıyı Sına 30 saniyeye dek sürebilir. İki şirket kendi anahtarını ayrı yeniler.
- 26.12'de bağlanan ofiste eski eşitleme yazısı bir sonraki bağlanışa dek kalır. "Zaten eşitlendi" tanıması Meta'nın 135000 kodunun çıkarımıdır; başka kod gelirse eski yazı görünür.
- "+47 912 34 567-12" (kısa numara, tek tire) hâlâ birleşik okunur.
- Kayıt kenara alınınca o ayın ileti sayısı sıfırdan başlar; aynı gün eski yedekten dönülmüşse yedekten sonra alanlar tanınmaz (onaylı istisna, onay penceresinde yazılı).
- Kenardaki bozuk WhatsApp dosyasında eski telefon numaraları kalabilir; bir yıllık silme ve KVKK silme ona ulaşmaz (Bulgu 1).
- Sıfırlanmış şirketin eski e-Belge sayısı yeni sayaca gelmez (pencerede yazılı).

## 7. Bulgular (düzeltilmedi; sorulur)
1. Bozuk kayıt kenara alındı, dosyası bilgisayarda kaldı. Bir müşteri sonra "numaramı silin" derse program o dosyayı okuyamadığı için içinden silemez. (Kod okundu; bozuk dosyanın içeriği koşuyla aranmadı.)
   A) (ÖNERİ) Kenardaki dosya bir yıl sonra kendiliğinden silinsin (öbür WhatsApp kayıtlarıyla aynı süre). B) Kenara alınırken hemen silinsin. C) Uç nokta, böyle kalsın.

## 8. Yazılacaklar ve canlı adımlar
- Kılavuz (HTML satır 478 civarı eski kaldı; dokunulmadı): "WhatsApp'ı Bağla ile kurulan bağlantı kendiliğinden yenilenir; yenilenemezse Yönetim → WhatsApp nedenini yazar." · "Gönderim Kapalı yazıyorsa Bozuk Kaydı Kenara Al'a basın; yarım kalan kişilere yeniden gönderin."
- Ekranda yeni sözler: "… kendiliğinden yenilenir", "kendiliğinden yenilenemedi: <neden>; her gün yeniden denenir", "Gönderim Kapalı", "Bozuk Kaydı Kenara Al", "Kenara Al", "e-Belge Gönderim Sayacı Yeniden Kuruldu", "Anladım".
- Sürüm notu: "WhatsApp bağlantısı kendiliğinden yenilenir. Yurt dışı numaraların sonundaki ekler numaraya katılmaz. Gönderim kaydı bozulsa da program açılır."
- CANLI SIRA (her adım ayrı kullanıcı onayı): (1) kapıcı `bulut/kapi` (#44'ün toml'u); (2) eski sürümlü ofiste Bağlantıyı Sına çalışıyor mu; (3) program yayını. Ters sırada program "yenilenemedi" der, eski anahtarla sürer. Yeni gizli değer, DNS, Meta izni gerekmez.
- GERİ ALMA: `wrangler rollback`, ardından temiz kaynak yeniden yüklenir, kod ve ayarlar karşılaştırılır (2.5.6-IS-LISTESI.md:19). Programı geri almak gerekmez.
- İLK GERÇEK SINAMA: sürüm günü Bağlantıyı Sına → bitiş +60 gün → Kendime Deneme Gönder → bir gerçek ekstre; ertesi gün bir daha; uygulamada rolü olmayan sıradan Facebook hesabıyla bağlı ikinci ofiste aynısı. Kendiliğinden ilk denemeler: 17.01.2027 (18.12'de bağlanan ofis) ve 25.01.2027 (26.12'de bağlanan).
