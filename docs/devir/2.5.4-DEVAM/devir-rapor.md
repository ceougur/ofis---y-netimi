ANA YANIT HAZIR: 161a6b5f2 (14:20 UTC)

# 2.5.4 `devir` paketi — yazan ajanın raporu (22.12.2026)

Taban t254-taban (0643dcaa1). İş emri docs/devir/2.5.4-DEVAM/devir-girdi.md. Yedek dal `claude/ajan-254-devir`. Devir hesabı, para satırı, kilit / dondurma kuralı ve göç DEĞİŞMEDİ.

## 1. Değişen davranış (önce → sonra)

### 1.1 Adım cümleleri (DEVİR NEDEN DURDU) — P = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın"
| Nerede çıkar | Önce | Sonra |
|---|---|---|
| Ön Denetim nedenlerinin son adımı (preflight RESTART) | Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın | P |
| Kilitli dönemin defteri nedenleri (3 yer) | Dondurma bitince Ön İzleme'yi yeniden başlatın | Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın |
| Plan sorunu nedenleri | Düzeltmeden sonra Ön İzleme'yi yeniden başlatın | Düzeltmeden sonra Ön Denetim adımında Yeniden Denetle'ye basın |
| Uygulama iletileri (iletiler 234, 509) | Yıl Sonu Devri'nde Ön İzleme'yi yeniden başlatın | P |
| Ön izlemesiz başlatma (254) | Yıl Sonu Devri'nde Ön İzleme'yi başlatın | P |
| Özet ve bayat / bulunamayan ön izleme (iletiler 200, 215, 262, 352; routes/devir 425, 436) | Ön İzleme'yi yeniden başlatın | P |
| iletiler 316, 319 | Ön İzleme'yi yeniden başlatıp devri yeniden deneyin | Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden deneyin |
| Atanmamış banka hareketi (391) | Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın | Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın |
| POS bekleyen (430) | Sonra Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın | Sonra Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın |
| iletiler 444 | Sonra Ön İzleme'yi yeniden başlatıp devri yeniden onaylayın | Sonra Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden onaylayın |
| Devri Yenile oturumunda aynı adımlar (yenileAdimi) | (yeni cümle tanınmazdı) | "Düzeltme oturumunda Bitir'e yeniden basın" / "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın" / "Sonra düzeltme oturumunda Bitir'e yeniden basın"; saklı kayıtlardaki eski sözler aynı sonucu verir |
| Yeniden başlatma bekleniyor, bekleyen iş Devri Geri Al | Açılışta Yıl Sonu Devri'nde sonucu ve Devir Raporu'nu kontrol edin | Açılışta Yıl Sonu Devri'nde geri almanın sonucunu kontrol edin |
| Düzeltme oturumunda kilitli fatura, Düzenle / Sil nedeni | Düzenlemek (Silmek) için dönem kilidi açılmalı. | Düzenlemek (Silmek) için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın. (çalışma yılında eski cümle aynen) |
| YENİ: Geri Almanın Sonucu Okunamadı | — | "2026 yılının devrini geri alma işinin sonucu okunamadı (program yeniden başlamış olabilir)" + neden, üç adım, Nereye: Yıl Sonu Devri |

### 1.2 Devir Raporu (ekran = PDF = Excel)
- Kapanış satırının adı "… — Kapanış Öncesi / Sonrası" → "… — Kapanış Öncesi / Kapanış Sonrası / Kapanış Tutarı"; saklı eski raporlar okunurken aynı ad (dosya yazılmaz). Sayılar aynen: satış 10.000, gider 4.000 → 602 −10.000 / 0 / −10.000; 770 4.000 / 0 / 4.000; 590 0 / −6.000 / 6.000.
- Özet Not "590 / 591 vergi öncesi dönem sonucudur." → "Kâr / zarar vergi öncesidir."
- Bütün rapor PDF'leri: özet kutusunda 7 puntoda da sığmayan değer "…" ile kesilmez, ikinci satıra iner; böyle değer yoksa çizim aynı.

### 1.3 Devri Geri Al
- Pencere: "Devir geri alındı." yalnız sonuç şirketin dosyasından okununca. 001'de program kendiliğinden başlayamıyorsa "Devri geri alma hazırlandı. Programı kapatıp yeniden açın; …" (önce: iş bitince "Devir geri alındı." yazıyordu). Yarıda kesilen / açılışta uygulanamayan geri alma nedeniyle yazılır.
- Yıl Sonu Devri › Durum: seçili şirketin son geri alması ("2026 yılının devri … tarihinde geri alındı; …" ya da "Son Devri Geri Alma Uygulanamadı" kartı). Yeniden devir, yenileme, şirket sıfırlama ve yedekten geri yüklemeden sonra görünmez.
- Yeni uç GET /api/admin/devir/geri-al/sonuc (yetki system.manage).

### 1.4 Ekran
- Onay adımında sayfa yenilenince şirket kodu kutusu dolu gelir.
- 'Nereye' (Yönetim dışında): yeni sekmede açılır, sayfa yerinde kalır; oturumda oturumun adresiyle; yetkisiz kullanıcıda ve kapanmış oturumda düz yazı (önce: düzeltme oturumunun penceresi dışında tıklanınca bir şey olmuyordu; orada aynı sekmeyi Yönetim'e götürüyordu).
- Dönem Kilidi (Yönetim › Sistem ve oturum penceresi): süre 30 sn → 3 dk; "Kilit uygulanıyor… / Kilit kaldırılıyor… Büyük dosyada bir dakikayı bulabilir; bu sırada program geç yanıt verebilir. Pencereyi kapatsanız da işlem sürer."; üç denetim kapalı, ikinci istek gitmez; ret yazılan günü silmez; yanıt gelmezse gün sunucudan okunur ("Sunucudan yanıt alınamadı; …" / "Kilit durumu okunamadı; …"); Mutabakat Testi beklenmez.

## 2. Değişen dosyalar
server/lib/devir/{iletiler,preflight,report}.mjs, server/routes/devir.mjs, server/lib/company-backups.mjs, server/lib/report-pdf.mjs, server/lib/period.mjs, server/routes/invoices.mjs (iki cümle), client/assets/{hof-core,hof-devir,admin}.js.
Yeni testler: test/devir-metin-254.test.mjs, test/devir-geri-al-sonuc-254.test.mjs, test/e2e/senaryo-devir-254.mjs, test/e2e/senaryo-kilit-bekleme-254.mjs.
Beklentisi değişen: iş emri §6'daki 14 dosya (yalnız adım cümlesi) + LİSTEDE OLMAYAN iki dosya: test/devir-dz1-253.test.mjs (saklı raporda Kapanış adı — 3.3-2 gereği), test/e2e/senaryo-msux-253.mjs ('Nereye' yeni sekmede — 3.6-2 gereği).
