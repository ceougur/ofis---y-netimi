# 2.5.5 `kucuk-e` — İŞ EMRİ: ekran küçükleri, WhatsApp cümleleri, şirket yetkisi

Ajan: `kucuk-e`. Taban: `t255-taban` (2.5.4'ün son hâli; satırlar 4dc6c5185'e göre, işlev adı esastır). Göç YOK, yeni sütun YOK, para sayısı değişmez. Kısaltma: `C/` = `client/assets/`, `S/` = `server/`.

## 1 KARARLAR
- Kullanıcı (23.12.2026), planın önerilerine AYNEN: "Hepsinde öneri".
- E12, S-255-SIRKET-YETKI (kullanıcı 14.11.2026: "bana sorun varsa önerilerini uygula"): yetkili olduğu tek şirket silinen kullanıcı ilk şirkete düşmez, 'Yetkili olduğunuz şirket yok; yöneticinize başvurun.' görür. Yönetici ve ana şirkete yetkili kullanıcı etkilenmez.
- DEVİR NEDEN DURDU (kullanıcı 27.11.2026): devirdeki her cümle açık Türkçe, yazdığı adım DOĞRU ve yapılabilir olur (E3, E4, E16).
- Pasif düğmenin nedeni görünür yazıdır (kalıcı ürün kararı) → E11.
- BAŞ MİMAR KARARLARI: E4'ün cümlesinde gün yazılmaz (aşağıda nedeni); E5'te yalnız ülke kodundan hemen sonraki, parantez içinde TEK '(0)' atlanır; E7'de yalnız 'depozito' eklenir; E10'da dokunulmamış kutu yazılmaz; E12'de bütün şirket kutuları elle kaldırılan kullanıcı BUGÜNKÜ GİBİ 001'dedir.

