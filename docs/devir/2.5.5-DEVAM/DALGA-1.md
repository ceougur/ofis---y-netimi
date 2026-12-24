# 2.5.5 — İLK KOD DALGASI (23.12.2026; kullanıcı, AYNEN: "Çoklu ajan kullanarak yapacağız artık, 5 sürümdür erteleniyordu")

BAŞLAMA KOŞULU (D BM-255-BASLAMA): 2.5.4'ün son adayı bütün yerel testlerden ve bağımsız kontrolden geçip GitHub'a gönderilir → `bash docs/devir/2.5.5-DEVAM/basla-255.sh` → aşağıdaki ajanlar TEK iletide açılır. GitHub'da 2.5.4 için düzeltme çıkarsa ÖNCE o yapılır, aynı düzeltme `t255-taban`dan türeyen dala da alınır.
Kapsam, dosya sırası (C.1) ve soruların TEK kaynağı plan: `docs/devir/2.5.5-PLAN-TASLAK.md`. Kararlar: `docs/devir/2.5.5-IS-LISTESI.md` D.

## 1. Kim ne yapar
| Paket | Kim | Taban | Görev metni | Ne zaman |
|---|---|---|---|---|
| ZEMİN (`zemin-girdi.md`) | ANA OTURUM | `t255-taban` | — | hemen; bitince `t255-zemin` etiketi |
| `kucuk-e` | ajan | `t255-taban` + ana oturumun paket yaması | kod-kucuk-e-istem.txt | hemen |
| `kucuk-o` | ajan (AYRI depo: site) | site `main` | kod-kucuk-o-istem.txt | hemen; canlıya `kapi` ile tek PR'da, kullanıcı onayıyla |
| `gunluk` | ajan | `t255-taban` | kod-gunluk-istem.txt | hemen; `fatura-1` onun birleşmesini bekler |
| `onizle` | ajan | `t255-taban` | kod-onizle-istem.txt | hemen; hof-invoices.js'teki çağrı satırını `gunluk` birleşince ana oturum yazar |
| `tablo-m` | ajan | `t255-taban`; hesap kısmı `t255-zemin` | kod-tablo-m-istem.txt | hemen; ilk commit = ortak iskelet → ana oturum `t255-iskelet` etiketini kurar |
| `tablo-b` | ajan | `t255-iskelet` | kod-tablo-b-istem.txt | iskelet gelince |
| `go-ekran` | ajan | `t255-taban` | kod-go-ekran-istem.txt | hemen (sunucuyu sözleşmeden alır) |
| `go-sunucu` | ajan | `t255-zemin` | kod-go-sunucu-istem.txt | ZEMİN bitince |
| `para-1` | ajan (para çekirdeğinde TEK ajan) | `t255-zemin` | kod-para-1-istem.txt | ZEMİN bitince; önce ölçüm kapısı |
| `kb-1`, `mb-1` | ajan (kodu GÖRMEZ) | `t255-taban` | kod-kb-1-istem.txt, kod-mb-1-istem.txt | hemen |
| `gecmis` | tek ajan (kullanıcı isteği) | — | özel metin (depoda DEĞİL) | önce yalnız PROVA; GitHub'a yazma adımı o gün ayrıca onay |

AYNI ANDA KAÇ AJAN: kullanıcı sınırı kaldırdı; sınır makinenin yüküdür. İlk iletide sekiz ajan (gunluk, kucuk-e, kucuk-o, onizle, tablo-m, go-ekran, kb-1, mb-1); koşular tek sıradan geçer (`yuk-yer.sh`, en çok 3). 2.5.4'ün GitHub'dan dönen işi her zaman öndedir (ONCELIK 2).

## 2. Her paketin yolu
BAŞLARKEN (ana oturum, bir kez): bütün kabul betikleri `t255-taban`da koşulur, 'bugün tutmayan' listeleri güncellenir (hazırlıkta `4dc6c5185` üstünde koşulmuştu; `kabul-devir.mjs` son kodda koşuldu).
Plan D bölümü: kod ajanı → ana oturum KABUL BETİĞİ (kodu yazan görmez; ana yedek `255-dalga1/<paket>/`) + eski kod kırmızısı + komşular → ekran yürüyüşü → YENİ bağımsız göz (yalnız o fark) → bulgular tek turda → birleşim. Bulgu düzeltmesi (S-255-10 = A): para, go, fatura ana oturumda; rapor ve ekran
paketlerininki yeni ajanda. Aile başına en çok iki tur (DÖNGÜ FRENİ).

## 3. 2.5.4'ten taşınan dersler (kabul ölçütüne girer)
- DEVİR BİLGİSİ (kullanıcı 23.12.2026, AYNEN: "Önceki sürümlerde hiç devir yapılmadı. İlk devir yapılan sürümle olacak"): ilk gerçek devir Ocak 2027'de 2.5.4 ile yapılır. Devredilmiş dosya HER ZAMAN üç hâliyle karşılaştırılır: hiç devredilmemiş ikiz · bu kodun devri · 2.5.4'ün GERÇEK koduyla devredilmiş dosya; 2.5.3 ve öncesiyle devredilmiş dosya sınanmaz. "Yayındaki gibi" cümlesi ancak o sürümün KENDİ devri ölçülmüşse yazılır.
- Bilinmeyen gün "en eski" sayılmaz: bilinmiyorsa kural değişmez.
- İkiz (devredilmemiş dosya) de karar metniyle denetlenir; yanlış olan o olabilir (kart açılmadan önce alınmış para sınıfı).
- `para-1`: Mevcut Borç kartının Kayıt Tarihi kapsadığı borçtan eskiyse kartın doğduğu gün devirde taşınmalı (2.5.4'ün BİLİNEN SINIR'ı: 30 yerine 90; kalıcı hücre K31j'nin işareti bu paketle silinir).
