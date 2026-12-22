# tablo — not (ana oturuma)

## Koşular (22.12.2026, son3, `--bugun`; hepsi çıkış 0, HATA 0)
| Betik | sn | hücre | bugün tutan | tutmayan | deneme yamasında |
|---|---|---|---|---|---|
| kabul-api.mjs (sıra + kişi sütunu) | 6 | 32 | 9 | 23 | 32/32 |
| kabul-api-2.mjs (kayıt adı) | 9 | 25 | 6 | 19 | 25/25 |
| kabul-ekran.mjs (sıra ekranı) | 65 | 18 | 5 | 13 | 18/18 |
| kabul-ekran-2.mjs (ad + WhatsApp) | 50 | 19 | 7 | 12 | 19/19 |

Deneme yaması (`yama/`, `yama2.py`, `yama3.py`) yalnız betikler karşılanabilir mi diye yazıldı; ürün kodu DEĞİL, kod ajanına verilmez. Betikleri yazan el onu da yazdı: bağımsız kâhin sayılmaz.
Deneme yamasında var olan 521 test: 520 geçti, 1 düştü (tablo-borc-e1-e2: kopyada v2.4.3 etiketi yok; değişmemiş kopyada da aynı nedenle düşüyor).

## Diş (bozmalar; çıktılar `bozma-*.out`)
Değişmemiş kopyada: '+ Ekle' yeri kaldırıldı → 16 · yalnız düzeltmede yaşayan sütun düşürüldü → 22 · WhatsApp'ta `00` her yerde ülke kodu sayıldı → 222.
Deneme yamasında: cari adına kartın görünen başlığı yazıldı → 211 · yöneticinin sırası satırlara (çözümlemeye) verildi → 34, 35.

## BAŞ MİMAR KARARI GEREKİYOR
1. EH-2: plandaki düzeltme (kaynağın sırası + boş hücreler) kabulü SAĞLAMIYOR. Yalnız SATICI'sı dolu kayıtta SATICI 5, ALICI 4 dolu olur, kişi yine SATICI'ya döner. Öneri (iş emrinde K8 / madde 13): kişi, kaynak satırların doluluğuyla seçilir. Seçenek B: planın düzeltmesi yeter, hücre 31, 32 düşer.
2. Sunucudaki WhatsApp numarası (`server/lib/whatsapp/alici.mjs`): `+53 5 123 45 67` → `905351234567` ve GEÇERLİ (yanlış kişi); `+51…`, `+56…` geçersiz sayılıyor. Ekstre / hatırlatma gönderimi de okur. Öneri: `+` / `00` ile başlayana 90 eklenmesin; WhatsApp paketinde. Bu iş emrine ALINMADI.
3. Excel'in KAYIT ADI sütunu: kutu ona yazar (karar). Yazılan ad görünsün diye kart başlığı da onu okur; "başka yazımlar bugünkü gibi" sözünden kart başlığında ayrılır. Öneri: böyle kalsın.
4. Görünen adı 'Kayıt Adı' yapılmış sütun varsa ad ona yazılır (iki aynı başlık çıkmasın).
5. Yurt dışı numara 8–15 hane; Silinenler ve raporların Kayıt sütunu önce adı yazar; 'Kayıt Adı' başlığı yalnız yüklemede işaretlenir, Sheets eşitlemesinde değil.

## KULLANICIYA SORULMALI
Dosya no'su ve kişisi olmayan Sheets tablosunda adı yazılmış satır Sheets'te değişince eşitleme yönetici onayını bekler (hücre 63, bugünkü davranış). A) Uç durum böyle kalsın (BİLİNEN SINIR) — ÖNERİ. B) Bekletme, o satırın yazılmış adı düşsün.

## Kaynak çelişkileri ve seçim
- 'Serbest tablo' okunuşu ↔ veri sekmesi → veri sekmesi (karar). · EH-2'nin düzeltme cümlesi ↔ kabulü → kabul esas alındı (1. madde).
- Tasarım kişi sütunu hatasını 'ayrı bulgu', plan 'aynı turda' diyor → plan. · Çürütmenin tasarımı düzelttiği yerlerde çürütme. · Serbest sayfayla ilgili çürütme maddesi kapsam dışı.

## Öbür paketlerle ortak dosya
hof-workspace.js (waresim `whatsapp()`; ekran `SIDE_ITEMS`, arama), hof-insight.js (ekran: göstergeler), hof-ui.css, package.json, ci.yml, release.yml: işlevler ayrı, aynı dosya. EK-5'in başlık düğmesi aynı satırda.

## SONRAKİ SÜRÜME
'+ Ekle' öbür açık bilgisayarda yenilemeden görünmüyor (9 sn beklendi, bugünkü davranış) · görev listesi ve sohbette kayıt adı.

## DENENMEYEN
v2.5.2 ile bozulmuş dosyanın açılışı · Windows · 100.000 satırda süre · yedekten dönüş ve devir · gerçek Google Sheets (yerel sahte adres) · dokunmatik · taksit ve fatura WhatsApp düğmeleri ekrandan (cari ve kayıt kartı denendi) · '+ Yeni Cari'de ad yazınca kendiliğinden bulma · elle genişliğin eski anahtardan taşınması · düğme görünüm uyumu (ekran görüntüsüne bakılmadı) · tam npm test ve e2e (yasak).

## Bağımsız göz (goz-a) düzeltmesi
kabul-ekran-2'ye `Tel:0049 …` (221) ve `+0500 …` (222) eklendi: son3 `--bugun` çıkış 0; deneme yamasında artık 18/19 (221, `Tel:0049` yüzünden; kuralın düzeltilmiş hâli goz-a/tel2.mjs'te 8/8). run.mjs:455 8 → 9 iş emrine yazıldı.
