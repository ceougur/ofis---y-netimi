YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK, 4 ORTA.

Fark t255-zemin..2bf8999d2 (devir yarısı). Betikler `docs/devir/2.5.5-DEVAM/dk-para-devir-betik/` (koşum: `kos.sh <ad> <sn> <betik> <yeni|eski>`), çıktılar `/root/destek-ortam/dk-para-devir/*.log`.
'İkiz' = aynı işlemlerin devredilmemiş dosyası. 'Boş Yenile' = oturum açılıp hiçbir düzeltme yapılmadan Bitir.

## Bulgular
### 1 — YÜKSEK (D2, S-KD3-3 = a, S11 = A) — Boş Devri Yenile, karşılıksız çekli müşterinin borç sırasını değiştiriyor
- Örnek (b4 P30B): 01.12 kart 2 × 300 (10.03, 10.04); 05.12 fatura 200 (20.03); 28.12 çek 300; devir 05.01; 12.01 çek karşılıksız; 20.02 boş Yenile.
- 20.02'de Gecikmiş ve kart: ikiz 300 · 0,300 | yeni kod devirli 300 · 0,300 | yeni kod boş Yenile'den sonra **0 · 300,300** | eski kod boş Yenile'den sonra 300 · 0,300 (gerileme).
- Faturalı örnekte (P30C) Açık Faturalar'a ikizde olmayan 200 TL giriyor. 2.5.4 ile devredilmiş dosyada da oluyor (b2, `254`, Z3: Açık Faturalar boş → 300).
- Neden: `server/lib/obligation-input.mjs` withDevirLocks kilidin anını `devir.years[].at`'ten okuyor; Yenile bu anı kendi gününe yazıyor (`server/lib/devir/apply.mjs:843-845`; 2027-01-05 → 2027-02-20). Karşılıksız, kilitten ÖNCE yazılmış sayılıyor.
- Neden kanıtı (b10): `at` elle 05.01'e konup bir kayıt yazılınca 300 · 0,300 geri geliyor.
- Öneri: Yenile aynı yılın ilk devir anını korusun (ayrı alan ya da ilk `at`).

### 2 — ORTA (D3) — Devri Yenile hiç açılmıyor (gerileme)
- Örnek (b1 STOK): 10 al, 10 sat; 03.01 5'i iade; 04.01 o 5'i başkasına sat; devir 05.01; 08.01 20 al, iadeyi iptal et (onaysız 200). Devri Yenile → **500 `yenile:beklenmeyen`** "Program bu durumu öngörmüyordu … yeniden deneyin". Eski kod: 200, oturum açık.
- KASA örneği de aynı: peşin alış iadesi, para 04.01'de harcanmış. Yeniden denemek sonucu değiştirmez; bu şirkette HİÇBİR Aralık düzeltmesi yapılamaz. Günlüğe de yazılmıyor (`devir.mjs` `if (!error?.status)`).
- Neden: `server/app.mjs:607` yalnız `force: { negative: true }` veriyor; `reverseEffects` (`server/routes/invoices.mjs`) `force.stock` ve `force.cash` istiyor.
- Öneri: `force: { stock: true, cash: true, negative: true }`; kalan retler (banka hesabında Engelle, Değersiz Alacak) o iadeyi atlasın ya da açık cümleyle dursun; ret günlüğe yazılsın.

### 3 — ORTA (D3, D6) — Yeni yılda dokunulmamış kart için "hem düzeltme oturumunda hem yeni yılda değiştirilmiş" deyip duruyor (gerileme)
- Örnek (b3 S1): 01.12 taksitli fatura 600; 03.01 200 iade; devir; 08.01 iade iptal; oturumda kartın yalnız adı / notu değişir. Eski kod done; yeni kod durur. Aynı faturanın oturumda iptali de (S1b) aynı nedenle durur: taksitli faturada D3 sağlanmıyor.
- Cümle gerçek değil ve önerilen adımların hiçbiri düzeltmeyi yaptırmıyor.
- Neden: `cancelLateReturns` (`server/routes/devir.mjs`) tabanda kartı 600'e büyütüyor, canlıda kart 400 kalıyor (bilinen durum); `renew.mjs` sameRow bunu yeni yıl değişikliği sayıyor (`iki-yerde-degisti`, 574 ve 584. satırlar).
- Öneri: iptalin tabanda değiştirdiği kart ve taksit alanları karşılaştırmada iptalden önceki değerle eşlensin.

