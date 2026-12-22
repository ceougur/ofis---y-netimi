ANA YANIT HAZIR: d2ac1d97c (10:06 UTC) — kod 64d523805 + testler 02c1c3f0b / d2795cf / 8d61bc2; kanıt d2ac1d97c (docs/kanit/2026-12-12/h1b/)

# H1b raporu — banka önbelleği (H1-DK-1) + Gerçekleştir'de planın hesabı (S-H1DK2-1 = A) + 210-temel süzgeci (H1-DK-3)

SÜREN KOŞU: yok (son koşu: mutantlar, 10:4x UTC bitti).

Taban: t253-d3e (5ec8fb376) doğrulandı (`git log --oneline -1`). Ortam (10:05 UTC): yük 4,6–5,2 / 4 çekirdek (başka ajanlar), bellek boş ~14 GB (available), disk boş 8,1–11 GB.

## 1. Değişen gözlenebilir davranış (önce → sonra)

1. Banka → Ayarlar → Gelişmiş Ayarları Göster → Hesap Eşlemeleri'nde Diğer Gider 770 / Diğer Gelir 642 seçilip **Ayarları Kaydet** → SAYFA YENİLENMEDEN
   Hareketler → **+ Diğer İşlem**: önce Gelir kutusu 649, Diğer Gider'e geçince 659, defter **B 659** (8.101,00 örneği) → sonra Gelir **642**, Gider **770**, defter **B 770**.
2. Aynı yolda **Tümünü Varsayılanlara Dön**: önce (önbellek 770 / 642 doluyken) form 642 / 770 kuruyor, defter B 770 → sonra **649 / 659**, defter B 659.
3. Aynı kullanıcının İKİ sekmesi: sekme 2'de Diğer Gider 770 kaydedilince sekme 1'de (yenilemeden) + Diğer İşlem → önce 659 / defter 659 → sonra **770 / defter 770**.
4. **+ Planlı İşlem** formunda 1'in aynısı: önce 649 / 659, plan yükü 659, defter 659 → sonra **642 / 770**, yük 770, defter **770**.
5. **Banka Masrafı** ve **Faiz** formunun Gelişmiş Seçenekler notu (Banka Masrafları 653, Faiz Geliri 649 kaydedilince, yenilemeden): önce
   "Hesap: 770 · Genel Yönetim Giderleri" / "Hesap: 642 · Faiz Gelirleri" → sonra "Hesap: **653 · Komisyon Giderleri**" / "Hesap: **649 · Diğer Olağan Gelir ve Kârlar**".
6. Hareketler → Planlı İşlemler → **Gerçekleştir** (Planlı İşlemi Gerçekleştir penceresi): Diğer Gelir / Diğer Gider planında, planın özet satırının altında
   YENİ yazı satırı **"Hesap: <kod> · <hesap planındaki adı>"** (ör. "Hesap: 653 · Komisyon Giderleri"; düzenlenemez, formun dışında, özet satırıyla aynı yazı).
   Masraf / Faiz / Kredi / Kart / Transfer planlarında satır YOK. Plan yükü, deftere giden hesap ve sunucu DEĞİŞMEDİ (göç yok).

## 2. Değişen dosyalar
- `client/assets/hof-bank.js` — `settingsChanged()` (metaCache + choicesCache boşalır); `saveSettings` / `resetSettings` BAŞARILI dönüşte çağırır; `live:overview.changed`
  (kinds boş ya da "bank" içeriyor) ve `live:resync` olayında da çağrılır (öbür sekme); `planRunForm` async: Diğer Gelir / Diğer Gider planında `plan.spec.gl` +
  `voucherMeta().glNames` ile `<p class="hof-modal-text" data-plan-gl>` satırı (giriş metni `intro` → `introHtml`, aynı kaçışla).
- `test/e2e/senaryo-banka-h1-253.mjs` — yeni adımlar Ia, Ib, Ic, Id, Ie, If + F adımına satır denetimi; başta DERS 59 yorumu.
- `test/e2e/senaryo-banka-210-temel.mjs` — adım 4: seçenek silme yalnız `select[name="gl"]`.
- Sunucuya, göçe, `tools/**`, `.github/**`, `package.json`, `hof-tax.js`, `test/bagimsiz/**`'a DOKUNULMADI. Stil dosyası değişmedi (yeni satır mevcut `.hof-modal-text` sınıfıyla).

