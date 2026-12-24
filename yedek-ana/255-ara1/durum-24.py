import os
T=os.environ['T']; K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md'
m=f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-GOZLER-4-SONUC, -KAHIN-4, -GOZLER-5, -MUH-25, S-255-38). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcının süren sözü
- 21:03, AYNEN: "Muhasebe modelinde 2.5.3'ten beri bilinen birkaç farkıda haller" → SÜREN İŞ (aşağıda 1–2).
- 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ).
- 05:49, AYNEN: "artık durma devam et, ajanlarıda başlat".
- SORULDU, yanıt bekleniyor: S-255-38 (A: 2.5.6'da / B: şimdi; öneri A; yanıt gelene kadar A) ve ayrı güvenlik işinin canlıya alınacağı gün. İki yayın metnini GitHub'da yapıştırması duruyor (görev #130).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday9-255` = BİRLEŞİK AĞAÇ, dal claude/ajan-255-aday-ana, uç **9232e1cd3** (program kodu fa3c50780; üstüne sürüm belgesi 716b99fc4 ve kılavuz PDF'i). Modellerin son bakımı buraya henüz birleşmedi.
- `kahin-255` = modeller + karşılaştırma araçları, dal claude/ajan-255-kahin-ana, uç **94db78c22** (sürücü bakımı 10g).
- `yerel9` yalnız yerel (gönderilmez). `para254-kapi` = süren tam testin ağacı.

## Süren
1. Tam `npm test`, İstanbul saati, fa3c50780 (etiket a11-ist; 23:12:01'de başladı; özet `ana-yk/para254-tmp/kapi/a11-ist/ozet-a11-ist.txt`). 00:00 UTC'yi geçer: UTC gününe bakan testin kırmızısı şüphelidir (ders 22), tek başına yeniden koşulur.
2. Modeller: `kb-5` (cari bakım 53), `mb-4` (muhasebe bakım 26) — girdi `kahin-4-girdi.md`; dallar claude/ajan-255-kb-5 / -mb-4.
3. İki ayrı bakışla son kontrol: `dk-olcu-1` (karardan hesap), `dk-olcu-2` (günlük iş); dallar claude/ajan-255-dk-olcu-1 / -2. GİDER ÖDEMESİ AİLESİNİN DÜZELTME HAKKI BİTTİ: yeni bulgu uç durumsa BİLİNEN SINIR, değilse kullanıcıya sorulur ve BEKLENİR.
   Şimdiden gelen: dk-olcu-1 B-1 — satışı tahsil edilmeden iade edilmiş kişiden SONRA bağsız para alınmışsa iade tutarı açık borç sayılır (gider 20.000 yerine 10.000); 2.5.4'te hiç yazılmıyordu, gerileme değil.
4. Muhasebe karşılaştırmasının bütün `s` senaryoları (etiket s25, UTC); ilk 205 senaryoda sınıfsız fark 0.

## Sırayla
1. kb-5 ve mb-4 biter → iletileri `ana-yanit/`; `kahin-255`e birleşir (sürücü dosyaları koşu sürerken DEĞİŞTİRİLMEZ).
2. Bütün muhasebe senaryoları iki saat diliminde (`muh-parca.sh kahin-255 <etiket> <tz> 4 aday9-255`), bütün cari senaryoları (`cari-parca.sh`), `test:kahin-defter` (187 / 187), iki modelin öz testi → `kahin-255` → `aday9-255`.
3. Gizli kabul `go` (para, defter, ekran); HIZ (boş makine) `255-ara1/hiz/hiz-255.sh /root/destek-ortam/ana-yk/aday9-255 son1`.
4. Son birleşim, etiket `t255-birlesim-8` (etiket defterine) → SON-ADAY.md §4'ten sonrası. Ekran testi listesi `yedek-ana/255-kapi/ci-e2e.tsv` (172 adım).

## Biten (bu bölümde)
- Gider Ödemesi'nin ölçüsü ilk isteğe döndü (yalnız AÇIK borç; birbirini kapatmış kayıtlar açılmaz), ikinci yıl devrinde kâr payı fiş fiş, taksit makbuzunda etiket (072e5106e, fa3c50780): 19 / 19 ve 46 / 46 iki saat diliminde, ekran 116 / 116.
- Muhasebe modelinin kuralı değişen 32 senaryosunda açıklanamayan fark kalmadı (BM-255-MUH-25).
- Kılavuz: PDF 39 / 39, metin 795 / 795.
"""
open(K,'w',encoding='utf-8').write(m); print('durum',T,len(m))
