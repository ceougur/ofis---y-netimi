# D4c TUR 1 — DEVRİ GERİ AL: kısa tasarım ve "Nasıl bozulur?" (2.5.2, devir yeri)

Görev metni `docs/devir/2.5.2-DEVAM/d4c1-istem.txt`. Taban `t252-d4c1-taban` (4d82ddf0 — D4b tur 2 ucu; `git log --oneline -1` ile doğrulandı). Dayanak: plan §6 + G5 + G7, tasarım
`D3-D4-TASARIM.md` §4.7, D2 §6 / §7 / §12, D4b tur 1–2 raporlarının "D4c'YE" maddeleri. Ekran YOK (D5); yalnız yönetici API'si. Devri Yenile'nin tasarımı ayrı belgede
(`d4c-yenile-tasarim.md`). Tek borç sırası, plan*.mjs, preflight.mjs, D4a tur 1'in dosyaları, ledger-vouchers / ledger-snapshots DEĞİŞMEZ; GÖÇ YOK.

## 1. Uçlar (system.manage; ortak katman — D2'nin bakım kapısı `admin/devir` yazmalarını herhangi bir şirket bakımdayken 503 ile durdurur)
- `GET /api/admin/devir/geri-al/on-bilgi?company=<id>` — YALNIZ OKUR (D5'in onay penceresinin verisi): geri alınacak devir (yıl, kesim, devir anı, devir çalışma kimliği), devir öncesi
  yedeğin durumu (tamam / yok / bozuk / bu devrin değil), "devirden sonra girilen kayıt" sayımı (aşağıda §3), 001 ise "program yeniden başlatılacak", DURDURAN nedenler (dört alanlı
  iletiler — DEVİR NEDEN DURDU) ve onay alanları (şirket kodu, "GERİ AL" sözcüğü). Sayım iş parçacığında (olay döngüsü — ders 47).
- `POST /api/admin/devir/geri-al` { company, year?, confirm (şirket kodu), onay ("GERİ AL"), password, gerekce, kayitSayisi } → { id, state }. kayitSayisi: ön bilginin "devirden sonra girilen
  kayıt" TOPLAMI — sayım > 0 iken ZORUNLU ve EŞİT olmalı (ikinci onay; bayat onay ile geri alma yok).
- `GET /api/admin/devir/geri-al/:id` — iş durumu { state running | done | stopped, asama, yil, yedek (geri-al-öncesi), kaynak (devir-öncesi), sonrakiKayit, sonuc, nedenler, uyarilar }.
- Onay düzeni geri yükleme ucununki (routes/admin.mjs `backups/restore`): şirket kodu + parola (verifyPassword); EK olarak "GERİ AL" yazımı (plan §6) ve gerekçe (denetim izi — G7).

## 2. Adım sırası (`server/lib/devir/undo.mjs` + `routes/devir.mjs` runUndo; kesme noktaları YALNIZ TEST `__devirUygulamaTest.geriAlKes` / `geriAlOl`)
Ön koşullar (bakım AÇILMADAN, yedek ALINMADAN; 409 / 400 / 403 + dört alanlı ileti):
yalnız yönetici; başka devir / Geri Al sürmüyor; şirket bakımda değil; şirketin arşivi var; istenen yıl kayıt defterindeki EN SON arşiv yılı (iki yıllık zincirde öncekinin Geri Al'ı reddedilir);
kayıttaki devir çalışması canlının `devir.years`'ındaki çalışmayla aynı (devirli hâl tutarlı); 001'de bekleyen yedekten geri yükleme yok; devir öncesi yedek (kayıttaki `backup` adı, yoksa
etiket `devir-oncesi-<yıl>` + aynı `runId`) VAR, bildirgesiyle aynı (verifyDevirBackup), bu şirketin (bildirge + veri dosyasındaki kimlik), içindeki veri dosyası bu yılı devredilmiş GÖSTERMİYOR ve
kayıt defterinin öbür arşivleriyle tutarlı (assertDevirConsistent — bu yıl hariç); onay (kod + "GERİ AL" + parola + gerekçe); sayım > 0 ise ikinci onay.
1. `kip` — `maintenance.enter(şirket, { reason: "devri-geri-al", runId: <geri al kimliği> })` (yazma 503, arka plan yazıcıları durur, güncelleme tutulur — D2). Ön izleme iş parçacıkları sonlandırılır (BM-4).
2. `yedek` — ZORUNLU `devri-geri-al-oncesi-<yıl>` (createDevirBackupFor — kalıcı sınıf, budanmaz; G5): yeni yıl dosyası + `arsiv/` (Devir Raporu dahil) + `belgeler/` + `mesaj-arsivi/` +
   `secret.key`. Alınamazsa (yer yok, dosya kullanımda) DURUR — hiçbir şey değişmedi.
3. `alan` — boş alan ≥ 3 × max(canlı, devir öncesi yedeğin veri dosyası) (geri yüklemenin hazırlık kopyası + kendi güvenlik yedeği). Yoksa DURUR.
4. `sayim` — devirden sonra girilen kayıtlar YENİDEN sayılır (bakımda değişemez); onaylanan sayıdan farklıysa DURUR ("ikinci onay" yeniden istenir).
5. `gunluk` — `<şirket veri klasörü>/devri-geri-al.json` (atomik: .tmp → ad değişimi) { id, devirRunId, yil, kesim, sirket, kaynak, yedek, gerekce, kayitSayisi, yapan, an }. AÇILIŞTA tamamlamanın
   dayanağı (§4).
6. `geri-yukle` —
   - 002+: `restoreCompany({ file: devir öncesi yedeğin veri dosyası, devirCheck: false, allowPaused: true })` — BUGÜNKÜ geri yükleme yolu (kendi `geri-yukleme-oncesi` güvenlik yedeği,
     hazırlık kopyası + göç, ortak katman / sayaç tabanı, yeniden denemeli dosya değişimi, `onRestored` → WhatsApp toplu işleri makine defterinde "restored" durdurulur + kullanım defteri). Canlı
     TEK adımda değişir.
   - 001: hazırlık (stageRootRestore deseni; zamanuyumsuz kopya — olay döngüsü) + işarette `geriAl: { id, devirRunId, yil }`, `devirCheck: false`; bakım kipi YENİDEN BAŞLATMAYA KADAR açık
     (D4b 001 deseni); `requestRestart("devri-geri-al")`. Açılışta `applyStagedRestore` uygular (WhatsApp: bugünkü 001 geri yüklemesindeki gibi "restored").
7. `kayit` — `removeArchive(şirket, yıl)` (kayıt defteri — yetkili kaynak ÖNCE). 001'de açılışta (adım 6'nın uygulandığı görülünce).
8. `arsiv` — `arsiv/<yıl>/` → `arsiv/silinen/<zaman>/<yıl>/` TAŞINIR (silinmez; moveWithRetry — Windows). Devir Raporu (`devir-raporu.json`) ve `arsiv-kaydi.json` klasörle birlikte taşınır.
   Taşınamazsa (kalıcı kilit) kayıt yine kalkmıştır → klasör "sahipsiz" listesinde (reconcile tanımaz: canlının devir.years'ında yıl yok); bir sonraki devir onu kaldırılmış arşivlere taşır
   (parkOrphanArchive). Uyarı "Arşiv Klasörü Taşınamadı".
9. `belgeler` — `belgeler/` YEDEKTEN GERİ YAZILMAZ (B-10): devir öncesi yedeğin `belgeler/<xx>/<sha>` dosyalarından canlıda OLMAYANLAR kopyalanır (içerik adresli; ad = özet, kopyadan sonra
   özet denetlenir); `mesaj-arsivi/`: canlıda olmayan dosyalar kopyalanır, olan dosyaya dokunulmaz (canlı olan yenidir — arşiv dosyaları yalnız büyür). `secret.key` CANLI kalır.
10. `iz` — yeni canlı dosyaya kısa süreli bağlantıyla: denetim izi `devir.undone` (yıl, kesim, devir çalışması, gerekçe, kayıt sayısı, iki yedeğin adı, arşivin taşındığı yer) + ayar
    `devir.lastUndo` (D5 gösterir; `devir.` anahtarları Şirket Verisini Sıfırla'da kalır). Günlük silinir. Kip kapanır (001'de açılışta zaten yoktur).
Adım 6'dan SONRAKİ hata devri geri getirmez (canlı zaten devir öncesi): 7–8 aynı süreçte BİR KEZ daha denenir; olmazsa günlük kalır, açılışta tamamlanır; uyarı. Adım 6 ve öncesindeki hata
→ "stopped", canlı aynen (özetle denetlenir), günlük silinir, 001'de hazırlık geri alınır (cancelRestore).

## 3. "Devirden sonra girilen kayıt" sayımının TANIMI (plan §6: "devirden sonra 37 kayıt girildi; geri alınırsa bunlar kaybolur — 'geri-al-oncesi' yedeğinde durur")
Karşılaştırma CANLI (yeni yıl) dosyası ↔ DEVİR ÖNCESİ YEDEĞİN veri dosyası (saat bağımsız; `ATTACH`, toplam SQL'de — ders 47), yalnız kullanıcı verisi tabloları:
cariler, cari hareketleri, kasa hareketleri, ödemeler, ürünler, stok hareketleri, taksit kartları / maddeleri / hareketleri, çek / senet ve olayları, faturalar, fatura mahsupları, KDV mahsupları,
banka / POS olayları, şüpheli alacak ve karşılıkları, banka hesapları, POS satışları, saklanan fişler, kayıtlar (records), notlar, görevler, telefonlar, hacizler, belgeler (case_documents),
personel, WhatsApp toplu gönderimleri ve mesaj gönderimleri, veri tablosu satırları (yalnız şemada `id` sütunu olanlar).
- EKLENEN: canlıda olup yedekte AYNI kimlikle olmayan satır, devrin ÜRETMEDİĞİ (devir_run = '' ; saklanan fişte kaynak `devir:` değil).
- DEĞİŞEN: iki dosyada da olan, canlıdaki `updated_at` devir anından (kayıttaki `createdAt`) SONRA ve yedektekinden farklı satır (devrin kendi güncellemeleri devir anından önce damgalanır).
- SİLİNEN: yedekte tarihi K'den SONRA olup canlıda olmayan satır (≤K satırları devrin budamasıdır, sayılmaz).
TOPLAM = eklenen + değişen + silinen. Arşiv dosyası, ortak katman (kullanıcı / oturum), denetim izi, ayarlar, Mutabakat Günlüğü SAYILMAZ (kullanıcı kaydı değil; denetim izi zaten geri-al-öncesi
yedeğinde). Bu kayıtların HEPSİ `devri-geri-al-oncesi` yedeğinde kalır; taşıyarak geri alma KAPSAM DIŞI (plan §6 BİLİNEN SINIR).

## 4. Yarıda kesilme ve açılışta tamamlama (her kesme noktasında şirket YA devirli YA devir öncesi)
Durum dosyadan okunur (D4b'nin `swappedLive` ölçütü): canlının `devir.years`'ı bu yılı GÜNLÜKTEKİ devir çalışmasıyla taşıyorsa geri yükleme OLMAMIŞTIR; taşımıyorsa olmuştur.
Açılışta (ortak katman kurulurken; 001 dahil — `applyStagedRestore`'dan SONRA) her şirketin `devri-geri-al.json`'u okunur:
- geri yükleme olmadı → günlük silinir; "devirli" hâl aynen (kayıt + arşiv + yeni yıl); `devir.lastUndo` = başarısız + ileti ("Devri Geri Alma Tamamlanamadı" / 001: "Program Açılırken
  Uygulanamadı"); iz `devir.undo_failed`.
- geri yükleme oldu → adım 7–10 tamamlanır (kayıt kalkar, klasör `arsiv/silinen/`'e, belgeler / mesaj arşivi tamamlanır, iz `devir.undone` (+ `tamamlandi: "acilis"`)), günlük silinir.
Bakım izi (`bakim-kipi.json`) yalnız bu Geri Al'ın girdileriyse "yarıda kalan bakım" sayılmaz (001'in bilerek açık tutulan kipi — D4b deseni).

## 5. Kesme noktası tablosu (beklenen; testler bu tablodan)
| Nokta | 002 ölüm (yeniden açılış) | 002 hata (aynı süreç) | 001 ölüm (yeniden açılış) | 001 hata (aynı süreç) |
|---|---|---|---|---|
| kip, yedek, alan, sayim | devirli | devirli, "stopped" | devirli | devirli |
| gunluk (günlük yazıldı) | devirli (günlük açılışta silinir, "tamamlanamadı") | devirli | devirli (hazırlık yok) | devirli |
| geri-yukle (canlı değişti / 001 hazırlık yazıldı) | DEVİR ÖNCESİ (açılışta 7–10 tamamlanır) | devir öncesi (7–10 aynı süreçte) | DEVİR ÖNCESİ (açılışta hazırlık uygulanır + 7–10) | devirli (hazırlık geri alınır) |
| kayit, arsiv, belgeler, iz | devir öncesi | devir öncesi (yeniden deneme / uyarı) | — (açılışta) | — |

## 6. Windows dosya işlemleri (ders 18, 48)
Arşiv klasörünün `arsiv/silinen/`'e taşınması (moveWithRetry; açılışta renameWithRetry), geri yüklemenin dosya değişimi (swapInRestoredFileAsync — D4b; 001 açılışta swapInRestoredFile), günlük
dosyasının yazımı (.tmp → ad), belge / mesaj dosyalarının kopyası (zamanuyumsuz copyFile; hedef .tmp → ad), -wal / -shm (geri yüklemenin yolu). Tutamaklar: şirket + arşiv örnekleri
`closeCompany`'de (restoreCompany 002; 001 için arşiv örnekleri ayrıca kapanır), ön izleme iş parçacıkları sonlandırılır. "Açmayı denedi → sonra dosya değişti": Geri Al sürerken arşiv açılmak
istenirse bakımdaki şirketin arşivi açılmaz (D2 tur 2); geri yüklemeden sonra ilk okuma devir öncesi dosyayı görür (test).

## 7. Nasıl bozulur? (testler buradan — CLAUDE.md test kuralı)
1. Zorunlu yedek atlanır / alınamadığı hâlde sürer → geri alınan yeni yıl kayıtları kaybolur. 2. Arşiv klasörü SİLİNİR (taşınmaz) → K yılının arşivi kaybolur. 3. Arşiv kaydı kaldırılmaz → K yılı
hem arşivde hem çalışma dosyasında (çift sayım). 4. Kayıt kaldırılır, geri yükleme olmaz (sıra yanlış) → K yılı hiçbir dosyada görünmez. 5. Belgeler yedekten ÜZERİNE yazılır → devirden sonra
eklenen belge kaybolur. 6. Belgeler hiç tamamlanmaz → devirden sonra silinip temizlenmiş belgenin dosyası yok (devir öncesi kayıt onu gösterir). 7. `mesaj-arsivi/` birleşmez (yedekten üzerine
yazılır / hiç gelmez). 8. `secret.key` yedekten yazılır → devirden sonra değişen entegratör / WhatsApp gizlisi açılamaz. 9. WhatsApp: dönen dosyadaki süren toplu iş makine defteriyle birleşmez
(yeniden başlar → aynı kişiye ikinci ileti); makine defteri silinir / değişir → "Daha Önce Gönderildi" kaybolur. 10. Yalnız-son-devir denetimi yok → 2025'in Geri Al'ı 2026 arşivini sahipsiz
bırakır. 11. İkinci onay atlanır / bayat sayıyla geçer. 12. Yanlış yedek: başka şirketin, başka devrin (Geri Al → yeniden devir → eski devrin yedeği), bozuk, yarım. 13. Geri Al sürerken ikinci
istek (aynı / öbür şirket, devir isteği) → çift işlem. 14. Kesinti her adım arası (tablo §5) → ara durum. 15. Disk dolu (yedek / hazırlık). 16. Kilitli dosya (Windows) arşiv taşımada / dosya
değişiminde. 17. 001: hazırlık uygulanamaz (güncellemenin deneme açılışı, bozuk hazırlık) → kayıt kaldırılmış ama canlı yeni yılda (K yılı kaybolur) — kayıt ancak uygulandıktan sonra kalkar.
18. İki şirket: öbürünün dosyası / arşivi / kaydı değişir. 19. Geri Al → yeniden devir: ön denetim "aynı yıl ikinci kez" der (kayıt kalmış); sahipsiz klasör engeller; açılışlar ilk devirden
farklı. 20. Geri Al'dan sonra eski bir yedekten genel geri yükleme: devirden SONRAKİ rutin yedek K yılını kaybettirir (assertDevirConsistent "devir-sonrasi-yedek" reddetmeli); devirden ÖNCEKİ
yedek yüklenebilmeli. 21. Güncelleme Geri Al sürerken kurulur (bakım tutması — D2) / 001 yeniden başlatması güncellemenin deneme açılışına denk gelir (hazırlık uygulanmaz → devirli kalır).
22. Açılışta yarım Geri Al'ın tamamlanmaması → kayıt kalır, canlı devir öncesi (çift). 23. Ret iletileri İngilizce / iç kodlu / sayısız. 24. Sayım devrin kendi satırlarını (açılışlar, N-13
fişi, evrak "devir" olayı) "devirden sonra girilen" sayar → kullanıcı gereksiz ikinci onayla korkutulur. 25. Bakım kapısının iletisi Geri Al'da "devir yapılıyor" der / 001 bekleyişinde
"devir hazırlandı" der.

## 8. D4b raporlarının "D4c'YE" maddeleri — bu turdaki yer
- d4b2 §11.1 (WhatsApp S-C5C-9 = A "Durduruldu (Devir)"): UYGULANMAZ — WHATSAPP DEVİRDE kararı (02.12) devir için YENİ kural yok, bugünkü kurallar; Geri Al bugünkü geri yükleme gibi
  (kabul testi bu turda). S-C5C-9'un devirdeki uygulaması Ödeme Hatırlatma kod turunun (Ç5-C) işi olarak kalır → raporda 'D4c TUR 2'YE' / Ç5-C notu.
- d4b2 §11.2 (Geri Al deseni hazır): uygulandı (restoreCompany + removeArchive + arsiv/silinen; 001 kendi hazırlığı devirCheck: false).
- d4b2 §11.3 (arşiv açılışının bakım iletisi tek cümle): Geri Al'ın bakım nedeni ("devir geri alınıyor") D2 iletisinde zaten var; dört alana çevrilmesi okuma reddidir (yazma kapısı değil) →
  D5'E (ekranla birlikte).
- d4b2 §11.4 (001 açılışında yer: güvenlik yedeği + hazırlık): Geri Al'ın 001 yolu 001 başlatmada AYNI hesabı ister → başlatmada 5 × (ROOT_SWAP_SPACE_FACTOR) denetlenir.
- d4b1 §10 / d4b2: Yenile'ye ait olanlar `d4c-yenile-tasarim.md`'de; tek borç sırasına bağlı olanlar 'D4a TUR 2'YE'.

## 9. WhatsApp kabul testinin BEKLENENLERİ (koddan ÖNCE; WHATSAPP DEVİRDE kararı + CLAUDE.md 'WHATSAPP SÜRENLER' genel ilkesi)
(a) devirden ÖNCE kabul edilen ekstre → yeni yılda aynı dönemde "Daha Önce Gönderildi" (ilke 3). (b) devirden SONRA kabul edilen → Geri Al'dan sonra aynı dönemde "Daha Önce Gönderildi"
(ilke 3 + 5: makine defteri dokunulmaz); "Yine de Gönder" (sendAgain) ile gider (ilke 4). (c1) devirden ÖNCE Sonucu Belirsiz (iş dosyada) → devirli dosyada ve Geri Al'dan sonra "Sonucu
Belirsiz" ile elenir; işteki onaylı Yine de Gönder çalışır (ilke 2, 4). (c2) devirden SONRA Sonucu Belirsiz (iş Geri Al'dan sonra dosyada yok, yalnız defterde) → bugünkü geri yüklemedeki
gibi yeni gönderimde ELENMEZ (kullanıcı kararı 31.10.2026 ek soru 1/4 "a"; ilke 5). (iii) devir anında açık toplu iş → Geri Al'dan sonraki adı ve kişinin aldığı ileti sayısı bugünkü geri
yüklemeyle aynı (çift ileti yok). (e) iki şirket: yalnız seçilenin toplu işleri durur. KÂHİN: aynı senaryo bugünkü "Yedekten Geri Yükle" ile koşulur (devir yerine rutin yedek) — sonuçlar
BİREBİR aynı olmalı (`test/devir-d4c1-whatsapp.test.mjs`).

## 10. DEVAM TURUNDA (03.12.2026) değişenler — gerekçeli
- §2 adım 10 / §4: açılışta tamamlamada iz `devir.undone` YALNIZ yoksa yazılır (`hasTrace`) — "iz" kesme noktasında (iz yazıldı, günlük silinmeden ölüm) açılış ikinci iz yazıyordu
  (kesinti testi `002 · ölüm · iz` kırmızısıyla bulundu).
- §1 "ikinci istek": Geri Al sürerken ikinci Geri Al / devir isteği rotaya hiç ulaşmaz — D2'nin ortak bakım kapısı 503 (`maintenance`, dört alanlı "devir geri alınıyor" cümlesi) verir;
  `geri-al-suruyor` (409) yalnız bakım AÇILMADAN önceki zamanuyumsuz ön koşul penceresinde (yedek denetimi + sayım) çıkar. Ön bilgi (GET) kapıdan geçer, nedenleri BİRLİKTE listeler.
- "Yalnız Son Devir Geri Alınır" iletisi yıl bilinmeyince de tam cümle (boş yıl "  yılının" yazıyordu; ileti testi buldu — program yolu her zaman yılı verir).
