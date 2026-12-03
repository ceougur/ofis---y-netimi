# KİLİT TUR 4a — rapor (S-KLDK-1 = A)

Ajan: KİLİT TUR 4a (para çekirdeği, efor high). Taban `t252-f-sinama1`, yedek dalı `claude/ajan-252-kilit4a`.
Tasarım notu ve NASIL BOZULUR listesi: `docs/devir/2.5.2-DEVAM/kilit4a-tasarim.md`.

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

Örnek veri: v2.4.9'un gerçek verisi (fikstür surum-2.4.9-s127), kilit 31.12.2025, Kural Farkı Düzeltme Fişi 2026-000001 (01.01.2026, 22.300,00 TL; 31.12.2025 ve öncesini düzeltiyor).

1. **Yönetim › Sistem › Dönem Kilidi, Kilitle (geri alma)** — kilit 31.03.2026'dayken 31.01.2026'ya alma:
   önce (kilit tur 1–3): RET (409 `rule-diff-correction-active`, ileti "kilitli dönemin (31.03.2026 ve öncesi)" diyordu) →
   sonra: KABUL; fiş yerinde, ikinci fiş yok, Kural Farkı Düzeltme "yazılacak fark yok", defter farkı {} .
   31.12.2025'e (fişin düzelttiği güne) alma da KABUL. 30.11.2025'e (düzelttiği günün öncesine) alma RET.
2. **Ret iletisi** (PUT yanıtı + bildirim): dönem artık fişin DÜZELTTİĞİ gün ("31.12.2025 ve öncesi"; önce şimdiki kilit yazılıyordu);
   "Kilit, fiş yerinde kalarak en erken 31.12.2025 gününe geri alınabilir" cümlesi; Yapılacaklar ÜÇ adım:
   (1) Son Kapalı Gün (Dahil) alanına 31.12.2025 yazıp Kilitle (fişin düzelttiği gün; fiş yerinde kalır) →
   (2) Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2026-000001 için Ters Kaydet (ters kayıt fişin kendi tarihiyle: 01.01.2026) →
   (3) Son Kapalı Gün'e istenen günü yazıp Kilitle; "o dönemde fark hâlâ varsa program yeni düzeltme fişini önerir". Kilit zaten düzelttiği gündeyse (1) düşer, iki adım kalır.
   Gidilecek yer: Yönetim › Sistem › Kural Farkı Düzeltme Fişi. Yanıta `enErken` alanı eklendi (GET kilit kartı ve 409 gövdesi).
3. **İki etkin fiş** (2.5.1 kodunun ürettiği durum: F1 01.01.2026 22.300 TL → 31.12.2025; F2 01.11.2025 1.100 TL → 31.10.2025): kural fiş başına.
   Kilit 31.12.2025'ten 30.11.2025'e: yalnız F1 engel; 30.09.2025'e: ikisi, adımlar en geç düzelttiği günden başlar (dört adım); `enErken` en geç düzelttiği gün.
4. **Dönem Kilidi kartı, Kilidi Kaldır**: kilit 31.03.2026'da etkin fiş varken pasif kalır; neden yazısı artık fişin düzelttiği dönemi (31.12.2025) ve en erken günü yazar.
   Reddedilen Kilitle'nin iletisi kartta kalıcı yazı olarak görünür (yeni `#adm-period-refused`, neden yazısıyla aynı stil); başarılı kilitlemede kalkar.
