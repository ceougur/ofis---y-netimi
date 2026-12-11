# 2.5.2 D5 TUR 2 — tasarım notu ve NASIL BOZULUR (koddan ÖNCE)

Taban: `t252-d5t2-taban` (85b8a017f — çalışma dalı + D4c TUR 2 ucu). YALNIZ İSTEMCİ + testler; sunucuya yazılmaz. Sunucu alanları
`server/routes/devir.mjs`, `server/app.mjs`, `server/routes/invoices.mjs`, `server/routes/accounts.mjs` ve örnek yanıtlar
`docs/kanit/2026-12-05/d4c2-d5/ornek-yanit.json`'dan OKUNDU; sunucuda olmayan alan kodlanmaz (eksikler §5 'D4c TUR 3'E' / 'D4a TUR 14'E').

## 1. (a) Ekran → uç / alan / ileti

| Ekran | Uç | Kullanılan alan | Ekrandaki ileti / metin |
|---|---|---|---|
| Yönetim › Yıl Sonu Devri › Durum: **Devri Yenile** düğmesi (yalnız son arşiv satırında; yalnız `system.manage` — sekme zaten o yetkiyle) | — | `archives[]` (son yıl) | düğme adı "Devri Yenile" |
| Devri Yenile penceresi — açılış ön denetimi | `POST /api/admin/devir/yenile {company, year, uyari:false}` (yan etkisiz: sunucu sırası 001 → süren iş → bakım → uyarı; uyarısız istek hiçbir şey başlatmaz) | 400 `yenile:uyari-onayi` → `ileti.neden` = sunucunun uyarı metni; başka her ret (409 `yenile:yenile-001`, `yenile:devir-suruyor`, bakım) → dört alan | uyarı metni sunucudan AYNEN; ret iletisi dört alanla |
| Devri Yenile penceresi — form | `POST /api/admin/devir/yenile {company, year, gerekce, uyari:true, ikinciOnay?}` | 200 → `{id, state, sonGun, oturum.adres, uyari}`; 409 `yenile:ikinci-onay` → ikinci onay kutusu + iletinin cümlesi; diğer ret → dört alan | gerekçe ≥ 3 harf (pasif düğmenin nedeni görünür yazı); "Uyarıyı okudum" kutusu |
| Yönetim › Yıl Sonu Devri › **Düzeltme Oturumu** paneli | `GET /api/admin/devir/yenile/:id` (aşamalı yoklama), `POST …/bitir`, `POST …/vazgec` | `state` (oturum / running / done / stopped), `asama`, `sonGun`, `oturum.adres`, `cakisma[]`, `nedenler[]`, `uyarilar[]`, `canli.ayni`, `rapor{yeni,onceki}` | "Düzeltme Ekranlarını Aç", "Bitir", "Vazgeç"; Bitir sürerken aşama adı; bitince Devir Raporu |
| Ana sayfa — **düzeltme oturumu kipi** (`/?hofCompany=<id>&hofArchive=<yıl>&yenile=<oturum>`) | şirket istekleri `?hofCompany&hofArchive&yenile` ile (HUB_ONLY uçları — `/api/admin/devir/*`, `/api/admin/maintenance` — sunucuda zaten oturuma gitmez) | `GET yenile/:id` → `sonGun`, `state` | şerit: "Devir Düzeltme Oturumu · <yıl> · <şirket> · Oturumun son anı <gün saat>" + Bitir + Vazgeç |
| Oturumda izinsiz yazma | herhangi bir şirket yazma ucu | 403 `devir-renew-read-only` → `error` | "Bu İşlem Oturumda Yapılamaz" penceresi; sunucunun cümlesi AYNEN |
| Oturum kapanmış / başka yönetici | herhangi bir şirket ucu | 404 `devir-renew-missing` / 503 `devir-renew-unavailable` → `error` | "Düzeltme Oturumu Kapandı" tam sayfa; sunucunun cümlesi AYNEN + "Yıl Sonu Devri'ne Git" |
| Öbür kullanıcı (oturum açıkken canlı şirkete yazma) | herhangi bir yazma | 503 `maintenance` → `ileti` (bakim-kapisi; "devir yenileniyor") | D5 TUR 1'in bakım penceresi AYNEN (dört alan) |
| Sonuç (devir / yenile sonrası; sayfa yenilense de) | `GET /api/admin/devir/rapor?company=&year=`; `rapor.pdf?company=&year=` / `rapor.xlsx?…` | `rapor`, `an`, `yapan`, `yedek`, `yenilenen[]`, `oncekiRaporlar[]`, `sonGeriAl` | "Devir Raporu" + PDF / Excel; "Önceki Raporlar" (adla sayısı + gün); "Son Devri Geri Al: <gün saat>" |
| Arşiv şeridi (`/?arsiv=<yıl>`; yönetici olmayan dahil) | `GET /api/admin/devir/arsiv-bilgi` (yönetici dışı) / `GET /api/admin/devir/archives` (yönetici — durum uyarısı için, bugünkü gibi) | `companyLabel`, `cutoff`, `renewedAt` | "… · Son İşlem Tarihi 31.12.2026 · 05.01.2027 tarihinde yenilendi" |
| Şirket seçici — arşiv satırları (yönetici olmayan dahil) | `arsiv-bilgi` | `companyId`, `year` | "001 · Firma · 2026 (Arşiv)" |
| 'Arşivi Aç' (her giriş) | `POST /api/companies/select` + adres `/?arsiv=<yıl>&sirket=<id>` | — | sayfa adresteki şirketin arşivini açar (pencere seçimine bağlı değil) |
| Çek / senet kartı — Bankada Tahsilde | `GET /api/workspace/cheques/:id` | `collection.archive.{label,fisNo}` | "Ziraat Bankası · Tahsil Hesabı · 10.12.2026 · Arşiv 2026 · BNK-2026-000005" |
| Kapatılacak Fatura seçicisi (tahsilat / ödeme; çek / senet formu) | `GET /api/workspace/invoices?…&pay=open&side=&account=` | `devirKalemleri[]` (`id`, `number`, `issueDate`, `remaining`, `year`) | "Arşiv 2026 · FIS2026000000001 · 12.12.2026 · Kalan 500,00 ₺"; seçilince `invoiceId` = sunucunun verdiği `id` |
| Mahsup Et seçicisi | `GET /api/workspace/invoices/:id/offsets` | devir kalemi YOK (uç vermiyor, `POST …/offsets` kalemi karşı belge olarak KABUL ETMİYOR) | değişmez → 'D4c TUR 3'E' |
| KDV Özeti (Rapor Merkezi) | rapor ucu | dönem (`from`/`to`) + `ledger/lock.devirBase` | D5 TUR 1'in ortak notu + Arşivi Aç; BİLİNEN FARK cümlesi: koşul yanıttan okunamıyor → 'D4a TUR 14'E' (koşulsuz gösterilmez) |
| Banka › Hareketler, Kasa | liste uçları | süzgecin `from`/`to` | D5 TUR 1'in ortak notu |
| Yedekler › Devir Yedekleri | `GET /api/admin/devir/backups` | `title` | ham klasör adı yerine "Devir Öncesi Yedek · 2026 · 05.12.2026 03:52 · Ofis yöneticisi" |
| Devri Geri Al penceresi | `geri-al/on-bilgi` | `yedek.baslik`, `sonGeriAl` | "Dönülecek Yedek" başlıkla; yenilenmiş arşivde "ilk devrin öncesine döner" cümlesi |
| Ön Denetim / Onay (C1) | `uygula-dene` | `S.dene.state` | Denetle durdu / başarısızken İleri ve Devri Başlat PASİF + neden: "Denetle durdu; nedeni yukarıda. Düzeltip Denetle'ye yeniden basın." |
| Şirket Verisini Sıfırla (F) | önce / sonra `GET /api/workspace/ledger/lock?hofCompany=<şirket>` + `POST /api/companies/:id/reset` (`unlocked`; varsa `onceki`/`sonraki` alanları) | `lockedUntil`, `devirBase` | §4 |
| Nereye `whatsapp:batches` | — | — | WhatsApp penceresi açılır, Gönderimler düğmesine basılır (yalnız bildirim değil) |
| Arşiv / oturum kipinde '+ Sayfa' | — | `HOF.archiveYear` | arşivde gizli; oturumda da gizli (sayfa ekleme oturumun işi değil) |

