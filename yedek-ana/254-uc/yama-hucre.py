# yama-hucre.py <ağaç> — dördüncü düzeltmenin kalıcı hücreleri (K16 kapanır; K26–K29)
import io,sys
P=sys.argv[1]+"/test/iki-kart-devir-254.test.mjs"
s=io.open(P,encoding="utf-8").read()
def d(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:120]); s=s.replace(a,b)
d('''const kartPut = (sira, url, body''','''const odeme = (gun, tutar) => [gun, (p, o) => p.kayit(o.C, "out", tutar, gun)];
const kartPut = (sira, url, body''')
i=s.index("  // BİLİNEN SINIR (BM-254-IK-KOK-2 (1); 2.5.5)"); j=s.index("  },\n",i)+5
s=s[:i]+'''  // Şüpheli payın taksiti silinmiş ve İKİ kartta da boş yer var (ilk kartın bağsız 100'le kapanmış yeri): pay KENDİ kartındadır (devir payın kartını da yazar) → ikinci kartın Kalan'ı 600 (kartı
  // bilmeyen kodda 400; ocakta gecikmiş 100 yerine 0).
  K16: {
    ad: "ilk kartta bağsız 100, ikinci kartın 200'ü şüpheli; 11.01'de o taksit silinir",
    adim: [karti("2026-12-01", 2, 300, "2027-06-10"), tahsilat("2026-12-02", 100), karti("2026-12-03", 2, 300, "2027-02-05"), supheli("2026-12-10", 200), taksitIsle("2027-01-11", 1, 0)], supheli: 200,
    beklenen: { [OCAK]: [1100, 100, "200/300 300"], [SUBAT]: [1100, 100, "200/300 300"] }, ilkYil: true,
  },
  // İKİ KART DA YENİDEN DAĞITILIR. Bağsız 100 (04.12) devirde A'yı kapatmıştı (vadesi önce); yeni taksitlerle B'nin 15.01'i en eskidir → 100 oraya geçer: A 300, B 100 (devredilmemiş dosyadaki gibi).
  // K26: 05.12'de müşteriye ödenen 100 en eski borçtur; şüpheli 150 onu ve B'nin 15.02'sinin 50'sini tutar → 20.02'de gecikmiş 50. Payın kartını bilmeyen kodda A 250 ve gecikmiş 100 (2.5.3 doğruydu).
  K26: {
    ad: "A'nın 50'si şüpheli, bağsız 100 tahsilat ve 100 geri ödeme; ocakta iki kart da yeniden dağıtılır",
    adim: [karti("2026-12-01", 1, 300, "2027-01-15"), karti("2026-12-02", 1, 200, "2027-02-10"), tahsilat("2026-12-04", 100), odeme("2026-12-05", 100), supheli("2026-12-10", 150),
      dagit("2027-01-10", 0, 2, "2027-04-10"), dagit("2027-01-11", 1, 2, "2027-01-15")], supheli: 150,
    beklenen: { [OCAK]: [500, 0, "150/150 0/100"], [SUBAT]: [500, 50, "150/150 0/100"] }, ilkYil: true,
  },
  // K27: şüpheli 300 geri ödemeyi, B'nin 100'ünü ve A'nın 100'ünü tutar → gecikmiş yok (kartı bilmeyen kodda A 100 ve gecikmiş 100).
  K27: {
    ad: "K26, şüpheli 300 (A'nın tamamı)",
    adim: [karti("2026-12-01", 1, 300, "2027-01-15"), karti("2026-12-02", 1, 200, "2027-02-10"), tahsilat("2026-12-04", 100), odeme("2026-12-05", 100), supheli("2026-12-10", 300),
      dagit("2027-01-10", 0, 2, "2027-04-10"), dagit("2027-01-11", 1, 2, "2027-01-15")], supheli: 300,
    beklenen: { [OCAK]: [500, 0, "150/150 0/100"], [SUBAT]: [500, 0, "150/150 0/100"] }, ilkYil: true,
  },
  // K28: iki kartta da pay var (A 200, B 150) ve net yalnız 50: kalanlar ancak net ile paylar BİRLİKTE dağıtılınca doğru çıkar (yalnız kartını bilen kodda A 200 / B 200).
  K28: {
    ad: "Borç Yaz 100 ve iki kart, 500'ün 450'si şüpheli; ocakta iki kart da yeniden dağıtılır",
    adim: [karti("2026-12-01", 1, 300, "2027-01-15"), karti("2026-12-02", 1, 200, "2027-02-10"), tahsilat("2026-12-04", 100), borcYaz("2026-12-05", 100), supheli("2026-12-10", 450),
      dagit("2027-01-10", 0, 2, "2027-04-10"), dagit("2027-01-11", 1, 2, "2027-01-15")], supheli: 450,
    beklenen: { [OCAK]: [500, 0, "150/150 0/100"], [SUBAT]: [500, 0, "150/150 0/100"] }, ilkYil: true,
  },
  // K29: şüpheli kayıt ikinci karttan ÖNCE: 720'nin tamamı A'da. Kayıttan sonra gelen her tahsilat önce şüpheliden düşer (serbest tahsilat da taksit tahsilatı da): 720 − 340 − 100 = 280. Yeni taksitlerle A tek
  // taksit 15.01, B 15.01 + 15.02 (85 + 85); B'nin kendi 100'ü 85 + 15'i kapatır; bağsız 340'ın tamamı A'ya geçer (vade aynı, belgesi eski): A 380, B 70. 20.01'de gecikmiş 380 − 280 = 100, 20.02'de 170.
  // Devrin yazdığı sınır netle paylar birlikte doğrulanmazsa para B'de kalır.
  K29: {
    ad: "şüpheli A'da, bağsız 340 iki kartı da kapatmış; ocakta B'den 100 tahsilat, sonra iki kart da yeniden dağıtılır",
    adim: [karti("2026-12-01", 3, 240, "2027-01-15"), supheli("2026-12-02", 720), karti("2026-12-03", 1, 170, "2027-02-10"), tahsilat("2026-12-04", 340), karttan("2027-01-08", 1, 100),
      dagit("2027-01-12", 0, 1, "2027-01-15"), dagit("2027-01-13", 1, 2, "2027-01-15")], supheli: 280,
    beklenen: { [OCAK]: [450, 100, "380 0/70"], [SUBAT]: [450, 170, "380 0/70"] }, ilkYil: true,
  },
'''+s[j:]
io.open(P,"w",encoding="utf-8").write(s)
