# 2.5.5 — KALDIĞIM YER (ana oturum; 12:46 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu, C "AÇIK OLAN İKİ SORU" ve en alttaki D kayıtları (BM-255-PARA-SON, BM-255-GO-SON). KULLANICI İSTEĞİ (12:43 UTC, AYNEN: "sıkıştırma hazırlığı yap") → YAPILDI (12:46 UTC).

## Süren
- Ajan: `fatura-1` (kod; dal claude/ajan-255-fatura-1). Bitince iletisi `ana-yanit/fatura-1.md` (ana-yanit.py).
- Tam `npm test` 89abbb2ad, 02 ve 03. parçalar (özet `/root/destek-ortam/ana-yk/para254-tmp/kapi/255-birlesim-2/ozet-255-birlesim-2.txt`). Bilinen kırmızılar: cheques-overview, duzenleme-pencereleri, tyk-birlesik8-ekranlar-250 (ccd72833b'de düzeldi), devir-dz1-253 (nr-255'te düzelmeli).
- Benim koşularım (sırada; çıktılar `/root/destek-ortam/ana-yk/ek-tmp/`): `nr5.sh` → nry5 (yeni kod), nry5eski (eski kodda 'şüpheli kalan…' KIRMIZI beklenir), nrstok (devir-d4a6-stok-degeri) · `go3.sh` → go3-eski (kırmızı beklenir), go3-e1 (ekran senaryosu, resimleri ekran-go3-e1) · `gg3.sh` → gunluk bulgularının kendi üretimim (iptal254, begin, devir2).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = ccd72833b (birleşim, BURADA sürülür) · `go2-255` = a71d74159 (dal claude/ajan-255-go-2-ana) · `nr-255` = 7afdc5400 (dal claude/ajan-255-nr-ana). nry5eski bitince `aday-255/test/bagli-fazla-tahsilat-255.test.mjs` SİLİNİR (oraya geçici kondu).

## Sırayla
1. Yukarıdaki koşuların sonucu. Yeşilse: `git merge` go2-255 ve nr-255 → aday-255 (ikisi de `hof-accounts.js`'e dokunur) → `scratchpad/ad-denet.py` → devir-dz1-253, devir-gecmis-255 ve şüpheli ailesi (ek-tmp/nrkomsu.sh'nin listesi) gerçek ağaçta → etiket `t255-birlesim-3` (deftere yaz) → YENİ tam test (döngü freni) → bağımsız göz `dk-son-1` (metni HAZIR: `dk-son-1-istem.txt`; tek ajan, dört konu).
2. Kullanıcının iki yanıtı: S-255-29 (B seçilirse eski kayıtları ayıran ek iş; `kb-1` metni iki yolda da düzeltilir) · S-255-30 (A ise yedi küçük düzeltme ana oturumda: renew.mjs mergeCardPrices, stock-price.mjs oldOwnersOf `begin`, iptal edilmiş belgenin satırı, hof-boot.js not köprüsü).
3. S-255-20'nin kodu (`routes/invoices.mjs`; `fatura-1` birleştikten sonra) · go-sunucu 7. adım (SendMessage ac2d3485dae560123) · `para-2`, `para-3` ajanları (`dk-son-1` temiz çıkınca).
4. `fatura-1` bitince: kendi koşularım, gizli kabul (255-dalga1/fatura), iki bağımsız göz; sonra `fatura-2`.
5. ZEMİN: Z6b (release.yml'nin Testler işi iki işe; ölçü `scratchpad/yayin47-adim.tsv`), dolu diskin cümlesi (ana-yk/z8-yedek), sürücü Z7 (7), Z4 hızı, BILANCO.md, ci.yml satırları · kb-1 / mb-1 koşuları · `kapi` işi (özel metin) · `kucuk-o` (site; canlıya yalnız onayla).
6. `tablo`: gizli kabul, iki saat dilimi, hız. `kucuk`: gizli kabul uyarlaması. `dk-para-3`ün iki eski hususu (taksite sayılmış çek yeni yılda dönünce; Mahsup Et'te devrin özet satırı) → `para-3`ün metnine.
7. `gecmis`: kalan adım ve kullanıcıya söylenecekler yalnız özel notta (kararlar.md).
