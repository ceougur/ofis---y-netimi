# 2.5.3 P5 — İkinci devir: önceki yılın dönem sonucu — RAPOR

ANA YANIT HAZIR: db76df4aa (kod + test), kanıt c81765acd (17:32 UTC) — yedek dalı claude/ajan-253-p5

SÜREN KOŞU: yok (mutantlar M1–M6 17:33–17:36 UTC bitti; kanıt 300aad8e4).

Taban: t253-p4a = 6ab9a4963 (hazırlıkta `git reset --hard t253-p4a`, `git log --oneline -1` ile doğrulandı; claude/ajan-253-p4a ucu da aynı).
Ortam (koşular sırasında): yük 3,1–4,2 / 4 çekirdek, bellek grubunda boş ~13 GB, disk boş 33 GB.

## 1. Değişen gözlenebilir davranış (önce → sonra)
- **Yıl Sonu Devri — ikinci ve sonraki devir** (önceki yılı dönem kârı / zararıyla devredilmiş dosya). ÖNCE: 'Devir Denetimi Tutmadı' — "Devrin hazırladığı arşiv ve yeni yıl kopyaları son
  denetimden geçmedi: arşivin dönem kârı / zararı beklenenden farklı çıktı. Fark: Arşivde 590 / 591 Dönem Net Kârı / Zararı: beklenen alacak yönünde 1.200,00 TL, bulunan alacak yönünde
  6.200,00 TL." (V1). SONRA: devir tamamlanır; 2027 arşivi 590 = 6.200,00 alacak (5.000 önceki yılın açılışından + 1.200 bu yılın kârı), 2028 Devir Açılış Fişi 590 = 6.200,00 alacak.
- Değişmeyen (eski = yeni, testle): yeni yıl açılış fişi, arşiv ve yeni yılın Mizan'ı, Bilanço (yeni yıl ve arşiv), Gelir Tablosu (arşiv), Devir Raporu'nun 590 / 'Dönem Net Kârı (Zararı) 2027 —
  Vergi Öncesi' satırları — V0 verisinde (eski kodun da tamamladığı ikinci devir) dört koşunun (eski / yeni × UTC / İstanbul) '# P5 V0 ozet' satırı bayt bayt aynı (md5 a70f7507…).
