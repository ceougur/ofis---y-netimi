# P2 — KDV devir ön denetimi ve iletileri (rapor taslağı)

DURAKLATILDI (kullanıcı, kullanım sınırı — koordinatör iletisi ~11:05 UTC): YAPILAN — madde 1–5, 7, 8 (a), 9 ve 8 (b) ölçümü; KDV Özeti yıl sınırı okuması (§2, S-P2-OZET-1) + yıl dönümü
beklentileri; son kod 2926fd89c + test abc4d4d42 + kanıt a15c216f1; koşular yeşil (UTC alan listesi + kaynak tarayıcılar 440 / 440, Europe/Istanbul 104 / 104, yeni yıl bilen sıra testi 23 / 23
iki TZ); eski kod kırmızıları okundu; mutantlar a–h öldü. KALAN — (1) mutant i'nin abc4d4d42'deki yeni testle YENİDEN koşusu (öldürmesi beklenir; eski kodda aynı test kırmızı);
(2) worktree temizliği (v252, eski-d3e, mut) ve /root/destek-ortam/p2/tmp silinmesi; (3) son SubagentHandback. Kod / test yazımı DURDU; 'devam'da (1)–(3).

ANA YANIT HAZIR: 43fc40edc (kod) + 74981e8bd (kanıt) (09:51 UTC; başlangıç 09:04 → 47 dk) — çekirdek (madde 1) + KABUL TABLOSU X = 80, X = 20, Y = 0 / Y = 20, adımsız devirsiz + s200 + s202e4 + BEKÇİ +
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

SÜREN KOŞU: YOK (duraklatıldı). Bekleyen tek koşu: mutant i, abc4d4d42 testiyle (kalan iş (1)).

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

## 2. KDV Özeti yıl sınırında — BAŞ MİMAR OKUMASI (KULLANICIYA SORULMALI S-P2-OZET-1)
KB2-1 = A ile bir yılın düşülmemiş azalışı sonraki yılın Aralık DIŞI mahsubuna geçmiyor. 2.5.1'in S-DKM1-1 = A beklentisi ("Aralık fişten, azalma 2027 Ocak'ta") artık yapılamaz:
Ocak 2027 Aralık 2026'nın azalışını düşmez. KDV Mahsup Fişi listesi (B 241, ön denetimle tek hesap) bu durumda azalışı düşmesi gereken mahsubu — yılın Aralık mahsubu ya da Aralık'ı
mahsupsuz ve hareketsiz bitmiş yılın SON mahsubu — 'Mahsuptan Sonra Değişti' gösterir. KDV Özeti'nin bu ayı nasıl göstereceği yeni bir okuma istedi:
- A: o ay fişten (ör. Aralık 400) + 'azalan ay' notu ("azalma sonraki mahsupta düşülür"). Azalış HİÇBİR ayda görünmez → aralık toplamı 391 − 191'den ayrılır (Aralık–Ocak 600, 391 − 191 = 800)
  — S-M1K3-1 = A ile çelişir; liste 'yeniden yapın' derken rapor 'sonraki mahsupta düşülür' der.
- B (UYGULANDI, ÖNERİ): o ay 'güncel değil' ay gibi BUGÜNKÜ hesaptan (Aralık 600) + "(mahsup fişi güncel değil — mahsubu geri alıp yeniden mahsup edin)" notu. Aralık toplamı her durumda
  391 − 191 (S-M1K2-1 = A, S-M1K3-1 = A); liste ile rapor aynı ayı işaretler (B 241). Fiş ve Ana Defter (360) DEĞİŞMEZ; yeniden mahsupta rapor = fiş.
- C: Uç durum böyle kalsın (BİLİNEN SINIR) — A ile aynı sayılar.
Yaygın programlarda: okunmadı. B'yi uyguladım çünkü üç mevcut kullanıcı kararından (S-M1K2-1 = A, S-M1K3-1 = A, KB2-1 = A) çıkıyor; yeni bir para kuralı değil, raporun gösterimi. A seçilirse
değişiklik tek satır (routes/tax.mjs vatView `settle` içindeki `redoMonths` satırı; mutant h hangi testlerin değişeceğini gösterir — §9).
Örnek sayılar (test/kdv-ozeti-mahsup-sonrasi-251 '001 yıl dönümü'): Aralık 400 → 600 + not, Ocak 2027 400 → 200, Bu Yıl (2027) 400 → 200, 2026 yılı 1.200 → 1.400, Aralık–Ocak 800 → 800.
Bitmiş yılın son mahsubu (test/kdv-ozeti-kayitsiz-atlama-252 'S-KDV7-1 = B yıl dönümü'; Aralık 2026 kayıtsız): Kasım 2026 fişi 400 → raporda 900 + not, Şubat 2027 500 → 0, Bu Yıl (2027) 700 → 200,
2026 yılı 900 → 1.400, Tüm Zamanlar 1.600 → 1.600, mizan 360 (31.12.2026) 900 → 900.
Aynı kökten (KB2-1 = A: "artı birikim de yıl aşmaz"): sonradan İ'si ARTAN (güncel değil) Aralık 2026'nın artışı Ocak 2027'nin azalışını artık karşılamaz → Şubat 2027 ön izlemesi 500 → 700
(= rapor); 'Güncel Olmayan Önceki Fiş (Aralık 2026)' kısa notu ve Şubat fişinin 'Zincirle Uyuşmayan' notu kalktı (s4-guncel-degil 002, uyusmazlik-yonu 002). Yıl İÇİNDE aynı karşılama
(S4) DEĞİŞMEDİ (aynı testlerin 001 bölümü yeşil, beklentisi aynı).
Rastgele sınama (kdv-ozeti-rastgele-251, yıl dönümü Eylül 2026 – Mart 2027, 150 tohum): okumadan önce 94 tohumda sapma; B + yıl bilen azalış sırası ile 9; bitmiş yılın son mahsubu
kuralıyla 0 (sapma 0 — testin beklentisi değişmedi).

