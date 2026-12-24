<!-- kb-3 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T19:04:18 UTC) -->

# CARİ KÂHİNİ BAKIMI 51 (kb-3) — SONUÇ

**Yedek dalının ucu:** `96011c850` (claude/ajan-255-kb-3). Kodun son hâli `e64396358`; sonraki commit yalnız rapor ve kanıt. Rapor: `docs/devir/2.5.5-DEVAM/kb-3-rapor.md`; kural yorumu ve elle sayılar: KARARLAR.md §63.

## Sonuç
- **S-255-33 = A modele girdi.** Tahsilat yazılırken yürürlükteki Dönem Kilidi faturanın gününü kapsıyorsa (eşit gün dahil), faturanın açığını aşan kısım şüpheliden düşmez. Başka normal borç yetiyorsa ondan düşer, yetmiyorsa kayıt alınmaz.
- **Kilitten önce yazılmış tahsilat** silinip geri yüklenince sayılar aynı döner; düzeltmede aşan kısım büyütülemez.
- **Kart geri yükleme sınırı (B) kural oldu**, SUS kalktı. İkinci bakımın öbür maddeleri yalnız belgeye işlendi.
- 5 yeni senaryo (k51-01 … k51-05), 8 yeni mutant (522 – 529); 519 anlam değiştirdi.
- **Europe/Istanbul öz testi: ana oturuma bırakıldı.** Sıradaki koşumu, süreçlerin bana ait olduğunu doğrulayıp durdurdum.

## Kanıt (`docs/kanit/2026-12-24/`)
| Denetim | Sonuç |
|---|---|
| Öz test, UTC, `e64396358` | GEÇTİ, 24.344/24.344, çıkış 0 (`kb-3-oz-utc.json`) |
| Elle tablo ↔ model, bütün /3 senaryolar | 10.660 denetim, 0 fark |
| Eski kâhin (`6d722bb0c`), yeni ve değişen senaryolar | 907 denetimin 117'si kırmızı (`kb-3-eski-kirmizi.txt`) |
| Tabana göre fark | 237 senaryo × 5 kural seti; 7 senaryo değişti, hepsi 2.5.0'da; BEKLENMEYEN 0 (`kb-3-fark.txt`) |
| Mutantlar 519, 522 – 529 | hepsi beklenen nedenle yakalandı (`kb-3-mutant.txt`) |

- **İlk UTC öz testi 2 kırmızıyla düştü** (d62 A14, A15): SUS alanında bakiye de susuyordu. Kabul edilmiş tahsilatta bakiye ve Kasa satır toplamı olduğundan artık yazılıyor. `a5718b082` bu yüzden kullanılmasın.
- Fark betiği beklenen 7 senaryoyu adıyla tutuyor. d62 ilk koşuda BEKLENMEYEN çıktı, nedeni okunduktan sonra listeye alındı.

## Neden 2 saati geçti
Toplam yaklaşık 2 sa 10 dk; çoğu makinedeki koşu sırasında bekleme. İlk öz test yaklaşık 65 dk, düzeltmeden sonraki yaklaşık 10 dk sıra bekledi. Öz testin kendisi 16 dk sürüyor ve d62 düzeltmesi yüzünden iki kez koştu. İlk hatamın payı da var: 4 saniyelik "bütün senaryolar" karşılaştırmasını öz testten önce koşsaydım ikinci tur gerekmezdi.

## KULLANICIYA SORULMALI
Yok.

## BAŞ MİMAR KARARI GEREKİYOR
1. **"Kartın kalanı":** kartın silindiği andaki Kalan'ı okundu. Brüt tutar okunsaydı, kısmen ödenmiş 600'lük kart (Kalan 300) araya para girmeden geri yüklenemezdi. Bu, girdinin "Arada para alınmadıysa geri gelir" sözüne aykırı olurdu.
2. **d62 A14, A15:** 2.900'lük faturayı bağsız 50 lira 2.850'ye indiriyor, bağlı 2.876,45 bunu 26,45 aşıyor. Elle borç da var ve dönem sonradan kilitleniyor.
   - Girdinin SUS cümlesine harfiyen girdiği için elle borcun kalanı (423,55) artık yazılmıyor, bakiye yazılıyor.
   - "Açık", bağsız para sayılmadan okunursa aşma yoktur ve 8 anahtar geri gelir. Önerim: SUS kalsın.
