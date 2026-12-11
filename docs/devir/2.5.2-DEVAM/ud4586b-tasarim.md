# UD #4586 düzeltme turu (devam, ajan ud4586b) — tasarım notu eki (koddan ÖNCE; 11.12.2026)

Taban: t252-ud4586-taban (93335e958). Başlangıç: önceki ajanın ucu f91886d06 (taslak 313dd8902 dahil). Karar: BM-UD4586-AJ-1 = A (görev metni EK).
Önceki ajanın tasarım notu (ud4586-tasarim.md) ve İş 0 (a) / (b) ölçümleri AYNEN geçerli — burada yalnız tek borç sırası uzantısı ve test planı.

## 1. Uzantının yeri (tasarım 2 ve 5'in soruları)
- ADIM: `queueOnce` → `invoiceLinks(4)` (iadenin asıl faturaya mahsubu). Sıra AYNEN: Mahsup Et (0) → faturaya bağlı ödemeler (3) → implicitRefunds parçaları → 1c kart
  tahsilatları (kartın kendi tahsilatı taksitleri ÖNCE alır) → 4 (iade) → geç sıra 3 → POS komisyonu → bağsız dağılım (olay sırası).
- KURAL: iade bağı faturanın KALEMİNİ (taksitli faturada yalnız peşin kısmı) bugünkü gibi kapatır; ardından, YALNIZ kuralına giren iadede, kalan parası faturanın KENDİ kartının
  (`cards` içinde `kind === "own"`, `invoiceId` = asıl fatura) açık taksitlerini S2 sırasıyla (vade ↑ — en eski taksit) kapatır. Artan bağsız dağılıma kalır (K1: en eski açık borç).
