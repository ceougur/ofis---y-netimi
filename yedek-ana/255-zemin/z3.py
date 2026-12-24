# ZEMİN Z3 (S-MMI-3 = A) + Z5: hesap adları, 611, gider çiftinin borç sırasındaki yeri. zemin-255'te çalışır.
import io
K='/root/destek-ortam/ana-yk/zemin-255/'
def yaz(yol, degisim):
    s=io.open(K+yol,encoding='utf-8',newline='').read()
    for a,b in degisim:
        assert s.count(a)==1,(yol,s.count(a),a[:90])
        s=s.replace(a,b)
    io.open(K+yol,'w',encoding='utf-8',newline='').write(s)
yaz('server/lib/general-ledger.mjs',[
('''  600: gelir("Yurt İçi Satışlar (Stok)", "A"),
''','''  // 2.5.5 (S-MMI-3 = A): 600 ve 602 Tek Düzen adıyla — mal da hizmet de 600'e yazılır (lib/invoice-math.mjs lineAccount). Yalnız ad: hesap, tutar ve saklı kayıt değişmez.
  600: gelir("Yurt İçi Satışlar", "A"),
'''),
('''  602: gelir("Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları)", "A"),
  610: gider("Satıştan İadeler", "B"),
''','''  602: gelir("Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)", "A"),
  610: gider("Satıştan İadeler", "B"),
  // 2.5.5 (S-MMI-2 = A; kural kitabı EK-3 §G): Alacak Yaz'ın "İndirim / İskonto" nedeni.
  611: gider("Satış İskontoları", "B"),
'''),
])
yaz('test/hesap-plani-sinif-250.test.mjs',[
('''602: ["gelir", "A"], 610: ["gider", "B"], 621:''','''602: ["gelir", "A"], 610: ["gider", "B"], 611: ["gider", "B"], 621:'''),
('''  671: "Önceki Dönem Gelir ve Kârları", 681: "Önceki Dönem Gider ve Zararları",
''','''  671: "Önceki Dönem Gelir ve Kârları", 681: "Önceki Dönem Gider ve Zararları",
  // 2.5.5 (S-MMI-2 = A; kural kitabı EK-3 §D1 / §G — MSUGT gelir tablosu "2 Satış İskontoları (−)").
  611: "Satış İskontoları (−)",
'''),
('''/** Hesabın düştüğü yer(ler) ve kural ihlalleri''','''// 2.5.5 (S-MMI-3 = A): adı bilerek değişen iki hesap. Onaylı metin docs/devir/2.5.3-DEVAM/mmi-rapor.md, S-MMI-3 (A).
const RENAMED_255 = { 600: "Yurt İçi Satışlar", 602: "Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)" };

/** Hesabın düştüğü yer(ler) ve kural ihlalleri'''),
('''    assert.deepEqual(gl.incomeStatementItemOf?.("610"), { kod: "B", ad: "Satış İndirimleri (−)", eksi: true, hesap: "610" });
''','''    for (const code of ["610", "611"]) assert.deepEqual(gl.incomeStatementItemOf?.(code), { kod: "B", ad: "Satış İndirimleri (−)", eksi: true, hesap: code });
'''),
('''  it("adlar: 770 Tekdüzen adıyla; geri kalan 2.4.9 adları değişmedi; yeni hesaplar planda", () => {
''','''  it("adlar: 770, 600 ve 602 Tekdüzen adıyla; geri kalan 2.4.9 adları değişmedi; yeni hesaplar planda", () => {
'''),
('''    assert.deepEqual(renamed, [], "2.4.9 adı değişen hesap (yalnız 770 ve 500 değişir)");
''','''    assert.deepEqual(renamed, Object.entries(RENAMED_255).map(([code, name]) => `${code}: ${NAMES_249[code]} → ${name}`), "2.4.9 adı değişen hesap (yalnız 770, 500, 600 ve 602 değişir)");
'''),
('''"761", "771", "781", "340", "159", "136", "198"]) assert.ok(gl.CHART[code]''','''"761", "771", "781", "340", "159", "136", "198", "611"]) assert.ok(gl.CHART[code]'''),
])
yaz('test/hesap-plani-sinif-250-mutasyon.mjs',[
('''  [21, "kapanış hesabının adına (−) eklenir (692)",''','''  [22, "600'ün adı 2.4.9'daki hâline döner (S-MMI-3)", '600: gelir("Yurt İçi Satışlar", "A"),', '600: gelir("Yurt İçi Satışlar (Stok)", "A"),', "2.4.9 adı değişen hesap"],
  [23, "611 indirimler yerine olağan giderde (S-MMI-2)", '611: gider("Satış İskontoları", "B"),', '611: gider("Satış İskontoları", "G"),', "611: beklenen gider B, program gider G"],
  [21, "kapanış hesabının adına (−) eklenir (692)",'''),
])
yaz('test/devir-d3-ileti-tum.test.mjs',[('/600 Yurt İçi Satışlar \\(Stok\\) alacak yönünde 15,00 TL ve 770','/600 Yurt İçi Satışlar alacak yönünde 15,00 TL ve 770')])
yaz('test/devir-d3-ileti.test.mjs',[('/600 Yurt İçi Satışlar \\(Stok\\) alacak yönünde 15,00 TL/','/600 Yurt İçi Satışlar alacak yönünde 15,00 TL/')])
yaz('test/kta2-g1-252.test.mjs',[('"Diğer Gelirler (Hizmet, Taksitli Satış, Kayıt Tahsilatları)"','"Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)"')])
print('Z3 tamam')