## 3. Gözlenebilir değişiklikler (önce → sonra)
Devir ön denetimi — 'KDV Mahsubundan Sonra Değişen Ay' maddesi (kod kdv-mahsup-sonrasi-degisti):
- X = 80 (Aralık azalışı 60; Ocak'ın kendi artışı 80): önce devir GEÇER (karşılama terimi) → sonra DURUR, ay Aralık 2026, "60,00 TL azaldı".
- X = 20: önce "40,00 TL azaldı" → sonra "60,00 TL azaldı" (azalışın TAM tutarı — B 243).
- Y = 0 (Ocak mahsubu devirden önce): Ocak fişi önce ödenecek 100 (Aralık'ın 60'ını düşer) → sonra 40; devir önce geçer → sonra durur.
- s200 (2025 alışı 2025 Aralık mahsubundan sonra iptal): ret ayı önce Aralık 2026 → sonra Aralık 2025, "10,00 TL azaldı"; Aralık 2026 fişinde AYRI satır.
- s202e4: Kasım 2026 önce 170 (K−1 artığını düşer) → sonra 160; Aralık 2026 ayrı satırla 50.
- Önceki yılın (K−1) mahsubundan sonraki AZALIŞ: önce UYARIR ('Önceki Yıl KDV Mahsubundan Sonra Değişiklik Var', devir sürer) → sonra DURDURUR ('Mahsuptan Sonra Değişen KDV Ayı Var';
  Aralık K mahsubu ayrı satırla düşer). Önceki yılın Hesaplanan değişimi / İndirilecek ARTIŞI AYNEN uyarır (KB2-3 = B).
- 'Ne oldu' cümlesi: önce "<Ay> KDV mahsubundan sonra bu aya ya da önceki aylara İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi)[: belgeler]"
  → sonra "<Ay> KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (…)[: belgeler][; <Ay> mahsubunda düşülür | ; Aralık <K> mahsubu bu kayıttan önce
  yapıldığı için düşülmedi | ; Aralık <K> mahsubu yapılmadığı için düşülmedi]" ("ya da önceki aylara" yalnız iki yıldan eski artıkta — KB2-2 bekleyen dal).
- 'Neden': önce "İndirilecek KDV'yi azaltan fark KDV Mahsup Fişi listesinde 'Mahsuptan Sonra Değişti' olarak görünmez, bir sonraki mahsupta düşülür; bu aydan sonra devir kesim gününe kadar
  mahsubu yapılacak ay olmadığı için fark düşülmeden yeni yıla geçer" → sonra "İndirilecek KDV'yi azaltan fark yalnız aynı yılın sonraki mahsubunda düşülür, yeni yılın mahsubuna geçmez" ve
  önceki yıl satırında "Geçen yılın mahsubundan sonra girilen azalışı yalnız bu yılın Aralık mahsubu ayrı satırla düşer".
- 'Ne yapmalı' (B 215 D-2): önce Geri Al listesi = azalış ayları, "…yeniden mahsup edin" yalnız o aylar → sonra Geri Al listesi = yeniden yapılacak mahsuplar (sonraki aylar önce, en yeniden),
  "<aylar> en eskiden başlayarak sırayla yeniden mahsup edin" geri alınan HER ayı sayar; Aralık mahsubu yoksa "Aralık 2026'yı mahsup edin (Aralık 2026 ayında KDV hareketi olmasa da mahsup
  yapılabilir)." Adımlar izlenince ikinci durdurma yok (son-o1 (a)(d)(f)(j), yeni testin 'dört adım'ı).
