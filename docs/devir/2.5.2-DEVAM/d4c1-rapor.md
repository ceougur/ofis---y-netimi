# D4c TUR 1 — RAPOR (Devri Geri Al sunucu tarafı + WhatsApp kabul testi + Devri Yenile tasarım notu)

Yazan: D4c tur 1 DEVAM ajanı (03.12.2026; önceki ajan 02.12 ~19:00 UTC'de kullanım sınırıyla kesildi — FARK 1). Taban `t252-d4c1-taban` (4d82ddf0 = D4b tur 2 ucu); devam ucu
`t252-d4c1-kesik` (23433834). Önceki ajanın iki commit'i (tasarım notu 2180b08c, sunucu tarafı 23433834) KENDİ KODUM GİBİ sınandı: eski kod kırmızısı, yenide yeşil, mutasyon — bütün D4c farkı.
Tasarım notu `d4c1-tasarim.md` (§10'da bu turun gerekçeli değişiklikleri), Yenile notu `d4c-yenile-tasarim.md`.
İKİNCİ DEVAM (03.12.2026): ilk devam ajanı ~01:00 UTC'de kapsayıcı yenilenince kesildi (uç c44b6d086 = `t252-d4c1-kesik2`); ikinci devam ajanı yalnız kalan işleri yaptı —
hız ölçüm aracının commit edilmemiş farkı (ana oturumun sakladığı yamadan) commit'lendi ve ölçüm yapıldı (§9), §2 / §3'ün son koşu satırları kanıttan dolduruldu, §23 yazıldı.
Biten adımlar (eski kod kırmızısı, mutasyon iki TZ, son kod 45 / 45 iki TZ, komşular) YENİDEN KOŞULMADI; ürün kodu bu devamda DEĞİŞMEDİ.

## 0. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra; ekran YOK — yalnız yönetici API'si, ekran D5)
1. **Devri Geri Al (YENİ).** Önce: devir geri alınamıyordu (uç yok — eski kodda 404). Sonra: `GET /api/admin/devir/geri-al/on-bilgi`, `POST /api/admin/devir/geri-al`, `GET /api/admin/devir/geri-al/:id`.
   Örnek (test `devir-d4c1-geri-al`): 002'de devir (K 31.12.2026, işlem 05.01.2027) → devirden sonra 12,00 TL gider + 7,00 TL cari borç + cari adı değişti → ön bilgi "devirden sonra 3 kayıt
   (Cariler 1, Cari Hareketleri 1 ve Kasa Hareketleri 1)", ikinci onay sayısız / yanlış sayıyla 409 → `kayitSayisi: 3` ile Geri Al → canlı devir öncesi hâliyle BİREBİR (veri özeti + tablo tablo
   satır sayısı + para toplamları), Kasa bakiyesi devir öncesi (12,00 TL gider yok), `devir.years` boş, arşiv kaydı yok, arşiv klasörü `arsiv/silinen/<zaman>/2026/`'da (Devir Raporu ile),
   devirden sonraki gider YALNIZ `devri-geri-al-oncesi-2026` yedeğinde; iz `devir.undone`; 001 aynen.
2. **001'de Geri Al** yeniden başlatmayla: hazırlık yazılır, kip yeniden başlatmaya kadar açık (kayıt girişi 503 + "devri geri alma hazırlandı, program yeniden başlatılmayı bekliyor"), uyarı
   "Program Yeniden Başlatılacak"; açılışta devir öncesi hâl + kayıt kalkar + klasör taşınır + iz (`completedOn: acilis`).
3. **Bakım kapısının cümlesi** Geri Al'da kendi nedeniyle: "… şirketinde devir geri alınıyor; bu sırada kayıt girilemez. Devir geri alınırken şirketin dosyası devir öncesi yedekle
   değiştirilir; araya giren kayıt kaybolurdu." (önce: devrin cümlesi "Devir şirketin verisini arşiv ve yeni yıl olarak ayırırken …").
4. **Yarıda kalan Geri Al açılışta tamamlanır / atılır** (günlük `devri-geri-al.json`): her kesme noktasında şirket YA devirli YA devir öncesi (§3).
5. **Devir başlatma** Geri Al sürerken de reddedilir (ortak "devir-suruyor").
6. Bu turda bulunan ve düzeltilen: (a) iz yazılıp günlük silinmeden ölümde açılış İKİNCİ `devir.undone` izi yazıyordu → bir kez (`hasTrace`); (b) "Yalnız Son Devir Geri Alınır"
   iletisi yıl verilmeyince "  yılının" diye bozuk çıkıyordu → tam cümle.

## 1. Değişen dosyalar (taban → uç; yalnız DOSYA SINIRI içinde)
`server/lib/devir/undo.mjs` (YENİ), `server/routes/devir.mjs` (Geri Al uçları + açılışta yarım Geri Al), `server/lib/devir/iletiler.mjs` (Geri Al kataloğu + bakım kapısı cümlesi),
`server/lib/company-backups.mjs` (`restoreCompany` `geriAl` / `ops` seçenekleri, `stageRootUndo`, `applyStagedRestore` dönüşünde `geriAl`), `server/app.mjs` (Geri Al'ın 001 bakım izi + `stagedRestore`
rotaya), `server/lib/devir/devir-worker.mjs` (sayım iş parçacığı). Testler `test/devir-d4c1-{geri-al,geri-al-yollar,kesinti,ileti,whatsapp}.test.mjs`, `test/fixtures/devir-d4c1-ortak.mjs`, ölçüm
betiği `test/devir-d4c1-hiz-olcum.mjs`. Belgeler `d4c1-tasarim.md`, `d4c-yenile-tasarim.md`, bu rapor; kanıt `docs/kanit/2026-12-03/d4c1-*`. swap.mjs / apply.mjs / report.mjs / devir-backups.mjs /
companies.mjs / whatsapp DEĞİŞMEDİ (gerekmedi). Tek borç sırası dosyaları, plan*.mjs, preflight.mjs, D4a tur 1 dosyaları, ledger-vouchers / ledger-snapshots DEĞİŞMEDİ. GÖÇ YOK.

## 2. TARAMA (komşular — ders 10)
Komşu listesi 189 test dosyası (`docs/kanit/2026-12-03/d4c1-komsu-liste.txt`; `devir-d4c1-*` hariç), 4 parçada (TEST BÖLME), TZ=UTC, `kanit.mjs kos`:
| Parça | Kapsam | Commit (kod) | Süre | Sayılar | Çıkış |
|---|---|---|---|---|---|
| `d4c1-komsu-p0` | 49 dosya (accounts-stock … devir-d3-damga-kaynak) | 18fe8d5b2 | 116,2 sn | 666 / 666; başarısız / iptal / atlanan 0 | 0 |
| `d4c1-komsu-p1` | 50 dosya (devir-d3-damga … goc-244-silinen-numara) | e18ff7a02 | 122,0 sn | 468 / 468 | 0 |
| `d4c1-komsu-p2` | 46 dosya (goc-245-cari-vade … s127-tek-kez-250) | e18ff7a02 | 127,9 sn | 603 / 603 | 0 |
| `d4c1-komsu-p3` | 44 dosya (sema-kapisi-bs7 … yedek-220) | e18ff7a02 | 191,1 sn | 508 / 508 | 0 |
| TOPLAM | 189 dosya | — | 557 sn | 2.245 / 2.245 | GEÇTİ (4 / 4 parça tam) |

18fe8d5b2 ile e18ff7a02 / c44b6d086 arasında `server`, `test`, `client`, `tools` farkı YOK (yalnız kanıt ve rapor) → dört parça aynı kodu sınar. Şema kapısı (`sema-kapisi-bs7`) ve
geri yükleme testleri (`yedek-220*`, `banka-210-gg-geri-yukle`, `geri-yukleme-uyari-244`, `isgecmisi-230-geri-yukleme-yetki`, WhatsApp geri yükleme testleri) listede (ders 10).
TARAMA ÖLÇÜTÜ: ilk devam ajanının listeyi üreten `git grep` ifadesi kayda geçmedi (kesildi); ikinci devam ajanının yeniden kurma denemesi (geri yükleme / devir / bakım / WhatsApp
anahtar sözcükleri) 268 dosya verdi, 178'i listeyle ortak — liste o ifadeyle birebir değil. Ana oturum yeniden koşusunda komşu listesini kendi taramasıyla kurmalı (DOĞRULANMADI §19).

## 3. Yeni testler — kırmızı nedeni + yeşil (iki TZ)
| Dosya (test sayısı) | Eski kod (taban 4d82ddf0, ayrı `git archive` kopyası) | Yeni kod UTC · Europe/Istanbul |
|---|---|---|
| `devir-d4c1-geri-al` (1) | 0 / 1 — "Devri Geri Al yok (eski kod)" | 1 / 1 · 1 / 1 |
| `devir-d4c1-geri-al-yollar` (5) | 0 / 5 — 5 × "Devri Geri Al yok (eski kod)" | 5 / 5 · 5 / 5 |
| `devir-d4c1-kesinti` (32) | 0 / 32 — 32 × "Devri Geri Al yok (eski kod)" | 32 / 32 · 32 / 32 |
| `devir-d4c1-ileti` (5) | 0 / 5 — "Devri Geri Al'ın iletileri yok" (2), "Devri Geri Al yok" (2), bakım kapısı: eski cümle "Devir şirketin verisini arşiv ve yeni yıl olarak ayırırken…" (beklenen "Devir geri alınırken…") | 5 / 5 · 5 / 5 |
| `devir-d4c1-whatsapp` (2) | 0 / 1 — "Devri Geri Al yok (eski kod)" (ikinci test sonra eklendi; aynı kapıyla başlar) | 2 / 2 · 2 / 2 (son koşu) |
Kanıt: `d4c1-eski-*` (5 dosya), `d4c1-yeni-UTC` / `d4c1-yeni-Europe-Istanbul` 44 / 44 (commit d76b24a; whatsapp'ın ikinci testinden önce) + SON KOŞU `d4c1-son-UTC` 45 / 45 (81,9 sn) ve `d4c1-son-Europe-Istanbul`
45 / 45 (78,2 sn) — commit e18ff7a02 (ürün ve test kodu c44b6d086 ile aynı), çıkış 0, başarısız / iptal / atlanan 0.

## 4. Kabul koşullarının sayıları
- Geri Al'dan SONRA canlı = devir öncesi yedek: veri özeti (16 tablo + devir / kilit ayarları) AYNI; `tablesOf` (ortak katman / iz / ayar dışındaki BÜTÜN tablolar satır sayısı + 6 para toplamı)
  AYNI — 002 canlı ve 001 yeniden başlatma; devirden sonra girilen 3 kayıt yalnız `devri-geri-al-oncesi-2026` yedeğinde (gider satırı 1 / canlıda 0).
- Geri Al → yeniden devir → Devir Raporu (açılışlar, sayılar, değişmezler) ilk devirle AYNI (ön izleme anı hariç); ilk devrin arşivi `arsiv/silinen/`'de (1).
- Geri Al'dan sonra genel geri yükleme: devirden SONRAKİ rutin yedek 409 `devir-sonrasi-yedek`; devirden ÖNCEKİ yedek 200.
- Disk dolu: `bosBayt` 1 KB → "Diskte Yer Yok … en az 4,36 MB … 0,00 MB var", canlı / kayıt aynen, günlük yok.
- İki şirket: 002'nin Geri Al'ında 001 veri özeti aynen, 001'in arşivi yok; WhatsApp (e): 001'in toplu işinin defterdeki durma nedenleri yalnız "done".
- Belgeler: devirden sonra eklenen belge KORUNDU, devirden sonra silinen belge yedekten tamamlandı (özeti adıyla aynı; `kopyalanan` 1); mesaj arşivi: büyümüş dosya korundu, yeni dosya
  kaldı, silinen tamamlandı (`kopyalanan` 1); `secret.key` canlı (devirden sonra değiştirilmiş hâli, yedektekiyle DEĞİL).

## 5. KESME NOKTASI TABLOSU (`devir-d4c1-kesinti`; ZORLA — ders 20; her satırda "devirli" ya da "devir öncesi" dosyadan okunur: veri özeti, devir.years, kayıt, arsiv/<yıl>, arsiv/silinen)
| Nokta | 002 ölüm → yeniden açılış | 002 hata (aynı süreç → açılış) | 001 ölüm → yeniden açılış | 001 hata |
|---|---|---|---|---|
| kip, yedek, alan, sayim | devirli; yeniden deneme TAMAM | devirli, "stopped" (Devri Geri Alma Yarıda Kesildi); yeniden deneme TAMAM | devirli; yeniden deneme (+ yeniden başlatma) TAMAM | devirli, stopped; yeniden deneme TAMAM |
| gunluk | devirli (günlük açılışta atıldı; iz `devir.undo_failed`, `lastUndo.neden = kesinti`); yeniden deneme TAMAM | devirli, stopped; TAMAM | devirli (aynı); TAMAM | devirli, stopped; TAMAM |
| geri-yukle | DEVİR ÖNCESİ (açılışta kayıt + klasör + iz tamamlandı) | devir öncesi, done (aynı süreçte tamamlandı) | DEVİR ÖNCESİ (açılışta hazırlık uygulandı + tamamlandı) | devirli, stopped (hazırlık geri alındı); TAMAM |
| kayit, arsiv, belgeler | devir öncesi (açılışta tamamlandı; iz 1) | devir öncesi, done (son adımlar bir kez daha denendi) | — (001'de açılışta) | — |
| iz | devir öncesi; iz BİR kez (bu turda düzeltildi — önce 2) | devir öncesi, done | — | — |
Her satırda ayrıca: günlük ve bekleyen hazırlık kalmadı, kip kapandı (kayıt 200), Mutabakat yeşil. 32 / 32 iki TZ.

## 6. WINDOWS DOSYA İŞLEMLERİ TABLOSU (ders 18, 48; Windows koşusu ana oturumda CI ile)
| İşlem | Yeniden denemeli mi | Test |
|---|---|---|
| Geri yüklemenin dosya değişimi (002 canlı) | evet — `swapInRestoredFileAsync` (D4b), `ops` Geri Al'dan geçer | `geri-al-yollar` "kilitli dosya": kalıcı EPERM → "Dosya Kullanımda", canlı aynen; 2 kez EPERM → GEÇER |
| Arşiv klasörünün `arsiv/silinen/`'e taşınması | evet — `parkOrphanArchive` / `moveWithRetry` (çalışan sunucu), `renameWithRetry` (açılış) | `geri-al-yollar`: kalıcı kilit → "Arşiv Klasörü Taşınamadı" uyarısı + kayıtsız arşiv; yeniden devir onu taşır |
| 001 hazırlık kopyası (.tmp → ad) ve işaret | evet — `moveWithRetry` (`hazirlik-tasi`, `hazirlik-isaret`) | `geri-al-yollar` 001 + `kesinti` 001 (kilit benzetimi bu yolda YOK — DENENMEYEN) |
| Günlük yazımı (.tmp → ad) | evet — `renameWithRetry` | `kesinti` gunluk |
| Belge / mesaj dosyası kopyası (.tmp → ad) | evet — `moveWithRetry` / `renameWithRetry` | `geri-al-yollar` belgeler (kilit benzetimi YOK — DENENMEYEN) |
| -wal / -shm | geri yüklemenin yolu (D4b) | `geri-al` (canlı salt okunur bağlantıyla WAL dahil okunur) |
"Açmayı denedi → sonra dosya değişti": Geri Al sürerken ön bilgi / ikinci istek (bakım kapısı); geri yüklemeden sonraki ilk okuma devir öncesi dosyayı görür (`geri-al`: Kasa bakiyesi + Mutabakat).

## 7. WHATSAPP KABUL TABLOSU (`devir-d4c1-whatsapp`; beklenenler koddan ÖNCE — `d4c1-tasarim.md` §9; kâhin: aynı senaryo bugünkü Yedekten Geri Yükle ile)
| Durum | Beklenen (ilke) | Sonuç (Geri Al) | Bugünkü geri yükleme |
|---|---|---|---|
| (a) devirden ÖNCE kabul → devirli dosyada aynı dönem | "Daha Önce Gönderildi" (3) | "Daha Önce Gönderildi" | aynı |
| (b) devirden SONRA kabul → Geri Al'dan sonra aynı dönem | "Daha Önce Gönderildi" (3 + 5) | "Daha Önce Gönderildi" | aynı |
| (b) Yine de Gönder (sendAgain) | gider (4) | accepted (B 2 ileti) | aynı |
| (c1) devirden ÖNCE Sonucu Belirsiz (iş dosyada) | elenir; işteki onaylı Yine de Gönder (2, 4) | "Sonucu Belirsiz"; send-anyway 200 (D 2 ileti) | aynı |
| (c2) devirden SONRA Sonucu Belirsiz (iş yalnız defterde) | bugünkü geri yükleme gibi ELENMEZ (31.10 ek soru 1/4 "a"; 5) | "gönderilecek" | aynı |
| (iii) devir anında açık iş, devirden sonra yürüdü | çift ileti yok; ad bugünkü geri yüklemeninki | E 1 ileti; dosyada "stopped / restored — Durduruldu (Geri Yükleme): bu toplu gönderim bu bilgisayarda zaten bitmişti…" | aynı |
| (iii') devir anında açık, Geri Al'a kadar HİÇ yürümemiş iş | eski iş dirilmez (5) | 0 ileti; makine defteri "open → stop:restored" | aynı |
| (e) iki şirket | yalnız seçilen | 001 verisi aynen; 001 işinin defter nedeni yalnız "done" | aynı |
Geri Al ↔ bugünkü geri yükleme gözlemleri BİREBİR (`deepEqual`). WhatsApp kâhininin iki okumalı bıraktığı yer bu okumayla tekleşir — yeni kâhin bakımı açılmadı.

## 8. MUTANT TABLOSU (iki TZ; kanıt `d4c1-mutasyon-UTC.json`, `d4c1-mutasyon-Europe-Istanbul.json`, `d4c1-mutant-M6-UTC.*`; betik `d4c1-mutasyon.py.txt`)
| Mutant | UTC | Europe/Istanbul | Yakalayan |
|---|---|---|---|
| M1 zorunlu yedek atlanır | ÖLDÜ (2) | ÖLDÜ (2) | geri-al, 001 (yedek listesi) |
| M2 arşiv klasörü SİLİNİR (taşınmaz) | ÖLDÜ (3) | ÖLDÜ (3) | geri-al, yeniden devir, 001 |
| M3 arşiv kaydı kaldırılmaz | ÖLDÜ (4) | ÖLDÜ (4) | geri-al, 001, … |
| M4 belgeler yedekten üzerine yazılır | ÖLDÜ (1) | ÖLDÜ (1) | belgeler |
| M5 mesaj-arsivi birleşmez | ÖLDÜ (1) | ÖLDÜ (1) | belgeler |
| M6 wa_jobs / makine defteri birleşimi (onRestored) atlanır | İLK KOŞUDA YAŞADI → test (iii') eklendi → ÖLDÜ (`d4c1-mutant-M6-UTC` 1 / 2 kırmızı) | ÖLDÜ (1) | whatsapp (iii') |
| M7 yalnız-son-devir denetimi kaldırılır | ÖLDÜ (1) | ÖLDÜ (1) | ileti / saf |
| M8 ikinci onay atlanır | ÖLDÜ (1) | ÖLDÜ (1) | geri-al |
| M9 yeniden deneme kaldırılır (taşıma tek deneme) | ÖLDÜ (1) | ÖLDÜ (1) | kilitli dosya |
| M10 001 hazırlığı atlanır | ÖLDÜ (1) | ÖLDÜ (1) | 001 |
| M11 günlük yazılmaz | ÖLDÜ (18) | ÖLDÜ (18) | kesinti, 001 |
| M12 kayıt geri yüklemeden ÖNCE kaldırılır | ÖLDÜ (5) | ÖLDÜ (5) | kesinti |
| M13 sayım devrin kendi satırlarını sayar | ÖLDÜ (3) | ÖLDÜ (3) | geri-al, 001, kesinti yok |
| M14 açılışta yarım Geri Al tamamlanmaz | ÖLDÜ (19) | ÖLDÜ (19) | kesinti, 001 |
| M15 açılışta iz iki kez | ÖLDÜ (1) | ÖLDÜ (1) | kesinti 002 ölüm iz |
Sonuç: 15 / 15 (UTC'de M6 ayrı koşuda); yaşayan mutant yok.

## 9. HIZ (ders 47, 52, 53)
Ölçen: ikinci devam ajanı, 03.12.2026 01:14–01:35 UTC. Veri: ana oturumun temiz 100 bin verisinin (`ana-kabul/temiz-100k`, OKUNDU, yazılmadı) TAZE KOPYASI, her koşu ayrı
kopya (001: 404.871 satır, dosya ~273 MB; 002: 48.110 satır, ~32 MB); K 31.12.2025, bugün 10.10.2026 (sahte saat). Kod 57a020517 (ürün kodu c44b6d086 ile AYNI — yalnız ölçüm betiği
değişti). Betik `test/devir-d4c1-hiz-olcum.mjs` (devir ölçülmez; sonra Geri Al uçlardan: ön bilgi → başlat → iş bitti; 001'de devir de, Geri Al hazırlığı da yeniden başlatmada
uygulanır, yeniden başlatma süresi ölçülür). Koşucu kanıtta `d4c1-hiz-olc.sh.txt`: kopya `flock -s`, ölçüm `flock -x scratchpad/olcum.lock`; kilit alınınca yük okunur, > 2 ise TEK
seferlik 120 sn beklenir (döngü yok); geçerlilik betiğin kendi `yukBasta` alanıyla.

VERİ SEÇİMİ (madde 7: "değişmezler D4a TUR 2'ye bağlı nedenle tutmuyorsa … hangisi olduğu yazılır"): bu veride devrin değişmezleri TUTMUYOR (açık kalemler — D4a TUR 2; hesabı
atanmamış 102.00 / 108.00 — d4b2 §7 ile aynı) ve takas şartını tutan 100 bin'lik bir veri YOK (açık kalemsiz / evraksız / KDV'siz büyük veri üretilmedi) → devir, D4b tur 2'nin
ölçümüyle aynı biçimde `olcumSartAtla` ile (YALNIZ ÖLÇÜM) takaslandı. Geri Al'ın adımları (yedek, sayım, dosya değişimi / hazırlık, kayıt, taşıma, belgeler) devrin değişmezlerine
bakmaz, dosya boyuna bağlıdır. Geri Al bu veride TAMAMLANDI: 002 `done`; 001 `done` + yeniden başlatmada hazırlık uygulandı (`stagedOk: true`, `geriAl: true`), arşiv kaydı kalktı;
durduran neden yok, devirden sonra kayıt 0; 001'de tek uyarı "Program Yeniden Başlatılacak".

YÜK (ders 52; 4 çekirdek): 002 kilitte 3,15 → 120 sn bekleme → başta 0,42, sonda 0,70 GEÇERLİ; 001 başta 1,73, sonda 1,39 GEÇERLİ; 001 açılış tabanı 1. koşu başta 2,42 GEÇERSİZ
(kanıtta `-gecersiz-yuk-2-42` adıyla, kullanılmadı), 2. koşu 1,25 GEÇERLİ; açılış önce / sonra koşusu 1,16–1,69 GEÇERLİ.

| Adım (işaret adımın İŞİ BİTİNCE gelir; satır o adımın süresi) | 002 süre / olay döngüsü en çok | 001 süre / en çok |
|---|---|---|
| Ön bilgi (GET; "devirden sonra kayıt" sayımı iş parçacığında) | 1.199 ms / 14 ms | 617 ms / 12 ms |
| Başlat (POST: onay, parola, sayım) + bakım kipi | 342 / 11 | 952 / 21 |
| `devri-geri-al-oncesi-2025` zorunlu yedeği | 123 / 11 | 870 / 12 |
| Alan denetimi | 0 / 0 | 0 / 0 |
| Bakımda son sayım (iş parçacığı) | 193 / 10 | 335 / 10 |
| Günlük | 0 / 0 | 0 / 0 |
| Geri yükleme (002 canlı dosya değişimi; 001 hazırlık — zamanuyumsuz kopya) | 217 / 0 | 368 / 13 |
| Arşiv kaydının kaldırılması | 2 / 0 | (001'de açılışta) |
| Arşiv klasörünün `arsiv/silinen/`'e taşınması | 0 / 0 | (açılışta) |
| Eksik belge / mesaj arşivi tamamlama | 0 / 0 | (açılışta) |
| İz | 5 / 0 | (açılışta) |
| Bitiş (günlük silme, son özet, kip çıkışı) + durum yoklamasının gecikmesi (≤ 200 ms) | 179 / 12 | 472 / 13 |
| **Geri Al toplamı (başlat → iş bitti)** | **1.061 ms** | **2.997 ms** |
| Ön bilgi dahil | 2.260 ms | 3.614 ms |
| 002: Geri Al'dan sonra ilk istek (şirket yeniden açılır) | 1.536 ms / 0 ms | — |
| 001: yeniden başlatma (hazırlığın uygulanması + kayıt / klasör / belgeler / iz; sunucu dinlemeden önce) | — | 20.003 ms |
| 001: aynı kopyanın OLAĞAN açılışı (bekleyen hazırlık yok; taban, 2 açılış) | — | 16.878 / 16.664 ms |
| **Olay döngüsü en çok (bütün aşamalar)** | **14 ms** | **21 ms** (bütçe 50 ms ✓) |

AÇILIŞ ÖNCE / SONRA (ders 53 — `server/app.mjs` açılış yolu değişti: bekleyen Geri Al hazırlığı / yarım Geri Al günlüğü okunur): aynı taze kopyada (ısınma ile göçler önce
uygulandı) eski kod (`t252-d4c1-taban`, ayrı `git archive` kopyası) ve yeni kod sırayla, her biri 2 açılış × 2 tur: ESKİ 16.832 / 16.587 / 16.181 / 16.568 ms (ort. 16.542),
YENİ 17.174 / 16.332 / 17.282 / 16.427 ms (ort. 16.804) → +262 ms (%1,6); eski aralık 16,18–16,83 sn, yeni 16,33–17,28 sn — fark her çiftin İLK açılışında (+0,3 / +1,1 sn), ikinci
açılışta yeni daha kısa (−0,26 / −0,14 sn); okuma: GÜRÜLTÜ içinde, belirgin kötüleşme YOK (yeni kodun açılıştaki ek işi: yarım Geri Al günlüğünün denetimi — `routes/devir.mjs` açılış denetimi, şirket başına günlük dosyası; `app.mjs`te yalnız hazırlık işaretinin kimliği). Kanıt `d4c1-acilis-once-sonra.txt`.

OKUMA: (1) Geri Al'ın kendi adımları 100 bin'de 002'de ~1,1 sn, 001'de ~3,0 sn (+ yeniden başlatma); olay döngüsü bütçesi (50 ms) HER aşamada tuttu (en çok 21 ms — 001'in başlatma
isteği). (2) §12-3 (üç sayım): ön bilgi 0,6–1,2 sn, bakımdaki son sayım 0,19–0,34 sn; hepsi iş parçacığında, olay döngüsüne etkisi ≤ 14 ms → üç sayım düzeni hız açısından UYGUN
(öneri: kalsın — bayat onayı önleyen son sayımın bedeli bakım kipinde ≤ 0,35 sn). (3) 001'in yeniden başlatması 20,0 sn; bunun 16,7–16,9 sn'si programın bu veride OLAĞAN açılışı
(Geri Al'dan bağımsız, eski kodda da aynı), Geri Al'ın açılışa eklediği ~3,1–3,3 sn. (4) 1 M satır: ÖLÇÜLMEDİ (1 M veri kopyası bu kapsayıcıda yok). Doğrusal tahmin (YÖN GÖSTERİCİ,
ölçüm DEĞİL): 001 dosyası ~10× → zorunlu yedek ~9 sn, hazırlık kopyası ~4 sn, açılış payı ~30 sn; Geri Al ≤ ~1 dk, bütçe (5 dk) içinde görünüyor; ağır işler iş parçacığında /
zamanuyumsuz olduğundan olay döngüsünün büyümesi beklenmez (ölçülmedi). (5) Devrin kendisi bu turda ölçülmedi (D4b tur 2'nin işi — d4b2 §7; ana oturum yeniden ölçüyor).
Kanıt: `docs/kanit/2026-12-03/d4c1-hiz-olcum-{002,001}.{json,log}`, `d4c1-acilis-taban-001.json`, `d4c1-acilis-taban-001-gecersiz-yuk-2-42.json`, `d4c1-acilis-taban.mjs.txt`,
`d4c1-acilis-once-sonra.{txt,sh.txt}`, `d4c1-hiz-olc.sh.txt` (ölçüm verisinin parolası ortamdan — `OLCUM_PAROLA`; depoya yazılmaz; ilk gönderilen kopyada yazılıydı, bir sonraki
commit'te kaldırıldı — yalnız ana oturumun yerel ölçüm verisinin parolası, gizli anahtar değil).

## 10. DEVİR NEDEN DURDU — Geri Al'ın cümleleri (23 neden; `iletiler.mjs` DEVIR_GERI_AL_NEDENLERI; örnek değerlerle üretilmiş metinler `docs/kanit/2026-12-03/d4c1-iletiler-cumleler.md`)
Durduranlar (19): Geri Alınacak Devir Yok · Yalnız Son Devir Geri Alınır · Devir Kaydı Tutarsız · Devir Öncesi Yedek Bulunamadı · Devir Öncesi Yedek Bozuk · Yedek Bu Devrin Değil · Onay Eksik ·
Gerekçe Yazılmadı · Parola Doğrulanamadı · Devirden Sonra Kayıt Girilmiş (ikinci onay) · Başka Bir Devir İşlemi Sürüyor · Bekleyen Geri Yükleme Var · Geri Al Öncesi Yedek Alınamadı · Diskte
Yer Yok · Onaydan Sonra Kayıt Girildi · Dosya Kullanımda · Devri Geri Alma Yarıda Kesildi · Devri Geri Alma Tamamlanamadı · Devri Geri Alma Program Açılırken Uygulanamadı.
Uyarılar (4): Program Yeniden Başlatılacak · Arşiv Klasörü Taşınamadı · Bazı Belgeler Tamamlanamadı · Geri Alma Program Açılırken Tamamlanacak.
Her biri dört alanlı (ne oldu — yıl / sayı / tablo adı / MB; neden; yapılacaklar adım adım; gidilecek yer) + "Verileriniz değişmedi" güvencesi (durduranlarda; bakımda durunca "şirket devirli
hâlinde (arşiv ve yeni yıl dosyası aynen)"); iç kod / İngilizce / tablo adı / ISO tarih yok (`devir-d4c1-ileti`, iki örnek takımıyla). Bakımdaki şirket ve Geri Al sürerken ikinci istek D2'nin
bakım kapısı cümlesiyle (yukarıda §0-3). Ana oturumun okuması için örnek metinler kanıt dosyasında.

## 11. KULLANICIYA SORULMALI
- Geri Al'da YOK (para / kapama kuralı çıkmadı; WhatsApp ilkeyle).
- Devri Yenile için (KODLANMADI; tur 2'den önce): **S-YEN-1** — `d4c-yenile-tasarim.md` §4 (kısmen ödenmiş kalemin tutarı düzeltmeyle ödenenin altına iniyor: A ÖNERİ durur + çakışma
  listesi; B fazlası avansa; C uç durum böyle kalsın). Örnek: 1.000,00 TL kalem, 800,00 TL K sonrası tahsilat bağlı, düzeltme 600,00 TL → A: durur, bakiyeler değişmez; B: kalem kapanır, cari
  −200,00 TL (alacak).

## 12. BAŞ MİMAR KARARI GEREKİYOR
1. **Geri Al'ın 001 yolu kendi hazırlığını kullanıyor** (`stageRootUndo`: zamanuyumsuz kopya + yeniden denemeli taşıma) — görev metni `restoreCompany(...)` dedi; 002'de AYNEN bugünkü yol,
   001'de `restoreCompany` içinden `stageRootUndo`'ya dallanır (bugünkü `stageRootRestore` eşzamanlı `copyFileSync` → büyük dosyada olay döngüsü; işarete `geriAl` alanı). Açılışta UYGULAMA
   bugünkü `applyStagedRestore` (devirCheck kapalı) — UYGUN mu?
2. **"Devirden sonra girilen kayıt" sayımının tanımı** (`d4c1-tasarim.md` §3: eklenen + değişen (updated_at > devir anı) + silinen (tarih > K); 31 tablo; arşiv / ortak katman / iz / ayar
   sayılmaz) — onay.
3. Ön bilgi + başlatma + bakımdaki adım sayımı ÜÇ kez yapılıyor (bayat onay olmasın diye son sayım bakımda) — hız ölçümünde maliyeti ≤ 1,2 sn (ön bilgi) + ≤ 0,35 sn (bakımda), olay döngüsü ≤ 14 ms (§9) → öneri: kalsın.
4. Devir / Geri Al / (tur 2) Yenile için ORTAK tek "devir işi" kilidi (bugün `applyRunning` + `undoRunning`) — `d4c-yenile-tasarim.md` §3-4; ayrıca Yenile notunun §3 kararları 1–3.

## 13. 'D4a TUR 2'YE'
- Geri Al'ın TAKAS ŞARTI yok (geri yükleme dosya değişimi); ama yeniden devir (Geri Al → devir) BM-D4B2-1 gereği açık kalemli / evraklı / KDV'li şirkette yapılamaz — D4a TUR 2 kapatır.
- Yenile'nin plan okuyucusu (arşiv + yeni yıl iki dosyalı) — `d4c-yenile-tasarim.md` §0.

## 14. 'D4b DÜZELTMESİNE'
- `applyRunning` / `undoRunning` iki ayrı değişken → tek "devir işi" kilidi (öneri; tur 2'de Yenile üçüncüsü olur).
- `stageRootRestore` (bugünkü 001 geri yüklemesi) eşzamanlı kopya — Geri Al'ın `stageRootUndo` deseni (zamanuyumsuz + yeniden denemeli) genel geri yüklemeye de uygulanabilir (DÜŞÜK; hız).

## 15. 'D4c TUR 2'YE'
- `d4c-yenile-tasarim.md` (akış ↔ kod tablosu, kesme noktaları, 28 maddelik Nasıl bozulur?, test planı, hacim bütçesi, dosya sınırı, kararlar ve S-YEN-1).
- Yenile'den sonra Geri Al hangi yedeğe döner (zincir — Yenile notu §3-3): Geri Al'ın `pickDevirBackup`'ı çalışma kimliği zincirini (`renewedFrom`) izlemeli.
- d4b2 §11.1 (S-C5C-9 "Durduruldu (Devir)"): WHATSAPP DEVİRDE kararıyla devire YENİ kural yok; S-C5C-9'un devirdeki uygulaması Ödeme Hatırlatma kod turunun (Ç5-C) işi olarak kalır.

## 16. 'D5'E' (Geri Al ekranı)
- Uçlar: §0-1. Onay adımları: (1) ön bilgi penceresi — yıl, kesim, devir anı, devir öncesi yedeğin adı / tarihi / boyu, "devirden sonra girilen kayıt" tablosu (tür → eklenen / değişen /
  silinen) ve toplam, 001 ise "Program yeniden başlatılacak", durduran nedenler (hepsi birlikte, dört alanlı); (2) şirket kodu + "GERİ AL" yazımı + parola + gerekçe; (3) kayıt varsa İKİNCİ
  onay ("N kaydın kaybolmasını kabul ediyorum" — sayı aynen gövdeye `kayitSayisi`); (4) iş durumu (`asama`: kip → yedek → alan → sayim → gunluk → geri-yukle → kayit → arsiv → belgeler → iz),
  bitince uyarılar; 001'de yeniden başlatma bekleyişi.
- Bakım kapısının okuma reddi (arşiv açılışı — d4b2 §11.3) dört alana ekranla birlikte.
- Yazım düzeni: pencere "Devri Geri Al", düğmeler "Geri Al", "Vazgeç"; uyarı başlıkları yukarıdaki §10 adlarıyla (her sözcüğün ilk harfi büyük — katalogda öyle).

## 17. SÜRÜCÜ EŞLEMESİNE
`devri_geri_al {ad}` ve `devri_yenile {duzeltmeler[], bugun?, ad}` → `d4c-yenile-tasarim.md` §8 (uçlar, gövde, 001'de yeniden açılış).

## 18. SONRAKİ SÜRÜME (programı / kullanıcıyı etkilemeyen; 20.11 kuralı)
- Geri Al'ın 001 hazırlığında ve belge kopyasında kilitli dosya benzetimi yok (yalnız 002 dosya değişimi ve arşiv taşıma benzetildi).
- `waitUndo` yoklaması (25 ms) test yardımcısında — D4b deseniyle aynı.

## 19. DOĞRULANMADI
- WhatsApp (iii'): geri yüklemeden (ve Geri Al'dan) sonra makine defterinde durdurulmuş işin DOSYADAKİ satırı "running" kalıyor (iki yolda da AYNI; işçi göndermiyor). Bugünkü geri yüklemenin
  davranışı — Geri Al'a özgü değil; ekranda nasıl göründüğü OKUNMADI. M6 deneyinde `onRestored` atlanınca da ileti GİTMEDİ (ileti sayısı 0) — işçinin göndermemesinin nedeni okunmadı; testin dişi
  defterdeki "stop:restored" satırıdır.
- Komşu taramasının ölçütü (§2): liste kanıtta, onu üreten ifade kayıtta yok.
- Plan metnindeki "s28" / "G10.24" maddeleri bu turda okunmadı (Yenile notu özetten).
- Windows'ta çalışma (ana oturum CI ile).

## 20. DENENMEYEN
- Elle / ekran (ekran yok — D5). "Yanlış yedek: başka şirketin" API ile denenmedi (saf `pickDevirBackup` + `checkDevirBackup` dalı; iki şirketin yedek klasörü ayrı — kurmak için dosya
  taşımak gerekir); "bozuk yedek: yarım" saf yardımcıyla.
- İki yıllık arşiv zincirinde API'den Geri Al (yalnız saf `undoTargetOf` — iki yıl devri bu tabanda takas şartı yüzünden pahalı).
- Güncelleme kurulumu Geri Al sürerken (D2'nin bakım tutması — mevcut D2 testleri; Geri Al'a özgü test YOK).
- 1 M satırda Geri Al (§9: ÖLÇÜLMEDİ — 1 M kopya yok; yalnız doğrusal tahmin).
- Takas şartını TUTAN 100 bin'lik veride hız (§9 VERİ SEÇİMİ: böyle veri yok; ölçüm `olcumSartAtla`'lı devirden sonra).

## 21. CI listesine eklenecek
`test/devir-d4c1-*.test.mjs` `npm test` deseniyle zaten koşar (yeni e2e YOK). Ölçüm betiği `test/devir-d4c1-hiz-olcum.mjs` CI'ye girmez.

## 22. Kılavuz metni önerisi (son adayda; D5 ekranıyla)
"Devri geri almak için: Ayarlar › Yıl Sonu Devri › Devri Geri Al. Yalnız son yapılan devir geri alınır. Program önce şirketin şu anki hâlinin yedeğini alır, sonra şirketi devirden önceki
yedeğe döndürür. Devirden sonra girdiğiniz kayıtlar varsa sayısı gösterilir; bu kayıtlar 'Devri Geri Al Öncesi' yedeğinde kalır. İlk şirkette (001) program yeniden başlar."

## 23. Commit listesi, dal ucu, ana oturumun yeniden koşacağı komutlar
Taban `t252-d4c1-taban` = 4d82ddf0 (D4b tur 2 ucu). Yedek dalı `claude/ajan-252-d4c1` (zorla gönderme hiç yapılmadı; her commit'ten sonra gönderildi). Commit'ler (eskiden yeniye):
| Commit | Ajan | İçerik |
|---|---|---|
| 2180b08c6 | ilk | Devri Geri Al tasarım notu + Nasıl bozulur? listesi |
| 234338346 | ilk | Geri Al sunucu tarafı (ön bilgi, başlat, durum; günlük + açılışta tamamlama; 001 hazırlık) + ilk test |
| 12fbdfb3a | 1. devam | Geri Al yolları testi |
| 34d1f5d6c | 1. devam | kesme noktaları testi + açılışta iz bir kez düzeltmesi |
| ed699fcd6 | 1. devam | iletiler testi + "Yalnız Son Devir Geri Alınır" tam cümle |
| d76b24ae7 | 1. devam | WhatsApp devirde kabul testi |
| cd2e946a0 | 1. devam | Devri Yenile tasarım notu + Geri Al notuna eklemeler |
| e4164ff45 | 1. devam | WhatsApp kabulüne açık toplu iş (M6'yı öldürür) |
| 18fe8d5b2 | 1. devam | Kanıt: eski kod kırmızısı, yeni 44 / 44 iki TZ, mutasyon UTC, ileti cümleleri; hız ölçüm betiği |
| e18ff7a02 | 1. devam | rapor taslağı; Kanıt: mutasyon Europe/Istanbul |
| c44b6d086 | 1. devam | Kanıt: son kod 45 / 45 iki TZ; komşular 4 parça 2.245 / 2.245 (= `t252-d4c1-kesik2`) |
| 57a020517 | 2. devam | hız ölçüm betiği: ölçüm verisine kendi parolasıyla giriş, 001'de yeniden başlatmalar, açılış süresi (ana oturumun sakladığı yama) |
| 0086ad564 | 2. devam | Kanıt: hız 002 |
| eeab5e0ed | 2. devam | Kanıt: ölçüm koşucusu kopyasında parola ortamdan |
| 0c42d2a25 | 2. devam | Kanıt: hız 001 + açılış tabanı |
| 0ab5309d0 | 2. devam | rapor: ikinci devam notu, §2, §3 |
| 4231522ee | 2. devam | rapor §9; Kanıt: açılış önce / sonra |
| (bu commit) | 2. devam | rapor §23 — dal ucu `git ls-remote origin claude/ajan-252-d4c1` ile okunur (son iletide yazılı) |

Ürün kodu (`server/**`) en son ed699fcd6'da, testler en son e4164ff45'te değişti; sonrası yalnız kanıt / rapor / ölçüm betiği (CI dışı, `.test.mjs` değil).

Ana oturumun yeniden koşacağı komutlar (kendi sınama ağacında; `KANIT_DIR=<not defteri>`, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, yük koşuları `flock -s` ölçüm kilidi altında):
1. Yeni testler iki TZ (beklenen 45 / 45, ~80 sn):
   `TZ=UTC node tools/kanit.mjs kos d4c1-yeni-UTC -- node --test test/devir-d4c1-geri-al.test.mjs test/devir-d4c1-geri-al-yollar.test.mjs test/devir-d4c1-kesinti.test.mjs test/devir-d4c1-ileti.test.mjs test/devir-d4c1-whatsapp.test.mjs`
   ve aynısı `TZ=Europe/Istanbul` (`d4c1-yeni-Europe-Istanbul`).
2. Eski kod kırmızısı: `git worktree add --detach --no-checkout <yer> t252-d4c1-taban` → sparse (`server client test tools package.json package-lock.json`) → checkout; kopyaya YALNIZ
   `test/devir-d4c1-*.test.mjs` + `test/fixtures/devir-d4c1-ortak.mjs`; dosya dosya koşu. Beklenen: geri-al 0 / 1, geri-al-yollar 0 / 5, kesinti 0 / 32, ileti 0 / 5, whatsapp 0 / 2 — neden
   "Devri Geri Al yok (eski kod)" / "Devri Geri Al'ın iletileri yok" / bakım kapısında eski devir cümlesi (§3; iletisi okunmalı — ders 38).
3. Mutasyon (15 mutant, beklenen 15 / 15 öldü; iki TZ): `python3 -I docs/kanit/2026-12-03/d4c1-mutasyon.py.txt <ayrı kopya kökü> <TZ> <çıktı.json>` (koşucu dosyayı kopyada değiştirir,
   geri yazar; ana ağaçta KOŞULMAZ).
4. Komşular (189 dosya, 4 parça, beklenen 666 + 468 + 603 + 508 = 2.245, hepsi geçer): parça n için `node --test $(sed -n '<aralık>p' docs/kanit/2026-12-03/d4c1-komsu-liste.txt)`,
   aralıklar p0 `1,49`, p1 `50,99`, p2 `100,145`, p3 `146,189`; liste tamlığı ana oturumun kendi taramasıyla denetlenmeli (§2 TARAMA ÖLÇÜTÜ).
5. Hız (ölçüm `flock -x`, yük ≤ 2; temiz-100k `data/` klasörünün TAZE kopyası, her koşuda ayrı): `OLCUM_PAROLA=<ölçüm verisinin parolası> node test/devir-d4c1-hiz-olcum.mjs <kopya>/data
   2025-12-31 2026-10-10 002` ve `… 001`; açılış tabanı ve önce / sonra: `d4c1-acilis-taban.mjs.txt`, `d4c1-acilis-once-sonra.sh.txt` (kanıtta). Beklenen yön: Geri Al 002 ~1,1 sn, 001 ~3,0 sn +
   yeniden başlatma ~20 sn (olağan açılış ~16,7 sn), olay döngüsü en çok ≤ 50 ms.
6. Windows (ders 18, 48): dosya işlemi testleri (`devir-d4c1-geri-al-yollar`, `devir-d4c1-kesinti`) CI Windows × Node 22 / 24 iki koşu.
7. Birleşimde yeniden koşu: D4a tur 1 + D4b tur 1–2 ile TEK sınama ağacında (ders 41 — Geri Al ortak katmana / yedeğe / açılışa dokunuyor: şema kapısı + geri yükleme testleri komşu).
