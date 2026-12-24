# 2.5.5 — KALDIĞIM YER (ana oturum; 10:11 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-5 … BM-255-YAYIN-47). Kararlar orada; burada yalnız sıradaki iş.

KULLANICI İSTEĞİ (10:19 UTC 24.12, AYNEN: "bu turu bitirince sıkıştırma hazırlığı yap"): borç sırasının düzeltme turu (2. madde) bitip yedeğe gidince belgeler yenilenir, kod yedeğe gönderilir, kullanıcıya "hazır" denir.

## Süren
- Ajanlar: `fatura-1` (kod; dal claude/ajan-255-fatura-1, taban t255-fatura = f3391ed58) · `dk-gunluk-2` (günlük işin ve küçük işlerin son düzeltmeleri) · `dk-para-sira` (borç sırası, hesap) · `dk-go-hesap` (Gider Ödemesi, hesap). Biten gözlerin iletileri `ana-yanit/`.
- Koşular (`ek-tmp` = /root/destek-ortam/ana-yk/ek-tmp): `gunluk` komşularının sonuncusu `g5-stok.txt`; alış fiyatı mutantları `g5/mutant.py`.

## Sırayla
1. `gunluk`: mutant sonuçlarını oku (beklenen: hepsi yakalanır) · 200 belgelik toplu silmenin hızı · `dk-gunluk-2` bitince bulgular.
2. `para-1` düzeltme turu (ağaç ana-yk/para1-255 = 2bf8999d2): dk-para-devir'in beş bulgusu + dk-para-sira'nınkiler, TEK turda; iki beklenti (D BM-255-PARA1-BEKLENTI); sonra tam test, yeni dar kontrol, birleşim ağacına; ardından `para-2`, `para-3` ajanları, S-255-19, go-sunucu 7. adım.
   Nedenler okundu: (1) devrin ilk anı `devir.years`'a ayrı alan (kayıttaki createdAt'ten gelir, 2.5.4 ile yenilenmiş dosyada da doğru) · (2) `app.mjs` iptaline stok ve kasa izni + günlük · (3) iptalden ÖNCEKİ taban saklanır, yeni yıl satırı ikisinden birine eşitse 'iki yerde' değildir; kartın bütün satırları birlikte taşınır · (4) kartı iadeden sonra değişmiş iade kaydı AYNEN kalır · (5) `withHeld` ve `assertRoom` 'hangi taksit' sorusunda geçmişi okur.
3. `go` düzeltme turu (ağaç ana-yk/go-255 = 3b2a12b9a): dk-go-ekran B1–B9 + dk-go-hesap bulguları + F8, A1 + altı karar + iki beklenti (supheli-degersiz-m2t5-251, odeme-hatirlatma-254) + kutunun görünürlüğü (D BM-255-GO-GOZ-EKRAN) + hof-accounts.js §13 yaması (G9-1).
4. `fatura-1` bitince: kendi koşularım, gizli kabul (255-dalga1/fatura), iki bağımsız göz; sonra `fatura-2` ajanı.
5. ZEMİN kalanları (release.yml'nin test işini bölmek, dolu diskin cümlesi ana-yk/z8-yedek, sürücü Z7 (7), Z4 hızı, BILANCO.md), kb-1 / mb-1 koşuları, `kapi` işi (özel metin), `kucuk-o` (site; canlıya yalnız onayla).
6. `tablo`: kendi koşularım (gizli kabul, iki saat dilimi, hız: Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn).

## Kullanıcıya
- Sorulacak: S-255-20 ve S-255-22 (örnekleri önce programda denenir), geçmiş temizliğinin beş sorusu (özel not).
- Söylenecek: Gider Ödemesi kutusu yalnız gerektiğinde çıkar; küçük işlerin iki düzeltmesi ana oturumda yapıldı; bankadaki çek ikinci yıl devrini durduruyordu, 2.5.5'te düzelir; 2.5.4'ün GitHub'daki yayın koşusu yeşil bitti; geçmiş provası temiz.
