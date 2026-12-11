# dk-duz — 2.5.2 son adayın TEK düzeltme turunun TEK dar kontrolü (MM-1 + UX-13 + O-1) — RAPOR

Ağaç: t252-son-aday (1289379b6). Eski kod: t252-b2 (04fa11d18), ayrı kopya /root/destek-ortam/dk-duz/eski (git worktree --detach; iş bitince `git worktree remove` ile kaldırıldı).
Ortam: 4 çekirdek, yük 1,0–2,5, boş bellek ~14 GB, disk boş ~41 GB. Bütün koşular `yuk-kilit.sh` + `timeout` ile, HUKUK_LICENSE_URL=http://127.0.0.1:9, TZ=UTC ve TZ=Europe/Istanbul.

## SONUÇ (3 cümle)
MM-1'in yeni yolu (Bitir takastan önce durunca oturum açık kalır, düzeltmeler korunur, ikinci Bitir tek Bitir'le aynı sonucu verir) 002'de geç aşamadaki durmada ve O-1 ile birlikte gerçek programda denendi, sayılar tuttu; UX-13 ve iletiler koddan uygun. Bir ORTA bulgu var: O-1'in "K'den sonraki mahsup azalışı karşıladı" hesabı, o sonraki ayın KENDİ mahsubundan sonra gelen artışını da karşılama sayıyor; Aralık İndirilecek KDV'si 60 TL azalıp Ocak'a mahsuptan sonra 80 TL alış girince devir durmuyor ve devirli dosyada Ocak KDV'si devirsizden 60 TL farklı çıkıyor (t252-b2'de de aynı — gerileme değil, O-1'in eksik kalan kolu; S-DKSON-1 = A kararına aykırı). İki DÜŞÜK bulgu var (azalış tutarı iletide eksik yazılabiliyor; Devri Yenile'de KDV mahsupsuz ay ve birkaç başka nedenin adımı "devri yeniden başlatın / Ön İzleme'yi yeniden başlatın" diyor, "Bitir'e yeniden basın" demiyor).

## BULGULAR

