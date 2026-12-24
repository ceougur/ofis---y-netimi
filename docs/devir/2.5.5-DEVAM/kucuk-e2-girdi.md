# 2.5.5 `kucuk-e2` — küçük işlerin bağımsız kontrolünde çıkan bulgular (İş Emri)

Taban: `a80a4636d` = `kucuk-e`nin son hâli + ana oturumun derlenmiş paket yaması (not kutusu, F5). Kısaltmalar: C = `client/assets`, S = `server`, T = `test`. Önceki iş emri `kucuk-e-girdi.md` yalnız bağlam için okunabilir; orada bitmiş maddelere dokunulmaz.

## 1 KARARLAR
- DOKUNMADAN KAYDET (kullanıcı, 23.12.2026; prensip §2b): pencere açılıp hiçbir şey değiştirilmeden kaydedilince hiçbir bilgi değişmez. Yetki de bilgidir.
- GG2 (kullanıcı, 09.10.2026, AYNEN: "Ertelenenler 2.1.0'da GÖRÜNMEZ"): programda OLMAYAN özelliğin yetkisi ekranda gösterilmez. BAŞ MİMAR KARARI (24.12.2026): `bank.reconcile` olmayan bir özelliği değil, 2.2.0'dan beri çalışan 'POS geçişini elle onaylama'yı korur (`S/routes/bank-pos.mjs`, `pos/items/confirm`; banka planı §9.1 'valör onayı'). Kutusu bu yüzden artık GÖRÜNÜR (2.2.0'da POS Tanımlama ve Komisyon aynı gerekçeyle açılmıştı). `bank.statement` (ekstre yükleme) programda yok: gizli KALIR.
- Eski kullanıcının yetkisi kendiliğinden DEĞİŞMEZ: ne genişler ne daralır. Yönetici kutuyu görür, isterse verir.
- DEVİR NEDEN DURDU (kullanıcı, 27.11.2026): devirle ilgili her cümlenin yazdığı adım ve gün DOĞRU olur.
- Yurt dışı numara (kullanıcı, 22.12.2026: "baş mimar olarak karar senin"): yalnız F6'daki istisna eklenir, başka kural yok.

