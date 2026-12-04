# KİLİT TUR 4b-2 — rapor taslağı (adım adım yazılır)

SÜREN KOŞU: komşu test parça 3 (UTC) arka planda — scratchpad/kilit4b2/komsu-utc-p3.log; sonra parça 4 ve İstanbul TZ.

## 0. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)

### 0.1 2.5.1'in GERÇEK koduyla (etiket v2.5.1 = 2525b2f98) yazılmış veri 2.5.2'de açılınca (kanıt docs/kanit/2026-12-04/kilit4b2-sonda251-*.txt; UTC = İstanbul birebir)
| Örnek | Ekran / alan | 2.5.1 | 2.5.2 |
|---|---|---|---|
| S-K3-1 (MHF1 / Borç Yaz / MHF3 / MHA, mahsup 07.01, geriye tarihli bağsız 20.11, kilit 31.12) — mahsup satış faturasından | MHF3 Açık (fatura kartı / Faturalar / Açık Faturalar) | 10.000,00 Gecikmiş | 0 Ödendi |
| aynı | MHA Açık | 10.000,00 Gecikmiş | 0 Ödendi |
| aynı — mahsup ALIŞ faturasının sayfasından | MHF3 Açık | 10.000,00 | 0 |
| aynı | Cari Gecikmiş Borç | 10.000,00 | 0 |
| aynı | Takvim (Vade Takip) | MHF3 10.000,00 | yok |
| S-KS35-6 (S1 400 / A1 alış 150 / kilit / S2 300 / mahsup 17.01; 01.02'de) — iki giriş sayfası | Takvim S1 | 400,00 | 250,00 |
| aynı | Fatura durumu S1 / S2 / A1 | 400 / 150 / 0 | 400 / 150 / 0 (değişmez — karar (5): fatura durumunda alış satışı netlemez) |
| aynı | Cari bakiye / Gecikmiş Borç | 550 / 550 | 550 / 550 (KULLANICIYA SORULMALI 1 — karar örneği 400) |
| S-KLDK-2 (SKF 900 / Mevcut Borç kartı 600 / bağsız 300 / kilit / SKF2 300 / iade 300) | hepsi | SKF2 300 açık, kart 300 | DEĞİŞMEZ — 2.5.1 iadeyi yazarken kartı kayıtta 300'e indirmiş (kayıt verisi); kural yalnız 2.5.2'de yazılan iadede (KULLANICIYA SORULMALI 3) |
| S-KS35-2 (taksitli fatura 900 / tahsilat 300 / kilit / iade 300) | taksit kartı | 600 (01.03 ödendi, 01.04 300 açık) | DEĞİŞMEZ — yazma yolu (kartı küçülten) dosya sınırı dışında (BAŞ MİMAR KARARI GEREKİYOR 2) |

### 0.2 Yeni veride (2.5.2'de yazılan) — taban (t252-k4b2-taban) ↔ yeni, kanıt docs/kanit/2026-12-04/kilit4b2-sonda-taban.txt + yeni sonda
- S-KLDK-2: SKF2 300 açık → 0; cari Gecikmiş 300 → 0; Mevcut Borç kartı ödenen 300 / kalan 300 → ödenen 0 / kalan 600; bakiye 600 (aynı).
- S-K3-1: MHF3 10.000 → 0, MHA 10.000 → 0 (iki giriş sayfasında aynı); Borç Yaz 10.000; bakiye 10.000.
- S-KS35-6: net görünüm (takvim / zil / Vade Takip) S1 400 → 250, S2 150, mahsuptan kesilen 150 Verilen Avans (17.01); Gecikmiş Borç 550 (01.02); bakiye 550.
- S-SONDA-K1 (2.5.1'de kilidi kaldırılmış Fiş 2026-000001, 22.300,00 TL): kilit 31.12.2025'te Kural Farkı Düzeltme 22.300,00 TL'lik İKİNCİ fiş öneriyordu → artık satır yok, "Kural Farkı Düzeltme Fişi (Fiş 2026-000001) artık fazla; yeni düzeltme fişi önerilmez. Fişi aşağıdaki Yazılmış Düzeltme Fişleri'nden Ters Kaydet ile ters kaydedin." Kilitsizken de fazla fiş adıyla söylenir (önceden yalnız "Dönem kilidi yok"). Kısmi fazlada (kilit 31.10.2025: fark 1.100,00) öneri sürer.
- Mutabakat Testi: fiş kilitli dönemdeyken "ön izlemedeki fişi kaydedin" → "fişin yanındaki adımları izleyip ters kaydedin".
- Mahsup Et reddi: yanıta `code` (offset-exceeds-open, offset-exceeds-counter, …); ileti metni aynı.

(sonraki bölümler yazılacak)
