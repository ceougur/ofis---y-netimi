# KİLİT TUR 4b-1 — RAPOR (2.5.2; S-DKK4A-1 = A)

Görev metni: `docs/devir/2.5.2-DEVAM/kilit4b1-istem.txt`. Taban `t252-k4b1-taban` (ff173dc6d). Yedek dalı `claude/ajan-252-kilit4b1`. Tasarım notu ve NASIL BOZULUR listesi: `docs/devir/2.5.2-DEVAM/kilit4b1-tasarim.md` (koddan önce commit edildi, e1662c3ba).

SÜREN KOŞU: yok (bütün koşular bitti ve kanıtları commit edildi).

Kural (S-KLDK-1 = A) DEĞİŞMEDİ. Hangi hedef reddedilir, hangisi kabul edilir, aynı kaldı. Kanıt: tabandaki 46 kırmızının HİÇBİRİ kabul / ret kararından değil. Hepsi ileti, kart, ipucu ya da yapısal adım kaynaklı (§4).

## 1. Değişen davranışlar (önce → sonra; örnek sayılar 2.5.1'in gerçek koduyla üretilmiş veriden)

Fişler:
- F1 = Fiş 2026-000001: 01.01.2026, 22.300,00 TL; düzelttiği gün 31.12.2025.
- F2 = Fiş 2025-000001: 01.11.2025, 1.100,00 TL; düzelttiği gün 31.10.2025.
- Veri: v2.4.9 fikstürü surum-2.4.9-s127 üzerinde, v2.5.1 koduyla API'den girildi.

1. **DÜŞÜK-1 — S6** (iki fiş, kilit 15.10.2025, hedef 30.09.2025)
   - Önce (taban, KİLİT 4a): 409 ve dört adım. Adımlardan biri kilidi İLERİ aldırıyordu ("31.10.2025 yazıp Kilitle"). İleti ayrıca "en erken 31.12.2025 gününe geri alınabilir" diyordu; oysa kilit zaten 15.10.2025'teydi.
   - Sonra: 409 ve üç adım:
     - (1) F1 Ters Kaydet (01.01.2026).
     - (2) F2 Ters Kaydet (01.11.2025).
     - (3) Son Kapalı Gün 30.09.2025 → Kilitle.
   - "En erken" cümlesi yok. Yerine şu cümle var: "Fişler yerinde kalırken kilit şimdiki gününden (15.10.2025) daha geriye alınamaz". `enErken` alanı boş.
   - Üç adım ekrandan yürüdü (e2e). Sonunda program 15.000,00 TL'lik yeni düzeltme fişini önerdi. Fiş kaydedilince 1–5 sınıfı fark boşaldı.
2. **BM-K4A-2 — kart, kilit fişin düzelttiği günden önce**
   - S2 (tek fiş, kilit 30.11.2025):
     - Önce: "kilitli dönemin (31.12.2025 ve öncesi)" ve "en erken 31.12.2025 gününe geri alınabilir" (ileri yön).
     - Sonra: "kilitli dönemin (30.11.2025 ve öncesi)" ve "Fiş yerinde kalırken kilit şimdiki gününden (30.11.2025) daha geriye alınamaz".
   - S6: dönem 15.10.2025, "en erken" yok (madde 1).
3. **DÜŞÜK-2 — Kural Farkı ekranının ipucu, S5** (iki fiş, kilit 31.03.2026)
   - Önce: F2'nin ipucu "31.10.2025 yazıp Kilitle" diyordu. Bu öteki etkin fişi saymıyordu ve PUT 409 dönüyordu, çünkü F1 etkin.
   - Sonra: "Önce daha geç günü düzelten Fiş 2026-000001 ters kaydedilmeli". Adımlar:
     - (1) 31.12.2025 → Kilitle.
     - (2) F1 Ters Kaydet.
     - (3) 31.10.2025 → Kilitle.
     - Sonra bu fiş için Ters Kaydet.
   - Her adım 200 döndü (ekrandan, e2e). F1'in ipucu: "Önce … 31.12.2025 … Kilitle".
   - İpucu artık SUNUCUDAN geliyor. İstemcideki hesap kaldırıldı.