### 4 — ORTA (D7) — Taksit vadesi sonradan değişmişse Yenile iadenin kapattığı taksiti yanlış yazıyor
- Örnek (b4 Z2C): 01.11 taksitli fatura 3 × 200; 10.12'de 2. taksite 200; 12.01'de 300 iade; 15.01'de 1. taksitin vadesi 20.04 olur; boş Yenile.
- 15.03'te Gecikmiş ve kart: ikiz ve Yenile'den önce 100 · 0,100,0 | Yenile'den sonra **0 · 0,0,100**. (Eski kod devirlide baştan 0 · 0,0,100 idi; paketin düzelttiğini Yenile bozuyor.)
- Neden: `renew.mjs` rewriteReturnItems 'yazıldığı andaki' sırayı BUGÜNKÜ taksitlerle kuruyor.
- Öneri: kayıttaki taksit kimlikleri / vadeleri bugünküyle aynı değilse kayda dokunulmasın.

### 5 — ORTA (D8) — Yeni yılda iadesi olan devirli kartta tahsilat düğmesi yanlış taksitte
- Örnek (b9 FAT): 01.12 taksitli fatura 3 × 200; 10.12'de 3. taksite 200; 12.01'de 100 iade.
- Pencere: 1. taksit "Kısmen · Gecikti", kalan 100, düğmesi YOK; 3. taksit "Ödendi", kalan 0, düğmesi VAR; önerilen taksit 10.02 (ikizde 10.01).
- 1. taksite 100 → 409 "1. taksit ödendi (kalan 0,00 TL)"; 3. taksite 100 → 200. İkizde tersi. Ekran görüntüsü: `/root/destek-ortam/dk-para-devir/ekran-yeni/devirli-masa-FAT-plans.png`.
- Eski kodda düğmeler de aynıydı, ama kalanlar onlarla uyumluydu (0,100,200); şimdi pencere kendi içinde çelişiyor.
- Neden: `server/routes/plans.mjs` withHeld (569) withPast'ten SONRA çalışıp geçmişsiz hesabı üstüne yazıyor; `assertRoom`'un `own.ledger` yolu da geçmişi okumuyor.
- Öneri: heldLedger'ın iki çağrısına da withPastEntries'in satırları verilsin.

