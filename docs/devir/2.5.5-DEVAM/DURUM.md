# 2.5.5 — KALDIĞIM YER (ana oturum; 16:20 UTC 24.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve C'nin ilk maddesi (S-255-33) ve en alttaki D kayıtları (BM-255-PARA-2-3, BM-255-DAVALIK-BIRLESIM, BM-255-DK-SON-3). Son aday kapısının sırası: `SON-ADAY.md`.

## Kullanıcıdan beklenen
- S-255-33 (FREN SORUSU, beklenir): davalık müşteride, 31 Aralık kilitliyken faturanın kalanından fazla tahsilat 2.5.4'teki gibi alınmasın mı (öneri: alınmasın). S-255-32 = A uygulandı.
- İki yayın metnini GitHub'da yapıştırması (görev #130; ayrıntı özel notta).

## Süren (kapsayıcı değişirse: yedek dalının ucundan, temiz bağlamlı yeni ajanla; görev metni bu klasörde)
| İş | Nerede | Ne beklenir | Bitince |
|---|---|---|---|
| `para-2` (ikinci yıl devri), `para-3` (taksit kartının Kalan'ı) | İş akışı wf_56f3f9bc-d0f (görev wmj6ols7i); dallar claude/ajan-255-para-2, -para-3; taban `t255-birlesim-6` | kod en geç ~19:00 UTC; sonra gözler kendiliğinden (`dk-para2`, `dk-para3-hesap`, `dk-para3-ekran`) | kabulüm + birleşim |
| `dk-o5-a`, `dk-o5-b` (S-255-32'nin iki gözü) | İş akışı wf_dd2910ec-187 (görev wh6jcl92h) | ~60–90 dk | bulgu yoksa konu kapanır; YÜKSEK / ORTA çıkarsa yeni tur YOK, kullanıcıya sorulur |
| `kb-2`, `mb-2` (kâhinlerin son bakımı) | ajan ade9d1c75a523623a, a824d6fc658cc20e5; dallar claude/ajan-255-kb-2, -mb-2 | ~60–90 dk | kb-1 + kb-2 ve mb-1 + mb-2 için ana oturumun koşuları bir kez |
| `dk-son-4` (KDV payı, süzgeç düzeltmeleri) | a6331fdcd2886bf4a | raporu | bulgular tek turda |
| `fatura-2` | a971564e99c374cc0 (kodu birleşti) | son raporu ve dar listesi | belge / kanıt commit'leri birleşir |
| Ayrı güvenlik işinin kodu | ab35b21e9f8c55e98 (ÖZEL; iletisi depoya yazılmaz) | kod raporu ve dağıtım dosyası | ana oturum denetler; canlıya yalnız o gün onayla |
| Arka plan koşularım | kılavuz metin denetimi `ek-tmp/kil-metin2.txt` · davalık üreteci `ek-tmp/o5u-3.txt` · küçük işlerin iki ekran kabulü `255-dalga1/kucuk/son-ekran.txt`, `son-ekran2.txt` | yeşil | kırmızının nedeni okunur |

- İleti saklama: iş akışındaki ajanlar `python3 -I /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/akis.py kaydet` (durum: `hal`); ötekiler `python3 -I <not defteri>/ana-yanit.py` (yedeği `255-ara1/oturum-arac/`); sonra belge-commit.
- Ağaçlar (/root/destek-ortam/ana-yk): `para-dar-255` = 746ef549d = `t255-birlesim-7` (BİRLEŞİM UCU, dal claude/ajan-255-birlesim-ana) · `gunluk-255` = `t255-birlesim-6` · `zemin-255` = 44fc47cdc (kılavuz, sürüm 2.5.5, sürüm belgesi; dal claude/ajan-255-kilavuz-ana) · `rest-dene` = ace3aad17 (2.5.4) · `mb-255` = ff0b53021. Hepsi temiz ve yedek dalında.

## Sırayla
0. S-255-33'ün yanıtı: A → yalnız kabul ölçüsü 2.5.4'e döner (D BM-255-DK-SON-3'ün tablosu kalıcı test olur), `dk-o5-*` bulgularıyla TEK turda, sonra dar kontrol; B → BİLİNEN SINIR sürüm belgesine. Betikler `255-ara1/s5.mjs`, `s6.mjs`, `s7.mjs`.
1. `para-2` / `para-3` yazılınca (rapor taslağında 'ANA YANIT HAZIR'): gizli kabul, eski kod kırmızısı, ekranlara bakış, İŞLEYİŞ SÜZGECİ satırları → `t255-birlesim-7`nin üstüne birleşim → gözlerin bulguları tek turda → etiket `t255-birlesim-8`.
2. BİR tam test (S-255-32, `para-2`, `para-3` birlikte): `ONCELIK=3 bash /root/destek-ortam/ana-yedek/yedek-ana/254-kapi/tam-kapi.sh <commit> <etiket> tam`. Son tam test 38926025f: 9.124 / 9.127 (üç eski beklenti düzeltildi).
3. Kâhin ↔ program (`test:kahin-cari`, `test:kahin-defter`, muhasebe sürücüsü iki saat diliminde; sürücü dalı claude/ajan-255-zemin-2-ana 1e19dc5dd birleşir), yapım aşaması listesi BOŞ.
4. Hız ölçümleri (boş makine; liste SON-ADAY.md §2).
5. Kılavuz dalı birleşir (taksit kartı cümleleri `para-3`ten sonra), PDF yeniden üretilir.
6. SON-ADAY.md §4'ten sonrası.
