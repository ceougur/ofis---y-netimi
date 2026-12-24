# 2.5.5 — KALDIĞIM YER (ana oturum; 09:56 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-5 … BM-255-BIRLESIM). Kararlar orada; burada yalnız sıradaki iş.

## Süren
- Ajanlar: `dk-para-sira` ve `dk-go-hesap` (yedek dalları claude/ajan-255-dk-…). Biten dört gözün son iletileri `ana-yanit/`.
- Koşular: `gunluk` paketi (ekran senaryosu + iki saat dilimi) → `ek-tmp/g4/e2e.txt`, `gunluk-UTC.txt`, `gunluk-Istanbul.txt`; `kucuk` paketi (eski kodda F4, F5; yeni kodda iki saat dilimi; eski kodda F4 + F5 BİTTİ: 21 geçti, 4 kırmızı — beklenen) → `ek-tmp/kucuk3/*.txt`, `kucuk3-utc.txt`. (`ek-tmp` = /root/destek-ortam/ana-yk/ek-tmp)

## Sırayla
1. `gunluk` (ağaç ana-yk/gunluk-255, dal claude/ajan-255-gunluk-ana = eded8bbdf): koşuları oku (beklenen tek kırmızı G9-1'in üst açıklaması, §13 yaması go'dan sonra) · 3–5 mutant (stock-price.mjs, renew.mjs mergeCardPrices) · komşular: devir-d3-*, devir-d4a*, devir-d4c*, devir-p345e-matris-253, p4b-devirli-raporlar-253, bank-post-izinli, duzenle-korunur-254, sema-kapisi-bs7 · 200 belge toplu silmenin hızı · `gunluk-girdi.md` madde 10–14 ve §9 yeni kurala göre · dar kontrol metni ve yeni ajan (`dk-gunluk-2`).
2. Birleşim ağacı (ana-yk/birlesim-255, dal claude/ajan-255-birlesim-ana = c5f9d1c69): 50c21c86e (`report-center.mjs` çakışması: iki tarafın değişikliği de kalır), d62538ed3, 3b3d29103 → dar testler → `fatura-1` ajanı bu ağacın tepesinden (görev metni `kod-uret.py` ile; iş emri fatura-1-girdi.md).
3. `kucuk`: koşuları oku, resimlere bak, dar kontrolü `dk-gunluk-2` ile aynı ajana ver (küçük fark).
4. `go` düzeltme turu (ağaç ana-yk/go-255 = 3b2a12b9a): dk-go-ekran B1–B9 + dk-go-hesap bulguları + F8, A1 + altı karar + iki beklenti (supheli-degersiz-m2t5-251, odeme-hatirlatma-254) + kutunun görünürlüğü (D BM-255-GO-GOZ-EKRAN).
5. `para-1` düzeltme turu (ağaç ana-yk/para1-255 = 2bf8999d2): dk-para-devir'in beş bulgusu + dk-para-sira'nınkiler; iki beklenti (D BM-255-PARA1-BEKLENTI); sonra tam test, birleşim; ardından `para-2` (iş emrine K-1 = bankadaki çek YAZILACAK, D BM-255-IKINCI-DEVIR) ve `para-3` ajanları, S-255-19, go-sunucu 7. adım.
6. ZEMİN kalanları (dolu diskin cümlesi ana-yk/z8-yedek, sürücü Z7 (7), Z4 hızı, BILANCO.md), kb-1 / mb-1 koşuları, `kapi` işi (özel metin), onizle ve kucuk-o birleşimleri.

## Kullanıcıya
- Sorulacak: S-255-20 ve S-255-22 (örnekleri önce programda denenir), geçmiş temizliğinin beş sorusu (özel not).
- Söylenecek: Gider Ödemesi kutusu yalnız gerektiğinde çıkar; küçük işlerin iki düzeltmesi ana oturumda yapıldı; bankadaki çek ikinci yıl devrini durduruyordu, 2.5.5'te düzelir; 2.5.4'ün GitHub'daki yayın sonrası testi (#47) bitince sonucu.
