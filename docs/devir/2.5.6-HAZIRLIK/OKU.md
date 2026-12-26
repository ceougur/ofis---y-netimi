# 2.5.6 hazırlığı: betikler ve deneme farkları

2.5.6 iş listesindeki kartların (docs/devir/2.5.6-IS-LISTESI.md) "H/…" diye andığı dosyalar. 25.12.2026'da, 2.5.5'in son kodunda (9eb39f78c) koşuldu.
Buradaki .diff dosyaları DENEMEDİR, teslim edilecek düzeltme değildir: hiçbiri tam testten, kâhinden ve bağımsız kontrolden geçmedi. Yeni kod yine sıfırdan, testiyle yazılır.

| Klasör | Kartlar | İçinde |
|---|---|---|
| fiyat/ | 1.1, 2.3 | `kilit2.mjs` 13 örneklik kabul betiği (`ortak.mjs` ister) · `kilit4.mjs` soru 2 ve 3'ün 14 sırası (a–n; 26.12.2026) · `turet.mjs` fiyatı belgelerden hesaplayan deneme kuralı · `ikiz.mjs` ve `devirli.mjs` rastgele ürünler · `deneme-turetme.diff`, `kilit-a.diff`, `kilit-b.diff` |
| devir-kdv/ | 1.11, 2.1, 2.2 | `ikinci-bag.mjs`, `x21.mjs`, `bag-ayrinti.mjs`, `bag-iki-kok.mjs` (2.1) · `karsi-yon.mjs`, `karsi2.mjs`, `x22.mjs`, `kilitli.mjs` (2.2; soru 1, yıl açık / kilitli / devirli) · `s1.mjs`, `dk5-devir.mjs` (1.11) · `deneme-bag.diff`, `deneme-net.diff`, `deneme-kdv.diff` |
| ekran-diger/ | 1.8, 1.9, 1.10, 2.4, 2.5 | `adim.mjs` + `a20*.json` (2.5; `adim.mjs` 1.7 için de kullanılır) · `yer-iki-bozuk.mjs` (1.9; kopyanın test/ klasöründen koşulur) · `curut-ekran.mjs` (1.8, 1.10) · `yoklama-*.diff` |
| iade-kart/ | 1.4, 1.5, 1.7 | `kisa.sh`, `hkos.sh`, `say.py`, `kisa-sinav/`, `hakem/` (1.4) · `uyari.mjs`, `uyari2.mjs` (1.5) · `y51b.json`, `k.json`–`k4.json`, `gecikmis-fazla.json`, `fuzz.mjs` (1.7) · `onceden-odenmis-kart.json` (A38) · `tek-kart-iade-1.json`, `-2.json`, `soru-10.json`, `soru-10-tam.json` (A39) · `soru-6.json` (A29) · `yedi.mjs` (A28; `KOK=<kopya> node yedi.mjs`) · `adim-fatura.mjs`: `adim.mjs`'in faturaların açık tutarını da yazan hâli · `1.4-…`, `1.5-…`, `1.7-…` farkları |
| whatsapp/ | F1 | `deneme-yenileme.diff` (kapıcıya konup kaldırılan geçici deneme) · `deneme-yenileme.test.mjs` (sahte Meta ile 8 denetim; kopyanın test/ klasöründen koşulur). Yalnız çağrının örneğidir, kalıcı kod değildir |

Koşmadan önce:
1. Kodun ayrı bir kopyası alınır: `git archive <commit> | tar -x -C <kopya>`; node_modules kopyaya da konur. Ana ağaçta koşulmaz (ders 23, 29).
2. Betiklerin içinde o günkü makinenin tam yolları var (/root/destek-ortam/…); yeni kapsayıcıda bu yollar kendi klasörünüze çevrilir.
3. Hepsi `HUKUK_LICENSE_URL=http://127.0.0.1:9` ile ve yük sarıcısının içinde koşulur (dersler 30, 52).
4. Önce DEĞİŞTİRİLMEMİŞ kodda koşulur ve karttaki "bugün" sayıları görülür; o sayı çıkmıyorsa betik ya da ortam yanlıştır.
