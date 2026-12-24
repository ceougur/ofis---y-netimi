# 2.5.5 — KALDIĞIM YER (ana oturum; 12:49 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-7, BM-255-PARA-SON, BM-255-GO-SON). AÇIK SORU YOK (S-255-29 = A, S-255-30 = A; kullanıcı 12:50 UTC, AYNEN: "önerini uygula").

## Süren
- Ajan: `fatura-1` (kod; dal claude/ajan-255-fatura-1). Bitince iletisi `ana-yanit/fatura-1.md` (ana-yanit.py).
- Tam `npm test` 89abbb2ad, 02 ve 03. parçalar (özet `/root/destek-ortam/ana-yk/para254-tmp/kapi/255-birlesim-2/ozet-255-birlesim-2.txt`). Bilinen kırmızılar: cheques-overview, duzenleme-pencereleri, tyk-birlesik8-ekranlar-250 (ccd72833b'de düzeldi), devir-dz1-253 (nr-255'te düzelmeli).
- ANA OTURUM: `gunluk`un SON düzeltme turu (S-255-30 = A), dal claude/ajan-255-gunluk-3-ana. Bulgular `dk-gunluk-3-rapor.md`; yapılacaklar: `renew.mjs` mergeCardPrices (B1, B2), `stock-price.mjs` oldOwnersOf `begin` ve iptal edilmiş belgenin satırı (E1, E2), `hof-boot.js` not köprüsü (B3, B4), cümle (B5).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = ccd72833b (birleşim, BURADA sürülür) · `go2-255` = a71d74159 (dal claude/ajan-255-go-2-ana; ekran senaryosunun bir cümle beklentisi düzeltilecek) · `nr-255` = 7afdc5400 (dal claude/ajan-255-nr-ana).

## Sırayla
1. `gunluk`un son turu → go2-255, nr-255 ve gunluk-3 → aday-255'e `git merge` → `scratchpad/ad-denet.py` → devir-dz1-253, devir-gecmis-255 ve şüpheli ailesi (ek-tmp/nrkomsu.sh'nin listesi) gerçek ağaçta → etiket `t255-birlesim-3` (deftere yaz) → YENİ tam test (döngü freni) → bağımsız göz `dk-son-1` (metni `dk-son-1-istem.txt`; tek ajan; gunluk'un farkı da eklenir).
2. S-255-20'nin kodu (`routes/invoices.mjs`; `fatura-1` birleştikten sonra) · go-sunucu 7. adım (SendMessage ac2d3485dae560123) · `para-2`, `para-3` ajanları (`dk-son-1` temiz çıkınca).
3. `fatura-1` bitince: kendi koşularım, gizli kabul (255-dalga1/fatura), iki bağımsız göz; sonra `fatura-2`.
4. ZEMİN: Z6b (release.yml'nin Testler işi iki işe; ölçü `scratchpad/yayin47-adim.tsv`), dolu diskin cümlesi (ana-yk/z8-yedek), sürücü Z7 (7), Z4 hızı, BILANCO.md, ci.yml satırları · kb-1 / mb-1 koşuları · TEK kâhin bakımı (S-255-29 = A cümlesi, S-255-22 = A, S-255-28 = A) · `kapi` işi (özel metin) · `kucuk-o` (site; canlıya yalnız onayla).
5. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması. `dk-para-3`ün iki eski hususu (taksite sayılmış çek yeni yılda dönünce; Mahsup Et'te devrin özet satırı) → `para-3`ün metnine.
6. `gecmis`: kalan adım ve kullanıcıya söylenecekler yalnız özel notta (kararlar.md).