- Devri Yenile (B 244): "Devirden önce X, sonra devri yeniden başlatın" → "Düzeltme oturumunda X, sonra Bitir'e yeniden basın"; "Ya da X, sonra devri yeniden başlatın" → "Ya da düzeltme
  oturumunda X, sonra Bitir'e yeniden basın"; "X, sonra devri yeniden başlatın" → "Düzeltme oturumunda x, sonra Bitir'e yeniden basın"; "Dondurma bitince Ön İzleme'yi yeniden başlatın" →
  "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın"; "Düzeltmeden sonra Ön İzleme'yi yeniden başlatın." → "Düzeltmeden sonra düzeltme oturumunda Bitir'e yeniden basın";
  RESTART cümlesi AYNEN eskisi gibi Bitir adımına; başka biçimler ("Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın") AYNEN.
KDV Mahsup Fişi penceresi:
- Liste: 'Mahsuptan Sonra Değişti' önce yalnız ayın kendi kaydı değişince → sonra azalışı düşmesi gereken (yeniden yapılacak) mahsupta da (ön denetimle aynı yürüyüş — B 241).
  Rozet ipucu: önce "Mahsuptan sonra bu aya KDV'li kayıt girildi ya da değişti; mahsubu geri alıp yeniden yapın." → sonra "Mahsuptan sonra bu aya ya da bu mahsupta düşülecek önceki aylara
  KDV'li kayıt girildi ya da değişti; mahsubu geri alıp yeniden yapın."
- Aralık ön izlemesi / fişi: önceki yılın artığı AYRI satır "191 İndirilecek KDV (Aralık 2025) ₺10,00 borç" (önce tek İ satırına karışırdı); uyarı (yeni): "Geçen yılın KDV mahsubundan sonra
  girilen, indirilecek KDV'yi azaltan kayıtlar (Aralık 2025 10,00 TL) bu Aralık mahsubunda ayrı satırla düşüldü."
- Aralık dışı ön izleme önceki yılın azalışını düşmez (Ocak 2027: 100 → 40).
Devir açılışı: Aralık fişinin ayrı satırı yeni yıl açılışında dönem etiketiyle okunur; s200'de açılışta dönem etiketli 191 artığı doğmaz, 360 −220 (devirsiz eş aynı).
KDV Özeti: §2.
Temizlik (kullanıcıya görünmez): ölü 'mahsup-ayirimi' anahtarı ve üretilmeyen üç POS cümlesi (sözlükte olmayan ad yine "bu sürümde yeni yıla taşınamıyor" okunur cümlesini verir).

