# Cari sürücü eşlemesi (kseml) — rapor taslağı

Görev metni: `docs/devir/2.5.1-DEVAM/kseml-istem.txt`. Taban `t251-kseml-taban` = e602785d. Yalnız sürücü (`test/bagimsiz/cari/kos.mjs`) ve yapım aşaması listesi.

## 0. NASIL BOZULUR (koddan önce)

1. **Yanlış kayda eşleme — Değersiz satırı:** `degersiz_sil {degersiz: <adım id>}` programda Değersiz satırının `entryId`'siyle silinir; aynı şüpheli
   kayıtta iki Değersiz satırı (d69 B14: 2.000 + 1.000) ya da silinip yeniden yazılan satır (d69 B15) varsa sürücü "kaydın son satırı"nı ya da "ilk satırı"nı
   silerse yanlış satır gider (bakiye aynı çıkabilir, kalan / sınır farklı). Kimlik `degersiz` adımının YANITINDAN (o yazımla doğan satır) alınmalı.
2. **Yanlış kayda eşleme — şüpheli kayıt:** aynı caride iki şüpheli kayıt (d70 Z1 / Z3: S2 1.000 + S1 3.000) — kayıt adıyla (`ids.supheli[ad]`) değil
   tutarla / sırayla eşlenirse öbür kayıt silinir. Aynı adlı iki cari: cari kimliği her zaman `ids.cari[takma ad]`'dan (ad metninden değil).
3. **Ret başarı sayılır (ders 3):** program 409 / 404 verip sürücü "ok" yazarsa kâhinin 'ret'ini kaçırır. Durum yanıt kodundan (`durum()`), bakiye cari
   kartından (veri tabanının okuduğu uç) okunur.
4. **Ret nedeninin yanlış alandan okunması:** S-DKM2-2 reddi ileti METNİNDEN eşlenirse metin değişince kırılır; programın ret yanıtındaki `code`
   alanından eşlenmeli. Başka nedenli ret (ör. dönem kilidi, iade tutarı) "S-DKM2-2" sayılmamalı.
5. **Mahsup Et'in yönü / tutarı:** program TEK mahsup fişi yazar (`invoice_offsets`: `invoice_id` + `counter_id`); kâhinde iki bağ (satışa para dışı
   alacak + alışa para dışı ödeme). Fiş ters yönde (alış faturasının kartından, karşı = satış) açılırsa ya da tutar kuruşa çevrilirken yanlış yazılırsa
   iki faturanın açığı farklı kapanır. `fatura` = formun açıldığı fatura, `karsi` = Karşı Belge.
6. **Kilitli dönemde adım:** silme / mahsup kilitli tarihte reddedilir (program `period.assertOpen`); sürücü reddi okumalı (durum 'ret'), kimliği yine
   saklamalı.
7. **Sunucu yeniden başlatma / yedek geri yükleme:** kimlikler (`entryId`, kayıt kimliği, fatura kimliği) veri tabanında kalıcı — yeniden açılıştan sonra
   aynı kimlikle silinir; sürücü bellekteki eşlemeyi yeniden kurmaz (yeni açılışta liste yeniden okunmaz).
8. **İki saat dilimi:** sahte saat senaryonun "bugün"ü 09:00'dan; silme / mahsup tarihi gövdeden (mahsup) ya da hiç verilmez (silme) — TZ=UTC ve
   TZ=Europe/Istanbul'da aynı sonuç beklenir.
9. **Değersiz adımı reddedildiyse:** silinecek satır yoktur; sürücü uydurma kimlikle istek gönderir → 404 'ret' (kâhinle aynı okunmalı); Değersiz
   kabul edildiği hâlde kimlik okunamadıysa OKUMA HATASI (ders 4), 'ret' değil.

## 1. Kırmızı önce (taban, TZ=UTC)
- d69 / d70 / d71 tek tek (`kos.mjs <senaryo> --mutasyonsuz`): üçü de çıkış 1, ileti AYNEN `Error: koşucu işlemi bilmiyor: degersiz_sil` / `… supheli_sil` / `… mahsup`
  (`[kanit] … BAŞARISIZ (özet satırı tanınmadı) · çıkış 1`). Tam `npm run test:kahin-cari` (UTC) — sonucu aşağıda.

## 2. Eşleme (programın ekrandan çağrılan AYNI uçları)
| Dil adımı | Ekran | Uç (istemci) | Kimlik |
|---|---|---|---|
| `degersiz_sil {degersiz}` | Cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × ("Değersiz Alacak Satırını Sil") | `DELETE /api/workspace/accounts/:cari/doubtful/:kayıt/write-offs/:entryId` (hof-accounts.js doubtfulDelete) | `entryId`: `degersiz` adımının yanıtındaki `record.writeOffs` içinde sürücünün daha önce görmediği TEK satır |
| `supheli_sil {supheli}` | Cari kartı → Şüpheli Alacak → kaydın Sil'i ("Şüpheli Alacak Kaydını Sil") | `DELETE /api/workspace/accounts/:cari/doubtful/:kayıt` (aynı işlev) | kayıt kimliği `supheli_al` yanıtından, kayıt ADIYLA |
| `mahsup {fatura, karsi, tutar, tarih}` | Satış faturasının kartı → Mahsup Et → Karşı Belge (alış faturası), Mahsup Tutarı, Tarih | `POST /api/workspace/invoices/:satış/offsets {counterType: "invoice", counterId: :alış, amount, date, note}` (hof-invoices.js offsetForm) | fatura kimlikleri `ids.fatura` |
- **Ret nedeni (Y33-2 `adim:<id>:neden`)** — yalnız `fatura_iptal` ve `iade`: yanıtın `code` ALANINDAN (ileti metninden değil): `doubtful-writeoff-balance` → "S-DKM2-2",
  başka kodlu ret → "kod:<kod>", kabul → "yok". Kod `doubtful-writeoff-balance`, Değersiz sınırı TUR 2'nin (etiket `t251-m2t2`, ana dala girmedi) `writeOffBalanceGuard`'ından
  okundu; tabandaki program bu reddi YAPMIYOR (iptal / iade kabul) — fark yapım aşaması listesine Değersiz sınırı paketiyle girer. Tur 3 kodu değiştirirse eşleme güncellenir.
- Var olan adımların İSTEKLERİ aynı: `degersiz` yalnız yanıttan kimlik okur (okuma hatası yalnız `degersiz_sil` isterse); `fatura_iptal` / `iade` yalnız `neden` anahtarı ekler.
