#!/usr/bin/env python3
# test-duzelt-4.py <ağaç> — banka hesabı yanıtı; sınıf listesinde 2.5.3'ün devredemediği sınıflar ayrı koşuda.
import io,sys
kok=sys.argv[1].rstrip('/')
def degis(yol, ciftler):
    p=f'{kok}/{yol}'; s=io.open(p,encoding='utf-8').read()
    for eski,yeni in ciftler:
        assert s.count(eski)==1,(yol,s.count(eski),eski[:100]); s=s.replace(eski,yeni)
    io.open(p,'w',encoding='utf-8').write(s)
degis('test/fixtures/supheli-devir-254-ortak.mjs',[
 ('  const { account } = await p.ok("banka hesabı"','  const { id } = await p.ok("banka hesabı"'),
 ('  bankalar.push(account.id);','  assert.ok(id, "banka hesabının kimliği");\n  bankalar.push(id);'),
])
S='test/d1-supheli-sinif-254.test.mjs'
degis(S,[
 ('''//   GERİLEME = 2.5.3'te ikizle''','''// 2.5.3 sekiz sınıfı hiç devredemiyor ("Devir Denetimi Tutmadı": bir kısmı şüpheli faturaya Ocak'ta bağlanmış tahsilat 128'den düşmüyor) → onlar ayrı koşuda; yeni kod hepsini devreder.
//   GERİLEME = 2.5.3'te ikizle'''),
 ('''/** Yeni kodun ikizden bilinen farkları''','''/** 2.5.3'ün devredemediği sınıflar: faturanın bir kısmı şüpheli + Ocak'ta o faturaya bağlı tahsilat. */
const eskideDurur = no => /-eksik-(sigan|asan)$/.test(no);
const sec = f => Object.fromEntries(Object.entries(HUCRELER).filter(([no]) => f(no)));
/** Yeni kodun ikizden bilinen farkları'''),
 ('''/** Bir programda bütün hücreler:''','''/** Bir programda verilen hücreler:'''),
 ('async function kos(program, s, devirli) {','async function kos(program, s, devirli, hucreler = HUCRELER) {'),
 ('    const O = await cariler(p, HUCRELER, devirli);\n    const isler = siraliAdimlar(HUCRELER);','    const O = await cariler(p, hucreler, devirli);\n    const isler = siraliAdimlar(hucreler);'),
 ('      for (const no in HUCRELER) oku[gun][no] = await okunan(p, no, O[no]);','      for (const no in hucreler) oku[gun][no] = await okunan(p, no, O[no]);'),
 ('''const farklar = (a, b) => [ILK_OKUMA, OKUMA].flatMap(gun => Object.keys(HUCRELER).flatMap(''','''const farklar = (a, b) => [ILK_OKUMA, OKUMA].flatMap(gun => Object.keys(b.oku[gun]).flatMap('''),
 ('''  let ikiz;
  let yeni;
  let eski;
''','''  let ikiz;
  let yeni;
  let eski;
  let duranlar;
'''),
 ('''    const kok = mkdtempSync(path.join(tmpdir(), "d1-sinif-"));
    try {
      s = saat("2026-01-02");
      const surum = await bootVersion(ESKI, { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
      eski = await kos({ api: await surum.login(), kapat: () => surum.close() }, s, true);
    } finally {
      removeTestDir(kok);
    }
''','''    const eskiKos = async hucreler => {
      const kok = mkdtempSync(path.join(tmpdir(), "d1-sinif-"));
      try {
        s = saat("2026-01-02");
        const surum = await bootVersion(ESKI, { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
        return await kos({ api: await surum.login(), kapat: () => surum.close() }, s, true, hucreler);
      } finally {
        removeTestDir(kok);
      }
    };
    eski = await eskiKos(sec(no => !eskideDurur(no)));
    duranlar = await eskiKos(sec(eskideDurur)).then(() => "devretti", error => String(error.message));
'''),
 ('''    assert.equal(Object.keys(HUCRELER).length, 66);
''','''    assert.deepEqual([Object.keys(HUCRELER).length, Object.keys(sec(eskideDurur)).length], [66, 8]);
'''),
 ('''    const satir = f => { const [gun, no, alan] = f.split(" "); return `${f}: ikiz ${JSON.stringify(ikiz.oku[gun][no][alan])} · yeni ${JSON.stringify(yeni.oku[gun][no][alan])} · 2.5.3 ${JSON.stringify(eski.oku[gun][no][alan])}`; };''','''    const satir = f => { const [gun, no, alan] = f.split(" "); return `${f}: ikiz ${JSON.stringify(ikiz.oku[gun][no][alan])} · yeni ${JSON.stringify(yeni.oku[gun][no][alan])} · 2.5.3 ${JSON.stringify(eski.oku[gun][no]?.[alan] ?? "devredemedi")}`; };'''),
 ('''    assert.deepEqual(farklar(ikiz, yeni).filter(f => !eskiFark.has(f)), []);
  });
''','''    assert.deepEqual(farklar(ikiz, yeni).filter(f => eski.oku[ILK_OKUMA][f.split(" ")[1]] && !eskiFark.has(f)), []);
  });
  it("2.5.3 sekiz sınıfı devredemiyordu: devir 'Devir Denetimi Tutmadı' diye duruyordu", () => {
    assert.match(duranlar, /Devir Denetimi Tutmadı/);
  });
'''),
])
print('uygulandı')