- Devri durduran cümle (DEVİR NEDEN DURDU) değişmedi (iletiler.mjs'e dokunulmadı). Denetim durdurduğunda 'beklenen' artık önceki yılın açılışını ve yıl içi fişleri de içerir; 'bulunan' arşivin
  Mizan'daki 590 / 591 toplamıdır (kullanıcı ekranda doğrulayabilir). Önce → sonra örnek (M1 mutantı, kapanış 100 TL eksik): "beklenen alacak yönünde 6.200,00 TL, bulunan alacak yönünde 6.100,00 TL".

## 2. Kök neden (koddan)
`server/lib/devir/apply.mjs` `measureInvariants` → değişmez `arsiv-donem-sonucu` ('Arşiv 590 / 591 = Planın Dönem Sonucu'): `got` = arşivin K'ye kadar BÜTÜN maddelerindeki 590 + 591
(balancesOf(arsiv.entries, { to: K })); `want` = −planın dönem sonucu + YALNIZ Açılış Eşleştirme fişleri (S-DKDV-1 = B). İkinci yılın arşivinde ilk devrin Devir Açılış Fişi (01.01.2027, tür
'opening', 590 OLDUĞU GİBİ — §11.1, plan.mjs openingTargetOf S1 = A) da bulunur → `got` onu içerir, `want` içermez → fark = önceki yılın sonucu → devir durur. Yıl içinde fişle yapılan 590
hareketi (ör. 590 → 570 virmanı) de aynı nedenle durdururdu.

Aynı formülü kullanan yollar (ders 10; `git grep -n "measureInvariants\|arsiv-donem-sonucu\|openingMatchResultOf" -- server test`):
- `measureInvariants` YALNIZ `server/lib/devir/devir-worker.mjs:185` `runApplyDry`'dan çağrılır (kuru koşu ve takaslı devir aynı iş parçacığı).
- Devri Yenile (`renew.mjs` + `devir-worker.mjs runRenewDry`): `measureInvariants`'ı ÇAĞIRMAZ (yalnız `writeOpenings` + Mutabakat) — denetimi yok; ikinci yılda Yenile ile çalıştığı testle görüldü.
- Devri Geri Al (`undo.mjs`): 590 denetimi yok.
- Planın kendi değişmezi `donem-sonucu` (plan.mjs:691 — Ç6 Dönem Net Kârı = kapanış sonucu) ve ön denetim `preflight.mjs:195` 590 BAKİYESİNİ ölçmez (yalnız bu yılın sonucu) — dokunulmadı.
- Devir Raporu (`report.mjs:286`) `plan.archive.donemSonucuMinor`'dan okur — dokunulmadı.

## 3. Düzeltme (yalnız denetim)
`openingMatchResultOf` → `voucherResultOf`: `want` = −planın dönem sonucu + K ve öncesi tarihli, KAPANIŞ FİŞİ (tür 'closing' / 'prior-year-result' — yalnız devrin kapanış akışı yazar, lockThrough)
DIŞINDAKİ bütün fişlerin ve ters kayıtlarının 590 / 591 net borcu (tek toplu SQL — ders 47). Böylece ölçülen = yalnız bu devrin kapanış fişlerinin 590 / 591'e yazdığı tutar:
- S-DKDV-1 = B sürer (Açılış Eşleştirme ve ters kaydı yine beklenene eklenir — V6 testi yeşil);
- §11.1: önceki devrin açılışıyla gelen 590 / 591 beklenene eklenir;
- yıl içi fiş (Mahsup Fişi virmanı) beklenene eklenir;
- DİŞ: kapanış fişi yanlış tutar yazarsa ya da 590 / 591'e fiş DIŞI bir yoldan (modül maddesi) tutar girerse yine durdurur (V5 + M1 mutantı).
Program 570 / 580'e kendiliğinden aktarım YAPMAZ (V3: 570 yalnız müşavirin fişinden).

## 4. Değişen dosyalar
- `server/lib/devir/apply.mjs` (denetim; +13 / −6)
- `test/devir-p5-ikinci-devir-253.test.mjs` (YENİ)
- `docs/kanit/2026-12-13/p5-*` (kanıt), `docs/devir/2.5.3-DEVAM/p5-rapor.md` (bu rapor)
Dokunulmayan: P3b dosyaları, vat-carry, receivable-aging, obligation-queue, invoices, client/**, tools/**, .github/**, test/bagimsiz/**, renew.mjs (gerek yok), göç yok.

## 5. Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| İş 1 kök neden + aynı formülü kullanan yollar | §2 | — | TAMAM |
| İş 2 denetim kurala göre, diş korunur | voucherResultOf | V1–V5, M1–M6 | TAMAM |
| İş 3 açılış / bakiyeler / Mizan / Bilanço / Gelir Tablosu / Devir Raporu değişmez | yalnız denetim değişti | V0 eski = yeni (iki TZ) + V1–V4 devirsiz kâhin | TAMAM |
| V1 KÂR | 2028 açılışı 590 = 6.200 alacak | V1 | TAMAM |
| V2 ZARAR | 591 borç 3.000 + 590 alacak 1.000 | V2 | TAMAM |
| V3 VİRMAN | 590 = 1.200, 570 = 5.000 alacak | V3 | TAMAM (fiş iç API ile — §12) |
| V4 ÜÇÜNCÜ DEVİR | 590 = 6.900 alacak (birikir) | V1 describe 4. test | TAMAM |
| V5 DİŞ | yanlış kapanış / fiş dışı 590 durdurur | V5 + M1 | TAMAM |
| V6 S-DKDV-1 = B | mevcut test/devir-d4a5-donem-sonucu.test.mjs | iki TZ yeşil | TAMAM |
| Devri Yenile / Geri Al ikinci yılda | V1 üzerinde | 'Yenile ve Geri Al' describe | TAMAM |

## 6. Yeni test — eski kodda kırmızı NEDENİ, yeni kodda yeşil (iki TZ)
`test/devir-p5-ikinci-devir-253.test.mjs` — 12 test.
- Yeni kod (db76df4aa): UTC 12/12, Europe/Istanbul 12/12 (p5-yeni-UTC / -Europe-Istanbul; 33 sn).
- Eski kod (t253-p4a, ayrı `git worktree --detach` kopyası; yalnız yeni test dosyası): UTC 5/12, İstanbul 5/12 — 7 kırmızı, HEPSİ beklenen nedenle (ileti okundu):
  - V1 ikinci devir (+ Mizan / açılış testi): 'Devir Denetimi Tutmadı … arşivin dönem kârı / zararı beklenenden farklı çıktı … beklenen alacak yönünde 1.200,00 TL, bulunan alacak yönünde 6.200,00 TL'.
  - V4 üçüncü devir: aynı ileti 'beklenen 700,00, bulunan 5.700,00' (eski kodda 2027 devredilmediği için yıl 2027 + 2028 tek dosyada).
  - V2: 'beklenen alacak yönünde 1.000,00 TL, bulunan borç yönünde 2.000,00 TL'.
  - Yenile / Geri Al: ikinci devir aynı iletiyle durur (1.200 / 6.200).
  - V5 doğru tutar: denetim ok=false (beklenen −120000, bulunan −620000).
  - Eski kodda YEŞİL kalanlar (beklenen): V1 / V2 ön koşulları (ilk devir), V3 (virman önceki yıl açılışını tam sıfırladığından eski formül rastlantıyla tutar — DERS 59 tablosunda; V1 ayırır),
    V0 (2026 sonucu sıfır — eski = yeni verisi), V5 ikinci testi (virman / fiş dışı eski kodda da aynı sonuç).

## 7. Kabul koşullarının sayıları (yeni kod; veri tabanından / yanıttan; kuruş, borç artı)
| Senaryo | 2026 Mizan 6/7 net | İlk arşiv / 2027 açılışı | 2027 arşivi | 2028 açılış fişi = Mizan | Devirsiz kâhin |
|---|---|---|---|---|---|
| V1 | −500.000 (kâr 5.000) | 590 −500.000 / 590 −500.000 | 590 −620.000; 6/7 = 0 | 590 −620.000 | devirsiz 6/7 (2 yıl) −620.000 ✓; devirsiz 2027 −120.000 |
| V2 | +300.000 (zarar 3.000) | 591 +300.000 / 591 +300.000 | 590 −100.000, 591 +300.000 | aynı | devirsiz +200.000 = 590+591 ✓ |
| V3 | −500.000 | (V1 ile aynı) | 570 −500.000, 590 −120.000 | aynı | devirsiz 590 +500.000 + 6/7 −620.000 = −120.000 ✓; 570 −500.000 ✓ |
| V4 | — | — | 2028 arşivi 590 −690.000; 6/7 = 0 | 2029 açılışı 590 −690.000 | devirsiz 3 yıl −690.000 ✓ |
| V0 | 0 | — | 590 −120.000 | 519 +120.000 / 590 −120.000 | eski = yeni |
- V2 gösterim kuralı ilk devrin arşivinden okundu: zarar 591 BORÇ (N-07 'Dönem Net Zararının 591 Hesabına Devri'); ikinci yılda kâr 590 ALACAK'a yazılır, 591 ile NETLEŞMEZ (ikisi ayrı açılır).
- Devri Yenile (V1, oturumda 2027-12-20 satış 300): yenilenmiş 2027 arşivi ve 2028 açılışı 590 −650.000; Mutabakat yeşil.
- Devri Geri Al (Yenile'den sonra): dosya devir öncesine döner — 590 −500.000 (2027 açılışı), 2027 sonucu −120.000 (Yenile oturumunun 300'ü YOK: Geri Al ilk devrin devir öncesi yedeğine döner —
  mevcut tasarım D4c TUR 2 Y-7, P5 değiştirmedi); ardından ikinci devir yeniden tamamlanır, 2028 açılışı 590 −620.000; Mutabakat yeşil.
- Mutabakat Testi V1 / V2 / V3 / V4 / Yenile / Geri Al sonrasında yeşil ({ ok: true, red: [] }).

## 8. DERS 59 TABLOSU
| Test | Beklenen sayı | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| V1 | 590 −620.000 (arşiv / açılış); denetim tutar | bütün 590'ı bu yılın sonucu sayan (eski, M2) → durur; önceki yıl açılışını saymayan (M3) → durur; kapanış fişini de sayan (M5) → durur; 570'e kendiliğinden aktaran → 590 −120.000 / 570 −500.000 olurdu | yıl içi fişi saymayan (M4) — V1'de yıl içi fiş yok |
| V3 | 590 −120.000, 570 −500.000 | yıl içi fişi saymayan (M4) → 'beklenen −6.200 bulunan −1.200' durur; önceki yıl açılışını saymayan (M3) → durur | eski formül (M2) — virman açılışı tam sıfırladığından rastlantıyla tutar (V1 ayırır) |
| V2 | 591 +300.000, 590 −100.000 | 590 / 591'i netleştiren (590 +200.000 tek satır) → Mizan / açılış beklentisi kırmızı; eski (M2) → durur | denetim toplamı ölçer — ayrı hesap ayrımı denetimde değil, Mizan / açılış beklentisinde |
| V4 | 590 −690.000 | birikmeyi sıfırlayan / yalnız son yılı açan → −70.000 olurdu; eski → durur | — |
| V5 doğru / yanlış | tutar; plan 1.201 iken kapanış 1.200 → beklenen −620.100 bulunan −620.000 | denetimi kapatan (M6) → yanlış tutar yeşil kalırdı → kırmızı; kapanışı fiş sayan (M5) → doğru tutar durur | — |
| V5 virman / fiş dışı | virman tutar; fiş dışı 590 100 → beklenen −120.000 bulunan −130.000 | yıl içi fişi saymayan (M4) → virman durur; kapatılmış denetim (M6) → fiş dışı yeşil kalırdı | — |
| V0 | eski = yeni (özet md5 aynı) | açılış / Mizan / Bilanço / Gelir Tablosu / Devir Raporu'nu değiştiren her düzeltme | denetimin kendisi (V0'da iki formül aynı sonucu verir — tasarım: eşitlik verisi) |

## 9. Mutant tablosu (yeni kod db76df4aa; UTC; uygulayıcı docs/kanit/2026-12-13/p5-mutant-uygula.py.txt, farklar p5-mutant-M*.diff.txt)
| Mutant | Değişiklik | Sonuç | Öldüren |
|---|---|---|---|
| M1 PROGRAM | 2027+ devrinde N-07 kapanış fişi 590'a 100 TL eksik yazar (590 borç 100 / 570 alacak 100 aynı fişte; 6/7 ve plan kapanış bakiyeleri tutarlı) | ÖLDÜ 8/12 kırmızı | V1 ikinci devir DURDU: '… arşivin dönem kârı / zararı beklenenden farklı çıktı. Fark: … beklenen alacak yönünde 6.200,00 TL, bulunan alacak yönünde 6.100,00 TL.' (ileti okundu); V3, V0, V4, Yenile de durdu |
| M2 DENETİM | eski formül (yalnız Açılış Eşleştirme) | ÖLDÜ 7/12 | V1, V2, V4, Yenile / Geri Al, V5 |
| M3 DENETİM | önceki yıl açılışını (tür 'opening') saymayan | ÖLDÜ 9/12 | V1, V2, V3, V4, Yenile / Geri Al, V5 |
| M4 DENETİM | yıl içi Mahsup Fişi'ni saymayan | ÖLDÜ 2/12 | V3 ('beklenen −6.200, bulunan −1.200'), V5 virman |
| M5 DENETİM | kapanış fişini de sayan | ÖLDÜ (ilk devir kuru koşuda durdu — 'Devir Denetimi Tutmadı') | bütün senaryolar |
| M6 DENETİM | kapatılmış (her zaman tuttu) | ÖLDÜ 2/12 | V5 (yanlış tutar ve fiş dışı 590 'tuttu' dedi) |

## 10. KOMŞU LİSTESİ (ana oturum koşacak — ders 10 / 60)
- Doğrudan: `git grep -n "measureInvariants\|arsiv-donem-sonucu\|voucherResultOf" -- server test` → devir-worker.mjs (tek çağıran), test/devir-d4a5-donem-sonucu.test.mjs (V6),
  test/kta2-devir-denetimi-ileti-252.test.mjs (apply.mjs ad taraması), test/devir-p5-ikinci-devir-253.test.mjs, test/devir-p4a-yaslandirma-253.test.mjs ('ikinci devir' bölümü).
- Para çekirdeği komşusu (görev metni): `git ls-files 'test/devir*.test.mjs' 'test/*kilit*.test.mjs'` → 178 dosya, iki TZ (AJANA VERİLMEDİ — ana oturum).
- Ders 60: bütün mutabakat ve güvenilirlik testleri (`npm run test:mutabakat`, `npm run test:guvenilirlik` — devir yolu değişti; ana oturum / son aday).
- Kâhin: `npm run test:kahin-defter`, `npm run test:kahin-cari` (devir sayıları değişmez; durmayan ikinci devir yeni ölçülebilir yol açar — ana oturum).
- Ajanın koştuğu dar komşular (kanıtlı): V6 + P4a iki TZ 16/16; kta2 ileti tarayıcısı + devir-d3-ikinci iki TZ 15/15; kaynak tarayıcılar (ders 58) 78/78.

## 11. Ekran görüntüleri
Yok — ekrana dokunan değişiklik yok (client/** değişmedi, ileti metni değişmedi). Ekran yürüyüşü (ikinci yıl devri ekrandan) ana oturumda önerilir: Yıl Sonu Devri → K 31.12.2027 → Devir Raporu
'Kapanış · 590 Dönem Net Kârı — Kapanış Öncesi / Sonrası' satırı (V1'de −5.000 → −6.200) okunur.

## 12. KULLANICIYA SORULMALI
Yok (kural kullanıcı kararıyla kesin — §11.1, S-DKDV-1 = B; yeni para kuralı kodlanmadı).
BİLGİ (kullanıcıya iletilmeli, karar istemez): §11.1 '570 / 580'e aktarım mali müşavirin işi' diyor; ancak programda yıl içinde 590 → 570 virmanını yazacak bir EKRAN YOK (Mahsup Fişi türü
fiş modülünde var — 'manual' — ama hiçbir uç / ekran yazmıyor: `grep '"manual"' server/routes` boş; Açılış Eşleştirme yalnız 519, Kural Farkı yalnız fark). V3 bu yüzden fişi programın iç
API'siyle (ledger.vouchers.post) yazdı. Sonuç: bugün 590 her devirde birikir (V4: 6.900); müşavir aktarımı programda yapamaz → SONRAKİ SÜRÜME (yeni özellik — öz eleştiri (4)).

## 13. BAŞ MİMAR KARARI GEREKİYOR
Yok. (Yorum — değerlendirilsin: 'yıl içinde fişle yapılan hareket' tanımı = kapanış fişi DIŞINDAKİ bütün fişler (açılış, Açılış Eşleştirme, Mahsup, Kural Farkı Düzeltme, ters kayıtları); fiş DIŞI
modül maddesiyle 590 / 591'e yazılan tutar sayılmaz → durdurur. Gerekçe: görev metni 'yıl içinde fişle yapılan 590 / 591 / 570 / 580 hareketleri' diyor; dişi en geniş korur.)

## 14. SONRAKİ SÜRÜME
- Mahsup Fişi ekranı (590 → 570 / 580 virmanı için; §12 BİLGİ) — yeni özellik.
- test/devir-p4a-yaslandirma-253.test.mjs 'ikinci devir' bölümünün başındaki BULGU yorumu ve 2026 sonucunu sıfırlayan kasa gideri artık gereksiz (P5 ile ikinci devir durmuyor) — test düzeni, program
  davranışı değişmez; P4a dosyasına dokunulmadı.
- Devri Geri Al'ın Yenile oturumunda girilen kaydı (ilk devrin devir öncesi yedeğine dönerek) geri getirmemesi mevcut tasarım (D4c TUR 2 Y-7); ön bilgideki 'devirden sonra girilen kayıt' sayımının
  bu kaydı uyarıda gösterip göstermediği P5'te DOĞRULANMADI (kapsam dışı).

## 15. DOĞRULANMADI
- Windows'ta koşu (test dosyaya dokunmuyor ama sunucu açıp devir yapıyor — CI'de ana oturum okur).
- Ekrandan ikinci yıl devri (yalnız API / veri tabanı).
- Önceki devri 'Sadece Bakiye' seçeneğiyle yapılmış dosyada ikinci devir (V1–V4 'Borç / Alacak' ile).
- Önceki Yıl Sonucu Fişi (prior-year-result — kapanmamış eski yıl, 570 / 580) olan dosyada ikinci devir (590'a yazmaz; formül dışarıda tutar, senaryo koşulmadı).

## 16. DENENMEYEN (C.0 gereği ajana verilmedi)
Tam `npm test`; 178 dosyalık devir / kilit komşu taraması (iki TZ); mutabakat / güvenilirlik tohumları; kâhin karşılaştırması; uçtan uca yığını; hız ölçümü (değişen yol: değişmez ölçümüne bir SQL
toplamı — öncekiyle aynı biçim, yalnız WHERE değişti); gerçek veri.

## 17. CI listesine eklenecek
Yok (yeni uçtan uca dosyası yok; yeni birim test dosyası npm test kalıbına giriyor — ci-kapi-listesi yeşil).

## 18. Kılavuz metni önerisi (son adayda toplu)
"Yıl Sonu Devri her yıl yapılabilir. Önceki yılın kârı (590) ya da zararı (591) yeni yıla olduğu gibi açılır; bu yılın sonucu yanına eklenir. Geçmiş yıl kârlarına / zararlarına (570 / 580)
aktarım ve kâr dağıtımı mali müşavirinizin işidir; program kendiliğinden aktarmaz."

## 19. Commit listesi (yedek dalı claude/ajan-253-p5)
- 587a96585 düzeltme + test (V0–V4, Yenile / Geri Al)
- db76df4aa V5 diş testi — ANA YANIT
- c81765acd Kanıt: yeni / eski iki TZ, V6 + P4a, kaynak tarayıcılar
- 2d4899fd1 rapor taslağı (ANA YANIT HAZIR)
- 300aad8e4 Kanıt: mutantlar M1–M6, ileti tarayıcısı + devir-d3-ikinci
- (bu rapor commit'i)

## 20. Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç @ yedek dalı ucu>
for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p5-ana-${tz//\//-} -- node --test --test-concurrency=1 test/devir-p5-ikinci-devir-253.test.mjs test/devir-d4a5-donem-sonucu.test.mjs test/devir-p4a-yaslandirma-253.test.mjs test/kta2-devir-denetimi-ileti-252.test.mjs; done
# eski kod kırmızısı: git worktree add --detach <yol> t253-p4a && cp test/devir-p5-ikinci-devir-253.test.mjs <yol>/test/ → beklenen 5/12 (7 kırmızı, 'arşivin dönem kârı / zararı beklenenden farklı çıktı')
# mutant: python3 -I docs/kanit/2026-12-13/p5-mutant-uygula.py.txt <kopya> M1 → V1 ikinci devir DURUR ('beklenen 6.200,00 … bulunan 6.100,00')
```
