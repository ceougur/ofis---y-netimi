# 2.5.4 HAZIRLIK — Ödeme Hatırlatma (WhatsApp): vadesi geçmiş FATURA da sayılsın — TASARIM NOTU

Yalnız okuma (22.12.2026). Kod ağacı `/root/destek-ortam/ana-yk/son3` (1b62dd023). Hiçbir program / test / ölçüm KOŞULMADI; "bugün şöyle yapar" cümleleri koddan ve var olan test beklentilerinden.
Kısaltma: Q = `server/lib/whatsapp/queue.mjs`, A = `server/routes/accounts.mjs`, W = `server/routes/whatsapp.mjs`, T = `docs/devir/C5C-ILKE-TASLAK.md` (kullanıcı ONAYLI, 27.11.2026 12:01).

**Üç satırda:** (1) Kural zaten karara bağlı; eksik olan yalnız kodu (Ç5-C). (2) Yalnız "tutarı değiştir" yaması TUZAK: tedarikçiye, icradakine ve söz verene daha çok ileti yollar. (3) Sırayı yalnız okur; "biner"
kalabilmesi için iki komşu iş (devirde gönderimi durdurma, yeni kart sınırı) dışarıda kalmalı.

## 1. KÖK NEDEN
- Q:145-150 `overdueOf`: tutar = `totals.overdue`, vade = açık taksit kartlarının `plan.next`'i. İkisi de yalnız TAKSİT; kartı olmayan caride `dates` boş → null → Q:548 "Gecikmiş Borç Yok".
- `totals.overdue` bilerek ESKİ anlamda: A:171-182 `waOverdueOf` (kapalı kart atlanır :174, taksitlendirilmemiş kalan düşülür :177); A:333-336 yorumu "WhatsApp Ödeme Hatırlatma Ç5-C'ye kadar bunu okur".
- Cari kartındaki **Gecikmiş Borç** ise tek borç sırasından: A:97-101 `tykTotals` → `overdueDebt`, `overdueDebtCount`, `overdueSince`, `promiseUntil`, `promiseActive`; hesap `server/lib/obligation-queue.mjs`
  `overdue(day)` (:2045-2050): vade < gün, tutar = Σ(kalan − şüpheli).
- Yani doğru sayı WhatsApp'ın okuduğu iki nesnede de HAZIR (önizleme A:365-378 `waFacts`, gönderim anı A:336 `detail`); yalnız okunmuyor. v2.5.2'de `overdueOf` birebir aynı (v2.5.2 Q:145-150) → gerileme değil, ertelenmiş iş.
- Şüpheli payın iletide kalması aynı kökten: kart görünümünün gecikmişi `item.remaining`'i şüpheliyi düşmeden toplar (`server/routes/plans.mjs` ~:300-349); tek borç sırası düşer.
- `eligibility` (Q:541-550) carinin türüne, şüpheli kaydına ve Ödeme Sözü'ne HİÇ bakmıyor → S93, S7, S52 kararları bugün uygulanmıyor.

