# go — SUNUCU ↔ EKRAN SÖZLEŞMESİ (2.5.5; Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı)

İki ajan (`go-sunucu`, `go-ekran`) aynı anda çalışır ve yalnız bu dosyada buluşur. Alan adı, tür, kod ve cümle burada yazıldığı gibidir; değişmesi gerekiyorsa ajan değiştirmez, ana oturuma yazar.
Tutarlar istek ve yanıtta TL sayısıdır (kuruşa yuvarlı); veri tabanında kuruş. Tarih `YYYY-AA-GG`. "Avans" = karşılığında borç olmayan ödemenin açık kalan kısmı.

## 1. Kavramlar
- **Gider Ödemesi:** kutusu işaretli cari Ödeme'si. P = ödeme tutarı, A = açık borca giden kısım, K = gider karşılığı = max(0, P − A). Karşılık ayrı bir cari satırıdır (Alacak yönü, kaynağı `expense`).
- Bir ödemenin en çok BİR karşılığı olur. K = 0 ise karşılık satırı yoktur ama ödeme işaretli kalır.
- **Kutunun koşulu (iki tarafta aynı):** tür Ödeme · cari türü Tedarikçi ya da Diğer · yol Nakit, Havale / EFT ya da Kredi Kartı · Kapatılacak Fatura "Otomatik" (fatura ve iade bağı yok) · POS İadesi değil.

## 2. Gider türleri
Sunucu listeyi verir; ekran kendi listesini YAZMAZ. Sıra: `rent` Kira · `utilities` Elektrik, Su ve Doğalgaz · `telecom` İnternet ve Telefon · `office` Kırtasiye ve Ofis Malzemesi · `fuel` Yakıt ve Ulaşım · `repair` Bakım ve Onarım ·
`advisory` Danışmanlık, Muhasebe ve Hukuk · `food` Yemek ve İkram · `insurance` Sigorta · `software` Yazılım ve Abonelik · `cleaning` Temizlik ve Güvenlik · `salary` Maaş ve Personel · `marketing` Reklam ve Pazarlama ·
`freight` Nakliye ve Kargo · `other` Diğer Giderler. (Demirbaş, Banka Masrafları, POS ve Ödeme Kuruluşu Komisyonları YOK.)

## 3. Kaydet ve Düzelt
`POST /api/workspace/accounts/:id/entries` · `PUT /api/workspace/accounts/:id/entries/:entryId` — bugünkü gövde + yeni alanlar (hepsi isteğe bağlı):

| Alan | Tür | Anlam |
|---|---|---|
| `expense` | boolean | POST'ta yok = false. PUT'ta yok = işaret değişmez; `false` = kaldır (karşılık silinir); `true` = işaretsizse işaretle, işaretliyse koru |
| `expenseCode` | string | §2'deki kod. İşaretlenirken yok / boş = `other`. İşaretli kayıtta PUT'ta yok = tür değişmez. Ödeme işaretli olmayacaksa yok sayılır |
| `expenseDefault` | boolean | yalnız `expense` alanı da gönderilmişse okunur. `true` = carinin varsayılanı bu tür olur; `false` = varsayılan kapanır; yok = varsayılan değişmez |
| `reason` | `""` ya da `"discount"` | yalnız Müşteri carisindeki Alacak Yaz (kind `credit`). POST'ta yok = `""`. PUT'ta yok = değişmez; yön Borç'a dönerse ya da kayıt Müşteri OLMAYAN cariye taşınırsa `""` olur (müşteriden müşteriye taşınırsa korunur) |
| `writeOffOk` | boolean | yalnız POST; `credit-over-write-off` sorusuna "Yine de Kaydet" yanıtı |

Ekranın gönderme kuralı:
| Durum | Gönderilen |
|---|---|
| YENİ ödeme, kutu görünür, işaretli | `expense: true`, `expenseCode`, `expenseDefault: <"Bu caride hep işaretli gelsin" kutusu>` |
| YENİ ödeme, kutu görünür, işaretsiz | `expense: false`, `expenseDefault: false` |
| DÜZELT, kutu görünür | `expense: <kutu>`; işaretliyse `expenseCode`; `expenseDefault` YALNIZ kullanıcı o kutuya dokunduysa |
| Kutu gizli | hiçbiri gönderilmez; TEK istisna: kaydı işaretli olan ödemede fatura / iade seçildiyse `expense: false` |
| Alacak Yaz, Müşteri, Neden seçicisi görünür | `reason: "discount"` ya da `""` |
| Öbür her durumda | `reason` gönderilmez |

