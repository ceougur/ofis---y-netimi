import os
T=os.environ['T']; p='/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md'
open(p,'w',encoding='utf-8').write(f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-CARI-MODEL-UTC / -ISTANBUL, -TAM-TEST-4 / -5, -MUHASEBE-SURUCU-9, -DEFTER-SURUCU, S-255-37, -SORU-YANIT-14, -ALINAN-PARA). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcının süren sözü
- "3 saat yeni ajan başlatma" 21:05:29 UTC'de BİTER; sonra süren üst istek geçer (05:49, AYNEN: "artık durma devam et, ajanlarıda başlat"). Çalışan ajan YOK.
- 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ).
- S-255-37 = A (20:53, AYNEN: "Önerini uygula"): cariden alınmış para Gider Ödemesi'nde açık borç sayılmaz → KODLANDI. Bekleyen karar sorusu YOK. İki yayın metnini GitHub'da yapıştırması duruyor (görev #130).
- Zamanlanmış kontroller (20:56'da denetlendi): 21:06 gözler; 3 saatte bir ara rapor (sıradaki 21:22).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday9-255` = BİRLEŞİK AĞAÇ, dal claude/ajan-255-aday-ana, uç **84b0e6e35** (3586de4c6 tam testin üç beklentisi + S-255-37'nin kodu, testleri, sürüm belgesi, kılavuz cümlesi).
- `kahin-255` = kâhinlerin son bakımı + karşılaştırma araçları, dal claude/ajan-255-kahin-ana, uç **6c9d84266**; program kodu değiştirmez, `aday9`a birleşecek.
- `yerel9` yalnız yerel (gönderilmez).

## Süren
- Ekran senaryosu `senaryo-gider-odemesi-255` (9. adım yeni: alınan para): görev ba2ogooqf, çıktı `ek-tmp/e2e-gider.txt`, resimler `ek-tmp/e2e-gider/`. Bitince resimlere BAKILIR (09a, 09b, 09c).

## Sırayla
1. S-255-37'nin kalanı: ekran senaryosunun sonucu ve resimleri; ders 58 tarayıcıları (yeni test dosyası `gider-alinan-para-255`: lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci); gizli kabul `go` para / defter / ekran; kılavuz PDF'i (`kilavuz-pdf.sh <aday9>`) ve `npm run test:kilavuz-metin`.
2. `kahin-255` → `aday9-255` birleşimi; birleşik ağaçta muhasebe modeli iki saat diliminde (`muh-parca.sh <ağaç> <etiket> <tz> 4`; beklenen kalanlar: s191b–s195b POS iadesi, s207 kuruş, s209k, s174a — 2.5.3'ten beri bilinen; gp05 ve rastgele-* artık 0), cari modelinin `gp` senaryoları + `ek-tmp/zz-alinan-para.json`, `test:kahin-defter` (187 / 187 olmalı).
3. HIZ (boş makine): `255-ara1/hiz/hiz-255.sh /root/destek-ortam/ana-yk/aday9-255 son1`. Gözler okurken de sürebilir (koşuları sıraya girer).
4. 21:06'dan sonra DÖRT göz (Workflow): metinler `dk-para-uret-2.py <aday9 son commit>` ile yeniden üretilir; `dk-son-6` metnine S-255-37'nin farkı (84b0e6e35: `payableAt`, `markableOf`, form satırları, devirli dosya) EKLENİR. Ayrıca küçük güvenlik kontrolü (tek ajan; metni özel klasörde hazır, iletisi depoya yazılmaz).
5. Bulgular ana oturumda tek turda, uç durum süzgecinden → son birleşim, para çekirdeği değiştiği için BİR tam `npm test`, etiket `t255-birlesim-8` → SON-ADAY.md §4'ten sonrası. Ekran testi listesi: `yedek-ana/255-kapi/ci-e2e.tsv` (172 adım).

## Biten (bu bölümde)
- Cari modeli ↔ program: İstanbul 37.589 / 37.589, UTC'de 361 farkın hepsi açıklandı ve listeye işlendi. Defter modeli iki saat diliminde 187 / 187. Muhasebe modeli: 307 açıklanmamış fark sürücünün eksiğiydi; iptal, KDV payı, Alacak Yaz nedeni, KDV Özeti, Gider Ödemesi modelle aynı.
- Tam test a9-tam 9.297 / 9.302; beş kırmızının hepsi eski beklenti, güncellendi. Kılavuz metni 795 / 795 (S-255-37 cümlesinden ÖNCE). Windows açık dosya benzetimi yedi yeni testte temiz.
""")
print('durum',T)