5. **Kural Farkı Düzeltme Fişi penceresi, Yazılmış Düzeltme Fişleri**: satırda "(31.12.2025 ve öncesini düzeltiyor)"; fiş kilitli dönemdeyse Ters Kaydet PASİF ve nedeni altında yazılı
   ("Fiş kilitli dönemde (31.03.2026 ve öncesi kilitli); ters kayıt fişin kendi tarihiyle (01.01.2026) yazılır. Önce Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 31.12.2025 yazıp Kilitle'yi seçin.").
   Pasif / etkin düğme aynı görünür (ders 57; e2e'de hesaplanmış stil denetimi).
6. **Ters Kaydet onay metni**: önce "Ters kayıt fişi bugünün tarihiyle yazılır" (YANLIŞTI — sunucu ters kaydı özgün fişin tarihiyle yazıyor) → sonra
   "Ters kayıt fişi düzeltme fişinin kendi tarihiyle (01.01.2026) yazılır; kural farkı yeniden düzeltilmemiş görünür." Ters Kaydet'in tarih kuralı DEĞİŞMEDİ (yalnız metin).

## 2. Değişen dosyalar
- `server/routes/ledger.mjs` — `correctedThrough`, `unlockBlock` (fiş başına kural, ileti, `fisler`, `enErken`); 409 gövdesi ve GET kilit kartına `enErken`.
- `client/assets/admin.js` — `renderLockRefused` (ret iletisi kartta).
- `client/assets/hof-kural-farki.js` — düzelttiği gün, pasif Ters Kaydet + nedeni, onay metni, satır düzeni.
- `test/kilit4a-s-kldk-1-252.test.mjs` (YENİ, 3 test), `test/e2e/senaryo-kilit4a-252.mjs` (YENİ, 35 denetim).
- `test/fixtures/eski-kilit-yolu.mjs` — `acmaReddedilir` yeni kurala göre (BİLEREK değişen beklenti: etkin fiş varken yalnız düzelttiği günün öncesi / kaldırma reddedilir).
- `test/kilit-mutasyon-251.mjs` — M9 / N7 aranan metinleri yeni koda uyarlandı (BİLEREK; mutasyonlar aynı anlamda), R1–R9 eklendi.
- Belge / kanıt: `docs/devir/2.5.2-DEVAM/kilit4a-tasarim.md`, `docs/devir/2.5.2-DEVAM/kilit4a-rapor.md`, `docs/kanit/2026-12-03/kilit4a-*`.
- YAZILMAYANLAR (dosya sınırı): borç sırası, bağın kilit sınırı, devir saf hesabı / plan okuyucu / uygulayıcı / ön denetim, Kural Farkı Düzeltme Fişi'nin yazımı ve tutarı, Ters Kaydet'in tarih kuralı, göçler, `test/bagimsiz/**`, kılavuz, `.github/**`, `package.json`, `tools/**` — DOKUNULMADI.

## 3. TARAMA tablosu (komşular; `git grep` rule-diff-correction | eski-kilit-yolu | hof-kural-farki | unlockBlock | adm-period-unlock | admin.js | routes/ledger.mjs)

| Komşu | Okuma | Sonuç |
|---|---|---|
| PUT /api/admin/period-lock + GET /api/workspace/ledger/lock | değişen yol | yeni kural; testler + e2e |
| Devir ön denetimi (`server/lib/devir/preflight.mjs`, reverseFirst: S-KD-2 "fiş etkinken kilit geriye alınamaz" / alt defter "kaldırılamaz") | yalnız okundu | ÇELİŞKİ: BÜTÜN etkin fişleri listeler, "kilidi düzelttiği güne al" adımı yok → fiş K−1'i ya da öncesini düzeltiyorsa gereksiz engel; kilit fiş tarihinden ilerideyse ters kayıt kilitli döneme düşer, ileti çıkışsız. **D4a TUR 3'E** (değiştirilmedi — dosya sınırı) |
| Devir uygulayıcı (prepareArchive K−1, yeni yıl setLock K / canlı kilit) | yalnız okundu | `period.setLock` doğrudan; PUT kuralından ETKİLENMEZ |
| Şirket Verisini Sıfırla | okundu | fişler ve kilit birlikte silinir; etkilenmez |
| Mobil / Operatör Merkezi | okundu | `unlock` okumaz; etkilenmez |
| `test/bagimsiz/muhasebe-surucu/program.mjs` | okundu (yazılmadı) | GET `unlock` ve PUT yanıtlarını genel okur → kâhin toplu bakımına not: S-KLDK-1 beklentileri (izinli geri alma kabul, ileti üç adım / düzelttiği dönem) |
| Kural Farkı Düzeltme (`hof-kural-farki.js`, POST rule-diff-correction, reverse) | değişen ekran; uç okundu | yazım / tutar / ters tarih değişmedi |
| Yazım düzeni, platform taşınabilirlik | E3'te koşuldu | yeşil |

## 4. Yeni / değişen testler — kırmızı nedeni ve yeşil (iki TZ)

| Koşu | UTC | Europe/Istanbul | Kırmızı nedeni (taban t252-f-sinama1, ayrı kopya /dev/shm/kilit4a-taban) |
|---|---|---|---|
| `test/kilit4a-s-kldk-1-252.test.mjs` yeni | 3/3 GEÇTİ | 3/3 GEÇTİ | — |
| aynı test tabanda | 0/3 | 0/3 | 31.01.2026'ya izinli geri alma 409 `rule-diff-correction-active`, iletide "31.03.2026 ve öncesi", üç adım yok; kart nedeninde 31.03.2026; iki fişte `fisler` ikisini birden listeliyor (BEKLENEN NEDEN — ders 38) |
| `test/e2e/senaryo-kilit4a-252.mjs` yeni | 35/35 GEÇTİ | 35/35 GEÇTİ | — |
| aynı senaryo tabanda | 6/16 | 6/16 | Kilidi Kaldır nedeni "31.03.2026 ve öncesi" (düzelttiği gün değil), en erken gün / üç adım yok; Ters Kaydet pasif değil (ekran görüntüsü `kilit4a-ekran/taban-01-…png`) |
| `test/kilit-mutasyon-251.mjs` (R1–R9 + M7/M8/M9/M11/N7) | 14/14 yakalandı | 14/14 yakalandı | — |

Not: e2e İstanbul ilk koşusu 32/33 düştü — neden TEST'te: bildirim beklemesi bildirim SAYISINA bakıyordu, eski bildirim tam o anda kapanınca sayı artmadı. Eski bildirimler işaretlenip işaretsiz yeni bildirim bekleniyor (commit 246b83237); yeniden koşu iki TZ 35/35. Ürün davranışı değişmedi.

## 5. Kabul koşulları

- **A**: yukarıdaki tablo — tabanda beklenen nedenle kırmızı, yenide yeşil, iki TZ.
- **B** (eski kod t252-dv-birlesim, 2.5.1 davranışı, kopya /dev/shm/kilit4a-eski): adımlar `fis, kilit 31.03.2026, bak, kilit 31.01.2026, bak, kilit 31.12.2025, bak, ters 1, kilit 30.11.2025, bak, fis, bak`.
  Fiş sayısı / tarihleri / tutarları, kilit, Kural Farkı ekranı (yazılabilir mi, kod, tutar) ve defter farkı (1–5 sınıfı, baştan − karma) her adımda eski kodla AYNI — UTC ve İstanbul, `diff` boş
  (kart `unlock` alanı hariç: eski kodda yok). Sayılar: ilk fiş 2026-000001 01.01.2026 22.300; geri almalar 200; ters 01.01.2026; 30.11.2025'te öneri 22.300, yeni fiş 2025-000001 01.12.2025; son defter farkı [].
- **C**: mutasyon 14/14 iki TZ (tablo §6).
- **D**: kilit tur 1–3 + 4a testleri (`test/kilit*.test.mjs`) 124/124 iki TZ; `senaryo-kilit-kural-farki-251` 12/12 iki TZ; `senaryo-kilit2-bag-izi-251` 7/7 iki TZ. BİLEREK değişen beklenti: `test/fixtures/eski-kilit-yolu.mjs` `acmaReddedilir` (S-KLDK-1 = A) ve mutasyon M9 / N7 aranan metinleri.
- **E**: komşular parçalı (her parça < 2 dk):

| Parça | Kapsam | UTC | İstanbul |
|---|---|---|---|
| D | test/kilit*.test.mjs | 124/124 | 124/124 |
| E1 | c6h-kural-farki-fis, c6h-tek-okuma, c6h-alt-hesap-farki, kural-farki-duzeltme-250, kural-farki-yil-250, devir-d3-kural, devir-d4b1-uygula | 65/65 | 65/65 |
| E2 | acilis-duzeni-v249-250, acilis-olabilir-250, acilis-onarimi-hiz-250, banka-210-arayuz-hareket, banka-210-arayuz, banka-210-saat, banka-onarim-kayit-250, c7b-eski-surum-sinif-250, defter-kaynak-iz-250, defter-turu-c4 | 65/65 | 65/65 |
| E3 | donmus-defter-bellek-250, fis-defteri-kayit-250, hesap-plani-sinif-250, hesapsiz-acilis-v249-250, kapali-kart-ekstre-tarihi-250, pos-komisyon-v249-250, supheli-kuyruk-defter-250, yazim-duzeni, platform-tasinabilirlik | 82/82 | 82/82 |
| Toplam | | 336/336 | 336/336 |

- **F**: açıklanmamış fark YOK. Eski kodla farklar yalnız kararın getirdiği ret (düzelttiği günün öncesi / kaldırma) ve yeni `unlock` / `enErken` alanları.

## 6. Mutant tablosu (iki TZ, hepsi YAKALANDI)

| Mutant | Anlam | Yakalayan |
|---|---|---|
| M7 | Kilidi Aç reddi kalksın | kırmızı test 2 |
| M8 | geriye alma reddedilmesin | 1 |
| M9 | iletide Ters Kaydet adımı düşsün | 1 |
| N7 | ileti eski adımı söylesin | 1 |
| M11 | etkin fiş ekran yanıtında görünmesin | 1 |
| R1 | sınır < yerine ≤ | 2 |
| R2 | düzelttiği gün yerine fişin tarihi | 3 |
| R3 | düzelttiği gün yerine şimdiki kilit (BULGU 1) | 2 |
| R4 | ters kaydedilmiş fiş etkin sayılsın | 2 |
| R5 | iki fişte yalnız ilki | 1 |
| R6 | iki fişte yalnız sonuncusu | 1 |
| R7 | kaldırma (boş hedef) serbest | 2 |
| R8 | dönem şimdiki kilitten | 2 |
| R9 | 'kilidi düzelttiği güne al' adımı düşsün | 3 |

## 7. Hız (temiz-100k kendi kopyası, `flock -x`, yük 0,5–1,4 ≤ 2; 3 tur, UTC)

Veri: 1.484 cari, 102.295 cari satırı, 0 fiş (temiz-100k'da Kural Farkı Düzeltme Fişi yok — etkin fişli dal fikstürde testlerle; ölçülmedi).

| İstek | taban (ms, 3 tur) | yeni (ms, 3 tur) | olay döngüsü en çok taban / yeni |
|---|---|---|---|
| PUT ileri 31.03.2026 | 5007,7 / 5005,1 / 5002,8 | 5006,0 / 5004,2 / 5002,5 | ≤ 12,5 / ≤ 17,3 |
| PUT geri 31.01.2026 | 3275,8 / 3156,0 / 3019,5 | 3296,0 / 3088,9 / 3127,3 | ≤ 20,5 / ≤ 17,5 |
| PUT kaldır | 830,2 / 892,5 / 881,9 | 820,1 / 740,0 / 742,8 | ≤ 33,1 / ≤ 9,2 |
| GET kilit kartı | 2,3–7,3 | 1,9–7,0 | 0 / 0 |

Kötüleşme yok (fark ölçüm gürültüsü içinde). PUT ileri ~5 sn her iki kodda aynı (dondurma; değişmedi).

## 8. Ekran görüntüleri
`docs/kanit/2026-12-03/kilit4a-ekran/`: 01-kilidi-kaldir-pasif-neden-31-03-2026, 02-ters-kaydet-pasif-neden-liste, 03-geri-alma-31-01-2026-kabul, 04-geri-alma-30-11-2025-ret-ileti,
05-ters-kaydet-etkin-liste, 06-ters-kaydet-onay, 07-yeni-fis-onerisi (yeni kod, UTC) + taban-01-kilidi-kaldir-neden-31-03-2026 (taban). Bakıldı: pasif Ters Kaydet tek satır, etkin hâliyle aynı yükseklik / yazı / çerçeve; ret yazısı neden yazısıyla aynı stil.

## 9. KULLANICIYA SORULMALI
Yok (kararlar S-KLDK-1 = A'yı tam karşıladı; iki etkin fiş durumu kararın "kural fiş başına" maddesiyle).

## 10. BAŞ MİMAR KARARI GEREKİYOR
Yok. (Devir ön denetimindeki çelişki dosya sınırı dışında — aşağıda D4a TUR 3'E.)

## 11. D4a TUR 3'E (devir ön denetimi — dosya sınırı dışı, değiştirilmedi)
`server/lib/devir/preflight.mjs` reverseFirst: S-KD-2 ve alt defter iletisi BÜTÜN etkin fişleri "önce ters kaydedin" diye listeliyor, "kilidi fişin düzelttiği güne al" adımını vermiyor.
(a) fiş K−1'i ya da daha öncesini düzeltiyorsa devir yine durur (S-KLDK-1'e göre gereksiz); (b) kilit fişin tarihinden ilerideyse Ters Kaydet kilitli döneme düşer (Ters Kaydet artık pasif ve nedenini yazıyor), devir iletisi çıkışsız.
Öneri: ön denetim aynı `unlockBlock` kuralını (hedef = devrin indireceği gün) ve aynı üç adımı kullansın.

## 12. SONRAKİ SÜRÜME (programın sayısını değiştirmeyen görünüm ayrıntıları)
- Dönem Kilidi kartında ret yazısı ile Kilidi Kaldır nedeni birlikte görününce iki uzun, birbirine çok benzeyen paragraf alt alta duruyor (ekran görüntüsü 04).
- Mutabakat "Bilgi" satırı izinli geri almadan sonra dönemi şimdiki kilitle yazıyor ("Kilitli Dönem: 31.01.2026 ve Öncesi — Düzeltildi (Fiş 2026-000001)"); fişin açıklaması 31.12.2025 diyor. Sayılar doğru (fark {}); yalnız etiket.
- Tarih kutusu tarayıcı yerel biçiminde (11/30/2025) — önceden de böyleydi.
- Kâhin toplu bakımı: muhasebe sürücüsünde S-KLDK-1 beklentileri (izinli geri alma kabul; ileti üç adım / düzelttiği dönem).

## 13. DOĞRULANMADI
- Windows (CI ana oturumda okunur); yeni test dosyaya dokunmuyor.
- Etkin fişli veride 100k hacimde PUT süresi (temiz-100k'da fiş yok; ek iş fiş başına sabit — etkin fişleri okuyan çağrı tabanda da vardı).

## 14. DENENMEYEN
- Tam `npm test` (ana oturum koşar), ci.yml'nin bütün e2e listesi, Windows.
- Kâhin karşılaştırması (`npm run test:kahin-cari`, `npm run test:kahin-defter`) — ana oturum birleşimden önce koşar.
- Üç ve daha çok etkin fiş (iki fiş kodla üretildi ve denendi; üçüncüsü aynı döngü).
- Eski kopya `git archive` ile çıkarıldı (ders 23 izin verir; görev metnindeki `git worktree add --detach` yerine).

## 15. CI listesine eklenecek
- `test/e2e/senaryo-kilit4a-252.mjs` (ci.yml e2e listesine). `test/kilit4a-s-kldk-1-252.test.mjs` `npm test` kapsamında kendiliğinden koşar.

## 16. Kılavuz metni önerisi (Dönem Kilidi)
"Kural Farkı Düzeltme Fişi yazdıysanız kilidi, fişin düzelttiği güne kadar geri alabilirsiniz; fiş yerinde kalır. Daha geriye almak ya da kilidi kaldırmak için: önce kilidi fişin düzelttiği güne alın,
Kural Farkı Düzeltme Fişi'nde fişi Ters Kaydet ile geri alın, sonra kilidi istediğiniz güne alın. O dönemde fark hâlâ varsa program yeni düzeltme fişini önerir."

## 17. Commit listesi (yedek dalı claude/ajan-252-kilit4a)
- e74a5cf7d tasarım notu ve NASIL BOZULUR
- b9c018e59 S-KLDK-1 = A kuralı (sunucu + ekran + API testleri)
- e0a3c88bb ekran senaryosu, Ters Kaydet satırı görünümü, mutasyon R1–R9
- 246b83237 ekran senaryosunda bildirim beklemesi (sayı yarışı)
- f7a8d5e99 Kanıt
- (bu rapor commit'i)

## 18. Ana oturumun yeniden koşacağı komutlar
```
cd <birleşim ağacı>
HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kilit4a-yeni -- node --test --test-concurrency=1 test/kilit4a-s-kldk-1-252.test.mjs        # TZ=UTC ve TZ=Europe/Istanbul
HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kilit4a-D -- node --test --test-concurrency=1 test/kilit*.test.mjs
HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kilit4a-mut -- node test/kilit-mutasyon-251.mjs --kopya <ayrı kopya> --secim R1,R2,R3,R4,R5,R6,R7,R8,R9,M7,M8,M9,M11,N7
HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos kilit4a-e2e -- node test/e2e/senaryo-kilit4a-252.mjs   # CIKTI=<klasör>; tabanda DEPO=<taban kopyası>
node test/e2e/senaryo-kilit-kural-farki-251.mjs ; node test/e2e/senaryo-kilit2-bag-izi-251.mjs
# Komşu parçaları: docs/kanit/2026-12-03/kilit4a-betik/komsu.sh (D, E1, E2, E3 dosya listeleri)
# Kabul B: docs/kanit/2026-12-03/kilit4a-olcum/olc.sh + ADIMLAR "fis,kilit:2026-03-31,bak,kilit:2026-01-31,bak,kilit:2025-12-31,bak,ters:1,kilit:2025-11-30,bak,fis,bak" (eski t252-dv-birlesim kopyası ↔ yeni)
# Hız: flock -x olcum.lock node docs/kanit/2026-12-03/kilit4a-hiz/olc-kilit.mjs <kod> <temiz-100k kopyası> 3
```