## İddialar
- D1 DOĞRU (denenen beş carilik dosyada): b8, 265 satır (yeni yıl dosyası + arşiv) ve Devir Raporu verisi eski kodla aynı; fark yalnız rastgele kimlik, parola özeti, yedek adı. PDF dosyasının kendisi ve 'önceden geçen dosya durmaz' genellemesi denenmedi.
- D2 YANLIŞ (bulgu 1): satır tekliği doğru (iki Yenile, geri al → yeniden devret, 2027 devri, sıfırlamanın iki kipi, 001 ve 002: artık yok), sayılar korunmuyor. Yedekten geri yükleme ve şirket silme denenmedi.
- D3 YANLIŞ (bulgu 2, 3). Basit faturada doğru: iade oturumda iptal görünür, iptal izi iki kez yazılmaz, Mutabakat yeşil, Vazgeç'ten sonra canlıda 0 fark.
- D4 DOĞRU: Ocak kartı paketin testinde; taksitli Aralık faturası, carisiz Aralık kartı ve Aralık Mevcut Borç kartı durdurmuyor.
- D5 KISMEN: şüpheli + iadeli fatura birlikte yazılıyor. Ocak tahsilatı + yeni Aralık çeki birlikteyken yalnız ilki yazılıyor (kod yolu eskiden beri böyle; SONRAKİ SÜRÜME). KDV ve 'iki yerde' birleşimleri denenmedi.
- D6 YANLIŞ (bulgu 3'ün cümlesi). Öbür okunan cümlelerde cari, gün, tutar, belge doğru; şüpheli iletisinin adımları yapıldı ve Yenile tamamlandı; durma ekranı okundu (`ekran-yeni/durma.png`).
- D7 YANLIŞ (bulgu 4). Taksitler Otomatik Dağıt ile yeniden kurulduğunda ve hiç değişmediğinde sonuç ikizle aynı.
- D8 YANLIŞ (bulgu 5). Bağsız kart, Mevcut Borç, kapatılmış kart, tedarikçi kartı ve telefon görünümünde düğme, kalan ve Tahsil Edilen ikizle aynı. Yeniden açılan faturanın satırı doğru yerde, bakiye bozulmuyor, düğmesi yok.
- D9 DOĞRU (koddan): kanca yalnız içeriden çağrılıyor, rota yok; oturumda e-Belge, e-SMM ve uyarı zamanlayıcısı kapalı. Canlının denetim izi değişmiyor (b10). Dış istek ağdan izlenmedi.
- D10 KISMEN: Yenile takasının dört noktasında kesildi (b11): üçünde canlı aynen eski, 'canli'da yenileme tamam; her durumda tek geçmiş. Program oturum sürerken kapanınca canlıda 0 fark, yeniden Yenile tamam. Geçmişin yazıldığı an ve disk dolu denenmedi (test kancası Yenile'ye verilmiyor).
- İkinci kullanıcı: oturum sürerken yeni yıla yazım 503 ve açık Türkçe cümle, okuma 200.

## Karar çelişkisi
Bulgu 1, kullanıcı kararı S11 = A'ya aykırı (`docs/2.5.0-IS-LISTESI.md:1076`, AYNEN): "çek / senet faturayı kilitli (ya da devredilmiş) dönemde kapattı, kilitten sonra karşılıksız döndü → kilitli dönemdeki kapanış değişmez, fatura yeniden açılmaz". Başka çelişki bulunmadı; arama anahtar sözcükleydi, `docs/erp/C7B-FATURA-TASARIM.md` okunmadı.

## KULLANICIYA SORULMALI
Yok; beş bulgunun beklenen davranışı mevcut kararlarda yazılı.

## (e) Paketin testlerini geçen yanlış kod
Beşi de: karşılıksız + Yenile, stoku eksiye düşüren iade iptali, taksitli faturada iptal edilmiş iade, vadesi değişmiş taksitle Yenile, iadeli kartta düğme hücreleri testlerde yok.

## SONRAKİ SÜRÜME
- Yeni yılda iptal yerine SİLİNEN Ocak iadesi Aralık faturasının iptalini hâlâ engelliyor (b6 L; eski kodda da).
- Mevcut Borç kartında iade sonrası form sınırı devirlide 400, ikizde 300 (b9 BORF; eski kodda da).
- Şüpheli iletisi "Vazgeç ile kapatın" derken Nereye "Düzeltme Oturumuna Dön" yazıyor. Kilit adımı, kilit zaten gerideyken de çıkıyor.
- Boş Yenile'den sonra iptal edilmiş iadeli taksitli faturanın 200'ü Açık Faturalar'da duruyor ama Kapatılacak Fatura'dan kalkıyor (ikizde de seçilemiyor; b3 S2).

## DOĞRULANMADI
Banka hesabı 'Engelle' ayarındayken ya da Değersiz Alacak kaydı varken bulgu 2'nin aynı biçimde çıkması (koddan kuşku).

## DENENMEYEN
POS'lu dosya, e-Belge gönderilmiş iade, yedekten geri yükleme, şirket silme, disk dolu, aynı adlı iki cari, uzun ad, Windows, TZ=UTC / İstanbul ayrımı, 2.5.4 dosyasında bulgu 2, 3 ve 5.
