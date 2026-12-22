# H1 — Banka 'Diğer İşlem' hesap kutusu (H-1) + F-7 ipucu — RAPOR (ajan h1)

ANA YANIT HAZIR: 725eed802 (07:05 UTC) — düzeltme 3ac9059bc + senaryo 8afe4989f + kanıt 725eed802; yedek dalı claude/ajan-253-h1.

SÜREN KOŞU: yok (bütün koşular bitti; sonuçlar aşağıda).

Taban: t253-d3c (1a078e9a9, `git log --oneline -1` ile doğrulandı). Ortam: yük 1,6–4,8 / 4 çekirdek (koşular yuk-kilit.sh ile), bellek grubunda boş ~13 GB, disk boş 24–25 GB.

## 1. Değişen gözlenebilir davranış (önce → sonra; sayılar veri tabanından — bank_lines gelir / gider satırı — ve kayıt isteğinin gövdesinden)
- Banka → Hareketler → + Diğer İşlem, İşlem Türü Diğer Gelir → Diğer Gider (klavye ya da fare), Tutar 1.101 → Kaydet:
  ÖNCE B 653 Komisyon Giderleri 1.101 (gövde gl=653) → SONRA B 659 Diğer Olağan Gider ve Zararlar 1.101 (gövde gl=659).
- Diğer Gider → Diğer Gelir, 2.201: ÖNCE A 642 (gövde gl=642) → SONRA A 649.
- Planlı İşlem formu Diğer Gelir → Diğer Gider → Planla → Gerçekleştir, 5.501: ÖNCE plan 653 kaydı, Gerçekleştir B 653 → SONRA plan 659, B 659.
- İşlemi Düzelt (eski 653 Diğer Gider kaydı; tutar 6.601 → 6.602): ÖNCE form 659 ile açılıyor, yeni kayıt 659 (kaydın hesabı SESSİZCE değişiyordu)
  → SONRA 653 açılır, yeni kayıt B 653 6.602. Eski 646 Diğer Gelir kaydı (6.701 → 6.702): ÖNCE 649 → SONRA 646.
- Banka Ayarları → Hesap Eşlemeleri'nde Diğer Gider 770 / Diğer Gelir 642 iken: Gelir → Gider 7.701: ÖNCE 653 → SONRA 770 (ayardaki);
  Gider → Gelir 7.702: ÖNCE 642 → SONRA 642 (aynı; ilk seçenek rastlantıyla ayarla çakışıyor — ders 59 tablosu).
- Gider / Gelir Hesabı kutusu kapalı 'Gelişmiş Seçenekler'den formun ana alanlarına (Tutar'dan sonra; masaüstünde Açıklama ile aynı satır) taşındı;
  Diğer Gider'de altında ipucu "Kira, elektrik gibi genel giderlerde 770 seçin"; Diğer Gelir'de ipucu yok; Kart Borcu Ödemesi / Kredi Kullanımı /
  Kredi Geri Ödemesi / Banka Masrafı'nda kutu yok. 'Gelişmiş Seçenekler' bölmesi DOLU kalıyor (türün hesap notu, ör. Diğer Gelir / Gider'de
  "Gelir ve gider hesabı yalnız Banka Ayarları'ndaki izinli hesaplardan seçilir.") → olduğu gibi bırakıldı.
- Sunucu, hesap listeleri, Banka Ayarları, eski kayıtlar DEĞİŞMEDİ (göç yok).

