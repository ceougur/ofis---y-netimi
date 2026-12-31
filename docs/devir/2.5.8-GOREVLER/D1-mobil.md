# 2.5.8 / MOBİL — telefonda bütün cariler ve bütün stok (18/1)

Ad: `mobil` · Dal: `ajan-258-mobil` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `docs/devir/2.5.8-GOREVLER/ORTAK-KOD.md` okunur.

## Kullanıcının sözü (AYNEN)
"mobilde cari tıklanınca ekrana en fazla 50 cari yükleniyor, kalan cari gelmiyor. bunu düzeltelim 2.5.8 de." · S-258-2 = A: "Stok da düzeltilsin"

## Ne yapılacak
Ayrıntı: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/mobil/plan.md` "18/1" (tamamı okunur) ve denenmiş taslak `…/isler/mobil/deneme.patch` (ürün kodu değildir; gözden geçirilerek alınır, plandaki eksiği tamamlanır: arama isteği hata verince `searching` açık kalıyor).
1. Cari ve stok listesi TEK parça (`LISTS` + `takeFirst` / `loadMore` / `watchMore`): dibe yaklaşınca sonraki 50 kendiliğinden gelir; dipte "Daha Fazla Göster · 10 cari daha" düğmesi.
2. Aynı sayfa iki kez istenmez; arama, sayfa, şirket ya da kart değişince geç gelen yanıt atılır.
3. Satır atlanmaz, yinelenmez: önceki sayfanın son 10 satırıyla örtüşen istek; örtüşme tutmazsa yüklenen kısım baştan okunur.
4. Arama sunucuda; gelen sonuç yeniden süzülmez (telefon / adres / grup ile bulunur); aramanın devamı da kaydırınca gelir.
5. Sayı "50 / 60 kayıt", hepsi gelince "60 kayıt".
6. `client/mobil/ozet.js` `data()` `hasMore`'u kendisi hesaplar. 7. `client/mobil/sw.js` önbellek adı v7.
Sunucu DEĞİŞMEZ (sayfalama yolu hazır).

## BEKLER
18/3 (Listeye Dön kaldığı yere dönsün; S-258-17) ve 18/2 (ofis bilgisayarı kapalıyken 500 sınırı; S-258-18): kullanıcı yanıtı "YANITLAR"da yazılı değilse dokunulmaz. Yazılıysa sıra 18/1 → 18/3 → 18/2, her biri ayrı commit; 18/2 ancak WHATSAPP'ın 16. işi birleştikten sonra yazılır (ikisi de `server/lib/mobile-sync.mjs`) (plan: isler/mobil/plan.md); 18/2'den sonra mobil özet ölçümü yinelenir.

## YANITLAR (ana oturum doldurdu)
- S-258-17 = A (öneri) · Telefonda karttan listeye dönüş: Kaldığı yere, aramasıyla dönsün.
- S-258-18 = A (öneri) · Ofis kapalıyken telefonda bütün cariler: Bütün cariler ve ürünler ad ve bakiyeyle görünsün; hareketler yine yalnız ilk 50 caride.

## Bitti ölçüsü
Yeni `test/e2e/senaryo-mobil-liste-258.mjs` (planın "TESTLER"i: ekrandaki adlar = masaüstü API'sinin adları, sırayla; cari ve stok; arama; araya ekleme ve silme; geciktirilmiş yanıt; şirket değişimi; bağlantı kopması) + ci.yml ve package.json satırı; `test/mobil-ozet-247.test.mjs`'e çevrimdışı `hasMore` denetimi.
Komşular: mobil-karekod-248, mobil-247, mobil-ozet-247, mobil-ozet-olcek-247, mobil-yazma-247; e2e senaryo-mobil-247, -ozet-247, -yazma-247, -eslesme-247, -tunel-247, -iphone-248. 60, 2.000 ve 10.000 carili dosyada ilk açılış ve kaydırma süresi yazılır (kaba ölçüm).
Ekran görüntüsü (telefon boyu): liste ortası, dip, düğmeli hâl, arama sonucu.
