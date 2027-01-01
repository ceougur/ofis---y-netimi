// 2.5.8 (S-258-30 = A, ET-15) — Kontrol Edilecek Taksit Kartları: 2.5.6'nın fazla küçülttüğü, bugün gecikmiş görünen kartlar listelenir; hiçbir rakam değişmez. Dosya v2.5.6 ve v2.5.7'nin GERÇEK koduyla
// üretilir, sonra bu sürümle açılır. DERS 59: "küçülmüş bütün kartlar" 2.5.7'nin küçülttüğü kartta, "düzenlenmişe bakma" vadesi düzeltilmiş kartta, "gecikmişe bakma" günü gelmemiş kartta kırmızı olur.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const RAPOR = "kontrol-edilecek-taksit-kartlari";

describe("2.5.8 — eski sürümün küçülttüğü kartlar listelenir", { timeout: 300_000, skip: tagsAvailable(["v2.5.6", "v2.5.7"]) ? false : "v2.5.6 / v2.5.7 etiketi yok" }, () => {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-test-kart258-"));
  const s = saat("2026-11-01");
  let sunucu, p, eskiSayilar;
  const O = {};
  const ac = async surum => {
    await sunucu?.close();
    sunucu = await bootVersion(surum, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: s.now });
    p = islemler(await sunucu.login(), "sirket-001");
  };
  const gun = g => { s.gun(g); return g; };
  /** 600'lük satış, 6 × 100 kart, kart seçilmeden tahsilat. */
  const kur = async (ad, tarih, odeme = 350, ilkVade = "2026-11-20") => {
    const o = (O[ad] = { C: await p.cari(ad) });
    o.f = await p.fatura(o.C, tarih, 60, { rest: "open" }, { fiyat: 10 });
    o.k = await p.borcKarti(o.C, tarih, 600, 6, ilkVade);
    await p.kayit(o.C, "in", odeme, tarih);
    return o;
  };
  const kartlar = async () => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([ad, o]) => [ad, [await p.taksitler(o.k), await p.oku(o.C)]])));
  const liste = async () => p.rapor(RAPOR);
  before(async () => {
    await ac("v2.5.6");
    gun("2026-11-03");
    for (const ad of ["İadeli", "Düzeltilmiş", "Ödenmiş"]) await kur(ad, "2026-11-03");
    await kur("Günü gelmemiş", "2026-11-03", 350, "2027-02-20");
    const iptalli = (O["İptalli"] = { C: await p.cari("İptalli") });
    await p.kayit(iptalli.C, "debt", 600, "2026-11-03");
    iptalli.k = await p.borcKarti(iptalli.C, "2026-11-03", 600, 6, "2026-11-20");
    iptalli.f = await p.fatura(iptalli.C, "2026-11-03", 30, { rest: "open" }, { fiyat: 10 });
    await p.kayit(iptalli.C, "in", 350, "2026-11-03");
    gun("2026-11-05");
    for (const ad of ["İadeli", "Düzeltilmiş", "Ödenmiş", "Günü gelmemiş"]) await p.iade(O[ad].C, O[ad].f, "2026-11-05", 10);
    await p.iptal(iptalli.f.id);
    await ac("v2.5.7");
    gun("2026-12-01");
    const { entryId } = await p.kayit(iptalli.C, "debt", 5, "2026-12-01");
    await p.ok("sil", p.api.del(p.w(`accounts/${iptalli.C}/entries/${entryId}`)));
    const yeni = await kur("Yeni sürüm", "2026-12-01", 50, "2026-12-03"); // iki taksitin günü geçer (200); 50 tahsilat, 100 iade → gerçekten gecikmiş 50
    gun("2026-12-02");
    await p.iade(yeni.C, yeni.f, "2026-12-02", 10);
    await p.kayit(O["Ödenmiş"].C, "in", 150, "2026-12-02");
    const { items } = await p.ok("kart", p.api.get(p.w(`plans/${O["Düzeltilmiş"].k}`)));
    await p.ok("vade", p.api.put(p.w(`plans/${O["Düzeltilmiş"].k}/items/${items[1].id}`), { dueDate: "2026-12-25" }));
    gun("2027-01-04");
    eskiSayilar = await kartlar();
    await ac(CURRENT);
  });
  after(() => sunucu?.close());

  it("yalnız 2.5.6'nın küçülttüğü, düzenlenmemiş ve günü geçmiş iki kart; Kayda Git kartı açar", async () => {
    const r = await liste();
    assert.deepEqual(r.headers, ["No", "Kart", "Cari", "Küçüldüğü Tarih", "Neden", "Eski Toplam", "Yeni Toplam", "Kalan", "Geciken"]);
    assert.deepEqual(r.rows.map(row => [row[2], row[3], ...row.slice(5).map(x => Number(String(x).replace(/[^\d,]/g, "").replace(",", ".")))]).sort((a, b) => a[0].localeCompare(b[0], "tr")), [
      ["İadeli", "05.11.2026", 600, 150, 150, 100],
      ["İptalli", "05.11.2026", 600, 250, 250, 200],
    ]);
    assert.ok(r.rows.every(row => row[4]), "neden yazılı");
    assert.deepEqual(r.rowLinks.map(row => row.id).sort(), [O["İadeli"].k, O["İptalli"].k].sort());
    assert.match(r.subtitle, /program hiçbir rakamı değiştirmedi/);
  });
  it("2.5.7'nin küçülttüğü kart gecikmiş olsa da listede yok", async () => {
    const { totals } = await p.ok("kart", p.api.get(p.w(`plans/${O["Yeni sürüm"].k}`)));
    assert.deepEqual([totals.total, totals.overdue], [500, 50]);
  });
  it("listeyi açmak hiçbir sayıyı değiştirmez (2.5.7'de okunan = şimdi okunan)", async () => {
    assert.deepEqual(await kartlar(), eskiSayilar);
  });
  it("taksitin günü düzeltilince kart listeden düşer", async () => {
    const { items } = await p.ok("kart", p.api.get(p.w(`plans/${O["İadeli"].k}`)));
    await p.ok("vade", p.api.put(p.w(`plans/${O["İadeli"].k}/items/${items[0].id}`), { dueDate: "2027-03-20" }));
    assert.deepEqual((await liste()).rows.map(row => row[2]), ["İptalli"]);
  });
});
