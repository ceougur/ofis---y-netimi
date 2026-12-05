# 2.5.2 D5 TUR 2 — rapor (Devri Yenile ekranı + düzeltme oturumu + D5 TUR 1 kalanları)

Taban `t252-d5t2-taban` (85b8a017f). Dal: `claude/ajan-252-d5t2`. YALNIZ istemci + testler (sunucuya yazılmadı). Tasarım ve NASIL BOZULUR: `d5t2-tasarim.md` (koddan önce, 6d61594e5).
SÜREN KOŞU: (bölüm bölüm dolduruldu; son durum en altta 'DURUM' satırında).

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

| # | Ekran | Önce (taban) | Sonra |
|---|---|---|---|
| 1 | Yönetim › Yıl Sonu Devri › Durum | Son arşiv satırında yalnız Doğrula / Arşivi Aç | + **Devri Yenile** (Doğrula ile aynı görünüm — ders 57) ve **Devir Raporu** düğmeleri. 001'de Devri Yenile PASİF + altında sunucunun cümlesi: "Devri Yenile: İlk şirketin (001) devri yenilenmek istendi. İlk şirketin dosyası programın ortak dosyasıdır; …" |
| 2 | Devri Yenile penceresi | yok | Sunucunun uyarısı AYNEN ("Bu yılın beyannamesi verildiyse … Mali müşavirinizle görüşün."), Gerekçe (≥ 3 harf), "Uyarıyı okudum; devri yenilemek istiyorum" kutusu; pasif Başlat'ın nedeni görünür yazı ("Gerekçe en az 3 harf olmalı." → "Uyarıyı okuyup onay kutusunu işaretleyin."). 30.04.(K+1)'den sonra sunucunun ikinci onay cümlesi ("2026 yılının yıllık beyan dönemi geçti (30.04.2027 sonrası). …") + "Beyan dönemi geçti; düzeltmeyi yine de onaylıyorum" kutusu |
| 3 | Yıl Sonu Devri › Düzeltme Oturumu paneli | yok | "Oturum 05.01.2027 12:00'ye kadar açık kalır; …" + Düzeltme Ekranlarını Aç / Bitir / Vazgeç; Bitir sürerken aşama adıyla; bitince "Devir Yenilendi" + kalıcı Devir Raporu + "Önceki Raporlar: 1 rapor"; Vazgeç → "Düzeltmeden Vazgeçildi … Şirketin verisi değişmedi." |
| 4 | Ana sayfa — düzeltme oturumu kipi (`?hofCompany&hofArchive&yenile`) | yok | Üstte şerit "Devir Düzeltme Oturumu · 2026 Arşivi · 002 · Yenile Şirketi · 05.01.2027 12:00'ye kadar · Bitir · Vazgeç"; istekler oturuma gider (canlı borç 700 kalır, oturumda 900); izinsiz yazma → "Bu İşlem Oturumda Yapılamaz" penceresi, sunucunun cümlesi AYNEN; '+ Sayfa' yok |
| 5 | Devir Raporu (sonuç ve Durum'dan) | Ön izlemeye bağlı; sayfa yenilenince kayboluyordu (D5 TUR 1 bulgusu) | Kalıcı uçtan (`/api/admin/devir/rapor`); sayfa yenilense de yerinde; PDF / Excel; Yenile'den sonra yenilemenin raporu (yedek adı farklı), önceki rapor sayısı |
| 6 | Çalışma yılı › Kapatılacak Fatura seçicisi (tahsilat / ödeme) | Devredilmiş yılın açık faturası yok | "Arşiv 2026 · FIS2026000000002 · 20.12.2026 · Kalan ₺600,00" satırları (sunucunun `devirKalemleri`); seçilen kaleme bağlanır (otomatik dağıtıma bırakılmaz) |
| 7 | Çek / senet kartı — Bankada Tahsilde | Yeni yılın devir fiş no'su | "Ziraat Bankası · Tahsil Hesabı · 10.12.2026 · Arşiv 2026 · BNK-2026-000005" (eski yılın fişi) |
| 8 | KDV Özeti (Rapor Merkezi) | Arşiv notu yok | Dönem arşivdeyse D5 TUR 1'in ortak notu ("Bu dönemin hareketleri 2026 arşivinde: 2026 yılı 31.12.2026 tarihinde devredildi" + Arşivi Aç); Bu Ay (Ocak 2027) not yok |
| 9 | Banka › Hareketler, Kasa | Not yok | Dönem arşive düşerse aynı ortak not |
| 10 | Arşiv şeridi | "Son İşlem Tarihi …" | + "Devir Yenilendi 05.01.2027 10:00"; yönetici olmayan da görür (arsiv-bilgi) |
| 11 | Şirket seçici (yönetici olmayan) | Arşiv satırı yok | "001 · Firma · 2026 (Arşiv)" satırları (arsiv-bilgi) |
| 12 | Arşivi Aç | Pencerenin o anki seçimine bağlı (başka pencere 001'e geçince 001'in arşivi açılıyordu) | Adres şirketi taşır (`/?arsiv=2026&sirket=<id>`); seçim değişmez |
| 13 | Yedekler › Devir Yedekleri | Ham klasör adı | "Devir Öncesi Yedek · 2026 · 05.12.2026 06:00 · Ofis yöneticisi" (sunucunun `title`) |
| 14 | Devri Geri Al penceresi | Dönülecek yedeğin ham adı | Başlığıyla; yenilenmiş devirde "Bu devir 05.01.2027 10:00 tarihinde yenilendi. Geri alınca şirket ilk devirden önceki yedeğe döner; yenilemede yapılan düzeltmeler de geri alınır." |
| 15 | Devir sihirbazı Ön Denetim / Onay (C1) | Denetle durduğunda İleri açık kalabiliyordu | İleri ve Devri Başlat PASİF + "Denetle durdu; nedeni yukarıda. Düzeltip Denetle'ye yeniden basın." |
| 16 | Şirket Verisini Sıfırla (F) | Devirli dosyada da "Dönem kilidi (04.01.2027) kaldırıldı." (yanlış — kilit devir tabanına iniyordu) | Giriş: "Dönem kilidi devir tabanına (31.12.2026) iner; ondan sonraki kilit kaldırılır"; ileti: "Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi."; kilit değişmediyse kilit cümlesi yok; devirsizde eski cümle AYNEN |
| 17 | Nereye `whatsapp:batches` | Yalnız bildirim | WhatsApp penceresi açılır, Gönderimler'e basılır |
| 18 | Nereye 'Şüpheli Alacaklar' (accounts:doubtful) | Cari listesi | Cari kartının şüpheli bölümüne iner |
| 19 | Arşiv kipinde '+ Sayfa' | Görünüyordu | Arşivde ve oturumda gizli; çalışma yılında aynen |

Devirsiz dosyada: hiçbir ekranın DOM'u değişmez (§9 tablosu), istekler eskisinin alt kümesi (yalnız yönetici olmayan +1 arsiv-bilgi).

## 2. Değişen dosyalar

İstemci: `client/assets/hof-devir.js` (+558: Yenile penceresi, oturum paneli, şerit, kalıcı rapor, çakışma tablosu, C1, F cümlesi, yönelme eki, Nereye), `hof-devir.css`, `hof-core.js` (oturum kipi), `hof-boot.js`,
`hof-companies.js` (arsiv-bilgi), `hof-workspace.js` (Kasa notu + adres şirketi), `hof-bank.js` (not), `hof-invoices.js` (devir kalemi satırları), `hof-accounts.js` (seçiciye ekleme — BAŞ MİMAR KARARI §14),
`hof-report-center.js` (KDV Özeti notu — BAŞ MİMAR KARARI §14), `hof-cheques.js`, `hof-devir-yedekleri.js`, `hof-sessions.js`, `admin.js` (F).
Test: `test/devir-d5t2-saf.test.mjs` (92), `test/e2e/senaryo-d5t2-yenile.mjs` (72), `test/e2e/senaryo-d5t2-devirsiz.mjs` (23), `test/e2e/senaryo-d5t2-v251.mjs` (24). Belge: `d5t2-tasarim.md`, bu rapor.