## 2. EN KÜÇÜK DÜZELTME
### 2.1 "Sırayı yalnız OKUR" bugün de DOĞRU (bu notun kapsamıyla)
- Okur: `waFacts` (önizleme / başlatma, Q:583) ve `detail` (gönderim anı, Q:~1594) → cari kartındaki Gecikmiş Borç ile AYNI alan.
- Yazar: `wa_batches`, `wa_jobs` (Q:819-840), makine defteri (`ledger.openBatch`, `ledger.claim` Q:1673), denetim izi. Cariye, faturaya, karta, deftere, tek borç sırasına YAZAN adım okuduğum bölümlerde YOK
  (Q'nun tamamı okunmadı).
- **İKİ İSTİSNA — pakete girerse "hazırsa biner" DÜŞER:** (a) S-C5C-9 "Durduruldu (Devir)" → devir kodu; (b) S-C5C-4 / SK-57 / SK-58 yeni kart sınırı → `plans.mjs:834` `uncoveredDebt` (para kuralı; 2.5.5'e yazılı iş).

### 2.2 Değişenler
| Yer | Değişiklik |
|---|---|
| Q:145 `overdueOf` | `{ dueDate: totals.overdueSince, amount: totals.overdueDebt }`; ≤ 0,005 → null. Alan HİÇ YOKSA (A:371: `store.inTransaction` iken sıra okunmaz) "borç yok" sayılmaz, hata verir (ders 4) |
| Q:541 `eligibility` | numaradan sonra, "Gecikmiş Borç Yok"tan ÖNCE, yalnız hatırlatmada: Tedarikçi (`type === "supplier"`) → Şüpheli Alacağı Var → Ödeme Sözü Var (`promiseActive`) (T 2.5 sırası). Aynı işlev gönderim anında da çalışır (Q:~1599) → 5.3–5.5 kendiliğinden |
| A:365 `waFacts` | şüpheli kaydının kalanı YOK (yalnız `doubtfulQueue`). Q `plan()` başında TEK toplu okuma: `server/lib/bank/doubtful.mjs:992` `doubtfulOpenByAccount` (cari listesi de bunu okuyor, A:536). Kişi başı `summary` YOK (ders 47). Gönderim anında `detail().doubtful` (A:343) |
| W:88, W:145; `client/assets/hof-whatsapp.js:27, :40` | elle metin aynı sayıdan: "N taksit" → "N kalem"; şablon adı "Geciken Taksit" → "Gecikmiş Borç" (T 3.5). Tedarikçi için Soru 3 |
| `client/assets/hof-whatsapp-api.js:166-183` | yeni nedenler listede kendiliğinden görünür; "Yine de Ekle" kutusu + iki bilgi satırı (TAM) |

**DEĞİŞMEZ:** dönem anahtarı (`donem.mjs` `gun|<gün>`), R3 / Zaten Kuyrukta / Sonucu Belirsiz, {{5}} = bütün bakiye (Q:1793; S-C5C-10 = A), `totals.overdue` alanının anlamı (başka testler okur), Ekstre'nin "aynı ileti" kuralı.
**Meta şablonu DEĞİŞMEZ, yeniden onay GEREKMEZ:** gövde "{{3}} vadeli {{4}} tutarında ödemeniz bulunmaktadır" (`templates.mjs:54`) — içinde "taksit" yok. Girdideki "ileti metni 'taksit' yerine 'borç' der" yalnız elle (wa.me) metin içindir.

### 2.3 İki seçenek
- **DAR** — 2.2'nin ilk dört satırı. Göç yok. Bedeli: şüpheli ve sözlü kişiye hatırlatma hiçbir otomatik yoldan gidemez (S7 / S52 "istenirse elle seçilir" ve ilke 4 "ÇIKMAZ yok" karşılanmaz); "Yine de Gönder" de
  şüpheli / sözlü kişiyi eler → S16 ve S-W21-1 = A ile ÇELİŞİR (`sendAnyway` Q:941 → `createBatch` → aynı `eligibility`).
- **TAM (ÖNERİ)** — DAR + (i) "Yine de Ekle" (S-C5C-7 = A); (ii) "Yine de Gönder" hatırlatmada GÜNCEL tutarla (S-C5C-8 = A): bugün `inheritContent` (Q:928-939) türe bakmadan donmuş `params_json`'ı devralıyor → hatırlatmada devralınmaz;
  onay penceresinde etiket adı; (iii) bilgi satırları: "vadesi yazılmamış kalem yüzünden listeye giren N kişi" (S-C5C-1 eki), "bu seçimde N cari yeni" (T 7.2). (ii) göçsüz çözülür; elle izi göç ister.
- Elle izi: işe AŞTIĞI ETİKETLER yazılır (yalnız evet / hayır değil) — S-W21-2 = A: elle seçim yalnız işaretlendiği andaki etiketi aşar, sonradan gelen etiketle atlanır. Tedarikçi bu izle AŞILMAZ (S-C5C-3 = A).

### 2.4 Eski / devredilmiş dosya, göç
- Kime ve tutar her okumada yeniden hesaplanır → 2.5.2 / 2.5.3 ile oluşmuş, güncellenmiş ya da devredilmiş dosyada ek iş YOK.
- **GEÇERSİZ (BM-254-SEMA, 22.12.2026): 2.5.4'te göç YOK; elle izi `wa_jobs`'un var olan JSON alanında saklanır.** Eski öneri: TAM'da tek göç: `wa_jobs`'a boş varsayılanlı bir sütun (son göç bugün 68 — `migrations.mjs:1972`; numarayı ana oturum verir, D paketleri de isteyebilir). Eski işte boş = elle seçilmemiş (güvenli yön: ileti gitmez).
- Kuyrukta bekleyen eski iş gönderim anında yeni kuralla değerlendirilir (T 7.3); `prepared_at` dolu işin metni donuk kalır (Q:1777-1783) → eski tutarla gidebilir (T 5.2'ye uygun).

### 2.5 KİME KAÇ KEZ
- Dönem kaydı taksit kartına DEĞİL **cariye** bağlı: makine defteri `claims(company_id, account_id, kind, period_key)` (`defter.mjs:51-57`), hatırlatmada `gun|<gün>`; kuyruk denetimi günsüz `["hatirlatma"]` (`donem.mjs:108`).
- Bir toplu işte cari başına tek iş (Q:826). Fatura eklenince aynı cariye aynı gün ikinci ileti KENDİLİĞİNDEN çıkamaz; tutar değişse de "Daha Önce Gönderildi" sorulur (T 4.1), yalnız kullanıcı "Yine de Gönder" derse gider.
- Önceden var, değişmez: aynı telefonlu iki cari ya da iki şirket ayrı ileti alır (T 9.1). Alıcı artacağı için daha sık görülür. Elle (wa.me) gönderimler ayrı tabloda (`message_sends`, W:182); makine defterindeki R3'ün onları saymadığı koddan ÇIKARIM (R3 yalnız `claims` okur, `defter.mjs:186-193`).
- Şüpheli payın iletide kalması kaç kez'i etkilemez, TUTARI etkiler ve karara AYKIRIDIR: 3.1 "şüpheli alacağa alınan kısım hariç", S7 = A, S17 = A.

### 2.6 VERİLMİŞ KARARLAR — yeniden SORULMAZ
| Karar | Sonuç |
|---|---|
| T 1.1, 3.1 (22.11, 27.11) | Borcun kaynağı ne olursa olsun; tutar = Gecikmiş Borç |
| S-C5C-1…10 = A (27.11 12:01) | vadesiz ertesi gün girer · Diğer türü gider · tedarikçi hiçbir yoldan · yeni kart sınırı AYRI tur · kuyruktayken söz / tedarikçi → Atlandı · Yine de Ekle · Yine de Gönder güncel tutar · Durduruldu (Devir) · bütün bakiye |
| S-W21-1/2/3, SK-56/57/58 = A (27.11 17:01) | sözlü kişiye Yine de Gönder gider · iz yalnız o günkü etiketi aşar · 2. denemede şüphesiz tutar · sözlü kalem ödenince söz biter |
| S7, S7-a/b, S16, S17, S22, S23, S29, S34; S52, S72, S73; S93; S220 | şüpheli · söz (günü dahil) · tedarikçi · Borçta Kalsın |

Girdi dosyasının iki cümlesi bu yüzden ESKİ: "Kural değişikliği → kullanıcı kararı (ders 43 / 45)" ve "Müşteri hâlâ borçlu olduğu için tutarın iletide kalması savunulabilir; karar 2.5.4'te" — ikisi de 27.11'de ve S7 / S17 ile karara bağlanmıştı.
AÇIK olanlar: yalnız §7'deki üç soru + §5'teki uç durum.

### 2.7 Taslağın ESKİYEN yerleri
| Taslağın cümlesi (AYNEN) | Bugünkü kod |
|---|---|
| "Bugün Ödeme Hatırlatma yalnız **taksit kartlarının** gecikmişine bakıyor" | Doğru, ama 2.5.3'ten beri kartın kendi hesabı değil GÖSTERİLEN dağılım (A:164-182) |
| "Bakiyesi sıfırlanmış (karta bağlanmadan tahsilat yapılmış) müşteri de bugün 600 TL alıyor" | Artık almaz: bağsız tahsilat dağılımda düşer (A:166-170; `test/p1f-whatsapp-gecikmis-253.test.mjs` W2) |
| "bugün "600,00 TL … bakiyeniz 100,00 TL (Alacaklı)" GİDİYOR" | İadeyle alacaklı olan elenir (aynı test W1); Alacak Yaz ile olan örnek DOĞRULANMADI |
| "bugün 6 kişiye gidiyor, **bunların 4'ü yanlış**" | Büyük olasılıkla 2'si kaldı (icradaki, söz veren); yeniden ÖLÇÜLMEDİ |
| "**68,1 milyon TL'den 157,0 milyon TL'ye**", "742 kişide tutar artar, 106 kişide azalır" | 2.5.0 kodunun ölçümü; kullanıcıya yeniden gösterilecekse 2.5.4 adayında ölçülür |
| "## 7. Sürüm Geçişi (2.5.0 → 2.5.1)" | 2.5.3 → 2.5.4; kural aynı |
| "devir başlarken o şirketin süren ve duraklatılmış toplu işleri "Durduruldu (Devir)" olur" | KODLANMADI: `server/app.mjs:346-347` devirde bilerek durdurmaz; işler yeni yıla "aynen" (`lib/devir/apply.mjs:50`). Ama ön denetim kullanıcıya "Durduruldu (Devir) olur ve kendiliğinden sürmez" DİYOR (`lib/devir/preflight.mjs:573`) → bugün YANLIŞ cümle (Soru 2) |
| 3.6: "bugün 600'lük yeni kart REDDEDİLİYOR" | `uncoveredDebt` (`plans.mjs:834-847`) hâlâ kartın kendi hesabını okuyor; sayı DOĞRULANMADI. Bu paketin işi değil |
| `pc5c-rapor.md`: `whatsapp.mjs:83, :140`; `accounts.mjs:257-265` | bugün W:88, W:145; A:365-379. Q'nun numaraları aynı |

## 3. KOMŞULAR
Aramalar: `grep -rnE "totals\??\.overdue\b|overdueInstallments|waOverdueOf|overdueOf\("` (server, client/assets, test) ve `grep -rlE "kind: ?\"reminder\"|odeme_hatirlatma|Gecikmiş Borç Yok|waFacts|Vadesi geçen|whatsapp/targets" test`.
- `totals.overdue`'nun üretimdeki okuyucuları: Q:146 ve W:145 (A:180'in yorumu da bunu söylüyor). Alan kaldırılmaz.
- **BEKLENTİSİ DEĞİŞECEK (ders 28; yeşili görülmeden teslim yok):**
  - `test/p1f-whatsapp-gecikmis-253.test.mjs` K2 (taksitsiz kart 800) ve K3 (Borçta Kalsın 600): bugün "Gecikmiş Borç Yok" bekliyor → karar 1.1 ve S220 ile GİDER. W1 / W2'nin SAYILARI aynı kalmalı; W2'nin "2 taksit" metni "2 kalem" olur.
  - `test/whatsapp-w2-cekirdek-248.test.mjs:172` "Taksitsiz Borçlu" 500 → gider (:165'teki erken gün denetimi aynı kalmalı).
  - `test/whatsapp-onizleme-olcek-248.test.mjs:26, :176-180` (eleme alanları + taksitsiz borçlular); `test/whatsapp-elle-alici-249.test.mjs:97-98, :230` ("2 taksit" metni).
  - `test/tyk-api-250.test.mjs:71` eski alanın DEĞERİ: aynı kalmalı.
  - Uçtan uca: `senaryo-whatsapp-gonder-248.mjs:208-212` (dört kişi "Gecikmiş Borç Yok"), `senaryo-is-akisi-248.mjs:566-576` (S10).
- **Aynen yeşil kalacak:** whatsapp-213, whatsapp-w3-ekstre-248, whatsapp-w3-saklama-250, whatsapp-tur3-250, whatsapp-t2-5/t2-6-248, whatsapp-t6-e2-248, whatsapp-dk5, dk8, dk9, whatsapp-w2-veri, w2-onbellek-249, ks413-iade-taksit-253,
  devir-p345e-matris-253 (WhatsApp hedefleri devirli = devirsiz), devir-d4b1-sinif, izt4-s255-bagli-odeme-250, mi2-tek-numara-251, iade-kesinti-tarama-249, senaryo-whatsapp-sablon-248, senaryo-bkt1-cari-252.
- Göç / yeni test dosyası eklenirse: sema-kapisi-bs7, geri yükleme testleri, devrin tablo sınıflaması (`plan-reader.mjs:50`), lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci (ders 10, 58).
- **Zorunlu (ders 60):** mutabakat ve güvenilirlik — sıra değişmediği için sayılar AYNI çıkmalı; çıkmazsa "yalnız okur" iddiası yanlıştır, paket binmez.
- Kâhin: `npm run test:kahin-cari` (Ç5-C'yi bekleyen senaryolar d63, d64, d65, d66; d64 kart sınırıdır, AÇIK KALIR) + muhasebe sürücüsünün "uygulanmadı — Ç5-C" satırları (`muhasebe-surucu/karsilastir.py:383, :910-921`; `program.mjs:1381-1383` söz eşlemesi yok).
  **WhatsApp kâhini (`test/bagimsiz/whatsapp-248/surucu.mjs`) CI'de ve package.json'da YOK → elle koşulur.** Kurallar kâhine 27.11'de işlendi; yeni kâhin turu yalnız §7 yanıtı kuralı değiştirirse.
- Hız (ders 53): 2.000 carilik önizleme önce / sonra aynı veri kopyasıyla. Ek maliyet beklentisi tek toplu şüpheli okuması; ölçülmedi.

## 4. KABUL HÜCRELERİ (bugün = 08.10.2026; beklenen KARAR METNİNDEN)
Her "gider" hücresinde ayrıca: {{4}} = cari kartı Gecikmiş Borç, {{3}} = en eski gecikmiş açık kalemin vadesi.

| # | Veri | Beklenen (kaynak) | Hangi yanlış kod geçerdi → neyle yakalanır |
|---|---|---|---|
| H1 | Yalnız fatura 900, vade 20.09 | gider, 900 / 20.09 (1.1) | `plan.next`'i okumayı sürdüren → null döner, kırmızı |
| H2 | Kart taksiti 600 (vade 05.09) + fatura 500 (vade 30.08) | 1.100 / 30.08 (3.1, 3.2) | tutarı düzeltip vadeyi karttan alan → 05.09 yazar |
| H3 | Fatura 900 (20.09), 350'si ödenmiş | 550 / 20.09 | belge tutarını yazan → 900 |
| H4 | Borç Yaz 500, vade 01.10 | 500 / 01.10 | "fatura + kart" diye ayrı toplayan → elenir |
| H5 | Faturaya bağlı kart, Borçta Kalsın ile kapalı, 05.09 ve 05.10 (2 × 300). Mevcut Borç kartında kalemin vadesi kapanışın ertesi (`plans.mjs:839-840` yorumu) → bu hücrede KULLANILMAZ | 600 / 05.09 (3.3, S220) | kapalı kartı atlayan → elenir; iki kez sayan → 1.200 |
| H6 | Fatura vadesi BUGÜN 600 | "Gecikmiş Borç Yok" (1.2) | `<=` kullanan → gider |
| H7 | Dün kesilen vadesiz 750 + bugün kesilen vadesiz 120 | 750 / 07.10 (S-C5C-1 = A) | bugünküyü de sayan → 870 |
| H8 | Tedarikçiye 1.000 avans, dün | "Tedarikçi" (S93) | yalnız tutarı değiştiren yama → 1.000 GİDER (asıl tuzak) |
| H9 | Diğer türü, 300 gecikmiş | gider, 300 (S-C5C-2 = A) | yalnız Müşteri'ye izin veren → elenir |
| H10 | 900 gecikmiş, 300'ü şüpheli (şüphelinin vadesi 05.08, kalanınki 05.09) | otomatik "Şüpheli Alacağı Var"; Yine de Ekle ile 600 / 05.09, bakiye 900 (S7, S17, 3.2, S-C5C-10) | şüpheliyi yazan → 900; vadesini sayan → 05.08; bakiyeyi kırpan → 600 |
| H11 | 700 gecikmiş, söz bugün / söz dün | bugün "Ödeme Sözü Var", dün olan gider 700 (S72) | `>` kullanan söz gününde yollar |
| H12 | Sözlü 300 ödendi, başka 200 gecikmiş | gider, 200 (SK-56) | sözü cari üzerinde saklayan → elenir |
| H13 | H1 kuyrukta; işçi çalışmadan 250 öder / söz verir / türü Tedarikçi olur / şüpheli açılır | 650 gider / Atlandı + o neden (5.2–5.5) | elemeyi yalnız önizlemede yapan → hepsi 900 gider |
| H14 | H1 sabah gitti (900); öğlen yeni 400 gecikti; aynı gün, sonra ertesi gün | aynı gün "Daha Önce Gönderildi"; ertesi gün 1.300 (4.1) | anahtara tutar / kalem katan → aynı gün ikinci ileti |
| H15 | 1.000 Sonucu Belirsiz, 400 ödendi, Yine de Gönder | 600 (S-C5C-8 = A) | donmuş içeriği devralan → 1.000 |
| H16 | Söz için "Yine de Ekle"; kuyruktayken şüpheli açılır | "Atlandı — Şüpheli Alacağı Var" (S-W21-2 = A) | izi evet / hayır tutan → gider |
| H17 | H8'in tedarikçisi elle (wa.me) metinde | Soru 3'ün yanıtı | — |
| H18 | H1, H2, H5, H10, H11 devredilmiş dosyada (gün 15.01) | aynı günde devirsiz eşiyle birebir: neden, tutar, vade | açılış satırının günü (01.01) vade sayılan → {{3}} farklı |
| H19 | H1 v2.5.3 koduyla kuyruğa (elenir) + kart 600 gönderildi; aynı gün 2.5.4 | H1 yeni gönderimde gider; kartlı kişi "Daha Önce Gönderildi" (7.1) | defteri sürüme bağlayan → ikinci ileti |
| H20 | Var olan W1 / W2 (P1f) | W1 "Gecikmiş Borç Yok"; W2 600, 2 kalem, 01.03.2027 | tek borç sırası yerine kart toplamı okuyan |

Değişmez testi (kalıcı): bütün türlerdeki cariler için önizleme {{4}} / {{3}} = cari kartı. Eski kodda kırmızı olması beklenenler: H1–H5, H7, H9 (borç taksit dışıysa), H10–H13, H15; H8 yalnız nedeniyle kırmızı (bugün "Gecikmiş Borç Yok").

## 5. RİSK
- Para defteri: DÜŞÜK (yazma yok). **Dış dünya: ORTA** — yanlış kişiye giden ileti geri alınamaz; en büyük tuzak H8. Tutar ve elemeler AYNI commit'te birleşir, ayrı ayrı alınmaz.
- Güncellemeden sonra alıcı kümesi ve tutarlar habersiz büyür (eski ölçüm: 742 kişide artış) → T 7.2 bilgi satırı ve sürüm notu cümlesi teslimin parçası.
- `overdueDebt` alanı olmayan okuma yolu herkesi SESSİZCE eleyebilir (§2.2 birinci satır) → açık hata + test.
- Çakışma: `accounts.mjs`, `migrations.mjs` ve sürücü dosyaları D1 / D1b / D4 ile ortak olabilir. D1 şüpheli payı devirli dosyada yeniden düzenliyor → H10 / H18 D1 birleştikten SONRA bir kez daha koşulur.
- Uç, iki okumaya açık: sözlü kalem KISMEN ödenirse söz sürer mi? Kod bugün "sürer" der (A:99, açık kalemde söz var). Karar metni yalnız tam ödemeyi söylüyor. Öneri: uç durum böyle kalsın (BİLİNEN SINIR); H12'ye girmesin.

## 6. SÜRE VE BİNME KOŞULU
- DAR ~1 gün; **TAM ~2–2,5 gün** (kod + testler ~1; WhatsApp ve cari kâhini karşılaştırması, sürücü eşlemesi ~yarım; tam test, ekran yürüyüşü, dar kontrol, olası bir düzeltme ~yarım–1). Dayanak: §2.2 / §3 dosya sayısı ve benzer
  WhatsApp turlarının düzeni; ölçülmüş süre DEĞİL. Ana hatla aynı 4 çekirdeği paylaşması süreyi uzatır.
- Biner: §2.1'deki iki istisna dışarıda + mutabakat sayıları aynı + kendi dar kontrolü ve tam testi 2.5.4'ün son incelemesinden önce yeşil. Biri olmazsa 2.5.5.
- Kılavuz: tek satır (kime gider, etiketler, Yine de Ekle) + PDF (ders 42). Bugün kılavuzda "kime gider" cümlesi yok.

## 7. KOD ÖNCESİ KULLANICIYA (üç soru)
1. **Kapsam.** A (ÖNERİ): onaylı kuralın TAMAMI — icradaki ya da söz vermiş müşteri otomatik elenir, isterseniz önizlemede "Yine de Ekle" ile gönderirsiniz (örnek: 900 borcun 300'ü şüpheli → 600 yazar). B: önce dar hâli —
   fatura sayılır, bu kişiler elenir, ama onlara programdan hatırlatma yollama yolu sonraki sürüme kalır (~1 gün erken).
2. **Devir sırasında süren WhatsApp gönderimi.** Program devirden önce "gönderim durdurulacak" diyor ama bugün durdurmuyor; kalan kişilere devirden sonra gitmeyi sürdürebilir. Kararınız (27.11) durdurulmasıydı. A (ÖNERİ): durdurma
   2.5.4'ün devir ekranı paketinde yapılır, bu pakette değil. B: 2.5.4'te yalnız cümle düzeltilir, durdurma 2.5.5'te. (Örnek: 40 kişilik işin 25'i kaldı → A: 25'i almamış sayılır, yeni gönderimle gider; B: 25'ine kendiliğinden gider.)
3. **Elle (kendi WhatsApp'ınızdan) metinde tedarikçi.** Tedarikçiye verdiğiniz 1.000 TL avans kartta "Gecikmiş Borç 1.000" görünür. A (ÖNERİ): elle ekstre ve hatırlatma metninde tedarikçiye "Vadesi geçen" satırı yazılmaz (bugünkü gibi;
   "tedarikçiye hiçbir yoldan" kararıyla uyumlu). B: müşterideki gibi "Vadesi geçen: 1 kalem, 1.000,00 TL" yazar.

## 8. OKUNMADI / DOĞRULANMADI
- `queue.mjs`'nin tamamı okunmadı (seçim, plan, eligibility, prepare, createBatch, sendAnyway, işçinin ilgili kısmı okundu). Devir sonrası işçinin süren işi gerçekten sürdürdüğü koddan ÇIKARIM; koşulmadı. Arşivdeki işlerin davranışı okunmadı.
- `obligation-queue.mjs`'nin kalem kurulumu (vade seçimi, söz alanının kaynağı), vadesiz kalemin ertesi gün kuralı bu notta karar metninden; kodda ayrı izlenmedi.
- Devredilmiş dosyada `overdueSince`'in özgün vade olduğu matris testinden varsayım; H18 bunu denetler. D1'in şüpheli satır düzeni okunmadı.
- Cari kâhininin Ç5-C kayıtlarının 2.5.3'teki güncel sayısı, e2e S10'un veri ayrıntısı, önizlemenin güncel süresi.
- Yaygın muhasebe programlarının hatırlatma davranışı (belgeleri okunmadı; dayanak yazılmadı).

## ÖNERİ (kapsam dışı)
- WhatsApp kâhini sürücüsünü CI'ye ekle (bugün yalnız elle koşuluyor).
- Aynı telefonlu iki cariye aynı gün iki hatırlatma: önizlemede bilgi satırı.
