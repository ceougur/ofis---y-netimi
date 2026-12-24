import os
T=os.environ['T']; K='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md'
m=f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-MUH-DEVIR, S-255-38, -DK-ALINAN, -KAHIN-3, -GOZLER-3-SONUC, -TAM-TEST-6, -GOZLER-4). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcının süren sözü
- 21:03, AYNEN: "Muhasebe modelinde 2.5.3'ten beri bilinen birkaç farkıda haller" → SÜREN İŞ (aşağıda 1–2).
- 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ).
- 05:49, AYNEN: "artık durma devam et, ajanlarıda başlat".
- SORULACAK iki soru (turun son iletisinde): S-255-38 (A: 2.5.6'da / B: şimdi; öneri A) ve ayrı güvenlik işinin canlıya alınacağı gün. İki yayın metnini GitHub'da yapıştırması duruyor (görev #130).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday9-255` = BİRLEŞİK AĞAÇ, dal claude/ajan-255-aday-ana, uç **97186b3a4** (program kodu baf1a93ed; üstüne iki modelin birleşimi a3a095fce ve ekran senaryosunun tarih düzeltmesi).
- `kahin-255` = modeller + karşılaştırma araçları, dal claude/ajan-255-kahin-ana, uç 74b1ccd51 + commit'siz sürücü bakımı 10e (finansman gideri türü programdan okunur, arşiv bilançosunda dönem sonucu, Excel kartının vade düzeni; betikler ana yedekte `255-ara1/muh-surucu-10e*.py`).
- `yerel9` yalnız yerel (gönderilmez). `para254-kapi` = süren tam testin ağacı.

## Süren
1. Tam `npm test`, İstanbul saati, a3a095fce (etiket a10-ist; 22:02:35'te başladı; özet `ana-yk/para254-tmp/kapi/a10-ist/ozet-a10-ist.txt`). 00:00 UTC'yi geçerse UTC gününe bakan testin sonucu şüphelidir (ders 22).
2. Ajanlar: `mb-3` (muhasebe modeli bakım 25), `dk-gider-2` (Gider Ödemesi'nin borç sırası), `dk-devir-2` (devirde evrak ve kâr aktarımı, makbuz, uyarı yazısı).
3. Muhasebe karşılaştırmasının seçili senaryoları (etiket fin1, sürücü 10e).

## Sırayla
1. mb-3 biter → iletisi `ana-yanit/mb-3.md`; `kahin-255`e birleşir; sürücü 10e'nin sınıfları (s174a ön izleme dağılımı, S-255-38 ailesi: rastgele-1 no 851, rastgele-2 no 800, s214a), ateşlemeyen eski sınıflar kalkar → commit.
2. Bütün muhasebe senaryoları iki saat diliminde (`muh-parca.sh kahin-255 <etiket> <tz> 4 aday9-255`), bütün cari senaryoları (`cari-parca.sh`), `test:kahin-defter` (187 / 187), iki modelin öz testi → `kahin-255` → `aday9-255`.
3. İki dar kontrolün bulguları (uç durum süzgeci; Gider Ödemesi ailesinin ikinci ve son düzeltme hakkı) → gerekirse tek düzeltme turu + bir tam test.
4. Gizli kabul `go` (para, defter, ekran); kılavuz PDF'i (`kilavuz-pdf.sh <aday9>`) ve `npm run test:kilavuz-metin`; HIZ (boş makine) `255-ara1/hiz/hiz-255.sh /root/destek-ortam/ana-yk/aday9-255 son1`.
5. Son birleşim, etiket `t255-birlesim-8` → SON-ADAY.md §4'ten sonrası. Ekran testi listesi `yedek-ana/255-kapi/ci-e2e.tsv` (172 adım).

## Biten (bu bölümde)
- Eski dokuz muhasebe farkının dördü aracın eksiğiydi; devirden sonraki raporlar ilk kez modelle karşılaştırıldı, yayındaki 2.5.4'te de olan iki devir hatası bulundu ve düzeldi (34e084741).
- Beş gözün bulguları tek turda düzeldi (baf1a93ed). Gider Ödemesi ekran senaryosu 116 / 116, resimlere bakıldı.
"""
open(K,'w',encoding='utf-8').write(m); print('durum',T,len(m))
