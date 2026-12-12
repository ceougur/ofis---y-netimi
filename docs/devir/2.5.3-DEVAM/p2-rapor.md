# P2 — KDV devir ön denetimi ve iletileri (rapor taslağı)

ANA YANIT HAZIR: 43fc40edc (kod) + 74981e8bd (kanıt) (09:51 UTC) — çekirdek (madde 1) + KABUL TABLOSU X = 80, X = 20, Y = 0 / Y = 20, adımsız devirsiz + s200 + s202e4 + BEKÇİ +
2.5.2 verisi (a) + B 242 / B 245 / B 244 testleri; eski kod (t253-d3e) kırmızısı 11 testin 10'u (BEKÇİ eski kodda da yeşil — bekçi testi; dişi mutant f); mutantlar a, a2, b, c, d, e, f HEPSİ
öldü; değişen beklentili testler (son-o1, kta2, son-mm1) UTC'de yeşil. Ana oturum yeniden koşusu: bkz. §12.

## ESKİ VERİ (b) — 2.5.2 ile ZATEN devredilmiş dosya (ölçüm; özel kod YAZILMADI)
Veri: v2.5.2'nin GERÇEK koduyla (git worktree, etiket v2.5.2 = bad65977a) programın API'sinden üretilen KABUL TABLOSU Y = 0 verisi (Ocak mahsubu devirden ÖNCE yapılmış, Aralık'ın 60 TL
azalışını taşımış — ödenecek 100), sonra 2.5.2'nin KENDİ devriyle (05.02.2027, K 31.12.2026) kurulan yeni yıl dosyası. Ölçüm betiği docs/kanit/2026-12-12/p2-eski-veri-b-betik-olc.mjs.txt;
dosyanın kopyası üç kodla açıldı: v2.5.2, t253-d3e (P2'den önce), P2.

| Okunan | v2.5.2 | t253-d3e | P2 (sonra) |
|---|---|---|---|
| KDV Mahsup Fişi listesi: Ocak 2027 | Ödenecek 100, İ −60, 'Mahsuptan Sonra Değişti' = EVET | aynı | aynı |
| Mizan (Ocak–Şubat 2027): 191 / 190 / 360 | 0 / 0 / −340 | aynı | aynı |
| KDV açılışları (yeni yıl) | 191 dönem 2026-12 −60; 360 −240 | aynı | aynı |
| Ocak Geri Al → ön izleme | Ödenecek 40 (60 TL'lik taşıma YOK) | aynı | aynı |
| Ocak yeniden mahsup (Y = 0) | Ödenecek 40; mizan 191 −60 / 190 0 / 360 −280; liste 'Değişti' kalkar | aynı | aynı |
| Y = 20 (20.01.2027 alış 100 + 20, Ocak yeniden) | Ödenecek 20; 191 −60 / 360 −260 | aynı | aynı |

SONUÇ: P2 bu dosyada HİÇBİR sayıyı ya da işareti değiştirmiyor (önce = sonra; üç kodun çıktısı bayt bayt aynı JSON). AMA ölçüm 2.5.2'nin KENDİSİNDE bir açık gösterdi: 2.5.2 ile
devredilmiş dosyada Ocak mahsubu (devirden önce yapılmış, Aralık azalışını taşımış) yeni yıl dosyasında 'Mahsuptan Sonra Değişti' görünüyor (devredilen yılın mahsupları yeni yıl
dosyasında yok; taşımanın kaynağı görünmüyor). Kullanıcı bu işarete uyup Ocak'ı Geri Al + yeniden mahsup ederse Ocak 40 olur ve 191'de dönem 2026-12 etiketli 60 TL HİÇBİR mahsupla
kapanmaz (360 −340 → −280). İşaretlenmeden bırakılırsa sayılar devirsiz eşle aynı (191 0, 360 −340).

KULLANICIYA SORULMALI (S-P2-ESKI-B; para / KDV kuralı — ders 43, 5 dk yetkisi UYGULANMAZ): 2.5.2 ile devredilmiş dosyada, devirden önce yapılmış ve devredilen yılın azalışını
taşımış Ocak mahsubu ne olsun?
- A (ÖNERİ): 2.5.2'nin kaydettiği taşıma geçerli sayılır — Ocak 'Mahsuptan Sonra Değişti' görünmez; Geri Al + yeniden mahsupta açılıştaki dönem etiketli 191 artığı yine Ocak'a
  taşınır (Ocak 100). Sayılar bugünkü hâliyle doğru (191 0, 360 −340 = devirsiz eş); yalnız 2.5.2 dosyalarını etkiler (2.5.3'ün devri bu durumda DURUR, açılışta dönem etiketli artık doğmaz).
  Kodda: KDV Mahsup Fişi listesi / ön izleme (routes/tax.mjs listOf, preview) ve ortak yürüyüş (lib/vat-carry.mjs) yeni yıl dosyasının devir açılışındaki 191 artığını (dönem ≤ K)
  yılın ilk mahsubunun taşıması sayar (P2b).
- B: işaret kalır; yeniden mahsupta açılış artığı yeni yılın ARALIK mahsubunda ayrı satırla düşülür (KB2-5 = A'nın yeni yıl dosyasındaki karşılığı) — Ocak 40, Aralık 2027 +60 ayrı satır.
  Kodda: ortak yürüyüş açılış artığını 'önceki yıl' havuzuna koyar (P2b).
- C: Uç durum böyle kalsın (BİLİNEN SINIR) — bugünkü hâl: işaret görünür, uyulursa 60 TL 191'de açık kalır (kullanıcı elle düzeltir).
Yaygın programlarda: okunmadı. Yanıta kadar (b)'ye özel kod YAZILMADI.

SÜREN KOŞU: değişen testler Europe/Istanbul (arka planda, /root/destek-ortam/p2/ham/degisen-ist.txt).

## 0. Durum günlüğü (UTC)
- 09:04 başladı; taban t253-d3e (5ec8fb376). Ortam: yük 1,2 / 4 çekirdek, bellek boş ~12 GB, disk boş ~13 GB.
- 09:30 çekirdek kodlandı (ortak taşıma yürüyüşü `server/lib/vat-carry.mjs`; ön izleme / liste / KDV Özeti / devir ön denetimi / devir planı aynı yürüyüşü okur). Testler ölçüm kilidini bekliyor
  (başka oturumun özel ölçüm kilidi — `yuk-kilit.sh`).

## 1. Mimari not — BAŞ MİMAR KARARI GEREKİYOR (ayrı satırın saklanması)
Aralık mahsubunun önceki yılın artığını AYRI satırla düşmesi (KB2-5 = A, S-O1K-1 = A) fişte ayrı tutar ister; `vat_offsets` tablosunda bu tutarın sütunu yok ve göç bu pakette yasak. Uygulanan
(göçsüz): ayrı pay fişin bugünkü artı farkından ESKİDEN BAŞLAYARAK çıkarılır (önce önceki yılın artığı, sonra yılın kendi azalışları). Devrin geçtiği her durumda kesin; aynı Aralık fişi hem
önceki yılın hem kendi yılının azalışını düşmüşken ikisinden biri SONRADAN değişirse hangi ayın artığı olduğu eskiden başlayarak okunur (ret yine çıkar, adımlar aynı; yalnız iletideki ay adı
farklı olabilir). KDV Mahsup Fişi penceresi (ön izleme + liste) ve devrin yeni yıl açılışı (dönem etiketi) ayrı satırı gösterir; Ana Defter'in maddesi (routes/ledger.mjs — P2'nin alanı
dışında) tek 191 satırı kalır (tutar ve denge aynı).
- A (öneri): sonraki pakette göçle `vat_offsets`'e önceki yıl payı sütunu (yazımda saklanır; defter maddesi iki satır).
- B: göçsüz türetme kalır (BİLİNEN SINIR).
