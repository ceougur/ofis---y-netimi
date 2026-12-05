# kc36 — Cari kâhini bakımı 36 + Muhasebe kâhini bakımı 16 (K-D 4) — RAPOR TASLAĞI (adım adım; son hâli ajanın son iletisi)

SÜREN KOŞU: yok (05.12.2026 06:50 UTC — bütün koşular bitti; son hâli ajanın son iletisi).

## Adım 0 — kural başına yorum (koddan önce)
- Muhasebe: `test/bagimsiz/muhasebe/README.md` "Kâhin bakımı 16 / K-D 4" (İ16-1 … İ16-17).
- Cari: `test/bagimsiz/cari/KARARLAR.md` "## 48" (Y36-1 … Y36-9).
- Eski kâhin kopyası (değişiklikten önce, HEAD = t252-kc36-taban 361f50fd5): scratchpad `kc36-ag/eski/` (`git archive HEAD test/bagimsiz/muhasebe test/bagimsiz/cari`).
- Etki ölçümü (yorumdan önce, model değişmeden; betik scratchpad `kc36-ag/arac/etki11.py`): 93 devir denemesinden İ16-1 kuralı 2'sini durdurur (s04 2026-05, s130 2026-11); önceki yıl uyarısı 0.
- Keşif (yorumdan önce, yalnız okuma koşusu): cari d81 (S-KS35-2 örneği) bugün Y35-13 (c) SUS; d82 (S-KS35-6 örneği) bugün SK-60 SUS (net görünüm) + gecikmiş tanımsız.

## Adım 1–2 — dil eki + model + elle senaryolar (muhasebe; commit'ler bd6cec02e, 123662c49, cca8b1bf2)
- Model: İ16-1 / 2 / 3 / 5 (var) / 7 / 8 / 9 / 10 / 11 / 12 (var) / 13 / 16 kuruldu; İ16-6 (BAŞ MİMAR), İ16-17 (iki okuma), İ16-4 / 14 / 15 / 2.6 (b) (kapsam dışı) KODLANMADI.
- Kod sırasında netleşen + SÜRÜCÜ İÇİN: muhasebe README "Kod sırasında netleşen (bakım 16)" ve "SÜRÜCÜ İÇİN (bakım 16)"; cari KARARLAR §48 "Kod sırasında netleşen" (cari kodu DEĞİŞMEDİ).
- Elle senaryolar s163–s173 (12; beklenenler model koşulmadan ELLE, her birinde ders 59 yanıtı); değişen eski senaryolar s04, s130 (İ16-1), s45 (İ16-11), s137d (İ16-13); rastgele B16 tohumu 19;
  BakimB16 (7 test). 194 senaryo, beklenen dosyaları yeniden üretildi.
- Kâhinin eski hatası (kod sırasında): devri_yenile silinmiş tahsilatı bağ sayıyordu — düzeltildi (README netleşen 5).
- S-K4B2 dayanağı (adım 0 yorumunda) kaynak dışıydı — düzeltildi; gecikmiş İKİ OKUMA (kararın örneği 400 ↔ kural 550) → SUS + KS36-1.

## Adım 3 — mutantlar
- Yeni mutantlar B141 … B150 (22) + B140b yeniden yazıldı (eski metni İ16-13 ile kalktı); eski N27 (M9 "kısmi düşüşte de çakışma" — artık kural) yeniden yazıldı; KD18 / KD2-09 / KD3-04
  bakım 16 kod değişikliğiyle kayan metne yeniden bağlandı (anlam aynı). Toplam 434 mutant.

## Adım 3–5 — öz test, mutasyon, eski kâhin kırmızısı, G3 (BİTTİ)
- test_model iki TZ **330 / 330** (79cfefd; kanıt `docs/kanit/2026-12-05/kc36-muhasebe-test-model-son-*`).
- Tam mutasyon 434 mutant, dört parça × iki TZ: UTC p1 / p2'de N11 ve B19 YAŞADI (İ16-1 ile s04 / s130'un kapsamı gitmişti) → yeni test → p1-son / p2-son 109 / 109; İstanbul 4 parça 434 / 434. Yaşayan 0
  (tablo muhasebe README "Tam mutasyon ve kanıt (bakım 16)").
- Eski kâhin kırmızısı (UTC): 23 / 329 kırmızı, çıkış 1, nedenler okundu; G3 194 senaryo BEKLENMEYEN 0 (iki TZ).
- Sorular / BAŞ MİMAR / SONRAKİ SÜRÜME / DENENMEYEN: muhasebe README sonu (KS36-1 gecikmiş 400 ↔ 550; KS36-2 açılışsız carinin türü — uç).
