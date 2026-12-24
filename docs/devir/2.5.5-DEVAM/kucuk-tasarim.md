# 2.5.5 `kucuk` — küçük maddelerin ayıklanması (tasarım notu; kod YOK)

Okunan kod: `aday-254` (2ea74165c) ve `/home/user/destekofis` (8400b21). Satır no = `docs/devir/2.5.4-IS-LISTESI.md` satırı. Kısaltma: `C/` = `client/assets/`, `S/` = `server/`.
Ölçüm: `olc.mjs` → `olc-cikti.txt` (bu klasörde; çıkış 0; programın gerçek işlevleri dosyadan kesilip koşuldu). "Rapor" = 2.5.4 dar kontrol raporu; orada üretilmiş, burada yeniden KOŞULMADI.
Durum: HÂLÂ VAR (koddan / ölçümle) · DÜZELMİŞ · GÖSTERİLEMEDİ. Süreler AJAN dakikası (kod + dar test + kendi ekran denemesi; makine sırası hariç), TAHMİN. Dayanak: 2.5.4'te 750–1.800 satırlık paketler (ekran, devirwa, waresim, tablo) ilk commit'ten sona 67–78 dk sürdü.

## 1. ÖZET
- ALINACAK 13 madde, üç küçük paket: **E** ekran (8), **W** WhatsApp (3), **O** Operatör Merkezi (2; ayrı depo). Yeni sütun YOK, göç YOK, para sayısı değişmez.
- `para` paketine verilen: satır 54 (ikinci devirdeki ad), 64, 67, 72, 95, 96, 101 (E4 dışında), 112, 118'in iki kart maddesi (bölüm 4).
- Alınmayan: iç işler (52, 79, 97) ve etkisi görünmeyen / çok seyrek olanlar (bölüm 5).
- Kullanıcıya 1 soru (satır 104, yetki); yanıt gelmezse kod değişmez.

## 2. ALINACAKLAR

