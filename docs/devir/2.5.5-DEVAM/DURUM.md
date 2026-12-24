# 2.5.5 — KALDIĞIM YER (ana oturum; 17:53 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-SORU-YANIT-12, BM-255-UC-DURUM-SUZGECI, BM-255-UYARI-YAZILDI, BM-255-KDV-3, BM-255-DK-KDV, BM-255-TAM-TEST). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcıdan beklenen
- Bekleyen karar sorusu YOK. Davalık müşterideki uç durum BİLİNEN SINIR (kullanıcı 17:17): kod değişmez, yeni tur ve farklı modele yazdırma YOK.
- İki yayın metnini GitHub'da yapıştırması (görev #130; ayrıntı özel notta).

## Süren (kapsayıcı değişirse: yedek dalının ucundan, temiz bağlamlı yeni ajanla; görev metni bu klasörde)
| İş | Nerede | Bitince |
|---|---|---|
| `para-2` (ikinci yıl devri), `para-3` (taksit kartının Kalan'ı): KOD BİTTİ, son koşularında | iş akışı wf_56f3f9bc-d0f (görev wmj6ols7i); dallar claude/ajan-255-para-2, -para-3 | gözler kendiliğinden başlar (`dk-para2`, `dk-para3-hesap`, `dk-para3-ekran`); kabulüm bitti (44 / 44, 12 / 12, 30 / 30, 16 / 16, 34 / 34, 20 / 20) |
| `kb-3` (cari kâhininin küçük eki, bakım 51): ana yanıtı hazır (8d289cd50), öz testi sırada | ajan a80e27c944056c2cb; dal claude/ajan-255-kb-3 | bağımsızlık taraması; ana oturumun kâhin koşusu bir kez |
| `dk-son-5` (KDV'nin son turu 151fa3e44..46e427aef + uyarı yazısı f1c49b805..05b38aaab) | yeni ajan; dal claude/ajan-255-dk-son-5; metin `dk-son-5-istem.txt` (2a54a4a2f) | temizse ikisi birleşir; KDV ailesinin düzeltme hakkı BİTTİ (YÜKSEK / ORTA → kullanıcıya, uç durum süzgecinden geçerek) |
| Ayrı güvenlik işinin bağımsız gözü | ÖZEL; iletisi ve bulgusu depoya yazılmaz | ana oturum değerlendirir; canlıya yalnız o gün onayla. Programa giren iki küçük madde hazır (özel klasörde yama); son birleşimde |
| Tam `npm test` (birleşik ağaç 697c36613, UTC) | `ana-yk/para254-tmp/kapi/a8-tam/ozet-a8-tam.txt` (görev b77qaap9o) | kırmızıların nedeni okunur |
| KDV üreteci (gözün kendi üreteci, sınıflayarak) | `ek-tmp/suzgec/kdv5/` (görev b1cn1e9xo) · KDV testleri ve bağımsız model `ek-tmp/kdv-k2.txt`, `suzgec/dk4/cok-yeni2.txt` (görev be0i7ui74) | YANLIŞ SAYI 0 beklenir |

- BİTENLER: `mb-2` (35ce8e5a1; `mb-3` AÇILMAZ, tek maddesi elle denendi 5 / 5), `dk-kdv`, `dk-s33-a / -b` (durduruldu).
- İleti saklama: iş akışındaki ajanlar `akis.py kaydet` (durum: `hal`); ötekiler `ana-yanit.py`; sonra belge-commit.
- Ağaçlar (/root/destek-ortam/ana-yk): `para-dar-255` = 746ef549d = `t255-birlesim-7` (BİRLEŞİM UCU, dal claude/ajan-255-birlesim-ana) · `s33-255` f1c49b805 · `kdv-255` 46e427aef (dal claude/ajan-255-kdv-ana) · `uyari-255` 05b38aaab (dal claude/ajan-255-uyari-ana) · `zemin-255` 1c098c580 (kılavuz, sürüm 2.5.5, sürüm belgesi; dal claude/ajan-255-kilavuz-ana) · `aday8-255` 697c36613 (SINAMA: hepsi birlikte) · DENEME dalı claude/ajan-255-deneme-ana 6adb18b26 (697c36613 + 46e427aef).

## Sırayla
1. Tam testin ve gözlerin sonucu; bulgular ana oturumda, aile başına kalan hakla, tek turda. Her bulgu önce uç durum süzgecinden geçer.
2. Birleşim (`para-dar-255`e `git merge --no-ff`): f1c49b805, 46e427aef, 7b1a1ac22, 05b38aaab, `para-2`, `para-3`, 1e19dc5dd, kılavuz dalı (`taslak/PARA-BELGE.md` satırlarıyla), iki küçük madde → CI ve yayın listesine `senaryo-kart-kalan-255` (öbürü eklendi) → etiket `t255-birlesim-8`.
3. Kâhin ↔ program (`test:kahin-cari`, `test:kahin-defter`, muhasebe sürücüsü iki saat diliminde); yapım aşaması listesi BOŞ.
4. Hız ölçümleri (boş makine; SON-ADAY.md §2): `bash /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hiz/hiz-255.sh <ağaç> <etiket>`; ters sıra SIRA="yeni eski".
5. PDF yeniden üretilir. 6. SON-ADAY.md §4'ten sonrası.
