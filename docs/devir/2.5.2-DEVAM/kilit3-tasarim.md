# KİLİT PAKETİ TUR 3 — NASIL BOZULUR + kısa tasarım notu (2.5.2; koddan ÖNCE yazıldı)

Taban `t252-kilit3-taban` (bb6495899 — çalışma dalı + `git merge --no-ff t251-kilit-tur2`). Girdi: `kilit3-girdi.md` (50 fark satırı, üç grup).
Kısaltmalar: **K** = güncel Dönem Kilidi günü; **Z** = kilit ZİNCİRİ (kilidin değişim sırasından kalan, hâlâ geçerli kilit günleri); **L_b** = bağın tarihinden önceki son zincir günü;
**bağ** = kilit duyarlı bağ (Kapatılacak Fatura'lı tahsilat / ödeme, iade → asıl fatura, Mahsup Et, kart tahsilatı); **gösterilen** = faturanın Mevcut Borç kartlarınca TUTULMAYAN açığı (S255 = A).

## 1. Kurallar (karar metninden — AYNEN okunur, yeni kural YOK)
- S-T4-1-K = A: bağın kilit sınırı bağın TARİHİ + GÜNCEL kilit (yazım anı değil). Karşılıksız çek (S11 / S18 / S19) yazım anında.
- S-T4-1-K-İ = A: kilit İLERİ alınınca ölçüm bağın tarihinden önceki SON kilit gününde.
- SK-65 = A: kilit GERİ alınıp ya da KALDIRILIP yeniden ileri konunca geri alınmış / kaldırılmış kilidin günü bağın sınırında SAYILMAZ (31.12 → 30.06 → 10.01 → 408,00 / 1.117,40).
- 2B-S2 / 28 = A + S-T4-1 = A: kilitli dönemde bağsız ödemeyle kapanmış kalem kilitten sonraki bağla yeniden açılmaz; bağ bağsız ödeme gibi dağılır.
- S255 = A: faturaya bağlı ödeme önce faturanın GÖSTERİLEN açığını kapatır; fazlası tek kuyrukta vadesi en önce gelen açık borca.
- S-KSEML-1 = A: Mahsup Et adımın anındaki açığı aşamaz (bu tur değiştirmez).

## 2. Kilit zinciri (SK-65 = A'nın program yolu — iş 2)
Denetim izinin sırasıyla (her `ledger.period.locked` / `unlocked`): **kaldırma** → Z = []; **yeni gün v** → Z'nin sonundan v'ye EŞİT ya da BÜYÜK günler çıkarılır, v eklenir
(ileri alma: eklenir; geri alma: geri alınan günler düşer; aynı gün: değişmez). Güncel kilit (ayarın kendisi — iz kaybında da) Z'nin sonu değilse aynı kuralla son adım sayılır.
L_b = max { d ∈ Z : d < bağın tarihi }; yoksa kural yok (bağ önceliği). Tek kilitte ve yalnız ileri alınan kilitte tur 2 ile BAYT BAYT aynı (Z = izdeki bütün günler).
Kâhinin zinciri (Y34-6 (a)) geri almada Z'yi [v]'ye indiriyor; ben yalnız geri alınan günleri düşürüyorum (v'nin ALTINDAKİ, hiç geri alınmamış eski günler kalır). İki okuma yalnız
"zincirde geri alma hedefinden ÖNCE bir kilit günü varken" ayrışır (ör. 31.03 → 31.12 → 30.06, bağ 15.05) — kararlar bu sırayı söylemiyor → rapor KULLANICIYA SORULMALI (uç durum);
program bugünkü (tur 2) davranışı korur (31.03 sayılır).

## 3. NASIL BOZULUR (testler buradan)
### Kilidin değiştiği her sıra × okuma yeri
Okuma yerleri: (O1) cari kartı Gecikmiş Borç / hareket Kalan'ı, (O2) Cari Listesi, (O3) fatura kartı açığı (kendi / gösterilen / kartta), (O4) Faturalar listesi / Açık Faturalar,
(O5) TAKVİM (`/api/workspace/dues` — zil, Tahsilat Takvimi şeridi), (O6) Anlık Durum › Vade Takip + Nakit Akış Projeksiyonu, (O7) Anlık Durum kartları (önbellekli özet),
(O8) cari ekstresi (hareketler — kilitten etkilenmez, bakiye), (O9) devir ön denetimi / ön izlemesi (plan okuyucu — kendi veri sürümü kilidi içeriyor; bu tur dokunmaz).
| # | Sıra | Beklenen (karar) | Bozulma riski | Test |
|---|---|---|---|---|
| z-1 | 31.12 → 10.01 (İLERİ) | L_b(06.01) = 31.12 → 280,00 / 1.245,40 | — | kalıcı (k2) |
| z-2 | 31.12 → 10.01 → 30.06 (GERİ) | Z = [30.06] → 408,00 / 1.117,40 | O5 / O7 önbelleği eski kilidi gösterir (G1) | kalıcı (k3) |
| z-3 | 31.12 → 10.01 → 30.06 → 10.01 (SK-65) | Z = [30.06, 10.01] → L_b = 30.06 → 408,00 / 1.117,40 | 31.12 sayılır → 280 (tur 2) | kalıcı (k4) |
| z-4 | … → kaldır | Z = [] → 408,00 / 1.117,40 | O5 eski | kalıcı (k5) |
| z-5 | 31.12 → kaldır → 10.01 (SK-65 kaldırma kolu) | Z = [10.01] → L_b yok → 408,00 / 1.117,40 | 31.12 sayılır | kalıcı |
| z-6 | 31.12 → kaldır → 31.12 (yeniden koy) | Z = [31.12] → 280,00 / 1.245,40 (tur 2 (5) AYNEN) | — | kalıcı (tur 2 testi + yeni) |
| z-7 | 31.12 → 30.09 → 30.06 (iki kez geri al) | Z = [30.06] → 408 | — | kalıcı |
| z-8 | 31.12 → 31.12 (aynı gün) | Z değişmez → 280 | aynı gün geri alma sayılır | kalıcı |
| z-9 | iz yok, ayar var (eski veri — r-11) | Z = [ayar] | iz kaybında zincir boş → kural yok | kalıcı (saf işlev) |
| z-10 | zincirde geri alma hedefinden önce gün (31.03 → 31.12 → 30.06; bağ 15.05) | tur 2 AYNEN (31.03 sayılır) — KULLANICIYA SORULMALI | kâhinle ayrışma | saf işlev testi (bugünkü davranış) |
| z-11 | her değişimden sonra O1–O7 aynı sayıyı verir | takvim = fatura kartı = Vade Takip = cari kartı | önbellek anahtarında kilit yok | kalıcı (her adımda bütün okumalar) |

### G1 — takvim eski kilidin değerini gösteriyor (iş 1 / 3)
- t-1 Takvim önbellek anahtarı (fatura parmak izi + cari vade parmak izi) kilit değişince DEĞİŞMİYOR → eski sonuç. Aynı anahtarı Anlık Durum kart özeti de kullanıyor (O7).
- t-2 Kilidi değiştiren yol denetim izi yazmazsa (şirket sıfırlama izli; eski veri / elle) ayar değeri anahtara girmeli.
- t-3 Hız: anahtara eklenen okuma tek satır (iz sayısı + ayar) — öğe başına okuma yok (ders 47).
### G2 — Mahsup Et kabul → geriye tarihli bağsız → kilit (MHA / MHF3)
- m-1 Kilitten sonra tarihli Mahsup Et (kilitten ÖNCE yazılmış; S-T4-1-K = A ile artık kural) hedefi (MHF1) kilit anında bağsız kapanmış → Mahsup Et satış tarafında 0 alır.
- m-2 Kesilen kısım: program İKİ belgeyi birlikte kırpar (alış faturası da açık kalır); bağsız dağılmaz. Kâhin: alış tarafı kapanır, satış tarafının kesilen kısmı bağsız gibi en eski
  açık alacağa (MHF3). NET görünüm (gecikmiş, takvim, Vade Takip) iki okumada AYNI; ayrışma yalnız fatura durumunda (Açık Faturalar / fatura kartı / liste).
- m-3 Kararlar Mahsup Et'in kesilen kısmının KARŞI belgeye etkisini söylemiyor (karar (5): karşı yönlü iki fatura birbirini yalnız Mahsup Et ile kapatır ↔ 28 = A "bağ bağsız ödeme gibi
  dağılır") → ders 43: KODLANMAZ, KULLANICIYA SORULMALI (iş 1 tablosu).
### G3 — S255 yolu + kilit (SKF / KSK / SKF2)
- s-1 Bağın kilit sınırı faturanın TAMAMINDAN ölçülüyor (tutar − bağsız kapanan); kartın tuttuğu kısım (S255) sınırdan düşülmüyor → kilitli dönemde bağsız tahsilatla kapanmış
  GÖSTERİLEN açık kilitten sonraki bağla yeniden açılıyor (bağsız tahsilat karta kayıyor) — 28 = A'ya aykırı.
- s-2 Düzeltme yalnız sınırlı geçişte, yalnız sıra 3 bağında (kartın tuttuğu kısım `held` zaten aynı yerde hesaplanıyor) — kilitsiz veride ve kartsız faturada sonuç AYNEN.
- s-3 Komşular: S255 kilitsiz (izt4-s255), S234 (kart + iade), kart tahsilatı / kart havuzu kilit yolu (tyk-kilit-taksitli), devir gerçek veri.
### Genel
- g-1 Bakiye hiçbir düzeltmede değişmez (kalemler toplamı = cari bakiyesi).
- g-2 v2.5.0 sınıf karşılaştırması: fark yalnız beklenen farklar dosyasındaki sınıflarda.
- g-3 Devir: devirli = devirsiz (gerçek veri 3 tohum × 2 TZ).
- g-4 İki TZ (UTC, Europe/Istanbul) — sahte saat.
