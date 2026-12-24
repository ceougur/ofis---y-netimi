# 2.5.5 — KALDIĞIM YER (ana oturum; 13:22 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-7, BM-255-BIRLESIM-3, BM-255-BIRLESIM-4). AÇIK SORU YOK.

## Süren
- Ajanlar: `dk-son-1` (a8d4c4cc05c11c899) ve `dk-son-2` (a2f58e04dd73ca7e4), taban `t255-birlesim-3`; `dk-fatura-hesap` (ae9c29b0a710f2400) ve `dk-fatura-ekran` (a04ea1f6e1233622d), taban `t255-birlesim-4`. Bitince iletileri `ana-yanit/` (ana-yanit.py). `dk-son-2` alış fiyatında YÜKSEK / ORTA bulursa fiyatın geri dönmesi sürümden ÇIKAR (S-255-30 = A), kullanıcıya söylenir; `dk-son-1` go / para'da yine YÜKSEK / ORTA bulursa FREN SORUSU (beklenir).
- Tam test 53343c969 (özet: ana-yk/para254-tmp/kapi/255-birlesim-4/ozet-255-birlesim-4.txt).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` ve `gunluk-255` = 53343c969.

## Sırayla
1. Fatura hız ölçümü (100 bin satır): Mizan, KDV Özeti, Gelir Tablosu ≤ 5 sn, İptal Et, Cari Listesi.
2. go-sunucu 7. adım (SendMessage ac2d3485dae560123) · `para-2`, `para-3`, `fatura-2` ajanları (gözler temiz çıkınca).
3. ZEMİN: dolu diskin cümlesi (ana-yk/z8-yedek), sürücü Z7 (7), Z4 hızı, BILANCO.md · kb-1 / mb-1 koşuları · TEK kâhin bakımı (S-255-29 = A cümlesi, S-255-22 = A, S-255-28 = A, gider türü listesine 16. tür) · `kapi` işi (özel metin) · `kucuk-o` (site; canlıya yalnız onayla).
4. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması. `dk-para-3`ün iki eski hususu (taksite sayılmış çek yeni yılda dönünce; Mahsup Et'te devrin özet satırı) → `para-3`ün metnine.
5. `gecmis`: kalan adım ve kullanıcıya söylenecekler yalnız özel notta (kararlar.md).
