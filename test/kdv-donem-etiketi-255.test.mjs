// 2.5.5 §3.10 — "KDV İndirim Dönemi" belge ayından farklı alışın 191 satırı Yevmiye Defteri ve Büyük Defter'de dönemini yazar; madde ve sayılar yerinde kalır.
//
// NASIL BOZULUR: dönem etiketi yerine maddenin GÜNÜ taşınır (Aralık mizanı değişir) · etiketsiz belgeye de yazılır · hesap süzgeci metne bakar (191 seçilince satır kaybolur) · iptal satırı etiketsiz kalır.
// KÂHİN (ders 5): iş emri hücre 24 ve 7. DERS 59: 191 tutarları farklı (400 / 60) — hangi satırın etiketlendiği tek okumadan belli.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { dosyaAc, hucre } from "./fixtures/fatura-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const acilan = [];
const ac = async (...args) => { const D = await dosyaAc(...args); acilan.push(D); return D; };
after(async () => { for (const D of acilan) { await D.close().catch(() => {}); removeTestDir(D.yer.root); } });
const satir191 = rapor => { const [h, b, a] = ["Hesap", "Borç", "Alacak"].map(ad => rapor.headers.indexOf(ad)); return rapor.rows.filter(row => String(row[h]).startsWith("191")).map(row => `${row[0]} ${row[h]} ${row[b] ? `B ${hucre(row[b]) / 100}` : `A ${hucre(row[a]) / 100}`}`); };

describe("KDV indirim dönemi etiketi (§3.10)", () => {
  it("24: 20.12.2026 alışı, dönem Ocak 2027 — etiketli 191 belge gününde; Aralık İ 60, Ocak İ 400; 31.12 mizanı 191 460 B", async () => {
    const D = await ac("2026-12-20");
    const S = await D.cari("Satıcı", "supplier");
    await D.fatura(S, "2026-12-20", { kind: "purchase", net: 2000, kdv: 20, vatPeriod: "2027-01" });
    await D.fatura(S, "2026-12-20", { kind: "purchase", net: 300, kdv: 20 });
    D.gun("2027-02-01");
    const beklenen = ["20.12.2026 191 (KDV İndirim Dönemi: Ocak 2027) B 400", "20.12.2026 191 B 60"];
    assert.deepEqual(satir191(await D.rapor("yevmiye", "from=2026-12-01&to=2027-01-31")), beklenen);
    assert.deepEqual(satir191(await D.rapor("yevmiye", "from=2026-12-01&to=2027-01-31&glAccount=191")), beklenen, "süzgeç hesap koduna bakar");
    const defter = await D.rapor("buyuk-defter", "from=2026-12-01&to=2027-01-31&glAccount=191");
    assert.deepEqual(satir191(defter), beklenen);
    assert.equal((await D.mizan("2026-12-31"))["191"], 460, "günü taşıyan: 31.12'de 191 60");
    assert.deepEqual([(await D.onizle("2026-12")).i, (await D.onizle("2027-01")).i], [60, 400]);
    await D.mutabakat("24");
  });

  it("7: dönemi iptal ayından sonra olan alışın iki maddesi de aynı dönemi yazar; dönemi iptal ayından önceyse iptal satırı etiketsiz", async () => {
    const D = await ac("2026-02-12");
    const S = await D.cari("Satıcı", "supplier");
    const a = await D.fatura(S, "2026-02-12", { kind: "purchase", net: 2000, kdv: 20, vatPeriod: "2026-04" });
    const b = await D.fatura(S, "2026-02-12", { kind: "purchase", net: 300, kdv: 20, vatPeriod: "2026-03" });
    D.gun("2026-03-05");
    await D.iptal(a);
    await D.iptal(b);
    assert.deepEqual(satir191(await D.rapor("yevmiye", "from=2026-01-01&to=2026-12-31")).sort(), [
      "05.03.2026 191 (KDV İndirim Dönemi: Nisan 2026) A 400", "05.03.2026 191 A 60", "12.02.2026 191 (KDV İndirim Dönemi: Mart 2026) B 60", "12.02.2026 191 (KDV İndirim Dönemi: Nisan 2026) B 400",
    ]);
    D.gun("2026-05-02");
    const aylar = [];
    for (const ay of ["2026-02", "2026-03", "2026-04"]) aylar.push((await D.onizle(ay)).i);
    assert.deepEqual(aylar, [0, 0, 0]);
    await D.mutabakat("7");
  });
});
