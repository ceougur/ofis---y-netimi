ANA YANIT HAZIR: b28cdeb7d (03:21 UTC) — SIRA 1 (iskelet), 2 (3.2, 3.4), 3 (3.3), 4 (3.10), 5 (3.5–3.9, zemin gelmeden; M20 zemini bekler) bitti; SÜREN KOŞU: iki TZ + dar liste + senaryo-bkt2
İSKELET HAZIR: d0d66d622 (02:07 UTC)

# tablo-m raporu

## Değişen davranışlar (önce → sonra)
- Raporlar › Tüm Raporlar'da yeni bölüm "Mali Tablolar": **Gelir Tablosu** ve **Bilanço** (Önceki Dönem / Cari Dönem; ekran = PDF = Excel). Önce: ekranı yoktu, yalnız hesap ucu vardı.
- Devredilmiş yılın sütunu o yılın arşivinden okunur; Önceki Dönem'in arşivi açılamazsa sütun boş + cümle, Cari Dönem'inki açılamazsa 503 `mali-tablo-arsiv`.
- Bilanço'nun yeni nedenleri: Onay Bekleyen Açılış Kaydı, Sınıflandırılmamış Tahsilat, Önceki Yıl KDV Mahsubu (artık beslenir), KDV Mahsubu Güncel Değil; bilgi satırı Biten Ay Mahsupsuz. İki tabloda: kilitsiz dosyada etkin Kural Farkı Düzeltme Fişi. Gelir Tablosu'nda: alt defter yüzünden hesaplanamayan kalan. TUTAR DEĞİŞMEDİ.
- Mali tabloların iş parçacığı Rapor Merkezi yöneticisinden (en çok 2, aynı iş paylaşılır, kapanışta gerçekten biter).
- Çek / Senet Portföyü, Çek / Senet Hareketleri, Stok Hareketleri: karışık listede yön / tür başına TOPLAM. Önce: karışıkta TOPLAM yoktu.
- Yevmiye'de "Hesap" süzgeci; Defter Türü sorusu (bir kez); ağır raporda "Kayıtlar değişti" satırı.

# tablo-m raporu (taslak)

## `tablo-b` için iskelet notları (adlar ve biçimler iş emri 3.1'deki gibi; ekler isteğe bağlı parametredir)
- `subNamesOf(store, { banka })`, `glChoices(store, { banka })`: `banka: false` → banka ve POS adı verilmez (2.4.3 C14). Verilmezse ad gelir. Büyük Defter'de: `subNamesOf(store, { banka: ctx.canUser(user, "bank.reports") })`.
- `hesapBaglami(store, { banka })`: Rapor Merkezi kullanıcının yetkisini ikinci parametreyle verir.
- Raporun `build`'i `(query, user)` alır; `ctx.financialStatements()` → `{ compute, inline }`; `compute({ kind: "account-ledger", hesap, cari, from, to })`.
