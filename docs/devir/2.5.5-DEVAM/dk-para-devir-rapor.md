YÜKSEK / ORTA bulgu VAR (taslak — sürüyor)

## Bulgu 1 — YÜKSEK (D3) — Devri Yenile hiç açılmıyor
Devirden önce yazılmış, yeni yılda iptal edilmiş Ocak iadesinin iptali devir öncesi kopyada stoku ya da kasayı eksiye düşürüyorsa oturum AÇILMAZ: 500 'yenile:beklenmeyen', günlükte iz yok, her denemede aynı. Eski kod: 200, oturum açık.
Betik /root/destek-ortam/dk-para-devir/b1.mjs (STOK ve KASA). Neden: server/app.mjs:607 `force: { negative: true }` — stok (`force.stock`) ve kasa (`force.cash`) onayı verilmiyor (server/routes/invoices.mjs reverseEffects).

## Bulgu 2 — YÜKSEK (D2, S-KD3-3) — Boş Devri Yenile karşılıksız çekli carinin borç sırasını bozuyor
b4.mjs P30B: ikiz ve devirli 'Gecikmiş 300 · kart 0,300'; hiçbir düzeltme yapılmadan Yenile → 'Gecikmiş 0 · kart 300,300'. P30: 0,300 → 300,300.
Kuşkulanılan kök neden: obligation-input.mjs withDevirLocks devir.years[].at'i kullanıyor; Yenile bu anı Yenile gününe taşıyor (çek 12.01'de karşılıksız, kilit 20.02'de konmuş sayılıyor).

## Bulgu 3 — ORTA (D7) — Vadesi sonradan değişen taksitte Yenile iade kaydını yanlış yazıyor
b4.mjs Z2C: 15.03.2027'de ikiz ve devirli Gecikmiş 100; boş Yenile'den sonra 0 (kart 0,100,0 → 0,0,100). renew.mjs rewriteReturnItems bugünkü plan_items ile kuruyor.

## Bulgu 4 — ORTA (D3, D6) — İptal edilmiş iadesi olan taksitli faturanın kartına dokunan düzeltme 'hem oturumda hem yeni yılda değişti' diye duruyor
b3.mjs S1 (kart notu) eski kod done, yeni kod durur; S1b (Aralık faturasının iptali) de durur. Cümle doğru değil: yeni yılda karta dokunulmadı.

## Bulgu 5 — ORTA (D8) — Devirli taksitli faturaya yeni yılda iade girilince kart penceresinin tahsilat düğmesi yanlış taksitte
b9.mjs FAT (3 × 200; Aralık'ta 3. taksite 200; 12.01'de 100 iade). Pencere: 1. taksit kalan 100, düğmesi YOK; 3. taksit 'Ödendi', düğmesi VAR; öneri 10.02 (ikizde 10.01). 1. taksite 100 → 409 '1. taksit ödendi (kalan 0,00 TL)'; 3. taksite 100 → 200. Ekran: /root/destek-ortam/dk-para-devir/ekran-yeni/devirli-masa-FAT-plans.png
Neden: routes/plans.mjs withHeld, withPast'in üstüne kendi (geçmişsiz) hesabını yazıyor; assertRoom own.ledger yolu da geçmişi okumuyor.
