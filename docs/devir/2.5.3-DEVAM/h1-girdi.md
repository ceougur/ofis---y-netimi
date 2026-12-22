# H1 — Banka 'Diğer İşlem' hesap kutusu (H-1) + F-7 ipucu — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/h1-uret.py)

## 1. Planın ortak kuralları (C.0) — docs/devir/2.5.3-PLAN-TASLAK.md satır 182–190

### C.0 Her pakette ortak kurallar (görev metnine AYNEN)
- AJAN KOŞAR, yalnız: değişen alanın testleri; eski kodda kırmızı (ders 7; eski kod AYRI kopyada — ders 23 / 51); para çekirdeğinde 3–5 mutant.
- AJANA VERİLMEZ (ana oturum / CI): tam `npm test`, uçtan uca yığını, komşu taraması, ikinci saat diliminde geniş koşu, tohum / mutabakat,
  kâhin karşılaştırması, gerçek veri, hız ölçümü.
- ANA YANIT ≤ 90 dk: düzeltme + çekirdek testler + eski kod kırmızısı commit'lenip yedek dalına (`claude/ajan-253-<ad>`) gönderilir; ana oturum o
  commit'ten yeniden koşuya paralel başlar; kalan maddeler süre hedefiyle; gerekince "bitir ve raporla" (ders 46).
- Model / efor: kuruluş modeli sınıfı, efor high (BM-SORU-45); worktree yalıtımı; her tur yeni ajan (ders 46).
- Ders 5 / 40: kâhin ve program aynı elden kural almaz — beklenen sayı kullanıcı kararından, 2.5.1'in (v2.5.1 = 2525b2f98) ya da 2.5.2'nin gerçek
  kodundan ya da kodu görmeyen kâhinden.

## 2. Planın F-7 sorusu (satır 486–490) ve B 174 satırı

**F-7 (ders 43; isteğe bağlı) — Banka "Diğer Gider"in varsayılan hesabı 659.**
Örnek: kira 9.000 Banka → Diğer Gider → 659 (Diğer Olağan Gider) → Gelir Tablosu'nda Genel Yönetim Giderleri (770) yerine o satırda (B 174).
- **A (öneri):** varsayılan kalır; formda kısa ipucu "Kira, elektrik gibi genel giderlerde 770 seçin" (görünüm, GK2).
- B: yeni kayıtlarda varsayılan 770 (eski kayıt değişmez).
- C: Böyle kalsın.

| 174 | Banka "Diğer Gider" varsayılanı 659; kira oradan girilirse Genel Yönetim Giderleri yerine 659 | defter (Gelir Tablosu satırı) | SORU (F-7; isteğe bağlı) | MM-İ → yanıta göre GK2 |

## 3. Kullanıcı kararı — F soruları önerilerle yanıtlandı (docs/2.5.2-IS-LISTESI.md D bölümü, AYNEN; F-7 = A senin dayanağın)

