# KB-2b raporu — muhasebe / devir kâhini bakımı 21 / K-D 9 (2.5.3; kodu görmeyen ajan; taslak, adım adım commit'lenir)

ANA YANIT HAZIR: (henüz değil)

Başlangıç: 12.12.2026 08:09 UTC. Taban 974436858 (kâhin klasörünün son commit'i 9b1c6e319 — doğrulandı). Ortam: yük 0,39 / 4 çekirdek, bellek boş 14 GB, disk boş 16 GB.

## Durum
- İş 0 (kural başına yorum, koddan önce): README "Kâhin bakımı 21 / K-D 9" → İ21-1 … İ21-9 — commit'lendi (b1a62bea2).
- İş 2: elle senaryolar s205 … s210c + BakimB21, beklenenler model değişmeden ÖNCE (2e47d2150).
- İş 4 (eski kâhin kırmızısı, iki TZ): 15 test, 10 kırmızı, 5 yeşil ("zaten var") — kanıt dff4040a4.
- İş 1: model değişiklikleri + eski beklentilerin elle yeniden hesabı (bf7d66eb6); öz test iki TZ 418 / 418.
- SÜREN KOŞU: yeni mutant aralığı 467:482 (15 mutant) iki TZ'de — başlatıldı, ölçüm kilidinin (özel kilit, başka işin ölçümü) bırakılmasını bekliyor (08:41 UTC).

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
- **SUS'a DÖNEN (yeni):** (s1) Y−2 ve öncesinin düşülmemiş mahsuplu azalışı varken Aralık mahsubu (fiş ve sonrası); (s2) devirde K'den önceki yılın etkin Aralık mahsubu `onceki_yil_azalis` taşıyorsa (devir ve sonrası); Mahsup Et: devirli ↔ devirsiz Açık Faturalar RET / KABUL'de ayrışıyorsa ("İ21-7 × KD3-AF") ya da Değersiz yazılmış şüpheli faturalı caride ("İ21-7 × S213"). Rastgele tohum B16 (19) ve `test_B16_devirli_mahsup_kismen_acik_belge_susar` SUS'u bu yoldan (önceki İ16-13 SUS'unun yerine).