Önbelleği boşaltan yerin seçimi (görev madde 1 "yolu sen seç"): ayardan beslenen istemci önbellekleri `git grep` ile — `hof-bank.js` `metaCache` (voucher-meta:
Diğer Gelir / Gider, Masraf, Faiz, Komisyon varsayılanları, glNames) ve `choicesCache` (choices: varsayılan banka hesabı `account.defaultBankId`, varsayılan POS
`defaultPosId`). Başka modüllerin banka seçicileri (`hof-invoices.js`, `hof-cheques.js`, `hof-bank-pos.js`, `hof-tax.js`) `HOF.bank.choices(true)` ya da doğrudan istekle
her seferinde tazeler — dokunulmadı. Öbür sekme için **form açılışına istek EKLENMEDİ**: sunucunun `overview.changed` olayı (routes/overview.mjs; `workspace.changed`
kind=bank'tan türetilir, herkese — işlemi yapan dahil — gider) zaten her sekmeye geliyor; dinleyici önbelleği beklemesiz boşaltır, sonraki form açılışı varsayılanları bir kez
yeniden okur (değişiklikten sonraki ilk açılışta 1 GET /bank/voucher-meta; bugün de her banka yazımından sonra aynı istek atılıyor — `afterWrite`). Sunucu değişmedi.
Gerçekleştir: satır gereken planda (`other_in` / `other_out` + yükte hesap) `voucherMeta()` önbellekten (çoğunlukla Hareketler sekmesinde zaten dolu); boşsa 1 GET.

## 3. Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1 ÖNBELLEK (H1-DK-1) | kayıt / sıfırlama başarılıysa + canlı olay / yeniden eşitlemede metaCache + choicesCache boşalır | h1-253 Ia, Ib, Ic, Id, Ie | yeni kodda yeşil (iki TZ), eski kopyada kırmızı |
| 2 GERÇEKLEŞTİR'DE HESAP (S-H1DK2-1 = A) | Diğer Gelir / Gider planında "Hesap: <kod> · <adı>" yazı satırı; öbür türlerde yok | h1-253 F, Id, If; (g) v2.5.2 verisi | yeşil; eski kopyada "satır yok" kırmızı |
| 3 TEST SÜZGECİ (H1-DK-3) | 210-temel adım 4 seçenek silme yalnız hesap kutusunda | 210-temel; dişi: Avans kopyası | yeni 80/80; dar süzgeç Avans'ı yakalar, geniş kaçırır |

Hesap taşıyan plan türleri (`git grep`): sunucuda plan yükü `PLAN_FIELDS` içinde `gl` var, ama `gl`'yi yalnız `other_in` / `other_out` kullanır (`vouchers.mjs` 184:
`text(body.gl) || ayar`); Masraf (`fee`) yükü `feeType` taşır, hesap Gerçekleştir anında ayardan (`values.gl.fee` / `commission`); Faiz (`interest_in` / `interest_out`),
`loan_repay` hesabı ayardan; `card_payment`, `loan_draw`, `transfer` gelir / gider hesabı yok. → Satır YALNIZ Diğer Gelir / Diğer Gider'de (yükte hesap varsa).

