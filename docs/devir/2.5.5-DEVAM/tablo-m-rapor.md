İSKELET HAZIR: d0d66d622 (02:07 UTC)

# tablo-m raporu (taslak)

## `tablo-b` için iskelet notları (adlar ve biçimler iş emri 3.1'deki gibi; ekler isteğe bağlı parametredir)
- `subNamesOf(store, { banka })`, `glChoices(store, { banka })`: `banka: false` → banka ve POS adı verilmez (2.4.3 C14). Verilmezse ad gelir. Büyük Defter'de: `subNamesOf(store, { banka: ctx.canUser(user, "bank.reports") })`.
- `hesapBaglami(store, { banka })`: Rapor Merkezi kullanıcının yetkisini ikinci parametreyle verir.
- Raporun `build`'i `(query, user)` alır; `ctx.financialStatements()` → `{ compute, inline }`; `compute({ kind: "account-ledger", hesap, cari, from, to })`.