## 2. (b) Düzeltme OTURUMU'nun istemci modeli

- KİP: `HOF.renewSession = {id, year, company}` yalnız ana sayfada ve adreste `yenile` + `hofArchive` (dört hane) + `hofCompany` üçü birlikte varken. Yoksa `null`
  ve HİÇBİR davranış değişmez (devirsiz ve arşiv kipinde hof-core aynen).
- İSTEKLER: `HOF.archiveYear = year` (istekler `hofArchive` alır); `HOF.apiUrl` ayrıca `yenile=<id>` ekler; `HOF.companyId = company` (oturumun şirketi; pencerenin
  seçimine bağlı değil). Ortak katman yolları (`/api/auth|companies|…`, `/api/admin/devir|maintenance`) sunucuda zaten oturuma gitmez.
- İZİNLER: okuma izinleri (arşivdeki liste) + oturumda sunucunun izin verdiği modüllerin yazma izinleri (fatura, cari, kasa, stok, çek / senet, taksit, banka, KDV
  mahsubu — `server/lib/devir/renew.mjs` RENEW_WRITE_ALLOWED'ın modülleri). Ayar yazmaları (Fatura Ayarları, Banka Ayarları) verilmez. Sunucu her yazmayı yine kendisi süzer.
- BAYRAKLAR: arşiv kipinin yazma bayrağı süzgeci (`HOF.archiveReadOnly`) oturumda ÇALIŞMAZ (oturum yazılabilir kopyadır; sunucunun bayrakları geçerli — e-Belge
  gönderimi zaten kapalı).
- İZİNSİZ YAZMA: 403 `devir-renew-read-only` → tek pencere, sunucunun cümlesi; 30 sn içinde yinelenmez.
- ÇIKIŞ: şeritteki Bitir / Vazgeç (onaylı) ya da Yönetim'deki panel. Bitir → istek gönderilir, sekme `hof-devir-is {tur:"yenile"}` kaydını yazar ve Yönetim › Yıl Sonu
  Devri'ne geçer (orada yoklanır). Vazgeç → sonucu söyleyen cümle şeritte; "Yıl Sonu Devri'ne Git".
- YENİDEN BAĞLANMA: Yönetim sayfası açılışta `GET /api/admin/maintenance` okur; bu şirkette `reason: "devri-yenile"` kaydı varsa `runId` = oturum kimliği → panel
  oturumu / süren Bitir'i gösterir. Bitir bittikten sonra bakım kalkar → sekmedeki `hof-devir-is {tur:"yenile", id}` ile sonuç okunur (404 → arşiv listesinden: `renewedAt`).
- SÜRE AŞIMI (sonGun): şerit her yoklamada durumu okur (görünürken 15 sn, gizliyken 60 sn). Oturum `stopped` (asama `sure-doldu`) ya da 404 olunca şerit "Düzeltme
  Oturumu Kapandı" + sunucunun cümlesi; düzeltme ekranları yazmaya çalışırsa 404 `devir-renew-missing` aynı pencereyi açar.
- ÖBÜR KULLANICI: oturum açıkken şirket bakımdadır; öbür kullanıcının yazması 503 `maintenance` (D5 TUR 1'in bakım penceresi, "devir yenileniyor"). Bu turda değişmez.
- YOKLAMA (Yönetim paneli): `oturum` → 15 sn (gizli 60 sn); `running` (Bitir) → D5 TUR 1'in `yoklamaAraligi` (1 sn / gizli 5 sn).

## 3. (c) NASIL BOZULUR

1. Bitir'e iki kez basmak → düğme ilk tıklamada pasif; ikinci istek giderse sunucu 409 `yenile:oturum-durumu` → dört alan (oturum zaten bitiriliyor). Test: e2e çift tıklama.
2. Bitir sürerken sekme kapanır / sayfa yenilenir → bakım kaydından (`devri-yenile`, `runId`) ve sekme kaydından yeniden bağlanır; sonuç kaybolmaz. Test: e2e sayfa yenileme.
3. Vazgeç'ten sonra düzeltmeler yok mu → ekrandan sayılır: Cari kartındaki bakiye ve yeni yılın açılışı Vazgeç öncesiyle AYNI; veri tabanından da. Test: e2e.
4. Adres çubuğundan izinsiz sayfa (oturumda Ayarlar / Fatura Ayarları / kayıt silme) → izin süzgeci düğmeyi göstermez; zorla istek 403 `devir-renew-read-only` → pencere. Test: e2e zorla yazma.
5. İki yönetici → oturum yalnız açan yöneticiye (sunucu 404 `devir-renew-missing`); öbür yöneticinin Yönetim paneli bakım kaydını görür, oturumu "başka yönetici" diye gösterir (yalnız Vazgeç değil — sunucu öbür yöneticiye de GET verir; Bitir / Vazgeç sunucuda yöneticiye açık: bu davranış sunucunundur, ekran yalnız gösterir).
6. 001 → durum yanıtında "yenilenebilir mi" yok → düğme açık; açılış ön denetimi 409 `yenile:yenile-001` dört alanla, form açılmaz. D4c TUR 3 001'i açarsa aynı ekran forma geçer (kod değişmez).
7. Oturum açıkken öbür kullanıcı → 503 bakım penceresi (dört alan). Test: e2e (ikinci bağlam).
8. S-YEN-1 çakışması → Bitir `stopped`, nedenler + çakışma tablosu (tarih, kayıt türü, bağlı tutar, önceki / düzeltilen kalem, Türkçe neden) + güvence; hiçbir sayı değişmez (veri tabanı özeti önce = sonra). Test: e2e.
9. Yenile'den sonra Geri Al → ilk devrin öncesine (sunucu); pencere yedeğin başlığını ve "yenilenmiş devir" cümlesini gösterir. Test: e2e.
10. Uzun ileti (çakışma 5'ten çok; 2.000 karakterlik ayrıntı) → kart kendi kutusunda sarılır / kayar; sayfa yatay kaymaz. Test: saf + e2e dar ekran.
11. Dar ekran (390 px) → şerit iki satıra iner; düğmeler görünür; sayfa yatay kaymaz. Test: e2e.
12. Klavye → Tab ile gerekçe → onay kutusu (Space) → Başlat (Enter); Esc pencereyi kapatır (oturum açılmadan). Bitir / Vazgeç onayları Enter / Esc. Test: e2e.
13. Seçici: devirsiz dosyada seçici DOM'u eski ↔ yeni birebir; devirli dosyada kalem satırı + yanlış kimlik → sunucu 404 → ileti AYNEN. Test: e2e + saf.
14. Seçici: 'Otomatik' (FIFO) seçilseydi aynı sayıyı veren veri → DERS 59: ikinci açık kalem (daha eski vadeli Borç Yaz) ile ayırt edilir.
15. KDV Özeti BİLİNEN FARK cümlesi koşulsuz → gösterilmez (koşul okunamıyor). Test: saf + e2e (devirli dosyada cümle YOK).
16. F: kilit 03.01.2027 → sıfırlama sonrası 31.12.2026 (devir tabanı) → "Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi"; kilit 31.12.2026 → değişmedi → kilit hakkında HİÇBİR şey; devirsiz → "kaldırıldı". İkinci okuma düşerse → kilit cümlesi yazılmaz (yanlış "kaldırıldı" yok). Test: e2e üç durum + saf (alanlı yanıt taklidi).
17. C1: Denetle `stopped` / başarısız → İleri ve Devri Başlat pasif + neden. Test: saf (ileriDurumu) + e2e.
18. Arşivi Aç iki pencere / iki şirket → adres şirketi taşır; başka şirketin arşivi açılmaz. Test: e2e (pencere A 002 Yönetim, pencere B 001'e geçer, A'da Arşivi Aç).
19. Yönetici olmayan → Yıl Sonu Devri sekmesi yok, Yenile uçları 403, şeritte yenilenme bilgisi VAR (arsiv-bilgi). Test: e2e.
20. Oturum şeridi devirsiz / arşiv kipinde görünmez; arşiv şeridi oturumda görünmez (tek şerit). Test: e2e.
21. Rapor ucu 404 (devir yok / raporsuz) → sonuçta rapor yerine sunucunun dört alanlı iletisi. Test: saf.
22. `+ Sayfa` arşivde / oturumda gizli; çalışma yılında görünür. Test: e2e.
23. Sonuç sayfası yenilense de rapor görünür (ön izlemeye bağlı değil). Test: e2e.

## 4. F — Şirket Verisini Sıfırla'nın kilit iletisi

- İstemci sıfırlamadan ÖNCE ve SONRA `GET /api/workspace/ledger/lock?hofCompany=<şirket>` okur (`lockedUntil`, `devirBase`). Yanıtta `onceki` / `sonraki` (ya da
  `lockBefore` / `lockAfter`) alanları varsa (D4a TUR 14'ten sonra) onlar kullanılır — iki yol da saf testte (alanlı yanıt taklidi).
- Karar (saf işlev `sifirlaKilitCumlesi({onceki, sonraki, devirBase, unlocked})`):
  - sonraki = devirBase ve onceki ≠ sonraki → "Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi." — tarih eki: gün sayısının okunuşuna göre (01..31 → 'e/'a/'ye/'ya …) değil; tarih
    hep "31.12.2026" biçiminde olduğundan ek YILIN okunuşuna göre seçilir (2026 → "altı" → 'ya; 2027 → "yedi" → 'ye; …) — saf işlev tablosu.
  - onceki = sonraki → kilit hakkında HİÇBİR şey.
  - devirBase boş ve onceki dolu, sonraki boş → bugünkü cümle "Dönem kilidi (gg.aa.yyyy) kaldırıldı." AYNEN.
  - okunamadı → kilit cümlesi yazılmaz.
- Onay penceresi girişi: devirli dosyada (önceden okunan `devirBase` dolu) "Dönem kilidi varsa o da kaldırılır" yerine "Dönem kilidi devir tabanında (31.12.2026) kalır;
  ondan sonraki kilit kaldırılır" cümlesi; devirsizde metin AYNEN.

## 5. Sunucuda olmayanlar (KODLANMAZ)

D4c TUR 3'E: (1) devir durum / arşiv yanıtında "yenilenebilir mi + neden" (001 düğmesini baştan kapatmak için); yan etkisiz ön bilgi ucu (uyarı metni, ikinci onay gerekli mi);
(2) çakışma satırında cari adı ve kalemin belge numarası (bugün yalnız kimlikler — ekranda gösterilmez); (3) önceki Devir Raporlarının içeriğini okuyan uç (bugün yalnız dosya adları);
(4) Mahsup Et'te devir kalemi (uç listelemiyor ve karşı belge olarak kabul etmiyor). D4a TUR 14'E: (5) KDV Özeti'nde "önceki yıllarda mahsupsuz ay vardı" koşulu / metni;
(6) Şirket Verisini Sıfırla yanıtında önceki / sonraki kilit.

## 6. (d) DERS 59 tablosu — hangi yanlış kod bu testi geçerdi?

| Kabul | Ayırt edici veri | Yanlış yol → farklı sayı |
|---|---|---|
| Bitir sonrası açılış | Aralık borcu 700,00 → oturumda 900,00; ayrıca 500,00 + 100,00 KDV yeni Aralık faturası | eski rapor / eski açılış: cari 2 açılışı 700,00 (≠ 900,00); yeni fatura kalemi yok (Faturalı Cari kalemleri 1 ≠ 2) |
| Çakışma (S-YEN-1) | Ocak tahsilatı 400,00 faturaya (1.200,00) bağlı; oturumda fatura 300,00'e indirilir | çakışma listesi gösterilmeyen kod: tablo satırı yok; sayıları değiştiren kod: veri özeti önce ≠ sonra |
| Vazgeç | oturumda 700,00 → 900,00 | Vazgeç'i uygulayan kod: cari bakiyesi 900,00 (≠ 700,00) |
| Seçici | Faturalı Cari'de iki açık kalem: fatura kalemi (vade 12.12.2026, kalan 800,00) + Borç Yaz kalemi (01.11.2026, 200,00); Ocak tahsilatı 300,00 fatura kalemine | Otomatik (FIFO) gönderen kod: Borç Yaz kalemi 0, fatura 700,00 (doğru: Borç Yaz 200,00, fatura 500,00); yanlış kimlik: 404; cari bakiye devirsiz eşiyle aynı |
| F | kilit 03.01.2027 / 31.12.2026 / devirsiz 30.06.2026 | "kaldırıldı" diyen kod: üç durumda aynı cümle; hiç yazmayan: devirsizde cümle yok |
| C1 | Denetle `stopped` | İleri açık bırakan kod: düğme `disabled=false` |
| Sonuç kalıcı rapor | sayfa yenileme | ön izlemeye bağlı kod: rapor yok |
| Arşivi Aç iki pencere | A: 002, B: 001'i seçer | seçime güvenen kod: 001'in arşivi (yok → hata) açılır |
