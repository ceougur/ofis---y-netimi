# 2.5.5 — KALDIĞIM YER (ana oturum; 11:52 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu, C'nin AÇIK OLANLAR satırı ve en alttaki D kayıtları (BM-255-GO-TUR, BM-255-TAM-2). Kararlar orada; burada yalnız sıradaki iş.

## Süren
- Ajanlar: `fatura-1` (kod; dal claude/ajan-255-fatura-1, taban t255-fatura) · `dk-para-3` · `dk-gunluk-3`. İstem metinleri `<ad>-istem.txt`; bitince iletileri `ana-yanit/<ad>.md`.
- Tam `npm test`: 89abbb2ad = `t255-birlesim-2` (özet `/root/destek-ortam/ana-yk/para254-tmp/kapi/255-birlesim-2/ozet-255-birlesim-2.txt`). Bilinen kırmızılar: cheques-overview ve duzenleme-pencereleri (eb10bffe2'de düzeldi), devir-dz1-253 (S-255-28'i bekler).
- Gider Ödemesi turunun komşuları: `/root/destek-ortam/ana-yk/ek-tmp/go2komsu.sh` (çıktılar go2-*.txt).
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = eb10bffe2 (birleşim, BURADA sürülür) · `go2-255` = 2e24fc6b9 (dal claude/ajan-255-go-2-ana) · `birlesim-255`, `para1-255`, `go-255` önceki uçlar.

## Sırayla
1. `go` turu: komşular → gizli kabul (255-dalga1/go; ekran betiği yeni kurala uyarlandı) → tek bağımsız göz (`dk-go-3`) → aday-255'e birleşim → tam testte.
2. Sekiz sorunun yanıtları: S-255-28 (stok devri; devir-dz1-253 ona bağlı), S-255-20, S-255-22, geçmiş temizliği.
3. go-sunucu 7. adım (§3.13; ajana SendMessage; devredilmiş dosyada Gider Ödemesi çifti dahil) · S-255-19 (`assertNormalRoom`) · `para-2` (H1–H36) ve `para-3` (L1–L21) ajanları: ikisi de `dk-para-3` temiz çıkınca.
4. `fatura-1` bitince: kendi koşularım, gizli kabul (255-dalga1/fatura), iki bağımsız göz; sonra `fatura-2`. Birleşimde `routes/invoices.mjs` ve `hof-invoices.js` çakışması beklenir.
5. ZEMİN kalanları (release.yml'nin test işini bölmek, dolu diskin cümlesi ana-yk/z8-yedek, sürücü Z7 (7), Z4 hızı, BILANCO.md, ci.yml satırları), kb-1 / mb-1 koşuları, `kapi` işi (özel metin), `kucuk-o` (site; canlıya yalnız onayla).
6. `tablo`: gizli kabul, iki saat dilimi, hız (Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn). `kucuk`: gizli kabul uyarlaması.

## Kullanıcıya
- Söylenecek: Gider Ödemesi kutusu yalnız gerektiğinde çıkar; bankadaki çek ikinci yıl devrini durduruyordu, 2.5.5'te düzelir; geçmiş provası temiz.