### ORTA-1 — Mahsuptan sonra azalan Aralık İ'si, Ocak'ın mahsuptan sonra artan İ'siyle "karşılanmış" sayılıyor; devir durmuyor, 60 TL KDV kayboluyor
- Sınıf: ORTA (BİTİŞ ÇİZGİSİ: KDV sayısı yanlış). Karar: S-DKSON-1 = A (mahsuptan sonra azalan İndirilecek KDV devri durdurur) — bu kolda karar uygulanmıyor. FREN SORUSU niteliğinde (yeni para / KDV sayısı yanlışı; ana oturum kullanıcıya sorar).
- Yer: server/lib/devir/preflight.mjs:664 (`pending` hesabındaki `valid.filter(item => monthLastDay(item.month) > K).reduce((sum, item) => sum + Math.max(0, delta(item)), 0)`).
- Betik: docs/kanit/2026-12-11/dk-duz/p-kusku.test.mjs (001, sahte gün 2027-02-05). Çıktılar: p-kusku-aday-UTC.json, p-kusku-aday-Europe-Istanbul.json (iki TZ aynı), p-kusku-b2-UTC.json (eski kod).
- Senaryo: Kasım satış 1.000 + 200 KDV, mahsup; Aralık satış 500 + 100, alış 300 + 60, mahsup; Ocak satış 200 + 40 (03.01), Ocak mahsubu; SONRA Aralık alışı iptal (Aralık İ 60 → 0) ve 20.01 tarihli Ocak alışı 400 + 80 (Ocak İ 0 → 80).
- Sayılar (X = 80): ön izleme durdurur listesi BOŞ (yalnız yeniden-başlatma / erken-devir uyarısı). Devir yapılıyor; açılış 191 = −60,00, 360 = −240,00. Devirli dosyada Ocak Geri Al + yeniden mahsup: Hesaplanan 40,00, İndirilecek 80,00, devreden (carriedIn) 0, ödenecek 0, sonraki aya devreden 40,00 → mizan 191 = −60,00, 190 = 40,00, 360 = −240,00. DEVİRSİZ eş (aynı veri, 31.12 Dönem Kilidi): Ocak yeniden mahsup İndirilecek 20,00 (Aralık'tan −60 taşınır), ödenecek 20,00 → 191 = 0, 190 = 0, 360 = −260,00. Fark: 60,00 TL KDV (devirli dosya 20 TL ödenecek yerine 40 TL devreden gösteriyor ve 191'de −60 artık kalıyor).
- Kök neden: Ocak'ın δ'sı (bugünkü İ 80 − fişteki 0 = +80) Ocak mahsubundan SONRA girmiş bir artış; Ocak fişi Aralık azalışını hiç içermedi. Ama hesap her pozitif δ'yı "azalış düşüldü" sayıyor (−60 + 80 → pending 0) → satır açılmıyor. Devirden sonra Ocak yeniden mahsup edilince Aralık'ın −60'ı devir sınırını geçemiyor (açılış 191'de eksi artık).
- Eski kod: t252-b2'de AYNI sayılar (O-1 hiç yoktu) — gerileme değil, önceden var olan durumun O-1 kararına rağmen kapanmamış kolu.
- En küçük düzeltme (öneri, ürün koduna dokunulmadı): K'den sonraki mahsubun pozitif δ'sını yalnız o ay KDV ekranının ölçüsüyle "Mahsuptan Sonra Değişti" DEĞİLSE karşılama say (ölçü: o ayın bugünkü İ'si + önceki aylardan taşınan (carriedOf) > fişteki İ ise ay bayat → karşılama sayılmaz). Göç gerekmez. Bu durumda X = 80'de satır açılır, adımlar (Ocak Geri Al → Aralık Geri Al → Aralık yeniden mahsup → Ön İzleme) devirli = devirsiz sonucunu verir (Aralık ödenecek 100, yeni yılda Ocak devreden 40 — iki yolda aynı). Gerçekten karşılanmış durum (Ocak fişi azalıştan sonra kesilmiş: fiş İ = kendi İ − 60) bayat sayılmadığı için satır açmaz — kta2 testinin "karşılanmış azalış" beklentisi korunur.
- KULLANICIYA SORULMALI (para / KDV kuralı — ders 43):
  - A (ÖNERİ): devir dursun — Aralık İ'si mahsuptan sonra azalıp Ocak da kendi mahsubundan sonra artmışsa "Mahsuptan Sonra Değişen KDV Ayı Var" çıkar; düzeltme tek satır, göç yok, son adayın düzeltme ilkesine uyar.
  - B: devir dursun yerine uyarı versin (kullanıcı devirden sonra Ocak'ı yeniden mahsup ederken 60 TL'yi elle düzeltir) — KDV sayısı devirli dosyada yanlış kalabilir.
  - C: uç durum böyle kalsın (BİLİNEN SINIR; üç koşul birden: Aralık mahsubundan sonra Aralık İ azalışı + Ocak mahsubu devirden önce + Ocak'a mahsubundan sonra azalıştan büyük alış) — 2.5.3'e.
  - Yaygın programlarda (Logo / Mikro / Netsis) devirden önce beyan edilmiş dönemdeki değişiklik "düzeltme beyannamesi" gerektirir; devrin bunu sessizce geçmemesi beklenir (doğrulanmış belge okunmadı — dayanak değil, yalnız yön).

### DÜŞÜK-1 — Azalış iletisinde tutar eksik yazılabiliyor (X = 20)
- Aynı betik, X = 20 (Ocak'a mahsuptan sonra 100 + 20 alış): aday DURUYOR (doğru), ileti "İndirilecek KDV 60,00 TL iken 20,00 TL oldu (40,00 TL azaldı)"; gerçek Aralık azalışı 60,00 TL (Ocak'ın mahsuptan sonraki +20'si karşılama sayılıyor — ORTA-1 ile aynı kök). Adımlar (Ocak Geri Al, Aralık Geri Al, Aralık yeniden mahsup, Ön İzleme) doğru ve yürüyor. t252-b2'de hiç durmuyordu (devirli Ocak ödenecek 20 / 191 −60 / 360 −260; devirsiz 80 / 0 / −320). ORTA-1'in düzeltmesi bunu da kapatır. Sınıf DÜŞÜK (sayı yanlışı yok, devir durup doğru adımlara yönlendiriyor; yalnız ileti tutarı).

### DÜŞÜK-2 — Devri Yenile'de bazı nedenlerin adımı olağan devrin dilinde
- Betik: docs/kanit/2026-12-11/dk-duz/mm1-002.test.mjs senaryo (E); çıktı mm1-002-aday-UTC.json / -Europe-Istanbul.json.
- Oturumda Aralık mahsubu Geri Al (yeniden mahsup yok) → Bitir: durur, oturum AÇIK (doğru); neden "kdv-mahsup-yapilmamis", adımlar "Devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın." ve "Ya da … Sırayla Mahsup Et … sonra devri yeniden başlatın." — "Düzeltme oturumunda Bitir'e yeniden basın" adımı yok. Yeniden mahsuptan sonra ikinci Bitir tamamlandı (veri doğru).
- Yer: server/lib/devir/preflight.mjs:25 (`yenileAdimi` yalnız RESTART metnini eşler); aynı dili taşıyan diğer adımlar :114, :115, :118 (KDV mahsupsuz ay), :379, :414, :426 ("Dondurma bitince Ön İzleme'yi yeniden başlatın"), :599 ("Düzeltmeden sonra Ön İzleme'yi yeniden başlatın").
- Sınıf DÜŞÜK (ileti; DEVİR NEDEN DURDU kuralının "ne yapmalı" kısmı Yenile bağlamında yanıltıcı ama kart "Düzeltme Oturumuna Dön" ve Bitir düğmesini gösteriyor, veri kaybı yok). En küçük düzeltme: `yenileAdimi`'ni "…devri yeniden başlatın" / "…Ön İzleme'yi yeniden başlatın" ile biten adımlara da uygula (son cümleyi "Bitir'e yeniden basın" ile değiştir). Eski kod: t252-b2'de oturum kapanıyordu (adım farklı bağlamda) — yeni yolun eksiği, gerileme değil.

## YÜKSEK YOK. ORTA: yalnız ORTA-1 (önceden var, gerileme değil).

## NE ARA — madde madde
- (a) Durma türleri: geç aşama (yenile:mutabakat, boz hook "yenile-kasa") 002'de DENENDİ — mm1-002 (B): durum oturum / aşama oturum; çalışma klasörü önce / sonra AYNI (yalnız yenile-kaynak(+wal/shm) + yenile-taban); oturum verisi özeti değişmedi; canlı veri değişmedi; oturum fatura uç noktası 200; şirket bakımda kaldı; ileti güvencesi "açık oturum"; ikinci Bitir tamamlandı; açılışlar (cari, kasa, stok, kdv, fiş, kdvDetay) ve arşiv (2 fatura, son 2026-12-20; vat_offsets 2026-12 etkin 30000 + ters 20000) tek Bitir'le AYNI; bitince bakım 0. Ön denetim durması (E) ve (O) DENENDİ. degismez, fis-ters, disk-dolu, kesinti (worker süre aşımı) yalnız KODDAN okundu — DENENMEDİ (gerekçe: süre; disk-dolu / kesinti için ayrı arıza düzeneği gerekir).
- (b) Düzeltmelerin korunması ve ikinci Bitir = tek Bitir: DENENDİ (B, O) — eşit.
- (c) Eşzamanlılık (iki Bitir, Bitir sırasında Vazgeç / geri yükleme / devir): KODDAN — Bitir eşzamanlı ikinci istekte 409 oturum-durumu; çalışırken oturum istekleri 404, Vazgeç 409; geri yükleme / silme / sıfırlama / devir bakım kapısıyla kapalı. catch içinde reopenRenew'den önce istisna olursa iş "running" kalıp bakım kalkabilir (t252-b2'de de aynı kalıp) — DOĞRULANMADI.
- (d) Takastan sonra durma: KODDAN — st.takas=true'dan sonra dosya taşınmadan önceki hata (hashFile, closeCompany, 'kapat' adımı, 001 'bekleyen-hazirlik') oturumu kapatır ve iletisi dürüst ("…düzeltmeler yeni yıla aktarılamadı ve oturum kapandı", YENILE_TAKAS_GUVENCE). Bekleyen geri yükleme pratikte bakım kapısıyla engelli. Gerçek takas hatası DENENMEDİ (arıza düzeneği gerekir) — DOĞRULANMADI.
- (e) Olağan devir iletileri değişmedi mi: KODDAN (fark okuması) — devirUygulamaIletisi ve RESTART metni dokunulmamış; yalnız Yenile yolu yeni iletileri alıyor. Ekranda DENENMEDİ.
- (f) UX-13 başlık sayısı: KODDAN — ozetMi (item.ozet === true || kod "on-denetim") sayıdan düşülüyor; "on-denetim" kodunu yalnız özet satırı üretiyor. Ekranda ve ders 57 stil karşılaştırması DENENMEDİ (gerekçe: süre; ana oturumun ekran yürüyüşü kapsar).
- (g) Yeni testlerin eski kodda kırmızısı: DENENMEDİ (ana oturumun işi; görev metni ana oturum / CI koşularını yinelememeyi söylüyor).
- (h) İki saat dilimi: DENENDİ — p-kusku ve mm1-002 UTC ve Europe/Istanbul'da AYNI sonuç.
- (i) Oturum süresi (expiresAt yenilenmesi, zamanlayıcı): KODDAN — reopenRenew tam süreyle yeni zamanlayıcı kuruyor; süre dolması gerçek koşuda DENENMEDİ.
- (j) 2.5.1 verisi / iki şirket / geri yükleme komşuluğu: DENENMEDİ (gerekçe: süre; v251 kopyası kurulmadı). Bakım kapısının şirketler arası etkisi koddan okundu (MAINTENANCE_HUB_BLOCKED).
- (k) Kılavuz: DENENDİ (metin okundu) — "Devri Yenileme Durdu kartı varsa düzeltme oturumunuz açıktır … Düzeltme Oturumuna Dön … Bitir'e yeniden basın … Vazgeç" programın davranışıyla uyumlu. "Mahsuptan Sonra Değişen KDV Ayı Var derse … Geri Al … yeniden mahsup … Yeniden Denetle" azalış satırı için de doğru (azalış listede 'Mahsuptan Sonra Değişti' görünmediği iletide AZALIS_NEDEN ile söyleniyor; kılavuzda bu not yok — DÜŞÜK değil, bilgi).
- (l)–(o) MM-1 × O-1 birlikte: DENENDİ — mm1-002 (O): oturumda alış iptali → Bitir durur, özet + kdv-mahsup-sonrasi-degisti "60,00 TL azaldı", adımlar Aralık Geri Al / yeniden mahsup / "Düzeltme oturumunda Bitir'e yeniden basın."; yeniden mahsup ödenecek 100,00; ikinci Bitir tamam; açılışlar kâhinle (doğrudan devir) AYNI (kdv 360 −300,00; Yenile'den önce −240,00).
- (p) Baş mimar kuşkusu: DENENDİ — ORTA-1 / DÜŞÜK-1.
- K1 (testOps / FILE_OPS etiket): KODDAN — üretimde FILE_OPS.rm üçüncü bağımsız değişkeni yok sayar; testOps(null) FILE_OPS döndürür; kanca yalnız "yenile-cikti" işlemi → üretim etkisi yok. UYGUN.
- K2 (clearRenewOutputs hatası): KODDAN — ilk silme hatasında atar, sonraki Bitir eski çıktılarla worker koşmaz (beklenmeyen, oturum açık); karışma yok. Windows EBUSY (worker.terminate beklenmeden) DOĞRULANMADI.
- K3 (beklentisi değişen testler): fark okundu — d4c2-yenile, d4c4-cakisma, ktapos2, e2e senaryo-d5t2-yenile: 'stopped' → 'oturum' + sonda Vazgeç, neden / kod / sayı denetimleri aynen; d4c4-neden takas dürüstlüğü metinleri (bekleyen-hazirlik güvencesi "Verileriniz değişmedi." → YENILE_TAKAS_GUVENCE). Karardan öte gevşetme YOK.
- K4 (kta2 testinin değişen beklentileri): İ 6.000 → 4.000 azalış satırı (azalis: true) S-DKSON-1 = A ile tutarlı; S4 örneği (Kasım −1.000 taşınır, Aralık +500) 6.500 − 1.000 = 5.500 < 6.000 → 500 karşılanmamış azalış satırı doğru; karşılanmış azalış (Aralık fişi 5.000) → satır yok doğru. Ancak testte "K'den sonraki mahsubun kendi mahsubundan sonra artması" durumu yok — ORTA-1'in boşluğu bu yüzden testte görünmüyor (ders 59: "pozitif δ'yı koşulsuz karşılama sayan kod" bu testi geçer).

## BAŞ MİMAR NETLEŞTİRMESİ değerlendirmesi
- MM-1 1–6: (1) takastan önce durma → oturum açık: koşuyla UYGUN; (2) takastan sonra → oturum kapanır, dürüst ileti: koddan UYGUN; (3) çıktılar temizlenir, oturum dosyaları kalır: koşuyla UYGUN; (4) bakım ve tek kilit sürer: koşuyla UYGUN (bakım sürdü, sonra 0); (5) yeni süre: koddan UYGUN; (6) iletiler Bitir adımı: RESTART için UYGUN, diğer "yeniden başlatın" adımlarında EKSİK (DÜŞÜK-2).
- O-1 1–6: "son mahsup L ≤ K, karşılanmamış azalış durdurur, arada mahsupsuz ay varsa o neden durdurur" UYGUN; "K'den sonraki mahsup pozitif δ ile karşılar" netleştirmesi, sonraki ayın kendi mahsubundan sonra gelen artışı ayırmadığı için kararla ÇELİŞEN sonuç veriyor (ORTA-1). Önerilen ölçü (KDV ekranının bayatlık ölçüsü) netleştirmenin niyetini korur.
- AÇIK SORU S-O1K-1: bug sayılmadı; bugünkü davranış: X = 80 durmuyor, X = 20 duruyor (yukarıdaki sayılar).

## DOĞRULANMADI
- (c) catch içi istisnada iş "running" kalması; (d) gerçek takas hatası; K2 Windows EBUSY.

## DENENMEYEN (gerekçe)
- degismez / fis-ters / disk-dolu / kesinti durmaları gerçek koşuda (arıza düzeneği, süre); UX-13 ekranda ve stil (ana oturumun yürüyüşü); yeni testlerin eski kod kırmızısı (ana oturum); 2.5.1 verisi, iki şirket, geri yükleme (süre); 001'de MM-1 yeniden açma (yalnız 002'de koşuldu; 001 farkı restart-applied takas aşamasında, takastan önceki yol ortak).

## SONRAKİ SÜRÜME (2.5.3)
- DÜŞÜK-1 (ORTA-1 düzeltilirse kendiliğinden kapanır), DÜŞÜK-2; kılavuza azalışın listede görünmediği notu; kta2 testine "sonraki ayın mahsubundan sonra artış" vakası.

## Okunan dosyalar (bağımsızlık denetimi)
CLAUDE.md; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md; docs/devir/DEVIR-PLANI.md (başlıklar + G7); docs/devir/2.5.2-DEVAM/dk-duz-istem.txt; docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html (Devir durursa / Devri Yenile bölümleri); server/routes/devir.mjs; server/app.mjs (bakım / yenileme oturumu kısımları); server/lib/devir/devir-worker.mjs; server/lib/devir/preflight.mjs; server/lib/devir/iletiler.mjs (fark); server/lib/devir/swap.mjs; client/assets/hof-devir.js; test/son-mm1-yenile-durma.test.mjs; test/devir-son-o1-kdv-azalis-252.test.mjs; test/kta2-kdv-mahsup-sonrasi-252.test.mjs (fark); test/fixtures/d4c2-yenile-ortak.mjs; test/fixtures/devir-d4b2-ortak.mjs; beklentisi değişen dört test + e2e senaryo-d5t2-yenile (fark). Yasaklı listedeki hiçbir dosya / dal okunmadı.

## Kanıt dosyaları
docs/kanit/2026-12-11/dk-duz/: p-kusku.test.mjs, p-kusku-aday-UTC.json, p-kusku-aday-Europe-Istanbul.json, p-kusku-b2-UTC.json (+ günlükler), mm1-002.test.mjs, mm1-002-aday-UTC.json/.log, mm1-002-aday-Europe-Istanbul.json/.log.

SÜREN KOŞU: yok
