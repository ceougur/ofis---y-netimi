**GERİLEME / KARARA AYKIRI bulgu VAR** — 1 YÜKSEK, 1 ORTA, 1 DÜŞÜK. Kullanıcıya sorulacak 1 konu.

Fark `f721820..71e6f0f` (site deposu). Eski ve yeni sayfa ayrı kopyada, `/admin` güvenlik başlığıyla, gerçek tarayıcıda açıldı. Uçlar yerel PostgreSQL 16'da gerçek `supabase/lisans.sql` ile yanıtladı; canlıya istek yok.
Betikler `/root/destek-ortam/dk-operator/betik/`, çıktılar `/root/destek-ortam/dk-operator/cikti/`.

## BULGULAR

### B1 · YÜKSEK (veri) — Özet açıkken gelen müşteri bilgisi görünmüyor; not kaydı onu boşla eziyor
- Aykırı olduğu cümle: K1 "Yalnız GÖSTERİM değişir".
- Yeniden üretim (`2-bayat.mjs`):
  1. Operatör giriş yapar, Özet açılır.
  2. Adı ve telefonu olmayan bir ofisin bilgisi sunucuya gelir (`lisans.fill_installation`: Yeni Ofis, Veli Örnek, 0500 000 00 99, e-posta).
  3. Operatör Yenile'ye basmadan Kullananlar'a geçer, ofisi açar, Bilgileri düzenle'de yalnız not yazar ve kaydeder.

| | Kart | Veritabanı, kayıttan sonra |
|---|---|---|
| Eski | Veli Örnek · 0500 000 00 99 · e-posta | ad, yetkili, telefon, e-posta duruyor, not eklendi |
| Yeni | — · — · — | dördü de BOŞ, yalnız not var |

- Özet'teki 'Ayrıntı' düğmesinde de aynı: eskide ad, yetkili ve e-posta kalıyor, yenide siliniyor.
- Kök neden: `web/assets/admin.js:658` `loadInstallations(true)` listeyi `state.installations`'a yazar (`:349`). Kullananlar (`:712`) ve ofis kartı (`:771`) bu kopyayı kullanır; düzenleme formu dört alanı da geri gönderir.
- Eski kodda da var olan kısım: Kullananlar bir kez açılmışsa eski sayfa da eski kartı gösterir (`8-ek.mjs`). Yenilik, bunun giriş sayfası Özet yüzünden İLK açılışta olması.
- En küçük düzeltme: Özet listeyi önbelleğe yazmadan istesin (`api("installations")`). Önbelleğin kendisindeki eski açık SONRAKİ SÜRÜME.

### B2 · ORTA — Üç yanıttan biri düşerse Özet bütünüyle kayboluyor
- Aykırı olduğu cümle: karar metninde yok. İş emri 3.8 yalnız "birlikte istenir" der, hata hâlini yazmaz. Eskiye göre gerileme.
- Yeniden üretim (`3-hata.mjs`): `events` ya da `installations` ucu 503 verir.

| | Kutu | Aranacak | Altyapı kartı |
|---|---|---|---|
| Eski | 6 | 5 | 3 |
| Yeni | 0 | 0 | 0, yalnız "Sunucu şu anda yanıt veremiyor…" |

- Ekranda Özet dururken Yenile'ye basılıp `events` düşerse eldeki ekran da gider (eski 6 kutu, yeni 0).
- Yanıtlardan biri 6 sn gecikirse yeni sayfa 6 sn "Yükleniyor…" gösterir; eski hemen açılır.
- Yer: `web/assets/admin.js:658` (`Promise.all`).
- En küçük düzeltme: `events` hatası yalnız 'Son hareketler' kutusunda, `installations` hatası yalnız kutularda yazılsın.

### B3 · DÜŞÜK — 1.000 kayıt sınırı dolunca Özet yanlış olarak "Son 2 ayda hareket yok." diyor
- Aykırı olduğu cümle: iş emri 9 "daha yoğun dönemde liste kısalır ve bu yazılır". Hareketler'de yazılıyor, Özet'te yazılmıyor.
- Yeniden üretim (`7-sinir-sure.mjs`, B): 30 bilgisayardan 40 gün boyunca her gün 'Tanınmayan lisans' kaydı, altında 45 günlük 'Lisans oluşturuldu'. Eski Özet 12 satır; yeni 0 satır ve bu cümle.
- Yer: `web/assets/admin.js:688`. Öneri: `limitReached` doğruysa Özet'te de sınır cümlesi. Seyrek; SONRAKİ SÜRÜME bırakılabilir.

