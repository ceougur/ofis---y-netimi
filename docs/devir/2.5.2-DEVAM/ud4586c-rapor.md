# UD #4586 C (BM-UD4586-DVR-1 = A) — rapor (TASLAK)

SÜREN KOŞU: yok (ANA YANIT bitti; KALAN maddeler sırada).

## ANA YANIT (11.12.2026)

Taban b506d2bd0 (önceki ajanın son kodu). Tasarım notu: `docs/devir/2.5.2-DEVAM/ud4586c-tasarim.md` (9de83da10).
Kod + test: d4ef2380e. Kanıt: e6da29017. Yedek dalı: `claude/ajan-252-ud4586c`.

### Devirli B / B2 / K2 — önce (b506d2bd0) → sonra (d4ef2380e)

Kart = Toplam / Kapanan / Kalan (TL); cari örneği: F 3 × 300 taksit (01.02 / 01.03 / 01.04.2027), 01.02 kartla tahsil, Dönem Kilidi K = 31.12.2026, devir 2026 → 2027, iade devirden sonra.

| Hücre | Devirsiz (iki kodda aynı) | Devirli ÖNCE (b506d2bd0, UTC) | Devirli SONRA UTC | Devirli SONRA Europe/Istanbul |
|---|---|---|---|---|
| (c) B — iade 900, başka borç yok | 900/900/0 · açık yok · −300 · gecikmiş 0 | 900/900/0 · açık yok · −300 · 0 (zaten doğru) | 900/900/0 · yok · −300 · 0 | aynı |
| (a) B2 — iade 900, eski borç 1.000 | 900/900/0 · yok · 700 · 700 | **900/300/600 · 01.03 + 01.04 açık · 700 · gecikmiş 100** | 900/900/0 · yok · 700 · 700 | aynı |
| (b) K2 — iade 300, eski borç 1.000 | 900/600/300 · 01.04 açık 300 · 1.300 · 1.000 | **900/300/600 · 01.03 + 01.04 · 1.300 · gecikmiş 700** | 900/600/300 · 01.04 · 1.300 · 1.000 | aynı |
| (b) Alacak Yaşlandırma (K2) | VG 300 · 61–90 Gün 1.000 · Toplam 1.300 | **VG 600 · 61–90 Gün 700 · Toplam 1.300** | VG 300 · 61–90 1.000 · 1.300 | aynı |
| (d) değişmeyen — devirden önce, kilit yokken yazılmış iade 300 (işaret 0) + eski borç 1.000 | 600/300/300 · 01.04 · 1.300 · 1.000 | 600/300/300 · 01.04 · 1.300 · 1.000 | aynı | aynı |

Carinin bakiyesi her hücrede devirli = devirsiz, önce de sonra da (para / bakiye değişmedi; değişen yalnız kartın kapanışı ve gecikmiş borç).

### Koşular (kanıt `docs/kanit/2026-12-11/`)

| Koşu | Sonuç |
|---|---|
| `ud4586c-cekirdek-UTC` (yeni kod) | 4 / 4 geçti, çıkış 0 |
| `ud4586c-cekirdek-EuropeIstanbul` (yeni kod) | 4 / 4 geçti, çıkış 0 |
| `ud4586c-cekirdek-eski-UTC` (b506d2bd0 ayrı kopya, yeni test) | 2 / 4 geçti, çıkış 1 — (a) ve (b) KIRMIZI, beklenen nedenle (yukarıdaki ÖNCE sütunu; devirli kartta 01.03 + 01.04 açık, gecikmiş eksik); (c) ve (d) YEŞİL |
| `ud4586c-ud4586b-dosya-UTC` (test/ud4586b-iade-kart-252, değişmedi) | 29 / 29 |
| `ud4586c-ud4586b-dosya-EuropeIstanbul` | 29 / 29 |

Koşular commit'ten hemen önce, d4ef2380e'nin içeriğiyle (kaydedilmemiş fark = o commit) yapıldı; kanıt dosyalarındaki "commit 9de83da +4 değişmiş dosya" bu yüzden.

### Bağ nasıl çözülüyor