Yanıt = bugünkü cari görünümü + POST / PUT'ta kaydedilen ödeme işaretliyse `expenseWritten: { amount: K, open: P − K }`. Yinelenen istekte (`replayed: true`) `expenseWritten` yoktur.

Örnek (H2: açık borç 3.000, ödeme 12.000):
```json
POST /api/workspace/accounts/acc-1/entries
{ "kind": "out", "amount": "12000", "method": "cash", "date": "2026-10-16", "note": "Ekim kirası", "invoiceId": "", "refundOf": "",
  "expense": true, "expenseCode": "rent", "expenseDefault": true }
→ 200 { "ok": true, "data": { "id": "acc-1", "type": "other", "expenseDefault": "rent", "totals": { "balance": 0 }, "entryId": "aentry-9",
        "expenseWritten": { "amount": 9000, "open": 3000 }, "entries": [ … ], "ledger": [ … ] } }
```
Yanıtın dış kabuğu (`ok`, `data`) bugünkü gibidir; ekran `HOF.api` ile açılmış veriyi görür.

## 4. Cari kartı yanıtı (`GET /api/workspace/accounts/:id` ve bütün `viewOf` yanıtları)
| Alan | Tür | Ne zaman |
|---|---|---|
| `expenseDefault` | `""` ya da kod | her zaman |
| `expenseTypes` | `[{ code, label }]` | tür Tedarikçi / Diğer ise §2 listesi, Müşteride `[]` |
| `entries[].glReason` | string | her harekette; Alacak Yaz'da `"discount"` ya da `""` |
| `entries[].expense` | `{ code, label, amount, open }` | yalnız işaretli ödemede; `amount` = K (0 olabilir), `open` = kayıtta duran A |
| `entries[].avansLeft` | sayı > 0 | yalnız §7'deki avansı olan elle girilmiş ödemede |
| `entries[]` karşılık satırı | `source: "expense"`, `sourceId: <ödeme kimliği>`, `kind: "credit"`, `editable: false` | K > 0 ise |
| `ledger[]` karşılık satırı | `origin: "expense"`, `sourceId`, `label: "Gider Karşılığı · Kira"` | K > 0 ise |
| `totals.reminderDebt`, `reminderDebtCount`, `reminderSince` | sayı, sayı, tarih ya da `""` | §8 |

Mobil cari kartı bu yanıtı süzmeden iletir: `type`, `expenseDefault`, `expenseTypes` telefonda da vardır.
```json
{ "id": "aentry-9", "kind": "out", "source": "", "amount": 12000, "date": "2026-10-16", "method": "cash", "glReason": "rent", "expense": { "code": "rent", "label": "Kira", "amount": 9000, "open": 3000 }, "editable": true }
{ "id": "aentry-8", "kind": "credit", "source": "expense", "sourceId": "aentry-9", "amount": 9000, "date": "2026-10-16", "glReason": "rent", "editable": false }
```

## 5. Yardımcı istekler (hepsi `accounts.manage` yetkisi)
**`GET /api/workspace/accounts/:id/open-payable?date=2026-10-16`** → `{ "date": "2026-10-16", "open": 3000 }`. O günün sonundaki açık borcumuz; her cari türünde ölçer (Müşteride de), ekran yalnız kutu görünürken sorar. Yalnız YENİ ödemede kullanılır. Tarih yok / geçersiz: 400 (bugünkü tarih cümleleri).