- BM-SORU-46 (KULLANICI KARARI 11.12.2026 19:56 UTC; AYNEN: "önerilerinin hepsini uygun"): 2.5.3 plan taslağının sekiz sorusu ÖNERİYLE yanıtlandı — F-1 = B (Gider Ödemesi kodu Ödeme Hatırlatma ile 2.5.4'te, BM-PG-2 sırasıyla; 2.5.3'te yalnız kılavuz hap bilgisi), F-2 = A (2.5.4 Ödeme Hatırlatma + Gider Ödemesi, 2.5.5 Gelir Tablosu / Bilanço), F-3 = A (2.5.3 = ÇEKİRDEK: P00, KB-1, KB-2, P0, P1, P2, G1, P3a, P3b, P4a, P4b; kalan paketler kesme sırasıyla 2.5.4 listesine; çekirdek bitince bitiş çizgisi kuralları 2.5.3'e de), F-4 = A (S-BRLD-1 = A belge günü esas; S-BRLD-2 = A şüpheli devir satırı kalemlere bölünür — ders 43, kullanıcının kendi iletisi), F-5 = A (2.5.2'de yazılmış iadelerin kestiği taksit kaydı güncellemede olay sırasından yeniden kurulur, sonuç 2.5.1 ile aynı; okunamayan dosyada B'ye düşülür ve söylenir — ders 43), F-6 = A (mali müşavir kör noktaları 2.5.3'te yalnız inceleme), F-7 = A (Diğer Gider varsayılanı 659 kalır, formda 770 ipucu — ders 43), F-8 (a) = A (devirde defter türü şirket ayarından arşive), (b) = A (Muhasebe rolü Devir Raporu'nu okur). BAŞ MİMAR YORUMU (kullanıcıya gösterilir, değiştirebilir): bu ileti F-3 = A ile kapsamı da onayladığı için 2.5.3 PLANI ONAYLI sayılır; kod yine 2.5.2 PR'ı birleşip Açık iş 2.5.3'e geçince başlar. H-2 kör noktası (2.5.2 ile devredilmiş, S-KDVB-1 yoluna düşmüş dosyayı tanıyan uyarı) plan onayından önceki iletide gösterildi; 2.5.3'te ayrı soru olarak açılır.

## 4. Mali müşavir incelemesinin (MM-İ) ilgili bölümleri — docs/devir/2.5.3-DEVAM/mmi-rapor.md (AYNEN)

## Konu 6 — Banka "Diğer Gider" 659 varsayılanı (öncelik 6; KARAR VERİLDİ: F-7 = A)

**(a) Ölçüldü (veri1):**
1. Banka → Hareketler → + Diğer İşlem: form **İşlem Türü "Diğer Gelir"** ile açılıyor; hesap kutusu "Gelişmiş Seçenekler" (kapalı) altında, değeri 649 (`banka4-acilis.png`).
2. İşlem Türü klavyeyle "Diğer Gider" seçildi: kapalı bölmedeki hesap kutusu **"653 · Komisyon Giderleri"**ne geçti (seçenekler 653 / 656 / 659 / 770 / 780; ilk seçenek
   seçili kalıyor) (`banka4-digergider-653.png`).
3. 19.03 "Mart ofis kirası (faturasız)" 9.000 Kaydet → yevmiye **B 653 9.000 / A 102.01 9.000** (`cikti/yevmiye-veri1-tum.txt`).
4. Karşılaştırma (kara kutu API, hesap verilmeden): 20.03 1.234 → **B 659** / A 102.01 (`rapor-y6.png`). Yani sunucunun varsayılanı 659; ekrandan girişte gönderilen hesap 653.

Sonuç: F-7 kararının dayanağı ("varsayılan 659") ekrandan girişte geçerli DEĞİL — **iddia dışı program hatası (ORTA)**, aşağıda "Programın hataları" bölümünde.

**(b) Mevzuat:** TDHP 659 "Diğer Olağan Gider ve Zararlar" (esas faaliyet dışı), 770 Genel Yönetim Giderleri — resmî metin DOĞRULANMADI. Kira, elektrik gibi
giderler esas faaliyetin genel yönetim gideridir (770) — GÖRÜŞ.

**(c) Yaygın uygulama:** kural kitabı KG-22: "programlar arasında birlik yok" — GÖRÜŞ.

**(d) Görüş (karar yeterli mi):** F-7 = A (659 kalır + formda ipucu "Kira, elektrik gibi genel giderlerde 770 seçin") **iki koşulla yeterli**: (1) 653 hatası
düzeltilir (Diğer Gider seçilince 659 gelir); (2) ipucu ve hesap kutusu "Gelişmiş Seçenekler"in DIŞINDA, görünür olur — bugün kutu kapalı bölmede olduğundan
kullanıcı hangi hesaba yazıldığını görmüyor; ipucu kapalı bölmede kalırsa etkisiz olur. Gerekçe: dönem kârı değişmez; yanlış seçimde gider "Faaliyet Giderleri"
yerine "Diğer Faaliyetlerden Olağan Gider ve Zararlar"da görünür (faaliyet kârı şişer) — mali müşavir yıl sonunda düzeltebilir; kalıcı dipnot §7.5 (3) zaten var.
**Kararın yeniden açılmasını önermiyorum** (soru yazmadım); (1) ve (2) programın / görünümün düzeltmesidir, defter kuralı değildir.

**H-1 — ORTA — Banka → + Diğer İşlem → İşlem Türü "Diğer Gider" seçilince hesap 653 Komisyon Giderleri oluyor (beklenen 659).**
Adımlar: Banka → Hareketler → + Diğer İşlem → İşlem Türü'nde Diğer Gider (klavye ya da fare) → Tutar 9.000, Tarih 19.03.2026 → Kaydet.
Beklenen (kural kitabı K-12, F-7 kararı, sunucunun hesap verilmeyen istekteki davranışı): B 659 9.000 / A 102.01 9.000. Görülen: **B 653 9.000** / A 102.01 9.000.
Hesap kutusu "Gelişmiş Seçenekler" kapalıyken görünmüyor. Etkisi: Mizan'da Komisyon Giderleri şişer (POS komisyonları da 653'te — iki farklı nitelik aynı hesapta);
Gelir Tablosu grubu (G) ve kâr aynı. En küçük öneri: tür "Diğer Gider"e geçince hesap 659'a kurulsun (ve "Diğer Gelir"e dönünce 649); hesap ve ipucu görünür olsun.
Ekran görüntüsü: `ekran/banka4-acilis.png`, `ekran/banka4-digergider-653.png`. (Kasa'daki benzer formu DENEMEDİM.)

## 5. Kural kitabı — docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md (AYNEN; K-12 ve genel not KG-22)

| # | Olay | Tarih | Borç | Alacak | Tutar kuralı | Alt hesap | Kalem | Not |
|---|---|---|---|---|---|---|---|---|
| K-12 | Diğer Gelir / Diğer Gider (banka) | işlem tarihi | 102.NN / 659 | 649 / 102.NN | tutar | hesap | GT F / G | KG-22 |

| KG-22 | Banka masrafı ve transfer ücreti / banka Diğer Gelir-Gider | 770 / 649, 659 | 780 / 602, 770 | A (GÖRÜŞ; programlar arasında birlik yok) |

## 6. Ana oturumun kayıtları — docs/devir/2.5.3-IS-LISTESI.md D / C bölümleri (AYNEN)

### Mali müşavir incelemesinin okunması ve ilk karar
- BM-253-MMI-R (12.12.2026 06:22 UTC; ANA OTURUM OKUMASI + BAŞ MİMAR KARARLARI — kullanıcıya turun son iletisinde gösterilir, değiştirebilir): MM-İ (mali müşavir incelemesi, F-6 = A) BİTTİ — yedek dalı claude/ajan-253-mmi = 8c34a81f3 (fetch ile okundu). Ana dala alındı: docs/devir/2.5.3-DEVAM/mmi-rapor.md + mmi-kanit/betik (25 Playwright betiği; parola ortam değişkeninden) + mmi-kanit/cikti (2 Yevmiye ekran metni); 20 ekran görüntüsü YALNIZ yedek dalında (teslim arşivine girer). (1) BAĞIMSIZLIK (ders 5; araç kaydı ana oturumca tarandı): 103 araç çağrısı; okunan belgeler yalnız izinli (ajan tanımı, mali müşavir belgesi, mmi-girdi / mmi-istem, kılavuz HTML, 2.5.1-DEVAM ve docs/erp LİSTELEMESİ, kendi rapor / kanıtı ve iki ekran görüntüsü); program kaynağı, iş listesi, plan, GECMIS ve git geçmişi okunmadı (git yalnız taban doğrulaması + kendi commit'i); web: mevzuat.gov.tr (VUK, KDVK resmî PDF), Logo / Mikro aramaları; gib.gov.tr ve docs.logo.com.tr erişilemedi → GEÇERLİ KOŞU. SÜREÇ SAPMASI (DÜŞÜK; kayıp yok): bölüm bölüm commit yerine tek commit sonda (kendisi bildirdi). (2) BULGULAR (ekrandan; taban t253-taban = yayındaki 2.5.2; sahte saat): girdi dosyasındaki beş iddianın beşi DOĞRULANDI — İptal Et faturanın maddesini kendi tarihinden SİLİYOR (ters kayıt yok); Alacak Yaz → 770.90, Borç Yaz → 602.90 (müşteri / tedarikçi ayrımı ve KDV yok; Alacak Yaz yardım metni faturalı alımı bu yola yönlendiriyor); hizmet satışı '600 Yurt İçi Satışlar (Stok)' adlı hesaba; gider türü listesinde finansman (780) yok; Değersiz Alacak'ın KDV payı ayrılmıyor. İDDİA DIŞI H-1 (ORTA): Banka → Hareketler → + Diğer İşlem → İşlem Türü 'Diğer Gider' seçilince 'Gelişmiş Seçenekler' (kapalı) altındaki hesap kutusu ilk seçeneğe (653 Komisyon Giderleri) düşüyor → 19.03 kira 9.000: B 653 / A 102.01 (sunucunun hesap verilmeyen istekteki varsayılanı 659) — F-7 kararının dayanağı ('varsayılan 659') ekrandan girişte GEÇERSİZ. H-2 (DÜŞÜK): boş / tanınmayan gider türü 770'e düşüyor (karar 770.90; ekrandan tür boş bırakılamıyor — yalnız eski veri / API). Sınıflar: YÜKSEK K1 (İptal: mahsuplu ayda 391 1.000 BORÇ bakiye; KDV Özeti beyan edilmiş ayı yeniden yazdırıyor); ORTA K2, K4, K5, H-1; DÜŞÜK K3, H-2, K7. Gelir Tablosu / Bilanço / Büyük Defter raporu 2.5.2 arayüzünde YOK (F-2 = A: 2.5.5) — o satırlar kural kitabının biçimine göre yazıldı. Mevzuat: VUK 215 / 217 / 219 / 322 / 323, KDVK 29/4 / 30/e / 35 resmî metinden DOĞRULANDI; bütün 'yaygın uygulama' satırları GÖRÜŞ (belge okunamadı). (3) ANA OTURUM DENETİMİ (ders 16): kanıt metni okundu — Yevmiye'de 19.03 'Banka fişi — Mart ofis kirası (faturasız) — 653 — 9.000', Alacak Yaz satırları 770.90, Borç Yaz 602.90, alış faturaları 770; H-1 betiği okundu (tür kutusu klavyeyle seçiliyor; hesap kutusunun değeri, görünürlüğü ve seçili metni okunuyor). EKRANDAN KENDİ YENİDEN ÜRETİMİM (H-1; tek sunucu + tek tarayıcı; t253-taban) yük 6,6 / 4 olduğu için YAPILMADI — yük düşünce; GK2 başlamadan ÖNCE zorunlu (SÜREN). (4) BAŞ MİMAR KARARLARI: (a) F-6 = A gereği kural soruları S-MMI-1…5 ve 7 kullanıcıya (C; ders 43 — yanıta kadar ne kâhinde ne kodda kesinleşmez); KOD 2.5.4'te. S-MMI-1 (YÜKSEK) için ayrıca ZAMAN seçeneği yazılır: öneri 2.5.4 — 2.5.3'e çekmek yeni kural + ikinci muhasebe kâhini bakımı + kod + dar kontrol demek (tahmini +1 gün ve kullanım hakkının belirgin kısmı; süren KB-2'ye kapsam eklenmez — ders 46; TOPLU KÂHİN BAKIMI paket başına bir kez). (b) H-1 YENİ KURAL DEĞİL: kararlı kurala (F-7 = A ve kural kitabı K-12: varsayılan 659) aykırı program hatası → 2.5.3 GK2'ye (F-7 ipucuyla AYNI form; bedel küçük, aynı paket): tür 'Diğer Gider'e geçince hesap 659, 'Diğer Gelir'e dönünce 649; hesap kutusu ve ipucu 'Gelişmiş Seçenekler'in DIŞINDA, görünür (MM: F-7 = A ancak böyle yeterli; kararın yeniden açılmasını önermiyor). Komşular (ders 10) GK2'de: Kasa'daki benzer form (MM denemedi), Banka'nın öteki türleri, Düzenle ile açılan eski kayıt. ESKİ KAYITLAR: ekrandan 653'e yazılmış 'Diğer Gider'ler kullanıcının bilinçli 653 seçiminden AYIRT EDİLEMEZ; geçmiş defter kaydı olduğu için S-MMI-H1 diye sorulur (öneri: değişmez + sürüm notunda tek cümle). (c) H-2 S-MMI-4'ün içinde (2.5.4). (d) MM'nin SONRAKİ SÜRÜME / DENENMEYEN / DOĞRULANMADI maddeleri B'ye; Satıştan İade yevmiyesi ve Dönem Kilidi altındaki iptal S-MMI-1 yanıtından sonra 2.5.4'te ölçülür. (e) MM-İ ajan ağacı rapor alındığı için kaldırılır; /root/destek-ortam/mmi verisi H-1 yeniden üretimine kadar kalır.

### H-1'in ana oturumca yeniden üretimi ve kök nedeni
- BM-253-H1-YU (06:51 UTC; ANA OTURUM YENİDEN ÜRETİMİ — ders 6, 16; D BM-253-MMI-R (3)'te 'SÜREN' yazılan iş): H-1 YENİDEN ÜRETİLDİ — t253-taban (= yayındaki 2.5.2) + MM-İ verisinin TAZE KOPYASI, tek sunucu + tek tarayıcı, sahte saat 20.03.2026 İstanbul: Banka → Hareketler → + Diğer İşlem açılışta tür 'Diğer Gelir' / hesap 649; klavyeyle 'Diğer Gider'e geçince hesap kutusu '653 · Komisyon Giderleri' (kutu kapalı 'Gelişmiş Seçenekler'in altında, görünmüyor); Kaydet isteği gl 653; veri tabanı satırları gider 653 BORÇ 1.234,56 / banka 102 ALACAK 1.234,56. KÖK NEDEN (istemci kodu okundu): tür değişince hesap listesi yeniden kurulurken 'istenen' değer önceki türden kalan 649'dur; gider listesinde 649 olmadığından tarayıcı İLK seçeneği (653) seçer; ardından 'değer listede mi' denetimi geçerli 653'ü görür ve ayardaki varsayılana (659) hiç dönmez. Sunucu, hesap verilmeyen istekte ayardaki varsayılanı (659) yazar — yalnız ekran yolu bozuk. Kanıt: ana yedek 592460f59 (yedek-ana/d3/h1: betik, çıktı, ekran görüntüsü, sunucu günlüğü); geçici veri kopyası silindi.

### Paket kararı (senin kapsamın)
- BM-253-H1-0 (06:51 UTC; BAŞ MİMAR KARARI — sıra / kapsam; YENİ PARA KURALI DEĞİL; kullanıcıya turun son iletisinde gösterilir, değiştirebilir): H-1 (D BM-253-H1-YU) ve F-7 = A ipucu GK2'den çıkarılıp AYRI KÜÇÜK PAKET 'H1' olur, boşalan ilk yerde başlar. GEREKÇE: (a) H-1 deftere YANLIŞ HESAP yazıyor (MM sınıfı ORTA; Gelir Tablosu satırı); GK1–GK5 planın kesme çizgisinde İLK sırada (plan G.1) — GK2'de kalırsa sessizce kesilme riski; (b) form dosyası 2.5.3'te başka hiçbir paketin alanında değil (plan çakışma tablosu) → paralel, çakışmasız; (c) kural zaten kararlı: F-7 = A (BM-SORU-46) ve kural kitabı K-12 — Diğer Gider varsayılanı 659, Diğer Gelir 649, Banka Ayarları'nda değiştirilmişse ayardaki; ipucu metni plan F-7 A'daki AYNEN ('Kira, elektrik gibi genel giderlerde 770 seçin'). H1 çekirdek listeye (KALIR) girer: kesme gerekirse kullanıcıya sorulmadan çıkmaz. GK2'nin öteki maddeleri GK2'de kalır. KAPSAM: (1) tür değişince hesap kutusu yeni türün varsayılanına döner (her yön, grubun her türü; Planlı İşlem dahil); (2) Düzelt eski kaydın kendi hesabıyla açılır; (3) Diğer Gelir / Diğer Gider'de hesap kutusu ve ipucu 'Gelişmiş Seçenekler'in DIŞINDA, görünür; (4) Kasa'daki benzer form: aynı hata varsa aynı düzeltme, yoksa testle 'yok'; (5) sunucu ve eski kayıtlar DEĞİŞMEZ (eski 653 kayıtları S-MMI-H1; göç YOK). Sorulmadan kodlanmayan: S-MMI-H1'in B seçeneği.

### Eski kayıtlar sorusu (SENİN İŞİN DEĞİL — yanıtı kullanıcıda)
- S-MMI-H1 (SORULACAK 06:22 UTC; ders 43 — geçmiş defter kaydı): H-1 düzeltmesi (2.5.3 H1 paketi — D BM-253-H1-0; önce GK2 — D BM-253-MMI-R (4b)) yeni kayıtlar içindir. Ekrandan 653'e yazılmış ESKİ 'Diğer Gider' kayıtları: A (öneri) değişmez — kullanıcının bilinçli 653 seçiminden ayırt edilemez; sürüm notunda tek cümle ('Banka → Diğer Gider ile girilmiş eski giderler Komisyon Giderleri (653) hesabında görünebilir; mali müşavirinizle kontrol edin'); B hepsi 659'a taşınır (bilinçli 653 seçimleri de taşınır; kilitli dönem değişmez).

## 7. Çakışma tablosu — docs/devir/2.5.3-PLAN-TASLAK.md satır 347–360 (bilgi için; başka paketin dosyasına dokunma)

### Çakışma tablosu (aynı dosya → aynı anda koşmaz)
| Dosya / alan | Paketler |
|---|---|
| `server/routes/invoices.mjs` (kart kurma, Kapatanlar) | P0, P1, G1, GÖ-1 |
| `server/lib/migrations.mjs` (göç numarası ana oturumdan) | P1, P6b, GÖ-1 |
| `server/routes/ledger.mjs` | P0, P3b, GÖ-1 |
| `server/lib/devir/preflight.mjs`, `iletiler.mjs` | P2, P3b (kilit iletisi devir sözlüğündeyse — DOĞRULANMADI), GÖ-1 (S-PG-9) |
| `server/lib/devir/renew.mjs`, `apply.mjs`, `report.mjs` | P2 (renew), P4a (üçü), P3a (report), P5b (apply) |
| `server/routes/tax.mjs`, `client/assets/hof-tax.js` | P2, P9 |
| `server/routes/report-center.mjs` | P4b, P6a, P10, GÖ-1 |
| `server/routes/doubtful.mjs` | P7, P11 |
| `server/routes/accounts.mjs`, `client/assets/hof-accounts.js` | P4b (silme denetimi), G1, P11, GK1, GÖ-1, GÖ-2 |
| `tools/kanit.mjs`, `ci.yml`, kaynak tarayıcı testler | P00 (yalnız) |
| kâhin dizinleri (`test/bagimsiz/**`) | KB-1, KB-2, KB-GÖ (ayrı alt dizinler; ana oturum sırayla birleştirir) |

