import subprocess
T=subprocess.run(['date','-u','+%H:%M'],capture_output=True,text=True).stdout.strip()
m=f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-UC-SAAT, -KART-MAHSUP, -KAPALI-KART, -H34-H35-2, -DK-SON-5, -SORU-YANIT-13, -KABUL-A9). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcının süren sözü
- 18:05:29 UTC, AYNEN: "3 saat yeni ajan başlatma" → **21:05:29 UTC'ye kadar yeni ajan / iş akışı YOK** (zamanlayıcı 21:06'da haber verir). Çalışan iki ajan sürer (`kb-3`, güvenlik işinin gözü).
- Bekleyen karar sorusu YOK (S-255-36 = A yanıtlandı 18:42). İki yayın metnini GitHub'da yapıştırması duruyor (görev #130).

## BİRLEŞİK AĞAÇ
`/root/destek-ortam/ana-yk/aday9-255` = dal **claude/ajan-255-aday-ana** (ed6c6ecd9): `t255-birlesim-7` + S-255-33 + KDV payı (46e427aef) + uyarı yazısı (b759a64b8) + `para-2` + `para-3` + kart düzeltmeleri (kart-ana) + ZEMİN-2 + kılavuz (sürüm 2.5.5). İki küçük özel madde YALNIZ yerelde (gönderilmez). Eksik: S-255-36'nın düzeltmesi (dal claude/ajan-255-kdv-kutu-ana), ekran senaryosu tam yeşil olunca birleşir.

## Süren
| İş | Nerede | Bitince |
|---|---|---|
| Tam `npm test` (birleşik ağaç + iki yerel madde = yerel fc70db6ae, UTC) | görev btz4f6stw; `/root/destek-ortam/ana-yk/para254-tmp/kapi/a9-tam/ozet-a9-tam.txt` | kırmızıların nedeni okunur; bilinen: `mutabakat-yil-donumu` (tohum 88 ile düzeldi, o commit'te yok) |
| KDV payı ekran senaryosu, düzeltmenin son hâli | `ek-tmp/kutu-yeni3.txt` | 43 / 43 ise commit + birleşim |
| Günlük setler 2.5.4'te (S-255-30 ile çıkan davranış iki sürümde aynı mı) | `255-dalga1/gunluk/*.254.txt` | aynıysa hücreler '2.5.4'teki gibi' beklentisine çevrilir |
| `kb-3` (cari modelinin küçük eki) | ajan a80e27c944056c2cb; dal claude/ajan-255-kb-3 | ileti saklanır, bağımsızlık taraması, ana oturumun bir koşusu |
| Ayrı güvenlik işinin bağımsız gözü | ÖZEL; iletisi depoya yazılmaz | ana oturum değerlendirir; canlıya yalnız o gün onayla |

## Sırayla
1. S-255-36 düzeltmesi birleşir; dört beklentisi güncellenen kabul seti yeniden koşulur (go/kabul-para, go/kabul-ekran, gunluk iki set).
2. Belge: sürüm belgesi ve kılavuza `taslak/PARA-BELGE.md` satırları (örnekler iki sürümde yürütüldü, `255-ara1/belge-ornek2.mjs`: 900 / 100 → 800; 600'lük kartın 300'ü ödenmiş, yeni 600'lük fatura → sınır 600, önceden 300; Mahsup Et 110 → 590) ve bilinen sınırlar (H34, KDV payının susması, bölünmemiş kalan).
3. 21:06'dan sonra gözler (metinleri 21:06'ya kadar hazır): `dk-para2`, `dk-para3` (hesap, ekran; kart-ana, bölünmemiş kalan ve kapalı kart cümlesi dahil), iki küçük fark (uyarı yazısı b759a64b8, kutu).
4. Bulgular ana oturumda tek turda, uç durum süzgecinden → son birleşim, etiket `t255-birlesim-8`.
5. Kâhin ↔ program, hız (boş makine), PDF, SON-ADAY.md §4'ten sonrası.
"""
open('/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md','w',encoding='utf-8').write(m); print('yazıldı',T)
