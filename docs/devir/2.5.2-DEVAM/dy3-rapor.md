# DY3 — D4a TUR 10 doğrulama koşuları + TUR 6–10 birleşim ağacının tam testi (rapor taslağı)

SONUÇ (taslak; her iş bitince güncellenir): bkz. §0.

SÜREN KOŞU: tam test parça 00 (UTC, 81 dosya; başlangıç 11:49 UTC; kanıt scratchpad/dy3/kanit/2026-12-04/dy3-tam-p00.*)

## Hazırlık
| kopya | kurulum | denetim |
|---|---|---|
| `/dev/shm/dy3-sin` (SINAMA AĞACI, tam) | `worktree add -b dy3-sinama` fb6c9295e + `merge --no-ff t252-d4a11-taban` | HEAD^{tree} = b2e065d7d8014a64264d91097ea70a5e9bb18f7d (BEKLENEN — AYNI); birleşim commit'i 40d9783e2 |
| `/dev/shm/dy3-t9` (TUR 10'suz taban, seyrek) | fb6c9295e + `merge --no-ff t252-d4a9-uc` | HEAD^{tree} = 861159db4e58ad55ffa39e8e20cbc85cb09c2e91 (BEKLENEN — AYNI) |
| `/dev/shm/dy3-e10` (TUR 10'un kendi tabanı, seyrek) | `t252-d4a10-taban` = e8d6fbd84 + YALNIZ dört yeni test `t252-d4a10-uc`'dan | yeni testlerin içe aktardığı yardımcılar (`banka-210-ortak`, `fixtures/devir-d4a-yeni-yil`, `devir-d4a9-ortak`, `devir-d4b1-ortak`) tabanda VAR ve TUR 10'da DEĞİŞMEDİ (diff boş) → kopyalanmadı; `devir-d3-ileti-tum` / `devir-d3-ileti` eski hâlinde (ders 51) |

Koşu düzeni: `kos.sh` (kanıtta `kos.sh.txt`) = görev metnindeki satır AYNEN (`yuk-kilit.sh` + `timeout -k 5` + `kanit.mjs kos dy3-<ad>`; `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `TMPDIR=/dev/shm/dy3-tmp`, `LANG=C.UTF-8`).

## 1. ESKİ KOD KIRMIZILARI VE YENİ TESTLER (İş 1)
Kanıt `docs/kanit/2026-12-04/dy3-d4a10/is1/`.
| iddia (rapor) | komut | UTC | İstanbul | çıkış | sonuç |
|---|---|---|---|---|---|
| §21: dört yeni test tabanda 12 geçti / 10 kırmızı / 3 iptal | `node --test --test-concurrency=1` dört dosya, `/dev/shm/dy3-e10` | 25 / 12 geçti / 10 / 3 iptal | 25 / 12 / 10 / 3 | 1 / 1 | AYNI |
| kırmızıların nedenleri (`d4a10-is1234/taban-hepsi-*.txt`) | `neden.py` (her 'not ok' adı + failureType + ilk error satırı) iki tarafta, `diff` | 19 satır, rapor kanıtıyla `diff` BOŞ | 19 satır, `diff` BOŞ | — | AYNI |
| §4: sınama ağacında 25 / 25 | aynı dört dosya, `/dev/shm/dy3-sin` | 25 / 25 / 0 / 0 | 25 / 25 / 0 / 0 | 0 / 0 | AYNI |
| §13 + görev: uyarlanan iki test + `devir-d4a4-kapi` birleşimde 18 / 18 | `devir-d3-ileti-tum`, `devir-d3-ileti`, `devir-d4a4-kapi`, sınama ağacı | 18 / 18 / 0 | 18 / 18 / 0 | 0 / 0 | AYNI (`devir-d4a4-kapi` birleşimde YEŞİL — TUR 9'un 7ec22826a'sı kapattı) |

Eski koddaki kırmızı nedenleri (iki TZ aynı): Cari Mizanı 'strictly deep-equal' (Devir 0, Borç / Alacak dolu); kapı 'evrak vade: evrak bazında eski sapma'; KDV 'kdv-mahsup-yapilmamis (beklenen true, gelen false)' + deep-equal; ekstre / tarihli bakiye / Vade Takip 'strictly equal'; 7a kancası 'devirliKur: kuru koşu bitmedi … Devir Denetimi Tutmadı' → üç alt test 'cancelledByParent'. Hepsi DAVRANIŞ nedeni; dosya / modül / sözdizimi nedeni YOK.
NOT (DÜŞÜK, raporla AYNI — bulgu değil): on kırmızıdan biri ('49 ay … bölünmesi') yeni yardımcıyı doğrudan çağıran birim testi; tabanda nedeni 'oncekiYilKdvIletisi is not a function' (yardımcı tabanda yok). Davranış dişi aynı dosyanın API bölümlerinde (üç DAVRANIŞ kırmızısı).