### 2.1 Paket E — ekran küçükleri
| Kod | Satır | Bugün (dosya:satır) | Kullanıcı ne görüyor · etki | En küçük değişiklik | Beklentisi değişen test | Süre |
|---|---|---|---|---|---|---|
| E1 | 59 | HÂLÂ VAR. `S/routes/workspace.mjs:667` bütün ofisin açık görevlerinden ilk 500'ü okur, kişi süzgeci SONRA (:668; ekranda `C/hof-workspace.js:856`) | Ofiste 500'den çok açık görev varken 'Verdiğim Görevler' ve 'Açık Görevlerim' eksik · YANLIŞ BİLGİ | Süzgeç 500 sınırından önce: `store.all` sınırsız okur, süzgeçten sonra `.slice(0, 500)`; 'Verdiğim' için istek `given=1` ve sunucuda `actorId === user.id` (3–4 satır) | yok; `workspace.test`, `permissions.test`, `kullanici-yetki-210.test` komşu | 8 dk |
| E2 | 54 | HÂLÂ VAR (koddan). `workspace.mjs:245, 255, 264` olayı `"source"` türüyle yayar; öbür bilgisayarda `C/hof-boot.js:233` yalnız `syncNow` çağırır, tablo yenilenmez. Sütun sırası (:272) `"records"` yayar ve yenilenir | '+ Ekle' / '× Sil' ile değişen sütun öbür açık bilgisayarda sayfa yenilenene kadar eski · YANLIŞ BİLGİ | Üç uçta `"source"` → `"records"` (3 sözcük). `changed` iki türde de analizi eskitir ve veri anahtarını taşır (:32–34) | bulunamadı (grep: `test/` içinde bu uçların olay türünü tutan satır yok) | 5 dk |
| E3 | 62 | HÂLÂ VAR. `C/hof-devir.js:782` pencereyi açar; tek düğme dinleyicisi `if (!YONETIMDE)` içinde (:809–813) | Yönetim'de çıkan 'Şirket Bakımda' penceresinde 'Nereye' düğmesine basınca bir şey olmuyor · ölü düğme (DEVİR NEDEN DURDU kuralı) | Dinleyici Yönetim'de de kurulur, orada yalnız `[data-devir-bakim]` içindeki düğme için; `nereyeGit` aynen (2 satır). Sihirbazın kendi dinleyicileri (:1757, :1960, :2003) çift açmasın | yok; `senaryo-devir-254` 17 yalnız ana sayfayı tutar → Yönetim adımı eklenir | 10 dk |
| E4 | 101 | HÂLÂ VAR. `S/lib/period.mjs:53` 'kilidi yeniden … gününe alın ve Bitir'e basın'; `C/hof-devir.js:708` ise 'Bitir, kilidi yeniden … gününe alır' | Düzeltme oturumunda gereksiz bir iş isteniyor, iki cümle çelişiyor · YANLIŞ BİLGİ | Adım: 'Düzeltmeyi yapın ve Bitir'e basın; Bitir, kilidi yeniden 31.12.2026 gününe alır' (1 satır) | `msux-oturum-kilidi-253.test` | 5 dk |
| E5 | 61, 71 | HÂLÂ VAR (kart okuyucusu ÖLÇÜLDÜ, öbür ikisi koddan). `C/hof-workspace.js:52–81` `phoneAfterPlus` | '+49 (0) 1512 3456789' → 49**0**15123456789: başka / geçersiz sohbet açılıyor · YANLIŞ BİLGİ | Ülke kodundan sonra gelen, parantez içinde tek '(0)' atlanır (2–3 satır). Aynı kural `C/hof-doc-share.js:68–84` `numaraOku` ve sunucuda `S/lib/whatsapp/alici.mjs:11–33` `waNumber`'da da (üç okuyucu eş; sunucudaki TOPLU GÖNDERİMİN numarasını da düzeltir → dar kontrole yazılır) | `numara-kurali-254.test`, `sutun-sirasi-kayit-adi-254.test` (yeni satır; eski beklenti değişmez) | 12 dk |
| E7 | 106 | HÂLÂ VAR (ÖLÇÜLDÜ): `C/hof-doc-share.js:58` `cT` para adlarında 'depozito' yok → tür `number`, değer '25000' | Müşteriye giden görselde 'DEPOZİTO 25000', yanında 'FİYAT 4.750.000,00'; tabloda ve kartta da öyle · görünüm (müşteri görüyor) | Para adları listesine `depozito` (kopya + derlenmiş paket `C/app-b419c601a3.js`; ikisi birebir, `wa-resim-254.test` karşılaştırır). BAŞKA AD EKLENMEZ | `tablo-hucre-bicim.test`, `wa-resim-254.test` (Depozito satırı) | 8 dk |
| E8 | 106 | HÂLÂ VAR (koddan). `C/hof-devir.js:1180–1181, 1662–1663`: neden / uyarı kartının hemen ardından `.adm-actions`; üst boşluk yok (`C/hof-ui.css:10861` yalnız alt boşluk) | 'Düzeltmeden Vazgeçildi' ve 'Devir Tamamlandı'da düğme üstündeki karta bitişik · yalnız görünüm | `C/hof-devir.css`: `.hof-devir-sonuc-kart > .adm-actions { margin-top: 12px; }` (1 satır) | yok | 3 dk |
| E9 | 106 | HÂLÂ VAR (koddan; ekran bu işte açılmadı). `C/hof-ui.css:3154` `.hof-cash-add` satır kırmaz, `.hof-button` yazısı kırılabilir | 1366 pikselde Kasa'da '+ Tahsilat' ve '− Ödeme' iki satır · yalnız görünüm | `.hof-cash-add { flex-wrap: wrap; }` + içindeki düğmeye `white-space: nowrap` (2 satır) | `uiux-ui11-244` (komşu) | 5 dk |

