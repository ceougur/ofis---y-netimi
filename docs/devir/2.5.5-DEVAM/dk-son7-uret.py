# Son iki dar kontrolün görev metinleri (24.12.2026): dk-gider-2 (Gider Ödemesi'nin borç sırası) ve dk-devir-2 (devirde evrak, kâr aktarımı, kâğıt ve yazılar). Ortak kurallar dk-alinan-istem.txt'ten.
import sys
D = "/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/"
t = open(D + "dk-alinan-istem.txt", encoding="utf-8").read()
bil = t[t.index("## Bilinenler (bulgu sayma)"):]
SINIR = """- 24.12.2026'da BİLİNEN SINIR yazılanlar (yeniden bildirme): devredilmiş dosyada KUTUSUZ ödemenin geçen yıl alınan paradan önce Alacak Yaz'ı kapatması · aynı kişiyle geçen yıldan hem açık satış hem açık alış varsa devirden sonra Açık Faturalar'ın yalnız farkı göstermesi · aynı Alacak Yaz'ın iki taksit kartında sayılması (taksitli fatura + Mevcut Borç kartı + iade) · 2028'de açılan Devri Yenile oturumunda fazla iade · ilk devri 2.5.4 ile yapılmış dosyada ikinci devirden sonra taksitin yeri · "hep işaretli gelsin" carisinde kutunun işaretli gelmesi · Karşılığını Yaz listesinin yalnız verilen avansı yazması.
"""
def ortak(ad, kostu):
    b = bil.replace("dk-alinan", ad)
    i = b.index("- Davalık (şüpheli) müşteri + iadeli fatura"); b = b[:i] + SINIR + b[i:]
    i = b.index("ANA OTURUM KOŞTU (yeniden koşma):"); j = b.index("\n", i); b = b[:i] + "ANA OTURUM KOŞTU (yeniden koşma): " + kostu + b[j:]
    assert "ANA YANIT en geç 45 dakikada" in b
    b = b.replace("ONCELIK=5 YER_BEKLE=7000 bash", "ONCELIK=5 YER=4 YER_BEKLE=7000 bash"); assert "YER=4" in b
    return b.replace("ANA YANIT en geç 45 dakikada", "ANA YANIT en geç 40 dakikada (makinede tam test de koşuyor: az ama ayırt edici koşu seç)")
HAZIRLIK = """Kendi ağacın: `git fetch origin claude/ajan-255-aday-ana`, `git reset --hard a3a095fce`, `git log --oneline -1` ile doğrula, `git sparse-checkout set --no-cone '/*' '!/docs/kanit/'`, `ln -s /home/user/ofis---y-netimi/node_modules node_modules` (`npm ci` YOK). Ağaç bütün 2.5.5 kodunu taşır (yayımlanacak program budur); yalnız aşağıdaki fark senin.
"""
ESKI = "   ÖNCEKİ kod: 84b0e6e35 (ayrı kopyada). Yayındaki sürüm: etiket `v2.5.4` (`test/guvenilirlik/surumler.mjs` `bootVersion(\"v2.5.4\", …)` gerçek kodunu açar).\n"

