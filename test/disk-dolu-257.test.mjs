// 2.5.7 K1 (B16) — Devir, Devri Geri Al ve Devri Yenile sırasında disk, iş parçacığının DIŞINDA dolarsa (yedek, günlük, klasör) neden "Diskte Yer Yok" olarak yazılır; "Beklenmeyen Hata" değil.
// Canlı veri değişmez, şirket açık kalır. B14 (yedek alma) test/guvenilirlik-221-ariza, B15 (olağan kayıt) test/hata-kaydi-257 içindedir.
// ESKİ KODDA (v2.5.6) KIRMIZI: üç yolda da kod "beklenmeyen".
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Her hatayı disk dolu sayan: aynı noktada başka hata "beklenmeyen" kalır.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { __devirUygulamaTest as kanca } from "../server/routes/devir.mjs";
import { yenileBaslat, yenileBekle } from "./fixtures/d4c2-yenile-ortak.mjs";
import { NOW, at, basicScenario, boot, startTakas, takas, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { must, onBilgi, startGeriAl, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const dolu = () => Object.assign(new Error("ENOSPC: no space left on device, write"), { code: "ENOSPC" });
const baska = () => new Error("deneme hatası");

describe("2.5.7 K1 B16 — devirde disk dolu", () => {
  let side;
  let iki;
  const kes = (asama, hata) => {
    kanca.izle = name => {
      if (name === asama) throw hata();
    };
  };
  before(async () => {
    side = await boot({ now: NOW, log: { info() {}, warn() {}, error() {}, debug() {} } });
    iki = (await must("002", side.api.post("/api/companies", { name: "Disk Ltd", code: "002", select: false }))).company.id;
    await basicScenario(side.api, iki);
  });
  after(async () => {
    kanca.izle = null;
    await side?.server.app.close().catch(() => {});
    if (side) removeTestDir(side.server.root);
  });
  const bak = (ileti, kod, deseni) => {
    assert.equal(ileti.kod, kod);
    assert.deepEqual(iletiDenetimi(ileti), []);
    if (deseni) assert.match(`${ileti.baslik} ${ileti.neOldu}`, deseni);
  };
  const acik = () => must("şirket kayda açık", side.api.post(at("/api/workspace/cash", iki), { kind: "in", amount: "1", date: "2027-01-05", description: "Açık", similarOk: true }));

  it("Devir: yedekten sonra disk doldu → Diskte Yer Yok; başka hata 'beklenmeyen' kalır", async () => {
    for (const [hata, kod, deseni] of [[dolu, "disk-dolu", /disk/i], [baska, "beklenmeyen", null]]) {
      kes("yedek", hata);
      try {
        const { started } = await startTakas(side.api, { company: iki });
        assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 300));
        const job = await waitJob(side.api, started.data.id);
        assert.equal(job.state, "stopped");
        bak(job.nedenler[0], kod, deseni);
        assert.equal(job.canli.ayni, true);
      } finally {
        kanca.izle = null;
      }
      await acik();
    }
  });

  it("Devri Yenile ve Devri Geri Al: aynı durum aynı nedenle; ileti bilinmeyen boyu yazmaz", async () => {
    const { job } = await takas(side.api, { company: iki });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 400));
    // Yenile: Bitir'in ana süreçteki hazırlığında (iş parçacığından önce) dolan disk.
    const oturum = await yenileBaslat(side.api, iki);
    const saat = side.server.app.openCompany(iki)?.context.period;
    assert.ok(saat, "ön koşul: 002'nin örneği");
    const asil = saat.today;
    saat.today = () => {
      if (/runRenew/.test(new Error("yer").stack)) throw dolu();
      return asil();
    };
    let durdu;
    try {
      await must("bitir", side.api.post(`/api/admin/devir/yenile/${oturum.id}/bitir`, {}));
      durdu = await yenileBekle(side.api, oturum.id);
    } finally {
      saat.today = asil;
    }
    bak(durdu.nedenler.at(-1), "disk-dolu", /Devri yenileme.*disk/i);
    await must("oturumu kapat", side.api.post(`/api/admin/devir/yenile/${oturum.id}/vazgec`, {}));

    kes("geri-al-alan", dolu);
    try {
      const info = await must("ön bilgi", onBilgi(side.api, iki));
      const started = await startGeriAl(side.api, { company: iki, code: "002", kayitSayisi: info.sonrakiKayit?.toplam ?? 0 });
      assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
      const undo = await waitUndo(side.api, started.data.id);
      assert.equal(undo.state, "stopped");
      bak(undo.nedenler[0], "geri-al:disk-dolu", /Devri geri alma hazırlanırken diskte yer kalmadı/);
      assert.ok(!/undefined|NaN|0 bayt/i.test(JSON.stringify(undo.nedenler)));
    } finally {
      kanca.izle = null;
    }
    await acik();
  });
});
