ANA YANIT HAZIR: 512a5d462 (20:57 UTC)

# KB-2c — Muhasebe / devir kâhini bakımı 22 / K-D 10 — rapor (2.5.3)

Girdi: `docs/devir/2.5.3-DEVAM/kb2c-kararlar.md` (tek yeni karar kaynağı). Yedek dalı `claude/ajan-253-kb2c`. Kapsayıcı 20:32 UTC'de yeniden başladı; kesilen koşular baştan koşuldu.

SÜREN KOŞU: yok (tam mutasyon 22:36 UTC'de bitti).

## 1. Madde madde yorum (README "Kâhin bakımı 22 / K-D 10", İ22-1 … İ22-8)
- **İ22-1 (1.1 S-K2DUS-1 = A):** birleşik kural — Y yılının Aralık mahsubu, yazıldığı anda düşülmemiş BÜTÜN önceki yılların (Y−1, Y−2, …) mahsuplu azalışını ayrı satırla düşer. (s1) / (s2) SUS'ları kalktı.
  K Aralık mahsubu azalıştan SONRA (ya da Geri Al + yeniden) → devir geçer; azalış K Aralık mahsubundan SONRA → devir RET (kb2-2 = A aynen). Yön farkı: şıktaki "Al 191 10,00" sözcük sözcük 191 ALACAK; İ20-3 (ii) düzeni
  191 BORÇ 10,00 (dönem 2024-12), 360 alacağı +10,00 — girdi gereği düzenin yönü geçti (s212d fişi).
- **İ22-2 (1.2 S-K32-TEYIT = A):** zaten var (İ21-6); model DEĞİŞMEDİ; README'de KARAR (s160: TF2 408,00 açık, gecikmiş 408,00).
- **İ22-3 (1.3 S-KSEML-S20 = B):** `yedekten` Mahsup Et açık sınırına girmez, AYNEN kabul; "İ21-7 × S20" SUS'u kalktı. Sınır yalnız yeni girilen Mahsup Et'te (aynı veride yedekten değilse RET — birim testi).
- **İ22-4 (2.2 S-KSEML-S20b = A):** yeni kod istemedi (karar (2)): F1 Açık Faturalar'da yok (0), A1 kapandı, fazla 100,00 tahsilat T'nin 10.11 tarihli açık avans kalemi; 120|C1 −100,00; cari bakiye değişmez (s213).
- **İ22-5 (2.1 S-KD3AF-1 = A):** devir açık faturayı fatura görünümü kalanıyla taşır; devirli Açık Faturalar = devirsiz eşinki. KD3-AF susması, "İ21-7 × KD3-AF" SUS'u ve KD3-17 (iv) açık sorusu kalktı; ayrışma
  artık kâhin hatası (AssertionError). Cari devir bakiyesi DEĞİŞMEZ (fatura görünümü kalemleri toplamı = K bakiyesi; fatura dışı fark net artık satırında). Kod sırasında netleşen: K sonrası Mahsup Et ayırması
  (KD2-1 (iii), S-T2-1 = B) fatura görünümü devir kalemlerine de uygulandı (s211a / s211b'de gerekti); başarısız Devri Yenile'den sonra st21 eski arşive dönmüyordu (s45'in KD3-AF susmasının tek nedeni) — düzeltildi.
- **İ22-6 … İ22-8:** §3 (G3 + tam mutasyon ana yanıttan sonra), §4 (cari kâhini, rastgele üretici, Alacak Yaşlandırma, Mutabakat Testi girmedi), §5 (yeni dil adımı / alanı YOK).

## 2. Okuma sayıları
1.1: TEK okuma (birleşik kural). 2.1: TEK okuma (fazla fatura dışı net artık satırında; toplam = K bakiyesi). 2.2: TEK okuma (karar (2) — fazla tahsilatın kendi tarihli avans kalemi). Hiçbirinde SUS + soru gerekmedi.

## 3. SÜRÜCÜ İÇİN
- Yeni dil adımı / alanı YOK.
- `kdv_mahsup` (ay = Y-12): fiş Y−2 ve öncesinin düşülmemiş azalışını da ayrı satırla (191 borç, kendi dönem etiketi) içerebilir. Ekranda: KDV Mahsup Fişi (Aralık).
- `acik_faturalar` (devirli dosya): devirsiz eşiyle aynı satırlar / kalanlar. Ekranda: Açık Faturalar.
- `mahsup {yedekten: true}`: açık sınırına girmez, RET yok; satış faturası 0, fazla carinin avans açık kalemi (Açık Kalemler / ekstre).

## 4. SUS'tan çıkan anahtarlar
| Anahtar | Eski | Yeni |
|---|---|---|
| s45 `canli` C1 `acik` 2027-02-16 (KD3-AF) | rapor susması | karşılaştırılır (sayılar aynı) |
| BakimB16 rastgele tohum B16M1 (İ21-7 × KD3-AF) | SUS beklentisi | tam denetim |
| B21 K−2 (s1) / (s2) birim testleri | SUS | B22: fiş satırları, devir geçer, yeni açılış 360 −220,00 |
| B21 yedekten Mahsup Et (İ21-7 × S20) | SUS | B22: KABUL, af [], ak [tahsilat:T avans] |
| KD3_AF kısmi mahsup birim testi | susma | devirli = devirsiz [S1 400, S2 200, A1 −50] |

## 5. DERS 59 TABLOSU (yeni / değişen beklenen → onu geçemeyecek yanlış kod)
| Senaryo / test | Beklenen (ELLE) | Hangi yanlış kod geçemez |
|---|---|---|
| s212a (devirli) | ilk devir RET ["2024-12"]; Geri Al + yeniden Aralık mahsubundan sonra geçer; yeni açılış 360 −230,00, 120|C1 2.040,00, 320|T1 −810,00, 590 −1.000,00 | azalışı düşmeyen (bakım 21 / B1A0) → RET kalır; şık B (B1A1) → 360 farklı; "sonra olsa da geçer" (B1A2) → ilk devir geçer |
| s212d (devirsiz) | 2026-12 fişi [391 b 100, 191 a 60, 191 b 10 (2024-12), 360 a 50]; 2025-12 fişi 2024-12 satırı İÇERMEZ; 360 −230,00 | B1A0 / B1A1 fiş satırında ve 360'ta; şık B'nin K−1 fiş farkı `yev25`'te |
| s213 | redler []; af0 [A1 −100]; af []; ak [tahsilat:T −100, 10.11]; 120|C1 −100; 100: 100; 600: −100; 770: 100; bilanço I.A 100, III.D 100 | S20 şık A (B1A3) → RET + A1 −100 açık; S20b şık B (B1A4) → F1 −100 satırı |
| s214a (devirli) / s214d (devirsiz) | M2 RET; af1 [S1 400, S2 200, A1 −50]; af2 [S1 400, S2 150]; g20 400; g01 550; 120|C1 550; s214a ayrıca yeni açılış 120|C1 250, açık kalem fatura:S1 250 | TYK kalanıyla taşıyan (B1A5) → devirli af farklı; farkı cari bakiyesine yansıtan (B1A6) → yeni açılış 120|C1 ≠ 250 |
| KD3_AF birim testi | devirli = devirsiz [S1 400, S2 200, A1 −50] (Mahsup Et devirden sonra yazılan varyant dahil) | B1A5, B1A6 |

## 6. Mutant tablosu (yeni ve çapası taşınan; dar koşu, kanıt `kb2c-mut-yeni-*`, `kb2c-mut-tasinan-*`)
| Mutant | Kural tersi | UTC | İstanbul | Yakalayan (beklenen neden) |
|---|---|---|---|---|
| B1A0 | K−2 azalışı düşülmez | ÖLDÜ 3/421 | ÖLDÜ 3/421 | B22_K2, s212a, s212d |
| B1A1 | şık B — K−1 Aralık düşmüş sayılır | ÖLDÜ 4/421 | ÖLDÜ 4/421 | B22_K2, s206, s212a, … |
| B1A2 | azalış sonra olsa da devir geçer | ÖLDÜ 3/421 | ÖLDÜ 3/421 | s200, s206, s212a |
| B1A3 | yedekten Mahsup Et RET | ÖLDÜ 2/421 | ÖLDÜ 2/421 | B22 yedekten, s213 |
| B1A4 | yedekten Mahsup Et'te F1 eksi | ÖLDÜ 2/421 | ÖLDÜ 2/421 | B22 yedekten, s213 |
| B1A5 | devir TYK kalanıyla | ÖLDÜ 4/421 | ÖLDÜ 4/421 | KD3_AF, B16 (iki test), … |
| B1A6 | fark cari bakiyesine | ÖLDÜ 19/421 | ÖLDÜ 19/421 | KD2 rastgele, ST21, KD3_AF, … |
| B180 / B181 / B184 / B186 / B187 (+ aralıktaki B182 / B183 / B185) | çapası taşındı (anlam aynı) | 8/8 ÖLDÜ | 8/8 ÖLDÜ | B186: 9 test (B22 K / K1 dahil), B187: 12 test |
Kalkanlar: B192 / B193 ((s1) / (s2) SUS tersi), B19E (KD3-AF SUS tersi), B19F (S20 SUS tersi — yerine B1A3). Toplam mutant 486.

## 6b. TAM MUTASYON (yalnız UTC, MUTASYON_HIZLI=1, 5 parça; kanıt `kb2c-mut-tam-utc-p1` … `p5`, her parça ayrı commit)
| Parça | Aralık | Süre | Sonuç |
|---|---|---|---|
| p1 | 0:100 | 20,6 dk | 100/100 ÖLDÜ |
| p2 | 100:200 | ~19 dk | 100/100 ÖLDÜ |
| p3 | 200:300 | ~12 dk | 100/100 ÖLDÜ |
| p4 | 300:400 | ~10 dk | 99/100 — SAĞ: KD3-14 |
| p5 | 400:486 | ~15 dk | 86/86 ÖLDÜ |
Toplam 486 mutantın 485'i ÖLDÜ. SAĞ KALAN KD3-14 ("KD3-17 (iv): devirli Açık Faturalar ayrışmasında susma yok") bu bakımda ANLAMINI YİTİRDİ: tersi olduğu KD3-AF susması İ22-5 ile kalktı, kapattığı satır artık
kâhinin öz denetimi (ayrışma = AssertionError); kâhin doğruyken öz denetimi kapatan mutant sağ kalır (eksik test değil). B19E ile aynı gerekçeyle listeden çıkarıldı (commit aşağıda); kuralı B1A5 / B1A6 tutar
(iki TZ'de ÖLDÜ). Liste şimdi 485 mutant; parça aralıkları 486'lık listeye göredir.

## 7. Eski kâhin kırmızısı (eski model + yeni senaryo / test; iki TZ aynı; kanıt `kb2c-eski-kirmizi-utc/ist`, commit ad71e3b6f)
11 test: 9 kırmızı, 2 yeşil. Kırmızı: B16 rastgele (İ21-7 × KD3-AF SUS), B22 K1 ((s2) SUS), B22 K ((s1) SUS), B22 yedekten (S20 SUS), KD3_AF (350,00 ≠ 400,00), s212a, s212d ((s1) SUS), s213 (S20 SUS), s214a (KD3-AF SUS).
Yeşil: s214d (devirsiz yol değişmedi — elle sayılarımı doğruladı), s120 (konu dışı; ad süzgeci eşleşti).

## 8. Öz test
`kb2c-test-utc` ve `kb2c-test-ist`: 427/427 geçti, çıkış 0, commit ebbb2b5 (+ yalnız node_modules bağı izlenmeyen).

## 9. G3 (taban 094811db1 ↔ yeni)
Değişen beklenen değer: 0. Yeni senaryo: 5 (s212a, s212d, s213, s214a, s214d). Kalkan senaryo: 0. SUS'tan çıkan: s45'in bir KD3-AF susması (sayılar aynı). Beklenmeyen fark: 0.

## 10. KULLANICIYA SORULMALI
Yok (yeni alt durum çıkmadı; bakım 21'dekiler yinelenmedi).

## 11. BAŞ MİMAR KARARI GEREKİYOR
Yok.

## 12. SONRAKİ SÜRÜME
- Fatura görünümü devir kalemlerinde kart taksiti / şüpheli kuyruğu × K sonrası Mahsup Et ayırması birleşimi (st21_susma'nın fatura görünümü eşi) elle senaryoda yok — programı değiştirmez, kâhin iç bakımı.
- Rastgele üreticiye bakım 22 sınıfları (K−2 azalış, yedekten Mahsup Et, devirli kısmi mahsup) — girdi §4 gereği bu bakımda değişmedi.

## 13. DOĞRULANMADI
- Kâhin ↔ program karşılaştırması (`npm run test:kahin-defter`, `npm run test:surucu-muhasebe`) — ana oturumun işi, koşulmadı.

## 14. DENENMEYEN
- B1A1 (şık B) K−1'in fişini yeniden yazmaz; K−1 fiş farkı s212d `yev25` beklentisiyle tutulur.
- Program koşulmadı (kâhin kodu görmez).

## 15. Commit listesi
77e87a433 (README yorum tablosu, koddan önce) · 26b9f3bb4 (elle senaryolar + testler, model değişmeden önce) · ad71e3b6f (eski kâhin kırmızısı kanıtı) · ebbb2b5ae (model + beklenenler) · 512a5d462 (mutantlar, README, öz test kanıtı) · a69b19e2a / 35d216728 (rapor) · 7a8fac425 (dar mutasyon kanıtı) · 410eafac4, p2, 79f1e68c9, e24749d3b, 36647426f (tam mutasyon parçaları) · son commit: KD3-14 çıkarıldı + rapor son hâli.

## 16. Ana oturumun yeniden koşacağı komutlar
```
TZ=UTC node tools/kanit.mjs kos kb2c-test-utc -- python3 -I -B test/bagimsiz/muhasebe/test_model.py
TZ=Europe/Istanbul node tools/kanit.mjs kos kb2c-test-ist -- python3 -I -B test/bagimsiz/muhasebe/test_model.py
TZ=UTC MUTASYON_ARALIK=479:486 node tools/kanit.mjs kos kb2c-mut-yeni-utc -- python3 -I -B test/bagimsiz/muhasebe/mutasyon.py
# eski kâhin kırmızısı: 094811db1'in model.py'si + bu daldaki senaryolar_elle.py / test_model.py / senaryolar/ ayrı kopyada:
python3 -I -B <kopya>/test_model.py -k s212 -k s213 -k s214 -k KD3_AF -k B16_rastgele -k B22
```

## 17. Komşu listesi (`git grep -l "bagimsiz/muhasebe/"`, klasör ve docs dışı)
`.github/workflows/ci.yml`, `test/bagimsiz/cari/KARARLAR.md` (yalnız ad; dokunulmadı), `test/bagimsiz/muhasebe-surucu/karsilastir.py`, `kos.mjs`, `program.mjs` (sürücü — ana oturumun karşılaştırması).