g = """Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. TEK farkı incelersin: "Gider Ödemesi" borç sırasında önce açık borçları, en son o kişiden ALINMIŞ parayı kapatır; gider de o sıradan ölçülür. Bu bir PARA KURALIDIR ve programın para çekirdeğine (tek borç sırası) dokunur. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
""" + HAZIRLIK + """`git diff 84b0e6e35..a3a095fce -- server/lib/expense-payment.mjs server/lib/accounts.mjs server/lib/account-lines.mjs server/lib/obligation-queue.mjs server/lib/devir/history.mjs server/routes/accounts.mjs client/assets/hof-accounts.js test/gider-alinan-para-255.test.mjs test/gider-formu-255.test.mjs test/e2e/senaryo-gider-odemesi-255.mjs`""" + ESKI + """
## Kararlar
- S-PG-3 = A (KULLANICI, 02.12.2026): "açık borç varken otomatik bölme — önce açık borç kapanır, kalan karşılık olur"; sorunun örneği: "3.000 açık + 12.000 ödeme: karşılık 9.000, bakiye 0".
- S-255-37 = A (KULLANICI, 24.12.2026): "cariden ALINMIŞ, geri verilmemiş para Gider Ödemesi'nde açık borç SAYILMAZ. Kutu görünür; işaretlenirse ödemenin tamamı (öbür açık borçları aşan kısmı) gider yazılır, alınan para borç olarak kalır; işaretlenmezse ödeme bugünkü gibi borçtan düşer. Alış faturası, Alacak Yaz, açılış ve iade borcu ESKİSİ GİBİ önce kapanır."
- S-PG-6 / S-PG-8 = A (KULLANICI): kutu sonradan (Düzelt) işaretlenince karşılık ödemenin açık kalan kısmı kadar; işaretli ödemenin tutarı değişince açık borca giden kısım SABİT kalır.
- S95, S97, S98, S99, S102, S103 = A (KULLANICI; tek borç sırası): bağsız ödeme önce açık karşı satırları, artarsa ÖNCEKİ günlerde netleşmiş iki belgeyi geri açar; aynı günün netleşmesi kesindir; avans da kalemdir, kendi günüyle sıraya girer. KULLANICI (24.12.2026, kutusuz tahsilat / ödeme için, AYNEN: "ESKİDEN BAŞLAYARAK BORCU KAPATSIN").
- BAŞ MİMAR YORUMU (değerlendir): (a) işaretli ödeme sıraya işaretsizle AYNI yerden girer, yalnız alınan parayı en son kapatır. (b) Baştan işaretlenen ödeme = işaretsiz girilip hemen işaretlenen ödeme. (c) Sonradan işaretlemede gider = bugün hiçbir kalemi kapatmayan kısım + ödeme gününde ya da daha önce alınmış parayı kapatan kısım; ödemeden SONRA alınmış para avansın geri gelmesidir. (d) Carinin bize de borcu varsa (satış) o ayrı durur, ödeme bizim borcumuzu kapatır.

## Elle hesaplanmış hücreler (TL; cari "Diğer"; bakiye eksi = biz borçluyuz)
| No | Adım | Beklenen | Önceki kod |
|---|---|---|---|
| 1 | 01.09 Tahsilat 50.000; 05.09 alış 8.000; 10.09, 10.10, 10.11, 10.12 işaretli Ödeme 20.000'er | gider 12.000 / 20.000 / 20.000 / 20.000; bakiye hep −50.000; fatura 10.09'da kapanır | her ay 12.000; fatura hep açık |
| 2 | 01.09 satış 5.000; 05.09 alış 8.000; 10.09 işaretli Ödeme 10.000 | gider 2.000; alış kapalı, satış 5.000 açık; bakiye +5.000 | gider 7.000; bakiye 0 |
| 3 | 2, ödeme işaretsiz girilip Düzelt'ten işaretlenir | 2 ile aynı | gider 2.000 |
| 4 | 01.09 satış 10.000; 02.09 Tahsilat 10.000 (faturaya bağlı / bağsız); 05.09 tam iade; 10.09 işaretli Ödeme 12.000 | ikisinde de gider 2.000, bakiye 0 | bağsızda gider 12.000 |
| 5 | 10.10 Tahsilat 10.000; 10.12 iki işaretsiz Ödeme 8.000; ilki Düzelt'ten işaretlenir | gider 8.000; bakiye −2.000 | gider 2.000 |
| 6 | 16.10 işaretsiz Ödeme 9.000; 20.10 Tahsilat 4.000; Düzelt'ten işaretlenir | gider 5.000; bakiye 0 | aynı |
| 7 | 1'in ilk ödemesi 2026'da, Yıl Sonu Devri, Ocak'ta geçen yılın bir faturasına iade, sonra işaretli Ödeme | devredilmemiş (31.12 kilitli) ikizle AYNI | — |

## İddialar (her birine hüküm ver)
(G1) KUTUYU KULLANMAYAN HİÇBİR ŞEY DEĞİŞMEZ: işaretli ödemesi olmayan caride bakiye, Gecikmiş, Açık Faturalar, Vade Takip, Alacak Yaşlandırma, taksitler, Kapatılacak Fatura, Mahsup Et, Nakit Akışı önceki kodla satır satır aynı (rastgele işlem dizileriyle, müşteri / tedarikçi / diğer).
(G2) Baştan işaretlenen = girilip hemen işaretlenen: her tür açık borç (alış, Alacak Yaz, açılış, iade, taksitli fatura, çek / senet), aynı gün ve ayrı gün, karşı yönlü borç, alınan para nakit / havale / çek / taksit kartı fazlası.
(G3) İşaretli ödeme varken düzeltme (tutar, tarih, yol, cari), silme, geri yükleme, borcun sonradan silinmesi / iptali, Dönem Kilidi, Karşılığını Yaz: bakiye, gider, fatura durumu ve listeler birbirini tutar; Kalan'lar toplamı = bakiye.
(G4) DEVİRLİ = DEVİRSİZ (işaretli ödeme eski yılda ya da yeni yılda; geçen yılın faturasına iade, Devri Yenile, Devri Geri Al).
(G5) Yeni ödeme ve Düzelt penceresindeki tutar = kaydedince yazılan tutar; hızlı yazım, tarih / tutar / kutu sırası, geç gelen ya da kopan yanıtta yanlış tutar kalmaz.
(G6) Mutabakat Testi yeşil; Mizan dengeli; gider doğru hesapta.
(H) Hız: 2.000 hareketli caride kart, ödeme formu ve kayıt önceki kodla aynı düzeyde.
(T1) Yeni testlerin dişi: hangi yanlış kodu geçirirdi?

""" + ortak("dk-gider-2", "farktaki yeni testler ve önceki koddaki kırmızıları, gider ve devir komşu testleri, iki bağımsız hesap modelinin Gider Ödemesi senaryoları (iki saat dilimi).")
d = """Sen DestekOfis 2.5.5'te bağımsız DAR KONTROL incelemecisisin. BEŞ küçük farkı incelersin: (A) devirde Excel'den yüklenmiş çek / senet, (B) geçen yıl ciro edilmiş çek / senedin yeni yılda karşılıksız çıkması, (C) geçen yılın kârının ikinci devirde aktarılması, (D) taksit kartının makbuzu ve ekstresi, (E) Mutabakat Testi'nin Şüpheli Alacak yazısı. Yalnız HATA ararsın; iddiaları GERÇEK programda çürütmeye çalışırsın.

## Kapsam (yalnız bu fark)
""" + HAZIRLIK + """`git diff 84b0e6e35..a3a095fce -- server/lib/ledger-opening.mjs server/routes/cheques.mjs server/lib/financial-statements.mjs server/lib/devir/plan.mjs server/lib/plan-report.mjs server/lib/integrity.mjs client/assets/hof-plans.js test/devir-evrak-255.test.mjs test/devir-ikinci-yil-255.test.mjs test/kart-kalan-sinir-255.test.mjs test/mutabakat-uyari-yazisi-255.test.mjs`""" + ESKI + """
## Kararlar
- S-KD3-3 = a (KULLANICI): "devirli = devirsiz". DEVİR NEDEN DURDU (KULLANICI, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program").
- S-255-21 = A (KULLANICI): ikinci devirde geçen yılın kârını / zararını program 570 / 580'e yılıyla aktarır. İş emrinin sınırı (BAŞ MİMAR, değerlendir): kullanıcının fişle 590 / 591'den 570 / 580'e aldığı tutar ikinci kez aktarılmaz. S-DKDV-1 = B (KULLANICI): "Açılış Eşleştirme ile yıl içinde 590'a yazılan tutar YILIN kârının parçası".
- S-254-KART-KALAN = B, S-255-9 = A (KULLANICI): Alacak Yaz ve alışla kapanan tutar kartın Kalan'ından düşer, kendi adıyla ayrı durur. S151 = B, S158 = A (KULLANICI): iade / değersiz tahsilat sayılmaz, ayrı gösterilir. S118 = B (KULLANICI): karttan tahsilat sınırı kartın kendi kalanından.
- KULLANICI (24.12.2026, AYNEN: "Hatayı ve çıkış yolunu program söylüyor mu kullanıcıya") → Mutabakat Testi hangi cari, hangi satır, ne yapmalı diye yazar. BAŞ MİMAR YORUMU (değerlendir): bozukluk birden çok carideyse program tek tek düzeltmeyi kabul etmediğinden "DestekOfis desteğine başvurun" yazılır; denetimin kendisi ve kapı DEĞİŞMEZ.

## Elle hesaplanmış hücreler (TL)
| No | Adım | Beklenen | Önceki kod |
|---|---|---|---|
| A1 | Excel'den cariye işlenmeden yüklenmiş alınan çek 1.000, verilen çek 700, alınan senet 400; hepsi 31.12'de portföyde; Yıl Sonu Devri | devir tamam; yeni yılda 101 = 1.000, 121 = 400, 103 = −700; Mutabakat yeşil | "Devir Denetimi Tutmadı" |
| A2 | A1'den sonra Ocak'ta her birine tahsil / ödeme / ciro / iade / karşılıksız | 31.12 kilitli, devredilmemiş ikizle aynı bakiye, Kasa ve mizan | — |
| B1 | müşteriden çek 900, 20.12'de tedarikçiye (borcumuz 810) ciro 900; devir; 10.01 karşılıksız | müşteri 900 borçlu; tedarikçi bakiyesi cirodan önceki hâline döner; 101 değişmez | 409, "yöneticinize bildirin" |
| B2 | B1, çek bir taksite sayılmış; B3, çek carisiz (Excel) | ikizle aynı | B3'te 409 |
| C1 | 2026 kârı 100.000; 2027'de Açılış Eşleştirme 590 B 100.000 / 570 A 105.000 (519'da 5.000 varken); 2027 kârı 80.000; ikinci devir | 570 105.000, 590 80.000 | 570 205.000, 590 −20.000 |
| C2 | C1 kısmi (40.000) | 570.2026 60.000 + elle alınan; 590 80.000 | 570.2026 100.000 |
| C3 | zarar eşi (591 → 580); fişin ters kaydı; 590'a ALACAK yazılan 5.000 | zararda simetrik; ters kayıttan sonra yeniden aktarılır; alacak o yılın kârı | — |
| D1 | kart 900, Alacak Yaz 100, alış 50, karttan 200 | makbuzda ve ekstrede: tahsil edilen 200, kalan 550, Alacak Yaz ile kapanan 100, alış ile kapanan 50 | 150'nin nedeni yazmaz |
| E1 | bir carinin bir satırı bozuk / iki satırı bozuk / iki cari / beş cari | satır bir kez; beşte üç ad + "(ve 2 cari daha)"; birden çok caride destek yolu | "(ve 7 satır daha)" |

## İddialar (her birine hüküm ver)
(A) Excel'den yüklenmiş (cariye işlenmemiş) evrak hiçbir durumda devri durdurmaz ve yeni yılda bir kez sayılır: türleri (alınan / verilen; çek / senet; banka hesabına bağlı; tahsile verilmiş; 31.12'de karşılıksız / ciro edilmiş / tahsil edilmiş), iki devir seçeneği, Devri Yenile, Devri Geri Al, ikinci devir, 2.5.4 ile devredilmiş dosyanın yeni kodla açılması. Cariye işlenmiş evrak da aynen eskisi gibi.
(B) Karşılıksız, devredilmemiş ikizle aynı bakiyeleri, taksitleri ve hesapları verir; ciro edilmeden dönen, iki kez dönen, geri yüklenen, silinen evrak dahil. Devredilmemiş dosyada hiçbir şey değişmez.
(C) Üç devirli kâr / zarar dizilerinde Özkaynak toplamı ve her satır doğru; Aktif = Pasif; müşavirin hiçbir fişi iki kez sayılmaz ya da kaybolmaz.
(D) Kâğıttaki Toplam = Tahsil edilen + Kalan + yazılan öbür tutarlar (iade, değersiz, Alacak Yaz, alış, kapalı kart, Excel kartı, devirli kart); satır sayfaya sığar; hiç kapanan yoksa satır çıkmaz. + Tahsilat ipucu söylediğini yapar.
(E) Yazı doğru cariyi, satırı ve ÇALIŞAN yolu söyler; denetimin sonucu ve sayısı değişmemiştir.
(T1) Yeni testlerin dişi: hangi yanlış kodu geçirirdi?

""" + ortak("dk-devir-2", "farktaki yeni testler ve önceki koddaki kırmızıları, devir komşu testleri, muhasebe modelinin devirli 130 senaryosu.")
for ad, m in (("dk-gider-2", g), ("dk-devir-2", d)):
    assert "dk-alinan" not in m.replace("test/gider-alinan", ""), ad
    open(D + ad + "-istem.txt", "w", encoding="utf-8").write(m); print(ad, len(m))
