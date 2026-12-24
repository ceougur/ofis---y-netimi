# fatura-2 raporu — Değersiz Alacak'ta KDV payı (KDVK 29/4)

ANA YANIT HAZIR: ac2d9ecf9 (14:32 UTC, 24.12.2026). Biten adımlar: SIRA 1–6. Program kodu 1cc2f9255'ten sonra değişmedi.
Süren koşu yok (16:14 UTC).

## Değişen davranış (önce → sonra; örnek 8.400 + 1.680 fatura, karşılık 6.000, değersiz 10.080)
- **Cari kartı › Değersiz Alacak Yaz:** Tarih ile Açıklama arasında işaretsiz kutu "KDV Payını İndirilecek KDV'ye Al (KDVK 29/4)", altında "KDV payı: 1.680,00 TL" ve VUK 322 uyarısı. Pay yoksa kutu kapalı, nedeni yazılı. Kutuya dokunulmazsa defter eskisi gibi.
- **Defter (kutu işaretli):** B 129 6.000 · B 659 4.080 / A 128 → B 129 6.000 · B 659 2.400 · B 191 1.680 / A 128 10.080. Karşılık 10.080 ise: B 129 10.080 · B 191 1.680 / A 128 10.080 · A 644 1.680.
- **KDV Özeti:** satırın ayında "Değersiz Alacak KDV İndirimi (KDVK 29/4)" 1.680, alt toplamı, İndirilecek KDV özetine dahil. KDV Mahsup Fişi 191'i kendiliğinden görür.
- **Onay, bildirim, kayıt satırı:** "KDV payı 1.680,00 TL". Silinenler'den dönen satır payını korur.

## Madde tablosu
| Madde | Yapılan | Sınama | Durum |
|---|---|---|---|
| 3.1 | server/lib/bank/doubtful-vat.mjs (yeni) | degersiz-kdv-hesap-255 (9) + hücre 4–11, 16 | yeşil |
| 3.2, 3.3 | doubtful.mjs `writeOff` / `vatShareOf`, accounts.mjs `doubtfulEntry` | 1, 2, 12, 13, 17, 17b | yeşil |
| 3.4 | general-ledger.mjs 'doubtful' dalı, doubtful-gl.mjs karşılık düşümü | 2, 3 (karşılık 10.080 / 9.000 / 8.400), 4 | yeşil |
| 3.5 | ledger.mjs okuma + `expected` 191; integrity.mjs, integrity-scope.mjs | her hücrede Mutabakat Testi; M6 | yeşil |
| 3.6 | report-center.mjs `kdv-ozeti` | 2 (iki sınama) | yeşil |
| 3.7, 3.9 | `writeOffQuote`, `view`, `doubtfulItemsOf`, app.mjs | form okuması; ekran 7, 13, 17 | yeşil |
| 3.8 | hof-accounts.js | senaryo-degersiz-kdv-payi-255 (34 / 34) | yeşil |
| Devir | — | 14, 15, 16b, ikinci devir, Devri Yenile, geçmiş yıl görünümü; bu kodun devri VE v2.5.4'ün gerçek koduyla devredilmiş dosya | yeşil |

SIRA 2 ile 4 aynı işlevlerin içinde olduğu için tek commit'te (5e73c9da2); KDV Özeti (3) ondan önce ayrı commit'te.

