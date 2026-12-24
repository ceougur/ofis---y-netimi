# 2.5.5 — KALDIĞIM YER (ana oturum; 16:28 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-PARA-2-3, BM-255-DK-SON-3, BM-255-SORU-YANIT-10, BM-255-FATURA-2-BITTI, BM-255-KILITLIYKEN-FAZLASI). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcıdan beklenen
- Bekleyen karar sorusu YOK (S-255-32 = A ve S-255-33 = A uygulandı). SORULACAK: S-255-34 (aynı müşteride iki ayrı şüpheli kayıt ve farklı KDV oranı: Değersiz Alacak'ın KDV payı yanlış faturadan sayılabiliyor, 500 yerine 916,67) — `dk-son-4`ün raporu gelince, ana oturum yeniden ürettikten sonra.
- İki yayın metnini GitHub'da yapıştırması (görev #130; ayrıntı özel notta).

## Süren (kapsayıcı değişirse: yedek dalının ucundan, temiz bağlamlı yeni ajanla; görev metni bu klasörde)
| İş | Nerede | Ne beklenir | Bitince |
|---|---|---|---|
| `para-2` (ikinci yıl devri), `para-3` (taksit kartının Kalan'ı) | İş akışı wf_56f3f9bc-d0f (görev wmj6ols7i); dallar claude/ajan-255-para-2, -para-3; taban `t255-birlesim-6` | kod en geç ~19:00 UTC; sonra gözler kendiliğinden (`dk-para2`, `dk-para3-hesap`, `dk-para3-ekran`) | kabulüm + birleşim |
| `dk-s33-a`, `dk-s33-b` (S-255-32 ve S-255-33'ün iki gözü; f1c49b805) | İş akışı wf_67496182-582 (görev w217k7ciw); dallar claude/ajan-255-dk-s33-a, -b | ~60–90 dk | bulgu yoksa birleşir ve konu kapanır; YÜKSEK / ORTA çıkarsa yeni tur YOK, kullanıcıya sorulur |
| `kb-2`, `mb-2` (kâhinlerin son bakımı) | ajan ade9d1c75a523623a, a824d6fc658cc20e5; dallar claude/ajan-255-kb-2, -mb-2 | ~60–90 dk | kb-1 + kb-2 ve mb-1 + mb-2 için ana oturumun koşuları bir kez |
| `dk-son-4` (KDV payı, süzgeç düzeltmeleri) | a6331fdcd2886bf4a | raporu | bulgular tek turda |
| Ayrı güvenlik işinin kodu | ab35b21e9f8c55e98 (ÖZEL; iletisi depoya yazılmaz) | kod raporu ve dağıtım dosyası | ana oturum denetler; canlıya yalnız o gün onayla |
| Arka plan koşularım | davalık ve kilit komşuları, UTC: `ek-tmp/s33-k1.txt` (görev b3kd9y27z) · küçük işlerin iki ekran kabulü `255-dalga1/kucuk/son-ekran.txt`, `son-ekran2.txt` (görev bvwhir93o) | yeşil | kırmızının nedeni okunur |

- İleti saklama: iş akışındaki ajanlar `python3 -I /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/akis.py kaydet` (durum: `hal`); ötekiler `python3 -I <not defteri>/ana-yanit.py` (yedeği `255-ara1/oturum-arac/`); sonra belge-commit.
- Ağaçlar (/root/destek-ortam/ana-yk): `para-dar-255` = 746ef549d = `t255-birlesim-7` (BİRLEŞİM UCU, dal claude/ajan-255-birlesim-ana) · `gunluk-255` = `t255-birlesim-6` · `zemin-255` = f465c93fa (kılavuz, sürüm 2.5.5, sürüm belgesi; dal claude/ajan-255-kilavuz-ana; metin denetimi 793 / 793, PDF 39 / 39) · `rest-dene` = ace3aad17 (2.5.4) · `mb-255` = ff0b53021. Hepsi temiz ve yedek dalında.

## Sırayla
0. S-255-33 = A YAZILDI: f1c49b805 (dal claude/ajan-255-s33-ana, ağaç /root/destek-ortam/ana-yk/s33-255). `s33-k1` yeşil ve iki göz temizse `para-dar-255`e birleşir (`git merge --no-ff f1c49b805`). `fatura-2`nin belge / kanıt commit'leri de (7b1a1ac22; kod değişmedi) aynı anda.
1. `para-2` / `para-3` yazılınca (rapor taslağında 'ANA YANIT HAZIR'): gizli kabul, eski kod kırmızısı, ekranlara bakış, İŞLEYİŞ SÜZGECİ satırları → `t255-birlesim-7`nin üstüne birleşim → gözlerin bulguları tek turda → etiket `t255-birlesim-8`.
2. BİR tam test (S-255-32, S-255-33, `para-2`, `para-3` birlikte): `ONCELIK=3 bash /root/destek-ortam/ana-yedek/yedek-ana/254-kapi/tam-kapi.sh <commit> <etiket> tam`. Son tam test 38926025f: 9.124 / 9.127 (üç eski beklenti düzeltildi).
3. Kâhin ↔ program (`test:kahin-cari`, `test:kahin-defter`, muhasebe sürücüsü iki saat diliminde; sürücü dalı claude/ajan-255-zemin-2-ana 1e19dc5dd birleşir), yapım aşaması listesi BOŞ.
4. Hız ölçümleri (boş makine; liste SON-ADAY.md §2).
5. Kılavuz dalı birleşir (taksit kartı cümleleri `para-3`ten sonra), PDF yeniden üretilir.
6. SON-ADAY.md §4'ten sonrası.
