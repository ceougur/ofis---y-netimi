# 2.5.5 — KALDIĞIM YER (ana oturum; 15:58 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu, C'nin ilk maddesi (S-255-32) ve en alttaki D kayıtları (BM-255-ISLEYIS-1, BM-255-UZAKTA-2, BM-255-KILIT-KESINTI). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcıdan beklenen
- S-255-32 (FREN SORUSU, beklenir): davalık müşteride yanlış Mutabakat uyarısı düzeltilsin mi (öneri: evet). Aday hazır: dal claude/ajan-255-o5-ana, b681b83bf; ağaç /root/destek-ortam/ana-yk/o5-255; BİRLEŞMEDİ.
- İki yayın metnini GitHub'da yapıştırması (görev #130; ayrıntı özel notta).
- Kullanıcı 15:23–17:30 UTC arası uzakta; dönünce DÖNÜŞ LİSTESİ yazılır.

## Süren
- Tam test 38926025f = `t255-birlesim-5` (özet: ana-yk/para254-tmp/kapi/255-birlesim-5/). p00 ve p01 bitti: 4.214 / 4.217, üç kırmızının üçü de bilerek değişen davranışın eski beklentisiydi, düzeltildi. p02 ve p03 sürüyor, kırmızı yok.
- Ajanlar: `dk-son-3` a34a2d33cee999732 (bulguları O1–O5; O1, O2, O4 düzeltildi, O3 bilinen sınır, O5 = S-255-32) · `dk-son-4` a6331fdcd2886bf4a (KDV payı ve süzgeç düzeltmeleri) · `fatura-2` a971564e99c374cc0 (kodu birleşti, raporu sürüyor) · ayrı güvenlik işinin kodu ab35b21e9f8c55e98 (ÖZEL: iletisi depoya yazılmaz).
- Ağaçlar (/root/destek-ortam/ana-yk): `gunluk-255` = 59d5c7281 = `t255-birlesim-6` · `para-dar-255` = 25a09cc5f (BİRLEŞİM UCU, dal claude/ajan-255-birlesim-ana) · `zemin-255` = 8c546b680 (kılavuz 2.5.5 + iki görüntü, dal claude/ajan-255-kilavuz-ana) · `o5-255` = b681b83bf (aday) · `rest-dene` = ace3aad17 (2.5.4) · `eski-d3` = 457dc9ebf (eski kod).

## Sırayla
1. Tam test bitince kırmızıların NEDENİ okunur; açıklanmışsa `para-2` ve `para-3` ajanları birlikte (kod-para-2-istem.txt, kod-para-3-istem.txt; taban `t255-birlesim-6`; `ana-yanit.py`nin AD sözlüğüne eklenir).
2. S-255-32'nin yanıtı: A → o5-255 birleşir (komşu testleri `ek-tmp/o5-k1.txt`, üreteç `ek-tmp/o5u-3.txt`), bir tam test (para-2 / para-3 ile birlikte), bağımsız göz. B → BİLİNEN SINIR.
3. `dk-son-3`, `dk-son-4`, `fatura-2` bitince iletileri kaydedilir; bulgular TOPLU, tek turda, ana oturumda.
4. Kâhin bakımı 2 (`kahin-2-girdi.md` §C para-2 / para-3 birleşince) · hız ölçümleri (boş makine) · kb-1 / mb-1 koşuları.
5. Güvenlik işi: ajan bitince ana oturumun denetimi; canlıya yalnız o gün kullanıcı onayıyla.
6. SON-ADAY.md.