### 2.2 Paket W — WhatsApp küçükleri
| Kod | Satır | Bugün | Kullanıcı ne görüyor · etki | En küçük değişiklik | Test | Süre |
|---|---|---|---|---|---|---|
| W1 | 77 | HÂLÂ VAR (ÖLÇÜLDÜ). `C/hof-whatsapp.js:27, 41` | 'Sayın …, yok vadesi geçmiş ödemeniz bulunmaktadır.' müşteriye gidebiliyor · YANLIŞ BİLGİ | Şablondaki cümle `{Vadesi Geçen Cümlesi}` olur (`{Sıradaki Taksit Satırı}` kalıbı, :38): kalem varsa bugünkü cümle AYNEN, yoksa boş. `{Vadesi Geçen}` elle yazan için aynen kalır (2 satır) | `senaryo-odeme-hatirlatma-254:291` (kalem varken aynı metin — değişmez) | 10 dk |
| W2 | 77 | HÂLÂ VAR (ÖLÇÜLDÜ; bu işte bulundu). `C/hof-whatsapp.js:24, 36–37` | Bakiyesi sıfır kişide 'Güncel bakiyeniz yok 0,00 TL.' · bozuk cümle | Bakiye sıfırsa `{Borç Durumu}` = 'bakiyeniz' → 'Güncel bakiyeniz 0,00 TL.' (1 sözcük) | bulunamadı | 3 dk |
| W3 | 60 | HÂLÂ VAR. `C/hof-whatsapp-api.js:240` başa 'Durduruldu:' koyar; neden de 'Durduruldu (Devir): …' / 'Durduruldu (Geri Yükleme): …' ile başlar (`S/lib/whatsapp/queue.mjs:1376, 1378`) | 'Durduruldu: Durduruldu (Devir): …' · yalnız görünüm | Ekranda: neden 'Durduruldu' ile başlıyorsa kalın ön ek yazılmaz (1 satır). Sunucu metni DEĞİŞMEZ (kâhin ve üç test onu okuyor) | yok (sunucu metnini tutanlar: `devir-whatsapp-durma-254`, `devir-d4c1-whatsapp`, `devir-d3-wa`) | 5 dk |

