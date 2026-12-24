# 2.5.5 — KALDIĞIM YER (ana oturum; 17:05 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-PARA-2-3, BM-255-DK-SON-3, BM-255-SORU-YANIT-10, BM-255-FATURA-2-BITTI, BM-255-KILITLIYKEN-FAZLASI, BM-255-KDV-PAYI). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcıdan beklenen
- Bekleyen karar sorusu YOK. S-255-35 = A (böyle kalır; kılavuza EKLENMEZ, yalnız sürüm belgesinin BİLİNEN SINIRLAR'ında). S-255-34 SORULMADI: cevabı eski kararda (D BM-255-KDV-PAYI).
- İki yayın metnini GitHub'da yapıştırması (görev #130; ayrıntı özel notta).

## Süren (kapsayıcı değişirse: yedek dalının ucundan, temiz bağlamlı yeni ajanla; görev metni bu klasörde)
| İş | Nerede | Ne beklenir | Bitince |
|---|---|---|---|
| `para-2` (ikinci yıl devri), `para-3` (taksit kartının Kalan'ı) | İş akışı wf_56f3f9bc-d0f (görev wmj6ols7i); dallar claude/ajan-255-para-2, -para-3; taban `t255-birlesim-6` | kod en geç ~19:00 UTC; sonra gözler kendiliğinden (`dk-para2`, `dk-para3-hesap`, `dk-para3-ekran`) | kabulüm + birleşim |
| `dk-s33-a`, `dk-s33-b` (S-255-32 ve S-255-33'ün iki gözü; f1c49b805) | İş akışı wf_67496182-582 (görev w217k7ciw); dallar claude/ajan-255-dk-s33-a, -b | ~60–90 dk | sonuç HEMEN kullanıcıya yazılır; bulgu yoksa birleşir ve konu kapanır; YÜKSEK / ORTA çıkarsa yeni tur ve yeni ajan YOK, farklı modelle yaptırma kullanıcıyla konuşulur (D BM-255-FARKLI-MODEL) |
| `mb-2` (muhasebe kâhini bakım 24), `kb-3` (cari kâhininin küçük eki, bakım 51) | ajan a824d6fc658cc20e5 (dal claude/ajan-255-mb-2) · yeni ajan (dal claude/ajan-255-kb-3; metin 727a2637a) | `mb-2` mutant koşusunda; `kb-3` ~60 dk | `mb-2` bitince `python3 -I docs/devir/2.5.5-DEVAM/kahin-ek-uret.py mb <ucu> <girdi commit'i>` → `mb-3`; sonra ana oturumun iki kâhin koşusu bir kez. `kb-2` BİTTİ: 6d722bb0c |
| `dk-kdv` (KDV payı düzeltmesinin gözü; 151fa3e44; `dk-son-4` BİTTİ) | ajan a10526ef6c4d68bab; dal claude/ajan-255-dk-kdv; metin 2b06844b2 | ~60–90 dk | bulgu yoksa birleşir; bu ailenin tek düzeltme hakkı daha var |
| Ayrı güvenlik işi: kodu BİTTİ, bağımsız gözü çalışıyor | ÖZEL; iletisi ve bulgusu depoya yazılmaz (özel klasörde `istem-goz.txt`, `goz/`) | ~75 dk | ana oturum değerlendirir; canlıya yalnız o gün onayla. Programa giren iki küçük madde son birleşimde |
| Arka plan koşularım | KDV payının komşuları, birleşik sınama ağacında: `ek-tmp/kdv-k1.txt`, ardından bağımsız modelin on iki tohumu `ek-tmp/suzgec/dk4/cok-yeni.txt` (görev bwfnma89l) · küçük işlerin iki ekran kabulü `255-dalga1/kucuk/son-ekran.txt`, `son-ekran2.txt` (görev bvwhir93o) · sıra düzeni (kod yazanlar kâhinlerin önünde; görev bwupwrwxq, kendisi geri alır) | yeşil | kırmızının nedeni okunur |

- İleti saklama: iş akışındaki ajanlar `python3 -I /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/akis.py kaydet` (durum: `hal`); ötekiler `python3 -I <not defteri>/ana-yanit.py` (yedeği `255-ara1/oturum-arac/`); sonra belge-commit.
- Ağaçlar (/root/destek-ortam/ana-yk): `para-dar-255` = 746ef549d = `t255-birlesim-7` (BİRLEŞİM UCU, dal claude/ajan-255-birlesim-ana) · `gunluk-255` = `t255-birlesim-6` · `zemin-255` = f465c93fa (kılavuz, sürüm 2.5.5, sürüm belgesi; dal claude/ajan-255-kilavuz-ana; metin denetimi 793 / 793, PDF 39 / 39) · `s33-255` = f1c49b805 · `kdv-255` = 151fa3e44 · `aday-255` = ac32467e2 (SINAMA ağacı: birleşim ucu + S-255-33 + KDV payı + `fatura-2`nin belgeleri; dal değil) · `rest-dene` = ace3aad17 (2.5.4) · `mb-255` = ff0b53021. Hepsi temiz ve yedek dalında.

## Sırayla
0. S-255-33 = A (f1c49b805, dal claude/ajan-255-s33-ana) ve KDV payı (151fa3e44, dal claude/ajan-255-kdv-ana) YAZILDI, ikisinin gözü çalışıyor; üçü sınama ağacında çakışmasız birleşti. Gözler temizse `para-dar-255`e aynı sırayla birleşir: `git merge --no-ff f1c49b805`, `151fa3e44`, `7b1a1ac22` (`fatura-2`nin belgeleri).
1. `para-2` / `para-3` yazılınca (rapor taslağında 'ANA YANIT HAZIR'): gizli kabul, eski kod kırmızısı, ekranlara bakış, İŞLEYİŞ SÜZGECİ satırları → `t255-birlesim-7`nin üstüne birleşim → gözlerin bulguları tek turda → etiket `t255-birlesim-8`.
2. BİR tam test (S-255-32, S-255-33, KDV payı, `para-2`, `para-3` birlikte): `ONCELIK=3 bash /root/destek-ortam/ana-yedek/yedek-ana/254-kapi/tam-kapi.sh <commit> <etiket> tam`. Son tam test 38926025f: 9.124 / 9.127 (üç eski beklenti düzeltildi).
3. Kâhin ↔ program (`test:kahin-cari`, `test:kahin-defter`, muhasebe sürücüsü iki saat diliminde; sürücü dalı claude/ajan-255-zemin-2-ana 1e19dc5dd birleşir), yapım aşaması listesi BOŞ.
4. Hız ölçümleri (boş makine; liste SON-ADAY.md §2): `bash /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hiz/hiz-255.sh <ağaç> <etiket>` (2.5.4 ↔ yeni kod; adımlar yeniler, devir, ekran; ters sıra SIRA="yeni eski").
5. Kılavuz dalı birleşir (taksit kartı cümleleri `para-3`ten sonra), PDF yeniden üretilir.
6. SON-ADAY.md §4'ten sonrası.
