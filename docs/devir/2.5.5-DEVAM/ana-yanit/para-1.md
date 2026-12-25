<!-- para-1 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T09:14:11 UTC) -->

ANA YANIT HAZIR: d7c98298b (09:05 UTC). Yedek dalı `claude/ajan-255-para-1`, ucu 1fa239133 (ls-remote ile doğrulandı). Son program kodu 2bf8999d2.
Tam rapor: /home/user/ofis---y-netimi/.claude/worktrees/agent-aafe20be2f3e02f57/docs/devir/2.5.5-DEVAM/para-1-rapor.md

SONUÇ
- Bütün maddeler yazıldı: 3.0a, 3.0b, 3.1–3.11, açılış işi, 5b. Devredilmiş dosyada borç sırası, devredilmemiş ikizle aynı: P40'ta 8 tohum, 504 cari, ikinci yıl devri dahil fark 0.
- KULLANICIYA SORULMALI: yok.
- İki test KIRMIZI duruyor ve beklenti kararı istiyor (aşağıda). İkisinde de tutarlar doğru; iş emri §6 gereği test dosyalarına dokunmadım. Tam `npm test` bu iki yerde kırmızı verecektir.

BAŞ MİMAR KARARI GEREKİYOR
1. `iki-kart-devir-254`, I12 / K14: Devri Yenile'den sonra beklenen 0/100/100, gelen 20/100/100. Bakiye 220 ve şüpheli 70 aynı. Eski beklenti bir BİLİNEN SINIR'dı, artık kapanıyor. ÖNERİ: beklenti 20/100/100 olsun.
2. `devir-d4a7-bekleyen-sinifi`, 'Mahsup İki': Cari Listesi'nde gecikmiş kalem SAYISI beklenen 1, gelen 2.
   - Bakiye 550 ve Gecikmiş 400 aynı.
   - Testin devredilmemiş dosyası kilitsiz, devir ise 31.12'yi kilitliyor. Devredilmemiş dosyada 31.12 kilitlenince iki kod da 2 veriyor (koştum).
   - ÖNERİ: testin o dosyasında 31.12 kilitlensin.

DEĞİŞEN DAVRANIŞ (durma cümlelerinin önce→sonra tablosu raporda)
- 900 = 3 × 300 kartta 3. taksite yazılmış 300: açık taksitler 2. ve 3. yerine 1. ve 2.; Gecikmiş (20.02) 0 → 300.
- 1. taksite tahsilat artık 409 almıyor; kart penceresinde ₺ düğmesi doğru taksitte.
- Yeni yılda yeniden açılan fatura Açık Faturalar, Vade Takip, takvim ve cari kartında görünüyor (0,00 TL satırı, altında Vade ve Kalan).
- Kilidin faturadan kestiği tahsilat 120'yi eksiye düşürmüyor (120 = 0, 128 = 300).
- 2.5.4 ile devredilmiş dosyada yalnız kapatılmış kartın şüpheli payı düzeliyor: Gecikmiş 50 → 150 ve 0 → 150. Öbürleri Devri Yenile'ye kadar aynı.
- Devri Yenile, iptal edilmiş Ocak iadesinde ve karşılıksız çıkmış çekte durmuyor. Durduğunda kaydı carisi, günü ve tutarıyla yazıyor.

AÇILIŞ İŞİ (ecf2080f3): 100 binlik kopyada işaretli cari 1.166 → 0.
- Nedenler: fatura durumu 1.060, onun kalanı 106; öbür alanlar 0.
- Yazım süresi kısalmadı (3,3 + 14,9 sn); ucuz yol bulunmadı.
- Açılış süresini ölçmedim; ikinci ölçüm sizde.

KANIT (`docs/kanit/2026-12-24/para-1-*`)
| Koşu | UTC | Istanbul |
|---|---|---|
| beş yeni test dosyası | 135/135 | 135/135 |
| P40 | 8/8 | 8/8 |
| matris + iki-kart | 124/125 (yalnız K14) | 124/125 (aynı) |
| iş emrinin dar listesi | 214/214 | 214/214 |
| kaynak tarayıcılar | 79/79 | – |
| kâhin cari / defter | 37960/37960, 187/187 | – |
| güvenilirlik (kısa), mutabakat 1.500 işlem | 2/2, 1/1 | – |

- Komşular (yalnız UTC): 167/168 ('Mahsup İki'), 174/174, 244/244, 106/106, 212/212. S81 ve S56'nın dosyaları değişmeden yeşil. Bu beş grup son birkaç düzeltmeden önceki kodla koştu; son kodla yalnız tablodakiler koştu.
- Eski kod kırmızısı hücre hücre, nedeniyle raporda. İş emrinin kırmızı beklediği P07 ve P16 eski kodda yeşil: P16'da yanlış olan taksit sayısı değil iadenin kaydıydı; P07'nin nedenini araştırmadım.
- Mutantlar: 5b'nin 9'u ve pakete ait 11'i kırmızı görüldü. `d5-bos` için en küçük girdi 20.000 girdilik aramada bulundu.

EKRANDA VE GERÇEK 2.5.4 DOSYASINDA ÇIKAN ÜÇ HATA (düzeltildi, testleri var)
- Yeniden açılan faturanın satırı ekrandaki tabloya ulaşmıyordu.
- ₺ düğmesi, ödenmiş taksitteydi.
- 3.10 (f) kaydı gerçekte yenilenmiyordu.

ALAN DIŞI: `server/app.mjs`, iki satırlık kanca. 3.10 (c)'de iadeyi programın kendi iptal işleviyle iptal etmek için gerekti.
İŞ EMRİ EKSİK: 3.9 yalnız sunucu reddini yazıyordu; pencerenin düğmesi ve önerdiği taksit de aynı yerden okunuyordu.
SONRAKİ SÜRÜME: iki kez devreden açık fatura ikinci yılda numarası yerine "Borç Yaz" adıyla görünüyor; tutar, gün ve vade doğru, taban kodda da böyle.
CI listesine eklenecek: yok.

DENENMEYEN / DOĞRULANMADI
- Tam `npm test`, e2e yığını, Windows.
- Ekranların 100 binlik veride önce / sonra hızı.
- Mutabakat 5.000 × 2: 20 dakika sınırına takıldı, BELİRSİZ.
- Yeni durma cümleleri ekranda görülmedi, API yanıtından okundu.
- Zeminin bilinen kırmızıları (hesap adı) koşulmadı.

Kendi kopyalarım ve geçici klasörüm silindi; süren koşum yok.