## 4. Testler — eski kodda kırmızı NEDENİ, yeni kodda yeşil
| Koşu | Kod | Sonuç | Kanıt |
|---|---|---|---|
| h1b-yeni-utc | yeni (8d61bc2) TZ=UTC | 82/82 GEÇTİ | docs/kanit/2026-12-12/h1b/h1b-yeni-utc.log |
| h1b-yeni-ist | yeni (8d61bc2) TZ=Europe/Istanbul | 82/82 GEÇTİ | h1b-yeni-ist.log |
| h1b-eski-d3e-utc | eski kopya t253-d3e (`git worktree add --detach`), YENİ test DEPO= ile | 63/82, 19 kırmızı (aşağıda) | h1b-eski-d3e-utc.log |
| h1b-210-temel-utc | yeni, 210-temel | 80/80 GEÇTİ | h1b-210-temel-utc.log |
| h1b-dis-avans-genis | t253-d3e kopyası + İşlem Türü'ne "Avans" seçeneği, ESKİ (geniş) süzgeç | 80/80 GEÇTİ (Avans'ı görmedi) | h1b-dis-avans-genis.log, h1b-dis-avans-kopya-farki.diff.txt |
| h1b-dis-avans-dar | aynı kopya, YENİ (dar) süzgeç | 79/80; "✗ Diğer İşlem formunda Kambiyo/Elle Banka Fişi yok: Avans" | h1b-dis-avans-dar.log |
| h1b-g-faz1-v252 / faz2-yeni | (g) eski sürüm verisi | 2/2, 5/5 GEÇTİ | h1b-g-faz*.log, h1b-betik-g-eski-veri.mjs.txt |
| h1b-kaynak-tarayicilar | yazim-duzeni, platform-tasinabilirlik, lisans-servisi-izolasyonu, ci-kapi-listesi, kanit-araci | 78/78 | h1b-kaynak-tarayicilar.log |
| h1b-hof-bank-kaynak | hof-bank.js kaynağını tarayan 5 birim testi (banka-210-arayuz-hareket, banka-210-arayuz, banka-alt-hesap-aciklama, hakem-k7-kmh, liste-kapisi-daha-fazla) | 32/32 | h1b-hof-bank-kaynak.log |
| h1b-210-komsu-utc | senaryo-banka-210 (adım 24d: Gerçekleştir giriş metni kaçışlı — introHtml'e geçişin komşusu) | 430/430 GEÇTİ | h1b-210-komsu-utc.log |

Not: kanit aracının "commit" alanı koşuyu başlatan ağacın commit'idir (eski kopya ve Avans kopyası koşularında f97d855 yazar; koşulan kod DEPO / kopya yolundadır).
İlk (g) FAZ 1 denemesi betik klasöründe `playwright` bulunamadığı için koşmadı (ERR_MODULE_NOT_FOUND; betik node_modules bağlı klasöre taşındı, aynı adla yeniden koşuldu).

Eski kopyada (t253-d3e) BEKLENEN NEDENLE kırmızı (iletiler AYNEN, h1b-eski-d3e-utc.log):
- F: `Gerçekleştir formunda planın hesabı: "satır yok"` (659 planı).
- Ie: `Masraf formu Gelişmiş notu: "Hesap: 770 · Genel Yönetim Giderleri …" (beklenen 653)`; `Faiz formu …: "Hesap: 642 · Faiz Gelirleri …" (beklenen 649)`.
- Ia: `açılış Diğer Gelir kutusu ayardaki 642 (649)`; `klavyeyle Gelir → Gider kutusu ayardaki 770 (659)`; `Ia: defterde expense 659 D 8101.00 (beklenen expense 770) · istek gövdesi gl=659`.
- Ib: `açılış Diğer Gelir kutusu 649 (642)`; `Gelir → Gider kutusu 659 (770)`; `defterde expense 770 D 8201.00 (beklenen 659) · gövde gl=770`.
- Id: plan formu `642 (649)`, `770 (659)`, `plan kaydı: hesap 659 (beklenen 770)`, `Gerçekleştir formunda: "satır yok"`, `defterde expense 659 D 8401.00 (beklenen 770)`.
- Ic: ön koşul ✓ (Gider 659), sekme 1'e canlı olay geldi ✓ (bank) → `Ic: sekme 1 (yenilemeden) Gelir → Gider kutusu 770 (659)`; `defterde expense 659 D 8301.00 (beklenen 770)`.
- If: `Gerçekleştir formunda: "satır yok"` (653 planı) + ders 57 stil (satır yok → null); `Diğer Gelir Gerçekleştir formunda: "satır yok"` (642 planı).
  If'in defter satırları eski kodda da 653 / 642 YEŞİL (sunucu planın hesabını zaten yazıyordu — S-H1DK2-1 A'nın "plan değişmez" sözü).
