# devirwa — not
## Çelişen kaynaklar ve seçim
- Durma anı: ilke taslağı §8.1 "devir başlarken" ↔ plan D3 "uygulanınca". Plan seçildi: duran devir "verileriniz değişmedi" der, iş de sürmeli.
- Yazım sırası: plan D3 (2) "Gönderiliyor → dosya → defter" ve (4) "yeni yıl dosyasına yazılır" ↔ girdi "defter takas anında, dosya ilk açılışta recover ile". Seçim ajanın: takas anında dosyaya yazmak bayt karşılaştırmasını (devir.mjs:754-755) bozar; recover zaten Gönderiliyor'u önce sonuçlandırır. Görünen sonuç aynı; ana oturum onaylamalı (aşağıda 1).
## BAŞ MİMAR KARARI GEREKİYOR
1. Yazım sırası: A) girdideki (defter → açılışta dosya) B) plandaki harfi harfine (devir içinde dosyaya). Öneri A.
3. (goz-b) Bakım kipi kapanırken atlanan recover'ın koşması (girdi 3.7): A) girdideki gibi (küçük ek, Geri Al / Yenile'ye de yarar) B) bilinen sınır: ekranı açık şirkette duraklatılmış iş 'Duraklatıldı' görünür, ileti gitmez, Devam Et reddedilir. Öneri A.
2. 002'de "yeni yıl yerine geçti – defter yazılmadı" arasında program ölürse iş sürer: A) bilinen sınır B) yeni yıl dosyasına işaret (devir yazımına dokunur). Öneri A: pencere tek yazım, kişi yine en çok bir ileti alır.
## KULLANICIYA SORULMALI
- Yok.
## Betikler (son3, --bugun; hepsi çıkış 0)
- kabul-api.mjs 8,9 sn, 17 hücre (tutan 3) · kabul-api-durma.mjs 18,0 sn, 15 (8; D9'u goz-b ekledi) · kabul-api-001.mjs 6,9 sn, 10 (4) · kabul-ekran.mjs 11,8 sn, 7 (1). Hata 0. Kırmızıların nedeni: iş 'Sürüyor' / 'Duraklatıldı' kalıyor, ileti gidiyor; cümle 'Devir başlarken'.
- TAKLIT=1 (yalnız betiğin kendi sınaması, kabulde KULLANILMAZ): durdurma bugünkü 'restored' ile taklit edildi; ad dışındaki yeni hücreler yeşile döndü, kalan kırmızılar ad ve cümle hücreleri. İstisna I1 (001): taklit, uygulanmayan hazırlıkta da durdurduğu için kırmızı.
## Bozmalar (kendi kopyam; sonra geri alındı, diff temiz)
- M1 001'in Yenile'si de durdurur (app.mjs:347 koşulu kalktı) → H7 kırmızı.
- M2 bakım kipine girişte durdurur → D2, D4, D5, D7 ve I1 kırmızı. D2'nin ilk hâli bunu KAÇIRIYORDU (yalnız ada bakıyordu); D2–D5 işçiyi çalıştırıp iletiyi de sayacak biçimde yenilendi.
- M3 takastan sonra bütün şirketleri durdurur → A6 kırmızı.
- Yakalanmadığı görülen bozma yok; F1, F2, E1, H1, H5, B5, B10, S2 için ayrı bozma yapılmadı.
## DENENMEYEN
- goz-b, iş emrini kendi atılacak kopyasında uyguladı: 49 hücrenin hepsi yeşil; gerçek kod yine yazılmadı. resume ve runJob dallarını unutan kod hiçbir hücrede yakalanmıyor (recover onlardan önce koşuyor; savunma dallarıdır).
- Süreç ölümü ve defterin yazılamaması; Windows; npm test ve var olan testler; büyük veri.
- `ledgerStopText` adı ve metinler öneridir, koşulmadı. GECMIS-KARARLAR'daki üç WhatsApp arşiv bölümünün ayrıntısı okunmadı (yalnız ilke özeti).
## SONRAKİ SÜRÜME
- test/bagimsiz/whatsapp-248/surucu.mjs:1189 yalnız "restored" adını tanıyor.
