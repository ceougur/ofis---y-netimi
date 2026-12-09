# D4a TUR 14 — tasarım notu (kod yazmadan önce; adım adım güncellenir)

Taban: t252-d4a14-taban (5f07e01df). Yedek dalı: claude/ajan-252-d4a14.

## (a) X — K'de bankaya geçmemiş POS satışı (S-D4A11-2 = A): okumaların kodla denetimi + S1 okuyucu listesi

Kodla doğrulanan okumalar:
- Durdurma bugün iki yerde: preflight.mjs ~413–417 (`posPending` → `devirTakasIletisi("pos-bekleyen", …)`) ve routes/devir.mjs ~780 (takas reddi; D4c TUR 4'ün dosyası — YAZILMAZ).
- apply.mjs pruneNewYear (~375–416): K'de bekleyen kalemi olan pos_sales / pos_items yeni yılda KALIR; satışın modül satırı (payments / account_entries /
  plan_entries / stock_moves, method card, fin_ref POS) da kalır (S1).
- pos.mjs ~1369–1440 bütünlük: `pos:terminal` bekleyen brütü money.refTotal (bank_lines role pos/ref dahil) ile karşılaştırır; `pos:source` satışın aynı tutar + tarihli
  ETKİN modül satırını ister (POS_ROW_SQL). repair.mjs ~160–195 satırsız satışı iptal eder, tarihi farklı satırı 'onarım' sayar.
- Defter: routes/ledger.mjs ~150 devir_run'lı account_entries'i açılış (isOpening, devir=1) yapar; general-ledger.mjs ~520 cari başına tek "Devir Açılışı (Net)" (120/519)
  satırına toplar. İşaretsiz kalan modül satırı 30.12'de B 108.T / A 120 üretir.

