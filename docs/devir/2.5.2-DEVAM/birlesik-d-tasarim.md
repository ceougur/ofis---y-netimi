# Birleşik düzeltme turu — D (devir) — tasarım notu (2.5.2, 10.12.2026)

Taban: `t252-s7-d` (c319431b4). Yedek dalı: `claude/ajan-252-birlesik-d`. Görev metni: `docs/devir/2.5.2-DEVAM/birlesik-d-istem.txt`.

SÜREN KOŞU: İş 7 kâhin cari / defter (taban ↔ yeni, iki TZ) başlıyor. Bitenler: İş 0, İş 1 (09cfa263a), İş 2 (21569996d), İş 3 (a)(c) (dee4d8380), İş 4 (f6089d2ed), İş 5 (e37f1c04c), İş 6 (bu commit; s174a SON DURUM 10.01 / 20.01 / 15.03 / 15.04.2027 × iki seçenek × iki TZ × taban / yeni: bakiye, Gecikmiş, kart, açık kalem, Yaşlandırma, Mutabakat devirli = devirsiz; fark yalnız açılış satırlarının dağılımı (Ekstre devir satırları, 120'de Ocak açılış fişi — kapanışlar aynı) → 2.5.3; kod yok).

## İş sırası
0 tabanda yeniden üretim → 1 KDV olgusu (S-DKD2-2 = A, YAYIN KAPISI) → 2 (e)-iv → 3 KTA-IADE (a)(c)(b) → 4 KTB (a) Şüpheli satırının yaşı → 5 kısmen taşınmış POS satışının iptali (DENE) → 6 GİRDİ (D: s188 = İş 1; s174a DENE + SINIFLA) → 7–10 doğrulama.

## İş 0 — tabanda yeniden üretim (bölümler aşağıda, yazıldıkça)

### 0.1 (e)-iv — tabanda YENİDEN ÜRETİLDİ (iki seçenek × iki TZ; kanıt docs/kanit/2026-12-10/birlesik-d-0/eiv-taban.jsonl.txt; betik kos-eiv.sh.txt + ana oturumun kc37-olc.mjs AYNEN)
- iv (tahsilat F1'e BAĞLI): 4 / 4 koşu devir DURDU — 'degismez' / 'Devir Denetimi Tutmadı' — "yeni yılın Mutabakat Testi kırmızı çıktı. Fark: Yeni yılda Mutabakat Testi'nin “Fatura kapama bağı ve mahsup fişleri” maddesi 1 kayıtta tutmadı." (ana oturumun ozet.txt'i ile AYNI).
- ivB (BAĞSIZ): 4 / 4 devir TAMAM; 20.01: kalemler payment 08.01 200 + F0 25.01 100; gecikmiş 200; Açık Faturalar yalnız F0 100; bakiye 300; F1 yeni yılda yok (arşivde).
- KÖK NEDEN (kod okuması + aşağıdaki kırmızı test): `apply.mjs keepPosTrace` K'de bankaya geçmemiş POS kaydının ≤K cari satırını yeni yılda İZ olarak bırakır (devir_role 'pos'); satırın `invoice_id`'si (Kapatılacak Fatura bağı) ≤K F1'i gösterir; F1 yeni yıl kopyasında budanır (`DELETE FROM invoices WHERE issue_date <= K`). Bağ yönlendirme (plan-reader `linksAfter` → apply 9 / 9b) yalnız K'den SONRAKİ satırları kapsar → iz satırının bağı yetim kalır → `integrity.mjs` 'invoice:offset' badLinks (`e.invoice_id <> '' AND i.id IS NULL` ve devir kalemi değil) → yeni yıl Mutabakat kırmızı → değişmez denetimi devri durdurur.
- DÜZELTME YERİ: devir tarafı (apply.mjs pruneNewYear — iz satırının ≤K belge bağı '' + arşiv başvurusu (archive_refs; apply 9b'nin 'kapanmış ≤K belgeye yönelen bağ' biçimi, B1: bağ sessizce kopmaz); Devri Yenile 3b'de başvuru da yeni çalışmaya taşınır). integrity.mjs DEĞİŞMEZ.

### 0.2 KDV olgusu (S-DKD2-2 = A) — tabanda YENİDEN ÜRETİLDİ (muhasebe sürücüsü sur8 4075481ae seyrek kopyası, program = taban; kanıt birlesik-d-0/sur8-s188-taban-*.log)
- iki TZ: `RED #7 devir: kâhin DEVIR_KDV_MAHSUBU · program kabul → P` (# tests 9 / pass 8 / fail 1). Ön denetimin tüketicisi (preflight.mjs 450–456) var, olgu (`facts.kdvMahsupSonrasi`) üretilmiyor.

### 0.3 s174a (GİRDİ D (ii)) — tabanda YENİDEN ÜRETİLDİ (sur8; kanıt birlesik-d-0/sur8-s174a-taban-*.log)
- iki TZ AYNI: # tests 74 / pass 58 / fail 16 (P 16: devir ve devir@sadece_bakiye — açık kalem F1 'Devir: F1 (2026-12-01)' 30.000 vade 01.04, kart KF [01.04 30.000] ↔ kâhin kart [01.03, 01.04], cari_net 30.000 ↔ 60.000). Son durum ölçümü İş 6'da.

## NASIL BOZULUR (testler buradan)
- KDV: mahsuptan SONRA Aralık KDV'si değişir (bayat mahsup), alış iadesiyle değişir, önceki ayda değişir, hiç değişmez — dört durum (test/birlesik-d-kdv-olgu-252).
- (e)-iv: POS tahsilatı faturaya bağlı / bağsız, tam (800) / kısmi (500), banka POS'u / ödeme kuruluşu, iki seçenek, Devri Yenile, Devri Geri Al, yeni yılda aynı faturaya iade (test/birlesik-d-eiv-pos-bag-252).
- KTA-IADE: alıştan / satıştan iade açık; iade K'de borç sırasında tükenmiş (aynı carinin açık satışı); Ocak'ta kısmi geri ödeme; iki seçenek (test/birlesik-d-ktaiade-252).
- KTB (a): şüpheli kaydın günü ≠ borcun hareket günü; fatura altındaki şüpheli (vade) / faturasız (hareket günü); v2.5.1 gerçek verisi (test/devir-ktb-tur11-kabul).
- İptal: kısmen taşınmış POS satışının iptali, banka POS'u / ödeme kuruluşu, iki TZ (DENE).

## DERS 59 — hangi yanlış kod geçerdi?
- KTA-IADE: yalnız (a) → Açık Borç 0 (devirsiz 120); kalemi 'debt' yönünde yazan → M bakiyesi +120; tükenmiş iadeye de kalem yazan → EK verisinde Açık Borç 120 (devirsiz 0); vadeyi 01.01 yazan → Vade 16.12 beklenir; net satırdan düşmeyen → −240.
- KTB (a): kaydın gününü (15.09) yazan kod fikstürde de 90+ verir → test ayrıca satırın vadesini (01.09 — borcun günü) iddia eder; devir gününü yazan → 1–30 Gün 1.300 (eski davranış).