Görevin istediği iki neden görüldü: (a)'da Gider 659 / defter 659, (f)'de hesap satırı yok.
Ders 51 / 25: eski kopyaya yalnız YENİ test girdi (DEPO= ile; kopyanın kendi dosyası değişmedi); Avans dişi denemesi aynı kopyanın sonradan değiştirilmiş hâlinde
(önce eski kodun kırmızısı alındı). İlk eski koşuda Ic eski kodda RASTLANTIYLA geçti (önbellekte önceki adımın 770'i kalmıştı) → test düzeltildi (8d61bc2: sekme 1'in
önbelleği değişiklikten önce yenilemeyle 659 dolar), ikinci eski koşuda Ic beklenen nedenle kırmızı.

## 5. Kabul koşullarının sayıları (yeni kod; veri tabanından + istek gövdesi)
| Adım | Ekran | Defter (bank_lines) | Gövde |
|---|---|---|---|
| (a) Ia | Gelir 642; klavyeyle Diğer Gider → 770 | BNK… expense 770 D 8.101,00 | gl=770 |
| (b) Ib | sıfırlama 200; Gelir 649, Gider 659 | expense 659 D 8.201,00 | gl=659 |
| (c) Ic | sekme 2 Ayarları Kaydet 200 (sunucu 770); sekme 1'e canlı olay (bank); Gider 770 | expense 770 D 8.301,00 | gl=770 |
| (d) Id | plan Gelir 642 → Gider 770; plan yükü 770; Gerçekleştir "Hesap: 770 · Genel Yönetim Giderleri" | expense 770 D 8.401,00 | plan gövdesi gl=770 |
| (e) Ie | Masraf notu "Hesap: 653 · Komisyon Giderleri (…)"; Faiz notu "Hesap: 649 · Diğer Olağan Gelir ve Kârlar (…)" | — (yazım yok) | — |
| (f) If 653 | aylık plan yükü 653; "Hesap: 653 · Komisyon Giderleri" | expense 653 D 2.500,00; sonraki planned 2026-04-20 yük 653 | plan gövdesi gl=653 |
| (f) F 659 | "Hesap: 659 · Diğer Olağan Gider ve Zararlar" | expense 659 D 5.501,00 | gl=659 |
| (f) If 642 | ayar 649 iken elle 642; "Hesap: 642 · Faiz Gelirleri" | income 642 C 2.600,00 | gl=642 |
| (f) Masraf planı | yük {feeType eft, tax bsmv_incl, taxRate 5} — satır YOK | (Gerçekleştir edilmedi) | — |
| (g) v2.5.2 verisi | v2.5.2 ekranından aylık plan yükü 653 (19.03.2026); yeni kodla "Hesap: 653 · Komisyon Giderleri" | BNK-2026-000002 2026-03-19 expense 653 D 2.500,00; sonraki 2026-04-19 yük 653 | — |
Klavye (ders 12): Ia'da tür değişikliği klavyeyle (odak + ok tuşları). Hesap adları Tekdüzen Hesap Planı adları (kural metni; programdan türetilmedi).

## 6. DERS 59 TABLOSU
| Test | Beklenen | Ayırt ettiği yanlış yol | Ayırt edemediği |
|---|---|---|---|
| Ia | Gelir 642, Gider 770, defter 770 | önbelleği yalnız sayfa yenilemede boşaltan (649/659); yalnız Gider kutusunu tazeleyen (Gelir 649); 659'u sabit yazan (659); kayıtta boşaltmayan | yalnız canlı olayla boşaltan kod (olay ~250 ms içinde gelir; test kayıttan 400 ms sonra açar) — davranışça doğru, ayırt edilmesi gerekmez |
| Ib | 649 / 659, defter 659 | sıfırlamada boşaltmayan (önbellek 770/642 dolu → 642/770) | 659/649'u sabit yazan (Ia ayırt eder); yalnız canlı olayla boşaltan (yukarıdaki gibi) |
| Ic | sekme 1: 770, defter 770 | yalnız aynı sekmeyi düzelten (659) | olay gelmeden formu açan kullanıcı (test olayın gelişini bekler; BİLİNEN SINIR §11) |
| Id | plan 642 / 770, satır "Hesap: 770 · …", defter 770 | plan formu yolu ayrı düzeltilmemiş; Gerçekleştir'de satırı hiç göstermeyen | ayarla plan hesabı aynı (770) — If ayırt eder |
| Ie | notlar 653 / 649 | Masraf / Faiz notunu bayat önbellekten yazan (770 / 642) | — |
| If 653 | "Hesap: 653 · Komisyon Giderleri", defter 653, sonraki yük 653 | Gerçekleştir'de ayardaki varsayılanı gösteren (659); 659'u sabit yazan; plan yükünü göçle değiştiren (sonraki yük ≠ 653) | satır doğru + defter yanlış → defter satırı ayrı denetlenir (sunucu bu turda değişmez) |
| If 642 | "Hesap: 642 · Faiz Gelirleri", defter C 642 | Diğer Gelir'de ayardaki 649'u gösteren; satırı yalnız Diğer Gider'de gösteren | — |
| If Masraf | satır yok | her planda satır gösteren / ayardaki Masraf hesabını plan hesabıymış gibi yazan | — |
| F 659 | "Hesap: 659 · Diğer Olağan Gider ve Zararlar" | kod / ad biçimi yanlış (ör. ad yok, "·" yok) | plan = ayar (659) → yalnız biçimi denetler |
| 210-temel adım 4 | Avans görülürse kırmızı | bütün listelerden seçenek silen geniş süzgeç (Avans kopyasında yeşil kalır) | — |

