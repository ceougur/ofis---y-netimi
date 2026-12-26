# DAR KONTROL 2 (f0a109875..483df167b)
YÜKSEK / ORTA YOK. DÜŞÜK YOK. Farkın üç işi de beklenen gibi çalışıyor.

## Temiz çıkanlar (iki kopyada aynı betik; k = once / yeni)
- Uç değerler (b1.mjs, resim g/b1-bir.png; üst eski, alt yeni): boş, "—", "-", "7", "7. Ekip", "A", 47 harfli ad, "Yeni", "Aktif", "İptal", "Red", "Ayşe Açık", "(Ali)", emoji, ".". Boş ve çizgi
  süs almıyor; ad ilk, orta ve son kolonda 39 px'te başlıyor. Son ve orta kolonda bütün genişlikler ve kesilme payı eskiyle aynı. İlk kolondayken kolon 11 px genişliyor (123 → 134).
- İlk kolon (c1.mjs, g/c1-bir.png): Sorumlu ilkken baş harf artık adın üstünde değil (yazı 16 → 39 px); × düğmesi satır başının ilk 10-12 px'inde, adı ve baş harfi örtmüyor. Seçili satır, sık görünüm,
  hof-wide ve yana kaydırma doğru.
- Kategori ilkken (c1.mjs): uyarılı ve uyarısız satırda yazı aynı yerde (31 px; eskide uyarılı satır 16 px); renk noktası ve uyarı noktası birlikte. "Ödenen" çubuğunun kuralı farkta değişmedi.
- Gezinti (d1.mjs, fark.py): genel ofis 20 adım (bütün sekmeler, dönüş, sıralama, seçme, yenileme, arama): yanlış / eski renk 0; metin, title, genişlik, sağdaki kart, kişi dışı hücrelerin stili fark 0.
  İcra ofisi 8 adım: fark 0.
- Analiz 4,5 sn geciktirildi (e1.mjs): önce renk ve süs yok, gelince Sorumlu renkleniyor.
- hof-home.js ya da hof-home.css gelmedi (e1.mjs): HOF.home yok, tablo resmi iki kopyada bayt bayt aynı (sha1 140cbe8df6).
- 300 satır boyama (f1.mjs, ikişer koşu, makine yükü ~5, yalnız gösterge): ortanca 85 / 87 ms → 81 / 87 ms.
- 390 ve 768 px (h1.mjs): kişi kolonu ölçüleri aynı, yana taşma yok.
- Denetimler: ayar 2/2 yeşil (16), tablo 3/3 yeşil (41). Eski kodda ayar 3 kırmızı, üçü de beklenen nedenle: daire "0px false", kişi payı -16, kategori rengi yok.
  Bildirim yarışı zorla üretildi (araya "Kurtarma anahtarı" bildirimi): yeni test yeşil, eski test "Excel indi: Kurtarma anahtarı oluşturulmadı" ile kırmızı. Eski test zorlamasız 1 koşuda yeşildi.

## SONRAKİ SÜRÜME
- Harfle başlayan sözcüğü olmayan ad ("7", "(Ali)") daire yerine küçük renk noktası alıyor; ilk kolonda ve uyarılı satırda renk noktası çizilmiyor, uyarı noktası iki kez üst üste (eskide de iki kez).
- Rengi adın yazısı belirliyor: "Red", "Ayşe Açık" gibi adlar durum rengi alır (kırmızı / sarı daire). Yazı ve sayı değişmiyor.
- Sorumlu ilk kolonda elle 44 px'e daraltılırsa addan bir harf görünür (öbür kolonlarda eskiden de böyle).

## DOĞRULANMADI
- İlk kolonda kategori + uyarı + hatalı hücre: "!" işareti uyarı noktasına dönüşüyor (eskide "!" kalıyordu). Yalnız elle zorlanınca; quality.mjs hatayı biçimli rollere (telefon, TC, IBAN...) koyuyor,
  kategori ve kişi kolonuna konduğu bir veri üretemedim.

## DENENMEYEN
- Uç değerlerde analiz yanıtındaki rol sınamada "sorumlu"ya sabitlendi: bu kadar bozuk değerle program kolonu "metin" sayıyor ve iki kopyada da süs koymuyor. Gezinti ve ilk kolon sınamaları gerçek rolle.
- 44 px daraltma stil yazılarak yapıldı, tutamaçla sürüklenmedi. sheets / excelsiz / boş ofis, "Ödenen" ilk kolonda, Windows, tam npm test, senaryonun öbür adımları koşulmadı.
