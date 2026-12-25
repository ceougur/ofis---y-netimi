<!-- go-sunucu ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T05:04:43 UTC) -->

# go-sunucu: ANA YANIT HAZIR (SIRA adım 1–6). Adım 7 başlamadı.

**Sonuç:** İş emri §3.1–3.12'nin sunucu tarafı yazıldı; koştuğum testler yeşil. §3.13 (devir bilgi satırı, hücre 31) `para-1 birleşti` bildirimi gelmediği için başlamadı.
- Kod ve testler: 3288369f1. Yedek dalın ucu: `claude/ajan-255-go-sunucu` = c247e3ecb (yerelle aynı).
- Ayrıntı: `/home/user/ofis---y-netimi/.claude/worktrees/agent-ac2d3485dae560123/docs/devir/2.5.5-DEVAM/go-sunucu-rapor.md`. Ham çıktılar aynı ağaçta `docs/kanit/2026-12-24/go-sunucu-*`.

## Değişen davranışlar (önce → sonra)
- **Ödeme (Tedarikçi / Diğer), Gider Ödemesi:** 3.000 TL açık borç varken 12.000 TL ödeme → önce cari 9.000 TL borçlu görünürdü; şimdi 3.000 borca, 9.000 gidere (Kira 770) gider, bakiye 0.
- **Düzelt / Sil / Geri Al:** borca giden kısım sabit kalır, cari değişince yeni caride ölçülür. Karşılık satırı ödemeyle birlikte değişir, silinir ve döner; Silinenler'de tek öğe.
- **Vade Takip, Nakit Akış, takvim, zil:** Tedarikçi / Diğer'e verilen karşılıksız ödemenin adı "Verilen Avans (Karşılığı Girilmedi)". Tutar, gün ve durum aynı. Vade Takip'te `direction=avans` süzgeci var.
- **Karşılığını Yaz:** `open-payable`, `expense-candidates`, `expense-offsets` istekleri (1–500 ödeme, tek işlem).
- **Alacak Yaz (Müşteri):** neden İndirim → 611, boş → 770.90. Değersiz Alacak'lı cariyi alacaklı yapan yeni kayıt önce 409 `credit-over-write-off` ile sorulur, `writeOffOk` ile kaydedilir.
- **Gider Raporu:** "Gider Ödemesi" sütunu ve "Maaş ve Personel" türü.
- **Ödeme Hatırlatma ve ekstre iletisinin "Vadesi geçen" satırı:** avans sayılmaz; karttaki Gecikmiş Borç aynı.
- **Mobil ödeme:** `expense` ve `expenseCode` kabul edilir.

## Kanıt
| Koşu | Sonuç |
|---|---|
| Eski kod (t255-zemin), Europe/Istanbul | çıkış 1; 55 testin 40'ı kırmızı, hepsi bu paketin 5 dosyasında |
| 5 yeni test dosyası, UTC | çıkış 0, 41/41 |
| 5 yeni + 3 düzeltilen dosya, Europe/Istanbul | çıkış 0, 65/65 |
| Dar liste 1 (31 dosya), Europe/Istanbul | çıkış 1, 472/475; 3 kırmızı bilerek değişen beklentiydi, güncellendi, üstteki koşuda yeşil |
| Dar liste 2 (20 dosya), UTC | çıkış 0, 243/243 |
| e2e `senaryo-tyk-tur2a-250` | çıkış 0, 51/51 |
| Mutant | 7/7 yakalandı |

- **Kırmızı nedenleri:** kutu tanınmıyor (409 / 400 yerine 200), yeni istekler 404, bakiye 11.000 ≠ 2.000, karşılık satırı yok. Mobil ödeme testi bu koşudan sonra eklendi, eski kodda koşulmadı.
- **Mutantlar:** gün süzgeci, sabit A, çiftin sıradan çıkması, gider hesabı, şüpheli süzgeci, yaşlandırma, toplu yazmada büyüme.
- **Kapı:** kaydet, düzelt, sil ve toplu yazma kapsam süzgecinde kalıyor, tam denetime düşmüyor.

## Bilerek değişen beklentiler
- §6'da yazılı olanlar: kilit izi sürümü 2.5.5 (`c7b-goc52-kilit-izi-250`, `c7b-kilit-izi-250`), Gider Raporu sütunu (`banka-210-rapor-bulgu`), avans adı (`tyk-tur2b2-250`, e2e `tur2a`, `tyk-fark-v249`'da 6 satır, yalnız ad).
- **§6'da adıyla yazılı OLMAYAN ikisi:**
  - `supheli-degersiz-m2t5-251`: eksiye götüren yeni Alacak Yaz artık önce sorulur (S-MMI-7).
  - `odeme-hatirlatma-254`: okunamayan alan sınaması `reminder*` alanlarını da siler.

## Ana oturuma
- KULLANICIYA SORULMALI, BAŞ MİMAR KARARI GEREKİYOR, İŞ EMRİ EKSİK, SONRAKİ SÜRÜME: yok.
- ALAN DIŞI: server'da yok; testlerde yukarıdaki iki dosya.
- Gider Raporu'nda Diğer Giderler'in hesabı faturadaki gibi "770" görünür; defterde karşılık 770.90'dadır.
- go-ekran'a: Ödeme penceresinin `test/fixtures/duzenleme-para.mjs` satırını ben eklemedim.
- Komşu listesi (desen başına test / e2e sayısı) raporun 6. bölümünde. Bildirdiğin beş zemin dosyası koşularımda yoktu.

## DENENMEYEN
- Hücre 31 ve devirli dosyada Gider Ödemesi çifti.
- Hücre 30, 2.5.4 verisiyle: v2.5.4 etiketi depoda yok, v2.5.3'ün gerçek koduyla üretilen veride koştu.
- Hız (§11), tam `npm test`, kalan e2e, mutabakat / güvenilirlik tohumları, kâhin, Windows.
- Gider Ödemesi kutusunun ekranı. Avans süzgecinin PDF / Excel'inde yalnız 200 yanıtı denetlendi, içerik okunmadı.

Süren koşum yok; kendi geçici klasörüm ve iki kopya ağacım silindi.
