# 2.5.5 — KALDIĞIM YER (ana oturum; 13:57 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kaydı (BM-255-GOZ-1).

## Kullanıcıya sorulacak (beklenir)
- FREN SORUSU: `dk-son-1` bitince, bütün para bulgularıyla TEK soru: 'faturadan fazla gelen para' işi (S-255-7, S-255-19) bu sürümden çıksın mı (öneri), yoksa üçüncü ve son kez düzeltilsin mi. Dayanak: ana-yk/ek-tmp/y1c.txt, y1d.txt, y1e.txt, y1f.txt; deneme dalı claude/ajan-255-para-deneme. O1 (Devri Yenile'nin yanlış nedeni) küçük, aynı soruda söylenir.

## Süren
- Beş ajan: `dk-son-1` (a8d4c4cc05c11c899), `dk-son-2` (a2f58e04dd73ca7e4; yalnız not ve stok), `dk-fatura-hesap` (ae9c29b0a710f2400), `dk-fatura-ekran` (a04ea1f6e1233622d), `fatura-2` (a971564e99c374cc0; kod yazar). Bitince iletileri `ana-yanit/`.
- Tam test 53343c969 (özet: ana-yk/para254-tmp/kapi/255-birlesim-4/).
- Ağaçlar (/root/destek-ortam/ana-yk): `gunluk-255` = 22b75f375 (birleşim ucu) · `go2-255` = 1e19dc5dd (sürücü; dal claude/ajan-255-zemin-2-ana) · `zemin-255` = 22b75f375 + fatura gözünün üç düzeltmesi (commit'siz) · `kucuk-e-255` = 22b75f375 + fiyatın çıkarılması (commit'siz) · `nr-255` = deneme · `tablo-255` = 22b75f375 (eski kod kırmızısı için) · `aday-255` = 53343c969 (mutabakat koşusu).

## Sırayla
1. İki commit'siz işin testleri → commit → birleşim (go2-255 dahil) → etiket `t255-birlesim-5` yanıttan sonra.
2. Kullanıcının yanıtı → para ailesinin kapanışı → tam test → `para-2` ve `para-3` ajanları birlikte.
3. Fatura düzeltmelerine dar kontrol (yalnız o fark). Fatura hız ölçümü (100 bin satır, boş makine).
4. ZEMİN: Z4 hızı, BILANCO.md · kb-1 / mb-1 koşuları · TEK kâhin bakımı · `kapi` işi · `kucuk-o` (canlıya yalnız onayla).
5. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması.
6. `gecmis`: kalan adım yalnız özel notta (kararlar.md).
