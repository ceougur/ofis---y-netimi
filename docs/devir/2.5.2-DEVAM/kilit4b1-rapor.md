# KİLİT TUR 4b-1 — RAPOR (2.5.2; S-DKK4A-1 = A)

Görev metni: `docs/devir/2.5.2-DEVAM/kilit4b1-istem.txt`. Taban `t252-k4b1-taban` (ff173dc6d). Yedek dalı `claude/ajan-252-kilit4b1`. Tasarım notu ve NASIL BOZULUR listesi: `docs/devir/2.5.2-DEVAM/kilit4b1-tasarim.md` (koddan önce commit edildi, e1662c3ba).

SÜREN KOŞU: mutasyon parça 1 (T1–T9) not defterinde sürüyor; parça 2 (taşınan / komşu mutantlar) ve hız ölçümü sırada. Bu satır, bitince silinir.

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

## 5. Kabul sayıları

(sürüyor; bitince yazılır)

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

Parça 2 — taşınan M9 / R8 ve KİLİT 4a'nın öbür mutantları (M7, M8, M11, N7, R1–R9; her biri kendi testleriyle): SÜRÜYOR.

## 7. Hız

(sürüyor)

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
