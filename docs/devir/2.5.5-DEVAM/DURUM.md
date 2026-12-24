# 2.5.5 — KALDIĞIM YER (ana oturum; 11:23 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-PARA1-DUZELTME, BM-255-GUNLUK-GOZ-2, BM-255-BIRLESIM-2). Kararlar orada; burada yalnız sıradaki iş.

KULLANICI İSTEĞİ (10:19 UTC 24.12, AYNEN: "bu turu bitirince sıkıştırma hazırlığı yap"): "iş listesini de güncelle sıkıştırma hazırlığı yaparken" → YAPILDI (11:23 UTC): borç sırası turu bitti, kod ve belgeler gönderildi.

## Süren
- Ajanlar: `fatura-1` (kod; dal claude/ajan-255-fatura-1, taban t255-fatura) · `dk-para-3` (borç sırası düzeltmelerinin bağımsız kontrolü) · `dk-gunluk-3` (günlük işin ikinci turu). İstem metinleri `<ad>-istem.txt`; bitince iletileri `ana-yanit/<ad>.md`.
- Tam `npm test`: 89abbb2ad = `t255-birlesim-2` (özet `/root/destek-ortam/ana-yk/para254-tmp/kapi/255-birlesim-2/ozet-255-birlesim-2.txt`). Bilinen kırmızı YOK.
- Ağaçlar (/root/destek-ortam/ana-yk): `aday-255` = 89abbb2ad (birleşim, BURADA sürülür) · `birlesim-255` = 883c0d422 · `para1-255` = 898c9edbb · `go-255` = 3b2a12b9a · `g6wt` (eski kod f3391ed58, silinebilir).

## Sırayla
1. Mutant m7 için hücre (`devir-goz-255`: geçen yıl netleşmesi olan caride parası alınmış satışın iadesi satır olarak durur).
2. `go` düzeltme turu (yeni ağaç: aday-255'ten): dk-go-ekran B1–B9 (`ana-yanit/dk-go-ekran.md`) + dk-go-hesap'ın notu + F8, A1 + altı karar + iki beklenti (supheli-degersiz-m2t5-251, odeme-hatirlatma-254) + kutunun görünürlüğü (D BM-255-GO-GOZ-EKRAN) + hof-accounts.js §13 yaması (G9-1). Sonra tek bağımsız göz.
3. go-sunucu 7. adım (§3.13: devrin geçmişi × gider karşılığı; ajana SendMessage) · S-255-19 (`assertNormalRoom`) · `para-2` (H1–H36) ve `para-3` (L1–L21) ajanları: ikisi de `dk-para-3` temiz çıkınca.
4. `fatura-1` bitince: kendi koşularım, gizli kabul (255-dalga1/fatura), iki bağımsız göz; sonra `fatura-2` ajanı. Aday-255'e birleşim: `routes/invoices.mjs` ve `hof-invoices.js`te çakışma beklenir.
5. ZEMİN kalanları (release.yml'nin test işini bölmek, dolu diskin cümlesi ana-yk/z8-yedek, sürücü Z7 (7), Z4 hızı, BILANCO.md), kb-1 / mb-1 koşuları, `kapi` işi (özel metin), `kucuk-o` (site; canlıya yalnız onayla).
6. `tablo`: kendi koşularım (gizli kabul, iki saat dilimi, hız: Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn). `kucuk`: gizli kabul uyarlaması.

## Kullanıcıya
- Sorulacak: S-255-20 ve S-255-22 (örnekleri önce programda denenir), geçmiş temizliğinin beş sorusu (özel not).
- Söylenecek: Gider Ödemesi kutusu yalnız gerektiğinde çıkar; küçük işlerin ve günlük işin son düzeltmeleri ana oturumda yapıldı; bankadaki çek ikinci yıl devrini durduruyordu, 2.5.5'te düzelir; geçmiş provası temiz.