## 7. Mutant tablosu (istemci; para çekirdeği değil — yine de ders 59 tablosunu sınamak için; betik h1b-betik-mutant-kos.py.txt; dosya her mutanttan sonra geri yazıldı, `git status` temiz)
| Mutant | Değişiklik | Sonuç | Yakalayan |
|---|---|---|---|
| m1-canli-dinleyici-yok | overview.changed dinleyicisi boş | ÖLDÜ (80/82) | Ic: kutu 659, defter 659 |
| m2-satir-ayardan | Gerçekleştir satırı ayardaki varsayılandan | ÖLDÜ (80/82) | If: "Hesap: 659 · …" (beklenen 653), "Hesap: 649 · …" (beklenen 642) |
| m3-her-planda-satir | tür denetimi yok, hesapsız planda ayardaki Masraf hesabı | ÖLDÜ (81/82) | If Masraf: "Hesap: 770 · Genel Yönetim Giderleri" |
| m4-kayitta-bosaltma-yok | saveSettings'te settingsChanged() yok (canlı dinleyici duruyor) | YAŞADI (82/82) | — EŞDEĞERE YAKIN: aynı sekmeye de ~250 ms içinde overview.changed gelir ve önbelleği boşaltır; test formu kayıt yanıtından 400 ms sonra açar. Fark yalnız kayıttan sonraki ilk ~250 ms (canlı bağlantı kopuksa daha uzun). SONRAKİ SÜRÜME (test düzeni; 20.11 kuralı) |
Ortam notu: mutant koşusu başlarken yük 6,76 / 4 çekirdek idi (başka ajanlar); görev kuralı 'tek seferlik bekle' dedi, beklenmeden başlatıldı — sonuçlar geçti / kaldı sayısıdır, süre ölçümü değil; yine de kural sapması olarak yazıldı.

## 8. KOMŞU LİSTESİ (ana oturum koşar — ders 10 / 60)
Komut: `git grep -l -e 'voucher-meta' -e 'v-other' -e 'plan-run' -e 'save-settings' -e 'reset-all' -e 'data-set="gl\.' -e 'hof-bank-voucher' -- test` ve
`git grep -l 'hof-bank.js' -- test`. Sonuç:
- uçtan uca: senaryo-banka-210, senaryo-banka-210b, senaryo-banka-210-temel, senaryo-banka-h1-253, banka-210-daha-fazla-yaris, banka-210-planli-yaris,
  banka-230-hareket-yaris, banka-210-kart-onbellek-yaris, baslarken-244, senaryo-215, senaryo-banka-rapor-243, senaryo-defter-turu-250, senaryo-ebelge-242,
  senaryo-entegrator-240, senaryo-form-izolasyon-243, senaryo-iz32-230, senaryo-kart-faizi-250, ui-ux-217, tarih-elle-tarama-252 (ve run.mjs).
