# P2b — KDV devir: K−2 azalışı, 2.5.2 ile devredilmiş dosya, kalemsiz iade bölmesi, Kapatılacak Fatura bağının kilidi — RAPOR (taslak, adım adım)

ANA YANIT HAZIR: 47449cd33 (kod) + f88120ed3 (madde 3/4 testleri) (04:40 UTC) — yeni testler iki TZ'de 14/15 (tek kırmızı: P1b'yi bekleyen 408 testi, bilerek npm deseni dışında); alan testleri UTC 405/405.

SÜREN KOŞU: yok (alan testleri UTC ve iki TZ yeni/eski koşuları bitti; sonuçlar §4).

## 1. Değişen gözlenebilir davranış (önce → sonra)
- Yıl Sonu Devri › Ön İzleme, 'Mahsuptan Sonra Değişen KDV Ayı Var' (s206: Aralık 2024 mahsubundan sonra Aralık 2024 alışı A00 (KDV 10) iptal; K 31.12.2026):
  - ÖNCE: ay listesi ["2026-12"]; neOldu "Aralık 2026 KDV mahsubundan sonra bu aya ya da önceki aylara İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (…): İndirilecek KDV 60,00 TL iken 50,00 TL …".
  - SONRA: ay listesi ["2024-12"]; neOldu "Aralık 2024 KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 10,00 TL iken 0,00 TL oldu (10,00 TL azaldı); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi."; Neden'in başı "Önceki yılların mahsubundan sonra girilen azalışı yalnız devredilen yılın Aralık mahsubu ayrı satırla düşer; aradaki yılların mahsuplarına dokunulmaz" (yalnız K−2 ve öncesi satırı varken; yalnız K−1 varken P2'nin cümlesi AYNEN); adımlar "… mahsup listesinde Aralık 2026 satırında Geri Al'ı seçin." → "Aralık 2026'yı yeniden mahsup edin." → Ön İzleme.
