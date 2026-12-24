# 2.5.5 — KALDIĞIM YER (ana oturum; 13:13 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-7, BM-255-GUNLUK-SON, BM-255-BIRLESIM-3). AÇIK SORU YOK.

## Süren
- Ajanlar (13:11'den beri; taban `t255-birlesim-3` = 7e184a2b3): `dk-son-1` (a8d4c4cc05c11c899), `dk-son-2` (a2f58e04dd73ca7e4). Bitince iletileri `ana-yanit/` (ana-yanit.py). `dk-son-2` alış fiyatında YÜKSEK / ORTA bulursa fiyatın geri dönmesi sürümden ÇIKAR (S-255-30 = A), kullanıcıya söylenir.
- Eski tam test 89abbb2ad'nin 03. parçası (son kırmızıları okundu, kapandı). Bitince YENİ tam test: fatura-1 de birleşmiş ağaçta (`t255-birlesim-4`).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` birleşimin sürüldüğü ağaç.

## Sırayla
1. `fatura-1` (uç 8daec755c) → aday-255'e birleşim: tek çakışma `server/routes/invoices.mjs`te kalem yazımı (`cardPrice: … linePrices[index]` satırı kalır, altına `first: firstMove,`). Sonra kendi küçük düzeltmem: Banka › Ters Kaydet'te yıl sonu reddi masrafa uygulanmaz (iş emri §9 'bugün de aynı'; 31.12 tarihli masraf 409 alıyordu). → ad-denet.py → fatura testleri + komşular → etiket `t255-birlesim-4` → tam test → iki bağımsız göz (`dk-fatura-hesap`, `dk-fatura-ekran`), hız ölçümü.
2. Mutabakat motoru tohum 256 (1.200 işlem, 192. işlem, 'plan-closed'): 2.5.4'te de var mı deneniyor (`ek-tmp/mt256.sh`); nedeni okunur (ders 6).
3. S-255-20'nin kodu (`routes/invoices.mjs`) · go-sunucu 7. adım (SendMessage ac2d3485dae560123) · `para-2`, `para-3`, `fatura-2` ajanları (gözler temiz çıkınca).
4. ZEMİN: Z6b (release.yml'nin Testler işi iki işe; ölçü `scratchpad/yayin47-adim.tsv`), dolu diskin cümlesi (ana-yk/z8-yedek), sürücü Z7 (7), Z4 hızı, BILANCO.md, ci.yml satırları (`senaryo-fatura-iptal-255` dahil) · kb-1 / mb-1 koşuları · TEK kâhin bakımı (S-255-29 = A cümlesi, S-255-22 = A, S-255-28 = A, gider türü listesine 16. tür) · `kapi` işi (özel metin) · `kucuk-o` (site; canlıya yalnız onayla).
5. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması. `dk-para-3`ün iki eski hususu (taksite sayılmış çek yeni yılda dönünce; Mahsup Et'te devrin özet satırı) → `para-3`ün metnine.
6. `gecmis`: kalan adım ve kullanıcıya söylenecekler yalnız özel notta (kararlar.md).
