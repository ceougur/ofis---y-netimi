A='/root/destek-ortam/ana-yk/kdv-255/test/'
p=A+'degersiz-kdv-payi-255.test.mjs'; t=open(p,encoding='utf-8').read()
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:100]); t=t.replace(a,b)
bir('''  it("27: kapalı kutunun nedeni — KDV'sinin tamamı alınmış fatura ve sonradan taksitlendirilmiş borç", async () => {''','''  it("27: payı önceki satırda alınmış tutarda kapalı kutunun nedeni", async () => {''')
bir('''    D.gun(FATURA);
    const T = await D.cari("Taksitli");
''','''  });

  it("28: sonradan taksitlendirilmiş borçta kapalı kutunun nedeni", async () => {
    const D = await ac("2026-08-01");
    D.gun(FATURA);
    const T = await D.cari("Taksitli");
''')
bir('// 21–27 (dk-son-4)','// 21–28 (dk-son-4)')
open(p,'w',encoding='utf-8').write(t)

p=A+'degersiz-kdv-hesap-255.test.mjs'; t=open(p,encoding='utf-8').read()
i=t.index('const kalem = (key, vade, doubtful'); j=t.index('describe("Faturanın payı", () => {')
t=t[:i]+'''const parca = (invoice, tl) => ({ invoice, minor: tl * 100 });
const satir = (tl, ...detail) => ({ minor: tl * 100, detail: detail.map(([fatura, tutar]) => ({ fatura, tutar: tutar * 100 })) });

describe("Değersiz tutarın düştüğü borçlar", () => {
  const pieces = [parca("A", 6000), parca("", 2000), parca("B", 5500)];
  const yaz = (written, tl) => {
    const { taken, outsideMinor } = writeOffPieces({ pieces, written, minor: tl * 100 });
    return [...taken.map(({ index, minor }) => `${pieces[index].invoice || "faturasız"} ${minor / 100}`), ...(outsideMinor ? [`dışarıda ${outsideMinor / 100}`] : [])];
  };
  it("sırayla, borcun ortasında bölünerek; hiçbir borca düşmeyen kısım dışarıda", () => {
    assert.deepEqual(yaz([], 7000), ["A 6000", "faturasız 1000"]);
    assert.deepEqual(yaz([], 14000), ["A 6000", "faturasız 2000", "B 5500", "dışarıda 500"]);
  });
  it("yazılmış satır kendi faturasından düşer: ilk satır silinince yerine yine A gelir", () => {
    assert.deepEqual(yaz([satir(6000, ["A", 6000])], 3000), ["faturasız 2000", "B 1000"]);
    assert.deepEqual(yaz([satir(5500, ["B", 5500])], 7000), ["A 6000", "faturasız 1000"], "sıradan düşen: A 500, faturasız 2000, B 4500");
  });
  it("satırın faturasız kısmı faturasız borçtan, kutusu işaretsiz satır sırayla düşer", () => {
    assert.deepEqual(yaz([satir(3000, ["B", 1000])], 13500), ["A 6000", "B 4500", "dışarıda 3000"]);
    assert.deepEqual(yaz([satir(6500), satir(5500, ["B", 5500])], 2000), ["faturasız 1500", "dışarıda 500"], "yazım sırası sonucu değiştirmez");
    assert.deepEqual(yaz([satir(5500, ["B", 5500]), satir(6500)], 2000), ["faturasız 1500", "dışarıda 500"]);
  });
  it("faturası sonradan tahsil edilmiş satırın tutarı sıradaki borçtan düşer (kalan toplam değişmez)", () => {
    assert.deepEqual(yaz([satir(6000, ["C", 6000])], 7500), ["faturasız 2000", "B 5500"]);
  });
});

'''+t[j:]
def bir2(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:100]); t=t.replace(a,b)
bir2('''  it("saklı dökümler fatura başına toplanır; boş ve bozuk metin sayılmaz", () => {
    const sum = priorShares(['[{"fatura":"a","tutar":100,"pay":10},{"fatura":"b","tutar":5,"pay":0}]', "", "bozuk", '[{"fatura":"a","tutar":50,"pay":5}]']);
''','''  it("saklı dökümler fatura başına toplanır; dökümsüz satır sayılmaz", () => {
    const sum = priorShares([[{ fatura: "a", tutar: 100, pay: 10 }, { fatura: "b", tutar: 5, pay: 0 }], [], [{ fatura: "a", tutar: 50, pay: 5 }]]);
''')
bir2('// NASIL BOZULUR (ders 59): vade yerine yeniden eskiye giden · önündeki şüpheli kaydı atlamayan · payı','// NASIL BOZULUR (ders 59): yeniden eskiye giden · yazılmış satırı kendi faturasından değil sıradan düşen (silinip yeniden yazılan satırda pay 0) · payı')
open(p,'w',encoding='utf-8').write(t); print('tamam')
