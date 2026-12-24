import subprocess
T=subprocess.run(['date','-u','+%H:%M'],capture_output=True,text=True).stdout.strip()
m=f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-UC-SAAT, -KART-MAHSUP, -KAPALI-KART, -H34-H35-2, -DK-SON-5, -SORU-YANIT-13, -KUTU-BIRLESTI, -KABUL-A9-2). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcının süren sözü
- 18:05:29 UTC, AYNEN: "3 saat yeni ajan başlatma" → **21:05:29 UTC'ye kadar yeni ajan / iş akışı YOK** (zamanlayıcı 21:06'da haber verir). Çalışan TEK ajan `kb-3`tür, sürer.
- Bekleyen karar sorusu YOK (S-255-36 = A yanıtlandı ve birleşti). İki yayın metnini GitHub'da yapıştırması duruyor (görev #130).

## BİRLEŞİK AĞAÇ
`/root/destek-ortam/ana-yk/aday9-255` = dal **claude/ajan-255-aday-ana** (**fd4c21a56**): `t255-birlesim-7` + S-255-33 + KDV payı (46e427aef) ve kutusu (6d5918538) + uyarı yazısı (b759a64b8) + `para-2` + `para-3` + kart düzeltmeleri (kart-ana) + ZEMİN-2 + kılavuz (sürüm 2.5.5). İki küçük özel madde YALNIZ yerelde (`ana-yk/yerel9`; gönderilmez, son birleşimde genel iletiyle).

## Süren
| İş | Nerede | Bitince |
|---|---|---|
| Tam `npm test` (birleşik ağacın 18:28 hâli + iki yerel madde = yerel fc70db6ae, UTC) | görev btz4f6stw; `/root/destek-ortam/ana-yk/para254-tmp/kapi/a9-tam/ozet-a9-tam.txt` | kırmızıların nedeni okunur; bilinen: `mutabakat-yil-donumu` (tohum 88 ile düzeldi, o commit'te yok). Sonra giren farklar (uyarı yazısı, kutu, tohum) kendi testleriyle yeşil |
| Beklentisi güncellenen beş kabul seti, son ağaçta | görev bpamm3vg0; `255-dalga1/{{go,gunluk,fatura}}/*.a9b.txt` | hepsi tutmalı |
| `kb-3` (cari modelinin küçük eki, öz testi koşuyor) | ajan a80e27c944056c2cb; dal claude/ajan-255-kb-3 | ileti saklanır, bağımsızlık taraması, ana oturumun bir koşusu |

- BİTENLER: `para-2`, `para-3` (raporu ana oturum tamamladı), `dk-son-5`, ayrı güvenlik işinin gözü (YÜKSEK yok; değerlendirme özel klasörde bekliyor).

## Sırayla
1. Belge: sürüm belgesi ve kılavuza `taslak/PARA-BELGE.md` satırları (örnekler iki sürümde yürütüldü, `255-ara1/belge-ornek2.mjs`: 900 / 100 → 800; 600'lük kartın 300'ü ödenmiş, yeni 600'lük fatura → sınır 600, önceden 300; Mahsup Et 110 → 590) ve bilinen sınırlar (H34, KDV payının susması, bölünmemiş kalan). KDV maddesi kılavuza GİRMEZ (kullanıcı).
2. Gözlerin görev metinleri 21:06'ya kadar hazırlanır: `dk-para2`, `dk-para3` (hesap, ekran; kart-ana, bölünmemiş kalan, kapalı kart cümlesi dahil), iki küçük fark (uyarı yazısı b759a64b8, kutu 6d5918538). Taban `t255-birlesim-6` (59d5c7281), baş = birleşik ağaç.
3. Güvenlik işinin iki orta ve üç düşük notu değerlendirilir (özel klasör).
4. 21:06'dan sonra gözler; bulgular ana oturumda tek turda, uç durum süzgecinden → son birleşim, etiket `t255-birlesim-8`.
5. Kâhin ↔ program, hız (boş makine), PDF, SON-ADAY.md §4'ten sonrası.
"""
open('/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md','w',encoding='utf-8').write(m); print('yazıldı',T)
