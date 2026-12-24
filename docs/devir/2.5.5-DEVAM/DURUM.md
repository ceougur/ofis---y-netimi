# 2.5.5 — KALDIĞIM YER (ana oturum; 13:31 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-7, BM-255-BIRLESIM-4, BM-255-ARA-1). AÇIK SORU YOK.

## Süren
- Beş ajan: `dk-son-1` (a8d4c4cc05c11c899) ve `dk-son-2` (a2f58e04dd73ca7e4), taban `t255-birlesim-3`; `dk-fatura-hesap` (ae9c29b0a710f2400) ve `dk-fatura-ekran` (a04ea1f6e1233622d), taban `t255-birlesim-4`; `fatura-2` (a971564e99c374cc0; kod yazar, dal claude/ajan-255-fatura-2), taban `t255-birlesim-4`. Bitince iletileri `ana-yanit/` (ana-yanit.py; `fatura-2` AD sözlüğüne eklendi).
- `dk-son-2` alış fiyatında YÜKSEK / ORTA bulursa fiyatın geri dönmesi sürümden ÇIKAR (S-255-30 = A), kullanıcıya söylenir; `dk-son-1` go / para'da yine YÜKSEK / ORTA bulursa FREN SORUSU (beklenir).
- Tam test 53343c969 (özet: ana-yk/para254-tmp/kapi/255-birlesim-4/ozet-255-birlesim-4.txt) · mutabakat tohum 256, ilk 200 işlem, her işlemde doğrulama (ana-yk/ek-tmp/mt256c.sh).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = 53343c969 · `gunluk-255` = 960721139 (zorunlu yedek; dal claude/ajan-255-gunluk-4-ana) · `go2-255` = 2205e47a0 (bilgi satırı; dal claude/ajan-255-go-3-ana).

## Sırayla
1. İki yeni kod → aday-255'e birleşim (ortak dosya: `test/devir-d3-ileti-tum.test.mjs`, iki ayrı satır); ikisinin eski kodda kırmızısı (nr-255 ağacında) ve bilgi satırının ekranı.
2. Gözler bitince bulguları kendin üret; temizse ya da düzeltmeler birleşince etiket `t255-birlesim-5` (deftere yaz) → tam test → `para-2` ve `para-3` ajanları birlikte (kod-para-2-istem.txt, kod-para-3-istem.txt).
3. Fatura hız ölçümü (100 bin satır, boş makine): Mizan, KDV Özeti, Gelir Tablosu ≤ 5 sn, İptal Et, Cari Listesi.
4. ZEMİN: sürücü Z7 (7), Z4 hızı, BILANCO.md · kb-1 / mb-1 koşuları · TEK kâhin bakımı (S-255-29 = A cümlesi, S-255-22 = A, S-255-28 = A, gider türü listesine 16. tür) · `kapi` işi (özel metin) · `kucuk-o` (site; canlıya yalnız onayla).
5. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması.
6. `gecmis`: kalan adım ve kullanıcıya söylenecekler yalnız özel notta (kararlar.md).
