import os
T=os.environ['T']
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md'
t=f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-BELGE-PARA, -GOZ-METIN-4, -KAPI-GOZ, -KB-3, -KAHIN-SURUCU, -KART-GERI-YUKLE, -TAM-TEST-3, -KABUL-A9-3). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcının süren sözü
- 18:05:29 UTC, AYNEN: "3 saat yeni ajan başlatma" → **21:05:29 UTC'ye kadar yeni ajan / iş akışı YOK** (zamanlayıcı 21:06'da haber verir). Çalışan ajan YOK.
- Bekleyen karar sorusu YOK. İki yayın metnini GitHub'da yapıştırması duruyor (görev #130).
- 19:00, ajanın süresini sordu: bundan sonra ana yanıtı hazır olup yalnız koşu sırası bekleyen ajan KESİLİR, kalan koşuyu ana oturum yapar.

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday9-255` = BİRLEŞİK AĞAÇ, dal claude/ajan-255-aday-ana, uç **6add79187** (kod fd4c21a56 + belgeler, kılavuz PDF'i, bir test beklentisi).
- `kahin-255` = 22d8f3e4e + iki kâhinin son bakımı + sürücünün Gider Ödemesi adımları, dal claude/ajan-255-kahin-ana (1c908a8d4). Farklar işlenince `aday9`a birleşir (program kodu değişmez).
- `yerel9` yalnız yerel (gönderilmez).

## Süren
| İş | Nerede | Bitince |
|---|---|---|
| Tam `npm test` (fc70db6ae, UTC) | görev btz4f6stw; `ana-yk/para254-tmp/kapi/a9-tam/ozet-a9-tam.txt` | kırmızıların nedeni; tek bilinen: `tyk-kapanis-250` S129 (177509ab7 ile düzeldi) ve `mutabakat-yil-donumu` tohumu (6fbd94fee) |
| Cari modeli ↔ program, altı parça | görev bymzdylls; `ana-yk/ek-tmp/cari-hepsi-<n>.txt` | farklar sınıfıyla `BILINEN.json`a: KAPANDI'lar çıkar; hatirlatma, k49-08…10 mizanı, gp05 / gp07 kurgusu, k51-05 nedenleriyle girer (D BM-255-KAHIN-SURUCU, -KART-GERI-YUKLE). Başka fark varsa incelenir |
| Windows benzetimi (açık dosya taşıma) | görev bvu2s28kn; `ana-yk/ek-tmp/tutamak-a.txt` | açık tutamakla taşınan varsa test / kod düzeltilir (ders 48) |

## Sırayla
1. Üstteki üç koşu okunur. Cari modeli İstanbul saatinde ve mutasyonla (`cari-parca.sh`, `cari-kos.sh`); muhasebe sürücüsü (`surucu-kos.sh`) ve `test:kahin-defter`; hepsi temizse `kahin-255` → `aday9-255`.
2. Tam test bitince HIZ (boş makine): `255-ara1/hiz/hiz-255.sh <aday9-255> son1`; gözlerden (21:06) ÖNCE bitmeli.
3. Metin denetimi yeniden (`npm run test:kilavuz-metin`; tek eksik başlık listeye eklendi).
4. 21:06'dan sonra DÖRT göz (`dk-para2`, `dk-para3-hesap`, `dk-para3-ekran`, `dk-son-6`): metinler `<ad>-istem.txt`, üreten `dk-para-uret-2.py <commit>` — başlatmadan önce birleşik ağacın SON commit'iyle yeniden üretilir ve gönderilir. Ayrıca güvenlik işinin küçük son kontrolü (metni özel klasörde yazılacak).
5. Bulgular ana oturumda tek turda, uç durum süzgecinden → son birleşim, etiket `t255-birlesim-8` → SON-ADAY.md §4'ten sonrası. Ekran testi listesi hazır: `yedek-ana/255-kapi/ci-e2e.tsv` (172 adım).
"""
open(p,'w',encoding='utf-8').write(t); print('durum yazıldı',T)
