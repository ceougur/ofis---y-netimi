# KB-2b raporu — muhasebe / devir kâhini bakımı 21 / K-D 9 (2.5.3; kodu görmeyen ajan; taslak, adım adım commit'lenir)

ANA YANIT HAZIR: bf7d66eb6 (model + elle senaryolar + öz test; kanıt b65d83567) (09:20 UTC). SON HÂL: 75e185963 (kapsam düzeltmesi c3caebc02 + B199 çapası 133517759; öz test iki TZ 422 / 422, kanıt 738847cec) (15:55 UTC)

**Sonuç (ana yanıt):** Kararlar kb2-1 … kb2-6 ve S-KSEML-1 = A modele işlendi; kb2-1, kb2-3, kb2-5 "zaten var" (yeni senaryolarla belgelendi), kb2-2'nin DURMA'sı, kb2-4'ün bölme kuralı
(yardımcı + değişmez), kb2-6'nın güncel kilidi (yalnız Kapatılacak Fatura ve kart tahsilatı bağında) ve Mahsup Et açık sınırı (RET `MAHSUP_ACIK_ASIMI`) kodlandı. Öz test iki TZ'de 418 / 418 yeşil;
eski kâhinde yeni testlerin 10 / 15'i kırmızı (beklenen nedenlerle), 5'i "zaten var" yeşili. Değişen eski beklentiler elle yeniden hesaplandı: s67, s73, s160 (güncel kilit), s138a / s138b /
s149a / s149b / s149c / s159 (Mahsup Et RET); G3'te başka değişen anahtar yok (257 ortak senaryo). Tek açık okuma: kb2-2'de K−2 azalışını DÜŞEN FİŞ (KULLANICIYA SORULMALI 1; o alanda SUS); ayrıca
s160'ın bakım 15 beklentisi (S-K3-2 = A, 280) yeni kararla 408 oldu — teyit (KULLANICIYA SORULMALI 2). Yeni mutantlar (B190 … B19F, 16) iki TZ'de öldü; TAM mutasyon (UTC, 482) 479 öldü, sağ
kalan 3 (KD2-03, KD3-05, B149b) bu bakımın kendi kapsam kaybıydı → s211a / s211b + iki birim testi eklendi, üçü de öldü (p7). Bu sırada yedekten gelen açığı aşan Mahsup Et'in kararda
olmadığı görüldü → SUS (İ21-7 × S20) + KULLANICIYA SORULMALI 3.