## Kanıt (docs/kanit/2026-12-24/fatura-2-*)
- Yeni kod: üç dosya birlikte 53 sınama — TZ=UTC ve TZ=Europe/Istanbul GEÇTİ.
- Eski kod (t255-birlesim-4, kendi kopyası; saf hesap sınaması dahil 3 dosya): `# tests 45`, 3 geçti, 42 düştü. Yeşil kalanlar beklendiği gibi: hücre 1 (kutusuz), hücre 19 (2.5.4 satırı) ve 2.5.4 devrinin kurulumu.
  Kırmızının nedeni: 191 satırı yok (659 4.080), pay 0, işaretli istek 200. Saf hesap dosyası modül olmadığı için açılmaz. "Bu kodun devri" ve "ikinci devir" kümelerinde neden kurulumdur (eski kodda Aralık'ta 191 yok, mahsup reddi); oradaki asıl nedenler 2.5.4 devri kümesinde okunur.
- Ekran: senaryo-degersiz-kdv-payi-255 34 / 34, senaryo-degersiz-siniri-m2-251 GEÇTİ.
- **senaryo-degersiz-iptal-m2t2-251: 39 geçti, 2 kaldı — taban kodunda da AYNI iki satır** (4. adım, Düzenle ile tutar düşürme reddinin "Değersiz silmek yetmez" ve "ne yapmalı" cümleleri). Bu paketten değil; tabanda düzeltilmeli.
- Dar liste (66 dosya: şüpheli, KDV, kapı, kilit izi, silinenler, güvenilirlik-221, mutabakat, kaynak tarayıcılar): 249 + 201 + 257 = **707 sınama, 707 geçti**, atlanan yok (TZ=UTC). Beklentisi değişen test çıkmadı.

### Mutantlar (8 / 8 yakalandı; fatura-2-mutantlar.txt)
| Mutant | Düşen hücre |
|---|---|
| M1 yuvarlama birikimsiz | 10 (9,99) |
| M2 644 dalı yok | 3, 4 (kapı: borç ≠ alacak) |
| M3 önündeki kayıt atlanmaz | 9 (916,67) |
| M4 geri yüklemede pay yazılmaz | 12 |
| M5 tevkifat düşülmez | 11 (2.000) |
| M6 191 beklenene eklenmez | 2 (kapı: 191 farkı 1.680) |
| M7 arşivdeki kart bağı okunmaz | 16b (iki devirde de) |
| M8 arşiv başvurulu iade okunmaz | taksitli satışın yeni yıl iadesi (717,39) |

### DERS 59
Hücre 1–20'nin ayırt ettiği yanlış yollar iş emri §5'in son sütunudur ve sınama iletilerinde yazar. Eklenenler:
| Sınama | Beklenen | Ayırt ettiği yanlış |
|---|---|---|
| Karşılık 8.400 (zarar tam 0) | 659 ve 644 satırı yok | 0,00'lık satır yazan |
| 10'un devamı: ortadaki satır silinip kutusuz yazılır | 3,33 · 3,33 · 0 | işaretsiz satırı birikime katan |
| Devirden önce / sonra iade edilmiş fatura, 5.500 | 500 | arşivdeki ya da yeni yılın iadesini atlayan 717,39 |
| İkinci devir (2026 faturası 2028'de) | 1.680 · 1.000 · 500 · 500 · 500 · 1.000 | yalnız en yeni arşive bakan 0; ara yılın iadesini atlayan 717,39 |
| Makbuz 6.000 + fatura 1.200 | 200 ve makbuz notu | makbuzu faturaya katan 1.200 |
| Ekran: 2.000'in geç yanıtı, sonra 5.000 | 500, işaret durur | geç yanıtı uygulayan: kapalı kutu |

## Ekran görüntüleri (bakıldı; docs/kanit/2026-12-24/fatura-2-ekran/)
Form (masaüstü), kapalı kutu ve açık kutu (390 px), not satırı, onay, kart satırı, KDV Özeti, Serbest Meslek. Yazı ailesi komşularla aynı, taşma yok.
Göze çarpan: aynı cümlede "₺10.080,00 · KDV payı 1.680,00 TL" — pay iş emrindeki yazımla (TL), yanındaki tutar programın eski biçimiyle (₺).

## KULLANICIYA SORULMALI — aynı caride iki şüpheli kayıt
Fatura A 10.01: 5.000 + 1.000 · Fatura B 10.02: 5.000 + 500 · 15.01'de A için 6.000, 15.02'de B için 5.500 şüpheli. İkisi de değersiz yazılınca toplam KDV 1.500 olmalı. İş emrindeki sıra kuralıyla ölçülen:

| Durum | Yazım sırası | B kaydının payı (olması gereken 500) | A kaydının payı (olması gereken 1.000) | Toplam |
|---|---|---|---|---|
| H1: vadeler de kayıt sırasında | önce A | 500 | 1.000 | 1.500 |
| H1 | önce B | 500 | **83,33** | **583,33** |
| H2: A'nın vadesi 30.06 (B'den sonra) | önce A | **916,67** | **583,33** | 1.500 |
| H2 | önce B | **916,67** | **83,33** | **1.000** |

Ham çıktı: docs/kanit/2026-12-24/fatura-2-uc-durum.txt. Neden: paylar kayıtlara vade sırasıyla dağıtılır (kaydın hangi fatura için açıldığına bakılmaz) ve değersiz satırı yazılınca borç sırası tutarı en eski vadeli faturadan kapatır. İkisi ayrışınca pay eksik (H1) ya da tek kayıtta fazla (H2) çıkar. İki kayıt da yazılınca toplam 1.500'ü aşmaz (fatura başına üst sınır var).
- **A)** Uç durum böyle kalsın (BİLİNEN SINIR); kılavuza "önce eski kaydı yazın" cümlesi. H2'de yalnız ikinci kayıt yazılırsa 500 yerine 916,67 indirilir.
- **B)** Pay, şüpheli kaydın alındığı gün tuttuğu faturadan bulunur ve daha önce değersiz yazılan kısım o faturadan düşülür: her sırada 1.000 ve 500. Borç sırasının bir işlevini dışa açmayı gerektirir (bu paketin alanı dışı).
- **C)** Carinin birden çok açık şüpheli kaydı varsa ve faturalarının KDV oranı farklıysa kutu kapanır, neden yazılır.
Öneri: **B**, yetişmezse A. Fazla KDV indirimi (H2) vergi riski olduğu için yalnız "seyrek" diye geçilmemeli.