- birim: banka-210-arayuz-hareket, banka-210-arayuz, banka-210-ertelenen, banka-210-fis, banka-210-transfer, banka-210-yetki-matrisi, banka-alt-hesap-aciklama,
  hakem-k7-kmh, liste-kapisi-daha-fazla; test/mutabakat/motor.mjs (mutabakat — ders 60 gereği para çekirdeğine dokunulmasa da listede; bu tur sunucuya / para
  çekirdeğine DOKUNMADI, yalnız istemci formu ve önbellek).
- Bu turda koşulan komşular: senaryo-banka-210-temel (80/80), senaryo-banka-210 (430/430), hof-bank kaynak birimleri (32/32), kaynak tarayıcılar (78/78).

## 9. Ekran görüntüleri (bakıldı)
- ÖNCE: docs/kanit/2026-12-12/h1b/ekran-once/h1b-gerceklestir-masaustu.png, h1b-gerceklestir-390.png (satır yok), h1b-ayardan-sonra-diger-gider.png (Gider Hesabı 659), h1b-ayar-kaydedildi.png.
- SONRA: docs/kanit/2026-12-12/h1b/ekran-sonra/ aynı adlar ("Hesap: 653 · Komisyon Giderleri" özet satırının altında, aynı gri 13 px yazı; 390 px'te satır sarmadan sığıyor;
  Gider Hesabı 770 · Genel Yönetim Giderleri) + g-eski-plan-gerceklestir.png (v2.5.2 verisindeki plan).
- Ders 57 (e2e hesaplanmış stil, If): satır ↔ planın özeti: font "DM Sans …" / 13px / rgb(100, 118, 111) / 400 / 20.15px — AYNI.

## 10. KULLANICIYA SORULMALI
Yok.

## 11. BAŞ MİMAR KARARI GEREKİYOR
Yok. Bilgi (değerlendir): öbür sekme yolu sunucunun herkese giden `overview.changed` olayına dayanıyor (sunucuya dokunmadan). Sekme 60 sn'den uzun gizli kalırsa canlı
bağlantı kapanır; sekmeye dönünce yeniden bağlanır ve kaçırılan olay yeniden gönderilir (gönderilemezse `live:resync` → önbellek yine boşalır). Kullanıcının dönüşten
sonraki ilk ~yüz milisaniye içinde formu açması kuramsal bir pencere — BİLİNEN SINIR olarak yazılması önerilir (form açılışına her seferinde istek eklemek bu pencereyi kapatır
ama her açılışa 1 GET ekler; ders 53 ölçümü gerektirir).

## 12. SONRAKİ SÜRÜME
- Diğer Gelir / Diğer Gider planı yükünde hesap YOKSA (yalnız API ile hesapsız kurulmuş plan; ekran her zaman hesap gönderir) Gerçekleştir satırı görünmez, sunucu
  Gerçekleştir anındaki ayar varsayılanını yazar. Satırda "ayardaki varsayılan" gösterilebilir — görev metni "yükte hesap varsa" dediği için yapılmadı. (Örnek:
  senaryo-banka-210 adım 24d'nin API planı.)
- İki ayrı paragraf `.hof-modal-text` arasındaki boşluk (alt 16 px / üst −4 px) — görünüm ayrıntısı; ekranda düzgün.

## 13. DOĞRULANMADI
- Windows (dosyaya dokunan test yok; CI ana oturumda).
- Gizli sekme > 60 sn senaryosu (yeniden bağlanma + yeniden gönderim) ekrandan denenmedi; kod okuması: hof-live.js `visibilitychange` + `last=` ile yeniden bağlanma.

## 14. DENENMEYEN
- Tam `npm test`, uçtan uca yığını, komşu taramasının tamamı, ikinci TZ'de geniş koşu, hız ölçümü (form açılışına istek eklenmedi; Gerçekleştir'de önbellek boşsa 1 GET),
  kâhin karşılaştırması — görev gereği ana oturumda.