3. **k50-05 XA:** "kilit + başka normal borç" SUS'u (a3) kurgusuna dayanarak kalktı. Sayılar: A 300, B 0, C 400, bakiye 700, şüpheli 500, gecikmiş 200. Girdi bu cariyi adıyla anmıyor.

## DOĞRULANMADI
- Programla karşılaştırma, tam mutasyon koşusu ve tohum taraması ana oturumun; koşulmadı.
- `kos.mjs` açılmadı: `hareket_duzenle`nin bir TAHSİLATI düzeltip düzeltemediği bilinmiyor (k51-04).

## DENENMEYEN
- Europe/Istanbul öz testi.
- Kilit varken mevcut bir tahsilatın faturaya sonradan BAĞLANMASI, düzeltmede açıklama değişikliği, Şüpheliden Çıkar'dan sonraki geriye tarihli tahsilat (üçü de dilde yok).
- Fazlası olmayan tahsilatın açığa kadar büyütülmesi; kilitsiz ya da kilit altında yazılmış tahsilatın düzeltilmesi (girdide yok).
- Yıl sonu devrinin koyduğu kilit: yalnız devir eşi cümlesi yazıldı.

## DEĞİŞEN ANAHTARLAR (eski → yeni liste raporda)
- **k49-04, k49-05:** SA ve SD'nin 800'ü ok → ret; bakiyeleri 300 → 1.100; fatura açıkları, gecikmiş, takvim ve Kasa da değişti.
- **k50-02 … k50-04:** BJ'nin kart geri yüklemesi — → ret; bakiye 500, K1 Kalan 300, ikinci faturada 200 açık, gecikmiş 200 / 200 / 300.
- **k50-05:** XA — → değer. **d62:** elle borcun kalanı, takvim, vadeTakip ve projeksiyonu → yazılmıyor.

## SÜRÜCÜ İÇİN
- Yeni işlem türü ve anahtar yok. Yeni KULLANIM: `hareket_duzenle {hareket: <tahsilat>, tutar?, tarih?}` (k51-04); faturaya bağlı tahsilatta `hareket_sil` / `hareket_geri_yukle` (k51-01 TR).
- YAPIM-ASAMASI.json ve BILINEN.json'a dokunulmadı.
- **Devir eşi (31.12.2026), şu adımdan sonra:**
  - k49-04 / -05: s-SA, s-SC, s-SD
  - k50-05: f3-XA
  - k51-01: s-TA, b-TB, b-TS, b-TM, i-TE
  - k51-02: s-FA, s-FD (kilidin kalkması devirde yok)
  - k51-05: k2-BL
- **Devir eşi olmayan:** SB, TR, TN, k51-03, k51-04.

## Ders 59
TB'nin bakiyesi (800) fazlanın nereden düştüğünü ayırt etmez, yalnız şüpheli sınırı ayırır (300 ↔ 500). BF brüt tutar ile Kalan'ı ayırt etmediği için BL eklendi. k51-04 VA eski kâhine karşı diş değildir; dişi mutant 527.

## Okunan dosyalar ve kural kayması
Program kodu, program testleri, öbür kâhinler ve iş listeleri okunmadı. Kaymalar:
- KARARLAR.md aranırken dizinin göstermediği bölümlerin tek tek satırları göründü.
- `kos.mjs`, YAPIM-ASAMASI.json ve BILINEN.json'ın yalnız adı ve satır sayısı listelendi; `tools/kanit.mjs`den 3 kullanım satırı okundu; ortak SENARYO-DILI.md'de tek bir arama yapıldı.
- Saniyelik karşılaştırmalar `yuk-yer.sh` dışında koştu.
- Yanlışlıkla `sed -i … /dev/null` yazdım; sed reddetti, aygıtın yerinde olduğunu denetledim.

Çalışma klasörüm silindi, süren işim yok. Yük 4,87 / 4 çekirdek, bellek boş 13 GB, disk boş 12 GB.