## BAŞ MİMAR KARARI GEREKİYOR
Yok (yukarıdaki soru para kuralı olduğu için kullanıcıya).

## İŞ EMRİ EKSİK (en dar tamamlama yapıldı; onaylanmalı)
1. §3.1 madde 4 yeni yılın iadesini yalnız `original_id`'den arıyor. Taksitli satışta devir fatura kalemi yazmaz, iadenin bağı `archive_refs`'tedir; yalnız `original_id`'ye bakan 500 yerine 717,39 indirir (M8). İkisi de okunuyor.
2. §3.7'de faturası bilinmeyen payın (2.5.3 ve öncesiyle devredilmiş) kapalı kutu cümlesi yok: "Bu alacağın faturası bulunamadığı için KDV payı ayrılamaz." Böyle dosyayla denenmedi.
3. Yazılabilecek tutar 0 iken (ileri tarih, kilitli gün): "Bu tarihle değersiz yazılabilecek tutar yok."
4. Sınırı aşan tutarda form sınıra kadar olan payı gösterir (kayıt zaten reddedilir).
5. Hücre 17b'nin makbuzu stopajsız kuruldu (`stoppageRate: 0`); %20 stopajlı makbuzda cari 5.000 borçlanır.

## ALAN DIŞI
Yok.

## KOMŞU LİSTESİ (ana oturum koşacak)
`write-off` geçen ve benim koşmadıklarım: kapama-ks7-245, kapama-tek-gecis-245, tyk-birlesik8-iade-250, vade-takip-soz-b7-250, odeme-hatirlatma-254 ailesi, test/mutabakat, test/bagimsiz (kâhin). `kdv-ozeti` 58, `vat-offset` 101 dosya (`git grep -lE '<desen>' -- 'test/*.mjs'`).
İş emrinin listesindeki güvenilirlik ve mutabakat ailesinden yalnız dar.txt'tekiler koşuldu (docs/kanit/2026-12-24/fatura-2-dar-liste.txt).

## CI listesine eklenecek
test/e2e/senaryo-degersiz-kdv-payi-255.mjs

## SONRAKİ SÜRÜME
- Aynı günün faturaya bağlı tahsilatı yüzünden sınır, kaydın kalanından büyükse aradaki tutar faturasız sayılır (pay 0; iş emrinin kuralı).

## DENENMEDİ
Tam `npm test`, e2e yığını, Windows, hız (§11, 100 bin satır), kâhin karşılaştırması, 2.5.3 ve öncesiyle devredilmiş dosya, KDV Özeti'nin PDF / Excel çıktısı.

## Commit'ler
- 4696d735f Değersiz Alacak'ta KDV payının hesabı: faturadan orantılı, birikimli yuvarlamalı
- 3185c9e00 KDV Özeti: Değersiz Alacak KDV İndirimi (KDVK 29/4) satırı ve alt toplamı
- 5e73c9da2 Değersiz Alacak'ta KDV payı: yazım, geri yükleme, madde (191 / 644), denetimler ve form okuması
- 189d49ec8 Değersiz Alacak Yaz penceresi: KDV Payını İndirilecek KDV'ye Al kutusu ve ekran senaryosu
- cc47d704b Değersiz Alacak'ta KDV payı: devirli dosya hücreleri (14, 15, 16b, ikinci devir)
- 1cc2f9255 Değersiz Alacak'ta KDV payı: kabul hücreleri ve ekran senaryosu yeşil (23 / 23, ekran 34 / 34)
- ac2d9ecf9 Değersiz Alacak'ta KDV payı: geçmiş yıl görünümünün beklentisi
- b06f2c87c fatura-2 rapor taslağı: ana yanıt hazır
- 409063015 Kanıt: fatura-2 iki saat dilimi, eski kod kırmızısı, mutantlar, ekran
- ad5e61cbd fatura-2 raporu: taslak (dar liste ve uç durum ölçümü sürüyor)
- Son iki commit: kanıt (dar liste, taban senaryosu, uç durum) ve bu rapor. Yedek dalı: claude/ajan-255-fatura-2.