- KURALIN ÖLÇÜSÜ (ikinci kopya YOK): bağın kendisinde zaten hesaplanan dal — `link.lockable && returnWrittenLocked(link, target)` → `lock = bondLock(iadenin günü)`, `lock &&
  target.date <= lock` — ve işaretli iade (`returnBondGate` işaret 1 için `{}` döner → `link.writeLock === undefined`). Böylece: işaretsiz satış iadesi (lockable false — S-KTA2-1 = B),
  kilitsizken yazılmış iade (işaret 0 → lockable false — S-K4B3-2 = B), Düzenle'de taşınan eski işaret (S-K4B4-1 = A), kilit kalkınca / geri alınınca (bondLock boş ya da fatura > L) ve
  alış iadesi (writeLock dolu — routes'taki kart kuralı yalnız satış iadesine) uzantıya GİRMEZ. Faturanın kendi kartı yoksa (kapsayan Mevcut Borç kartı — S-KLDK-2 = A, d79) uzantı
  YOK; carinin başka hiçbir kartına uzanmaz.
- BAĞ SINIRI (tasarım 2 — "bugünkü bağ sınırı, linkCap ölçüsü"): her taksit AYRI kilit duyarlı bağ (`ret:<iade satırı>:<taksit anahtarı>`), 1c'deki kart tahsilatının taksit bağıyla
  aynı düzen. İlk (sınırsız) geçişte `lockLinks`'e yazılır; ölçüm geçişinde (bağlar serbest → 0 alır) taksitin kilit gününe kadar bağsız kapanan kısmı (`lockClosedBy`) ve kilit
  duyarlı olmayan kapatıcıları (`fixed` — ör. kilitten ÖNCEKİ kart tahsilatı) ölçülür; sınırlı geçişte bağ yalnız `linkCap(link, taksit)` = tutar − kilit anına kadar bağsız
  kapanan − sabit kapatıcılar − bu geçişte kilit duyarlı bağların zaten aldığı kadarını alır. Yani kilit anında bağsız tahsilatın kapattığı taksit yerinde kalır (S-T4-1 = A,
  S-KLDK-2 = A); sınır yüzünden alınamayan pay bağsız dağılır (`lockFreed` → kapanış "locked" — sıra 4 kalem dalı ile aynı).
- KİLİT ANI GEÇİŞİ / GÜNCEL GEÇİŞ (runQueue): ölçüm geçişinde uzantı 0 alır (iadenin tamamı bağsız dağılır, kapanış günü iadenin günü > L → kilit ölçüsüne girmez); sınır
  döngüsü (`lockClosedBy` küçülürse sınır küçülür) taksit anahtarlarıyla aynen çalışır (taksitler `itemByKey`'de).
- KARTIN KENDİ TAHSİLATIYLA SIRASI: 1c sıra 4'ten önce koşar — kartın kendi tahsilatı (iadeden önce ya da sonra yazılmış) taksitleri önce alır, iade kalanları alır. Kilitten sonraki
  kart tahsilatı kilitli taksitte zaten kilit duyarlı bağdır (1c) — iki bağın `lockTook` payı aynı taksitte toplanır. Kart toplamı (routes ownTarget) iade hiç yokmuş gibi olduğundan
  Ödenen + Kalan = Toplam korunur; yalnız hangi taksitin açık kaldığı yazım sırasından bağımsızdır (en geç vadeli açık kalır).
- KAPANIŞ TÜRÜ: "linked" (sıra 4 kalem dalı ile aynı; iade asıl faturaya bağlı). Gözlenebilir yan etki: kuralına giren iadenin taksiti kapattığı kapanış önceden bağsız ("auto")
  görünüyordu (K: fatura kapatanlarında rozet; kuyruğun iç alanı `byAccount`); şimdi bağlı. Taksit satırında Ödenen (collected) / İade (returned) AYNI (iade tahsilat sayılmaz).
- KULLANICI KARARIYLA ÇELİŞKİ: yok — kilit anındaki kapanış yerinde (bağ sınırı), Mahsup Et (sıra 0, önce), POS iadesi (withPosRefunds girdi), devir kalemi (devir kalemi kendi kartı
  olmayan kalemdir → uzantı yok) dokunulmaz.

## 2. invoice-settle.mjs
Gerekmiyor: kartın Toplam'ı (routes ownTarget — taslak 313dd8902) kart / bağ defterinden doğru çıkıyor (tohum 4 / 5 / 6 / 7 — ud4586-tasarim.md); hayalet açık taksit tek borç
sırasında (açık kalemler / fatura açığı / gecikmiş) — uzantı orada. DEĞİŞMEZ.

## 3. Hız (tasarım 7)
Ek iş YALNIZ kuralına giren iade bağında: o faturanın kart taksitleri üzerinde tek döngü (3–12 taksit) + taksit başına bir kilit bağı (ölçüm / sınır döngüsü bu bağları da
dolaşır). Kuralına giren iadesi olmayan caride ek okuma / SQL / döngü YOK (koşul `lock && target.date <= lock && writeLock === undefined` bugünkü dalda zaten hesaplanıyor).
Veri tabanı okuması eklenmez.

## 4. Çekirdek testlerin DERS 59 planı (dosya test/ud4586b-iade-kart-252.test.mjs)
Kurgu (önceki ajanın karşılaştırma betiği): F 01.12.2026 900 = kendi kartı 3 × 300 (01.02 / 01.03 / 01.04.2027); 10.12 kart tahsilatı; kilit 31.12; 10.01.2027 F'ye bağlı iade;
eski borç D 01.11.2026 açık hesap; bugün 15.01.2027.

| Test | Beklenen | Ayırt ettiği yanlış yollar |
|---|---|---|
| (a) B2 | 900/900/0 · F 0 · D 700 · bakiye 700 · gecikmiş 700 | artanı hedeften düşen (taban: kart 600, F 300, D 400); iadeyi bağsız dağıtan (taslak: F 600, D 100); taksitleri en yeniden kapatan (m9 — burada iki taksit de kapanır, ayırt etmez → (l)) |
| (b) B | 900/900/0 · F 0 · bakiye −300 | artanı düşen (kart 600) |
| (c) tür b (iade 900, D 500) | 900/900/0 · F 0 · D 200 · bakiye 200 · gecikmiş 200 | artanı düşen (taban F 300 açık / D açığı farklı); bağsız dağıtan (D 0, F 400?) — elle: artan 300 → D |
| (e) önceden ödenmiş kart (kart tahsilatı 3 × 300, iade 900 + D 1.000) | 900/900/0 · F 0 · D 100 · gecikmiş 100 | iade kapalı kartı yeniden açan / kartı küçülten (taban kart küçülür) |
| (g) değişmeyenler: işaretsiz (2.5.1 yazdı), kilitsiz yazılmış, kilitsiz yazılıp düzenlenmiş, kilit kaldırılmış — B2 verisiyle | tabanın sayıları (kart küçülür; F / D 2.5.1 / taban gibi) | uzantı kural dışı iadeye uygulanırsa (m10) |
| (l) K2 | 900/600/300 · F 300 (01.04 açık) · D 1.000 · bakiye 1.300 · gecikmiş 1.000; yaşlandırma D dilimde | iadeyi bağsız dağıtan (taban: D 700, F 600); en yeniden kapatan (m9: 01.03 açık kalır) |
| (m) B3 | 900/900/0 · F 0 · D 0 · bakiye −100 · gecikmiş 0 | artanı düşen (kart 600) |
| (n) S-KLDK-2 kapsayan kart (d79) | SKF2 açık 0 · gecikmiş 0 · kart 600/0/600 · bakiye 600 (tabanla AYNI) | uzantı kapsayan karta uzanırsa (m8) |
| (o) kilit anındaki kapanış | bağsız 15.12 tahsilat kilit anında taksit 1'i kapatır; iade taksit 2'yi; taksit 1'in kapatanı 15.12 (accountPaid 300), taksit 2'nin iade | bağ sınırını yok sayan (m7): iade taksit 1'i alır, 15.12 taksit 2'ye kayar — taksit tutarları / bakiye aynı, ayırt eden yalnız taksit satırının kapatanı (accountPaid) |