## 2 BUGÜN NASIL
- E1 `S/routes/workspace.mjs:663–669`: sorgu bütün ofisin görevlerinden ilk 500'ü alır (aciller önce), kişi süzgeci SONRA (`assignedTo`, `visibleTasks` :25–29). 'Verdiğim Görevler' `C/hof-workspace.js:854–856` `status=open` ister, `actorId`'yi istemcide süzer. Rozet ve acil uyarı da `mine=1` okur (:1124, `C/hof-alerts.js:652`).
- E2 `workspace.mjs:245, 255, 262` (`columns/add`, `hide`, `unhide`) ve `S/routes/trash.mjs:276` (Silinenler'den sütun geri) olayı `"source"` türüyle yayar; `C/hof-boot.js:229–234` tabloyu yalnız `"records"` türünde yeniler. Sütun sırası (`columns/order`) `"records"` yayar.
- E3 `C/hof-devir.js:778–783`: 'Şirket Bakımda' penceresi Yönetim'de de açılır; 'Nereye' düğmelerinin genel dinleyicisi `if (!YONETIMDE)` içindedir (:809–814). Sihirbazın kendi dinleyicileri (:1756, :1959, :2003) bu pencereyi kapsamaz.
- E4 `S/lib/period.mjs:53` (`periodLockedIletisi`, `oturum` dalı): 'sonra aynı yerden kilidi yeniden <gün> gününe alın ve Bitir'e basın'. Oysa Bitir kilidi, oturum açılırken okunan güne KENDİSİ koyar (`S/routes/devir.mjs` `job.kilit`, `restoreRenewLock`). `<gün>` o anki kilittir:
  kullanıcı kilidi oturumda 25.12'ye çektiyse cümle 25.12 yazar, Bitir ise 31.12'ye koyar. `hof-devir.js:662` (oturumun Dönem Kilidi penceresi) aynı gereksiz işi ister; orada `asil` doğru gündür.
- E5 üç okuyucu: `C/hof-workspace.js:42–66` `phoneAfterPlus` (kart düğmesi ve 'Karttaki Numaralar'), `C/hof-doc-share.js:68–84` `numaraOku` ('Kime?' kutusu), `S/lib/whatsapp/alici.mjs:9–30` `waNumber` (cari telefonu; `e164Of` onu çağırır). '+49 (0) 1512 3456789' üçünde de 49**0**15123456789 olur;
  '+90 (0) 500 111 22 33' sunucuda 'Numara eksik ya da fazla haneli' diye elenir.
- E7 `C/hof-doc-share.js:58` `cT` ve derlenmiş paketteki aynısı: para adlarında 'depozito' yok → 25000 olduğu gibi yazılır.
- E8 `hof-devir.js` `.hof-devir-sonuc-kart` kartları (:1174, :1184, :1642, :1658): son satır `.adm-actions`, üst boşluğu yok (`C/hof-ui.css:10861` yalnız alt boşluk). E16 :1656–1661: kullanıcının KENDİ Vazgeç'inden sonra kart 'Neden Duruyor' der. E17 :188–198 `nedenlerHtml`: 0 nedende de kırmızı rozet (`C/hof-devir.css:51`).
- E9 `C/hof-ui.css:3154` `.hof-cash-add`: satır kırmaz, düğme yazısı kırılır (1366'da '+ Tahsilat' iki satır; 390'da pencere 318 piksel taşar).
- E10 derlenmiş pakette `dt()` ('Notu Kaydet', yalnız haciz takipli sektörde görünür): kutu, not yokken tablodaki açıklamayı gösterir; düğme kutudakini not olarak yazar, tablodaki sonraki değişiklik bir daha görünmez.
- E11 `client/admin.html:142, 168, 204` ve `C/admin.js` (`#adm-office` :1027, `#adm-negative` :1351, `#adm-network` :1521 kaydetme; okuma `loadSystem` :1561, `loadNegative` :1342, `loadNetwork` :1511): düğmeler değer gelmeden açık; o anda basılırsa Ofis Adı boş, Eksi Bakiye 'Uyar', ağ 'Otomatik' yazılır.
- E12 `S/lib/companies.mjs:419–431` `accessOf`: kayıtlı şirketlerin hiçbiri kalmadıysa `[001]` döner; `selectedFor` (:434) da 001 verir. ÖLÇÜLDÜ: yalnız 002'ye yetkili kullanıcı, 002 silinince 001'in carilerini görür VE 001'e yeni cari yazar.
- E13 `hof-workspace.js:858`: Dosya No'suz kaydın görevi iç kodu yazar: Excel'den gelende 'satir:83c7…', programdan açılanda 'case-1f2e…' (`S/routes/workspace.mjs:156`). Görev satırından kayda gidilmez; zildeki 'Kayda Git' doğru kaydı açar. E14 `C/hof-table.js:292` `deleteRow`: onay, Kayıt Adı yerine satırdaki ilk kalın yazıyı söyler. E15 `C/hof-documents.js:263–285` `one()`: reddedilen dosyanın adı bildirimde yok.
- W1 `C/hof-whatsapp.js:27, 40`; W2 `:24` ('bakiyeniz yok' → 'Güncel bakiyeniz yok ₺0,00.'); W3 `C/hof-whatsapp-api.js:240` ('Durduruldu: Durduruldu (Devir): …').

## 3 YAPILACAK
**E1.** `GET /api/workspace/tasks`'a `given=1` eklenir: `actorId === user.id` olanlar. Süzgeç 500 sınırından ÖNCE: kişiye göre süzülen her istekte (`mine`, `given` ya da `tasks.viewAll` yetkisi olmayan) sorgu sınırsız okunur, süzülür, sonra `.slice(0, 500)`; süzgeç yoksa (herkesi gören, 'Tüm Açık Görevler', 'Tamamlananlar')
`LIMIT 500` SQL'de kalır. Sıralama ve satır alanları AYNEN. `mine` ile `given` birlikte gelirse `mine` geçer. İstemci: 'Verdiğim Görevler' `status=open&given=1` ister, istemcideki `actorId` süzgeci kalkar.
**E2.** Dört yerde olay türü `"source"` → `"records"` (üç sütun ucu + `trash.mjs`'in `source === "column"` dalı); öbür alanlar (`column`, `datasetKey`) aynen. Sekme uçları (`tabs/*`, `trash` 'tab' dalı) ve :777, :782 AYNEN `"source"`.
**E3.** Genel dinleyici iki sayfada da kurulur; Yönetim'de seçici `[data-devir-bakim] [data-devir-git]`, ana sayfada bugünkü `[data-devir-git]`. `nereyeGit`: Yönetim'deyken adres `/admin.html` ile başlıyorsa sayfanın şirketi eklenir: `/admin.html?sirket=<HOF.companyId>#devir` (yoksa yeni sekme SEÇİLİ şirketi açar,
bakımdaki şirketi değil; ana sayfada bunu `hof-boot.js` `withCompany` yapıyor, Yönetim'de yok). Yeni sekme TEK; pencere ve sayfa yerinde kalır.
**E4.** `period.mjs:53` cümlesi: `Düzeltmeyi yapın ve Bitir'e basın; Bitir, kilidi oturumdan önceki gününe kendisi geri alır` (gün YAZILMAZ: bu işlev yalnız o anki kilidi bilir). Birinci adım, kod, makine alanları, oturum dışındaki adımlar AYNEN.
`hof-devir.js:662`: 'Kilitli dönemdeki bir kaydı düzeltmek için kilidi o günün bir gün öncesine alın. Düzeltme bitince Bitir, kilidi yeniden <asil> gününe alır. Çalışma yılının kilidi değişmez.'
**E5.** Üç okuyucuda AYNI kural: '+' (kutuda ve sunucuda '00' da) + en çok üç haneli ülke kodu (parantezli yazılmış olabilir) + yalnız boşluk + TAM OLARAK '(0)' → '(0)' atlanır, gerisi bugünkü kural. '(06)', parantezsiz '0', numaranın içindeki başka '(0)' ve ülke kodu olmayan yazılış atlanmaz.
Sunucuda kural hücrenin İLK numarasına (`first`) uygulanır. Kartta `phoneAfterPlus`'ın döndürdüğü `end` yazıdaki yeri göstermeye devam eder (ör. '(0)' aynı uzunlukta boşluğa çevrilir). `numara-okuyucular.mjs`'in kestiği işaretler (`MI2-NUMARA-BASLA` …) yerinde kalır.
KİME KAÇ KEZ: kural DEĞİŞMEZ. 'Bu dönem gönderildi mi' cari + tür + dönemle tutulur, numarayla değil; numara gönderim anında karttan yeniden okunur (`queue.mjs:1708–1715`). Sonucu: yanlış numaraya gidip BAŞARISIZ olan kişi yeniden seçilebilir ve doğru numaraya gider (ilke 1); BELİRSİZ kalan yalnız 'Yine de Gönder' ile (ilke 2);
kabul edilmiş kişi aynı dönemde elenir (ilke 3). Yeni olan tek şey: '+90 (0) 5…' yazılmış cariler artık 'Numarası Yok / Hatalı' diye elenmez, listeye girer (İLKEYLE).
**E7.** `hof-doc-share.js` `cT`'nin para adlarına `maliyet`ten sonra `|depozito`. BAŞKA AD EKLENMEZ. Paketteki eşi bölüm 13'tedir (ana oturum).
**E8, E16, E17** (`hof-devir.js`, `hof-devir.css`): `.hof-devir-sonuc-kart > .adm-actions { margin-top: 12px; }`. `iletiHtml`'e seçenek `nedenAdi` (verilirse 'Neden Duruyor' / 'Neden Önemli' yerine yazılır); `asama === "vazgecildi"` olan İKİ yerde `nedenAdi: "Açıklama"`: Yönetim'deki sonuç kartı (:1656–1661) ve Vazgeç'e basınca oturumun kendi penceresinde açılan 'Düzeltmeden Vazgeçildi' penceresi (`oturumKapali`, :593–612). 'sure-doldu' ikisinde de AYNEN.
`nedenlerHtml`: neden ve özet yoksa bölüme `is-bos` sınıfı; `.hof-devir-nedenler.is-durdurur:not(.is-bos) .hof-devir-sayi` kırmızı, boşken 'Uyarılar'ınki gibi nötr. `data-*` işaretleri AYNEN.
**E9.** `hof-ui.css` `.hof-cash-add`'e `flex-wrap: wrap;`, `.hof-cash-add .hof-button { white-space: nowrap; }`. Aynı sınıf Cari, Taksitler ve Stok penceresinde de var: üçü de 1366 ve 390 pikselde açılıp bakılır.
**E11.** Üç kaydetme düğmesi `admin.html`'de `disabled` gelir; altında `<p class="adm-muted" data-okunan role="status">Kayıtlı değer okunuyor…</p>`. Formun değeri İLK kez kutuya yazılınca düğme açılır, satır gizlenir. İlk okuma düşerse düğme kapalı kalır, satır 'Kayıtlı değer okunamadı; sayfayı yenileyin.' olur; sekme yeniden açılıp okuma
başarılı olursa açılır. Bir kez okunduktan sonraki yenileme düşerse düğme kapanmaz. Ofis Adı'nın değeri `loadSystem` yanıtındadır; o okuma düşerse Ofis Adı da kapalı kalır. Dönem Kilidi, Güncellemeler ve 'Bağlantıyı Dene' AYNEN.
**E12.** (1) `accessOf`: kayıtta en az bir kimlik varsa ama hiçbiri kalmadıysa `[]`; kayıt yoksa, okunamıyorsa ya da boş listeyse bugünkü gibi `[001]`. (2) `selectedFor`: erişim boşsa `""` (oturumsuz çağrı bugünkü gibi 001).
(3) `S/app.mjs` `dispatchApp` (:1184): seçili şirket yoksa hiçbir şirket örneği açılmadan 403 `{ code: "company-none", error: "Yetkili olduğunuz şirket yok; yöneticinize başvurun." }`. `hofCompany` ile gelen istek bugünkü 403 `company-forbidden` / 409 `company-missing` yanıtını alır. (4) `/api/auth/me` 200 kalır: `company: null`, `companies: []`.
(5) `C/hof-boot.js` `boot()`: zorunlu parola değişiminden SONRA, `loadClientState`'ten ÖNCE `me.companies` boş diziyse tam ekran kart: başlık 'Şirket Yetkisi Yok', cümle 'Yetkili olduğunuz şirket yok; yöneticinize başvurun.', düğmeler 'Tekrar Dene' (sayfayı yeniler) ve 'Çıkış Yap' (`POST /api/auth/logout`, sonra yenile).
Kart `showFatal`'ın sınıflarıyla çizilir ('Sunucuya bağlanılamadı' DENMEZ); `hof-booting` sınıfı ve açılış perdesi kalkar. (6) `client/mobil/app.js`: şirketi olmayan hesapta da aynı cümle görünür (boş ekran ya da sürekli deneme yok); bak, gerekiyorsa en küçük ekleme.
**E13.** Görev satırında `caseKey` `satir:` ya da `case-` ile başlıyorsa kod yazılmaz: kayıt açık tablodaysa (`HOF.data.rows`, `__hofKey`) `HOF.plans.recordLabel(row)`, değilse yalnız 'kayıt' sözcüğü (`HOF.vocab.record`). Öbür anahtarlar AYNEN. Kayıt açık tablodaysa yazının yanına **Kayda Git** (`hof-link-button`) gelir: pencere kapanır, `HOF.revealRecord(caseKey)` çağrılır (zildeki yolun aynısı); kayıt açık tabloda yoksa düğme de yok.
**E14.** `deleteRow`: ad = `HOF.recordName(satırın verisi)`; boşsa bugünkü yazı. Satırın verisi aynı dosyadaki `rowFor(key)` (:150) ile bulunur (aynı kimlik iki sekmede geçebilir; açık sekme önceliklidir).
**E15.** `one()`'ın yakaladığı hatada bildirimin başına dosyanın adı: '<ad>: <sunucunun cümlesi>'. Cümle ve red kuralı AYNEN.
**E18.** `client/admin.html:165`: 'kurumsal kartlar' → 'Banka hesapları ve kredi kartları için denetim …' (kalıcı karar: görünen metinde 'Kurumsal' yok). Cümlenin kalanı AYNEN.
**E19.** `C/admin.js:275` `grantsFrom` (iki çağıranı :408 ve :621): `remove` listesine yalnız ekranda kutusu OLAN yetki girer; kişinin kayıtlı `grants.add` listesindeki kutusu OLMAYAN yetkiler `add`'e AYNEN taşınır (Yetkiler panelinde o kullanıcının kaydından; yeni kullanıcıda boş). İkincisi olmazsa dokunmadan kaydetmek, 2.1.0 göçünün (`S/lib/bank/grants.mjs`) Kasa yetkili kişiye eklediği iki yetkiyi sessizce siler. Bugün rolü Uzman ya da Muhasebe olan yeni kullanıcının yetkilerinde, hiç dokunulmadan, ekranda görünmeyen iki yetki (`bank.statement`, `bank.reconcile`) çıkarılmış yazılıyor ve listede '−2' görünüyor; o iki özellik açıldığında bu kullanıcılar göremezdi. Eski kullanıcının kaydı DEĞİŞTİRİLMEZ, yetkisi yeniden kaydedilince düzelir (`S/lib/permissions.mjs:118` 'değerleri korunur' kuralı).
**W1.** 'Gecikmiş Borç' metni: `Sayın {Ad},{Vadesi Geçen Cümlesi} Güncel {Borç Durumu} {Bakiye}. Bilginize sunarız. {Firma}`. `render`'da `{Vadesi Geçen Cümlesi}`, `{Vadesi Geçen}`'den ÖNCE: kalem varsa ' N kalem (tutar) vadesi geçmiş ödemeniz bulunmaktadır.' (başında boşluk), yoksa boş. `{Vadesi Geçen}` AYNEN ('yok' yazar);
yeni değişken `VARIABLES` düğmelerine EKLENMEZ.
**W2.** `side(0)` → `bakiyeniz`. **W4.** 'Ödeme Hatırlatma' şablonunun kapanışı ('Ödemeniz için teşekkür ederiz.') yalnız borçlu caride yazılır; sıradaki taksit cümlesi AYNEN. Alacaklı caride metin: 'Sayın {Ad}, {Firma} hesabınızda güncel alacağınız ₺1.250,00. Bilginize sunarız.'; bakiyesi sıfır caride '… güncel bakiyeniz ₺0,00. Bilginize sunarız.' Yol: şablona `{Kapanış}` yer tutucusu (`VARIABLES` düğmelerine EKLENMEZ), `render` bakiyeye göre doldurur. Elle gönderme serbest kalır, kimin listeye gireceği DEĞİŞMEZ. **W3.** Neden `Durduruldu` ile başlıyorsa kalın 'Durduruldu:' ön eki yazılmaz. Sunucunun cümlesi DEĞİŞMEZ.

## 4 DOKUNULMAZ
- `C/app-b419c601a3.js` (ana oturumun; bölüm 13), `client/index.html`, `tools/patch-bundle.mjs` (kimse koşmaz); `package.json`, `ci.yml`, kılavuz, CHANGELOG. `C/hof-cheques.js`, `C/hof-accounts.js` (`go-ekran`); `S/lib/devir/*` (`para`).
- WhatsApp: kime kaç kez, eleme nedenleri, şablonlar, `S/lib/whatsapp/queue.mjs`'in bütün cümleleri. Dönem kilidinin kuralı. Yetki rolleri (rollerin kendi yetki listesi; E19 yalnız kişiye özel farkın hesabıdır). Görev bildirimleri.
- KARAR ÇELİŞKİSİ: E12, `docs/MIMARI.md:280` 'seçmiş kullanıcılar 001'e döner' cümlesiyle yalnız 001'e yetkisi OLMAYAN kullanıcıda ayrılır (cümleyi ana oturum günceller). Aramalarda bunun dışında çelişen karar bulunmadı; bulursan uygulama, rapora yaz.

## 5 KABUL HÜCRELERİ
| No | Adım | Beklenen | Hangi yanlış kod ne verirdi |
|---|---|---|---|
| E1 | Başkasının 501 acil açık görevi; Derya'nın verdiği 2, ona atanan 3 (biri ikisinde de) | Verdiğim 2 · Açık Görevlerim 3 · 501 acil tamamlanınca Tamamladıklarım'da kendi 1 görevi | sınırı süzgeçten önce uygulayan 0; `given`'i okumayan 4 |
| E1-5 | Yönetici › Tüm Açık Görevler | 500 satır, hepsi acil | sınırı kaldıran 506 |
| E2 | Yönetici 'Not 2' ekler, sonra siler; başka kullanıcının sayfası açık | 6 sn içinde görünür, kaybolur | yalnız eklemeyi düzelten: silinen sütun kalır |
| E3 | Yönetim sayfası 002'nin, sunucuda seçili şirket 001; bakım yanıtı → 'Nereye' | 1 yeni sekme, `#devir`, başlıkta 002; eski sayfa Sistem'de | şirketsiz adres: 001; çift dinleyici: 2 sekme |
| E4 | Devirli 002, kilit 31.12.2026; oturumda 20.12 kaydı; sonra kilit 25.12'ye çekilip aynı kayıt | İkisinde de 'Bitir, kilidi oturumdan önceki gününe kendisi geri alır'; '25.12.2026' geçmez | o anki kilidi yazan '25.12.2026 gününe alır' |
| E4-3 | Kilidi 19.12'de bırakıp 700 borç → Bitir | arşiv kilidi 31.12.2026, bakiye 700 + 700 = 1.400 | — (değişmez) |
| E5 | '+49 (0) 1512 3456789' · '+44 (0)7500 123456' · '+90 (0) 500 111 22 33' · '0049 (0) 1512 3456789' (kutu, sunucu) | 4915123456789 · 447500123456 · 905001112233 · 4915123456789 | bugün 49015123456789 · 4407500123456 · sunucuda geçersiz |
| E5-6 | '+39 (06) 1234 5678' · '+39 06 1234 5678' · '0 (500) 111 22 33' · '+1 (505) 123-4567' | 390612345678 · 390612345678 · 905001112233 · 15051234567 | her '0'ı atan 39612345678 |
| E7 | DEPOZİTO 25000, FİYAT 4750000, SATIŞ 2500000, DEPOZİTO TARİHİ, DEPOZİTO NO | 25.000,00 · 4.750.000,00 · 2500000 aynen · tarih · metin | bütün sayıları biçimleyen SATIŞ'ı da bozar |
| E8 | Oturum şeridinden Düzeltmeden Vazgeç → açılan pencere · Yönetim'deki sonuç kartı | ikisinde de 'Neden Duruyor' yok, cümle durur; kartta düğmenin üstünde ≥ 12 piksel | alt boşluğu artıran 0 piksel; yalnız kartı düzelten kod pencerede 'Neden Duruyor' bırakır |
| E17 | Yıl Sonu Devri › Ön Denetim: durduran neden yok · bir neden var | 'Devri Durduran Nedenler' rozeti 0'da 'Uyarılar'ın rozetiyle aynı renkte, 1'de kırmızı | rengi hep kaldıran 1'i de nötr yapar |
| E9 | Kasa 1366 × 768 ve 390 piksel | iki düğme tek satır, komşularıyla aynı yükseklik; taşma 0 | yalnız `nowrap`: 390'da taşar |
| E10 | Notsuz kayıt, açıklama 'kapatıldı': dokunmadan Notu Kaydet; sonra tablodaki açıklama 'yeniden açıldı' | not yazılmaz; kutuda 'yeniden açıldı'; yazılan not kaydedilir; kayıtlı not dokunmadan aynı, silinince boş | metni o anki açıklamayla karşılaştıran: açıklama başka bilgisayarda değişmişse eskisini yazar |
| E11 | Değerler gecikirken üç Kaydet; sonra okuma 500 | kapalı, ayarlar değişmez; 500'de kapalı + neden yazısı; değer gelince açık | bugün '' / warn / '' yazılır |
| E12 | Yalnız 002'ye yetkili kişi, 002 silinir | cari listesi 403 `company-none`; cari yazma 403 ve 001'in cari sayısı aynı; `me.companies` 0; yetki tablosunda kutusu boş; yeni 002 açılınca da 403; 001 işaretlenince 200 | bugün 200 ve 001'e yazar |
| E12-8 | 001 + 002'ye yetkili · yetki kaydı hiç olmayan · yönetici · kutuları elle boşaltılan | hepsi 001'i görür | `[]`'ı da kapatan sonuncuyu dışarıda bırakır |
| E12-E | O kişi sayfayı yeniler | cümle, 'Çıkış Yap' ile giriş ekranı; 'bağlanılamadı' yok | yalnız sunucuyu düzelten 'Sunucuya bağlanılamadı' başlığı çizer |
| E13 | Dosya No'suz 'Nil Er' kaydına görev (Excel'den gelen) · programdan açılmış 'Can Tan' kaydına görev | 'Nil Er' · 'Can Tan'; `satir:` ve `case-` yok; 2026/12'ye bağlı görev '2026/12' | anahtarı her yerde gizleyen 2026/12'yi de siler; yalnız `satir:`'a bakan ikincide kodu bırakır |
| E13-2 | O görevde Kayda Git · kaydı silinmiş görev | pencere kapanır, kayıt açılır · düğme yok, 'kayıt' yazar | — |
| E14 | Kayıt Adı 'Lale Apartmanı 5' olan satır › × | "Lale Apartmanı 5" kaydı … | bugün dosya no / ilk kalın yazı |
| E15 | Sağlam .png + bozuk 'bozuk-tapu.jpg' | bildirimde 'bozuk-tapu.jpg: …gibi görünmüyor…'; sağlam olan eklenir | — |
| W1 | 900 borç, gecikme yok · 200 + 300 gecikmiş, bakiye 900 | 'Sayın …, Güncel borcunuz ₺900,00. Bilginize sunarız. …' · '…, 2 kalem (₺500,00) vadesi geçmiş ödemeniz bulunmaktadır. Güncel borcunuz ₺900,00. …' | iki boşluk ya da ', .' bırakan |
| W2 | Bakiye 0 · −120 | 'Güncel bakiyeniz ₺0,00.' · 'Güncel alacağınız ₺120,00.' | — |
| W4 | Ödeme Hatırlatma: 900 borçlu · 1.250 alacaklı · 0 | bugünkü metin AYNEN · '… güncel alacağınız ₺1.250,00. Bilginize sunarız.' · '… güncel bakiyeniz ₺0,00. Bilginize sunarız.' | hep teşekkür eden kod alacaklıya 'ödemeniz için teşekkür' yazar |
| E18 | Yönetim, banka denetimi satırı | 'kredi kartları'; 'kurumsal' sözcüğü yok | — |
| E19 | Yeni kullanıcı, rolü Muhasebe (Uzman da olur; Personel'de bu iki yetki zaten yok, hücre orada bir şey söylemez), yetkilere dokunmadan Kaydet · bir yetkinin kutusu kaldırılıp kaydedilir | kişiye özel fark yok ('−2' yok) · yalnız o yetki çıkarılmış ('−1') | bugün −2 ve −3 |
| E19b | Kayıtlı `add` = `cash.manage`, `bank.statement`, `bank.reconcile` olan Personel; Yetkiler açılır, dokunmadan Kaydet | `grants` AYNI (üçü de durur) | yalnız `remove` yarısını düzelten kod son ikisini siler |
| W3 | Devirde duran gönderim · 'Bu cari silindi.' nedeni | 'Durduruldu (Devir): …' bir kez · 'Durduruldu: Bu cari silindi.' | ön eki hep kaldıran ikincide nedeni çıplak bırakır |

## 6 TESTLER
- Yeni: `test/kucuk-255.test.mjs` (E1, E2'nin olay türü, E4, E5 üç okuyucu, E12) ve `test/e2e/senaryo-kucuk-255.mjs` (E3, E8, E9, E11, E12-E, E13–E19, W1–W4, E2 iki kullanıcıyla). ci.yml'ye satırı ana oturum ekler. Sahte saat; `HUKUK_LICENSE_URL=http://127.0.0.1:9`; satır bölme `/\r?\n/`; her yeni hücre eski kodda kırmızı görülür, iletisi okunur.
- Beklentisi değişen: `test/msux-oturum-kilidi-253.test.mjs:167` ve `test/e2e/senaryo-msux-253.mjs:200` (`includes("yeniden 31.12.2026 gününe alın")`; ikisi de E4'ün cümlesi). `test/wa-resim-254.test.mjs:225` ('DEPOZİTO tabloda da biçimlenmez' → '25.000,00'; E7). `test/e2e/senaryo-dokunmadan-genel.mjs` adım `kart-notu`: 2026/13'ün `bilinen` satırı ve yorumu silinir (E10; artık hiçbir bilgi değişmez) — ana oturumun yamasından sonra yeşil olur.
- Yeni satır eklenen, eski beklentisi aynı kalan: `numara-kurali-254`, `eh3-yurt-disi-numara-254`, `sutun-sirasi-kayit-adi-254` (E5), `tablo-hucre-bicim` (E7), `sirketler-217` (E12), `senaryo-devir-254` (E3: Yönetim adımı).
- Dar liste: `workspace permissions kullanici-yetki-210 table-columns sutun-sirasi-kayit-adi-254 numara-kurali-254 eh3-yurt-disi-numara-254 mi2-tek-numara-251 whatsapp-213 wa-resim-254 tablo-hucre-bicim msux-oturum-kilidi-253 kilit-iletileri-p3b-253 devir-d4a9-ileti devir-d5-saf devir-d5t2-saf son-mm1-ileti
  sirketler-217 sirket-listesi-221 sirket-yetkisi-adres-254 sirket-canli-olay-244 mobil-ozet-247 mobil-eslesme-247 banka-210-yetki-matrisi guvenilirlik-221-bulgular yedek-220 chat` + kaynak tarayıcılar `lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci yetki-gorunurluk form-izolasyon`.
  Ekran: `senaryo-kucuk-255`, `senaryo-dokunmadan-genel` (YALNIZ=sistem,sirket), `senaryo-devir-254`, `senaryo-odeme-hatirlatma-254`, `senaryo-ekran-254`, `senaryo-wa-resim-254`, `senaryo-msux-253`.

## 7 KOMŞULAR
`git grep -nE "workspace/tasks|columns/(add|hide|unhide)|phoneAfterPlus|numaraOku|waNumber|e164Of|nedenlerHtml|iletiHtml|accessOf|selectedFor|canAccess|hof-cash-add|adm-(office|negative|network)-save|pauseReason" -- server client/assets/hof-*.js client/assets/admin.js client/mobil test`
- E5: `S/routes/whatsapp.mjs:138, 308`, `S/lib/whatsapp/connection.mjs:607`, `queue.mjs` (`e164Of`). E12: `S/routes/companies.mjs` (yetki tablosu, Birleşik Rapor 'en az bir şirket seçin' 400'ü döner), `S/lib/company-backups.mjs`, `S/lib/mobile-sync.mjs:136` (şirketsiz kişinin özeti boş kalır, hata vermez), canlı bağlantı (`/api/events` 403).
- E2: tabloyu yenileyen olay sayısı artar; `hof-sessions.js:416`, `hof-promises.js:384` iki türü de dinliyor.

## 8 KILAVUZA GİRECEK CÜMLE
- 'Bir kullanıcının yetkili olduğu şirket kalmadıysa program açılmaz; Yönetim › Şirketler'den ona bir şirket işaretleyin.' Görüntüsü değişen ekran: Kasa penceresinin üst satırı.

## 9 BİLİNEN SINIRLAR
- Kişiye göre süzülmeyen görev listeleri 500 satırla sınırlıdır. Tire ile bitişik yazılmış dosya no ('…6789-12') numaraya katılır (kesin kural yok).
- 'DEPOZİTO' sütununa ay sayısı yazan ofiste '2' → '2,00' görünür (FİYAT'ta da böyle); değer değişmez. SATIŞ gibi adlar biçimlenmez.
- Bütün şirket kutuları elle kaldırılan kullanıcı 001'i görür (bugünkü gibi). Mobilde ve başka sayfada açık 002 penceresi, şirket silinince 'Bu pencerenin şirketi artık yok' der; yenileyince E12'nin kartı gelir.

## 10 DOSYA ALANI
`S/routes/workspace.mjs` (görev listesi, sütun uçları) · `S/routes/trash.mjs` (sütun dalı) · `S/lib/period.mjs` (bir cümle) · `S/lib/whatsapp/alici.mjs` · `S/lib/companies.mjs` · `S/app.mjs` (yalnız `dispatchApp`; :747–749 ve :1694 çevresi `tablo-m`nindir) · `client/admin.html` (üç form ve :165 cümlesi), `C/admin.js` (üç form ve `grantsFrom`) · `C/hof-boot.js` (`boot`) · `C/hof-workspace.js` ·
`C/hof-doc-share.js` · `C/hof-documents.js` · `C/hof-table.js` · `C/hof-devir.js`, `.css` · `C/hof-whatsapp.js`, `C/hof-whatsapp-api.js` · `C/hof-ui.css` (yalnız `.hof-cash-add`; `tablo-m` ve `go-ekran`dan SONRA birleşir) · `client/mobil/app.js` (yalnız E12) · bölüm 6'daki testler.

## 11 HIZ
Ölçülecek: `GET /api/workspace/tasks?status=open&mine=1` (rozet dakikada bir okur) ve `status=completed`, 10.000 görevle, önce / sonra; bütçe 200 ms. Sütun ekleme / silme öbür ekranlarda bir tablo yenilemesi başlatır (sıra değiştirmede bugün de öyle).

## 12 SIRA
1) E12 (sunucu + açılış kartı; veri sızıntısı, önce) → commit. 2) E1, E2, E13. 3) E5, W1–W4, E18, E19. 4) E3, E4, E8, E16, E17. 5) E10 ve E7'nin testleri (bölüm 13 uygulanmışsa), E11, E14, E15. 6) E9 en son, ayrı commit (`hof-ui.css` birleşim sırası). Her commit'te o parçanın testi. Süre sıkışırsa sırayla çıkar: E9, E17, E16, E8, E7; hangisinin çıktığı rapora yazılır.

## 13 ANA OTURUMUN YAMASI (derlenmiş paket; ajan DOKUNMAZ)
`client/assets/app-b419c601a3.js` DOĞRUDAN, her biri tek eşleşen beş küçük yamayla değişir; dosya adı aynı kalır, `index.html` değişmez, sonra `node --check`. `tools/patch-bundle.mjs` KOŞULMAZ ve yama ona EKLENMEZ: araç 2.0.11'den beri paketi yeniden üretemiyor (`docs/2.4.5-IS-LISTESI.md:66`). Denendi: araçla üretilen pakette
FİYAT '4750000' görünür ve sütun sırası uygulanmaz (2.4.3–2.5.4 düzeltmeleri düşer). Hazır betik: `node /root/destek-ortam/255-dalga1/kucuk/paket-yama.mjs <program kökü>` (eşleşme 1 değilse yazmaz).
Neden köprü (`hof-boot.js` `pushNotes`) değil: köprü yalnız 'önceki ve yeni not listesi'ni görür; kutuya programın ne koyduğunu bilemez, tablodaki açıklama sütununu paketin seçme kuralıyla yeniden bulması gerekirdi. Ajan başlarken `grep -c depozito client/assets/app-b419c601a3.js` 0 ise E7'nin paket karşılaştırması (`wa-resim-254`) ve E10
kırmızı kalır; rapora 'ana oturumun yaması bekleniyor' yazar.
```js
  {
    id: "depozito-tutar",
    why: "2.5.5 E7: DEPOZİTO sütunu da tutar biçiminde (25000 → 25.000,00). Kopyası client/assets/hof-doc-share.js cT; test/wa-resim-254 karşılaştırır.",
    find: "/(tutar|ödeme|avans|alacak|borç|bakiye|bedel|ücret|fiyat|maaş|maliyet|tl|₺)/",
    replace: "/(tutar|ödeme|avans|alacak|borç|bakiye|bedel|ücret|fiyat|maaş|maliyet|depozito|tl|₺)/",
  },
  {
    id: "not-dokunulmadi-ref",
    why: "2.5.5 E10: not kutusuna programın koyduğu yazı hatırlanır (dokunulmamış kutu not olarak yazılmaz).",
    find: '[B,$]=C.useState("")',
    replace: '[B,$]=C.useState(""),hofB0=C.useRef("")',
  },
  {
    id: "not-dokunulmadi-ilk",
    why: "2.5.5 E10: tablo yüklenince kutuya konan yazı.",
    find: 'h(0),$(Z?no(Z,0).note:"")},[w.displayRows])',
    replace: 'h(0),$(hofB0.current=Z?no(Z,0).note:"")},[w.displayRows])',
  },
  {
    id: "not-dokunulmadi-secim",
    why: "2.5.5 E10: satır seçilince kutuya konan yazı.",
    find: "h(gt),$(no(Z,gt).note)",
    replace: "h(gt),$(hofB0.current=no(Z,gt).note)",
  },
  {
    id: "not-dokunulmadi-kaydet",
    why: "2.5.5 E10: kayıtlı notu olmayan kayıtta kutuya dokunulmadıysa tablodaki açıklama not olarak yazılmaz.",
    find: "gt[Z.id]=B,window.localStorage",
    replace: 'if(gt[Z.id]===void 0&&B===hofB0.current)return ja.info("Not değişmedi",{description:"Kutudaki yazı tablodaki açıklamadır; not eklemek için yazıyı değiştirin."});gt[Z.id]=B,window.localStorage',
  },
```
