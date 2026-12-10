# DAR KONTROL dk-s7 — SÜRDÜRME PLANI 7. ADIM BİRLEŞİMİ (taslak)

Kapsam: t252-s7-oncesi (476cae1d2) .. t252-s7-d (c319431b4) + 595a76c3d, 6b9b79fff, d87eea1ed.
Yöntem: bulgu yalnız betikle gerçek programda zorla üretilince yazılır; betik ve ham çıktı docs/kanit/2026-12-10/dk-s7/.

SÜREN KOŞU: yok (17:12 UTC)

## BULGULAR

### B1 — DÜŞÜK (kullanıcı kararıyla çelişen devirli ≠ devirsiz; para etkisi yok): devredilen yılda YALNIZ para tutarı olmayan hareketi (iptal edilmiş fatura) olan cari devirli dosyada SİLİNİYOR
- Yer: server/lib/devir/apply.mjs:545-551 (1b, `mark.moved ||= Boolean(account.borcMinor || account.alacakMinor)`) → server/lib/account-movements.mjs (devirYillari yalnız archive_refs 'accounts' satırından) → server/routes/accounts.mjs deleteBlock.
- Betik: docs/kanit/2026-12-10/dk-s7/e-cari-silme.mjs (v2.5.1 gerçek verisi ktaiade-v251 + API'den Q: 20.12.2026 satış faturası 120 TL, sonra İPTAL; R: 20.12 fatura 120 + 21.12 nakit tahsilat 120). Devirsiz eş: Dönem Kilidi K; devirli: programın kendi devri (kuru + takas + yeniden açılış).
- Çıktı (yeni kod, Europe/Istanbul ve UTC aynı): devirsiz Q → DELETE 409 account-has-movements ("1 fatura / makbuz (taslak ve iptal dahil)"), DB deleted_at boş; devirli Q → DELETE 200, DB deleted_at DOLU. R iki dosyada 409 (KTA-2 (g) düzeltmesi R sınıfında çalışıyor; ileti dört alanlı). Ham: e-cari-silme-yeni-Istanbul.json, e-cari-silme-yeni-UTC.json.
- Kök neden: 1b işareti 'hareket'i ≤K BORÇ / ALACAK TUTARI ile ölçüyor; devirsizdeki silme reddi ise sayaçla (iptal / taslak fatura, mahsup, kart, çek, şüpheli, fiş) ölçüyor. Tutarı olmayan ≤K iz (iptal edilmiş / taslak fatura; muhtemelen tutarsız kart / silinmiş kayıt) arşive gidiyor, yeni yılda iz kalmıyor.
- Eski kod: t252-s7-oncesi'de de devirli Q 200 (ve R de 200 — KTA-2 (g) öncesi); GERİLEME DEĞİL, KTA-2 (g) / KTA-HAZIR 1b düzeltmesinin kapsamadığı sınıf. v2.5.1: devir yok (uygulanmaz). Ham: e-cari-silme-eski-Istanbul.json.
- Etki: para / defter yok (arşiv kendi cari tablosunu taşır). S-KTAH-2 = A'nın 'devirli = devirsiz' cümlesine aykırı; tür değiştirme Q'da iki dosyada da serbest (tutarlı).
- En küçük düzeltme: 1b'de 'moved' ölçüsü devirsiz silme reddinin sayacıyla aynı olsun (≤K kaynak dosyada accountMovements(store, cari).total > 0 — ya da en az ≤K fatura sayısı (iptal / taslak dahil) eklenir). İş: birleşik düzeltme turu ya da (para etkisi olmadığı için) BİLİNEN SINIR — ana oturum karar verir.

## (a)–(m)
- (a) DENENDİ (2) — eski sürümlerin GERÇEK koduyla üretilmiş 22 depo fikstürü (2.0.12, 2.4.8, 2.4.9 kilitli / kilitsiz 26 dosya, 2.5.0, 2.5.1) × iki TZ, okuma uçları (cari kartı, ekstre, iade arama, fatura ayrıntısı, kart, 64 Rapor Merkezi raporu, mizan, Mutabakat, KDV, banka, vade): eski ↔ yeni farkı YALNIZ boş 'devirRole', 'sirayla' nesnesi ve açılışta her seferinde yeni üretilen kimlikler (kta-x-v251'de banka-pos-hareketleri raporunda aynı günlü iki satırın sırası rastgele kimliğe bağlı — iki kodda da; aşağıda DOĞRULANMADI). Betik l-dok.mjs / l-kos.sh / l-karsilastir.py, ham l-eski-yeni-fark.txt.
- (a) DENENDİ (1) — a-devirsiz.mjs (yazma yolları: banka + POS 3 taksit, kasa açılışı, 4 cari, stok, satış / alış faturası, kilit öncesi / sonrası iadeler (kilit günü+57..+59), kart planı + tahsilat, POS ile ödenen fatura, POS mahsubu 06-20 / 07-20, KDV mahsubu Şubat–Mayıs, Dönem Kilidi 31.05, aynı gün tahsilat + iade (ders 31), kilitten sonra satış / stok çıkışı / tahsilat) eski (476cae1d2) ↔ yeni (c319431b4) × UTC / Europe/Istanbul; 121 uç (cari başına kart / ekstre / Rapor Merkezi ekstresi / iade arama, fatura başına ayrıntı, 64 Rapor Merkezi raporu, mizan, defter, Mutabakat, KDV, banka, mali tablolar). Adım günlükleri iki kodda AYNI (hepsi 200), farklar YALNIZ: rastgele kimlik (ettn, eventId, banka hesap kimliği), Mutabakat süresi, KDV Mahsup'ta yeni 'sirayla' nesnesi, cari kartında boş 'devirRole' alanı. Kilitli devirsiz dosyada Mutabakat iki kodda ok:true (yeni 'party:accounts-at-lock' yanlış alarm vermedi). Ham: a-kos.log, a-fark-tam.txt, a-eski-UTC.json.gz, a-yeni-UTC.json.gz.

- (d) DENENDİ — d-arsiv-iade-duzenle.mjs: devirden sonra geçen yılın faturasına satıştan + alıştan iade (testlerde yalnız yazım var) → Düzenle 1 → 2 (200), Düzenle 3 (400 return-exceeds, aynı ileti), iki iadenin İptali (200); her adımda bakiye, Açık Faturalar, stok, iade edilebilir miktar, Mutabakat devirli = devirsiz (fark yalnız kartın originalId biçimi 'arsiv:2026:…'). Ham d-arsiv-iade-duzenle-Istanbul.json.
- (e) DENENDİ — e-cari-silme.mjs: B1.
- (g) DENENDİ (yeni denetim) — g-tara.mjs / g-kos.sh: 45 eski sürüm fikstürü × (kendi kilidi, 30.06.2026, 31.12.2026 kilidi) programın Mutabakat Testi: 'party:accounts-at-lock' HİÇBİRİNDE çıkmadı; bozuk denetim listesi eski ↔ yeni 135 koşunun hepsinde AYNI (yalnız eski kilitli dosyada kilit yeniden konunca 'ledger:rule-diff' — iki kodda da). Ham g-yeni.jsonl, g-eski.jsonl.
- (l) DENENDİ — aynı fikstürler v2.5.1 kodu ↔ yeni: para farkı YALNIZ önceki 2.5.2 turlarının bilinçli değişiklikleri (kta-x-v251: POS İade 100 TL'nin vade satırı faturanın gecikmişine katılıyor 18.400 → 18.500, toplam aynı — S-SUR-1 = B; d4a6-v251 / kta2-g1: Excel kartında ödenmiş kısmın cari satırı yükleme gününden Kayıt Tarihi'ne, 'collectedOn' alanıyla); hepsi t252-s7-oncesi'de de aynı (bu birleşimden gelmiyor). Ham l-v251-yeni-fark.txt.

## DOĞRULANMADI / DENENMEYEN / SONRAKİ SÜRÜME
- DOĞRULANMADI (b): devrin kendi koyduğu Dönem Kilidi K'nin DENETİM İZİ yok (apply.mjs:525 setLock, audit yok) → devirli dosyada alış iadesinin 'yazıldığı andaki kilit' (returnBondGate → lockAtOf) '' okunuyor (devirsiz eşinde K); geçen yılın faturasına satış iadesinin işareti de null. Ölçüm b-devir-kilit-izi.mjs: devirsiz iz 1 satır / alış yazım kilidi 2026-12-31; devirli iz 0 / ''. Sayıya yansıyan bir veri BULAMADIM (devirli dosyada hedef zaten K açığı kadar olan devir kalemi; ktaiade testleri ve d-arsiv-iade-duzenle eşit) — bulgu değil, komşu riski.


## OKUNAN DOSYALAR (bağımsızlık denetimi)
- docs/devir/2.5.2-DEVAM/dk-s7-istem.txt, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/DEVIR-PLANI.md (1–160), CLAUDE.md
- ürün farkı (server, client) t252-s7-oncesi..t252-s7-d
- test/devir-ktaiade-b-iade.test.mjs (baş), test/fixtures/devir-d4a-yeni-yil.mjs, test/banka-210-ortak.mjs ve test/fixtures/devir-d4b1-ortak.mjs dışa aktarımları