## BAŞ MİMAR YORUMLARI
1. K1 (silinmez, gösterilmez): UYGUN. OM-2 "ekrandan gitsin" diyor. OM-3'ün "tutulmasın" sözü silme diye de okunabilir; ekranda karşılanıyor, kullanıcıya bir cümleyle söylenmeli.
2. K4 (ilk günün sırası): RİSKLİ, aşağıda soru. Süren uyarı Özet'te 6 satırdan 0'a iniyor; Hareketler'de 21 satırın 21'incisi. Yalnız 'Uyarılar' sekmesinde öne çıkıyor.
3. K8 (iletişimsiz deneme satır değil): UYGUN; lisanslı müşteri telefonsuz satır olarak durdu, sayı doğru (2).
4. K9 (kutular listeden): UYGUN; kutu, sekme ve satır sayısı başlangıç verisinde eşit (9 / 3 / 4 / 1). Bedeli B2.
5. K7 (kodla arama): kod okunarak uygun görünüyor; ekrandaki deneme koşulamadı, DENENMEYEN'de.

## KULLANICIYA SORULMALI
Süren bir uyarı ("Taşınan lisansın eski bilgisayarı durduruldu") araya 12 yeni olay girince Özet'ten bütünüyle düşüyor. Böyle mi kalsın?
- a) (öneri) Özet'te tek satır kalsın ama SON gününe göre sıralansın: ekranı kaplamaz, sürdüğü görülür. Hareketler değişmez.
- b) Bugünkü gibi ilk gününde dursun.
- c) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).

## SONRAKİ SÜRÜME
- Boşluksuz çok uzun ofis adı telefonda sayfayı yana taşırıyor: 375 pikselde 447 piksel, eski ve yeni AYNI.
- Bozuk tarih metni kural dosyasında "Invalid time value" hatası verir; sunucunun ürettiği tarihlerde görülmedi.
- Özet her açılışta yaklaşık 450 KB okuyor (eski 19 KB). Aylık 5 GB kotanın yanında küçük.

## SORUN ÇIKMAYAN DENEMELER
- 2 ay kuralı, gruplama ve gizleme: karar metninden ayrı yazılmış Python kâhini, 6 tohum × 4 saat dilimi, koşu başına 5.600 karşılaştırma, fark 0 (`4-takvim.py`, `4-yogun.py`).
- Kaçışsız yazı yok: ofis adında `<b>`, anahtar sonunda `<img>` düz metin çıktı. Eski sayfadaki satır içi stil uyarıları yenide yok, çubuk yüzdesi kadar doluyor.
- Klavye: kart içinde Sekme dönüyor, dışarı çıkmıyor; Enter günleri açıyor (39 gün). Koyu görünüm ve telefon ekran görüntüsünde okunaklı.
- Süre (500 kurulum, 1.000 hareket, yerel): Özet 0,1 sn yerine 0,3 sn; öbür iki sayfa aynı. Bulgu değil.
- Paketin kendi testi: 18 geçti, 0 kaldı, 0 atlandı (kanıt sayılmadı).

## DOĞRULANMADI
- Yavaş bağlantıda Özet yüklenirken art arda iki düzenleme yapılırsa geç gelen yanıtın listeyi eskiye çevirmesi.

## DENENMEYEN
- `5-akis.mjs`: lisans verme, uzatma, engelleme, KVKK silme ve lisans kaldırma sonrasında sayıların tutması; gizli ofisin kodla beş sekmede aranması. Betik hazır, HİÇ KOŞMADI: `yuk-yer.sh` 1.800 sn ve 200 sn beklemede boş yer vermedi (çıkış 75). Yer açılınca: `bash /root/destek-ortam/dk-operator/betik/kos.sh 5-akis 200` (önce yerel PostgreSQL açılır, aşağıda).
- Gerçek Vercel / Supabase, Safari ve Firefox, gerçek telefon.
- Altyapı çubuğunun %85 ve üstü renkleri.

## ORTAM
- Yerel PostgreSQL iş bitince kapatıldı. Açma: `su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /var/tmp/dkop/veri -o '-k /var/tmp/dkop -p 5477 -c listen_addresses=' -l /var/tmp/dkop/log -w start"`.
- Kopyalar duruyor: `/root/destek-ortam/dk-operator`, `/var/tmp/dkop`.