- senaryo-banka-210-temel ve senaryo-banka-210 yalnız TZ=UTC (beklentisi değişen h1-253 iki TZ'de).

## 15. CI listesi
Yeni e2e dosyası açılmadı (yeni adımlar CI listesindeki senaryo-banka-h1-253'te) — 'CI listesine eklenecek' YOK.

## 16. Kılavuz ve sürüm notu önerisi (cümleleri ana oturum yazar)
- Kılavuz (Banka → Planlı İşlemler): "Gerçekleştir penceresinde Diğer Gelir / Diğer Gider planının yazılacağı hesap 'Hesap: 653 · Komisyon Giderleri' gibi görünür.
  Hesap yanlışsa planı Sil ile kaldırıp doğru hesapla yeniden planlayın."
- Sürüm notu (S-MMI-H1 cümlesine ek): "... Banka → Diğer Gider ile girilmiş eski giderler ve **planlı işlemler** Komisyon Giderleri (653) hesabında görünebilir; planlı
  işlemin hesabı Gerçekleştir penceresinde yazar — mali müşavirinizle kontrol edin."

## 17. Commit listesi (t253-d3e..; bu rapor commit'i en sonda)
- 64d523805 2.5.3 H1b: banka ayarı kaydı / sıfırlamasında form önbellekleri boşalır (H1-DK-1); Gerçekleştir'de planın hesabı yazıyla (S-H1DK2-1 = A)
- 02c1c3f0b 2.5.3 H1b: senaryo-banka-h1-253'e ayar ekrandan / yenilemeden (Ia, Ib, Ic iki sekme, Id plan, Ie Gelişmiş notu) ve planın hesabı (If, F) adımları
- d2795cf41 2.5.3 H1b: senaryo-banka-210-temel adım 4'te seçenek silme yalnız hesap kutusunda (H1-DK-3)
- 8d61bc262 2.5.3 H1b: Ic adımında sekme 1'in önbelleği değişiklikten önce 659 ile dolar (eski kodda rastlantıyla geçmesin)
- e4f713030 2.5.3 H1b: rapor taslağı (süren koşu)
- d2ac1d97c Kanıt: 2.5.3 H1b — senaryo-banka-h1-253 yeni kodda iki TZ 82/82, eski kopyada (t253-d3e) 19 beklenen kırmızı; 210-temel 80/80; ekran önce / sonra
- f97d8557e 2.5.3 H1b: ANA YANIT HAZIR
- 26497a5f8 Kanıt: 2.5.3 H1b — 210-temel dişi (Avans kopyası: geniş süzgeç yeşil, dar süzgeç kırmızı); (g) v2.5.2 ekranından kurulan 653'lü aylık plan yeni kodla Gerçekleştir
- 8a5a3a60b 2.5.3 H1b: rapor taslağı (bölümler 1–18)
- ef33f6950 Kanıt: 2.5.3 H1b — mutantlar (3 öldü, 1 eşdeğere yakın yaşadı), senaryo-banka-210 komşu 430/430, kaynak tarayıcılar 78/78; rapor güncel
- (bu rapor commit'i) — yedek dalı ucu raporun son satırında

## 18. Ana oturumun yeniden koşacağı komutlar
```
PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC node test/e2e/senaryo-banka-h1-253.mjs
PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul node test/e2e/senaryo-banka-h1-253.mjs
# eski kod kırmızısı: git worktree add --detach <kopya> t253-d3e && ln -s <node_modules> <kopya>/node_modules
DEPO=<kopya> TZ=UTC node test/e2e/senaryo-banka-h1-253.mjs      # 19 kırmızı (bkz. §4)
TZ=UTC node test/e2e/senaryo-banka-210-temel.mjs
# dişi: kopyada docs/kanit/2026-12-12/h1b/h1b-dis-avans-kopya-farki.diff.txt uygulanır; kopyanın kendi 210-temel'i yeşil, yeni 210-temel kırmızı (Avans)
# (g): docs/kanit/2026-12-12/h1b/h1b-betik-g-eski-veri.mjs.txt (.mjs olarak node_modules bağlı klasöre) — FAZ=1 DEPO=<t253-taban kopyası> VERI=<v>; cp -a <v> <v2>; FAZ=2 DEPO=<yeni> VERI=<v2>
```

Ortam (bitiş 10:5x UTC): yük 6,1 / 4 çekirdek (başka ajanlar), bellek available 14 GB, disk boş 34 GB. Eski kod kopyaları (eski-d3e, eski-taban) `git worktree remove --force` ile kaldırıldı; /root/destek-ortam/h1b/tmp ve (g) veri klasörleri silindi.
