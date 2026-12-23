HÜKÜM: GERİLEME / KARARA AYKIRI bulgu YOK (YÜKSEK / ORTA / DÜŞÜK bulgu yok).

Fark `t254-d2t2..t254-rapor` (db97a174d); eski kod t254-d2t2, yayındaki 2.5.3 = ana-yk/son3. Betikler `docs/devir/2.5.4-DEVAM/dk-rapor-betik/`; veri programın kendi API'sinden, beklenen sayılar elle
(`ortak.mjs` kur). Ortam: 4 çekirdek, koşular yuk-yer.sh altında tek tek; hepsinin çıkış kodu 0.

## İddialar
- (1) DOĞRU: 47 cari × 9 durum: rapor = cari kartı = Cari ekranı = elle hesap; satırlar = TOPLAM = özet = Anlık Durum = Birleşik Rapor (20.12.2026'da 13.345,00; 10.01.2027'de 15.755,00).
- (2) DOĞRU: Cari Listesi süzgeci = Cari ekranı süzgeci (277 cari, 4 tür × 6 bakiye). Cari Mizanı'nın iki yolu, seçilen dönemin mizanında satırı olan carilerde aynı: 12 hazır dönemin 11'inde bütün gecikmişler (149 / 149);
  "Geçen Ay"da 28 / 149, çünkü öbürlerinin bütün hareketi dönemden sonra ve mizanda hiç satırları yok (süzgeçsiz mizanda da yok; kural farktan önce de aynı — finance-report.mjs:53).
- (3) DOĞRU: aynı veride Birleşik Rapor ve Anlık Durum eski = yeni 13.345,00 (devirlide 15.755,00); yalnız başlık değişti.
- (4) DOĞRU: 873 okuma eski ↔ yeni (seçili cari istemeyen bütün raporlar, ekranlar, 4 rol, mobil, PDF / Excel); değişen yalnız Cari Listesi raporu (ekran, PDF, Excel, mobil), "Gecikmiş Borcu Olanlar"
  seçili Cari Mizanı, Birleşik Rapor'un başlığı ve rapor kataloğundaki açıklama. Borç / Alacak / Bakiye sütunları Cari ekranıyla aynı.

## Sınıf tablosu (20.12.2026; TL; 2.5.3 = eski, `diff` yalnız başlık satırında)
| Sınıf | Eski | Yeni | Kart |
|---|---|---|---|
| Vadesi geçmiş fatura / bugün dolan / gelecek / vadesiz / karışık vade | 0 / 0 / 0 / 0 / 0 | 600 / 0 / 0 / 350 / 210 | aynı |
| Kısmi: nakit, havale, POS, çek, senet, ciro, Mahsup Et, Alacak Yaz, bağsız nakit | hepsi 0 | 500, 450, 480, 400, 470, 430, 390, 510, 520 | aynı |
| Satış iadesi kısmi / tam; para iadesi | 0 / 0; 0 | 300 / 0; 680 | aynı |
| Kart: bağlı / bağsız (kullanıcının sorusu) / taksit iadesi / Mevcut Borç / kapalı / iki kart / kart + fatura | 600 / 900 / 600 / 300 / 0 / 850 / 130 | 600 / 500 / 600 / 300 / 310 / 450 / 330 | aynı |
| Şüpheli tümü / payı / değersiz / kartta şüpheli | 0 / 0 / 0 / 600 | 0 / 350 / 300 / 400 | aynı |
| Avans tam / kısmi; vadeli açılış geçmiş / gelecek; borç kaydı geçmiş / bugün / gelecek / sözlü | hepsi 0 | 0 / 400; 720 / 0; 250 / 0 / 0 / 280 | aynı |
| Tedarikçi borcu / çek ciro edilen tedarikçi / faturasız avans verilen tedarikçi; Diğer türü | hepsi 0 | 0 / 0 / 310; 160 | aynı |
| İki yönlü borçlu / alacaklı; pasif; iptal fatura; hareketsiz; geri yüklenen; silinen | hepsi 0; silinen yok | 390 / 0; 120; 0; 0; 145; silinen yok | aynı |
| TOPLAM | 3.980 | 13.345 | 13.345 |

Vade Takip'te carinin vadesi geçmiş kalemleri aynı sayı; tek fark ödeme sözü verilen borç (280: Vade Takip söz gününde gösterir; eskiden de böyle).

## Koşular
- (b) Aynı liste farksız: yeni kodla devredilmiş (iki seçenek de), 2.5.3'ün kodunda kurulup devredilmiş ve yeni kodla açılmış, 2026 arşivi, Dönem Kilidi 30.11.2026, ikinci şirket (13.422; Birleşik toplam 26.767).
  Rastgele 200 işlem × 2 (devirli tohum 7, devirsiz tohum 42; 330 kabul, 70 red): 16 ara denetimde uyuşmayan 0.
- (c) 351 denetim × 2 dosya (277 carili; devirli): uyuşmayan 0 — tür × bakiye, ekran = Excel = PDF toplamı, boş sonuç (0,00 TL, TOPLAM satırı yok), 12 hazır dönem.
- (d) Cari Listesi, Cari Mizanı, Birleşik Rapor, mobil rapor: yönetici ve muhasebe 200, avukat ve personel 403; eski = yeni.
- (e) Kalan "Geciken" adları (Taksit Kartları, Taksitler ekranı, Grup Raporu'nun Geciken Taksit sütunları, Geciken Taksitler, Taksit Performansı, kart PDF'i) taksit kartı sayısıdır; "Gecikmiş Borç" adlı her yerde
  sayı kartınki (Grup Raporu 26.570 = Cari Listesi 26.570). Mobil süzgecin adı "Gecikenler": anlamı bozmaz. Yazım düzeni uygun; kılavuzda eski ad yok.
- (f) 14 yanlış kod: 11'i yeni testte yakalandı (pasif atlayan, yalnız taksit, yalnız fatura, bakiyeye bakan, süzgeçte borçlu, tür yok sayan…). Yaşayan 3: aşağıda. Değişen eski testlerde beklenen sayı testin kendi
  defterinden / elle (raporlar-224: 110, 500, 120, 0; tyk-api: 1.100), programdan değil.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME (programı etkilemez ya da farktan önce de aynı)
- Yaşayan mutantlar: süzgecin ekrandaki adı (client/assets/hof-report-center.js:75) ve Anlık Durum'un "gecikmiş borç" yazısı (client/assets/hof-overview.js:151) hiçbir birim testte tutulmuyor; senaryo-224 seçeneği adıyla
  değil değeriyle seçiyor (satır 426). "Bugün dolan gecikmiş sayılır" yanlışını yeni test geçirir (HESAP'ta bugün dolan kalem yok; ortak hesabın konusu, bu farkın değil).
- Faturasız avans verilen tedarikçi (310) artık raporda da Gecikmiş Borç'ta görünür: kart ve Cari ekranı zaten böyle gösteriyordu.
- Alacak Yaşlandırma'nın "Toplam Gecikmiş"i Gecikmiş Borç'tan farklı (41.960 ↔ 26.570): farktan önce de aynı; nedeni incelenmedi.

## DOĞRULANMADI
Yok.

## DENENMEYEN
Ekran senaryoları ve ekran görüntüsü, tam npm test, hız, Windows, seçili cari isteyen raporların eski ↔ yeni karşılaştırması, Excel / Sheets'ten yüklenmiş cariler, WhatsApp gönderimi (metin yalnız kaynakta okundu),
gerçek telefon (mobil uçlar masaüstü oturumuyla okundu).