## 4. Değişen dosyalar ve madde tablosu
Kod: server/lib/vat-carry.mjs (YENİ — ortak yürüyüş), server/lib/devir/preflight.mjs, server/lib/devir/iletiler.mjs, server/routes/tax.mjs, client/assets/hof-tax.js,
server/lib/general-ledger.mjs (yalnız KDV mahsup fişi satırları), server/routes/devir.mjs (yalnız ölü anahtar), server/lib/devir/plan-reader.mjs ve server/lib/devir/plan.mjs (yalnız KDV kısmı).
ALAN DIŞI GEREKÇESİ: plan-reader.mjs / plan.mjs görev metninin 'öbür devir dosyaları yalnız KDV kısmı için, gerekçeyle' izniyle — Aralık fişinin ayrı satırı yeni yıl açılışında dönem
etiketiyle okunmazsa s200'de açılışta dönem etiketli 191 artığı doğar (kabul tablosu satırı kırmızı); vat-carry.mjs yeni dosya — B 241 'tek hesap' gereği ön izleme, liste, KDV Özeti, ön
denetim ve plan aynı yürüyüşü okur (iki formül yok). apply.mjs, report.mjs, archive-invoices.mjs, P1 dosyaları, ledger.mjs, .github, package.json, tools, göç: DOKUNULMADI.
Testler: YENİ test/devir-p2-kdv-yil-siniri-253.test.mjs (12 test) + test/fixtures/p2-v252/ (2.5.2'nin gerçek koduyla üretilmiş veri: uret.mjs.txt, oncesi.sqlite.gz, v252.json);
beklentisi değişen: devir-son-o1-kdv-azalis-252, kta2-kdv-mahsup-sonrasi-252, son-mm1-ileti, c7b-kdv-donemi-250, kdv-ozeti-karma-251, kdv-ozeti-kayitsiz-atlama-252, kdv-ozeti-kayitsiz-ay-251,
kdv-ozeti-mahsup-sonrasi-251, kdv-ozeti-s4-guncel-degil-251, kdv-ozeti-uyusmazlik-yonu-251.

| Madde | Durum | Kanıt |
|---|---|---|
| 1 Çekirdek (karşılama kalktı, yıl sınırı, K−1 yalnız Aralık K ayrı satır, ret azalışın ayı + tam tutar, adımlar) | YAPILDI | yeni test KABUL TABLOSU + s200 / s202e4; mutant a, a2, b, c, d, e, f |
| 2 B 241 liste ↔ ön denetim tek hesap + ekran görüntüsü | YAPILDI | vat-carry.mjs ortak; yeni test X = 80 / s200 liste satırları; §11 ekran; KDV Özeti de aynı (§2) |
| 3 B 215 D-2 adımlar | YAPILDI | son-o1 (a)(d)(f)(j), yeni test 'dört adım' — adımlar izlenince devir geçer |
| 4 B 244 Devri Yenile dili | YAPILDI | son-mm1-ileti, yeni test 'B 244'; cümleler §3 |
| 5 B 242 / B 245 testleri | YAPILDI | yeni test saf B 242, B 245, B 245 (ortak yürüyüş) |
| 6 B 246 (i) | DOĞRULANMADI | §15 |
| 7 Temizlik | YAPILDI | git grep §15 (önce / sonra) |
| 8 (a) 2.5.2 öncesi dosya / (b) 2.5.2 ile devredilmiş dosya | (a) YAPILDI / (b) ÖLÇÜLDÜ + S-P2-ESKI-B | yeni test 'ESKİ VERİ (a)'; ESKİ VERİ (b) tablosu (başta) |
| 9 BEKÇİ | YAPILDI | yeni test 'BEKÇİ' (mutant f'yi öldürür) |

## 5. Beklentisi değişen mevcut testler (test · önce → sonra · dayanak)
Beklentisi DEĞİŞMEMESİ gereken hiçbir test kırmızıya dönmedi (alan listesi 33 dosya + 6 kaynak tarayıcı UTC 440 / 440; aşağıdakiler dışında beklenti değişmedi).
- son-o1 (a): neOldu "bu aya ya da önceki aylara" → "bu aya"; neden yeni metin; listede Aralık 2026 'Değişti' → evet; adımsız devirsiz Ocak 100 → 40 / 191 0 → −60 / 360 −340 → −280 · KB2-1 = A, B 241.
- son-o1 (d): tek satır (Aralık, 100) → iki satır Kasım 40 / Aralık 60 · S-O1K-1 = A (reddin ayı azalışın ayı).
- son-o1 (f): UYARIR ('onceki-yil-kdv-mahsup-sonrasi', devir sürer) → DURDURUR ('kdv-mahsup-sonrasi-degisti'); ne yapmalı ["Aralık 2026'yı mahsup edin (Aralık 2026 ayında KDV hareketi olmasa da mahsup yapılabilir).", RESTART]; hareketsiz Aralık 2026 mahsubu İ −10, ödenecek 10 (ayrı satır) → devir yapılır · S-O1K-1 = A, KB2-5 = A.
- son-o1 (f2): ay 2026-12 → 2025-12, 10 TL; kdv191 açılış [] · S-O1K-1 = A, KB2-5 = A.
- son-o1 (g): neOldu metni (yukarıdaki gibi) · B 243 / ileti.
- son-o1 (j): Ocak 100 (devir geçer) → DURUR, dört adım, Ocak 40, 360 −340 · KB2-1 = A.
- kta2: satır alanları (yenidenMahsup, tutarMinor); 'S4' satırı ["2026-12", 5500] → ["2026-11", 4500, …, ["2026-12"]]; kilit satırı yenidenMahsup ["2026-11"] · B 215 D-2, B 243, S-O1K-1 = A.
- son-mm1: "… Ön İzleme'yi yeniden başlatın" adımları AYNEN → Bitir dili · B 244.
- c7b (4): Şubat [20000, −10000] (yıl aşan taşıma yok), 'güncel değil' ["2026-12 true", "2027-01 false"], P2 iptalinden sonra [−20000, −50000] · KB2-1 = A.
- kdv-ozeti-karma 002: Aralık [0, 20000, 0] + 'güncel değil' notu; Ocak [0, 20000, 0]; Bu Yıl ve 2026 [0, 20000, 0]; uyuşmazlık notu yok; onarım bölümü AYNEN · KB2-1 = A + §2 B.
- kdv-ozeti-kayitsiz-atlama 'yıl sonu': Bu Yıl (2026) 700 + 'Düşülecek Ay: Ocak 2027 500' → 1.200 = 391 − 191, not yok; Ocak 2027 500 → 0; Bu Yıl (2027) 500 + satır → 0 · KB2-1 = A + §2 B.
- kdv-ozeti-kayitsiz-atlama 'S-KDV7-1 = B yıl dönümü': Şubat 2027 500 + satır (Ekim 2026) → 0; Bu Yıl (2027) 700 → 200; 2026 yılı 900 → 1.400 (Kasım 'güncel değil'); Tüm Zamanlar ve mizan AYNEN · KB2-1 = A + §2 B.
- kdv-ozeti-kayitsiz-ay 001: Ocak 2027 200 + satır (Aralık 2026) → 0; Şubat 'Mahsup Edilmemiş Ay: Ocak 2027' → not yok; 2026 yılı 1.000 → 1.200; Kasım–Ocak 1.200 AYNEN · KB2-1 = A (S-DKM1-1 = A'nın 'azalma 2027 Ocak'ta' kısmı) + §2 B.
- kdv-ozeti-kayitsiz-ay 002: Ocak 2027 400 + satır (Ekim, Kasım 2026) → 0; azalış Aralık 2026'da (1.200, satır 400); Eylül–Ocak 3.600 ve Kasım–Ocak özet satırı AYNEN · KB2-1 = A + §2 B.
- kdv-ozeti-mahsup-sonrasi 001 yıl dönümü: §2'deki sayılar · KB2-1 = A + §2 B.
- kdv-ozeti-s4-guncel-degil 002: Şubat 2027 ön izlemesi 500 → 700 (= rapor) · KB2-1 = A (artı birikim yıl aşmaz).
- kdv-ozeti-uyusmazlik-yonu 002: 'Güncel Olmayan Önceki Fiş (Aralık 2026)' kısa notu → yok; Şubat 2027 fişi ön izlemeyle 500 → 700; 'Zincirle Uyuşmayan' notu → yok; onarım AYNEN · KB2-1 = A.

## 6. Eski kod kırmızısı / yeni kod yeşili
- Yeni test, eski kod t253-d3e (ayrı worktree /root/destek-ortam/p2/eski-d3e, yalnız yeni test dosyaları kopyalandı), UTC: 11 testin 10'u KIRMIZI, nedenler okundu — X = 80 eski kodda durmuyor;
  X = 20 "40,00 TL azaldı"; Y Ocak 10000 (4000 değil); s200 ay 2026-12; s202e4 Kasım 17000 (16000 değil); 2.5.2 verisi durmuyor; B 242 alan biçimi (azalis / tutarMinor yok — davranış aynı,
  SONRAKİ SÜRÜME); B 245 indirilecek 2000; B 244 eski metin. BEKÇİ eski kodda da yeşil (bekçi testi — dişi mutant f). 12. test (B 245 ortak yürüyüş) eski kodda dosya yok (vat-carry.mjs
  YENİ) → yüklenemez. Kanıt docs/kanit/2026-12-12/p2-eski-kod-kirmizi-utc.log.
- Beklentisi değişen KDV Özeti testleri (+ yeni 'yıl bilen sıra' testi) eski kodda (t253-d3e, UTC; p2-eski-kod-kirmizi-ozet-utc.log): 69 test, 9 KIRMIZI + 1 İPTAL, nedenler okundu —
  c7b (4) Şubat [0, −30000] (yıl aşan taşıma); karma 002 Aralık fişten; kayitsiz-atlama yıl sonu Bu Yıl 700; Y1 Şubat 2027 500; kayitsiz-ay 001 Ocak 2027 ön izlemesi 200, 002 Ocak 2027 400;
  mahsup-sonrasi 001 Aralık 400; s4 002 Şubat 2027 ön izlemesi 500; uyusmazlik 002 kısa not var; 'yıl bilen sıra' testinin kurulumu 'Mart 2026 fişi 100' yerine 600 (2025 azalışı yıl aşıp
  Mart 2026'da düşülüyordu) → test iptal. Hepsi beklenen neden (KB2-1 = A öncesi davranış).
- Yeni kod yeşili (son kod 2926fd89c): UTC alan listesi 33 dosya + 6 kaynak tarayıcı 440 / 440 (p2-alan-utc); UTC değişen yıl dönümü dosyaları 68 / 68; rastgele + yeni + son-o1 + kta2 31 / 31;
  Europe/Istanbul değişen 11 dosya 104 / 104 (p2-son-ist).

## 7. KABUL TABLOSU (yeni test; beklenen sayılar görev metninden ve kâhin girdisinden — ELLE)
| Durum | d1 | Adımlar sonrası | Yeni yıl | Devirsiz eş |
|---|---|---|---|---|
| X = 80 (s198a1) | RET ['2026-12'] "60,00 TL azaldı"; liste Aralık 2026 + Ocak 2027 'Değişti' | Aralık 100, Ocak 0 / devreden 40 → d2 GEÇER | 360 −300, 190 +40, 191 0 | aynı |
| X = 20 (s198a2) | RET ['2026-12'] "60,00 TL azaldı" (2.5.2: 40) | Ocak 20 | 360 −320, 190 0, 191 0 | aynı |
| Y = 0 (s199b1) | RET ['2026-12']; d1 anında 191 −60 / 360 −280 | Aralık 100, Ocak 40 → d2 | 360 −340, 191 0 | aynı |
| Y = 20 | — | Ocak 20 | 360 −320 | aynı |
| ADIMSIZ DEVİRSİZ | — | Ocak 40 kalır | — | 191 −60 açık; liste Aralık 2026 'Değişti' |
| s200 | RET ['2025-12'] "10,00 TL azaldı" | Aralık 2026: H 100, İ 60 + ayrı satır 191 10 (2025-12) → ödenecek 50; d2 GEÇER | açılışta dönem etiketli 191 YOK, 360 −220 | aynı |
| s202e4 | GEÇER | Kasım 160, Aralık 50 (ayrı satır) | s200 ile aynı | aynı |
| BEKÇİ | DURMAZ (K−1'de yıl içinde düşülmüş azalış) | — | — | aynı |
| 2.5.2 verisi (a) | DURUR ['2026-12'] | Aralık 100, Ocak 40 | 360 −340, 191 0 | — |

## 8. DERS 59 — hangi yanlış kod bu testleri geçerdi?
Yeni testin başlığındaki yazılı yanıt (test/devir-p2-kdv-yil-siniri-253.test.mjs satır 6–16) AYNEN geçerli; özet: karşılama terimi (X = 80 / X = 20 kırmızı), yıl aşan taşıma (Y Ocak 100),
K−1'i Aralık dışı düşmek (s202e4 Kasım 170), Aralık'ta tek satır (açılış etiketi / ayrı satır yok), reddin ayı = yeniden yapılacak ay (s200 ['2026-12']), liste ayrı formül (B 241),
adımların sonraki ayı söylememesi (ikinci durdurma), yıl içinde düşülmüş azalışın da durdurması (BEKÇİ). KDV Özeti için ek: 'yeniden yapılacak mahsup fişten' (mutant h) mahsup-sonrasi 001,
kayitsiz-ay 001 / 002, kayitsiz-atlama ile; 'bitmiş yılın son mahsubu işaretlenmez' (mutant g) kayitsiz-atlama 'S-KDV7-1 = B yıl dönümü' ile; 'zincir yılı bilmeden düşer' (mutant i)
rastgele yıl dönümü tohumlarıyla. AYIRT EDİLEMEYEN: §1'deki göçsüz türetmenin tek belirsiz durumu.

## 9. Mutant tablosu
İlk tur (1ea7f692b; 3 dosya: yeni test + son-o1 + kta2), UTC: a 28 / 4 kırmızı, a2 28 / 1 (B 245 ortak yürüyüş), b 27 / 9, c 27 / 7, d 27 / 3 (s200, s202e4, f2), e 27 / 4 (s200, d, f2, kta2),
f 27 / 5 (BEKÇİ, c, c2, d, kta2) — HEPSİ öldü.
Son kod (2926fd89c), UTC (betik p2-mutant-betik-kos2.sh.txt + mutantlar.py.txt; günlükler p2-mutant-son-*.log):
| Mutant | Ne bozar | Küme (test) | Kırmızı | Sonuç / öldürenler |
|---|---|---|---|---|
| a | ön denetime 2.5.2 karşılama terimi | 3 dosya (28) | 4 | ÖLDÜ — X = 80, X = 20, 2.5.2 verisi, B 245 |
| a2 | yürüyüşte karşılama | 28 | 1 | ÖLDÜ — B 245 (ortak yürüyüş) |
| b | yıl aşan taşıma (önceki yıl ayrımı yok) | 28 | 10 | ÖLDÜ — X = 20, Y, adımsız devirsiz, s200, s202e4, 2.5.2 verisi, B 245 yürüyüş, son-o1 (a)(f2)(j) |
| c | Aralık dışı mahsup K−1 artığını düşer | 28 | 8 | ÖLDÜ — X = 20, Y, adımsız, s202e4, 2.5.2 verisi, B 245 yürüyüş, son-o1 (a)(j) |
| d | K−1 artığı Aralık'ta tek satır | 28 | 3 | ÖLDÜ — s200, s202e4, son-o1 (f2) |
| e | reddin ayı = yeniden yapılacak ay | 28 | 4 | ÖLDÜ — s200, son-o1 (d)(f2), kta2 |
| f | yıl içinde düşülmüş azalış düşülmemiş sayılır | 28 | 5 | ÖLDÜ — BEKÇİ, son-o1 (c)(c2)(d), kta2 |
| g | bitmiş yılın son fişi yeniden yapılacak sayılmaz | 3 + 8 KDV Özeti (99) | 2 | ÖLDÜ — kayitsiz-atlama 'S-KDV7-1 = B yıl dönümü', rastgele yıl dönümü |
| h | yeniden yapılacak mahsup KDV Özeti'nde fişten | 99 | 7 | ÖLDÜ — karma 002, kayitsiz-atlama yıl sonu + Y1, kayitsiz-ay 001 + 002, mahsup-sonrasi 001, rastgele yıl dönümü |
| i | KDV Özeti zinciri yılı bilmeden düşer (yalnız satır ADI — tutarlar aynı) | 99 | 0 | YAŞADI → eksik test eklendi (abc4d4d42, kayitsiz-atlama 'yıl bilen sıra'; yeni kodda iki TZ yeşil, eski kodda kırmızı); yeniden koşu KALAN İŞ (1) |

## 10. KOMŞU LİSTESİ (ders 10 / 58 / 60 — ana oturum koşar)
Komut: `git grep -lE "vat-offset|vatOffset|vat_offsets|vat-carry|kdvMahsupSonrasi|yenileAdimi|vatOffsetLines|kdv-mahsup-sonrasi|mahsup-ayirimi|POS_KISMI|kdvMahsupsuzAylar|vatOffsetPrev|kdv-ozeti|Mahsuptan Sonra Değişti" -- server client test tools | grep -v "^test/bagimsiz/"`
→ 147 dosya (sunucu / istemci 25, test 122, e2e 22). Ajanın koştuğu: /root/destek-ortam/p2/alan-listesi.txt'teki 33 KDV / devir dosyası + kaynak tarayıcılar (ci-kapi-listesi, kanit-araci,
kanit-araci-253, lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni). ANA OTURUMA KALAN (ders 60 — para çekirdeği): bütün mutabakat ve güvenilirlik testleri
(test/mutabakat/motor.mjs, test/guvenilirlik/m30-*), tam npm test, e2e: senaryo-kdv-donemi-250, senaryo-kdv-mahsup-sonrasi-251, senaryo-kdv-kayitsiz-atlama-252, senaryo-kdv-zincir-251,
senaryo-kdv-devreden-251, senaryo-ktb-sirayla-mahsup-252, senaryo-c7b-kabul-250, senaryo-son-mm1, senaryo-ui251-gorunum, senaryo-d5-devir-252, senaryo-d5-v251-devir-252, senaryo-d5t2-*,
senaryo-d5t3-*, senaryo-ktaiade-iade-devir-252, senaryo-defter-243, senaryo-banka-210, senaryo-bkt1-bildirim-252, senaryo-mobil-247; kâhin adımları (npm run test:kahin-cari, test:kahin-defter).
E2E taraması (grep): KDV e2e'lerinin hiçbiri yıl sınırında mahsuptan sonra azalış kurmuyor (senaryo-kdv-donemi-250 ve senaryo-son-mm1 yıl dönümünde ama azalışsız) — beklenti değişikliği
BEKLENMİYOR, koşulmadı (DENENMEYEN).

## 11. Ekran görüntüleri (ders 57 — B 241)
docs/kanit/2026-12-12/p2-ekran-1-liste-aralik-2026-degisti.png, p2-ekran-2-aralik-2026-on-izleme-ayri-satir.png (+ p2-ekran.json, betik p2-ekran-betik.mjs.txt). s200 verisi, Aralık 2026 fişi
GERİ ALINMADAN önce: liste Aralık 2025 Etkin / Kasım 2026 Etkin / Aralık 2026 'Mahsuptan Sonra Değişti' + Geri Al (rozet ipucu yeni metin); geri alınıp ön izleme: 391 100 / 191 60 alacak /
"191 İndirilecek KDV (Aralık 2025) ₺10,00" borç / 360 50 + uyarı cümlesi; sayfa hatası yok. Görünüm: rozet 10,5 px, 'Etkin' metni 13 px — P2'den ÖNCE de böyle (P2 yeni denetim eklemedi;
SONRAKİ SÜRÜME).

## 12. KB2-2 YANITI BEKLİYOR (iki yıldan eski artık — P2'de KODLANMADI)
| Dal | Bugünkü davranış (örnek) | Her okumada ne değişir | Kodda nereye (P2b) |
|---|---|---|---|
| A — bugünkü gibi (tek satır, sonraki mahsup) | Mart 2024 alışı (KDV 30) bütün 2024–2026 mahsuplarından sonra iptal; K = 2026: devir DURUR, satır Aralık 2026 "bu aya ya da önceki aylara … 30,00 TL", adım Aralık 2026 Geri Al + yeniden → Aralık 2026 İ'si 30 eksik, TEK satır (dönem etiketi yok) | — | — |
| B — Aralık K'de ayrı satır (KB2-5 gibi, dönem = azalışın ayı) | aynı veri | Aralık 2026 fişinde "191 İndirilecek KDV (Mart 2024) 30" ayrı satır; ret ayı Mart 2024; iletide "ya da önceki aylara" kalkar | vat-carry.mjs isPrev (origin ≤ yıl − 1), preflight.mjs left.old dalı (ikiYilOnce → oncekiYil), tax.mjs linesView etiketi |
| C — Uç durum böyle kalsın (BİLİNEN SINIR) | = A | — | — |

## 13. KULLANICIYA SORULMALI (özet; tam metinler yukarıda)
- S-P2-ESKI-B (başta): 2.5.2 ile devredilmiş dosyada Ocak mahsubu — A (öneri) / B / C. Yanıta kadar kod YOK.
- S-P2-OZET-1 (§2): KDV Özeti'nde yeniden yapılacak mahsup — A / B (uygulandı, öneri) / C.
- KB2-2 (§12): KB-2b yanıtı bekleniyor; P2'de bugünkü davranış.

## 14. BAŞ MİMAR KARARI GEREKİYOR
- §1 ayrı satırın saklanması (göç sütunu A / türetme B).
- Ana Defter maddesinde ayrı satır: routes/ledger.mjs P2'ye yasak — Aralık fişinin defter maddesi tek 191 satırı (tutar / denge doğru, dönem etiketi yok).

## 15. SONRAKİ SÜRÜME / DOĞRULANMADI / DENENMEYEN / BİLİNEN SINIRLAR
DOĞRULANMADI — B 246 (i) (koddan değerlendirme; routes/devir.mjs runRenew ~1446–1515, P2 alanı dışı): catch içinde ileti kurucularından biri (devirYenileIletisi / devirYenileDurmaIletileri /
devirUygulamaIletisi / degismezFarklari / renewFilesKept) hata atarsa finally st.reopened false ile çalışır: bakım kapanır, devirIsi = null, ama job.state "running" kalır. removeRenewWork /
clearRenewOutputs kendi hatalarını yakalar; yenileAdimi sağlam (String(step ?? "")). Doğal tetikleyici bulunamadı, testle üretilmedi → düzeltilmedi. Öneri (sonraki paket): finally'de
`!st.reopened && job.state === "running"` ise state "stopped" + 'beklenmeyen' nedeni.
SONRAKİ SÜRÜME: (1) iletiler.mjs 'pos-bekleyen-kismi' stuck dalındaki üç ölü `reasons.has(...)` satırı (sözlükten kalktı, üretilmiyor; eski saklı sonuçta yine okunur cümle); (2) rozet
punto farkı (10,5 / 13 px, P2'den önce de); (3) B 242'nin eski kod kırmızısı yalnız alan biçimi; (4) KDV Özeti bir istekte yürüyüşü iki kez kurar (redoMonths için) — ek sorgu yok, bellekte;
büyük veride hız ölçümü ANA OTURUMDA (ders 53, ajan ölçüm yapmaz).
DENENMEYEN: tam npm test, e2e, mutabakat / güvenilirlik, kâhin karşılaştırması, hız ölçümü (görev metni gereği ana oturumda); KB2-2 B dalı; S-P2-ESKI-B'nin A / B dalları; Windows.
BİLİNEN SINIRLAR: §1 türetmenin tek belirsiz durumu; Ana Defter maddesinde ayrı satır yok (§14); temizlenen sözlük adları eski saklı ön izleme sonucunda genel cümle verir.
Temizlik kanıtı (git grep): t253-d3e'de `"mahsup-ayirimi": "Mahsup Ayırımı"` yalnız routes/devir.mjs:83 UNWRITTEN_MONEY'de (üreten yok) → HEAD'de yok; POS_KISMI_NEDEN'in
"kayit-tahsilati" / "stok-satisi" / "kismi-iade" cümleleri iletiler.mjs:367–369'da → HEAD'de yok (plan-reader posCarryOf yalnız onarim / banka-fisi / kaynaksiz üretir; 'kayit-tahsilati'
adı devir planının 336.90 alt defter nedeni olarak AYRI anlamda sürer — dokunulmadı).

## 16. CI listesine eklenecek
- test/devir-p2-kdv-yil-siniri-253.test.mjs (npm test kapsamında mı — ci-kapi-listesi yeşil; ci.yml'ye elle eklenmesi gerekiyorsa ana oturum).

## 17. Kılavuz önerisi (kılavuza DOKUNULMADI)
KDV Mahsup Fişi bölümüne: "Mahsuptan sonra İndirilecek KDV'yi azaltan bir kayıt (ör. alış faturası iptali) aynı yılın sonraki mahsubunda düşülür; yeni yılın mahsubuna geçmez. Yılın son
mahsubu yapılmışsa o mahsup 'Mahsuptan Sonra Değişti' görünür: Geri Al'ı seçip yeniden mahsup edin. Geçen yılın böyle bir azalışını bu yılın Aralık mahsubu ayrı satırla düşer."

## 18. Ana oturumun yeniden koşacağı komutlar
```
cd <çalışma ağacı> && export TMPDIR=<benzersiz> HUKUK_LICENSE_URL=http://127.0.0.1:9
TZ=UTC node tools/kanit.mjs kos p2-yeni -- node --test test/devir-p2-kdv-yil-siniri-253.test.mjs test/devir-son-o1-kdv-azalis-252.test.mjs test/kta2-kdv-mahsup-sonrasi-252.test.mjs test/son-mm1-ileti.test.mjs
TZ=Europe/Istanbul (aynı) + test/c7b-kdv-donemi-250.test.mjs test/kdv-ozeti-karma-251.test.mjs test/kdv-ozeti-kayitsiz-atlama-252.test.mjs test/kdv-ozeti-kayitsiz-ay-251.test.mjs test/kdv-ozeti-mahsup-sonrasi-251.test.mjs test/kdv-ozeti-s4-guncel-degil-251.test.mjs test/kdv-ozeti-uyusmazlik-yonu-251.test.mjs test/kdv-ozeti-rastgele-251.test.mjs
Eski kod kırmızısı: git worktree add --detach <kopya> t253-d3e; yalnız yeni test + test/fixtures/p2-v252 kopyalanır; aynı komut.
Mutantlar: docs/kanit/2026-12-12/p2-mutant-betik-*.txt (kos2.sh: <çıktı> <mutantlar>; EK = ek test dosyaları).
```