Devirde arşivlenen F'ye devirden sonra yazılan iadenin `original_id`'si boş (F K'da kapanmışsa) ya da `devir-2026-kalem-inv:<F>` (açık kalemse) olur; asıl bağ `archive_refs` satırındadır (src_table 'invoices', field 'original_id', archive_id = F, doc_date = F'nin tarihi). F'nin kartı yeni yıla aynı kimlikle taşınır, `plans.invoice_id` boş, bağı yine `archive_refs`'te (src_table 'plans', field 'invoice_id', archive_id = F); sırada bu kart "devir kartı"dır (ayrı tür, faturasız). Yeni `archiveReturnLinksOf(store, accountId)` (archive-invoices.mjs) bu iki bağı TOPLU iki sorguyla okur: iade → {arşiv faturası, faturanın tarihi}, arşiv faturası → yeni yıldaki kartı. `obligationExtras` / `withExtras` (obligation-input.mjs) eşlemeyi sıranın girdisine koyar — sıra (obligation-queue.mjs) saf kalır, depoya dokunmaz. Sırada iade bağı (`returnOriginalOf`) arşiv başvurusunu da tanır; hedef fatura kalemi yeni yılda yoksa (F arşivde) bağın kendisi atlanır ama kilit kuralına giren iade (işaret 1, F'nin tarihi ≤ kilit) için `ownReturnLinks` uzantısı F'nin taşınan kartında çalışır (`ownCardOf`: arşiv başvurusundan kart); açık kalem varsa bağ eskisi gibi kaleme gider, uzantı kartı yine arşiv başvurusundan bulur. Kural devirsizdeki uzantının AYNISI (S-UD4586-1 = A / S-KS35-2 = A): iade önce faturanın KENDİ kartının açık taksitlerini kapatır, artan en eski borca gider.

### İşaret durumu

b506d2bd0'da arşiv faturasına yazılan iadeye kilit işareti (`lockAwareReturn`) YAZILMIYORDU (işaret, fatura kapsamını okuyan yoldan yazılıyordu; arşiv faturası yeni yılda olmadığından o yol boş dönüyordu) → devirli iade "işaretsiz = kilitsiz yazılmış" sayılıyordu (S-KTA2-1 = B yolu). d4ef2380e: `writeIssued` arşiv faturasına bağlı satış iadesinde işareti aynı kuralla yazar (yeni belge: o anki kilit ve F'nin tarihi; Düzenle: önceki işaret korunur). Taslak yolu değişmedi. Kanıt: (a)(b)(c)'de devirli iade işaret 1; (d)'de (devirden önce, kilitsiz) işaret 0 kalır.

### Ek bulgu — uzantının üst sınırı (devirsiz yola da dokunur)

Çözümleme + işaretten sonra B2 / K2 devirli hâlâ yanlıştı (B2'de 01.03 açık, K2'de 01.03 yerine 01.04 kapanıyordu). İz: kilit ölçüm geçişinde devir açılış kartının ödeme satırı (2027-01-01, kilitten sonra) 01.02'de 0'a kısılıyor, 01.03 kilit havuzuna kayıtlı değil, bu yüzden açılış ödemesi ölçüm geçişinde 01.03'ü "kilide duyarsız" kapatıyor ve bu kapanış `caps.fixed`e giriyor; uzantı üst sınırından `fixed` düşülünce 01.03'e yer kalmıyordu. Düzeltme: uzantı kendi üst sınırını kullanır (`ownReturnCap` = tutar − kilitli kapanış − kilit payı; `fixed` düşülmez). Bu değişiklik ownReturnLinks bölgesinde ve DEVİRSİZ yolu da kapsar: devirsizde kilitten sonra kartla ödeme (K+1 tarihli) olan veride b506d2bd0 iadeyi 01.03 yerine 01.04'e düşürüyor olabilir — KALAN'da ek hücre olarak ölçülecek (sonuç aşağıda).

### DOSYA SINIRI yorumu (BAŞ MİMAR'a gösterilmeli)

İzinli listede `server/lib/obligation-input.mjs` yok; iki satır eklendi (import + `archiveReturns` alanı). Gerekçe: sıra saf işlevdir (depoya erişmez), toplu okuma ancak girdi kurucusunda yapılabilir; bütün sıra çağrıları `withExtras`'tan geçtiği için tek yer burası. Alternatif (sıranın içinde okuma) saflığı bozar. Baş mimar onaylamazsa aynı okuma her çağrı yerinde tekrar edilmek zorunda kalır (6 yer).
