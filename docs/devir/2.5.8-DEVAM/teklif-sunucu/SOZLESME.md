# Teklif / Sipariş — uç sözleşmesi (2.5.8, göç 71)

Bağlayan: `docs/devir/2.5.8-TEKLIF-PLANI.md`. Değişen her alan aynı gün buraya yazılır; en altta DEĞİŞİKLİK listesi var.
Kök: `/api/workspace/offers`. Teklif ve sipariş aynı uçlardadır; ayıran alan `kind`: `"offer"` (Teklif) · `"order"` (Sipariş).
Zarf bugünkü gibi: başarı `{ ok: true, data }`, ret `{ ok: false, error, code, … }`. Aşağıda yalnız `data` ve ret alanları yazılı. Ekranda `error` aynen gösterilir (Türkçe, ne yapılacağı içinde).
Yetki: okuyan her uç `offers.view`; yazan her uç `offers.manage` (ikisi de yoksa 403). Lisansı bitmiş (salt okunur) ofiste yazma bugünkü gibi reddedilir; `offers.manage` ekrandaki yetki listesinden düşer.
Sayılar JSON sayısıdır (tutar 2, birim fiyat en çok 4, miktar en çok 3 ondalık). Gövdede sayı ya da Türkçe metin ("1.250,50") verilebilir. Günler `YYYY-AA-GG`, boş gün `""`.