Başlangıç: 12.12.2026 08:09 UTC. Taban 974436858 (kâhin klasörünün son commit'i 9b1c6e319 — doğrulandı). Ortam: yük 0,39 / 4 çekirdek, bellek boş 14 GB, disk boş 16 GB.

## Durum
- İş 0 (kural başına yorum, koddan önce): README "Kâhin bakımı 21 / K-D 9" → İ21-1 … İ21-9 — commit'lendi (b1a62bea2).
- İş 2: elle senaryolar s205 … s210c + BakimB21, beklenenler model değişmeden ÖNCE (2e47d2150).
- İş 4 (eski kâhin kırmızısı, iki TZ): 15 test, 10 kırmızı, 5 yeşil ("zaten var") — kanıt dff4040a4.
- İş 1: model değişiklikleri + eski beklentilerin elle yeniden hesabı (bf7d66eb6); öz test iki TZ 418 / 418.
- Yeni mutant aralığı 467:482 iki TZ: 15 / 15 öldü (5e5f4f3e3); G3 elle + rastgele bitti (94e390d4b).
- TAM mutasyon UTC 5 parça bitti (2f4171ab2 … f06912e2d): 482 mutantın 479'u öldü; sağ kalan 3 (KD2-03, KD3-05, B149b) bu bakımın kendi kapsam kaybı → s211a / s211b + iki B21 testi + yedek SUS'u (İ21-7 × S20) ve mutant B19F eklendi (c3caebc02).
- Öz test c3caebc02 iki TZ 422 / 422 (kanıt 738847cec; İstanbul koşusu sürerken yalnız rapor dosyası commit'lendi — kanıttaki commit 96f9670). Hedefli mutant denemesi p6 KOŞMADI: B199'un çapası
  yeni `yedek` bağımsız değişkeniyle eskimişti (araç baştan reddetti) → 133517759 ile düzeltildi (anlamı aynı; bütün 483 çapa tek tek denetlendi); p7: KD2-03, KD3-05, KD3-05b, B149b, B199, B19F UTC +
  B19F İstanbul — hepsi ÖLDÜ (75e185963).
- DURAKLATILDI (kullanıcı, kullanım sınırı) ~12:30 – 15:53 UTC; koşular bitmişti, kayıp yok; DEVAM'da kanıt commit'lendi.
- SÜREN KOŞU: yok.

## 2. Madde madde yorum (README İ21-1 … İ21-9 + "Kod sırasında netleşen")
- **1.1 kb2-1 = A — zaten var** (M8-4 / §4 (10)); model değişmedi. Yeni s205 (devirsiz, adımsız: Aralık mahsubundan sonra Aralık alışı İPTAL, Ocak mahsubu): Ocak 360 alacak 40,00, 191 bakiyesi −60,00. TEK okuma.
- **1.2 kb2-2 = A — DURMA kodlandı, DÜŞEN FİŞ İKİ OKUMA.** (i) K−2 ve öncesinin kendi etkin mahsubu olan ayında 191 etiketi eksi → RET `DEVIR_KDV_MAHSUBU`, `aylar` azalışın ayı (K / K−1 aylarıyla tek liste) — bakım 20'nin SUS'u kalktı (s206: aylar ["2024-12"]). (ii) Azalışı hangi Aralık mahsubu düşer: (A) devredilen yılın (K) Aralık'ı — kararın kendi sözü; (B) azalışın izleyen yılının Aralık'ı — İ20-3 (ii)'nin yazılı biçimi; K−1'de ikisi çakışıyordu, K−2'de ayrılır → yalnız düşen fiş alanlarında SUS: (s1) Aralık mahsubu yazılırken Y−2 ve öncesinin düşülmemiş azalışı; (s2) devirde K'den önceki yılın Aralık mahsubu önceki yıl azalışı içeriyorsa. KULLANICIYA SORULMALI 1.
- **1.3 kb2-3 = B — zaten var** (İ16-2 / s189). TEK okuma.
- **1.4 kb2-4 = A — TEK okuma.** Dilde bölme yolu yok (§5: alan eklenmedi); kural `kalemsiz_iade_bol(toplam, oran)` (matrah = yuvarla(toplam ÷ (1 + oran)), G-1 yarım yukarı; KDV = toplam − matrah) + `KDV_ORANLARI` (0, 1, 8, 10, 18, 20) ve öz testte DEĞİŞMEZ (40 elle kalemsiz iadenin her biri bir yasal orana uyuyor). Gerekçe: yarım kuruş yönü kitabın G-1'iyle aynı; tek oranlı iade için başka okuma yok. s207: 999,99 / %20 → 833,33 + 166,66.
- **1.5 kb2-5 = A — zaten var** (İ20-3 (ii)); s208 / s208d: K'nin yalnız Kasım mahsubu varken K−1 artığı → RET ["2025-12"]; hareketsiz Aralık mahsubundan sonra devir geçer. İleti metni kâhinde yok (SÜRÜCÜ İÇİN 2).
- **1.6 kb2-6 = B + BAŞ MİMAR 12.12 — TEK okuma.** GÜNCEL kilit YALNIZ tahsilat / ödeme kuyruk kaleminin `fatura:` (Kapatılacak Fatura) ya da `kart:` (taksit kartı — kart tahsilatı, ödeme yönü dahil) bağında; Excel'in önceden ödenen kalemi bağ değil (hariç). İade ayırması / küçültmesi, Mahsup Et, fatura kartı açılışı, S19 AYNEN (yazılış). Gerekçe: "kart tahsilatı" kâhinin dilinde `taksit_karti` alanıyla tek karşılık; fatura kartı açılışı kararda adı geçmeyen bağ. Değişen eski beklentiler: s67, s73, s160 (G3).
- **§2 S-KSEML-1 = A + BAŞ MİMAR 04.12 — TEK okuma.** Mahsup Et girildiği anda (o ana kadar yazılmış bütün kayıtlar; bakış tarihi = Mahsup Et tarihi ile en geç kayıt tarihinin büyüğü; Açık Faturalar = fatura görünümü, karar (5)) tutar > fatura1 ya da fatura2 açığı → RET `MAHSUP_ACIK_ASIMI`. S-K3-1 sırası KABUL (s210b). Kod sırasında çıkan iki okuma koruması: devirli dosyada Açık Faturalar'ın kendisi KD3-17 (iv) sorusunu taşıdığından devirli ↔ devirsiz RET / KABUL'de ayrışırsa SUS (B16 tohumu, B16 kısmen açık testi); S213 caride SUS. Değişen eski beklentiler: s138a / s138b / s149a / s149b / s149c / s159 (KABUL → RET), KD3 rastgele tohum 13 (iki RET), ST21 birim testi (S-K3-1 sırasına alındı, sayılar aynı).
- **Cari kâhiniyle fark (Y34-4 satırlarıyla; AYRI yazıldı):** ölçü aynı (adım anı, iki belge, netleşmesiz belge durumu). Fark: bu kâhinde devirli dosyada KD3-AF ayrışmasında SUS (cari kâhininin satırlarında devir sınıfı yok — okunmadı); cari kâhininde tanımsız cari / belge `sus_dkm`, bende belge bulunamazsa denetim atlanır (dilde böyle senaryo yok).

## 3. SÜRÜCÜ İÇİN
README "SÜRÜCÜ İÇİN (bakım 21)" 1–5: kalemsiz iade bölmesi sürücüde ayrıca (örnekler TL: 999,99/%20 → 833,33 + 166,66; 100,01/%10 → 90,92 + 9,09; 1,00/%1 → 0,99 + 0,01); kb2-5 ileti metni; kart tahsilatı = `taksit_karti` alanı; `MAHSUP_ACIK_ASIMI` + yazılış sırası; yeni SUS alanları (s1), (s2), KD3-AF, S213.

## 4. SUS'tan çıkan / SUS'a dönen anahtarlar
- **SUS'tan ÇIKAN:** devirde K−2 ve öncesinin mahsuplu ayında düşülmemiş azalış (bakım 20 İ20-3 SUS (2)) → `redler` (`DEVIR_KDV_MAHSUBU`), `redler/0/aylar` (s206: ["2024-12"]).
- **SUS'a DÖNEN (yeni, c3caebc02):** "İ21-7 × S20" — yedekten (`yedekten`) gelen, girildiği anki açığı aşan Mahsup Et (bundan önce RET veriyordu; S20 A "eski veri aynen" ile çelişki → KULLANICIYA SORULMALI 3). Açığı aşmayan yedek kaydı KABUL.
- **SUS'a DÖNEN (yeni):** (s1) Y−2 ve öncesinin düşülmemiş mahsuplu azalışı varken Aralık mahsubu (fiş ve sonrası); (s2) devirde K'den önceki yılın etkin Aralık mahsubu `onceki_yil_azalis` taşıyorsa (devir ve sonrası); Mahsup Et: devirli ↔ devirsiz Açık Faturalar RET / KABUL'de ayrışıyorsa ("İ21-7 × KD3-AF") ya da Değersiz yazılmış şüpheli faturalı caride ("İ21-7 × S213"). Rastgele tohum B16 (19) ve `test_B16_devirli_mahsup_kismen_acik_belge_susar` SUS'u bu yoldan (önceki İ16-13 SUS'unun yerine).

## 5. Yeni / değişen elle senaryolar ve DERS 59 TABLOSU
| Test | Beklenen (ELLE) | Ayırt ettiği yanlış yollar | Ayırt edemediği ve nedeni |
|---|---|---|---|
| s205 (devirsiz, adımsız) | Ocak mahsubu sonrası 360 alacak 40,00, bakiye −280,00; 191 bakiye −60,00; 391 / 190 0 | kb2-1 B (Ocak mahsubu Aralık'ın azalan artığını ekler: 360 alacağı 100,00, 191 0) | Aralık mahsubunu Geri Al'ıp yeniden yapan yol (senaryo o adımı içermez — S4 A zaten başka senaryoda) |
| s206 | devir RET `DEVIR_KDV_MAHSUBU`, aylar ["2024-12"] | K−1'e sınırlı durdurma (redler [] — B191); bakım 20 SUS'u (AssertionError — B190) | düşen fiş (devir durduğu için fiş yazılmıyor; iki okuma SUS — s1 / s2 birim testleri) |
| s207 | mizan 610 borç 833,33; 191 borç 166,66; 120 alacak 999,99; devir açılışı 120 1.400,01, 360 −233,34, 590 −1.166,67; açık kalemler F1 200,01, F2 1.200,00 | KDV önce yuvarlanan bölme (833,32 + 166,67 — B194) ve yarım kuruş aşağı (B195): değişmez testinde s207'nin (M, K)'si hiçbir orana uymaz | kâhin dilinde bölme yok — programın kendi bölmesi sürücüde (SÜRÜCÜ İÇİN 1) |
| s208 / s208d | önce RET ["2025-12"]; hareketsiz Aralık mahsubundan sonra devir geçer; açılış 120 1.320, 320 −340, 360 −180, 590 −800 | kb2-5 B (K'nin son yapılmış mahsubu — Kasım — K−1 artığını düşer: ilk devir geçer) | ileti metni (kâhinde alan yok) |
| s209 (üç bağ) | C3 (Kapatılacak Fatura, güncel kilit): 31.01 kilidinden sonra açık kalem KT −100 (05.02) + kilit notu KT → KF1 100; C1 (iade küçültmesi, yazılış): gecikmiş 200, kart 3 × 200 kalan 200; C2 (Mahsup Et, yazılış): açık S1 400 + S2 150, gecikmiş 400 | yazılış kilidi Kapatılacak Fatura'da da (B197 — ak3b KP kalır, not yok); güncel kilit her bağda (B196 — C1 kartı / C2 Mahsup Et değişir) | fatura kartı açılışının ölçüsü ayrı senaryoda değil (iade ve Mahsup Et sınıfıyla aynı kod yolu) |
| s209k (kart tahsilatı) | 31.01 kilidinden sonra açık kalem KT −150 (05.02), gecikmiş 0, 120|C1 −150 | kart bağı yazılış kilidinde (B198) | ödeme yönlü kart bağı ayrı senaryoda değil (aynı kod yolu; tek okuma) |
| s210a | RET `MAHSUP_ACIK_ASIMI`; Açık Faturalar MA1 −100; açık kalem MA1 −100 | sınır yok / "bağlar önce" (B199 — kabul, MA1 0) | Mahsup Et'in tarihindeki görünüm (B19C) — bu veride tahsilat Mahsup Et'ten önce tarihli; birim testi (30.11 tahsilatı) ayırır |
| s210b | KABUL; Açık Faturalar []; açık kalem MT −100 (20.11) | sırayı görmeyen kod (B19B — sonradan yazılan tahsilat Mahsup Et'i düşürür: RET) | — |
| s210c | RET; Açık Faturalar MF1 100 | sınır yalnız satış belgesinde (B19A — alış tarafı denetlenmez: kabul) | — |
| B21 birim testleri | (s1) / (s2) SUS; bölme örnekleri; değişmez n ≥ 40; Mahsup Et 30.11 tahsilatı → RET, 40 + 60 → KABUL, 60,01 → RET | B192 / B193 (SUS yok); B194 / B195; B19C (tarih görünümü) | — |
| s67 / s73 (değişen) | g2b 100 → 0, not2b [T2 → F2 100]; s73 hat_b C2 çıkar | yazılış kilidi (B197) | güncel kilit her bağda (B196) bu veride aynı sayı — s209 ayırır |
| s160 (değişen) | Açık Faturalar / gecikmiş TF2 280 → 408 | yazılış kilidi (B197) | — (KULLANICIYA SORULMALI 2 — teyit) |
| s211a (s149a verisi, S-K3-1 sırası) | KABUL; ak1 A2 −150 (08.01); devirde açık kalem S1 150 (vade 30.11), cari C3 bakiye 0 / açılış −150, net satır C3 −150, ekstre iki satır | sırayı görmeyen sınır (B19B: RET); ayırmayan devir (KD3-05 / KD3-05b) | — |
| s211b (s138a verisi, S-K3-1 sırası) | KABUL; g1 100, g2 0; ak A2 −50 (10.12); devir açık kalem S1 150, 120|C3 100, açılış −50 | B19B; yeni yıl kuyruğunda ayırmayan kod (KD2-03) | — |
| B21 devirden önce Mahsup Et / yedek | devirsiz gecikmiş 250,00, redler []; devirli İ16-13 SUS; yedekte açığı aşan → SUS, aşmayan → KABUL | B149b (İ16-13 susmaz), B19F (yedek RET) | — |
| s138a / s138b / s149a / s149b / s149c / s159 (değişen) | RET; s138: Açık Faturalar [S3 100, A2 −150], açık kalem A2 −50; s149: A2 −150, devirde C3 yok; s159: Açık Faturalar MHF3 100 | sınır yok (B199) | — |

## 9. KULLANICIYA SORULMALI
1. **S-K2DUS-1 (kb2-2 düşen fiş — KAPAMA / KDV, ders 43).** K−2 ve öncesinin mahsuplu ayında düşülmemiş İndirilecek KDV azalışı devri durduruyor (kb2-2 = A, kodlandı). Azalışı hangi mahsup
   DÜŞER? Örnek (s206 verisi): 2024 Aralık mahsubundan SONRA 2024 Aralık'ının alış faturası (KDV 10,00) iptal edildi → 2024-12 dönemli 191 artığı −10,00; 2026 devri RET ["2024-12"].
   - A (ÖNERİ): devredilen yılın (2026) Aralık mahsubu düşer — fişe "Al 191 10,00 (dönem 2024-12)" eklenir, 2026 Aralık'ın ödenecek KDV'si (360) 10,00 artar; 2025 fişleri değişmez.
     Gerekçe: S-O1K-1 = A'nın kendi sözü "devredilen yılın son mahsubunda düşülür"; tek düzeltme yeri, kilitli 2025'e dokunmaz.
   - B: azalışın izleyen yılının (2025) Aralık mahsubu düşer — 2025 Aralık fişine aynı satır, 2025'in 360'ı 10,00 artar (2025 kilitliyse önce kilit açılır); 2026 Aralık fişi değişmez.
   - C: Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin bu alanda susar (devir durur, düşen fiş karşılaştırılmaz).
   Yaygın programlarda: okunmadı. Kâhin şimdi: devir RET kesin; (s1) / (s2) alanlarında SUS.
2. **S-K32-TEYIT (s160 — kb2-6 = B'nin bakım 15 kararına etkisi; KAPAMA, teyit).** Veri: TF 350,40 (01.03), Borç TB 1.245,40 (05.03, vade 19.02.2027), iade 175,20, 15.03 bağsız tahsilat 175,20, TF2 408,00
   (22.03); kilit 31.03; 15.05 Kapatılacak Fatura (TF) bağlı tahsilat 128,00; kilit 31.12'ye ilerler, sonra 30.06'ya geri alınır. 15.01.2027 Açık Faturalar / gecikmiş:
   - A (ÖNERİ; kodlandı — kb2-6 = B "güncel kilit"): güncel kilit 30.06 bağın gününü kapsar → bağ 15.03 bağsız kapanıştan 128'i geri alır; serbest kalan 128 15.03'te Borç TB'ye → TF2 408,00 açık,
     gecikmiş 408,00.
   - B (bakım 15 S-K3-2 = A'nın sayısı): bağın sınırı geri alınmamış en eski kilit (31.03) → 128 bağsız gibi TF2'ye → TF2 280,00, gecikmiş 280,00.
   - C: Uç durum böyle kalsın (BİLİNEN SINIR).
   Yaygın programlarda: okunmadı. Not: BAŞ MİMAR KARARI 12.12 s160'ı "daraltılmış kuralla yeniden okunacak" testler arasında saydı; kâhin A'yı uyguladı.

3. **S-KSEML-S20 (Mahsup Et açık sınırı × yedekten / eski sürümden gelen veri — KAPAMA, uç durum).** S-KSEML-1 = A Mahsup Et'i girildiği anda açığı aşıyorsa reddediyor; S20 A (Y15) yedekten /
   eski sürümden gelen veriyi "aynen" kabul ediyor. Örnek (B21 birim testi, ELLE): C1'e F1 100,00 satış (01.11), 10.11 bağsız nakit tahsilat 100,00 (F1'i kapatır), A1 100,00 alış (12.11);
   yedekte 20.11 tarihli 100,00'lık Mahsup Et (F1 ↔ A1) var → yazıldığı anda F1'in açığı 0, Mahsup Et 100,00 açığı aşıyor.
   - A: yedekteki bu Mahsup Et de reddedilir (geri yükleme o kaydı almaz ya da durup "Mahsup Et açığı aşıyor" cümlesini yazar); A1 100,00 açık kalır.
   - B (ÖNERİ): yedek aynen korunur (S20 A); kural yalnız yeni girilen Mahsup Et'te; A1 Mahsup Et'le kapanır. F1 tarafının görünümü (tahsilat 100,00 bağsız artık mı, F1 fazla kapanış mı) kararda
     yok — B seçilirse o da sorulur.
   - C: Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin bu alanda susar.
   Gerekçe (B): eski sürümde kurala tabi olmadan girilmiş veriyi geri yüklemede reddetmek kullanıcının yedeğini açılmaz kılar; yaygın programlar: okunmadı. Kâhin şimdi: SUS.

## 10. BAŞ MİMAR KARARI GEREKİYOR
- (değerlendirmeye) İ21-7 × KD3-AF: Mahsup Et sınırını devirli dosyada Açık Faturalar'ın devirli ↔ devirsiz ayrışmasında SUSTURDUM (KD3-17 (iv) açık sorusu çözülmeden ölçü iki okumalı). KD3-17 (iv) yanıtlanınca
  (öneri a: devir açık faturayı fatura görünümü kalanıyla taşır) SUS kalkar. Başka mimari seçim yok.

## 11. SONRAKİ SÜRÜME
- (kapandı, c3caebc02) s149a / s138a'nın S-K3-1 sıralı eşi eklendi (s211a / s211b).
- Rastgele üreticinin S-T2-1 ekleri (KD3 tohum 13) artık Mahsup Et'i bağsız tahsilattan SONRA girdiği için RET'e düşüyor — S-T5-1 ayırması rastgele akışta oluşmuyor; üretici §4 gereği değişmedi
  (ek S-K3-1 sırasına alınabilir). Programın davranışını değiştirmez.

## 12. DOĞRULANMADI
- Cari kâhininin Y34-4 satırlarında devirli dosya sınıfı (KD3-AF karşılığı) var mı — satırların dışını okumadım.
- Programın kalemsiz iade bölmesi (dilde yol yok) — sürücüde.

## 13. DENENMEYEN
- kb2-5 ileti metni; ödeme yönlü kart tahsilatı bağının ayrı senaryosu; fatura kartı açılışının güncel / yazılış ayrımı ayrı senaryoda (kod yolu iade / Mahsup Et ile ortak — B196 sınar);
  (s1) / (s2) SUS'larının elle senaryosu (birim testleri var); Mahsup Et sınırının S213 SUS'u (senaryo yok — Değersiz yazılmış şüpheli fatura + Mahsup Et); TAM mutasyonun İstanbul TZ'si (ana oturum);
  TAM mutasyon c3caebc02 üstünde yeniden koşulmadı — yalnız sağ kalan 3 mutant + B19F hedefli (değişiklik yalnız yeni senaryo / test ve modelde yedek SUS dalı; öbür mutantların öldürücü testleri değişmedi).

## 16. Ana oturumun yeniden koşacağı komutlar
```
cd <worktree> && TZ=UTC python3 -I -B test/bagimsiz/muhasebe/test_model.py
cd <worktree> && TZ=Europe/Istanbul python3 -I -B test/bagimsiz/muhasebe/test_model.py
cd <worktree> && TZ=UTC MUTASYON_ARALIK=467:483 MUTASYON_HIZLI=1 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py
cd <worktree> && TZ=Europe/Istanbul MUTASYON_ARALIK=467:483 MUTASYON_HIZLI=1 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py
cd <worktree> && TZ=UTC MUTASYON_ARALIK=348:349 MUTASYON_HIZLI=1 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py   # aynı biçimde 372:374, 431:432
cd <worktree> && TZ=Europe/Istanbul MUTASYON_HIZLI=1 python3 -I -B test/bagimsiz/muhasebe/mutasyon.py   # TAM mutasyon İstanbul (ana oturum; 483 mutant)
python3 -I -B test/bagimsiz/muhasebe/uret_beklenen.py --denetle
```

## 17. Komşu listesi (`git grep -l "bagimsiz/muhasebe"`, kâhin klasörü ve docs dışında; ana oturum koşar)
- `.github/workflows/ci.yml` (adım `kahin-muhasebe-model` → test_model.py; adım `kahin-muhasebe-mutasyon` → mutasyon.py), `.github/workflows/uzun-dogrulama.yml` (mutasyon).
- `package.json` → `npm run test:surucu-muhasebe` (`test/bagimsiz/muhasebe-surucu/kos.mjs`, `karsilastir.py`, `devir_yeniden_uret.py`, `program.mjs` — senaryo / beklenen dosyalarını okur; değişen 10 senaryo + 10 yeni senaryo) ve `npm run test:kahin-defter`.
- `test/bagimsiz/cari/KARARLAR.md` yalnız metin anıyor (kod komşusu değil).

## 6. Mutant tablosu (yeni aralık 467:482 — MUTASYON_HIZLI=1, ilk kırmızıda durur; UTC ve Europe/Istanbul sonuçları satır satır AYNI)
| Mutant | Bozduğu kural | UTC | İstanbul | İlk kırmızı test (beklenen neden) |
|---|---|---|---|---|
| B190 | İ21-2 (i) tersi: K−2 ve öncesinin mahsuplu azalışında kâhin yine SUSAR (bakım 20 İ20-3 SUS geri) | ÖLDÜ | ÖLDÜ | test_s206_b21_k2_mahsuplu_ay_azalis_devri_durdurur |
| B191 | İ21-2 (i) tersi: durdurma yalnız K−1'e — K−2 ve öncesinin azalışı devri durdurmaz (yalnız bilgi / sessiz) | ÖLDÜ | ÖLDÜ | test_s206_b21_k2_mahsuplu_ay_azalis_devri_durdurur |
| B192 | İ21-2 (ii) (s1) tersi: Y−2 azalışı varken Aralık mahsubu SUSMAZ (düşen fişi kâhin seçer: azalış hiç düşülmez) | ÖLDÜ | ÖLDÜ | test_B21_K2_azalis_dusen_fis_K_araligi_susar |
| B193 | İ21-2 (ii) (s2) tersi: K'den önceki yılın Aralık mahsubu önceki yıl azalışını düşmüşken devir SUSMAZ | ÖLDÜ | ÖLDÜ | test_B21_K2_azalis_K1_araligi_devirde_susar |
| B194 | İ21-4 tersi (şık B): kalemsiz iadede KDV önce yuvarlanır, matrah = toplam − KDV | ÖLDÜ | ÖLDÜ | test_B21_kalemsiz_iade_bolme_matrah_once |
| B195 | İ21-4 tersi: bölmede matrahın yarım kuruşu AŞAĞI yuvarlanır | ÖLDÜ | ÖLDÜ | test_B21_kalemsiz_iade_bolme_matrah_once |
| B196 | İ21-6 tersi (şık A): güncel kilit HER bağda (iade ayırması / küçültmesi, Mahsup Et, fatura kartı açılışı dahil) | ÖLDÜ | ÖLDÜ | test_ST21_bakiyesi_sifir_carinin_ayrilmis_kalemleri_devir_satirinda |
| B197 | İ21-6 tersi: güncel kilit HİÇBİR bağda (Kapatılacak Fatura / kart tahsilatı da yazılış kilidinde — bakım 20) | ÖLDÜ | ÖLDÜ | test_s160_b15_sk32_geri_alinmamis_kilit |
| B198 | İ21-6 tersi: kart tahsilatı (taksit kartı) bağı yazılış kilidinde — güncel kilit yalnız Kapatılacak Fatura bağında | ÖLDÜ | ÖLDÜ | test_s209k_b21_kart_tahsilati_guncel_kilit |
| B199 | İ21-7 tersi ("bağlar önce" — S-KSEML-1 B): Mahsup Et'e açık sınırı yok | ÖLDÜ | ÖLDÜ | test_KD3_rastgele_tohum_ekleri |
| B19A | İ21-7 tersi: açık sınırı yalnız SATIŞ belgesinde (alış / karşı belge denetlenmez) | ÖLDÜ | ÖLDÜ | test_B16_rastgele_tohum_ekleri |
| B19B | İ21-7 tersi: S-K3-1 sırasında da RET — sırayı görmeyen kod (sonradan yazılan geriye tarihli tahsilat / ödeme önceki Mahsup Et'i düşürür) | ÖLDÜ | ÖLDÜ | test_ST21_bakiyesi_sifir_carinin_ayrilmis_kalemleri_devir_satirinda |
| B19C | İ21-7 tersi: açık Mahsup Et'in TARİHİNDEKİ görünümle (girildiği andaki bütün kayıtlarla değil; sonra tarihli ama önce yazılmış bağsız tahsilat sayılmaz) | ÖLDÜ | ÖLDÜ | test_B21_mahsup_acik_siniri_girildigi_an |
| B19D | İ21-7 tersi: açık TYK (net) görünümüyle — karşı yönlü fatura bağsız kapatmış sayılır (karar (5) fatura görünümü değil) | ÖLDÜ | ÖLDÜ | test_ST21_bakiyesi_sifir_carinin_ayrilmis_kalemleri_devir_satirinda |
| B19E | İ21-7 × KD3-AF tersi: devirli ↔ devirsiz Açık Faturalar ayrışınca kâhin SUSMAZ (devirli görünüm kesin) | ÖLDÜ | ÖLDÜ | test_B16_devirli_mahsup_kismen_acik_belge_susar |

Nedenler: B190 / B191 → s206 (devir durmuyor ya da SUS); B192 / B193 → (s1) / (s2) SUS birim testleri; B194 / B195 → bölme birim testi; B196 → ST21 birim testi (Mahsup Et güncel kilitle K'de
ayırmıyor — S-T2-1 = B bozuluyor); B197 → s160 (yazılış kilidi 280); B198 → s209k; B199 → KD3 tohum 13 (RET yok); B19A → B16 tohum 19 (alış tarafı denetlenmeyince KD3-AF SUS'u yok);
B19B / B19D → ST21 birim testi (S-K3-1 sırası RET'e düşüyor / TYK net açığı 0); B19C → Mahsup Et sınırı birim testi (30.11 tahsilatı); B19E → B16 kısmen açık testi (SUS yok).
Eski mutantların çapası (B180 / B181 / B184 / B185 / B187) taşındı; anlamları aynı — TAM mutasyonda koşar. Kanıt: docs/kanit/2026-12-12/kb2b-mutasyon-yeni-*.

**TAM mutasyon (UTC, MUTASYON_PARALEL=3, HIZLI=1; modeli bf7d66eb6, senaryolar parça 5'te s211 eklenirken):**
| Parça | Aralık | Çıkış | Sağ kalan | Kanıt |
|---|---|---|---|---|
| 1 | 0:100 | 0 | — | 2f4171ab2 |
| 2 | 100:200 | 0 | — | 4f0baab19 |
| 3 | 200:300 | 0 | — | 87e98f05d |
| 4 | 300:400 | 1 | KD2-03 (348), KD3-05 (372) — tek öldürücüleri s138a / s149a idi, ikisi RET'e dönünce kapsam kalktı | 571922184 |
| 5 | 400:482 | 1 | B149b (431) — İ16-13 SUS'unun tek yolu, yeni KD3-AF SUS'u önüne geçti | f06912e2d |

**Kapatma (c3caebc02) ve hedefli yeniden koşu p7 (UTC; B19F ayrıca İstanbul):**
| Mutant | Sonuç | Öldüren test |
|---|---|---|
| KD2-03 (348) | ÖLDÜ | test_s211b_b21_sk31_sirasi_satis_devirli |
| KD3-05 (372) / KD3-05b (373) | ÖLDÜ | s211a / test_ST21_bakiyesi_sifir_… |
| B149b (431) | ÖLDÜ | test_B21_mahsup_devirden_once_kabul_devirde_I16_13_susar |
| B199 (476; çapa düzeltildi) | ÖLDÜ | test_KD3_rastgele_tohum_ekleri |
| B19F (482; yeni — İ21-7 × S20 tersi) | ÖLDÜ (iki TZ) | test_B21_mahsup_acik_siniri_yedekten_susar |
TAM mutasyon c3caebc02 üstünde bütünüyle YENİDEN koşulmadı (DENENMEYEN; değişiklik yeni senaryo / test + modelde tek SUS dalı; ana oturum isterse komut §16).

## 7. Eski kâhin kırmızısı (eski model 974436858 + yeni senaryolar / testler; iki TZ AYNI; kanıt docs/kanit/2026-12-12/kb2b-eski-kirmizi-*)
| Test | Eski kâhinde | Neden |
|---|---|---|
| s206 | KIRMIZI | İ20-3 "K−2 ve öncesi" SUS (AssertionError) |
| s209 | KIRMIZI | ak3b vade 2027-01-12 ↔ beklenen 2027-02-05 (yazılış kilidi: KP kalır) |
| s209k | KIRMIZI | akb aynı neden |
| s210a | KIRMIZI | redler [] ↔ ["MAHSUP_ACIK_ASIMI"] |
| s210c | KIRMIZI | redler [] ↔ ["MAHSUP_ACIK_ASIMI"] |
| B21 K−1 Aralık devirde SUS | KIRMIZI | AssertionError beklenirken yok |
| B21 düşen fiş K Aralık SUS | KIRMIZI | AssertionError beklenirken yok |
| B21 Mahsup Et sınırı girildiği an | KIRMIZI | redler [] ↔ ["MAHSUP_ACIK_ASIMI"] |
| B21 bölme matrah önce | KIRMIZI | `kalemsiz_iade_bol` yok |
| B21 kalemsiz iade değişmezi | KIRMIZI | `KDV_ORANLARI` yok |
| s205, s207, s208, s208d, s210b | YEŞİL | "zaten var" (kb2-1, kb2-4'ün senaryo sayıları, kb2-5, S-K3-1 sırası) |
Toplam 15 test, 10 kırmızı, 5 yeşil; çıkış 1 (iki TZ).

## 8. G3 (eski 974436858 ↔ yeni; kanıt docs/kanit/2026-12-12/kb2b-g3-*)
- **Elle:** 257 ortak senaryo; değişen (senaryo × dal) 9 — s67 (g2b, not2b), s73 (g2b, hat_b C2), s160 (af / g TF2 280 → 408) [1.6]; s138a, s138b, s149a, s149b, s149c, s159 (redler RET +
  af / ak / devir açılışı) [§2]. Girdinin alanları dışında beklenmeyen fark 0. Yeni senaryolar 10 (s205 … s210c).
- **1.6 sınıfı — bakım 20 deneyinin 18 testi:** DEĞİŞEN s67, s73, s160 (Kapatılacak Fatura bağı); DEĞİŞMEYEN s136a, s137a, s137c, s155, s156, s162, s197, ST21 (S-T2-1 = B m2), KD3_AF (iade /
  Mahsup Et / karşılıksız sınıfı); s138a, s149a, s149b ve KD3 rastgele DEĞİŞTİ ama 1.6'dan değil §2'den (Mahsup Et RET); ST21 (bakiye 0) birim testi S-K3-1 sırasına alındı (sayılar aynı); Dosyalar
  yeniden üretildi.
- **1.2 sınıfı (K−2):** eski elle senaryolarda K−2 mahsuplu azalış yok → değişen yok; yalnız s206 (yeni) ve B21 birim testleri.
- **§2 altı senaryo:** s138a / s138b / s149a / s149b / s149c / s159 — hepsi "bağsız tahsilat Mahsup Et'ten ÖNCE yazılmış" sırasında → KABUL → RET. s136 / s137 / s156 (karşı belge yalnız karşı yönlü
  FATURA ile kapanmış — fatura görünümünde açık) değişmedi.
- **Rastgele (tohum 1–20, yoğunluk 3, devirli + devirsiz = 40 koşu):** değişen 2 — t13 devirsiz (iki RET: ST21S1 açık 0, ST21S2 açık 50; başka alan değişmedi), t19 devirli (koştu → SUS "İ21-7 ×
  KD3-AF": B16A1 devirli açık 0, devirsiz 150). Eski ve yenide aynı SUS'lar: t5, t11, t13 (devirli), t16, t17.
- **s211a / s211b (c3caebc02, yeni):** G3 ölçüsünde yalnız yeni senaryo (eski kâhinde aynı beklentiler s138a / s149a'nın K-D 2 / K-D 3 sayıları — ELLE; eski kâhinde koşturulmadı, DENENMEYEN).
- **SUS'tan çıkan:** s206 sınıfı (yeni). **SUS'a dönen:** t19 devirli (rastgele), `test_B16_devirli_mahsup_kismen_acik_belge_susar` (önceden de SUS — neden değişti).

## 14. Commit listesi (taban 974436858 → yedek dalı claude/ajan-253-kb2b; eskiden yeniye)
- b1a62bea2 Kâhin bakımı 21 / K-D 9: kural başına yorum (İ21-1 … İ21-9) — koddan önce (ders 40)
- 2e47d2150 Kâhin bakımı 21: yeni elle senaryolar s205–s210 ve BakimB21 birim testleri — beklenenler ELLE, model değişmeden önce
- dff4040a4 Kanıt: KB-2b eski kâhin kırmızısı (iki TZ; 15 test, 10 kırmızı)
- bf7d66eb6 Kâhin bakımı 21 / K-D 9: model — K−2 azalışı devri durdurur, kalemsiz iade bölme yardımcısı, Kapatılacak Fatura / kart tahsilatı bağında güncel kilit, Mahsup Et açık sınırı
- ab8795e1f KB-2b: README kod sırasında netleşen + SÜRÜCÜ İÇİN (bakım 21); rapor taslağı durum
- 43567fc03 KB-2b: SÜRÜCÜ İÇİN bölme örnekleri düzeltildi
- 55152d6b2 KB-2b: rapor taslağı §2–§4; README S24 notu
- 63e28459a KB-2b: rapor taslağı §5 (ders 59 tablosu); SÜREN KOŞU ölçüm kilidi bekliyor
- b65d83567 Kanıt: KB-2b öz test iki TZ (418/418) + G3 elle ara döküm
- 80507caef KB-2b: ANA YANIT HAZIR (mutant aralığı ölçüm kilidini bekliyor)
- 9e9229830 KB-2b: SÜREN KOŞU satırı
- 313274753 KB-2b: rapor taslağı §9–§13, §16, §17
- a8c2a84f0 KB-2b: README bakım 21 KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR
- 5e5f4f3e3 Kanıt: KB-2b yeni mutant aralığı 467:482 iki TZ (15/15 öldü)
- 1c3e309dc KB-2b: rapor §6 mutant tablosu
- 94e390d4b Kanıt: KB-2b G3 rastgele (tohum 1–20 devirli / devirsiz; 2 koşu değişti) + elle döküm adı
- 2565e02a2 KB-2b: rapor §7 eski kırmızı, §8 G3; SÜREN KOŞU tam mutasyon
- 2f4171ab2 Kanıt: KB-2b TAM mutasyon UTC parça 1 (0:100)
- 4f0baab19 Kanıt: KB-2b TAM mutasyon UTC parça 2 (100:200)
- 87e98f05d Kanıt: KB-2b TAM mutasyon UTC parça 3 (200:300)
- 571922184 Kanıt: KB-2b TAM mutasyon UTC parça 4 (300:400)
- f06912e2d Kanıt: KB-2b TAM mutasyon UTC parça 5 (400:482)
- c3caebc02 Muhasebe kâhini bakımı 21: TAM mutasyonun kapsam kaybı kapatıldı (s211a/b, İ16-13 erişimi), İ21-7 × S20 SUS'u + B19F
- 3e22c70b2 KB-2b: rapor — tam mutasyon sonucu, s211, İ21-7 × S20, KULLANICIYA SORULMALI 3; SÜREN KOŞU son koşular
- 96f96709e KB-2b: rapor — KULLANICIYA SORULMALI 3 örneği birim testinin verisiyle
- 133517759 Muhasebe kâhini bakımı 21: B199 çapası Mahsup Et sınırı çağrısının yeni yedek bağımsız değişkenine uyarlandı (anlamı aynı)
- 738847cec Kanıt: KB-2b öz test iki TZ 422/422 (c3caebc02; İstanbul koşusu sırasında yalnız rapor commit'lendi) + p6 hedefli mutant denemesi (B199 çapası eskimiş — koşmadı, 133517759 ile düzeltildi)
- 75e185963 Kanıt: KB-2b hedefli mutantlar p7 (UTC: KD2-03, KD3-05, KD3-05b, B149b, B199, B19F; İstanbul: B19F) — hepsi öldü (133517759 / 738847cec)
- (bu rapor commit'i)

## 15. Yedek dalının ucu
Bu rapor commit'i; `git ls-remote origin claude/ajan-253-kb2b` çıktısı SubagentHandback iletisinde.
