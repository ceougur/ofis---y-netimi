GERİLEME / KARARA AYKIRI bulgu VAR: 1 YÜKSEK (ikinci Devri Yenile durur), 1 DÜŞÜK. Açılan sayılarda (bakiye, gecikmiş, kart, Açık Faturalar) gerileme bulunmadı.

Betikler /root/destek-ortam/dk-d1b2/ (lib, a1, a2, b1, c1, d1, e1, f1, g1 .mjs); KOD=<ağaç> ile iki kodda koşulur. Yeni = t254-d1b2, eski = t254-d1b.

B1 — YÜKSEK (kabul / ret): kalkan kaleme bağlı Mahsup Et varken ilk Yenile geçer, SONRAKİ her Yenile durur.
  Aykırı: S-YEN-1 = A ("Devri Yenile, kullanıcının devirden SONRA değiştirdiği bağı korur"); DEVİR NEDEN DURDU (cümle ne cariyi ne mahsubu söylüyor); iddia (1) ve (2).
  Üretim (b1.mjs): 2.5.3'ün koduyla satış 900 (3 taksit, 01.12), 900 tahsilat (10.12), ikinci fatura 250 (11.12), ilk faturadan 300 iade (03.01), devir 05.01. Yeni kodla 06.01'de alış faturası, ikinci faturanın kalemiyle 250 Mahsup Et. Düzeltmesiz Yenile, sonra yine düzeltmesiz Yenile.
  Yeni: Yenile 1 done, Mutabakat yeşil, bağ '' + künye. Yenile 2 DURDU: "Yenilenmiş yeni yıl dosyasında Mutabakat Testi'nde yeni kırmızı çıktı (1 denetim)."
  Eski: Yenile 1 zaten durur (yenile:cakisma), ama cariyi ve mahsubu adıyla söyler.
  Aynı düzende bağlı tahsilat ve çek: Yenile 2 geçer ama künye sessizce silinir (FIS… → YOK). İade etkilenmez (kendi başvurusu devir_run = '').
  Neden: renew.mjs:363-367'nin eklediği bağın başvurusu apply.mjs:799'da devir_run = runId ile yazılır; sonraki yenilemenin 4. adımı (renew.mjs:324) onu siler, plan bu kaydı görmediği için yeniden yazılmaz.
  Öneri (denenmedi): bu bağların başvurusu iadedeki gibi kullanıcı satırı olarak (devir_run = '') yazılsın. Teste ikinci Yenile eklensin.

B2 — DÜŞÜK: kalemi sürüm farkıyla zaten kalkan faturayı kullanıcı oturumda iptal eder ya da başka cariye taşırsa Yenile durmaz.
  Aykırı: iddia (1) ("kaldırır ya da başka cariye taşırsa eskisi gibi durur"). Üretim: c1.mjs 6 ve 7b.
  Eski: ikisi de DURUR (yenile:cakisma). Yeni: ikisi de GEÇER; 250'lik tahsilat '' + iptal edilmiş / başka carinin faturasının künyesi. Bakiye doğru, Mutabakat yeşil; tahsilatın künyesini okuyan ekran kodu bulunmadı.
  Yer: renew.mjs:159-162 (uncorrected = 0). Öneri: kalem iki planda da yoksa belgenin durumu ve carisi taban ile kaynakta karşılaştırılsın.

BAŞ MİMAR YORUMLARI
(1) KISMEN: düzeltmesiz ve ilgisiz düzeltmede durmuyor; düşüren / kaldıran / taşıyan düzeltmede duruyor, cümle açık Türkçe (c1.mjs, 16 senaryo). İstisna B1, B2.
(2) KISMEN: ilk Yenile'de doğru; ikincisinde başvuru kayboluyor (B1).
(3) TAKSİTLİ faturada doğru (M2 düzeni: eski fazladan 300, yeni yok). Taksitsiz faturada satır kalabiliyor (aşağıda). Çift başvuru 0.
(4) DOĞRU: satış ve alış yönünde 6 düzen (g1.mjs): eski devir durur, yeni geçer; Yenile × 2, mahsup silme, ikinci devir, Geri Al yeşil. Elle bozulmuş mahsup: 31 denemenin 30'u beklendiği gibi; kalan 1'i (bir tarafı başvurulu boş, öbürü başka carinin kalemi) iki kodda da yeşil. Yeni kodda gevşeyen yalnız amaçlanan durum.

SAYILAR
- Düzeltmesiz Yenile, 2.5.3 tabanı, tohum 101 / 303, 80 cari: yenilenen = taze devir 80 / 80; Yenile 2 = Yenile 1; Geri Al = devir öncesi 80 / 80. Devirsizden 7 cari yalnız Açık Faturalar satırında ayrıldı.
- Bağları zorlanmış tohum 501 / 502, 80 cari: taze devirle aynı 72, karşılaştırılamayan 3, farklı 5. Beşi de betiğimin artığı: reddedilen mahsubun karşı faturası tekrar koşusunda yazılmıyor.
- Yeni ↔ eski devirli dosya, 6 tohum × kilitli / kilitsiz (450 cari okuması; karttan tahsilat ve iade iptali dahil): kod farkı 0.
- İkinci devir (2027 → 2028), iade düzenleme ve iptal: iki kod aynı, Mutabakat yeşil.

KULLANICIYA SORULMALI: yok.

SONRAKİ SÜRÜME (iki kodda da aynı; farkın dışında)
- İADE SINIRI İKİNCİ DEVİRDEN SONRA AŞILIYOR (para etkili, önce buna bakın): 3 adetlik 2026 faturasında 2027'de 2, 2028'de 1 iade varken 2028'de 4. adet kabul edildi (200). e1.mjs. İlgili dosyalar 2.5.3'ten beri değişmedi (archive-invoices.mjs readArchiveInvoice yalnız kendi arşivindeki iadeleri sayar).
- Şirkette tek hareket tedarikçiye nakit ödemeyken devir "519 … / 770.90 …" farkıyla duruyor; 2.5.3'te de. a2.mjs t1-3.json, t1-4.json. Tutar ödemeye eşit; neden eksi kasa olabilir (DOĞRULANMADI).
- Taksitsiz faturada, faturaya bağlı Ocak tahsilatı da varsa fazladan 'Borç (Satıştan İade)' 100 kalıyor (t1-0.json; eski 100, 2.5.3 300, devirsiz yok). Alıştan iadede de benzer satır farkı.
- Netleşmiş tarafı arşivde olan mahsup, faturanın kartında numarasız "Mahsup · fatura" yazıyor.

DOĞRULANMADI: kullanıcının, devirden önce yazılmış kaydın bağını kalkan kaleme çevirmesi; ikinci Yenile'de eski faturanın künyesini alabilir (koddan okundu, koşulmadı).

DENENMEYEN: 2.5.2 ile devredilmiş dosyada Yenile (program reddediyor: kaynak eski sürümde; eski kodda da). Ekran: tarayıcı açıldı ama fatura kartına ulaşılamadı, görüntüye bakılmadı; kart alanları API'den okundu. Elle borç satırının kalemi kalkarken Yenile, şüpheli alacak, POS, 001 şirketi, TZ farkı, Devir Raporu PDF'i.