- KDV Özeti › KDV Mahsup Fişi Oluştur (Aralık 2026 ön izlemesi / fişi): ÖNCE tek 191 satırı (60 → 50 içinde); SONRA "İndirilecek KDV 60,00 alacak" + ayrı "İndirilecek KDV (Aralık 2024) 10,00 borç"; uyarı "Önceki yılların KDV mahsubundan sonra girilen, indirilecek KDV'yi azaltan kayıtlar (Aralık 2024 10,00 TL) bu Aralık mahsubunda ayrı satırla düşüldü." (yalnız K−1 payı varken P2'nin 'Geçen yılın …' cümlesi AYNEN). Ödenecek 50 (aynı).
- Aralık DIŞI mahsup (ör. Kasım 2026) K−2 ve öncesinin artığını ARTIK düşmez (önce düşüyordu: s206e Kasım 150 → 160).
- KDV Mahsup Fişi listesi: K−2 artığı varken 'Mahsuptan Sonra Değişti' yalnız EN SON Aralık fişinde (devredilecek yıl); önce aradaki yılın Aralık fişi (ör. Aralık 2025) de işaretlenebiliyordu.
- 2.5.2 ile devredilmiş yeni yıl dosyası (S-P2-ESKI-B = A): Ocak 2027 'Mahsuptan Sonra Değişti' EVET → HAYIR; Ocak Geri Al + yeniden mahsup: Ödenecek 40 → 100; mizan 191 −60 / 360 −280 → 191 0 / 360 −340 (= devirsiz eş).

## 2. Değişen dosyalar
- server/lib/vat-carry.mjs — önceki yıl havuzu K−2 ve öncesini de kapsar (isPrev: köken < yıl); yeniden yapılacak Aralık yalnız EN SON Aralık fişi ve devredilecek yıl ya da sonrası; açılış artığı (opening) seçeneği; vatOpeningResidue (yeni).
- server/lib/devir/preflight.mjs — kdvMahsupSonrasiAylar: K−2 ve öncesi K−1 kolunda (ret ayı azalışın ayı, yeniden K'nin Aralık'ı, aralikYok), opening girdisi; ileti: 'ya da önceki aylara' kalktı, IKI_YIL_NEDEN.
- server/lib/devir/plan-reader.mjs (ALAN DIŞI, tek değişiklik — gerekçe: devir ön denetiminin ay tablosu burada kuruluyor; KDV Mahsup Fişi listesiyle TEK hesap (B 241) için açılış artığı aynı işlevle (vatOpeningResidue) yürüyüşe girmeli) — kdvMahsupsuzAylar tablo.opening.
- server/routes/tax.mjs — figureTable.opening, ön izleme / liste / KDV Özeti yürüyüşüne opening; KDV Özeti zincirinin azalış sırası (önceki yıllar yalnız Aralık); ön izleme uyarısı 'Önceki yılların'.
- test/devir-p2b-kdv-k2-253.test.mjs (yeni), test/fixtures/p2b-v252/ (yeni: v2.5.2'nin gerçek koduyla devredilmiş yeni yıl dosyası + üretim kaydı), test/p2b-kalemsiz-iade-bolme-253.test.mjs (yeni), test/kf-guncel-kilit-253.p1b-bekliyor.mjs (yeni; npm test deseni dışında — §BAŞ MİMAR).
- Ortak ayar / yedek alanına YAZILMADI (yalnız okuma yolları); göç yok.

## 3. Madde tablosu
| Madde | Karar | Durum | Kanıt |
|---|---|---|---|
| 1 K−2 çekirdeği | KB2-2 = A, S-K2DUS-1 = A | YAPILDI (kod: vat-carry, preflight, tax, plan-reader) | test/devir-p2b-kdv-k2-253.test.mjs (s206 devirli/devirsiz, kilitli, ikili, s206e, K−3, Aralık dışı ay, aralikYok, iki Aralık, Aralık 2025 sonra) |
| 2 ESKİ VERİ | S-P2-ESKI-B = A | YAPILDI (vatOpeningResidue → yürüyüşün açılış artığı) | aynı dosya, 'ESKİ VERİ (b)' — fixture v2.5.2'nin GERÇEK koduyla üretildi (test/fixtures/p2b-v252/) |
| 3 Kalemsiz iade bölmesi | KB2-4 = A | KOD DEĞİŞMEDİ: programdaki tek KDV dahil bölme yolu (computeLine, 'Fiyatlar KDV Dahil' fatura / iadesi, banka masrafı / POS komisyonu taslağı) zaten matrahı önce yuvarlıyor | test/p2b-kalemsiz-iade-bolme-253.test.mjs (saf + API; iade satırları DB'den [83333,16666] [9092,909] [99,1]) |
| 4 Kapatılacak Fatura bağı | KB2-6 = B, S-K32-TEYIT = A | KODLANMADI — düzeltme P1'in dosyasında (aşağıda P1b'YE) | test/kf-guncel-kilit-253.p1b-bekliyor.mjs: 408 testi KIRMIZI (bugün 280), geri almasız 280 testi YEŞİL |
| 5 Testler | — | iki TZ, eski kod kırmızısı, 6 mutant (hepsi öldü), DERS 59, KOMŞU | §4–§8 |

## 4. Eski kod kırmızısı / yeni kod yeşili (iki TZ)
Eski kod = t253-p2b-taban (1bf0d226b) ayrı worktree'de, yeni üç test dosyası + fixture kopyalandı (ders 23 / 51). Komut docs/kanit/2026-12-13/p2b-ikitz-kos.sh.txt.
| Koşu | Sonuç | Kanıt |
|---|---|---|
| yeni UTC | 14/15 (tek kırmızı: kf 408 — P1b bekliyor, beklenen) | p2b-yeni-utc.* |
| yeni Europe/Istanbul | 14/15 (aynı) | p2b-yeni-ist.* |
| eski UTC | 4/15, 11 kırmızı | p2b-eski-utc.* |
| eski Europe/Istanbul | 4/15, 11 kırmızı | p2b-eski-ist.* |
| alan testleri UTC (39 dosya: P2'nin 33'ü + devir-p2, devir-p2b, devir-son-o1-kdv-azalis-252, kta2-kdv-mahsup-sonrasi-252, devir-d4a9-kdv-ileti, banka-220-pos-kdv) | 405/405, çıkış 0 | p2b-alan-utc.* |
| kaynak tarayıcılar (ders 58: lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) | 78/78 | p2b-tarayicilar.* |

Eski kodda kırmızıların NEDENİ (okundu, ders 38): s206 ret ayı ["2026-12"] (beklenen ["2024-12"]); s206e Kasım [3000,17000] (beklenen [4000,16000] — Kasım K−2'yi düşüyordu); saf yürüyüşte K−2 'prev' boş / redo ['2025-12']; ESKİ VERİ Ocak 'Mahsuptan Sonra Değişti' true; 'vatOpeningResidue is not a function'; kf 408 (iki tarafta da 280 — P1b). Eskide de geçen 4: 'Aralık 2025 fişi azalıştan SONRA' (koruyucu — iki yanda aynı olmalı), madde 3'ün iki testi (kod değişmedi — beklenen), kf geri almasız 280 (koruyucu).
Mevcut hiçbir test eski K−2 davranışını beklemiyordu ('ya da önceki aylara' yalnız yorumlarda geçiyordu).

## 5. Kabul sayıları (s206: Aralık 2024 KDV 20/10 mahsuplu, A00 iptal; Kasım ve Aralık 2026 mahsupları; K 31.12.2026)
- Ön İzleme: ret ayı ["2024-12"], neOldu 'Aralık 2024 … 10,00 TL iken 0,00 TL (10,00 TL azaldı); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi.'; adımlar Aralık 2026 Geri Al → yeniden mahsup → Ön İzleme (devirli ve devirsiz aynı).
- Aralık 2026 yeniden mahsup: 391 100,00 / 191 50,00 / ödenecek 50,00; 191 satırları [alacak 60,00 etiketsiz] + [borç 10,00 'İndirilecek KDV (Aralık 2024)'].
- Fişler: Aralık 2024 [20,10,10], Kasım 2026 [200,40,160], Aralık 2026 [100,50,50]. Mizan: 191 0 / 190 0 / 360 −220.
- Kilit 31.12.2025 (A00 iptalinden sonra): kilit adımı YOK, kilit değişmez, 2024 kaydına dokunulmaz.
- İkili (K−2 + K−1, kilit 31.12.2025): ret ayları ["2024-12","2025-12"]; Aralık 2026 [100,45,55]; 191 satırları [60 alacak] + [10 borç (Aralık 2024)] + [5 borç (Aralık 2025)]; 360 −240.
- s206e (iptal Kasım 2026 mahsubundan ÖNCE): Kasım [40,160], Aralık [50,50], bayat ay yok.
- ESKİ VERİ (v2.5.2 gerçek kodla devredilmiş 2027 dosyası; açılış 191 (Aralık 2026) −60, 360 −240; Ocak mahsubu 40/−60/100): Ocak 'Mahsuptan Sonra Değişti' HAYIR; mizan (Ocak–Şubat) 191 0 / 190 0 / 360 −340; Ocak Geri Al → ön izleme [40, −60, 100, uyarı var] → yeniden mahsup [−60, 100]; mizan aynı. 2.5.3'ün kendi devri bu tür veride durur (preflight testi K 31.12.2027 açılışlı / açılışsız).
- Madde 3: 999,99/%20 → 833,33 + 166,66; 100,01/%10 → 90,92 + 9,09; 1,00/%1 → 0,99 + 0,01 (saf ve DB'deki iade satırları); iade başlığı net 925,24 / KDV 175,76 / toplam 1.101,00.
- Madde 4: (P1b'den sonra) TF2 408,00, Gecikmiş 408,00; geri almasız 280,00 / 280,00.

## 6. DERS 59 — 'hangi yanlış kod bu testi geçerdi?'
| Beklenen | Ayırt ettiği yanlış yol |
|---|---|
| ret ayı ["2024-12"] | redo ayını (2026-12) yazan kod → ["2026-12"] (eski kod, mutant a) |
| s206e Kasım 160 | Aralık dışı mahsubun K−2'yi düşmesi → 150 (eski kod) |
| ayrı 191 satırı 'Aralık 2024' 10 | tek etiketsiz satır (mutant b2) ya da 60→50 içine gömme (eski kod) — ikisi de ödenecek 50'yi verir, satır yapısı ayırt eder |
| ikili [10 (2024)] + [5 (2025)] ve 360 −240 | K−2'yi K−1'in Aralık'ına (2025) bırakan kod (mutant c) → 2025-12 fişi bayat, 2026'da tek satır |
| iki Aralık fişinde redo yalnız 2026-12 | 'herhangi sonraki Aralık' (eski) → ['2025-12'] |
| Aralık 2025 fişi sonra → satır yok | her K−2 artığını koşulsuz raporlayan kod (koruyucu; eski ve yeni ikisinde yeşil olmalı) |
| ESKİ VERİ Ocak HAYIR + Geri Al sonrası 100 | açılış artığını yok sayan kod → Ocak EVET, 40 (mutant d, eski kod); artığı iki kez düşen kod → 160 (mizan 191 ≠ 0) |
| 833,33 + 166,66 | KDV'yi önce yuvarlayan kod → 833,32 + 166,67 (mutant e); 100,01 ve 1,00 örnekleri yarım yuvarlama yönünü ayırt eder |
| 408 / 280 çifti | bağı hep bugünkü son kilitle ölçen kod 408'i ama 280'i de 408 yapar; hep bağ günündeki kilitle ölçen kod (bugün) iki yanda 280 — iki test birlikte ayırt eder |

## 7. Mutantlar (/root/destek-ortam/p2b/mut; betik docs/kanit/2026-12-13/p2b-mutantlar.py.txt, koşu p2b-mutant-kos.sh.txt; fark + günlük p2b-mutant-*.diff.txt / .log)
| Mutant | Enjekte | Sonuç |
|---|---|---|
| a | K−2 ret ayı = yeniden yapılacak ay | ÖLDÜ (7 kırmızı, 'reddin ay listesi') |
| b | devir uygulaması K−2 paylarını toplamaz → açılış etiketsiz | ÖLDÜ (4, 'dönem etiketli 191 artığı yok') |
| b2 | ön izleme önceki yılları tek etiketsiz satırda | ÖLDÜ (5, 'iki ayrı satır') |
| c | K−2 K−1'in Aralık mahsubunda düşer | ÖLDÜ (2, ikili + iki Aralık) |
| d | açılış artığı yok sayılır | ÖLDÜ (2, ESKİ VERİ (b) + artık birim testi) |
| e | computeLine KDV'yi önce yuvarlar | ÖLDÜ (2, 83332/16667) |

## 8. KOMŞU LİSTESİ (ders 10 / 60)
- Komut: `git grep -lE "vat-offset|vatOffset|vat_offsets|vat-carry|kdvMahsupSonrasi|yenileAdimi|vatOffsetLines|kdv-mahsup-sonrasi|mahsup-ayirimi|POS_KISMI|kdvMahsupsuzAylar|vatOffsetPrev|kdv-ozeti|Mahsuptan Sonra Değişti|vatOpeningResidue|devir-vat|vat_openings" -- server client test tools | grep -v "^test/bagimsiz/"` → 155 dosya (22 e2e, 28 server/client); liste docs/kanit/2026-12-13/p2b-komsu.txt.
- Madde 3 komşusu (kod değişmedi, yalnız bilgi): `git grep -lE "invoice-math|computeLine|pricesIncludeVat" -- test` → 71 test.
- Bu ajanda koşulan: §4'teki 39 alan dosyası + kaynak tarayıcılar. ANA OTURUMA (ders 60, 41): bütün mutabakat ve güvenilirlik testleri, tam npm test, P2 raporundaki KDV e2e listesi (KDV Özeti / devir e2e'leri), kâhin adımları (`npm run test:kahin-cari`, `npm run test:kahin-defter`). Ortak ayar / yedek alanına yazılmadı → şema kapısı ve geri yükleme yalnız tam testte.

## 9. Ekran görüntüleri
ÇEKİLMEDİ. İstemci kodu değişmedi (yeni etiket sunucudan gelen satır adında: 'İndirilecek KDV (Aralık 2024)'); yeni denetim / düğme yok (ders 57 kapsamı dışı). Ekran yürüyüşü (KDV Özeti › Aralık 2026 ön izlemesi, Yıl Sonu Devri › Ön İzleme cümleleri) ana oturuma — DENENMEYEN.

## 10. P1b'YE
- server/lib/obligation-queue.mjs · bondLockOf · S-K32-TEYIT = A: kilit GERİ alınmışsa ve bağın günü güncel kilidin içindeyse bağ GÜNCEL kilitle (30.06) ölçülür; kilit yalnız ileri gittiyse (31.03 → 31.12) bugünkü 'bağ gününden önceki son kilit' (31.03) kalır. Beklenen sayılar test/kf-guncel-kilit-253.p1b-bekliyor.mjs'te (s160, 15.01.2027 bakışı: TF2 408,00 / Gecikmiş 408,00; geri almasız 280,00 / 280,00). P1b bitince dosya `.test.mjs` adına alınır.

## 11. KULLANICIYA SORULMALI
- Yok (bütün para kuralları KB2-2, S-K2DUS-1, S-P2-ESKI-B, KB2-4, KB2-6, S-K32-TEYIT kararlarıyla yazıldı).

## 12. BAŞ MİMAR KARARI GEREKİYOR
1. plan-reader.mjs alan dışı tek değişiklik (§2 gerekçe: devir ön denetiminin ay tablosu ile KDV Mahsup Fişi listesi TEK hesap — B 241). Öneri: kabul.
2. test/kf-guncel-kilit-253.p1b-bekliyor.mjs adı npm test deseninin (`test/**/*.test.mjs`) DIŞINDA — tam npm test'i P1b'ye kadar kırmızı yapmasın diye. Seçenek: (a) böyle kalsın, P1b'de yeniden adlandırılsın (öneri); (b) `.test.mjs` + `{ todo }` — görev metni 'todo değil' dediği için önerilmez.

## 13. SONRAKİ SÜRÜME
- 2.5.2 açılış artığını taşıyan Ocak mahsubunun ön izleme uyarısı (Geri Al + yeniden mahsupta) hâlâ 'Önceki ayların …' biçiminde; sayı doğru, cümle 'geçen yılın devrinden gelen' diyebilir (görünüm ayrıntısı).
- vatOpeningResidue net eksiyi dönem hücrelerine en yeniden dağıtır; zincirli iki devir açılışı + eski mahsupsuz aylar birlikte olursa dağıtım dönemi seyrek uç durumda farklı etiketlenebilir (toplam aynı). Doğrulanmamış kuşku — test yok.

## 14. DOĞRULANMADI
- Madde 3: kod değişikliği gerekmedi; s207 sürücüsündeki fark sürücünün eşlemesinden (KDV hariç F1'de miktar oranı) — kâhin / sürücü bakımı önerisi (kod değil).
- Madde 4 düzeltmesi P1b'de; 408 testi bugün kırmızı.

## 15. DENENMEYEN
- Ekran yürüyüşü / ekran görüntüsü (§9); e2e (KDV Özeti, devir); Devri Yenile tekrarı; iki kullanıcı aynı anda yeniden mahsup; yarıda kesilen yeniden mahsup; 2.5.1 → 2.5.2 → 2.5.3 zincirli göç (fixture yalnız v2.5.2); alan testlerinin Europe/Istanbul koşusu (yalnız yeni üç dosya iki TZ'de); tam npm test, mutabakat / güvenilirlik (ana oturuma).

## 16. CI listesine eklenecek
- Yeni `.test.mjs` dosyaları (test/devir-p2b-kdv-k2-253.test.mjs, test/p2b-kalemsiz-iade-bolme-253.test.mjs) npm test deseniyle CI'da kendiliğinden koşar; ci-kapi-listesi testi YEŞİL (78/78 içinde) — ek liste değişikliği gerekmedi. P1b'den sonra kf dosyası yeniden adlandırılınca o da desene girer.

## 17. Kılavuz metni önerisi (kılavuza dokunulmadı)
'Yıl sonu devrinde "Mahsuptan Sonra Değişen KDV Ayı Var" uyarısı iki yıl ya da daha eski bir aydaki azalışı gösteriyorsa: devredeceğiniz yılın Aralık mahsubunu Geri Al ile kaldırıp yeniden mahsup edin; azalış bu Aralık mahsubunda ayrı satırla düşülür, aradaki yılların mahsuplarına dokunmanız gerekmez. Aralık mahsubu yoksa önce Aralık mahsubunu yapın.'

## 18. Commit'ler ve yeniden koşu
- 47449cd33 (kod + K−2 / ESKİ VERİ testleri + fixture), f88120ed3 (madde 3 / 4 testleri, rapor taslağı), 53d79f4d4 (ANA YANIT), eedae514e (Kanıt), bu rapor commit'i. Yedek dalı claude/ajan-253-p2b.
- Ana oturum yeniden koşusu (iki TZ):
  - `HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos p2b-yeni -- node --test test/devir-p2b-kdv-k2-253.test.mjs test/p2b-kalemsiz-iade-bolme-253.test.mjs test/devir-p2-kdv-yil-siniri-253.test.mjs` (TZ=UTC ve TZ=Europe/Istanbul)
  - `node --test test/kf-guncel-kilit-253.p1b-bekliyor.mjs` → bugün 1 kırmızı (408), P1b'den sonra yeşil.
  - Eski kod kırmızısı: `git worktree add --detach <yol> t253-p2b-taban`, yeni iki test dosyası + test/fixtures/p2b-v252/ kopyala, aynı komut → 11 kırmızı (nedenler §4).