## 1. Belge nesnesi (oku, kaydet, düzenle, ret, kabul, kapat yanıtı)
| Alan | Anlam |
|---|---|
| `id`, `kind`, `kindLabel` | kimlik; `offer` / `order`; "Teklif" / "Sipariş" |
| `number` | `TKF2027000001` / `SIP2027000001` |
| `issueDate` | Teklif Tarihi / Sipariş Tarihi |
| `validUntil` | Geçerlilik (yalnız teklif; boş = süresiz) |
| `deliveryDate`, `deliveryTerms`, `paymentTerms`, `note` | Teslim Tarihi, Teslim, Ödeme Koşulu, Not |
| `state`, `stateLabel` | gösterilecek durum (bölüm 2). `status` saklanan durumdur, ekranda kullanılmaz |
| `accountId`, `accountDeleted` | bağlı cari (`""` = cari açılmadı); cari sonradan silinmişse `true` |
| `party` | `{ name, contact, phone, email, address, city, district, postalCode, country, taxOffice, taxNo }` — belgedeki kopya. `contact` = Yetkili |
| `currency`, `rate` | `TRY` · `USD` · `EUR` · `GBP`; kur (TL'de 1; dövizlide yazılmadıysa 0) |
| `pricesIncludeVat`, `discountRate` | KDV Dahil; Genel İskonto % |
| `lines` | aşağıda |
| `totals` | `{ base, discount, baseNet, discountNet, net, vat, gross, payable, byRate: [{ rate, net, vat }] }` belgenin para biriminde; faturanın hesabı (kuruşu kuruşuna aynı) |
| `amountInWords` | "Yalnız …" |
| `source` | siparişte: `{ id, number, issueDate, deleted }` (tekliften doğduysa), teklifsizde `null` |
| `order` | teklifte: `{ id, number, state, stateLabel }` (yaşayan siparişi varsa), yoksa `null` |
| `invoices` | siparişte bağlı faturalar: `{ id, number, issueDate, status, statusLabel, eStatus, qtyLines, payable, currency, archivedYear }`. `status`: `draft` / `issued` / `cancelled`. Arşivdekinde `id` = `arsiv:<yıl>:<kimlik>`, `archivedYear` = yıl; yaşayanda `""` |
| `remainingError` | siparişte arşiv açılamadıysa neden ve yol cümlesi; yoksa `""`. Doluyken satırların `invoiced` ve `remaining` alanı `null`, durum `unknown` |
| `notices` | siparişte bilgi cümleleri (ör. reddedilmiş e-Fatura hâlâ sayılıyor); dizi |
| `closedAt`, `closedBy` | Kalanı Kapat anı ve kişinin adı |
| `actorName`, `createdAt`, `updatedAt` | yazan; `updatedAt` sürüm bilgisidir, yazan her isteğin gövdesine aynen konur |
| `can` | `{ edit, delete, accept, reject, reopen, close, open, invoice }` düğmelerin açık / kapalı hâli (yetki dahil) |
| `blocks` | `{ edit, delete, accept, invoice }` kapalı düğmenin neden cümlesi (açıksa `""`) |

Satır: `{ id, seq, itemId, itemDeleted, code, name, description, unit, qty, unitPrice, discountRate, vatRate, base, discount, net, vat, gross, sourceLineId }`; siparişte ayrıca `invoiced` (Faturalanan), `draft` (Taslakta), `remaining` (Kalan, en az 0), `over` (siparişten fazla faturalanan). `itemId` boş = stokta olmayan serbest satır.

## 2. Durumlar
| `state` | Teklif | | `state` | Sipariş |
|---|---|---|---|---|
| `waiting` | Bekliyor | | `open` | Açık |
| `expired` | Süresi Doldu | | `partial` | Kısmen Faturalandı |
| `accepted` | Kabul Edildi | | `done` | Tamamlandı |
| `orphan` | Kabul Edildi, Siparişi Yok | | `closed` | Kapatıldı |
| `rejected` | Reddedildi | | `cancelled` | İptal Edildi (kapatıldı, hiç faturası yok) |
| | | | `unknown` | Kalan Hesaplanamıyor (arşiv açılamadı) |

Süresi dolma okurken hesaplanır: `validUntil` bugünden önceyse. Son gün geçerlidir.

## 3. Uçlar
### Okuma
| Uç | Yanıt |
|---|---|
| `GET /meta` | `{ today, defaults: { validDays, vatRate, pricesIncludeVat }, currencies: [{ id, label, symbol }], vatRates, units: [ad], states: { offer: [{ id, label }], order: [...] }, canManage, canCreateAccount, canViewInvoices }` |
| `GET /?kind=offer` | liste. Süzgeçler: `state` (bölüm 2), `from`, `to` (belge tarihi), `q` (numara, alıcı, yetkili, telefon, vergi no, not, ürün adı / kodu), `account`, `item`, `sort` = `date` (hazır) · `number` · `party` · `amount` · `valid`, `offset`, `limit` (hazır 200, en çok 5000) |
| `GET /items?q=` | ürün önerisi (en çok 25): `{ items: [{ id, kind, code, name, unit, unitPrice, salePrice, vatRate, exact, available, ordered }] }`. Fatura yetkisi gerekmez |
| `GET /:id` | belge nesnesi |
| `GET /:id/copy` | Kopyala: kaydedilmemiş form gövdesi (bölüm 4), bugünün tarihiyle, numarasız, kaynaksız. Hiçbir şey yazmaz; kullanıcı kaydedince `POST /`. Carisi silinmişse `accountId` boş gelir; `notices` nedenini yazar |
| `GET /:id/belge.pdf` · `GET /:id/belge.xlsx` | FİYAT TEKLİFİ / SİPARİŞ FORMU. PDF'te `?download=1` indirir, yoksa sekmede açar |
| `GET /liste.pdf` · `GET /liste.xlsx` | listenin süzgeçleriyle aynı; alt TOPLAM'lı |

Liste yanıtı: `{ kind, items, total, offset, limit, hasMore, counts, totals, remainingError, canManage }`.
- `items`: `{ id, kind, number, issueDate, validUntil, deliveryDate, state, stateLabel, accountId, partyName, phone, currency, net, vat, payable, source: { id, number } | null, order: { id, number } | null, updatedAt }`.
- `counts`: durum başına sayı ve `all` (durum süzgecinden önce, öbür süzgeçlerle): süzgeç düğmelerinin sayısı.
- `totals`: `{ count, byCurrency: [{ currency, count, net, vat, payable }] }` süzülen bütün satırların toplamı (yalnız sayfadakiler değil). Para birimleri birbirine eklenmez: her para birimi ayrı TOPLAM satırıdır.

### Yazma
| Uç | Gövde → yanıt |
|---|---|
| `POST /calc` | form gövdesi → `{ lines: [{ base, discount, net, vat, gross }], totals, amountInWords, currency }`. Cari ve alıcı istemez, yazmaz (`offers.view` yeter) |
| `POST /` | form gövdesi + `requestId` (ya da `x-hof-request` başlığı) → belge; aynı istek yinelenirse aynı belge + `replayed: true` |
| `PUT /:id` | form gövdesi + `updatedAt` → belge. `kind` ve numara değişmez. Değişiklik yoksa hiçbir şey yazılmaz |
| `DELETE /:id` | `?updatedAt=` isteğe bağlı → `{ id, deleted: true, offer: { id, number } \| null }` (`offer`: siparişi silinince yeniden kabul edilebilen teklif). Silinenler'e gider |
| `POST /:id/reject` | `{ updatedAt }` → belge (Reddedildi) |
| `POST /:id/reopen` | `{ updatedAt }` → belge (ret geri alınır; Bekliyor / Süresi Doldu) |
| `POST /:id/accept` | bölüm 5 → `{ offer, order, account: { id, name, created }, notices }` |
| `POST /:id/close` | sipariş: Kalanı Kapat, `{ updatedAt }` → belge |
| `POST /:id/open` | sipariş: Yeniden Aç, `{ updatedAt }` → belge |
| `PUT /settings` | `{ validDays }` (0–365; 0 = geçerlilik boş gelir) → `{ validDays }` |

## 4. Form gövdesi (`POST /`, `PUT /:id`, `POST /calc`, `GET /:id/copy` yanıtı)
```json
{ "kind": "offer", "accountId": "", "party": { "name": "Yıldız Mobilya", "contact": "Ayşe Yıldız", "phone": "0532 000 00 00", "email": "", "address": "", "city": "", "district": "", "taxOffice": "", "taxNo": "" },
  "issueDate": "2027-01-04", "validUntil": "2027-01-19", "deliveryDate": "", "paymentTerms": "", "deliveryTerms": "", "note": "",
  "currency": "TRY", "rate": "", "pricesIncludeVat": false, "discountRate": 0,
  "lines": [{ "id": "", "itemId": "", "code": "", "name": "Mutfak dolabı", "description": "240 × 90 cm", "unit": "Adet", "qty": 1, "unitPrice": 25000, "discountRate": 0, "vatRate": 20 }] }
```
- `accountId` doluysa alıcı bilgisi cariden kopyalanır; gövdedeki `party`'den yalnız `contact` alınır. Her kayıtta carinin güncel bilgisi yazılır (faturadaki gibi).
- `accountId` boşsa `party.name` zorunlu; cari AÇILMAZ. Yazılan vergi no geçersizse reddedilir.
- Sipariş: `accountId` ZORUNLU ve var olan caridir; elle yazılan alıcı reddedilir (`order-account-required`). `validUntil` siparişte yok sayılır.
- `validUntil` alanı gövdede hiç yoksa `issueDate` + ayardaki gün; `""` verilirse süresizdir. `issueDate` ileri tarih olabilir; dönem kilidi uygulanmaz.
- `lines[].id`: Düzenle'de satırın `id`'si aynen geri gönderilir (satır kimliği durur, fatura bağı kopmaz); yeni satırda boş.
- Düzenle'de gövdede olmayan alan eski değerinde kalır; `lines` gönderilirse listenin tamamıdır (yazılmayan satır silinir).

## 5. Kabul Et (`POST /:id/accept`)
Gövde: `{ requestId, updatedAt, orderDate, deliveryDate, lines: [{ id, qty }], accountId, newAccount, seen, expiredOk }` — hepsi isteğe bağlı.
- `lines`: miktarı düşürülen satırlar; yazılmayan satır tam miktarla geçer, `qty: 0` satırı siparişe almaz. Artırılamaz. Teklifin aslı değişmez.
- Teklif cariye bağlıysa doğrudan sipariş açılır (`accountId` ve `newAccount` yok sayılır).
- Cari yoksa: aday varsa 409 `account-candidates`; kullanıcı birini seçer (`accountId`) ya da `newAccount: true` + `seen: [gösterilen adayların kimlikleri]`. Aday yoksa yeni cari teklifteki bilgilerle kendiliğinden açılır. Arada yeni aday doğduysa (öbür kişi aynı müşteriyi açtı) `seen`'de olmadığı için aynı 409 güncel listeyle yeniden gelir.
- Aday: `{ id, name, refNo, phone, taxNo, type, typeLabel, status, reasons }` (en çok 20; bakiye yazılmaz: teklifi yazanın cari bakiyesini görme yetkisi olmayabilir); `reasons`: `"taxNo"`, `"phone"`, `"name"`. Sıra: vergi no → telefon → ad. 11111111111 vergi no eşleşmesine girmez.
- Cari, sipariş ve teklifin durumu tek işlemde yazılır; biri olmazsa hiçbiri olmaz.

"Kaydet ve Hemen Faturala": yanıttaki `order` ile fatura formu açılır (siparişin satır kimlikleri `order.lines[].id`).

## 6. Ret kodları
| HTTP · `code` | Ne zaman · ek alanlar |
|---|---|
| 404 `offer-missing` | belge yok ya da silinmiş |
| 400 `offer-invalid` | alan hatası; `field` = `party.name`, `party.taxNo`, `issueDate`, `validUntil`, `deliveryDate`, `rate`, `discountRate`, `lines`, `qty`, `unitPrice`, `vatRate`, `accountId`; satır hatasında `line` (0'dan) |
| 400 `order-account-required` | sipariş carisiz ya da silinmiş cariyle; `field: "accountId"` |
| 409 `offer-stale` | belge siz bakarken değişti; `updatedAt` güncel sürüm |
| 409 `offer-accepted` | teklif zaten siparişe dönmüş (değiştirme, silme, ret, ikinci kabul); `orderId`, `orderNumber` |
| 409 `offer-rejected` | reddedilmiş teklif kabul ediliyor / düzenleniyor |
| 409 `offer-state` | işlem bu duruma uymuyor (ör. reddedilmemiş teklifte Reddi Geri Al) |
| 409 `offer-expired` | süresi dolmuş; `validUntil`. Kullanıcı onaylarsa `expiredOk: true` ile yinelenir |
| 409 `account-candidates` | `candidates`, `canCreate` (Cari Yönetimi yetkisi var mı) |
| 403 `account-create-denied` | yeni cari gerekiyor, Cari Yönetimi yetkisi yok |
| 400 `accept-qty` | miktar artırılmış ya da bütün satırlar 0; `line` |
| 409 `order-closed` | kapatılmış sipariş düzenleniyor |
| 409 `order-invoiced` | faturalı sipariş siliniyor; faturalanan miktarın altına iniliyor; faturalı / taslaktaki satır, cari ya da para birimi değiştiriliyor; `invoices: [numara]`, `line` |
| 409 `order-remaining-unknown` | geçen yılın arşivi açılamadı; `year` |
| 409 `request-id-reused` · `request-id-gone` | aynı istek kimliği başka içerikle · ilk belge sonradan silinmiş |
| 409 `offer-linked` | (cari / ürün silme uçlarında) açık teklif ya da sipariş var; `offers: [numara]` |

## 7. Öbür uçlara eklenen
- Stok listesi `GET /api/workspace/stock` ve ürün önerisi `GET /api/workspace/invoices/items`: yalnız açık siparişi olan üründe `ordered` (açık siparişlerin faturalanmamış miktarı). Alan yoksa siparişte mal yok. Arşiv açılamadıysa `ordered: null` ("Hesaplanamıyor"). "Kalır" = Elde − Siparişte (ekranda hesaplanır, eksi olabilir).
- Canlı olay: `workspace.changed`, `kind: "offers"`, `offerId`; yalnız `offers.view` yetkisi olana gider. Kabulde açılan cari için bugünkü cari olayı da gider.
- Silinenler: tür `offer` ("Teklif") ve `order` ("Sipariş").
- Değişiklik Geçmişi süzgeci: `teklif` (Teklif ve Sipariş).

## 8. Sunucu içi (teklif-fatura ajanına)
`context.offers.orderRemaining(lineIds, { exceptInvoiceId })` → `{ unreadable: "" | "<yıl>", lines: Map(satır → { orderId, qty, invoiced, draft, remaining, over }) }`. Eşzamanlıdır (bekleme yok), fatura yazma işleminin içinden çağrılır. Sayılan: kaydedilmiş (`issued`) satış belgeleri, bu dosya + devredilmiş yılların arşivleri; iade, iptal ve taslak `invoiced`'a girmez. Silinmiş ya da olmayan satır haritada yoktur. `unreadable` doluyken `invoiced` / `remaining` `null`'dır: yazma durmalıdır.

## DEĞİŞİKLİK
- 31.12.2026: ilk hâli.
- 31.12.2026 (uçlar yazıldı): `GET /meta`'ya `units` eklendi (birim listesi, stoktakiyle aynı). Aday nesnesinden `balance` çıkarıldı.