## 2. Değişen dosyalar
- `client/assets/hof-bank.js` (+18 / −5): `GL_HINT` sabiti; `gl` alanı `fields` listesine (Tutar'dan sonra, ipucu `help` ile); Gelişmiş bölmesinde
  yalnız not kaldı; `wireVoucher` `initialGl` alır; tür değişince `wanted` = ilk kurulumda kaydın kendi hesabı (listedeyse), değilse YENİ türün
  `meta.defaults` varsayılanı; ipucu yalnız `other_out`'ta görünür.
- `test/e2e/senaryo-banka-h1-253.mjs` (YENİ, 47 denetim).
- `test/e2e/senaryo-banka-210.mjs` (23b: Gelişmiş açılmadan kutunun görünürlüğü denetlenir; başlık / yorum).
- `test/e2e/senaryo-banka-210-temel.mjs` (adım 4: form metninde açılır listenin SEÇİLMEMİŞ seçenekleri sayılmaz — bkz. §9).
- Kanıt: `docs/kanit/2026-12-12/h1-*` (json + log + ekran + mutant betiği).

## 3. Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1 Tür değişince hesap | tür değişince YENİ türün ayardaki varsayılanı; aynı tür içinde elle seçim korunur | h1-253 A, B, C, D, E, F | YAPILDI |
| 1 Açılış yolları | '+ Diğer İşlem' (v-other), '+ Planlı İşlem' (plan-new), Düzelt (ev-correct); kart / kredi düğmeleri (v-card, v-loan) aynı işlevden | A–G (v-card / v-loan ekrandan denenmedi — DENENMEYEN) | YAPILDI |
| 2 Düzelt kendi hesabı | ilk kurulumda `form0.gl` (listedeyse) korunur | G (653 ve 646) | YAPILDI (eski kodda Düzelt hesabı sessizce varsayılana döndürüyordu — §8) |
| 2 Plan Gerçekleştir | sunucu planın kayıtlı hesabını yazar (Gerçekleştir formunda hesap alanı yok); planın hesabı artık doğru | F | YAPILDI |
| 3 Görünürlük + ipucu | kutu ana alanlarda; ipucu AYNEN, yalnız Diğer Gider; adlar 'Gelir Hesabı' / 'Gider Hesabı' | H (hesaplanmış stil + kapalı details denetimi), ders 57 | YAPILDI |
| 4 Kasa komşu | Kasa '− Ödeme' / '+ Tahsilat' formunda hesap kutusu ve tür seçicisi YOK (alanlar: amount, date, description, methodLabel) → hata yolu yok; kod: `client/assets/hof-workspace.js` 503–512 (alanlar sabit; gider hesabı istemciden seçilmiyor) | K | YOK (gerekçeli) |

## 4. Eski kod kırmızısı ve yeni kod yeşili
- Eski kod (t253-d3c, AYRI kopya `git worktree add --detach`; yalnız yeni senaryo dosyası kopyalandı), TZ=Europe/Istanbul: `h1-eski-kirmizi` BAŞARISIZ
  27/47, 20 kırmızı — BEKLENEN NEDENLE (iletiler okundu): A klavye / fare "hesap kutusu 659 (653)", defterde "expense 653 D 1101.00 · gövde gl=653";
  B "649 (642)", defterde income 642; F "plan: Gelir → Gider 659 (653)", plan kaydı 653, Gerçekleştir 653; G "Düzelt kaydın kendi hesabıyla açılır: 659
  (beklenen 653)", yeni kayıt 659; 646 → 649; E "ayardaki 770 (653)", defterde 653; H kutu ve ipucu görünmüyor (kapalı bölme).
- Yeni kod: `h1-yeni-utc` GEÇTİ 47/47 (TZ=UTC), `h1-yeni-istanbul` GEÇTİ 47/47 (TZ=Europe/Istanbul).
- Etkilenen mevcut e2e: `h1-banka-210` GEÇTİ 430/430; `h1-banka-210-temel` GEÇTİ 80/80 (değişiklikten önce 79/80: "Diğer İşlem formunda Kambiyo … yok: Kambiyo" — nedeni §9).
- Kaynak tarayıcılar (ders 58): `h1-kaynak-tarayicilar` GEÇTİ 78/78 (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci).

## 5. Kabul (kâhin = kural metni: K-12, F-7 = A, ayardaki varsayılan) — sayılar
| | Senaryo | Beklenen (kuraldan) | Yeni kod (DB · gövde) | Eski kod |
|---|---|---|---|---|
| a | Diğer Gelir → Diğer Gider (klavye) 1.101 | B 659 | 659 D 1.101,00 · gl=659 | 653 |
| a | aynı, fare (seçim + change) 1.102 | B 659 | 659 D 1.102,00 · gl=659 | 653 |
| b | Gider → Gelir 2.201 | A 649 | 649 C 2.201,00 · gl=649 | 642 |
| c | Gider (elle 770) → Kart Borcu Ödemesi → Gider 3.301 | B 659 | 659 · gl=659 | 659 (ayırt edemez) |
| c | Gelir → Kredi Kullanımı → Gider 3.302 | B 659 | 659 · gl=659 | 659 (ayırt edemez) |
| d | Diğer Gider elle 770, sonra Tutar / Referans değişir, 4.401 | B 770 | 770 · gl=770 | 770 |
| e | ayar Diğer Gider 770: Gelir → Gider 7.701 | B 770 | 770 · gl=770 | 653 |
| e | ayar Diğer Gelir 642: Gider → Gelir 7.702 | A 642 | 642 · gl=642 | 642 (ilk seçenekle çakışır) |
| f | Planlı İşlem Gelir → Gider → Planla → Gerçekleştir 5.501 | plan 659, B 659 | plan gl 659 · gövde gl=659; Gerçekleştir B 659 | 653 / 653 |
| g | eski 653 kaydı Düzelt (6.601 → 6.602) | açılış 653, B 653 | açılış 653; yeni kayıt 653 D 6.602 · gl=653 | 659 / 659 |
| g | eski 646 Diğer Gelir Düzelt (6.701 → 6.702) | açılış 646, A 646 | 646 C 6.702 · gl=646 | 649 / 649 |
| h | Gelişmiş KAPALIYKEN kutu görünür; ipucu yalnız Diğer Gider; öteki türlerde kutu yok | evet | evet (hesaplanmış stil) | kutu ve ipucu görünmez |

## 6. DERS 59 TABLOSU
| Test | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği / neden |
|---|---|---|---|
| A klavye / fare | 659 | ilk seçenek (653); önceki türün değeri (649 → listede yok → 653); yalnız klavye ya da yalnız fare yolunu düzelten kod (iki ayrı satır) | — |
| B | 649 | ilk seçenek (642); önceki türün değeri | — |
| C (kart / kredi ara türü) | 659 | türler arası son seçimi hatırlayan kod (770) | eski kod (ara türde liste boşalıp değer silindiği için 659'a rastlantıyla döner) — A/B/E/F/G ayırt eder |
| D | 770 | her eşitlemede varsayılana döndüren kod (mutant m5: 659) | eski kod da geçer (beklenen: elle seçim zaten korunuyordu) |
| E Gider yönü | 770 | sabit 659 yazan kod (mutant m3: 659); ilk seçenek (653) | — |
| E Gelir yönü | 642 | sabit 649 (m3) | ilk seçenek (642) ile çakışır → Gider yönü ayırt eder |
| F | 659 | plan yolunu ayrı bırakan kod; ilk seçenek | — |
| G | 653 / 646 | Düzelt'te varsayılana dönen kod (m1, eski kod: 659 / 649) | — |
| H ipucu | yalnız Diğer Gider | her türde ipucu gösteren kod (m4) | — |
| Ders 57 | aynı stil | farklı yazı / yükseklik / çerçeve | eski kodda kutu görünmediği için geçer (görünürlük H satırında kırmızı) |

## 7. Mutant tablosu (yeni senaryo, TZ=Europe/Istanbul; betik `docs/kanit/2026-12-12/h1-mutant-betik.sh`)
| Mutant | Değişiklik | Sonuç | Yakalayan denetim |
|---|---|---|---|
| m1 | Düzelt'te de varsayılan (`wanted = fallback`) | KIRMIZI 43/47 | G: 659 / 649 |
| m2 | önceki türün değeri (`gl.value \|\| fallback`) | KIRMIZI | A, F, G |
| m3 | sabit 649 / 659 (ayar okunmuyor) | KIRMIZI 42/47 | E: 649 / 659 |
| m4 | ipucu her türde | KIRMIZI 46/47 | H: Diğer Gelir'de ipucu |
| m5 | her eşitlemede liste yeniden (varsayılana dönme) | KIRMIZI 43/47 | D: 659; G |
5 / 5 yakalandı.

## 8. Komşu listesi (ana oturum koşacak — ders 10; tarama: `git grep -l -e "hof-bank-voucher" -e "v-other" -e "plan-new" -e "ev-correct" -e "data-adv" -- test` ve `git grep -l -e "wireVoucher\|voucherForm" -- client test`)
- test/e2e/senaryo-banka-210.mjs (koşuldu 430/430), test/e2e/senaryo-banka-210-temel.mjs (koşuldu 80/80), test/e2e/senaryo-banka-h1-253.mjs (yeni)
- test/e2e/senaryo-banka-210b.mjs, test/e2e/banka-210-planli-yaris.mjs, test/e2e/banka-210-daha-fazla-yaris.mjs, test/e2e/banka-230-hareket-yaris.mjs,
  test/e2e/senaryo-banka-rapor-243.mjs, test/e2e/senaryo-kart-faizi-250.mjs, test/e2e/ui-ux-217.mjs, test/e2e/senaryo-form-izolasyon-243.mjs (KOŞULMADI — ana oturum)
- Kaynak tarayıcılar (ders 58): koşuldu 78/78. Para çekirdeği / mutabakat (ders 60): sunucuya dokunulmadı; istemci formu deftere giden hesabı değiştirdiği
  için mutabakat testleri komşu sayılabilir — ana oturumun kararı.

## 9. BAŞ MİMAR KARARI GEREKİYOR
- STANDART (temel) SÜRÜMDE KAMBİYO SEÇENEKLERİ: Gelir Hesabı listesinde '646 · Kambiyo Kârları', Gider Hesabı listesinde '656 · Kambiyo Zararları' vardır
  (plan §3.11 beyaz listesi; liste DEĞİŞMEDİ). Kutu artık ana alanda olduğundan açılır listede görünür (önceden kapalı Gelişmiş'te, yine seçilebilirdi).
  `senaryo-banka-210-temel` adım 4 bu yüzden kırmızıydı ("Kambiyo"). Testi, AYNI testin Ayarlar adımındaki yazılı kuralla (açılır listenin seçenekleri
  hariç — "Banka Fişi'nin karşı hesabıdır, döviz modülü değildir") uyumlu güncelledim: seçilmemiş seçenekler sayılmaz, seçili değer ve öbür görünen metin
  sayılır. ÖNERİ: böyle kalsın (hesap listeleri bu paketin YAPILMAZ'ı; Ayarlar ekranı aynı listeyi gösteriyor). Alternatif: Standart'ta 646 / 656'yı
  formdan gizlemek (hesap listesi değişikliği — ayrı karar).

## 10. KULLANICIYA SORULMALI
- S-MMI-H1'E EK BİLGİ (ana oturum soruya ekler mi karar verir; ders 43 — geçmiş defter kaydı; KODLANMADI): eski kodda 'İşlemi Düzelt' Diğer Gelir /
  Diğer Gider kaydını KENDİ hesabıyla değil varsayılanla açıyordu (653 → 659, 646 → 649; ekrandan yeniden üretildi, `h1-eski-kirmizi` G satırları).
  Yani 2.5.2'ye kadar Düzelt'le düzeltilmiş eski kayıtların hesabı kullanıcının fark etmeden varsayılana dönmüş olabilir. Düzeltme yeni Düzelt'ler
  içindir; eski kayıtlar değişmez (göç yok). Öneri S-MMI-H1 A'nın sürüm notu cümlesine eklenebilir ("… Düzelt ile düzeltilmiş eski kayıtların hesabını
  kontrol edin").

## 11. SONRAKİ SÜRÜME
- Hesap Detayı'ndaki kart / kredi düğmeleriyle (v-card, v-loan — türü verili açılış) formun ekrandan ayrıca denenmesi (aynı işlev; tür geçişi C ile kapsanıyor).
- Düzelt'te kaydın hesabı izinli listede DEĞİLSE (yalnız Elle Banka Fişi gibi istisnai yoldan oluşmuş kayıt olabilir) form türün varsayılanıyla açılır —
  §12 DOĞRULANMADI; böyle bir kaydın ekrandan Düzelt'i denenmedi.

## 12. DOĞRULANMADI
- Elle Banka Fişi (Banka Ayarları → Elle Banka Fişi; Pro / gelişmiş) ile yazılmış, izinli listede olmayan hesaplı Diğer Gelir / Gider kaydının Düzelt'i
  (öyle bir kaydın olup olamayacağı koddan doğrulanmadı).

## 13. DENENMEYEN
- Komşu e2e'lerin §8'deki KOŞULMADI satırları (ana oturumun yığını); Windows (CI); tam `npm test`; mutabakat / kâhin; hız ölçümü.
- Hesap Detayı'ndan v-card / v-loan açılışı (madde 1'in 'formu türü verili açan öteki yollar'ı — kod yolu aynı, ekrandan denenmedi).
- Gerçek kullanıcı hızında Tab ile gezinti (klavyeyle tür değişikliği ok tuşlarıyla denendi; Tab sırası denetlenmedi).

## 14. CI listesine eklenecek
- `test/e2e/senaryo-banka-h1-253.mjs` (ci.yml e2e listesi + package.json betiği `test:senaryo-banka-h1-253` — ikisi de bu ajana YASAK; ana oturum ekler).
  `test/ci-kapi-listesi.test.mjs` bu dosya listede yokken GEÇTİ (kırmızı olmadı).

## 15. Kılavuz metni önerisi (kılavuza dokunulmadı)
"Banka → Hareketler → + Diğer İşlem: İşlem Türü'nü seçin; Gelir Hesabı / Gider Hesabı kutusu türün varsayılanıyla (Diğer Gelir 649, Diğer Gider 659 —
Banka Ayarları → Hesap Eşlemeleri'nden değiştirilebilir) dolu gelir. Kira, elektrik gibi genel giderlerde Gider Hesabı'nda 770 Genel Yönetim Giderleri'ni seçin."

## 16. Ekran görüntüleri (bakıldı)
- ÖNCE (t253-d3c): `docs/kanit/2026-12-12/h1-ekran/once/diger-gider-masaustu.png` (önizlemede "Hesap 653 · Komisyon Giderleri", kutu yok),
  `once/diger-gelir-masaustu.png`, `once/diger-gider-390.png`, `once/kasa-odeme.png`.
- SONRA: `docs/kanit/2026-12-12/h1-ekran/sonra/diger-gider-masaustu.png` (Gider Hesabı 659 + ipucu, Açıklama ile aynı satır), `sonra/diger-gelir-masaustu.png`
  (Gelir Hesabı 649, ipucu yok), `sonra/diger-gider-390.png` (telefon: tek sütun, kutu Tutar'ın altında), `sonra/kasa-odeme.png`.
- Ders 57 (e2e hesaplanmış stil): Gider Hesabı ↔ Açıklama (aynı satır): yazı "DM Sans" 14px, yükseklik 44, çerçeve 1px solid rgb(195, 216, 203), köşe 10px — AYNI.

## 17. Commit listesi
3ac9059bc düzeltme + yeni senaryo · 8afe4989f senaryo eski kodda sonuna kadar koşar · 725eed802 Kanıt (eski kırmızı, iki TZ yeşil, ekranlar) ·
bff2111b4 rapor taslağı · 8ac184aed etkilenen e2e'ler · 7f7754e13 Kanıt 210-temel · 52ebdfde5 Kanıt 210 + kaynak tarayıcılar · efc445d0d Kanıt mutantlar · (bu rapor commit'i)

## 18. Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç> && export TMPDIR=<geçici> PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9
TZ=UTC node tools/kanit.mjs kos h1-yeni-utc -- node test/e2e/senaryo-banka-h1-253.mjs
TZ=Europe/Istanbul node tools/kanit.mjs kos h1-yeni-istanbul -- node test/e2e/senaryo-banka-h1-253.mjs
git worktree add --detach <eski> t253-d3c && cp test/e2e/senaryo-banka-h1-253.mjs <eski>/test/e2e/ && DEPO=<eski> node tools/kanit.mjs kos h1-eski -- node test/e2e/senaryo-banka-h1-253.mjs   # beklenen: 20 kırmızı (a, b, e, f, g, h)
node tools/kanit.mjs kos h1-210 -- npm run -s test:senaryo-banka-210 ; node tools/kanit.mjs kos h1-210-temel -- npm run -s test:senaryo-banka-210-temel
```