**`GET /api/workspace/accounts/expense-candidates[?entryId=<ödeme ya da hareket kimliği>]`** — avansı olan ödemeler, en eski önce. `entryId` verilirse yalnız o hareket (avansı kalmamışsa da `closed` nedeniyle döner; hareket yoksa `items: []`).
```json
{ "types": [ { "code": "rent", "label": "Kira" } ],
  "items": [
    { "entryId": "aentry-3", "accountId": "acc-1", "accountName": "Ahmet Yılmaz", "refNo": "12", "date": "2026-10-16", "note": "", "amount": 7000, "entryAmount": 9000, "expenseCode": "rent", "code": "", "reason": "" },
    { "entryId": "aentry-5", "accountId": "acc-4", "accountName": "Deneme Müşteri", "refNo": "15", "date": "2026-11-05", "note": "", "amount": 700, "entryAmount": 700, "expenseCode": "other", "code": "customer", "reason": "Müşteri carisi" } ],
  "total": 7000 }
```
`amount` = ödemenin bugün açık kalanı. `expenseCode` = ödeme işaretliyse kendi türü, değilse carinin varsayılanı, o da yoksa `other`. `code` / `reason` yalnız yazılamayanda dolu. `total` = yalnız yazılabilenlerin toplamı.

**`POST /api/workspace/accounts/expense-offsets`** `{ "items": [ { "entryId": "aentry-3", "amount": 7000, "expenseCode": "rent" } ] }` — 1–500 kalem, `x-hof-request` ile bir kez. `amount` = ekranın gösterdiği kalan (değişti mi denetimi için; yazılan tutarı sunucu ölçer).
```json
{ "written": [ { "entryId": "aentry-3", "accountId": "acc-1", "amount": 7000 } ], "skipped": [ { "entryId": "aentry-5", "code": "customer", "reason": "Müşteri carisi" } ], "total": 7000 }
```
Yazılabilenler TEK işlemde yazılır. Yazılamama nedeni olan kalem hata değildir, `skipped`'a düşer. Kalanı değişmiş ya da silinmiş tek kalem bile varsa 409 `expense-stale` ve HİÇBİRİ yazılmaz. Yinelenen istek: `{ written: [], skipped: [], total: 0, replayed: true }`.
Tek kalemlik "Karşılığını Yaz" düğmesi de bu iki isteği kullanır.