### 2.3 Paket O — Operatör Merkezi (ayrı depo `ceougur/destekofis`; yayını site PR'ı ile, kullanıcı onayıyla)
| Kod | Satır | Bugün | Kullanıcı ne görüyor · etki | En küçük değişiklik | Test | Süre |
|---|---|---|---|---|---|---|
| O1 | 54 | HÂLÂ VAR (ÖLÇÜLDÜ). `web/assets/admin.js:74–78` `setMonth`; kullananlar :1149, :1333 | Ay sonunda biten lisans uzatılınca bitiş kayıyor: 31.01 + 1 ay → 03.03; 31.08 + 6 ay → 02.03; 29.02 + 1 yıl → 01.03 · YANLIŞ TARİH (müşteri lehine 1–3 gün) | Hazır ve testli `OperatorKurallari.addMonthsYmd` (`admin-kurallar.js:23–27`) kullanılır: `endOfDay(addMonthsYmd(ymdOf(base), ay))`; eski `addMonths` silinir (3–4 satır) | `operator-kurallar.test` (işlev zaten tutuluyor; iki kullanım için kaynak ya da ekran denetimi) | 10 dk |
| O2 | 54 | HÂLÂ VAR. `admin.js:699–700` ofis adını düğme yapar; dinleyici yalnız `#content`'te (:650), Geçmiş kutusu `#modal`'da (:886, :1101) | Kart penceresinin 'Geçmiş' bölümünde ofis adına basınca bir şey olmuyor · ölü düğme | Pencerede çizilen satırda ad düz yazı (`eventRow`'a `link: false`; 2–3 satır). Pencerede zaten o kart açık | bulunamadı | 8 dk |

## 3. KABUL CÜMLELERİ (adım → görülecek)
- E1: 501 acil açık görev (başkasının) + sizin verdiğiniz 1 normal görev → Görevler › Verdiğim Görevler: o 1 görev görünür (bugün 'Görev bulunmuyor.').
- E2: iki bilgisayarda aynı sekme açık; birinde '+ Ekle' ile 'Not 2' → öbüründe sayfa yenilenmeden birkaç saniyede 'Not 2' sütunu; '× Sil' → kaybolur.
- E3: bir şirket devredilirken Yönetim'in başka bir sekmesinde kayıt yaz → 'Şirket Bakımda' › 'Yönetim › Yıl Sonu Devri' → yeni sekmede Yıl Sonu Devri, TEK sekme.
- E4: 31.12.2026 kilitli dosyada düzeltme oturumu, kilit geri alınmadan Aralık kaydı → adımlarda 'Bitir, kilidi yeniden 31.12.2026 gününe alır'; Bitir'den sonra kilit 31.12.2026.
- E5: kartta '+49 (0) 1512 3456789' → WhatsApp adresi `wa.me/4915123456789`; '0500 111 22 33' yine `905001112233`.
- E7: DEPOZİTO 25000, FİYAT 4750000 → görselde 'DEPOZİTO 25.000,00' ve 'FİYAT 4.750.000,00'; tabloda da aynı.
- E8: düzeltme oturumundan Vazgeç → kart ile 'Duruma Dön' arasında boşluk (≥ 12 piksel; hesaplanmış stil).
- E9: 1366 × 768, Kasa → '+ Tahsilat' ve '− Ödeme' tek satır yazı; düğme yüksekliği komşusuyla aynı.
- W1: gecikmesi olmayan, 900 TL borçlu kişi, 'Gecikmiş Borç' → 'Sayın Ayşe Deneme, Güncel borcunuz 900,00 TL. …'; metinde 'yok vadesi' geçmez. 2 kalem / 500 TL gecikmede bugünkü cümle AYNEN.
- W2: bakiyesi 0 kişi → 'Güncel bakiyeniz 0,00 TL.'
- W3: süren toplu gönderimli şirket devredilir → gönderim kartında 'Durduruldu (Devir): yıl sonu devri uygulandı; …' bir kez.
- O1: 31.01.2027 biten lisansa '+1 ay' → bitiş 28.02.2027; 31.08.2027 + 6 ay → 29.02.2028.
- O2: Kurulumlar › Ayrıntı › Geçmiş → ofis adı düz yazı, tıklanabilir görünmez; Hareketler sayfasında düğme çalışmayı sürdürür.

## 4. BAŞKA PAKETE VERİLENLER (dosyası çakışan ya da borç sırasına bağlı)
| Satır | Madde · bugünkü yer | Paket · not |
|---|---|---|
| 64 | 'Mahsup · fatura': `S/lib/obligation-input.mjs:46–47` arşivdeki belgeyi bulamaz. HÂLÂ VAR | `para` (aynı dosya). Devir belge no'yu taşırsa kendiliğinden kapanır; ayrı yama yazılmasın |
| 54, 112 | İkinci devirde fatura no yerine 'Borç Yaz': `S/lib/devir/plan.mjs:334` ('elle' sınıfı). Ad HÂLÂ VAR (koddan); ikinci devir koşulmadı | `para` |
| 101 | 'Açılış (devir) ₺0,00' satırı: `S/lib/devir/apply.mjs:699–700` satırı bilerek yazar (kartı tanıyan iz), `C/hof-plans.js:484` gösterir | `para` (kart Kalan'ı aynı dosyada). Satır SİLİNMEZ; yalnız tutarı 0 olan açılış ekranda çizilmez (1 satır) |
| 95 | Durma iletisi kart yeniden dağıtılınca / silinince de 'iade / iptal' diyor: `S/lib/devir/iletiler.mjs:1011, 1121`; 'Taşınan kalem' çekin adını yazmıyor (:796, :990); kilit adımı eksik | `para` (Devri Yenile; `renew.mjs` veri vermeli). Kural DEVİR NEDEN DURDU |
| 95 | Oturumda Ocak tarihli elle açılan kart yeni yıla geçiyor (rapor) | `para` — tek SAYI değiştiren küçük: 300,00 borç |
| 101 | Karşılıksız çekin bağı iptali durdurur; bağlı çekin altına inen Aralık düzeltmesi durdurmaz (iş listesi; koşulmadı) | `para` |
| 67, 72, 96, 112, 118 (İKİ KART) | Yenile'nin durmadığı seyrek iptal; kalkmış kalemin iadesi Açık Faturalar'da; 'tahsil edilen'; yaş / gecikme günü; başka taksit | `para` sınıf tablosu. Tek tek yama ÖNERİLMEZ |
| 118 | Alacak Yaşlandırma'ya açıklama cümlesi | ALINMAZ: karar (18.10.2026) uygulanıyor, sayı doğru |
| 91 | Operatör Merkezi'nin giriş maddesi | Güvenlik işine (84 / 88 ile aynı yer; ayrıntı ana oturumun özel notunda). O paketine ALINMAZ |

## 5. ALINMAYANLAR
| Satır | Madde | Durum | Neden |
|---|---|---|---|
| 52 | CI hazır adımları v4 / v5 | HÂLÂ VAR (`.github/workflows`, 50 `actions/…` satırı) | İç iş. Ajan işi değil; ana oturum ayrı commit'te |
| 54 | Resim tikinden sonra klavye odağı | GÖSTERİLEMEDİ: tik yalnız kutuyu günceller, listeyi yeniden çizmez (`C/hof-documents.js:97–103, 69–82`) | Ekranda denenmedi |
| 54 | Kilit süresinin kısalması; eski raporlardaki cümleler; 'Görev Ata' eş adı; görev / sohbette Kayıt Adı | OKUNMADI (kod aranmadı) | Hız ilkesi · geçmiş belge değişmez · etkisiz · yeni özellik |
| 54, 79 | Kâhin sürücüsünün durma adı ve lisans benzetimi | OKUNMADI | İç iş; WhatsApp kâhininin sonraki bakımında |
| 57 | Kilit altında iki karta iade | — | Karar: BİLİNEN SINIR, yeniden açılmaz |
| 60 | Kayıt dosyası kilitliyken devir iş başına 10 sn donar | HÂLÂ VAR (`S/lib/whatsapp/defter.mjs:546–549`, `S/lib/db.mjs:5`) | Çok seyrek. Önerilen kısa yol (ilk hatada döngüden çıkmak) durdurulmamış iş bırakır → ileti gidebilir; bedeli yararından büyük |
| 60 | Bozuk kayıt dosyası programı açılışta düşürüyor | HÂLÂ VAR (`S/app.mjs:1346` korumasız, :1644; yakalanmayan hata programı kapatır: `S/server.mjs:42`) | Bölüm 6'ya bak: tek başına `try` YETMEZ |
| 61 | Bitişik tireyle kısa dosya no: '+49 1512 3456789-12' → 4915123456789**12** | HÂLÂ VAR (ÖLÇÜLDÜ); '-2026/45' ve ' 120 m²' yazılışında sorun yok (15 hane sınırı) | Kesin kural yok: '+49 1512 34567-89' tireli TEK numaradır; ayıran sezgi doğru numarayı bölebilir. Çok seyrek |
| 61 | Doluluk %10 → %11; çok uzun tek resimde küçük yazı; çift tıklama | Rapor; çift tıklama koddan (`C/hof-core.js:1443`) | Etkisiz · onaylı dizginin ucu · bütün pencerelerin ortak davranışı |
| 71 | Kilit kalkınca taksit bölünmesi; '90 0532 …' | Rapor | Toplamlar aynı · daha iyi, kalsın |
| 73 | 'Başarısızları Yeniden Dene' iletisi | HÂLÂ VAR (`queue.mjs:983`) | Yalnız silme talebinden sonra; ileti gitmiyor (doğru) |
| 86 | Ayarlar 360 pikselde 15 piksel taşıyor | GÖSTERİLEMEDİ (neden koddan bulunamadı; `web/assets/admin.css:294–302`) | Yalnız görünüm, tek kullanıcı |
| 91 | Bozuk giriş saatinde 'Invalid time value' | HÂLÂ VAR (ÖLÇÜLDÜ; `admin.js:28–29`) | Saati sunucu yazar; bozuk değerin yolu bulunmadı |
| 97 | Eksik test (`d5-bos`), kâhin s121 | OKUNMADI | İç iş; `para` turunda hücre eklenir |
| 103 | Birleşik Rapor'a muhasebe yolu | HÂLÂ VAR (`S/routes/companies.mjs:273–286` `overview.view`; tek ekran `C/admin.js:1805–1812`) | Yeni düğme = yeni özellik |
| 106 | 'Özet Kartları: 0 kart doğrulandı'; kartta 2500000 | HÂLÂ VAR (`C/hof-insight.js:1269`; `cT` 'SATIŞ' → `number`, ölçüldü) | Doğru bilgi · hangi ad para sayılacak sorusu büyür; yalnız E7 alınır |
| Plan C | Ödeme Hatırlatma, Gider Ödemesi, S-MMI, Bilanço | — | Kendi paketlerinde / 2.5.4'te. P6a…P11, GK1–GK5: tarihsiz iç iş |
| Plan H | Yıl sınırında iptal | — | `fatura` paketinde; öbürleri 2.5.4'ün riskleri, kapandı mı OKUNMADI |

## 6. DİKKAT: bozuk WhatsApp kayıt dosyası (satır 60)
Etkisi büyük (program açılmaz), olasılığı küçük. `app.mjs:1346`'ya `try` koymak açılışı kurtarır; ama defter 'kime kaç kez'in tek kaynağıdır: okunamazken gönderim sürerse ileti İKİ KEZ gidebilir. Gönderimin
okunamayan defterde durduğu gösterilmeden bu satır yazılmasın (DOĞRULANMADI). `kucuk`'ta ALINMAZ; istenirse WhatsApp'a ayrı, dar kontrollü iş.

## 7. DOSYA ÇAKIŞMASI VE SIRA
| Dosya | Paket | Öbür paketlerle |
|---|---|---|
| `S/routes/workspace.mjs`, `C/hof-workspace.js`, `C/hof-doc-share.js`, `S/lib/whatsapp/alici.mjs`, `C/app-b419c601a3.js` | E | görev metinlerinde adı geçmiyor |
| `C/hof-devir.js`, `C/hof-devir.css` | E (E3, E8) | `para` devir EKRANINA dokunursa E3 ve E8 ona verilir (notu henüz yok) |
| `S/lib/period.mjs` | E (E4) | `fatura` (kilitli ayda iptal) dokunursa E4 ona verilir |
| `C/hof-ui.css` | E (E9) | `tablo` / `go` yeni stil eklerse satır çakışması; E9 en sona |
| `C/hof-whatsapp.js`, `C/hof-whatsapp-api.js` | W | yok |
| `web/assets/admin.js` | O | güvenlik işi aynı dosyaya dokunuyorsa (BAKILMADI) O ondan SONRA |

Üç paketin ortak dosyası yok. E5'in `alici.mjs`'i W'ye verilmez: üç numara okuyucusu tek elden değişir.
Bölünme: E 1 ajan (~1 saat), W 1 ajan (~20 dk), O 1 ajan (~20 dk); aynı anda. Makine sırası beklemesi, dar kontrol ve CI hariç. Ajan azsa W, E'nin ajanına. Sıkışırsa önce E9, E8, E7 çıkar; E1–E5, W1, O1 kalır.
Hız: E1 bütün açık görevleri okur (500 sınırı kalkar) — binlerce görevde ölçülmedi, milisaniye beklenir. E2'de sütun ekleme / silme öbür ekranlarda bir tablo yenilemesi başlatır (sıra değiştirmede bugün de öyle).
Kodu görmeyenlere: W1, W2 ve W3 dışında kural cümlesi yok; para ve gönderim kuralı değişmiyor.

## 8. SORU (kullanıcıya; yetki)
**S-255-SIRKET-YETKI** (satır 104) — HÂLÂ VAR: `S/lib/companies.mjs:430–431` yetkili olduğu şirket kalmayan kullanıcıya 001'i verir. Yani yalnız 002'ye yetkili personel, 002 silinince, yönetici izin vermeden
001'in verisini görür (koddan okundu, koşulmadı).
- A (ÖNERİ): 001'e düşmez; var olan 'Bu şirketi görme yetkiniz yok; yönetici yetki verebilir.' yazısı çıkar (`S/app.mjs:1120`). Hiç yetki kaydı olmayan eski kullanıcı bugünkü gibi 001'de. Sunucuda birkaç satır; o iletinin
  tam ekranda nasıl göründüğü ve çıkış yolu DENENMEDİ. ~20 dk, E'ye.
- B: 002 silinirken yalnız ona yetkili kullanıcılar pasife alınır (yan etkisi büyük).
- C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
Yaygın programlarda: şirket yetkisi olmayan kullanıcı giremez (GÖRÜŞ; belge okunmadı).

## 9. DOĞRULANMADI / OKUNMADI
- Tarayıcı açılmadı: E3, E8, E9, O2 koddan okundu; görüntüler önceki yürüyüşün kaydından. 'Rapor' yazan satırlar yeniden koşulmadı.
- E2'nin iki bilgisayarlı hâli, E7'de derlenmiş paketin adını değiştirmek gerekip gerekmediği (tarayıcı önbelleği) denenmedi.
- Öbür dört paketin notu bu not yazılırken yoktu; çakışmalar görev metinlerindeki dosya adlarından.
- Satır 84 ve 88 okunmadı (ayrı iş). Canlı hizmete istek yok; depoya yazılmadı.