## 2 BUGÜN NASIL (tabanda)
- F1: `C/admin.js` `grantsFrom(checked, base, saved)` kutusu olmayan yetkinin yalnız EKLENMİŞ hâlini taşır (`user.grants?.add`), ÇIKARILMIŞ hâlini düşürür. 2.5.4 ve öncesinin ekranından açılmış ya da kaydedilmiş Uzman, Muhasebe ve özel rollü kullanıcılarda `grants.remove` = `["bank.statement", "bank.reconcile"]` yazılıdır (o ekranın eski kusuru). Panel açılıp dokunulmadan kaydedilince `remove` boşalır ve kişi iki yetki kazanır; POS 'Onayla' ucu 403'ten çıkar. Ayrıca listedeki hap '−2' yazarken panelin özeti 'Rolün varsayılan yetkileri' diyor. POS takviminde yetkisi olmayana 'Onay için Mutabakat Yapma yetkisi gerekir.' yazılıyor ama yönetici böyle bir kutu bulamıyor.
- F2: `C/hof-devir.js` `nereyeGit`: Yönetim'de 'Şirket Bakımda' penceresinin düğmesi SAYFANIN şirketini açar. 001'in sayfasında yedek alınırken 002 bakımdaysa pencere 002'yi yazar, düğme `/admin.html?sirket=sirket-001#devir` açar (orada 'Yıl Sonu Devrini Başlat' durur). Bakımdaki şirketin kimliği yanıtta vardır: `maintenance.companyId` (`S/app.mjs`, 503 `maintenance`).
- F3: `C/hof-devir.js` düzeltme oturumunun kilit penceresi ('Düzeltme bitince Bitir, kilidi yeniden <gün> gününe alır.') ve Bitir onayındaki not ('…; Bitir, kilidi yeniden <gün> gününe alır.') devirden önceki kilit gününü yazar. Şirketin kilidi devirden önce 15.12.2026 idiyse 15.12.2026 yazar, Bitir'den sonra arşivin kilidi 31.12.2026'dır.
- F4: `C/hof-workspace.js` `taskRecord`: görev satırındaki YENİ 'Kayda Git', görevin kayıt anahtarını açık sayfada arar. İki çalışma sayfasında aynı Dosya No varsa başka kişinin kartı açılır (Nil Er'in görevi → Mehmet Başka). Görev hangi sayfada verildiğini saklamaz.
- F5: `C/app-b419c601a3.js` YAMASI HAZIR (dokunma): kutudaki yazı değişmediyse 'Notu Kaydet' hiçbir şey yazmaz ('Not değişmedi'). Tabanın bir önceki commit'inde (`a92a40d50`) iki bilgisayarda aynı kart açıkken kutusuna dokunmadan kaydeden kişi öbürünün notunu eziyordu. Senden yalnız kalıcı ekran denetimi istenir.
- F6: ülke kodundan sonraki '(0)' atlanıyor; İtalya'da baştaki 0 numaranın parçasıdır: '+39 (0)6 1234 5678' bugün 39612345678 okunuyor, doğrusu 390612345678.
- F7: `C/hof-whatsapp.js` 'Gecikmiş Borç' metni gecikme yokken 'Sayın X, Güncel borcunuz …' yazıyor (virgülden sonra büyük harf; öbür hazır metinler küçük yazar).

## 3 YAPILACAK
**F1.** (a) `grantsFrom`'a kişinin kayıtlı `grants`'inin TAMAMI verilir (iki çağıranı); kutusu olmayan yetkinin eklenmiş hâli `add`'e, çıkarılmış hâli `remove`'a AYNEN taşınır. Yeni kullanıcıda ikisi de boştur. (b) `S/lib/permissions.mjs` `NOT_YET_PERMISSIONS` yalnız `bank.statement`; `bank.reconcile`in katalog satırı: ad 'POS Geçişini Onaylama', açıklama 'Bankaya Geçiş ayarı “Elle Onay” olan POS'ta valörü gelen tutarı onaylar.' (c) `C/hof-bank-pos.js`: 'Onay için POS Geçişini Onaylama yetkisi gerekir.' (d) Listedeki hapın '+' / '−' sayısı yalnız ekranda kutusu OLAN yetkileri sayar (panelin özetiyle aynı sayı). Rol matrisi, göç (`S/lib/bank/grants.mjs`), sunucu kapıları ve `access.updateRole`'ün 'gizli yetki korunur' kuralı DEĞİŞMEZ.
**F2.** 'Şirket Bakımda' penceresinin düğmesi, yanıtta bakımdaki şirketin kimliği varsa ONU açar (Yönetim'de ve ana sayfada); yoksa bugünkü gibi sayfanın şirketini. Öbür 'Nereye' düğmeleri değişmez.
**F3.** İki cümlede de gün yazılmaz: pencerede 'Düzeltme bitince Bitir, kilidi kendisi geri alır.', Bitir onayında '…alınmış durumda; Bitir, kilidi kendisi geri alır.' Cümlelerin öbür parçaları AYNEN. Sunucunun `S/lib/period.mjs` cümlesi değişmez.
**F4.** Düğme yalnız kayıt KESİN aynıysa çizilir: (i) anahtar programın kendi koduysa (`satir:`, `case-`) ya da (ii) tek çalışma sayfası varsa (`HOF.sessions.pages()` okunmuş ve bir öge). Birden çok sayfa varken Dosya No'lu görevde yalnız yazı kalır ('2026/12'). Sayfa listesi henüz okunmadıysa okunması beklenir; okunamazsa düğme çizilmez.
**F5.** `T/e2e/senaryo-kucuk-255.mjs`'e adım: iki ayrı oturum aynı kartı açar.
**F6.** Üç okuyucuda da (`C/hof-workspace.js` `phoneAfterPlus`, `C/hof-doc-share.js` `numaraOku`, `S/lib/whatsapp/alici.mjs` `TRUNK_ZERO`) ülke kodu tam '39' ise '(0)' atlanmaz. Üçü aynı kalır (`T/numara-kurali-254.test.mjs`).
**F7.** Gecikme cümlesi boşsa 'güncel' küçük yazılır; gecikme cümlesi doluysa bugünkü gibi 'Güncel' (yeni cümle).

## 4 DOKUNULMAZ
E1–E19, W1–W4'ün öbür davranışları; derlenmiş paket; para, defter, devir hesabı; göç dosyaları; yetki kapıları.

## 5 KABUL HÜCRELERİ
| No | Durum | Beklenen | Yanlış kod |
|---|---|---|---|
| F1-1 | Kayıtlı `remove` = iki gizli yetki, rol Muhasebe; Yetkiler → dokunmadan Kaydet | `grants` AYNI; etkin yetki listesi aynı; POS onay ucu yine 403 | yalnız `add`'i taşıyan: iki yetki kazanır |
| F1-2 | Aynı kişi, panel | 'POS Geçişini Onaylama' kutusu BOŞ ve 'kaldırıldı' işaretli; hap '−1'; panel özeti '1 kaldırıldı' | hapı bütün listeden sayan '−2' |
| F1-3 | Kutu işaretlenip kaydedilir | `remove` = `["bank.statement"]`; onay ucu yetki kapısını geçer | gizli olanı da silen: `[]` |
| F1-4 | Yeni Muhasebe kullanıcısı, dokunmadan | kişiye özel fark yok; onay ucu açık | — |
| F1-5 | Kayıtlı `add` = `cash.manage`, `bank.statement`, `bank.reconcile` olan Personel, dokunmadan | üçü de durur | — (değişmez) |
| F1-6 | Özel rolde yalnız `bank.reconcile` var; rol düzenlenip dokunmadan kaydedilir | rolün yetkileri aynı; kutu işaretli gelir | — |
| F2-1 | 002 Devri Yenile oturumunda; 001'in Yönetim'inde yedek al → 'Şirket Bakımda' → düğme | yeni sekme `?sirket=<002>#devir`; sayfada 002 | sayfanın şirketi 001 |
| F2-2 | 002'nin kendi Yönetim'inde aynı pencere | 002 | — (değişmez) |
| F3-1 | Kilit devirden önce 15.12.2026; oturum penceresi | cümlede '15.12.2026 gününe alır' YOK, 'Bitir, kilidi kendisi geri alır.' var; 'Bu oturumda 15.12.2026 ve öncesi kilitli.' durur | günü yazan |
| F3-2 | Kilit oturumda 10.12'ye alınmış, Bitir onayı | '15.12.2026 gününden 10.12.2026 gününe alınmış durumda; Bitir, kilidi kendisi geri alır.' | — |
| F4-1 | Tek sayfa, 2026/12'ye görev | düğme var, kendi kartı açılır | hep kaldıran |
| F4-2 | İkinci sayfa eklenir, onda da 2026/12 var (başka kişi) | düğme YOK, '2026/12' yazar | bugünkü: başka kişinin kartı |
| F4-3 | İki sayfa varken Dosya No'suz kaydın görevi | düğme var, doğru kart | bütün düğmeleri kaldıran |
| F4-4 | Sayfa listesi 500 döner | düğme yok, pencere açılır | listeyi 'tek' sayan |
| F5-1 | İki oturum aynı kart; biri 'Not A' yazar; öbürü kutuya dokunmadan Notu Kaydet | 'Not değişmedi'; kayıtlı not 'Not A' | `a92a40d50`: tablodaki yazı ezer |
| F5-2 | İkisi de 'Not A'yı görürken biri 'Not B' yazar; öbürü dokunmadan Kaydet; sonra öbürü 'Not C' yazar | önce 'Not B' durur, sonra 'Not C' | — |
| F6 | '+39 (0)6 1234 5678' · '0039 (0)6 1234 5678' · '+49 (0) 1512 3456789' · '+44 (0)7500 123456' (üç okuyucu) | 390612345678 · 390612345678 · 4915123456789 · 447500123456 | 39612345678; ya da herkeste sıfırı koruyan |
| F7 | 900 borç, gecikme yok · 200 + 300 gecikmiş, bakiye 900 · bakiye 0 · −120 | 'Sayın …, güncel borcunuz ₺900,00.' · '…bulunmaktadır. Güncel borcunuz ₺900,00.' · '…, güncel bakiyeniz ₺0,00.' · '…, güncel alacağınız ₺120,00.' | hep küçülten ikinciyi bozar |

## 6 TESTLER
Kalıcı testler `T/kucuk-255.test.mjs` ve `T/e2e/senaryo-kucuk-255.mjs`'e eklenir (yeni dosya açma). Eski kod = `a92a40d50`: F1-1, F1-2, F1-3, F2-1, F3, F4-2, F5-1, F6 (İtalya), F7 beklenen nedenle kırmızı; öbürleri yeşil. Beklentisi değişecek olanlar: `banka-210-gg2-ayar` ve `banka-210-ertelenen` (gizli liste yalnız `bank.statement`), `senaryo-msux-253` :200, :246, :279 (F3 cümlesi), `kucuk-255` / `senaryo-kucuk-255`te E19 ve W1 satırları.

## 7 KOMŞULAR (dar liste, sen koş)
`kullanici-yetki-210`, `banka-210-gg-yetki`, `banka-210-gg2-ayar`, `banka-210-ertelenen`, `banka-210-yetki-katalog`, `banka-210-yetki-matrisi`, `banka-220-pos-iz3`, `sirket-yetkisi-adres-254`, `numara-kurali-254`, `eh3-yurt-disi-numara-254`, `wa-resim-254`, `msux-oturum-kilidi-253`, `kucuk-255`, `yazim-duzeni`; ekran: `senaryo-kucuk-255`, `senaryo-msux-253`, `senaryo-dokunmadan-genel` (yetki panelinin satırına F1-1'in kişisi de eklenir), `senaryo-devir-254`. Kalan komşuları `git grep` ile çıkarıp rapora yaz.

## 9 BİLİNEN SINIRLAR
Eski ekranın çıkardığı `bank.statement` kaydı kişide kalır; bugün hiçbir şeyi etkilemez, ekstre özelliği gelince kutusu boş görünür.

## 10 DOSYA ALANI
`C/admin.js`, `C/hof-bank-pos.js` (yalnız F1 (c) cümlesi), `C/hof-devir.js`, `C/hof-boot.js` (yalnız F2 zorunlu kılarsa), `C/hof-workspace.js`, `C/hof-doc-share.js`, `C/hof-whatsapp.js`, `S/lib/permissions.mjs`, `S/lib/whatsapp/alici.mjs`, adı geçen testler.

## 12 SIRA
F1 → F4 → F2 → F3 → F6 → F7 → F5 (yalnız test); her biri ayrı commit.
