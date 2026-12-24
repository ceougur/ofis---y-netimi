import io
P='/root/destek-ortam/ana-yk/zemin-z4/test/c6on-bulgu1.test.mjs'
s=io.open(P,encoding='utf-8',newline='').read()
def d(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
d("""// Kilit Kural Farkı Düzeltme Fişi'nin yılının başından ÖNCEYE geri çekilince (2.5.1 bunu reddetmiyordu; 2.5.2'de S-KLDK-1 = A ile 409) fişi içeren Gelir Tablosu'nda "Kural Değişikliği
// Farkı" nedeni YOKTU, Bilanço KALAN ile yazıyordu.""",
"""// Kapsam (donmuş defter) dönemin yılından ÖNCE bitip fiş dönemin İÇİNDEYKEN Gelir Tablosu'nda "Kural Değişikliği Farkı" nedeni YOKTU, Bilanço KALAN ile yazıyordu. Bu durum iki yoldan kurulur:
//   (1) kilit fişin yılının başından önceye geri çekilir (2.5.1 bunu reddetmiyordu; 2.5.2'de S-KLDK-1 = A ile 409) → ilk bölüm, 2.5.1 verisi;
//   (2) SIRADAN dosyada: kilit 31 Aralık'tayken fiş 1 Ocak tarihiyle yazılır, kural sonra bir kez daha değişir → son bölüm (2.5.5 Z4; önceki başlık "yalnız 2.5.1 verisi" diyordu, YANLIŞTI).""")
d("""— BULGU-1 durumu yalnız 2.5.1 verisinde",""","""— bu yoldan kurulan durum yalnız 2.5.1 verisinde",""")
d("""import { ESKI, ESKI_VAR, SAAT, kopya, kur251, oku } from "./fixtures/c6on-veri251.mjs";
""","""import { ESKI, ESKI_VAR, SAAT, kopya, kur251, oku } from "./fixtures/c6on-veri251.mjs";
import { waitForFreeze } from "./fixtures/donma-bekle.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
""")
assert s.endswith("});\n")
s+='''
// ELLE HESAP (koddan değil): 2025'te kasadan 300,00 gider. Donduğu kural 770, güncel kural 770 (770.90) → 2025 gideri aynı, yalnız alt hesap değişti; kapanmış yılın gelir / gider farkı fişte
// önceki dönem hesaplarına düşer: A 671 300 / B 681 300 (01.01.2026). Sonra kural bir kez daha değişir: aynı çıkış gider değil demirbaş (255) olur → olması gereken fiş B 255 300 / A 671 300.
// KALAN = olması gereken − yazılmış = 255 +300 ve 681 −300. Gelir Tablosu yalnız 6 / 7 ve 153'ü okur → tek satır, 681 −300. 2026'nın 70,00'lık gideri donmuş değildir, farka girmez.
describe("2.5.5 Z4 — yıl sonu kilitli SIRADAN dosya: fiş 01.01.2026 tarihli, kapsam 31.12.2025; sonraki kural değişikliği Gelir Tablosu'nun nedeninde de görünür", () => {
  const kural = hedef => entries =>
    entries.map(entry =>
      entry.id.startsWith("cash:") ? { ...entry, lines: entry.lines.map(({ sub, ...line }) => (sub === "770.90" ? { ...line, account: hedef } : sub ? { ...line, sub } : line)) } : entry
    );

  it("fişten sonra neden yok (KALAN 0); kural yeniden değişince Gelir Tablosu 2026 '681: −300,00 TL', Bilanço '255: 300,00 TL' + '681: −300,00 TL'; dönem tutarı değişmez", { timeout: 120_000 }, async () => {
    const rule = { fn: entries => entries };
    const server = await startTestServer({ now: { time: "2026-12-31T12:00:00+03:00", fixed: true }, __testLedgerRule: rule });
    try {
      const api = await loginAdmin(server);
      const must = async (ad, istek) => {
        const res = await istek;
        assert.ok(res.status < 300, `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
        return res.data?.data ?? res.data;
      };
      const tablo = async () => ({
        gt: await must("Gelir Tablosu 2026", api.get(`${FS}/income-statement?from=2026-01-01&to=2026-12-31`)),
        bs: await must("Bilanço 31.12.2026", api.get(`${FS}/balance-sheet?date=2026-12-31`)),
      });
      await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "20000", date: "2025-01-01" }));
      await must("2025 gideri", api.post("/api/workspace/cash", { kind: "out", amount: "300", description: "Kırtasiye", date: "2025-06-15" }));
      await must("2026 gideri", api.post("/api/workspace/cash", { kind: "out", amount: "70", description: "Kargo", date: "2026-03-15" }));
      rule.fn = kural("770");
      await must("kilit 31.12.2025", api.put("/api/admin/period-lock", { lockedUntil: "2025-12-31", force: true }));
      await waitForFreeze(server);
      rule.fn = entries => entries;
      const plan = await must("fiş ön izlemesi", api.get("/api/admin/ledger/rule-diff-correction"));
      assert.equal(plan.date, "2026-01-01", "ön koşul: yıl sonu kilidinde fiş 1 Ocak tarihlidir");
      await must("fiş", api.post("/api/admin/ledger/rule-diff-correction", { requestId: "c6on-z4-istek-0000000001", digest: plan.digest, confirm: true }));
      assert.equal(server.app.ledger.snapshots.state().coverage, "2025-12-31", "ön koşul: kapsam fişin yılından önce biter");

      const once = await tablo();
      assert.deepEqual([nedenOf(once.gt), nedenOf(once.bs)], [null, null], "KALAN 0 → iki tabloda da neden yok");

      rule.fn = kural("255");
      const sonra = await tablo();
      assert.deepEqual(nedenOf(sonra.bs)?.ayrinti, ["255: 300,00 TL", "681: −300,00 TL"], "Bilanço KALAN ile");
      assert.deepEqual(nedenOf(sonra.gt)?.ayrinti, ["681: −300,00 TL"], "Gelir Tablosu'nun nedeni Bilanço'nun KALAN'ının 6 / 7 satırı (BULGU-1)");
      assert.equal(sonra.bs.toplamlar.farkMinor, 0, "Aktif = Pasif");
    } finally {
      await server.close();
    }
  });
});
'''
io.open(P,'w',encoding='utf-8',newline='').write(s)
print('tamam')