Yazılamama nedenleri (yukarıdan aşağı ilk uyan geçer; cümleler AYNEN):
| code | reason |
|---|---|
| `devir` | Devirden önceki yıl; bu ödemenin karşılığı buradan yazılmaz. |
| `customer` | Müşteri carisi |
| `cheque` | Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin. |
| `locked` | Dönem kilitli (31.10.2026'ya kadar) — önce Dönem Kilidi'ni kaldırın |
| `linked` | Bu ödeme bir faturaya bağlı; fazlası giderse Kapatılacak Fatura'yı Otomatik yapıp yeniden deneyin. |
| `pos` | POS İadesi gider ödemesi değildir. |
| `closed` | Bu ödemenin karşılığı girilmiş ya da ödeme kapanmış. |

`DELETE …/entries/:entryId` ve Silinenler › Geri Al: yeni alan yok. İşaretli ödeme karşılığıyla birlikte silinir ve birlikte döner; Silinenler'de tek öğedir.

## 6. Hatalar (yanıtta `code`; cümle AYNEN gösterilir)
| Durum | code | Cümle |
|---|---|---|
| 400 | `expense-code-invalid` | Gider Türü listede yok; listeden seçin. |
| 409 | `expense-customer` | Gider Ödemesi yalnız Tedarikçi ve Diğer türlü caride işaretlenir. |
| 409 | `expense-linked-doc` | Faturaya ya da iadeye bağlı ödeme gider ödemesi olarak işaretlenmez; gider faturada yazılıdır. |
| 409 | `expense-method` | POS İadesi gider ödemesi olarak işaretlenmez. |
| 409 | `expense-linked` (+ `paymentId`) | Bu satır bir gider ödemesinin karşılığı; ödemeyi açıp Gider Ödemesi kutusundan değiştirin. |
| 409 | `expense-stale` | Seçilen ödemelerden birinin kalanı değişti; hiçbiri yazılmadı. Listeyi yenileyip yeniden deneyin. |
| 400 | `reason-invalid` | Neden yalnız müşterinin Alacak Yaz kaydında seçilir. |
| 409 | `credit-over-write-off` (+ `creditBalance`) | Bu caride Değersiz Alacak var; bu kayıt cariyi 500 TL alacaklı yapacak. Alacak gerçekten doğduysa onaylayın; değersiz yazılan alacağa ilişkin bir indirimse kaydetmeyin. |

- `expense: true` olmadan gönderilen `expenseCode` hata vermez. `reason-invalid` yalnız `reason` DOLU gelirse döner; boş `reason` her türde kabul edilir.
- `expense-customer`: Müşteri carisinde yeni işaret VE işaretli ödemenin Müşteri carisine taşınması. Türü sonradan Müşteri yapılmış caride var olan işaretli ödeme düzeltilebilir (yeni işaret konmaz).
- `credit-over-write-off`: cümledeki tutar kaydın tutarı değil SONUÇ alacağıdır (`creditBalance`, TL). Kuruşsuzsa "300 TL", kuruşluysa "300,50 TL". Hiçbir şey yazılmamıştır; ekran sorar (**Yine de Kaydet** / Vazgeç) ve AYNI istek kimliğiyle `writeOffOk: true` ekleyip yineler.

## 7. Verilen avans kalemi (Vade Takip, Nakit Akış, takvim, zil)
Koşul: cari türü Tedarikçi / Diğer; kalem carinin açık ödemesidir — elle girilmiş Ödeme (Nakit, Havale / EFT, Kredi Kartı), çek / senetle (ciro dahil) verilen ödeme ya da devrin ödeme olarak taşıdığı satır.
- Etiket `Tahsil Edilecek Borç` yerine **`Verilen Avans (Karşılığı Girilmedi)`**; yeni alan `avans: true`. Tutar, gün, durum, yön, kimlik (`account|<hareket kimliği>`), `entryId` değişmez.
- POS İadesi, Müşteri carisi, stok alış iadesi, POS komisyonu ve Borç Yaz: etiket "Tahsil Edilecek Borç" AYNEN, `avans` yok.
- `avansLeft` (§4) aynı koşulun elle girilmiş ödemedeki tutarıdır.
- Takvim / zil kalemi (`/api/workspace/dues` listesi) ve Vade Takip satırı (`/api/workspace/overview/vade-takip` → `rows[]`) `avans: true` ve `entryId` taşır.
- `GET /api/workspace/overview/vade-takip?direction=avans` (ve `.pdf`, `.xlsx`): yalnız `avans: true` kalemler. Yanıtta `direction: "avans"`. Şüpheli alacak kutusu ve kesilmiş ödeme listesi bu süzgeçte boştur.
```json
{ "date": "2026-10-16", "direction": "in", "amount": 9000, "source": "account", "label": "Verilen Avans (Karşılığı Girilmedi)", "party": "Ahmet Yılmaz", "avans": true, "entryId": "aentry-3", "state": "overdue", "days": -20 }
```

## 8. Ödeme Hatırlatma
Cari kartının ve listelerin Gecikmiş Borç sayısı (`totals.overdueDebt*`) DEĞİŞMEZ. Hatırlatma ve toplu gecikmiş borç iletisi `totals.reminderDebt*`'i okur: aynı gecikmiş kalemlerden `avans` olanlar çıkarılmış hâli. Yalnız avansı olan cari "Gecikmiş Borç Yok" nedeniyle elenir. Ekranda ayrı iş yoktur.
Toplu 'Cari Ekstresi' iletisinin "Vadesi geçen" satırı da bu sayıyı okur (S-255-14 = A, kullanıcı 23.12.2026): karşılığı girilmemiş ödeme satıra sayılmaz, yalnız avansı olan caride satır hiç yazılmaz. İletinin "Güncel bakiye" satırı ve hareketleri değişmez.

## 9. Mobil
`POST /api/mobil/accounts/:id/odeme` gövdesine `expense` (boolean) ve `expenseCode` (string) eklenir. `expenseDefault` mobilden GÖNDERİLMEZ (gönderilirse bugünkü "kapalı alan" reddi). Hata kodları ve cümleler §6.

## 10. Sahte yanıtla deneme (go-ekran)
Sunucu bitene dek ekran testleri §3–§7'deki örnek gövdeleri sahte yanıt olarak kullanır. Sahte sunucu §1'deki koşulu bozan `expense: true` isteğini, listede olmayan `expenseCode`'u ve Müşteri dışında dolu `reason`'ı §6'daki kodla REDDEDER; kabul eden sahte yanıt yazılmaz.
