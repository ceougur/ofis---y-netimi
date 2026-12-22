# P1e girdisi (ana oturum üretti; metinler AYNEN)

## 1. P1 ailesi kapısının sonucu (docs/devir/2.5.3-IS-LISTESI.md AYNEN)

- BM-253-P1-KAPI-TAM (09:37 UTC 18.12.2026): P1 ailesi tam npm test UTC (t253-p1d-b, 71360f6f6; kanıt yedek-ana/d3/p1-kapi/kanit p1-kapi-tam-UTC.json): 8.100 test, 8.086 geçti, 7 başarısız + 7 iptal (6 dosya) → KAPI GEÇMEDİ. Ayırma (aynı 6 dosya UTC, dört ağaç; yedi-ozet.txt): t253-p1b-taban (P1'siz) 60/60; t253-p1b-taban2 (P1) 56/60 (yalnız kapı planı); t253-p1c-taban (P1b2) 46/60; p1d 46/60 (P1c / P1d yeni kırmızı getirmedi). KÖK (yeniden üretildi):
  (1) P1 KAYNAKLI — banka-210-kapi-plan 4 alt test: her yazım yolunda (cari havale tahsilatı, Bu Hesaba Ata, masraf, Bankaya Tahsile Ver) yeni sorgu 'SELECT DISTINCT i.plan_id … JOIN invoices r ON r.original_id = i.id WHERE … r.kind = sale_return … r.payment_json LIKE %lock…' süzgeç yolunda büyük tabloyu tarıyor (idx_invoices_status ile tüm iade kümesi) → ders 47 / hız bütçesi; P1'in kendi yeniden koşusu (BM-253-P1-YK) tam testi içermiyordu (ders 41 burada yakaladı).
  (2) P1b2 KAYNAKLI — PARA TUTARLILIĞI: motor değişmezi bozuk (banka-210-gg2-hiz, banka-210-hiz-esdegerlik tohum 21 işlem 150 banka-transfer-ters): taksitli fatura FIS2026000000005 açık 0 (geri ödenen 154,40) ama taksit kartı kalanı 870,23 (model 154,40); ayrıca birlesik-tur2-yaris-250 (kapalı karta tahsilat 409), iade-kapama-k1 N15 (iade açıkları 1.000 / 700), izt-izleyen-tur-250 P2o (kendi kartı: beklenen 300, gelen 0) → YÜKSEK (para / kart ↔ fatura bağı).
  SONUÇ: P1 ailesi çalışma dalına GİRMEZ; limit arasından sonra TEK düzeltme turu (P1e: (1) + (2); taban t253-p1d-b + KB-1f; kabulde bu 6 dosya + P1 / P1b2 / P1c / P1d testleri iki TZ + tam npm test bir kez) → dar kontrol → kapının kalanı. Komşu IST / şema e2e / kâhin defter koşulmadı (kapı geçmediği için; P1e'den sonra).

## 2. Kırmızıların ham çıktısı (UTC, p1d ağacı = t253-p1d-b; docs/devir/2.5.3-DEVAM/p1e-kirmizi-ham.txt; yalnız 'not ok' blokları, iptal edilen alt testler hariç)

```
# tests 60
# pass 46
# fail 7
# cancelled 7
```

```
not ok 1 - GG2 — Alt Hesap Mizanı ve Genel Bakış tek kaynaktan (Ana Defter kurulmadan) = eski yol
  ---
  duration_ms: 5277.441444
  type: 'suite'
  location: '/root/destek-ortam/ana-yk/p1d/test/banka-210-gg2-hiz.test.mjs:47:1'
  failureType: 'hookFailed'
  error: |-
    motor tutarlı
    + actual - expected
    
    + [
    +   {
    +     at: 'işlem 150 (banka-transfer-ters, 2026-08-21)',
    +     problems: [
    +       '  fatura FIS2026000000005 2026-07-28: ödenecek undefined açık 0 ödenen 870.23 · kapatanlar 2026-06-19:217.55:auto:Tahsilat | 2026-06-19:217.55:auto:Tahsilat | 2026-06-19:217.55:auto:Tahsilat | 2026-06-19:217.58:auto:Tahsilat',
    +       'Taksit kartı Müşteri 1 T9 (plan-7470e855-e657-4059-986c-0d46f3559f1b, fatura invoice-b913b428-baed-4e79-b403-71f74df8578e, durum active): program 870.23/0 · model 154,40/0,00 · taksitler [2026-08-15:217.55/217.55 2026-09-15:217.55/217.55 2026-10-15:217.55/217.55 2026-11-15:217.58/217.58] · tahsilatlar []',
    +       'Taksitli fatura FIS2026000000005: açık 0 (geri ödenen 154,40) ≠ kartın kalanı 870,23 · kapatanlar 2026-06-19:217.55:Tahsilat | 2026-06-19:217.55:Tahsilat | 2026-06-19:217.55:Tahsilat | 2026-06-19:217.58:Tahsilat'
    +     ]
    +   }
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0:
      at: 'işlem 150 (banka-transfer-ters, 2026-08-21)'
      problems:
        0: '  fatura FIS2026000000005 2026-07-28: ödenecek undefined açık 0 ödenen 870.23 · kapatanlar 2026-06-19:217.55:auto:Tahsilat | 2026-06-19:217.55:auto:Tahsilat | 2026-06-19:217.55:auto:Tahsilat | 2026-06-19:217.58:auto:Tahsilat'
        1: 'Taksit kartı Müşteri 1 T9 (plan-7470e855-e657-4059-986c-0d46f3559f1b, fatura invoice-b913b428-baed-4e79-b403-71f74df8578e, durum active): program 870.23/0 · model 154,40/0,00 · taksitler [2026-08-15:217.55/217.55 2026-09-15:217.55/217.55 2026-10-15:217.55/217.55 2026-11-15:217.58/217.58] · tahsilatlar []'
        2: 'Taksitli fatura FIS2026000000005: açık 0 (geri ödenen 154,40) ≠ kartın kalanı 870,23 · kapatanlar 2026-06-19:217.55:Tahsilat | 2026-06-19:217.55:Tahsilat | 2026-06-19:217.55:Tahsilat | 2026-06-19:217.58:Tahsilat'
  operator: 'deepStrictEqual'
  stack: |-
    SuiteContext.<anonymous> (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-gg2-hiz.test.mjs:52:12)
    process.processTicksAndRejections (node:internal/process/task_queues:103:5)
    async TestHook.run (node:internal/test_runner/test:1054:7)
    async Suite.runHook (node:internal/test_runner/test:965:9)
    async Suite.run (node:internal/test_runner/test:1436:7)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
```

```
not ok 6 - hız düzeltmesi eşdeğerliği — tohum 21 (300 motor işlemi + elle banka işlemleri)
  ---
  duration_ms: 2640.945966
  type: 'suite'
  location: '/root/destek-ortam/ana-yk/p1d/test/banka-210-hiz-esdegerlik.test.mjs:401:3'
  failureType: 'hookFailed'
  error: |-
    motor (tohum 21) tutarlı
    + actual - expected
    
    + [
    +   {
    +     at: 'işlem 100 (tarih-hatasi, 2026-07-20)',
    +     problems: [
    +       '  fatura FIS2026000000003 2026-06-23: ödenecek undefined açık 0 ödenen 2595.42 · kapatanlar 2026-06-23:804.7:linked:Tahsilat | 2026-06-23:613.9:linked:Tahsilat | 2026-06-23:80.23:linked:Çek / Senet | 2026-06-23:312.46:linked:Çek / Senet | 2026-06-16:392.06:auto:Tahsilat | 2026-06-16:392.07:auto:Tahsilat',
    +       'Taksit kartı Aynı Ad Müşteri T21 (plan-61297ae2-a115-4042-9e0c-9c666dd16e5a, fatura invoice-94594bc3-00dc-4efa-b172-fa2d1c6e48b8, durum closed): program 784.13/0 · model 109,72/0,00 · taksitler [2026-06-24:392.06/392.06 2026-07-24:392.07/392.07] · tahsilatlar []'
    +     ]
    +   }
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0:
      at: 'işlem 100 (tarih-hatasi, 2026-07-20)'
      problems:
        0: '  fatura FIS2026000000003 2026-06-23: ödenecek undefined açık 0 ödenen 2595.42 · kapatanlar 2026-06-23:804.7:linked:Tahsilat | 2026-06-23:613.9:linked:Tahsilat | 2026-06-23:80.23:linked:Çek / Senet | 2026-06-23:312.46:linked:Çek / Senet | 2026-06-16:392.06:auto:Tahsilat | 2026-06-16:392.07:auto:Tahsilat'
        1: 'Taksit kartı Aynı Ad Müşteri T21 (plan-61297ae2-a115-4042-9e0c-9c666dd16e5a, fatura invoice-94594bc3-00dc-4efa-b172-fa2d1c6e48b8, durum closed): program 784.13/0 · model 109,72/0,00 · taksitler [2026-06-24:392.06/392.06 2026-07-24:392.07/392.07] · tahsilatlar []'
  operator: 'deepStrictEqual'
  stack: |-
    fill (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-hiz-esdegerlik.test.mjs:114:10)
    process.processTicksAndRejections (node:internal/process/task_queues:103:5)
    async seed (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-hiz-esdegerlik.test.mjs:104:12)
    async SuiteContext.<anonymous> (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-hiz-esdegerlik.test.mjs:404:14)
    async TestHook.run (node:internal/test_runner/test:1054:7)
    async Suite.runHook (node:internal/test_runner/test:965:9)
    async Suite.run (node:internal/test_runner/test:1436:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
```

```
    not ok 1 - günlük işlerin hiçbirinde büyük tablo baştan sona dolaşılmaz
      ---
      duration_ms: 55.281066
      type: 'test'
      location: '/root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:167:3'
      failureType: 'testCodeFailure'
      error: |-
        cari havale tahsilatı: süzgeç yolunda tam tarama
        + actual - expected
        
        + [
        +   {
        +     scans: [
        +       'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        +     ],
        +     sql: `SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lock`
        +   },
        +   {
        +     scans: [
        +       'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        +     ],
        +     sql: "SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued"
        +   }
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0:
          sql: `SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lock`
          scans:
            0: 'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        1:
          sql: "SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued"
          scans:
            0: 'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
      operator: 'deepStrictEqual'
      stack: |-
        check (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:161:12)
```

```
    not ok 2 - banka hesabı yazımları da süzgeç yolunda ve büyük tablo dolaşılmadan
      ---
      duration_ms: 99.175916
      type: 'test'
      location: '/root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:201:3'
      failureType: 'testCodeFailure'
      error: |-
        Bu Hesaba Ata: süzgeç yolunda tam tarama
        + actual - expected
        
        + [
        +   {
        +     scans: [
        +       'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        +     ],
        +     sql: `SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lock`
        +   },
        +   {
        +     scans: [
        +       'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        +     ],
        +     sql: "SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued"
        +   }
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0:
          sql: `SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lock`
          scans:
            0: 'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        1:
          sql: "SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued"
          scans:
            0: 'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
      operator: 'deepStrictEqual'
      stack: |-
        check (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:161:12)
```

```
    not ok 3 - Banka Fişi yazımları da süzgeç yolunda ve büyük tablo dolaşılmadan
      ---
      duration_ms: 119.719304
      type: 'test'
      location: '/root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:232:3'
      failureType: 'testCodeFailure'
      error: |-
        masraf (KDV: fatura + havale): süzgeç yolunda tam tarama
        + actual - expected
        
        + [
        +   {
        +     scans: [
        +       'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        +     ],
        +     sql: `SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lock`
        +   },
        +   {
        +     scans: [
        +       'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        +     ],
        +     sql: "SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued"
        +   }
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0:
          sql: `SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lock`
          scans:
            0: 'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        1:
          sql: "SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued"
          scans:
            0: 'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
      operator: 'deepStrictEqual'
      stack: |-
        check (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:161:12)
```

```
    not ok 4 - Bankaya Tahsile Ver yazımları da süzgeç yolunda ve büyük tablo dolaşılmadan
      ---
      duration_ms: 52.757028
      type: 'test'
      location: '/root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:262:3'
      failureType: 'testCodeFailure'
      error: |-
        Bankaya Tahsile Ver: süzgeç yolunda tam tarama
        + actual - expected
        
        + [
        +   {
        +     scans: [
        +       'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        +     ],
        +     sql: `SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lock`
        +   },
        +   {
        +     scans: [
        +       'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        +     ],
        +     sql: "SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued"
        +   }
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0:
          sql: `SELECT DISTINCT i.plan_id AS planId FROM invoices i JOIN invoices r ON r.original_id = i.id WHERE i.status = 'issued' AND i.plan_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued' AND r.payment_json LIKE '%"lock`
          scans:
            0: 'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
        1:
          sql: "SELECT DISTINCT a.archive_id AS a FROM archive_refs a JOIN invoices r ON r.id = a.src_id WHERE a.src_table = 'invoices' AND a.field = 'original_id' AND a.archive_id <> '' AND r.kind = 'sale_return' AND r.status = 'issued"
          scans:
            0: 'SEARCH r USING INDEX idx_invoices_status (status=? AND kind=?)'
      operator: 'deepStrictEqual'
      stack: |-
        check (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:161:12)
```

```
not ok 8 - kapı süzgeci — sorgu planı veriyle büyümez (EXPLAIN QUERY PLAN)
  ---
  duration_ms: 889.440245
  type: 'suite'
  location: '/root/destek-ortam/ana-yk/p1d/test/banka-210-kapi-plan.test.mjs:138:1'
  failureType: 'subtestsFailed'
  error: '4 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
```

```
    not ok 2 - taksit: kart 08.10'da kapatıldı, tahsilatı 10.10 tarihli; düzeltme yoldayken dönem 09.10'a kadar kilitlenir → kartın kapanışı kilitli: 409, tutar değişmez
      ---
      duration_ms: 78.075535
      type: 'test'
      location: '/root/destek-ortam/ana-yk/p1d/test/birlesik-tur2-yaris-250.test.mjs:249:3'
      failureType: 'testCodeFailure'
      error: |-
        kapalı kartta tahsilat: 409 {"ok":false,"error":"Bu taksit kartı kapatıldı (Kartı Kapat); kapalı karta tahsilat girilmez, yeni tahsilat yazılmaz. Parayı cari kartından (taksit kartı seçmeden) tahsilat olarak yazın ya da kartı önce Yeniden Aç ile açın.","code":"plan-closed","planId":"plan-7ddad186-7a77-4964-b4e0-bce0d27d4465","amount":100}
        
        409 !== 200
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 200
      actual: 409
      operator: 'strictEqual'
      stack: |-
        must (file:///root/destek-ortam/ana-yk/p1d/test/banka-210-ortak.mjs:30:10)
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async TestContext.<anonymous> (file:///root/destek-ortam/ana-yk/p1d/test/birlesik-tur2-yaris-250.test.mjs:258:20)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
```

```
not ok 10 - 2.5.0 BİRLEŞİK TUR 2 (b) — gövde yoldayken dönem kilitlenir / kartın kapanış günü kilitli döneme girer
  ---
  duration_ms: 3120.281335
  type: 'suite'
  location: '/root/destek-ortam/ana-yk/p1d/test/birlesik-tur2-yaris-250.test.mjs:225:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
```

```
    not ok 15 - N15: sıra — taksitli 3.000 (2.000 peşin) → R1 1.000 açık → karttan 1.500 (fazla) → R2 1.000 + 300 geri: iadeler bağlı ödemelerden SONRA mahsup
      ---
      duration_ms: 603.013777
      type: 'test'
      location: '/root/destek-ortam/ana-yk/p1d/test/iade-kapama-k1.test.mjs:302:3'
      failureType: 'testCodeFailure'
      error: |-
        iade açıkları 1.000 ve 700
        + actual - expected
        
          [
        +   0,
        +   0
        -   1000,
        -   700
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 1000
        1: 700
      actual:
        0: 0
        1: 0
      operator: 'deepStrictEqual'
      stack: |-
        file:///root/destek-ortam/ana-yk/p1d/test/iade-kapama-k1.test.mjs:316:12
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async scenario (file:///root/destek-ortam/ana-yk/p1d/test/iade-kapama-k1.test.mjs:120:5)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
```

```
not ok 12 - K1 — iade kapanışı: geri ödenen iade asıl faturayı kapatmaz, artan alacak iade belgesinin açığıdır
  ---
  duration_ms: 11058.534481
  type: 'suite'
  location: '/root/destek-ortam/ana-yk/p1d/test/iade-kapama-k1.test.mjs:126:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
```

```
    not ok 3 - P2o — kendi kartı (taksitli fatura): tahsilat 600 + iade 600 → kart 600 · Tahsil Edilen 600 · Kalan 0 (bekçi)
      ---
      duration_ms: 774.862128
      type: 'test'
      location: '/root/destek-ortam/ana-yk/p1d/test/izt-izleyen-tur-250.test.mjs:106:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        
        0 !== 300
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 300
      actual: 0
      operator: 'strictEqual'
      stack: |-
        file:///root/destek-ortam/ana-yk/p1d/test/izt-izleyen-tur-250.test.mjs:118:14
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async world (file:///root/destek-ortam/ana-yk/p1d/test/izt-izleyen-tur-250.test.mjs:74:12)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
```

```
not ok 13 - İzleyen küçük tur — P-2 (karar (4): fazlası carinin avansı)
  ---
  duration_ms: 3228.920449
  type: 'suite'
  location: '/root/destek-ortam/ana-yk/p1d/test/izt-izleyen-tur-250.test.mjs:80:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
```

## 3. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; AYNEN — senin dayanağın)

## 1. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; docs/devir/2.5.3-IS-LISTESI.md AYNEN — senin dayanağın)

- KS41-1…5 (SORULACAK 06:51 UTC → SORULDU 07:54 UTC turun son iletisinde; ders 43 — para / kapama kuralı: YANITA KADAR ne kâhinde ne kodda kesinleşir, 5 dk yetkisi YOK; KB-1'in tek listesi, tam metin docs/devir/2.5.3-DEVAM/kb1-rapor.md 'KULLANICIYA SORULMALI' AYNEN; kâhin bu alanlarda SUSAR; 'yaygın programlarda nasıl' belgesi okunmadı): KS41-1 kilit varken yazılmış taksitli fatura iadesinin faturanın kilit günündeki açığını aşan kısmı (örnek: F 900, D 200, 300 tahsil, kilit 31.12, 10.01 tam iade → 100 artar): A iade belgesinde açık / B (ÖNERİ) carinin avansı / C uç — bakiye her okumada −100. KS41-2 faturanın tamamını içine alan Mevcut Borç kartı + kilit varken iade 300 + karttan Taksit Tahsilatı 700: A (kâhin bugün) kart 900 / Kalan 600, 700 kabul (bakiye −100) / B (ÖNERİ) kart 900 / Kalan 600, sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi (bakiye 600, 15.03 gecikmiş 300) / C (program, 2.5.1) kart 600'e küçülür, 700 ret / D uç. KS41-3 kilit yokken iadenin küçültmesi kartın açığını aşarsa (F 900, 300 tahsil, D 1.000, tam iade): A (ÖNERİ) ödenmiş taksit kartta kalır (Toplam 300 / Ödenen 300 / Kalan 0) / B (program) kart 0 / C uç — para sayıları her okumada aynı (bakiye 700). KS41-4 (uç) faturanın kendi kartına kalanı aşan tahsilatta 'Fazlasını Avans Yaz': A (ÖNERİ) S118 B kuralı aynen (kalan kadarı kartı kapatır, artanı avans) / B kart eksiye düşer / C uç. KS41-5 (uç) Kartı Kapat / Düzenle görmüş karta Taksit Tahsilatı: A (ÖNERİ) kapalı karta girilemez, düzenlenmiş kartta sınır düzenlenmiş tutar / B ilk tutar / C uç. BAŞ MİMAR YORUMU (KS41-2): KB-1 girdisindeki 1.5 değerlendirmem (C — kart küçülür) kullanıcının S-KLDK-2 = A örneğiyle ('kart ödenen 0 / kalan 600') çelişiyordu; KB-1 bunu yakaladı, kâhini değiştirmedi. B hem S-KLDK-2 = A'nın örneğiyle hem S-UD4932-2 = A'nın K8 cümlesiyle (kilitli hâlde sınır = kartın kendi kalanı) uyumlu → öneri B. ETKİ: P1 bu beş dalı kodlamaz (2.5.2 davranışı kalır); yanıt gelince tek kâhin bakımı + P1b (TOPLU KÂHİN BAKIMI). → YANITLANDI 07:57 UTC (kullanıcı AYNEN: "hepsinde önerin" — her soruda ÖNERİ; D BM-253-SORU-1).

- BM-253-SORU-1 (KULLANICI KARARI 12.12.2026 07:57 UTC; AYNEN: "hepsinde önerin" — 07:54 UTC turun son iletisinde sorulan 18 kural sorusu ÖNERİYLE yanıtlandı; ders 43 soruları, yanıt beklendi): S-MMI-1 = A (iptal tarihinde ters kayıt; ZAMAN 2.5.4), S-MMI-2 = A ('Neden' seçimi, İndirim → 611 + yardım metni), S-MMI-3 = A (Tek Düzen adı), S-MMI-4 = A (Finansman → 780, tanınmayan → 770.90), S-MMI-5 = A (Değersiz Alacak KDV payı kutusu varsayılan işaretsiz), S-MMI-7 = A (uyarı + onay); S-MMI-H1 = A (eski 653 kayıtları DEĞİŞMEZ; sürüm notunda tek cümle + öneri eki: 'Banka → Diğer Gider ile girilmiş eski giderler Komisyon Giderleri (653) hesabında görünebilir; İşlemi Düzelt ile düzeltilmiş eski kayıtların hesabını da mali müşavirinizle kontrol edin'); KS41-1 = B (kilit varken yazılmış taksitli fatura iadesinin, faturanın kilit günündeki açığını aşan kısmı carinin AVANSI), KS41-2 = B (kart 900 / Kalan 600; sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi; bakiye 600, 15.03 gecikmiş 300), KS41-3 = A (kilit yokken küçültme kartın açığını aşarsa ödenmiş taksit kartta kalır: Toplam 300 / Ödenen 300 / Kalan 0), KS41-4 = A (S118 B kuralı aynen: kalan kadarı kartı kapatır, artanı avans), KS41-5 = A (kapalı karta Taksit Tahsilatı girilemez; düzenlenmiş kartta sınır düzenlenmiş tutar); KB2-1 = A (devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si Ocak mahsubuna EKLENMEZ; düzeltme yalnız o ayın mahsubunu Geri Al + yeniden mahsupla — S4 A; devirli ve devirsiz aynı kural), KB2-2 = A (K−2 ve öncesinin mahsuplu ayında düşülmemiş azalış K−1 gibi devri durdurur; adım yolu yazılır), KB2-3 = B (K−1'in mahsuplu ayında mahsuptan sonra Hesaplanan değişimi ya da İndirilecek artışı yalnız bilgi), KB2-4 = A (kalemsiz iadede matrah önce yuvarlanır, KDV = toplam − matrah: 999,99 → 833,33 + 166,66), KB2-5 = A (K'nin Aralık mahsubu yoksa K−1 artığını yalnız Aralık mahsubu düşer — Aralık hareketi yoksa da yapılabilir; devir iletisi 'Aralık mahsubunu yapın' der), KB2-6 = B (GÜNCEL kilit yalnız Kapatılacak Fatura / kart tahsilatı bağında; iade küçültmesi (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B (ii)) yazılış kilidinde; S19 karşılıksız yazım anında — BM35-1'in bu iki kararla çelişen kısmı GERİ ÇEKİLDİ, ders 40). SONUÇLAR (BAŞ MİMAR KARARLARI — sıra / kapsam, yeni kural değil; kullanıcıya turun son iletisinde gösterilir, değiştirebilir): (1) KS41 yanıtları TOPLU KÂHİN BAKIMI kuralıyla TEK cari kâhini bakımında (KB-1b; kodu görmez); çalışan P1'e ek kapsam GÖNDERİLMEZ (ders 46) — P1 2.5.2 davranışını korur, KS41 kodu P1b'de (P1 ana yanıtı + KB-1b birleşimi sonrası). (2) KB2 yanıtları TEK muhasebe kâhini bakımında (KB-2b; kodu görmez): kâhinde SUSAN / kodlanmamış dallar (KB2-2 A, KB2-4 A, KB2-6 B) yazılır; KB2-1 A, KB2-3 B, KB2-5 A kâhinin bugünkü kuralıdır (değişmez, bakım teyit eder). Programın tarafı P2'de: KB2-1 A (program bugün Ocak mahsubuna EKLİYOR — bilinen ayrışma kapanır), KB2-2 A, KB2-5 A (ileti); KB2-4 ve KB2-6'nın programdaki karşılığı KB-2b'nin sürücü karşılaştırmasında görülen farka göre pakete ayrılır (tahminle değil — ders 6). (3) S-MMI-1…5, 7 → 2.5.4 (F-6 = A; S-MMI-1 zamanı da 2.5.4): kod ve kural kitabına işlenmesi 2.5.4'ün muhasebe kâhini bakımıyla (B). (4) S-MMI-H1 = A → 2.5.3 sürüm notu (DEGISIKLIKLER + yayın metni) — A 'Yayın notu' satırı. (5) SIRA: çalışan dk-h1, P1 (2 / 4); d3e tamamlanınca (sürücü ayrımı + commit) P2 ve KB-2b (4 / 4); ilk boşalan yerde KB-1b; P4a (F-4 = A) P2'den sonra (renew çakışması), P3b P2'den sonra, G1 P1'den sonra.

- BM-253-SORU-5 (KULLANICI KARARI 12.12.2026 10:43 UTC; AYNEN: "1A 2A 3A 4A" — ~10:42 UTC turun son iletisinde sorulan KS42-1…4'ün yanıtı; ders 43 sorusu, yanıt beklendi): KS42-1 = A (kapsayan Mevcut Borç kartında kart seçilmeden alınan paranın payı varken Taksit Tahsilatı sınırı GÖRÜNEN Kalan; aşan RET); KS42-2 = A ('Fazlasını Avans Yaz'lı aşanda fazla = tutar − görünen Kalan, avans; iade belgesinde açık 0); KS42-3 = A (Kartı Kapat → Yeniden Aç görmüş kart açık sayılır, normal sınırla KABUL); KS42-4 = A (kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür — Y41-1 (d) AYNEN; kâhin ve kod değişmez). UYGULAMA: KS42-1…3 kâhinde SUS'tan değere çevrilir — tek kâhin bakımı (KB-1c, cari kâhini bakımı 43; TOPLU KÂHİN BAKIMI kuralı) KB-1b birleşiminin üstüne; kod P1b'de (P1 + KB-1b + KB-1c). KS42-4 için iş yok.

- BM-253-SORU-7 (KULLANICI KARARI 12.12.2026 15:54 UTC; AYNEN: "hepsinde önerin" — turun son iletisinde sorulan iki ders 43 sorusunun yanıtı): KS43-1 = A — kilitli iadeli Mevcut Borç kartında 'Fazlasını Avans Yaz' ile görünen Kalan'ı aşan tahsilatta 'Tahsil Edilen' alınan paranın tamamı (örnek 700). KS43-2 = A — avanslı aşan tahsilattan sonra kilit kalkar ya da iade iptal edilirse kayıt yazıldığı andaki bölünmeyle kalır. SONUÇ: kâhinde KB-1d (küçük bakım, tek tur) — yanıtlar KARARLAR'a + susan alt hâller değere; program tarafı P1b'de kâhinle karşılaştırılır (yeni kayıt çıkarsa P1b'ye).

- BM-253-SORU-9 (KULLANICI KARARI 13.12.2026 03:40 UTC; AYNEN: "Öenirini uygula" — turun son iletisinde sorulan KS44-1'in yanıtı; ders 43 sorusu, yanıt beklendi): KS44-1 = A — sınıfı bitmiş, yeniden açık kalan kartta 'Tahsil Edilen' karttan alınan paranın tamamı (k44-01: 700; 1.1 ve S154 B ile aynı gösterim). SONUÇ (BAŞ MİMAR — sıra, yeni kural değil): KB-1d bu alt hâli SUS bırakmıştı ([KS44-1, KP1]) → küçük cari kâhini bakımı KB-1e (yalnız bu SUS → değer; yeni ajan, kodu görmez, high, tek ajan — BM-253-KULLANIM) P1b'den ÖNCE; sonra P1b (kâhin ↔ program).

- BM-253-SORU-4 (KULLANICI KARARI 12.12.2026 09:57 UTC; AYNEN: "B" — ~09:57 UTC turun son iletisinde sorulan S-P1-GOC-1'in yanıtı; ders 43 sorusu, yanıt beklendi): S-P1-GOC-1 = B — P1'in göç 68'deki 'okunamaz' sınıfı (planın dört sınıfından geniş: iade Düzenle görmüş, kart sonradan değişmiş, peşin / çek / ciro dışı ödeme, geri ödemeli iade, okunamayan tahsilat geçmişi, asıl fatura arşivde) OLDUĞU GİBİ kalır: bu iadeler güncelleme anındaki dağıtımda bırakılır + Mutabakat Günlüğü cümlesi; BİLİNEN SINIR (B). SONUÇ: P1 kodu bu konuda değişmez; P1b kapsamına ek iş YOK; kâhine yansıması yok (göç kâhinin dilinde değil). Aynı iletide gösterilen baş mimar kararlarına (BM-253-P1-R (1), (3)–(5), BM-253-D3E, BM-253-H1B-0) itiraz yok.

- S-P1B2-1 (SORULACAK → SORULDU 18.12.2026; ders 43 — uç durum): kilit geri alınıp sonra yeniden ileri alınırsa (31.12 → 30.06 → 30.09) Kapatılacak Fatura / kart bağının günü hangi kilitle ölçülür? A (ÖNERİ; programın bugünkü hâli): son adım geri alma değilse bağın yazıldığı andaki kilit; B: geçmişte herhangi bir geri alma varsa güncel kilit; C: Uç durum böyle kalsın (BİLİNEN SINIR).

- S-P1B2-2 (SORULDU 03:23 UTC 18.12.2026; ders 43 — iki kararın çelişkisi): kilit 31.03 → 31.12 → 30.06'ya geri alındı; tahsilat 15.05'te faturaya (TF2 408,00) bağlı. 2.5.2'de S-K3-2 = A: hiç geri alınmamış 31.03 kilidi sayılır → TF2 açığı 280,00, gecikmiş 280,00. 12.12'de S-K32-TEYIT = A: güncel kilit (30.06) bağın gününü kapsar → 408,00 / 408,00. Bakiye ikisinde aynı. A (ÖNERİ): sonraki karar geçerli — 408,00 (muhasebe kâhini, program ve P2b böyle; cari kâhini bakımı KB-1f); B: 2.5.2 kararı geçerli — 280,00 (program, muhasebe kâhini ve P2b geri çevrilir); C: Uç durum böyle kalsın (BİLİNEN SINIR; iki kâhin ayrık kalır).

- BM-253-SORU-P1C (KULLANICI KARARI 04:45 UTC 18.12.2026; AYNEN: "Önerilerini uygula" — turun son iletisinde sorulan iki ders 43 sorusunun yanıtı): S-P1C-1 = B — kilit kalkınca kayıtla küçülen kapsayan kart, kilit yeniden aynı / ileri bir güne alınınca ilk kilitteki hâline döner (d71: k1 900, k2 600, k3 900); sonuç kilidin geçmişine bağlı olmaz. S-P1B2-2 = A — sonraki karar (12.12 S-K32-TEYIT = A) geçerli: d78 TF2 açığı / gecikmişi 408,00 (program bugün böyle; cari kâhini d78 beklentisi 280 → 408, kâhin bakımı KB-1f). UYGULAMA (tek ajan sırayla): P1d (P1c gerilemesi KS42-4 = A + S-P1C-1 = B; taban t253-p1d-taban = t253-p1c-b 3c839e274) → KB-1f (cari kâhini; kodu görmez; yalnız S-P1B2-2 = A) → P1 + P1b2 + P1c + P1d kapısı + tek dar kontrol → G1.

## 4. P1 / P1b2 / P1c / P1d — sonuçlar ve ana oturum yeniden koşuları (docs/devir/2.5.3-IS-LISTESI.md AYNEN)

- BM-253-P1-YK (15:36 UTC; ANA OTURUM — P1 yeniden koşusu, sınama ağacı d3f = 567a44fbc; kanıt ana yedek dalı yedek-ana/d3/d3f): yeni testler iki TZ 25/25 + 74/74; ESKİ KOD (d3e) iki TZ 21/24 kırmızı, aynı testler, nedeni kesim kaydının yokluğu (gelen boş / beklenen '2027-03-01:30000' vb.); mutantlar a–h 9/9 öldü, n3 yaşadı = raporda EŞDEĞER (alışın kendi kartı kurulamaz); kâhin-cari UTC 34409/34416 — 7 kırmızının yedisi 'YAPIM AŞAMASI KAPANDI — listeden silin' (P1'in 7 kaydı; yapım listesi eski 8 → yeni 1, yeni kayıt yok) → BEKLENEN, liste birleşim commit'inde yeniden üretilecek; yapım koşusundaki 'BULGU BAŞ MİMAR · SINIF DIŞI k1:hareket:i2:kalan' 2.5.2'den beri her koşuda (b2, aday3, d3b) — yeni değil; kâhin-defter 187/187. P1 DOĞRULANDI; sıradaki hız ABBA d3e↔d3f + dar kontrol (tek tek kuralıyla).

- BM-253-P1B2-R (00:20 UTC 18.12.2026; ANA OTURUM — P1b2 raporu okundu; BAŞ MİMAR KARARLARI kullanıcıya turun son iletisinde gösterilir, değiştirebilir): P1b2 KISMİ BİTTİ (ANA YANIT 4b0c9edeb; yedek dalı ucu 86df2821a = YEREL etiket t253-p1b2; rapor docs/devir/2.5.3-DEVAM/p1b2-rapor.md; kapsayıcı yeniden başlayınca sürdürüldü). Kod farkı t253-p1b-taban2..t253-p1b2: obligation-queue, invoices, plans, whatsapp (+ matris testi, kf testi adı, yeni p1b-iade-taksit-253). Ajan beyanı: KS41-5 / KS42-3 (kapalı karta tahsilat 409 + Türkçe ileti), KS41-3, KS41-1, kf (S-K32-TEYIT = A), WhatsApp {Son Ödeme} YAPILDI; 91 yapım kaydının 50'si kapandı; 6 BİLİNEN (k40-09…14 FUB2 toplam, BM-KC40-K2) kâhine eşitlendi; mutant 5/5; komşu 71 dosya iki TZ 788/788. YAPILMADI: KS41-2 / KS42-1 / KS42-2 (kapsayan Mevcut Borç kartı, 35 kayıt — taslak yama docs/kanit/2026-12-17/p1b2-ks41-2-kapsayan-kart-taslak.patch, kilit kalkınca ödenmişin altına küçültme ve 'Fazlasını Avans Yaz' Tahsil Edilen'i tutmadığı için geri alındı), KS43-2 / KS44-1 (iade iptali, 4 kayıt); B 259 DOĞRULANMADI. KARARLAR: (1) d78 ↔ kf: cari kâhinin d78 beklentisi (TF2 280, 2.5.2'nin S-K3-2'si) kullanıcının SONRAKİ kararı S-K32-TEYIT = A (12.12, güncel kilit; 408) ile çelişiyor → kâhin bakımı KB-1f (kodu görmeyen ajan, karar metni yalnız S-K32-TEYIT yanıtı); o zamana kadar d78 farkları yapım listesinde 'KB-1f'. (2) Kalan KS41-2 / KS42-1 / KS42-2 / KS43-2 / KS44-1 + B 259 → P1c (yeni ajan, ders 46; taslak yamadan başlar). (3) kf ara durumu (kilit geri alınıp yeniden ileri) → S-P1B2-1 (ders 43, uç). Ana oturum yeniden koşusu sürüyor (yedek-ana/d3/p1b2-yk).

- BM-253-P1B2-YK (00:21 UTC 18.12.2026; ANA OTURUM — yeniden koşu, kanıt yedek-ana/d3/p1b2-yk): t253-p1b2'de p1b-iade-taksit-253 + kf-guncel-kilit-253 + devir-p345e-matris-253 UTC 32/32, İstanbul 32/32 (fail / cancelled / skipped 0). ESKİ KOD (t253-p1b-taban2 ayrı kopya, yeni test dosyaları) UTC 22/32, 10 kırmızı BEKLENEN NEDENLE okundu: matris M21 kart 300 kabul (200; KS41-5 öncesi), WhatsApp son tahsilat tutar 0 açılış satırını sayıyor (M01/M24/M30/M49/M50/M63/M64/M65 ve M74 BİLİNEN FARK alanına ek alan), kf TF2 280 (408 beklenir), KS41-3 AB2 / AB4 kart toplam 0, KS41-1 iade belgesi açık 10000 (0 beklenir), KS41-5 kapalı karta tahsilat 200 (409 beklenir), WhatsApp yardımcısı yok. → DAR YENİDEN KOŞU DOĞRULANDI; kâhin ↔ program, komşular, hız, ekran ve dar kontrol P1c ile birlikte birleşim adayında (öz eleştiri (5)). P1c tabanı: t253-p1b2 + BİLİNEN'den 6 FUB2 kaydı (BM-KC40-K2; KS41-3 ile kâhine eşitlendi) + yapım listesi yeniden üretimi (koşuyor).

- BM-253-P1C-YK (04:23 UTC 18.12.2026; kanıt yedek-ana/d3/p1c-yk): ana oturum yeniden koşusu ajanla BİREBİR — t253-p1c komşu listesi (72 dosya) UTC 797/797, İstanbul 797/797 (0 atlanan); eski kod (t253-p1c-taban + iki yeni test) iki TZ 1/11 geçti, 10 kırmızı (ajanın 8/9 + 2/2'si). Cari kâhin yapım üretimi: BİLİNEN'de 13 sorun — 12 KAPANDI (d71 KIK kartı k1 / k2, k40-15 KM kartı; P1c kapsayan kartı kâhine eşitledi, BM-KC40-K2 ve 2.5.2 SON ADAY K1–K5 kayıtları kapandı) + 1 DEĞİŞTİ: d71 k3:kart:KIK:toplam program 30000 → 60000, kâhin 90000. Okuma: d71'de k1 kilit 31.12 (kart 900 — program = kâhin), k2 kilit kaldırıldı (kart 600 — program = kâhin), k3 kilit yeniden 31.12 → kâhin 900 (k1 ile aynı kilit → aynı kart), program 600 (küçülmüş kalır). Bu tam S-P1C-1: kâhin B'yi, program A'yı veriyor; ajanın "A = 2.5.2 ile aynı" savı bu senaryoda TUTMAZ (2.5.2 adayında program 300 idi — BİLİNEN kaydı). 13 kayıt BILINEN'den çıkarıldı (sınama ağacında, commit'siz), yapım listesi yeniden üretiliyor.

- BM-253-P1D-YK (05:40 UTC 18.12.2026): P1d DOĞRULANDI (ana oturum yeniden koşusu; kanıt yedek-ana/d3/p1d-yk): 101 dosya iki TZ 1052/1052; eski kod t253-p1d-taban 0/6, t253-p1c-taban 2/6 (D1 yeşil — gerileme kanıtı) iki TZ, nedenler okundu (BM-253-KB1F-0); kâhin: BİLİNEN d71 k3:kart:KIK:taksit3:odenen KAPANDI (S-P1C-1 = B'nin beklenen sonucu) → listeden çıkarıldı (620 → 619); yapım listesi ESKİ LİSTEYLE FARK yeni 0 / kapanan 3 (d71 k3 KIK toplam, k40-10 ve k40-13 M gecikmiş) / değişen 0 → 8 kayıt (d78 6 = KB-1f, d94 + k41-07 = G1). Sınama ağacı t253-p1d-b = 71360f6f6. Sıradaki: KB-1f bitince d78 kapanışı, sonra P1 + P1b2 + P1c + P1d kapısı + tek dar kontrol.

## 5. Önceki girdiler (oku): docs/devir/2.5.3-DEVAM/p1-girdi.md, p1b2-girdi.md, p1c-girdi.md, p1d-girdi.md — kararların ve kâhin okumasının tamamı (KB-1b…e 'SÜRÜCÜ İÇİN').