S1 OKUYUCU LİSTESİ (kalan modül satırını okuyanlar): cari kartı / bakiye (account-lines, account-collections), borç sırası (obligation-input → devir_role'lü satır ödeme rolü),
Tahsilat raporları (case-collections), POS bütünlüğü (pos.mjs pos:source / pos:terminal), Mutabakat (integrity.mjs), onarım (repair.mjs), Ana Defter / mizan (routes/ledger.mjs
+ general-ledger.mjs), Banka alt mizanı (bank/accounts.mjs subTrialData), Nakit Akışı / genel bakış (bank/money-lines.mjs, overview — D4c'nin).

BULGU (BAŞ MİMAR KARARI GEREKİYOR adayı): sınır içinde yeni yıl defterine B 108.T BRÜT / A 519 açılışını, kalan modül satırı 120'ye de değmeden üretmenin yolu yok:
- satır işaretsiz kalırsa 30.12'de B 108.T / A 120 → 120 iki kez (cari net açılışında da var);
- satır devir_run ile işaretlenirse devirNet'e (120/519) katılır → 108.T hiç açılmaz;
- 108 açılışı banka fişiyle yazılırsa (bank.voucher) 108 yalnız 'pos' rolüyle (para rolü) izinli → pos:terminal refTotal ikiye katlanır (kalan satır + fiş);
- ayna satır hilesi yalnız account_entries'te çalışır, plan_entries (devir kartının ≤K maddeleri bastırılır), payments ve stock_moves (600 hasılat) ayrı ayrı bozulur.
Asgari yama defter okuyucusunda (routes/ledger.mjs rows(): devir_role='pos' modül satırını K+1'de B 108.T / A 519 diye okumak) — routes/ledger.mjs D4c TUR 4'ün dosyası,
general-ledger.mjs YAZILMAZ. Bu yüzden 'pos-bekleyen' durdurması yama girene kadar AYNEN kalır (kaldırılırsa devir teknik "Devir Denetimi Tutmadı" ile düşer — kullanıcıya
anlamsız). Öneri yaması + öneri testi kanıt klasöründe (docs/kanit/2026-12-05/d4a14-x-oneri/). [SÜRDÜRME DÜZELTMESİ 05.12: o klasör YOK — ilk ajan yazmadan kesildi; asgari yama metni raporun §4'ünde (DENENMEDİ), durdurmasız deney kopyasının çıktısı docs/kanit/2026-12-05/d4a14-x/x-durdurmasiz-pos-temel-UTC.txt.]

## (b) BM-K4B4-DEVIR — kök neden (sonda koşuldu)

Sonda (docs/kanit/2026-12-05/kilit4b4-devirli-sonda.mjs.txt) üç veriyle: iadesiz → devir done; iade 20.12 (≤K) → done; iade 03.01.2027 (K'den sonra, devirden önce yazılmış) →
devir DURUR. Duran denetim: yeni yıl dosyasının Mutabakat Testi 'invoice:plan' (Fatura ↔ taksit kartı bağı) = 1.
Kök neden: K'den sonra bağlı iade yazılınca asıl fatura açık kalem anahtarı olur (openKeys); plan.mjs bağ eşlemesi bütün bağları — taksit kartının fatura bağını
(plans.invoice_id) da — `devir-<yıl>-kalem-inv:<F>` kalemine yöneltir. Kalem bir cari satırıdır, fatura değildir → integrity.mjs ~866 kartın fatura kimliğini düzenlenmiş
faturalarda bulamaz → devir 'Denetim Tutmadı'. İadesiz / ≤K iadede aynı bağ zaten arşiv başvurusu ('' + archive_refs) olarak yazılıyordu.
Düzeltme (plan.mjs, bağ eşlemesi): `link.table === "plans"` bağı her durumda arşiv başvurusu olur; öbür tabloların bağları aynen kaleme. Kalemin işlevi yoktu: yeni yılda
iade ↔ kart yolu asıl faturanın plan_id'sini okur (routes/invoices.mjs ~2279 / ~2567) ve asıl fatura yeni yılda yok.
Sınır notu: plan.mjs görev metninin YAZAR listesinde adıyla yok; X.6 (TUR 8 devir tabanı) ve madde 2'nin 'iade ↔ kart bağı' kapsamı onu içerir — rapor bunu yazar.
Sonda sonrası (UTC): devir done; devirsiz SON = devirli SON: kart 600 [01.02:300, 01.04:300], bakiye 150.

## (c) Açık iade alacağı (devirli) — iki TZ'de yeniden üretim

Taban kodda (UTC; Europe/Istanbul ayrıca koşulur): Peşin alış 06.12 (240, nakit), alıştan iade 16.12 (120, açık), KDV mahsubu, devir.
- Devirsiz Açık Faturalar: `16.12.2026 | … | Alacak (Alıştan İade) | 120,00 | 120,00 | 1–30 Gün`, Açık Alacak 120.
- Devirli Açık Faturalar: [] ve Açık Alacak 0.
- Devirsiz Alacak Yaşlandırma: 120 Vadesi Gelmemiş; devirli: 120 1–30 gün gecikmiş.
- Cari kartı toplamları ve genel bakış alacağı ikisinde AYNI.
Kök neden: iade belgesi kalemi (alacak tarafı, vadesiz: item.due false) plan.mjs accountRows'ta rol 'odeme' alır → devir_role='odeme', vade 16.12 → borç sırası onu ödeme rolü sayar
(vade geçince gecikmiş); open-items yalnız sıradan pozitif durumu olan kalemi verir ve kind 'debt' kalemi satış diye etiketler.
Sınır içi çözüm adayı: open-items.mjs + receivable-aging.mjs gösterimde `kalem-inv:` + devir_role 'odeme' + borç yönlü kalemi Alıştan İade (purchase_return) olarak okur;
sıra anlamı (obligation-input) DEĞİŞMEZ. Fatura Tutarı 240 yeni yıl dosyasında okunamaz (asıl toplam arşivde) → BİLİNEN SINIR adayı (gerekçe cümlesiyle).

## (d) G1 — v2.4.9 → v2.5.1 gerçek kod verisi

Alt sınıf: Kayıt Tarihi de yükleme günü de 2.4.9 kilidinin İÇİNDE. Beklenen: 30.06 Cari Mizanı 2.400 / 0 / 2.400 = 120, ekstrede açılış satırı yok. Dört sınıf: (a), (b), ikisi içeride,
kilitsiz. Eski kural yardımcısı ledger-opening / general-ledger'dan tek kaynak (değiştirilmez).

## (e) NASIL BOZULUR

1. K'den sonra iade + taksitli fatura (madde 2) — iade önce / kart düzenleme önce sırası; iki şirket; aynı adlı iki cari.
2. İade ≤K ama devir sonrası kart düzenleme (bağ arşiv başvurusu kalmalı).
3. Kısmi iade (1 adet) ve tam iade (3 adet) — kart kalanı sıfıra iner mi.
4. Devri Geri Al → yeniden devir (bağ çift yazılmamalı).
5. v2.5.1'in gerçek koduyla üretilmiş dosyada aynı sıra (BM-K4A-2).
6. Açık iade alacağında satıştan iade (yön tersi) ve alıştan iade; iki şirket.
7. POS (X): banka POS'u ve ödeme kuruluşu; taksitli POS; K günü satış + K+1 valör; iki TZ.
8. Gün dönümü: devir 23:30 İstanbul (UTC 20:30) — iki TZ koşusu.

## (f) DERS 59 tablosu (hangi yanlış kod testi geçerdi?)

| Kabul | Ayırt edici veri | Yanlış yol → beklenen fark |
|---|---|---|
| Madde 2 kart 600 / bakiye 150 | iade 03.01 (K+3), 1 adet × 300; 04.01 tahsilat düzenlemesi | bağ kaleme gider → devir durur; iade bağı da arşive gider → iade karttan düşmez (kart 900) |
| Madde 3 Kalan 120 / Açık Alacak 120 | peşin 240 (tam ödendi) + 120 iade | sıra satırını satış sayan kod → tür 'Satış'; gecikmiş sayan → 1–30 gün dilimi (devirsizde Vadesi Gelmemiş) |
| Madde 4 Cari Mizanı 120 | Kayıt Tarihi ve yükleme günü kilit içinde, iki farklı ay | yalnız Kayıt Tarihi'ne bakan → açılış satırı; yalnız yükleme gününe bakan → 2.400 başka ayda |