4. **`enErken`, kilit fişlerin en geç düzelttiği günde (L = E)**
   - Önce: iki fiş, kilit 31.12.2025 → `enErken` "2025-12-31", yani kilidin kendisi.
   - Sonra: "" ve "Fişler yerinde kalırken kilit şimdiki gününden (31.12.2025) daha geriye alınamaz".
   - `test/kilit4a-s-kldk-1-252.test.mjs`'in bu beklentisi bu yüzden değişti (§2).
5. **Yanıt alanları (ekleme; eski alanlar aynı)**
   - 409 ret gövdesi: `adimlar` eklendi (yapısal: kilit / ters / hedef).
   - Kural Farkı ön izlemesinin her fişi: `duzelttigiGun` ve `tersKayit` ({ serbest } ya da { serbest: false, neden, adimlar }) eklendi.
   - Metin adımları yapıdan birebir üretiliyor; tabloda her ret için birebir denetlendi.

Tek hesap: `server/routes/ledger.mjs` → `lockGuide(previous)`. Ret iletisi (PUT), kilit kartı (GET) ve ipucu (ön izleme GET) bundan üretiliyor.
- Adım planı: fişler düzelttiği güne göre, en geç olandan başlayarak sıralanır. "Kilitle" adımı yalnız kilit o günün İLERİSİNDEYSE yazılır. Kilit hiçbir adımda ileri aldırılmaz.
- "En erken X" yalnız X < şimdiki kilit olduğunda yazılır.
- Dönem günü = min(düzelttiği gün, kilit).

## 2. Değişen dosyalar

- `server/routes/ledger.mjs`: yalnız Dönem Kilidi bölümü (`lockGuide`, `unlockBlock`, PUT 409 gövdesine `adimlar`) ve Kural Farkı ön izlemesinin fiş başına ipucu (`correctionView`). Öbür bölümlere dokunulmadı.
- `client/assets/hof-kural-farki.js`: ipucu ve düzelttiği gün sunucudan geliyor; istemcideki gün hesabı (dayBefore) kaldırıldı.
- `test/kilit4b1-tablo-252.test.mjs` (yeni): TEK TABLO TESTİ.
- `test/fixtures/kilit4b1-veri251.mjs` (yeni): v2.5.1'in gerçek koduyla durum kurar (ders 23, 17).
- `test/e2e/senaryo-kilit4b1-252.mjs` (yeni): ekran senaryosu. ci.yml'ye EKLENMEDİ, §15'e bakın.
- `test/kilit4a-s-kldk-1-252.test.mjs`: L = E beklentisi (madde 4).
- `test/kilit-mutasyon-251.mjs`:
  - M9 ve R8'in "from" metni yeni yere taşındı. Anlam aynı; ikisi de koşuldu (§7).
  - T1–T9 eklendi.
- Kanıt: `docs/kanit/2026-12-03/kilit4b1-*`.
- Belge: tasarım notu ve bu rapor.
- Dokunulmayan yasak yollar: kural, tek borç sırası, bağ sınırı, düzeltme fişinin yazımı / tutarı / tarihi, Ters Kaydet tarih kuralı, `server/lib/devir/**`, `ledger-opening.mjs`, `integrity.mjs`, göçler, `test/bagimsiz/**`, kılavuz, `.github/**`, `package.json`, `tools/**`.

## 3. TARAMA (komşular; `git grep lockGuide|unlockBlock|enErken|tersKayit|duzelttigiGun|rule-diff-correction-active|ledger.lockedUntil|period.lockedUntil`)

