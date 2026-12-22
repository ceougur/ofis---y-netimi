ANA YANIT HAZIR: 4b0c9edeb (00:20 UTC, 18.12.2026). KISMİ: 91 yapım kaydının 50'si kapandı, 41'i açık (kapsayan Mevcut Borç kartı + iade iptali; aşağıda 'BAŞ MİMAR KARARI GEREKİYOR').

# 2.5.3 P1b raporu (ajan p1b, yedek dalı claude/ajan-253-p1b2)

## 1. Davranış değişiklikleri (önce → sonra)
- KS41-5 = A / KS42-3 = A: Kartı Kapat görmüş karta yeni Taksit Tahsilatı (ve Silinenler'den geri yükleme, çek) kabul ediliyordu → 409 `plan-closed`, ileti: "Bu taksit kartı kapatıldı (Kartı Kapat); kapalı karta tahsilat girilmez, yeni tahsilat yazılmaz. Parayı cari kartından (taksit kartı seçmeden) tahsilat olarak yazın ya da kartı önce Yeniden Aç ile açın." Var olan tahsilatın düzeltilmesi aynı kalır. Yeniden Aç'tan sonra normal sınırla kabul.
- KS41-3 = A: kilit yokken tam iade, kart seçilmeden alınmış parayla ödenmiş taksiti de kesiyordu (kart Toplam 0) → ödenmiş kısım kartta kalır (AB2: Toplam 300 / Kalan 0; AB4: 150 / 0). Bakiye değişmez.
- KS41-1 = B (ve KS42-2'nin "iade belgesinde açık 0" kısmı): taksitli faturanın (fatura kendi kartlı) iadesinden artan, iade belgesinde açık görünüyordu (ör. 100) → iade belgesinde açık 0; artan bağsız alacak (avans) olarak kuyrukta kalır. Bakiye, gecikmiş ve K1 dağıtımı değişmez; yalnızca gösterim değişir.
- S-K32-TEYIT = A (kf): kilit geri alınmışsa (son adım geri alma) ve bağın günü güncel kilidin içindeyse Kapatılacak Fatura ve kart tahsilatı bağları GÜNCEL kilitle ölçülür (s160: TF2 280 → 408). İade ve Mahsup Et yazılış kilidinde kalır (KB2-6 = B).
- BM-253-P345E-WA: devirli dosyada devrin açılış satırı tutar 0 ise {Son Ödeme}'de '01.01.2027 · 0,00 TL' gidiyordu → sayılmaz. Tutarı > 0 olan açılış satırı ve öbür satırlar aynı kalır.
- Muhasebe fişi değişmedi. Göç, ayar ve yedek alanı yok.

## 2. Değişen dosyalar
- server/routes/plans.mjs: assertRoom, kapalı kart reddi.
- server/routes/invoices.mjs: cardMoneyPaid; ownCard küçültme tabanı (floor); writeIssued yazım öncesi taban.
- server/lib/obligation-queue.mjs: rolledBackOf, lockAtOf.rolledBack, bagLockOf (sıra 3 bağı ve kart tahsilatı); assemble içinde ownCardReturn (iade belgesinin açığı).
- server/routes/whatsapp.mjs: paymentLinesOf yardımcısı.
- test/p1b-iade-taksit-253.test.mjs (yeni, 7 hücre).
- test/kf-guncel-kilit-253.test.mjs (git mv ile alındı).
- test/devir-p345e-matris-253.test.mjs: SON_TAHSILAT_BILINEN → SON_TAHSILAT_HICBIR; M21 "kart 300" beklenen ret.

## 3. Madde tablosu
| Madde | Durum | Kanıt |
|---|---|---|
| KS41-5 / KS42-3 | YAPILDI (k42-06 10 + k43-03 8 kayıt kapandı) | hücre (C), mutant m1 |
| KS41-3 | YAPILDI (k42-04 2, k40-02/03/04 6, d82 TFP 1) | hücreler (A) AB2 / AB4, mutant m2 |
| KS41-1 / KS42-2 (iade açığı, kendi kartlı fatura) | YAPILDI (k40-05..08 12, k42-01 8, d82 SIR 3) | hücre (B), mutant m3 |
| KS41-4 | iş yok: S118 B aynen (yapım listesinde kaydı yok) | — |
| KS41-2 / KS42-1 / KS42-2 (kapsayan Mevcut Borç kartı) | YAPILMADI — taslak birleşmedi (§9) | k40-16/17, k42-02, k42-03, k43-01, k43-02: 35 kayıt açık |
| KS43-1 / KS43-2 / KS44-1 | YAPILMADI (k44-01 3, k45-01 1 açık; k43-04 kapsayan kart taslağına bağlı) | — |
| kf (S-K32-TEYIT = A) | YAPILDI; test adı .test.mjs, 2/2 | mutant m4; ÇELİŞKİ d78 (§9) |
| B 259 devirli kart | DOĞRULANMADI, kod yok | §11 |
| WhatsApp {Son Ödeme} | YAPILDI; istisna kalktı; hücreler tutar 0 / > 0 | matris iki TZ, (D1) / (D2), mutant m5 |

## 4. Kırmızı / yeşil (eski kod: worktree t253-p1b-taban2 + yalnız yeni test dosyası)
- (A) AB2: eski kodda toplam 0 (beklenen 30000). AB4: toplam 0 (beklenen 15000). Neden: KS41-3'ün B'si (kart 0). AB5 (kendi kart tahsilatı) eski kodda da yeşil; koruma hücresi.
- (B): eski kodda iadeAcik 10000 (beklenen 0). Neden: artan iade açığı (KS41-1'in A'sı).
- (C): eski kodda 200 (beklenen 409). Neden: kapalı karta kabul.
- (D1) / (D2): eski kodda yardımcı yok, nedeni 'paymentLinesOf yok'. Anlamsal kırmızı matristedir: eski kodda SON_TAHSILAT_HICBIR hücreleri '01.01.2027 · 0,00 TL'.
- kf 408: eski kodda 280 (p2b raporu; mutant m4 aynı nedenle kırmızı).
- Yeni kod: p1b 7/7 UTC + 7/7 Europe/Istanbul; matris 23/23 iki TZ; kf 2/2.

## 5. Kabul sayıları
- Komşular (71 dosya; P1, p0, p4a, matris, kf, p1b, alan testleri, kaynak tarayıcıları): UTC 788/788, Europe/Istanbul 788/788, atlanan 0. Kanıt: docs/kanit/2026-12-17/p1b2-komsu-*.
- Kâhin sürücüsü 184 senaryo, eski ↔ yeni program değerleri karşılaştırıldı:
  - 50 P1b kaydı kapandı.
  - 6 BİLİNEN kaydı kapandı: BILINEN.json, BM-KC40-K2, k40-09..14 `k1:kart:fatura:FUB2:toplam`, önce 0 → sonra 30000 = kâhin. KS41-3'ün doğal sonucu; listeden silinmeli (ana oturum).
  - 1 senaryo kâhinden uzaklaştı: d78 (§9).
  - Kâhinsiz alan değişimleri: k42-06 / k43-03 adım http / neden.
  - Başka değişen değer YOK.
- Matrisin BİLİNEN FARK listesi (P01 / M45 / D02) değişmedi (matris yeşil).

## 6. DERS 59
| Hücre | Bu testi geçen yanlış kod? |
|---|---|
| (A) AB2 / AB4 | Kartı 0'a kesen kod: toplam 0, kırmızı. Artanı iade belgesinde açık bırakan: iadeAcik > 0, kırmızı. Bakiye iki yolda aynı; toplam ayırır. |
| (B) | Artanı açık yazan: 100, kırmızı. Kartı küçülten: 600, kırmızı. Bakiye ayırt etmez. |
| (C) | Kapalı karta kabul eden: 200 ve kayıt +1, kırmızı. Yeniden Aç'ı görmeyen: 409, kırmızı. |
| (D1) / (D2) | Açılışı sayan: D1 kırmızı. Bütün açılışları atan: D2 kırmızı. |
| kf | Yazılış kilidi: 280, kırmızı. Her durumda güncel kilit: geri almasız testte 408, kırmızı. |

## 7. Mutantlar (hepsi öldü; kayıtlar docs/kanit/2026-12-17/p1b2-mutant-*)
- m1: KS41-5 kontrolü kapatıldı → (C) kırmızı.
- m2: KS41-3 tabanı 0 (kart 0'a) → (A) AB2 / AB4 kırmızı.
- m3: KS41-1 artanı iade açığı → (B) kırmızı.
- m4: kf bağ kilidi eski kilit (bondLock) → kf 408 kırmızı.
- m5: WhatsApp açılış satırını sayar → (D1) kırmızı.
- Görevdeki "KS41-2 sınırı kartın Toplam'ı" mutantı uygulanamadı (KS41-2 kodlanmadı); yerine m1 kullanıldı.

## 8. KOMŞU LİSTESİ
Komut: `git grep -l -E "routes/plans\.mjs|routes/invoices\.mjs|obligation-queue\.mjs|routes/whatsapp\.mjs|routes/accounts\.mjs" -- 'test/*.test.mjs'`, ayrıca P1 / p0 / p4a / kf / p1b / matris ve beş kaynak tarayıcısı. Liste: docs/kanit/2026-12-17/p1b2-komsu-listesi.txt.

HIZ — sıcak yollara eklenen okuma:
- Cari kartı, Cari Listesi, kart listesi ve kuyrukta yeni okuma yok. assemble'daki ownCardReturn bellekteki haritalardan okur.
- Yazma yolunda (iade yazımı) ek okuma var: cardMoneyPaid carinin kuyruğunu bir kez okur. Aynı işlemde zaten kurulan obligationsOf önbelleği kullanılır.
- Ölçüm yapılmadı (DENENMEYEN).

## 9. BAŞ MİMAR KARARI GEREKİYOR
1. **d78 ↔ kf çelişkisi.**
   - Cari kâhininin d78 senaryosu (KARARLAR §47 Y35-12, S-K3-2 = A, 2.5.2) s160 ile AYNI veride TF2 280 bekliyor. S-K32-TEYIT = A (kf testi) aynı veride 408 bekliyor.
   - Kod 408 veriyor: d78'de 6 anahtar kâhinden uzaklaştı (k2 TF2 açık / gösterilen / liste, cari T gecikmiş, takvim; ilk okumadaki tutarlar 28000 → 40800).
   - Öneri: cari kâhini bakımı. d78 k2 beklentisi S-K32-TEYIT = A ile 408'e çevrilir (kullanıcının sonraki kararı önceki S-K3-2 okumasını aşar); o zamana kadar d78 anahtarları yapım listesine.
2. **KS41-2 / KS42-1 / KS42-2 (kapsayan Mevcut Borç kartı, 35 kayıt).**
   - Taslak yapıldı ve birleştirilmedi; yaması docs/kanit/2026-12-17/p1b2-ks41-2-kapsayan-kart-taslak.patch.
   - Taslağın içeriği: trimCovers `keep`; iade belgesine `keptCovers`; assertRoom sınıfta görünen Kalan sınırı ve açık ret iletisi; kuyrukta sınıf kartlarında iade / kırpılmış payın 'İade ile Kapanan' sayılması.
   - Taslakla 43 / 49 kayıt kapandı, ama şunlar kaldı ya da bozuldu:
     - k43-04'te (kilit kalkar) kart 900 kalıyor, kâhin 600 bekliyor. KS42-4 = A: kilit kalkınca kart iade kaydına göre küçülür. Bunun için kapsayan kartın ÖDENMİŞ kısmının altına inen küçültme gerekiyor; shrinkPlan buna izin vermiyor.
     - 'Fazlasını Avans Yaz'lı kartta 'Tahsil Edilen' 600 çıkıyor, KS43-1 = A 700 istiyor.
     - k43-02 A2'de iade belgesi açık 100 çıkıyor.
   - Bu yüzden geri alındı: kâhinin geçen senaryosunu bozmamak için.
   - Gereken karar: kapsayan kartın kilit kalkınca ödenmişin altına küçültülmesi (kart Toplam < Ödenen, fazla avans) plans.mjs'in küçültme yolunda yeni bir dal ister. Ayrı tur önerilir; taslak başlangıç noktasıdır.
3. **KS43-2 / KS44-1 (iade iptali: k44-01, k45-01)** kodlanmadı; aynı turda ele alınmalı.

## 10. KULLANICIYA SORULMALI
- kf ara durumu (uç): kilit geri alınıp sonra yeniden İLERİ alınırsa (ör. 31.12 → 30.06 → 30.09) ve bağ güncel kilidin içindeyse kod geri almasız kuralı (S-T4-1-K-İ) uygular.
  - A: son adım geri alma değilse yazılış kilidi (kodun bugünkü hâli, ÖNERİ).
  - B: geçmişte herhangi bir geri alma varsa güncel kilit.
  - C: Uç durum böyle kalsın (BİLİNEN SINIR).

## 11. DOĞRULANMADI
- B 259 (devirli kartın kendi Kalan'ı Cari Listesi / kart listesinde): devirli / devirsiz eş testiyle yeniden üretmeyi denemedim; kod yazılmadı. Matrisin yeşili bunun kanıtı sayılmaz.

## 12. SONRAKİ SÜRÜME / DENENMEYEN / CI
- SONRAKİ SÜRÜME: yok.
- DENENMEYEN:
  - Hız ölçümü.
  - Ekran yürüyüşü ve ekran görüntüsü (iade belgesi açığı ve kapalı kart iletisi ekranda okunmadı).
  - Tam npm test.
  - Devirli dosyada kapalı kart iletisi (matris M21 iki dosyada da aynı iletiyi gösteriyor).
- Ortam: komşu koşusu başlarken yük 10,7 / 4 çekirdekti (eski kod sürücüsüyle çakıştı). Sonuçlar geçerli, ölçüm yok.
- CI listesine eklenecek e2e: yok (yeni dosya test/*.test.mjs, npm deseni içinde).
- Kılavuz önerisi: "Kapatılmış (Kartı Kapat) taksit kartına tahsilat yazılmaz; önce kartı Yeniden Aç ile açın ya da tahsilatı cari kartından kart seçmeden yazın. Taksitli faturanın iadesi kartın açığını aşarsa artan carinin avansı olur; iade belgesinde açık görünmez."

## 13. Commit'ler
4fa20d35f, 2d9f2974b, f782278f7, 4b0c9edeb (Kanıt), ve bu rapor commit'i.

Yeniden koşu komutları (TMPDIR / HUKUK_LICENSE_URL / yuk-kilit.sh ile):
- `node --test test/p1b-iade-taksit-253.test.mjs test/kf-guncel-kilit-253.test.mjs test/devir-p345e-matris-253.test.mjs` (TZ=UTC ve TZ=Europe/Istanbul)
- `node test/bagimsiz/cari/kos.mjs test/bagimsiz/cari/senaryolar/*.json --mutasyonsuz --cikti <dir>`
- Yapım listesi yeniden üretilmeli (50 kayıt kapandı) ve BILINEN.json'dan k40-09..14 FUB2 toplam kayıtları silinmeli.
