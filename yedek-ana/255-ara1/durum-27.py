import os
T=os.environ['T']
open('/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md','w',encoding='utf-8').write(f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 25.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` en alttaki D kayıtları (BM-255-SON-5, -SON-6, S-255-42 = A, İDDİA SINAMASI). Son aday kapısının sırası: `SON-ADAY.md` (§4 bitti; §5 sırada).

## Kullanıcının süren sözü
- 25.12 04:47, AYNEN: "A" → S-255-42 = A (Görüşme Notu, Stoktan Satış, iade alacağı 2.5.5'te). 04:50, AYNEN: "Son adaya uyalaşamdık mı hiç geceden beri" → yanıtlandı; verilen tahmin (TSİ): cümle denemesi ve düzeltmeler 10.30 · yerel son testler 17.00 · GitHub gece yarısına doğru · paket 26 Aralık sabahı, onayıyla. Kayarsa hemen yazılır.
- 24.12 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ). 05:49, AYNEN: "artık durma devam et, ajanlarıda başlat".
- YANIT BEKLEYEN (acele değil): S-255-38 (öneri A: 2.5.6'da) · ayrı güvenlik işinin canlıya alınacağı gün · iki yayın metnini GitHub'da yapıştırması (görev #130).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday9-255` = ADAY, dal claude/ajan-255-aday-ana, uç 8499a3f30 (dokuz düzeltme).
- `duzelt-255` = adayın üstüne dar kontrolün beş eksiğinin düzeltmesi, dal claude/ajan-255-duzelt-ana, uç 3383d9259. İddia sınamasının bulguları da BURADA düzeltilir; bitince `aday9-255`te `git merge --ff-only`.
- `eski-8499` = 8499a3f30'un kopyası (yeni hücrelerin düzeltmesiz kod kırmızısı); `son-eski` = 400441c28'in kopyası. İkisi de iş bitince silinir. `yerel9` yalnız yerel (gönderilmez).

## Süren (arka plan)
1. Üç ekran senaryosu, düzeltilmiş kodda (kucuk, degersiz-kdv-payi, gider-odemesi): çıktılar `ana-yk/ek-tmp/son-tur/d-senaryo-*.txt`.
2. Tam test İstanbul, 8499a3f30 (`para254-tmp/kapi/a14-ist/ozet-a14-ist.txt`): amacı erken kırmızı bulmak; son kodda yeniden koşar.
3. İddia sınaması (Workflow wf_c7c21187-776; yedi göz + çürütücüler; dallar claude/ajan-255-iddia-<ad>; yeniden BAŞLATILMAZ).

## Sırayla
1. İddia bulguları: ana oturum kendisi üretir; önce ÇELİŞKİ DENETİMİ; yalnız YÜKSEK / ORTA ve kullanıcıyı etkileyen düzeltilir (yanlış cümle → cümle düzelir), hepsi TEK turda, `duzelt-255`te. Öbürleri 2.5.6 / BİLİNEN SINIR.
2. Küçük dar kontrol (yeni ajan; yalnız 8499a3f30 → yeni uç; ad dk-inceleme-2). Yine YÜKSEK / ORTA çıkan madde sürümden ÇIKAR, kullanıcıya söylenir.
3. SON-ADAY.md §5: tam test iki saat dilimi (İstanbul 21:00 UTC'yi, UTC 00:00'ı geçmez) · 172 ekran adımı (`yedek-ana/255-kapi/ci-e2e.tsv`) · DOKUNMADAN KAYDET üçü · banka planlı e2e'leri · modeller (defter ve muhasebe yeniden) · gerçek veri · yedek tatbikatı · ekran yürüyüşü.
4. §6 GitHub (CI, UD, windows.yml ×2) → §7 PR ve paket (kullanıcı onayıyla).
""")
print('durum',T)