| Komşu | Okuduğu | Sonuç |
|---|---|---|
| `server/lib/devir/preflight.mjs` `reverseFirst` (kural-farki-kilit, kural-farki-alt-defter) | Etkin fişlerin listesi ve kendi adım metni (lockGuide'ı KULLANMIYOR) | **ÇAKIŞIR → D4c TUR 2'YE** (salt okundu, yazılmadı). Bütün etkin fişleri sırasız "önce Ters Kaydet" diye listeliyor. Kilidi fişin düzelttiği güne alma adımı yok. Kilit fişin tarihindeyse ya da ilerisindeyse, ilk adım (Ters Kaydet) kilitli döneme düşer ve reddedilir; devir iletisi çıkışsız olur. Aynı bulgu BM-K4A-1 (1)'de D4c TUR 2'ye yazılmıştı. Bu tur onu tek hesapla çözmenin yolunu açtı (§10). Koşularak yeniden üretilmedi (DOĞRULANMADI, §12). |
| `client/assets/admin.js` 1087 (kart), 1220 (409 sonrası not) | `view.unlock.reason`, `error.message`, `code` | Değişmedi. Metin sunucudan geliyor. e2e'de ekrandan okundu (iki TZ). |
| `client/assets/hof-kural-farki.js` | `duzelttigiGun`, `tersKayit` | Değişti (madde 3). e2e'de ekrandan okundu. |
| `server/app.mjs` 1321–1361 (Şirket Verisini Sıfırla) | Kilit anahtarını siliyor | Kilit yokken `unlockBlock` null döner, ipucu "serbest" çıkar. Tutarlı (kod okuması). |
| Geri Yükle (`/api/admin/backups/restore`, 001 yeniden açılış) | Kart ve ipucu her istekte veri tabanından (önbellek yok) | Sonda iki TZ GEÇTİ: yedek → kilit 31.12.2025 + F1 Ters Kaydet → geri yükle → kart ve ipucu yedekten önceki ile BİREBİR (kilit 31.03.2026, en erken 31.12.2025, iki ipucu). Kanıt: `kilit4b1-sonda/geri-yukle-*.txt`. |
| Mobil özet / Operatör Merkezi | — | Kilit kartını / ipucunu okuyan yok. `mobile-remote.mjs`'deki `lockedUntil` mobil girişin kendi kilidi; ilgisiz. Etkilenmez. |
| Kilit değerini okuyanlar: banka (doubtful, pos, vouchers), obligation-input, integrity-scan-worker, migrations, devir apply / plan-reader | Yalnız kilit günü | Değişmedi (kilit değeri ve yazımı aynı). |
| 409 gövdesine `adimlar` | admin.js yalnız `message` ve `code`'u okuyor | Ekleme; geriye uyumlu. |

## 4. Kırmızı nedeni ve yeşil (test başına, iki TZ)

| Test | Taban (t252-k4b1-taban) | Yeni | Kanıt |
|---|---|---|---|
| `test/kilit4b1-tablo-252.test.mjs` (92 test; 11 durum, 90 hücre) | UTC 46 / 92 kırmızı, İstanbul 46 / 92 kırmızı. Nedenler (UTC sınıflaması): 'en erken' kilitten ileride ya da kilitte (BM-K4A-2) 24; yapısal `adimlar` yok 14; ileri / aynı gün kilit adımı (DÜŞÜK-1; L 15.10.2025 ve 31.10.2025) 4; düzelttiği gün / ipucu sunucudan gelmiyor (DÜŞÜK-2) 4. Kabul / ret kararından kırmızı: 0. | UTC 92 / 92, İstanbul 92 / 92 | `kilit4b1-tablo-{taban-utc,taban-ist,utc,ist}.{json,log}` |
| `test/e2e/senaryo-kilit4b1-252.mjs` | 15 / 43 kırmızı, DEPO = taban kopyası. Öne çıkanlar: ekranda F2'nin ipucu 31.10.2025 ve PUT 409 (DÜŞÜK-2); S6 ileri adım, 'en erken' ve dönem (DÜŞÜK-1 / BM-K4A-2). | 51 / 51 (UTC), 51 / 51 (İstanbul) | `kilit4b1-e2e-{taban,yeni,yeni-ist}.{json,log}`. Taban kaydındaki commit, kanıt aracının ağacı. Koşulan kod DEPO = `/dev/shm/kilit4b1-eski/eski` (t252-k4b1-taban). |
| Komşular, 13 dosya: kilit4a-s-kldk-1-252, kilit-s-kd2-3-251, kilit-bm-t5-3-251, kilit2-ileti-adimlari-251, c6h-kural-farki-fis, c6h-tek-okuma, c6h-alt-hesap-farki, kural-farki-duzeltme-250, kural-farki-yil-250, kural-farki-alarm-250, kural-farki-kapi-disi-250, donmus-defter-kilit-ucu-250, acilis-duzeni-v249-250 | — | UTC 97 / 97, İstanbul 97 / 97 | `kilit4b1-komsu-{utc,ist}.{json,log}` |
| Komşu e2e: senaryo-kilit4a-252, senaryo-kilit-kural-farki-251 | — | 35 / 35 ve 12 / 12 (UTC) | `kilit4b1-e2e-komsu-*.{json,log}` |

## 5. Kabul sayıları

**A — taban kırmızı, yeni yeşil, iki TZ.** Tablo testi:
- Taban: UTC 46 / 92 kırmızı, İstanbul 46 / 92 kırmızı. Nedenler beklenen nedenler (§4).
- Yeni: UTC 92 / 92, İstanbul 92 / 92.

Ekran senaryosu: taban 15 / 43 kırmızı; yeni UTC 51 / 51, İstanbul 51 / 51.

Tablonun kapsamı: 11 durum × hedefler, 90 hücre.
- Tek fiş, dört kilit yeri: 30.11.2025, 31.12.2025, 01.01.2026, 31.03.2026.
- İki fiş, yedi kilit yeri: 15.10.2025 (S6), 31.10.2025, 01.11.2025, 30.11.2025, 31.12.2025, 01.01.2026, 31.03.2026 (S5).
- Hedefler: her fişin düzelttiği gün ± 1, L − 1 ve Kilidi Kaldır.

Her durum ve her hedef için denenenler:
- Kâhin: ret ya da kabul, karar metninden.
- Ret iletisinde kilit adımları kesin geri yönde mi.
- 'En erken' ve dönem günü doğru mu.
- Metin ile yapısal adımlar birebir mi.
- Adımlar API'den yürüyor mu: her adım 200, ters kayıt fişin kendi tarihiyle.
- Defter: fark bir kez sayılıyor mu. Ya fark yoktur, ya program yeni fiş önerir ve fiş yazılınca fark boşalır.
- Kart = Kilidi Kaldır'ın ret iletisi mi.
- İpucu yürüyüşü: ipucunun ilk kilit günü PUT'ta 200 mü.

Tablonun çıktısı `kilit4b1-tablo-utc.log` "TABLO" bölümünde.

**B — S6, KİLİT 4a-öncesi kodla karşılaştırma** (t252-k4a-oncesi = a0f4ce26d; ayrı kopya `git worktree` `/dev/shm/kilit4b1-eski/k4a`; aynı 2.5.1 verisi; UTC; `kilit4b1-sonda/sonda-k4a-oncesi-utc.txt` ↔ `sonda-yeni-utc.txt`). Hedef 30.09.2025:
- 4a-öncesi: 409 ve İKİ adım. (1) "fişleri Ters Kaydet ile geri alın" (sıra ve fiş adı yok). (2) 30.09.2025 → Kilitle. Dönem 15.10.2025; 'en erken' yok.
- Yeni: 409 ve ÜÇ adım. (1) F1 Ters Kaydet. (2) F2 Ters Kaydet. (3) 30.09.2025 → Kilitle. Dönem 15.10.2025; 'en erken' yok. Ek cümle: "daha geriye alınamaz".
- Taban (4a): 409 ve DÖRT adım. Birinde kilit ileri alınıyordu (31.10.2025). 'En erken 31.12.2025' yazıyordu.
- Sonuç aynı. Yeni adımlar ekrandan ve API'den yürüdü: 200'ler, sonunda kilit 30.09.2025, program 15.000,00 TL'lik yeni fişi önerdi, fiş kaydedilince fark boşaldı.
- Yeni ileti 4a-öncesinin "fişleri" demesi yerine sırayı ve fiş adlarını veriyor. Bu sıra S-KLDK-1 = A'nın adım düzeni.
- Yalnız iletiler karşılaştırıldı (görev metni gereği).

**C — mutasyon:** 23 / 23 yakalandı (§6).

**D — komşular:** iki TZ'de 97 / 97 (§4). `kilit4a-s-kldk-1-252` de içinde; değişen tek beklentisi madde 4. Komşu e2e'ler UTC'de 35 / 35 ve 12 / 12.

**E — ekran görüntüleri** okundu (§8). İki sayı, yazılı oldukları ekranla birebir: S5 kartında "en erken 31.12.2025"; S6 ret iletisinde üç adım.

## 6. Mutant tablosu

Düzen: `test/kilit-mutasyon-251.mjs`, kopyası `/dev/shm/kilit4b1-mut` (git worktree, HEAD 872d3902e, node_modules bağlı). Her mutantta tek metin değişikliği yapılır, "from" metni kaynakta tam bir kez bulunur (koşmadan denetim 42 / 42 geçerli), sonra TEK TABLO TESTİ koşulur. TZ=UTC.

Parça 1 — `kilit4b1-mutasyon-p1` (T1–T9, 680 sn): 9 / 9 YAKALANDI.

| Mutant | Kırmızı test (tablo, 92 içinde) |
|---|---|
| T1 kilit adımı koşulsuz (bugünkü hata, DÜŞÜK-1) | 27 |
| T2 kilit grubun gününe taşınır (ileri adım) | 4 |
| T3 'en erken' X ≥ L'de de yazılır (BM-K4A-2) | 28 |
| T4 ipucu öteki etkin fişi saymaz (DÜŞÜK-2) | 10 |
| T5 fiş sırası tersine | 10 |
| T6 sınır: kilit adımı `>` yerine `≥` | 11 |
| T7 sınır: 'en erken' `<` yerine `≤` | 9 |
| T8 sınır: Ters Kaydet serbestliği `>` yerine `≥` | 3 |
| T9 dönem günü her zaman düzelttiği gün (BM-K4A-2) | 19 |

Parça 2 — `kilit4b1-mutasyon-p2` (45 sn): 14 / 14 YAKALANDI. Kapsam: taşınan M9 ve R8 (anlamları aynı, "from" metinleri yeni yerde) ile KİLİT 4a'nın öbür mutantları, her biri kendi testleriyle.

| Mutant | Kırmızı test |
|---|---|
| M7 | 2 |
| M8 | 1 |
| M9 (taşındı) | 1 |
| N7 | 1 |
| M11 | 1 |
| R1 | 2 |
| R2 | 3 |
| R3 | 2 |
| R4 | 2 |
| R5 | 1 |
| R6 | 1 |
| R7 | 2 |
| R8 (taşındı) | 2 |
| R9 | 3 |

Toplam 23 / 23 yakalandı. Yaşayan mutant yok.

## 7. Hız

Düzen:
- `flock -x olcum.lock`, ABBA sırası (eski, yeni, yeni, eski). Her koşu kendi TAZE kopyasında (`/dev/shm/kilit4b1-olc/kopya`).
- Her koşu 7 ölçülen tur, önce bir ılıtma turu. Değer: medyan (ms).
- Eski = t252-k4b1-taban (ayrı worktree). Yeni = 21999dd05 (kod cf18bbe03 ile aynı).
- Kanıt: `kilit4b1-hiz/hiz-1.txt` ve betikleri.
- Yük: ilk koşuda başta 2,09, o koşu GEÇERSİZ sayıldı. Öbür bütün koşular 1,39–1,86.

| Veri | İstek | Eski (iki koşu) | Yeni (iki koşu) |
|---|---|---|---|
| temiz-100k (102.295 cari satırı, 34.026 fatura; kilit yok, etkin fiş yok) | kilit kartı GET | 2,9 (ilk koşu 1,8 GEÇERSİZ) | 2,1 / 3,1 |
|  | Kural Farkı ön izleme GET | 2,7 (ilk koşu 1,8 GEÇERSİZ) | 1,7 / 2,7 |
| bir etkin fiş, kilit 31.03.2026 | kilit kartı GET | 2,2 / 2,7 | 2,3 / 2,9 |
|  | ön izleme GET | 4,8 / 6,1 | 5,0 / 5,5 |
|  | PUT Kilidi Kaldır (409) | 2,4 / 3,1 | 2,9 / 2,4 |
| iki etkin fiş, kilit 31.03.2026 | kilit kartı GET | 3,0 / 3,1 | 2,3 / 2,5 |
|  | ön izleme GET | 5,3 / 6,5 | 5,3 / 8,0 |
|  | PUT Kilidi Kaldır (409) | 2,8 / 3,5 | 2,8 / 3,2 |

Değerlendirme:
- Farklar ms'nin altında ya da en çok 1,5 ms.
- Koşular arası oynama farkla aynı büyüklükte. Örnek: eski ön izleme 5,3 ↔ 6,5. Kötüleşen yol görülmedi.
- Olay döngüsü en çok değerleri ham çıktıda.

**ÖLÇÜLMEDİ — 100 bin satırlık veride bir / iki etkin fişli durum.**
- Neden: temiz-100k'da Kural Değişikliği Farkı yok, bu yüzden program düzeltme fişi yazdırmıyor. Fiş satırını elle eklemek programın ürettiği veri olmaz.
- Fişli yollar bunun yerine 2.5.1'in gerçek koduyla üretilmiş küçük veride ölçüldü (yukarıdaki tablo).
- Değişen kod hacme bağlı değil (kod okuması): fişli yolda eklenen iş, etkin fiş sayısı kadar bellek içi gruplamadır. Tek ek veri tabanı okuması ön izlemededir: `lockGuide` `postedRuleDiffCorrections`'ı ikinci kez çağırır. Bu, düzeltme fişlerini ve satırlarını okur (üstte tür süzgeçli `LIMIT 1` ön denetimi var). 100 bin veride kilit yokken ön izleme yeni kodda da 1,7–2,7 ms.
- Ana oturum gerekirse kendi kural farklı büyük verisinde ölçer.

## 8. Ekran görüntüleri

`docs/kanit/2026-12-03/kilit4b1-ekran/` (yeni kod, okundu):
- 01-s5-kart-en-erken-31-12-2025
- 02-s5-kural-farki-ipucu-iki-fis
- 03-s5-adim1-kilit-ipucu-gunu
- 04-s5-adim2-f1-ters-f2-ipucu
- 05-s6-kart-donem-simdiki-kilit
- 06-s6-ret-30-09-2025-ileti
- 07-s6-adimlar-sonra-yeni-fis-onerisi

`kilit4b1-ekran-taban/` aynı senaryonun taban kodundaki ekranları (04 / 05 hata anı).

Yeni koddaki 06 yeniden açılıp okundu. Kartta, altındaki 409 notunda ve bildirimde üç adım var: F1 Ters Kaydet (01.01.2026), F2 Ters Kaydet (01.11.2025), 30.09.2025 Kilitle. Ayrıca "Fişler yerinde kalırken kilit şimdiki gününden (15.10.2025) daha geriye alınamaz" cümlesi var; 'en erken' yok.

Ders 57: pasif ve etkin Ters Kaydet düğmesinin hesaplanmış stili e2e'de karşılaştırıldı. 409 notunun stili kilit notununkiyle aynı (e2e denetimi).

## 9. KULLANICIYA SORULMALI

Yok. Kural değişmedi. Karar okumasının (a)–(d) dışına çıkan bir ayrışma görülmedi.

## 10. BAŞ MİMAR KARARI GEREKİYOR

1. **Devir ön denetimi aynı tek hesabı nasıl kullanacak** (D4c TUR 2 için; §3'teki ÇAKIŞIR satırı).
   - `lockGuide` bugün `server/routes/ledger.mjs`'in rota kapanışı içinde. Görev metni yalnız o dosyanın Dönem Kilidi bölümüne yazma izni verdiği için yeni lib dosyası açılmadı.
   - Devir ön denetimi (`server/lib/devir/preflight.mjs` `reverseFirst`) aynı planı kullanmalı: hedef = devrin indireceği gün; kilit adımı yalnız gerekirse; fiş sırası en geç düzelttiği günden.
   - ÖNERİ: D4c TUR 2'de plan / metin üretimi saf bir yardımcıya taşınsın (ör. `server/lib/kilit-rehberi.mjs`: girdi kilit, hedef, etkin fişler → `adimlar` + metin). Hem `routes/ledger.mjs` hem `preflight.mjs` onu çağırsın. Tek tablo testi o yardımcıyı da kapsasın. Mutantların "from" metinleri yeni yere taşınır.
   - Seçenek B: devir kendi kopyasını yazsın. Önerilmez, çünkü iki hesap yeniden ayrışır.

## 11. SONRAKİ SÜRÜME (20.11 kuralı: programı / kullanıcıyı etkilemeyen)

1. Ön izleme GET'te `postedRuleDiffCorrections` iki kez okunuyor (`correctionView` + `lockGuide`). `posted` parametre olarak geçirilebilir. Ölçümde fark yok (§7); yalnız iç düzen.
2. Tablo testi her durum için 2.5.1'i ayrı süreçte kuruyor (~55–75 sn). Durum kopyası önbelleğe alınırsa kısalır.
3. `metinKilitleriGeri` adım günlerini metinden okuyor (metin ↔ yapı birebirliği ayrıca denetleniyor). Yalnız yapıdan denetim yeterli olabilir.
4. Kanıt aracı, DEPO ile başka kodu koşan e2e'de kendi ağacının commit'ini yazıyor (`kilit4b1-e2e-taban.json`: cf18bbe). Koşulan kodun commit'i kayda girmiyor.

## 12. DOĞRULANMADI

- Devir ön denetiminin çıkışsız iletisi (§3) koşularak yeniden üretilmedi. Yalnız kod okuması; aynı bulgu BM-K4A-1 (1)'de var.
- Şirket Verisini Sıfırla sonrası kart: yalnız kod okuması (kilit anahtarı siliniyor → `unlockBlock` null).
- İki kullanıcının aynı anda ipucunu izlemesi (biri F1'i ters kaydederken öbürü F2'nin eski ipucuyla kilitler): kod okumasına göre PUT her istekte yeniden hesaplar, eskimiş ipucu en çok 409 alır. Koşulmadı.

## 13. DENENMEYEN

- Windows (CI'de görülür).
- Tam `npm test`: ana oturum koşar.
- CI'deki e2e listesi: senaryo ci.yml'ye eklenmedi.
- 100 bin veride fişli hız (§7 ÖLÇÜLMEDİ).
- Mutasyon yalnız UTC'de.
- Komşu e2e'ler (senaryo-kilit4a-252: 35 / 35; senaryo-kilit-kural-farki-251: 12 / 12) yalnız UTC'de, birer kez koşuldu (`kilit4b1-e2e-komsu-*`). İstanbul'da koşulmadılar.
- Uygulanan dersler: 2, 3, 5 (kâhin karar metninden), 6, 7, 10, 13, 17, 23, 25, 30, 36, 38, 39, 44, 51, 52, 54, 55, 56, 57.

## 14. BİLİNEN SINIRLAR

- Kart ve ipucu metni uzun (iki fişte beş adım). Metin S-KLDK-1 = A'nın adım düzenini birebir taşıyor; kısaltma bu turun kapsamı dışında.
- Tarih kutusu tarayıcı yereline göre görünüyor (e2e'de 09/30/2025). Önceden de böyleydi; bu turda değişmedi.

## 15. CI listesine eklenecek

- `test/e2e/senaryo-kilit4b1-252.mjs`: ci.yml'nin uçtan uca listesine, ana oturum birleşimde ekler.
- `test/kilit4b1-tablo-252.test.mjs` normal `npm test` kümesinde. v2.5.1 etiketini ister. CI etiketleri çekiyor; etiket yoksa test atlanır ve kapı "atlanan yok" diye kırmızı verir.

## 16. Kılavuz için kısa metin önerisi (kılavuza dokunulmadı)

> **Düzeltme fişi varken dönem kilidini geri almak.** Kural Farkı Düzeltme Fişi yazılmışsa kilit, fişin düzelttiği güne kadar geri alınabilir. Daha geriye almak için Dönem Kilidi kartındaki adımları sırayla uygulayın: gerekiyorsa kilidi fişin düzelttiği güne alın, fişi Ters Kaydet ile geri alın, sonra kilidi istediğiniz güne alın. İki fiş varsa önce daha geç günü düzelten fiş ters kaydedilir. Ters Kaydet düğmesi pasifse altındaki yazı ne yapılacağını söyler. O dönemde fark hâlâ varsa program yeni düzeltme fişini önerir.

## 17. Commit'ler ve ana oturumun yeniden koşu komutları

Commit'ler (taban ff173dc6d'den sonra; hepsi yedek dalında):
- e1662c3ba tasarım notu
- 79b381d33 kanıt: taban sondası
- cf18bbe03 kod: tek hesap, istemci ipucu, tablo testi, mutantlar
- d04037dac ekran senaryosu
- a6595904a kanıt: tablo, e2e, ekranlar
- 872d3902e kanıt: komşular UTC, S6 / S5 / S2 sondası
- f8cc45877 kanıt: komşular İstanbul, Geri Yükle sondası
- 2b2f28ec1 kanıt: e2e İstanbul
- e124b81ec rapor taslağı
- e53ddc44b kanıt: mutasyon p1
- b58a6aaa2 rapor
- 21999dd05 kanıt: mutasyon p2
- 03465452a kanıt: hız
- ve bu raporun son commit'i

Dal ucu: raporun sonundaki `git ls-remote` satırı.

Yeniden koşu (dal ucunun kopyasında; her biri `flock -s` altında, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, iki TZ için `TZ=UTC` / `TZ=Europe/Istanbul`):
- Tablo: `node tools/kanit.mjs kos kilit4b1-tablo -- node --test --test-concurrency=1 test/kilit4b1-tablo-252.test.mjs`. Beklenen 92 / 92; tabanda 46 kırmızı.
- Komşular: `node --test --test-concurrency=2 test/kilit4a-s-kldk-1-252.test.mjs test/kilit-s-kd2-3-251.test.mjs test/kilit-bm-t5-3-251.test.mjs test/kilit2-ileti-adimlari-251.test.mjs test/c6h-kural-farki-fis.test.mjs test/c6h-tek-okuma.test.mjs test/c6h-alt-hesap-farki.test.mjs test/kural-farki-duzeltme-250.test.mjs test/kural-farki-yil-250.test.mjs test/kural-farki-alarm-250.test.mjs test/kural-farki-kapi-disi-250.test.mjs test/donmus-defter-kilit-ucu-250.test.mjs test/acilis-duzeni-v249-250.test.mjs`. Beklenen 97 / 97.
- Ekran: `PLAYWRIGHT_BROWSERS_PATH=<pw-1194> node test/e2e/senaryo-kilit4b1-252.mjs`. Beklenen 51 / 51. Taban için `DEPO=<taban kopyası>`: 15 kırmızı.
- KİLİT 4a e2e komşuları: `node test/e2e/senaryo-kilit4a-252.mjs` (35 / 35) ve `node test/e2e/senaryo-kilit-kural-farki-251.mjs` (12 / 12).
- Mutasyon: `node test/kilit-mutasyon-251.mjs --kopya <git worktree kopyası, node_modules bağlı> --secim T1,T2,T3,T4,T5,T6,T7,T8,T9` (~11 dk; 9 / 9) ve `--secim M7,M8,M9,M11,N7,R1,R2,R3,R4,R5,R6,R7,R8,R9` (~1 dk; 14 / 14). Kopya git worktree olmalı: tablo testi v2.5.1 etiketini git'ten okur, `git archive` kopyasında test atlanır.
- Hız: `flock -x olcum.lock bash docs/kanit/2026-12-03/kilit4b1-hiz/olc-k4b1.sh.txt <eski kök> <yeni kök> <çıktı>`. Betik `olc-k4b1.mjs`'i not defterinden okur; yol satırını kendi kopyana çevir. Fişli veri `olc-veri.mjs.txt` ile üretilir (`test/fixtures/`'e kopyalanıp koşulur).

Dal ucu (rapor commit 0e36e27b0 gönderildikten sonra, `git ls-remote origin claude/ajan-252-kilit4b1`): `0e36e27b010e352d07b7f003cccebed1b87ef312`. Bu satırı ekleyen commit dalın son ucu; güncel uç için komut yeniden okunur. Geçici kopyalar silindi: /dev/shm/kilit4b1-mut, /dev/shm/kilit4b1-eski/{eski,k4a} (git worktree remove) ve /dev/shm/kilit4b1-olc. 2.5.1 kod önbelleği /tmp/destekofis-surum-kodu test önbelleği olduğu için bırakıldı.
