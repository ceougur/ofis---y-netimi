// 2.5.2 D4b TUR 1 — devri UYGULAYAN kodun DURMA yolları (tasarım notu §5, §6; D3-D4-TASARIM §4.2): başlamadan ret (ön izleme yok / bayat, ön denetim DURDURUR, bakımdaki şirket, ikinci
// devir isteği), her KESME NOKTASINDA kesinti (kip, yedek, alan, kopya, plan, arşiv, yeni yıl, değişmez), DİSK DOLU (alan denetimi, kopya, arşiv, budama), DEĞİŞMEZ TUTMADI (kopyada zorla
// bozulan satır), önceki kesintiden kalan çalışma klasörü (açılışta silinir). Her yolda: CANLI DOSYA BAYT BAYT AYNI (testin kendi sha256'sı), çalışma klasörü silinmiş, bakım kipi kapalı,
// neden DEVİR NEDEN DURDU düzeninde (dört alan; iç kod / İngilizce yok — iletiDenetimi). Kesinti ve disk dolu YALNIZ TEST kancasıyla ZORLA üretilir (ders 20).
import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K, NOW, dbPathOf, liveSha, previewOf, scenario, startApply, waitApply } from "./fixtures/devir-d4b1-ortak.mjs";
import * as iletilerModulu from "../server/lib/devir/iletiler.mjs";

const routes = await import("../server/routes/devir.mjs");
const iletiler = await import("../server/lib/devir/iletiler.mjs");
const hooks = routes.__devirUygulamaTest;
const resetHooks = () => {
  if (!hooks) return;
  hooks.kes = "";
  hooks.diskDolu = "";
  hooks.bosBayt = null;
  hooks.boz = "";
};
const clean = (ileti, label) => assert.deepEqual(iletiler.iletiDenetimi(ileti), [], `${label}: ileti temiz değil — ${ileti?.metin}`);

describe("D4b tur 1 — durma yolları: canlı dosya aynen, kopyalar silinir, kip kapanır, neden açık Türkçe", () => {
  let ctx;
  let sha;
  before(async () => {
    ctx = await scenario();
    sha = liveSha(dbPathOf(ctx.side));
  });
  after(async () => {
    resetHooks();
    await ctx?.side.server.close();
  });
  const workRoot = () => path.join(path.dirname(dbPathOf(ctx.side)), "devir-calisma");
  const backups = async () => (await must("devir yedekleri", ctx.api.get("/api/admin/devir/backups"))).backups.length;
  const assertQuiet = async label => {
    assert.equal(liveSha(dbPathOf(ctx.side)), sha, `${label}: canlı dosya değişti`);
    assert.equal((await must("bakım", ctx.api.get("/api/admin/maintenance"))).active.length, 0, `${label}: bakım kipi açık kaldı`);
  };

  it("ön izlemesiz ya da başka seçeneğin ön izlemesiyle: 409 Önce Ön İzleme Gerekli — bakım kipi açılmaz, yedek alınmaz", async () => {
    assert.ok(hooks, "uygulayıcı yok (eski kod)");
    const count = await backups();
    const none = await startApply(ctx.api, {});
    assert.equal(none.status, 409);
    assert.equal(none.data.ileti?.kod, "on-izleme-gerekli");
    clean(none.data.ileti, "ön izlemesiz");
    const other = await previewOf(ctx.api, { option: "sadece-bakiye" });
    const wrong = await startApply(ctx.api, { previewId: other.id });
    assert.equal(wrong.status, 409);
    assert.equal(wrong.data.ileti?.kod, "on-izleme-gerekli");
    assert.equal(await backups(), count);
    await assertQuiet("ön izlemesiz");
  });

  it("ön izlemeden SONRA kayıt girildi: 409 Ön İzlemeden Sonra Kayıt Girildi — başlamaz (uzman görüşü (2))", async () => {
    const preview = await previewOf(ctx.api);
    await must("araya kayıt", ctx.api.post(`/api/workspace/accounts/${ctx.ids.a}/entries`, { kind: "debt", amount: "1", date: "2027-01-04", note: "Ön izlemeden sonra" }));
    sha = liveSha(dbPathOf(ctx.side));
    const count = await backups();
    const res = await startApply(ctx.api, { previewId: preview.id });
    assert.equal(res.status, 409);
    assert.equal(res.data.ileti?.kod, "on-izleme-bayat");
    clean(res.data.ileti, "bayat");
    assert.equal(await backups(), count, "yedek alınmadı");
    await assertQuiet("bayat");
  });

  it("bakımdaki şirket: 409 Şirket Bakımda; ikinci devir isteği (biri sürerken): 409 Başka Bir Devir Sürüyor", async () => {
    const maintenance = ctx.side.server.app.maintenance;
    const ready = await previewOf(ctx.api);
    await maintenance.enter("sirket-001", { reason: "devir", runId: "test" });
    // D2'nin yazma kapısı (bakımda ortak katmanın yazmaları da 503 — server/app.mjs) uygulayıcının ucundan ÖNCE yakalar; uygulayıcının 409'u (bakimda / devir-suruyor) kapının
    // açılmadığı yarış penceresi için savunmadır. Her iki yolda ret Türkçe, veri değişmez.
    const refused = (res, kod, label) => {
      assert.ok(res.status === 503 || res.status === 409, `${label}: ${res.status}`);
      if (res.status === 503) {
        assert.equal(res.data.code, "maintenance");
        assert.match(res.data.error, /[Yy]ıl sonu devri yapılıyor; bu sırada kayıt girilemez/);
      } else {
        assert.equal(res.data.ileti?.kod, kod);
        clean(res.data.ileti, label);
      }
    };
    try {
      refused(await startApply(ctx.api, { previewId: ready.id }), "bakimda", "bakımda");
    } finally {
      await maintenance.exit("sirket-001");
    }
    // Uygulayıcının kendi iletileri (kapının arkasında) — dört alan, şirket adıyla.
    clean(iletiler.devirUygulamaIletisi("bakimda", { sirket: "001 · Deneme" }), "bakımda iletisi");
    clean(iletiler.devirUygulamaIletisi("devir-suruyor", { sirket: "001 · Deneme" }), "ikinci istek iletisi");
    const preview = await previewOf(ctx.api);
    const first = await startApply(ctx.api, { previewId: preview.id });
    assert.equal(first.status, 200);
    refused(await startApply(ctx.api, { previewId: preview.id }), "devir-suruyor", "ikinci istek");
    const job = await waitApply(ctx.api, first.data.id);
    assert.equal(job.state, "done");
    await assertQuiet("ikinci istek");
  });

  for (const point of ["kip", "yedek", "alan", "kopya", "plan", "arsiv", "yeni-yil", "degismez"]) {
    it(`kesme noktası "${point}": iş durur (Devir Yarıda Kesildi), canlı aynen, çalışma klasörü silindi, kip kapalı`, async () => {
      resetHooks();
      hooks.kes = point;
      try {
        const preview = await previewOf(ctx.api);
        const started = await startApply(ctx.api, { previewId: preview.id });
        assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 300));
        const job = await waitApply(ctx.api, started.data.id);
        assert.equal(job.state, "stopped");
        assert.equal(job.nedenler[0].kod, "kesinti");
        clean(job.nedenler[0], `kesinti ${point}`);
        assert.equal(job.calismaSilindi, true);
        assert.equal(existsSync(path.join(workRoot(), job.runId)), false, "çalışma klasörü yok");
        assert.equal(job.canli.ayni, true, "uç: canlı aynı");
        await assertQuiet(`kesinti ${point}`);
      } finally {
        resetHooks();
      }
    });
  }

  for (const [label, set, kod] of [
    ["boş alan denetimi (0 bayt)", () => (hooks.bosBayt = 0), "disk-dolu"],
    ["kopya sırasında disk doldu", () => (hooks.diskDolu = "kopya"), "disk-dolu"],
    ["arşiv kopyasında disk doldu", () => (hooks.diskDolu = "arsiv"), "disk-dolu"],
    ["yeni yıl budamasında disk doldu", () => (hooks.diskDolu = "budama"), "disk-dolu"],
    ["değişmez tutmadı (yeni yılın kasa açılışı kopyada bozuldu)", () => (hooks.boz = "kasa"), "degismez"],
    ["değişmez tutmadı (arşivin kasa satırı kopyada bozuldu)", () => (hooks.boz = "arsiv"), "degismez"],
  ]) {
    it(`${label}: iş durur (${kod}), kopyalar silindi, canlı aynen`, async () => {
      resetHooks();
      set();
      try {
        const preview = await previewOf(ctx.api);
        const started = await startApply(ctx.api, { previewId: preview.id });
        assert.equal(started.status, 200);
        const job = await waitApply(ctx.api, started.data.id);
        assert.equal(job.state, "stopped");
        assert.equal(job.nedenler[0].kod, kod, JSON.stringify(job.nedenler).slice(0, 400));
        clean(job.nedenler[0], label);
        if (label.startsWith("boş alan")) assert.match(job.nedenler[0].neOldu, /en az [\d.,]+ MB boş yer gerekiyor, 0,00 MB var/);
        if (kod === "degismez") {
          const failed = job.sonuc.degismezler.filter(row => row.kabul && !row.ok).map(row => row.kod);
          assert.ok(failed.length >= 1, "bozuk değişmez listede");
          // KTA-2 (f): ileti teknik adı değil kısa kullanıcı cümlesini taşır (kısa ad yoksa — eski kod — teknik ad aranır).
          for (const row of job.sonuc.degismezler.filter(item => item.kabul && !item.ok)) assert.ok(job.nedenler[0].neOldu.includes(iletilerModulu.degismezKisaAdi?.(row.ad) || row.ad) || job.nedenler[0].neOldu.includes("denetim daha"), `${row.ad} iletide`);
        }
        assert.equal(job.calismaSilindi, true);
        assert.equal(existsSync(path.join(workRoot(), job.runId)), false);
        await assertQuiet(label);
      } finally {
        resetHooks();
      }
    });
  }
});

describe("D4b tur 1 — ön denetim DURDURUR: uygulayıcı BAŞLAMAZ (yedek yok, kip yok); önceki kesintiden kalan çalışma klasörü açılışta silinir", () => {
  it("Açılış Olabilir onay bekleyen kayıt (S-2 = A): 409 Ön Denetim Devri Durdurdu + ön denetimin kendi iletisi; yedek alınmadı; canlı aynen", async () => {
    assert.ok(hooks, "uygulayıcı yok (eski kod)");
    const side = await boot({ now: NOW });
    try {
      const a = (await must("cari", side.api.post("/api/workspace/accounts", { name: "Aday Carisi", type: "customer" }))).id;
      await must("Borç Yaz", side.api.post(`/api/workspace/accounts/${a}/entries`, { kind: "debt", amount: "250", date: "2026-11-01", note: "Açılış bakiyesi" }));
      // Göç (KG-16) benzetimi: aday işaretini API yazmaz — ham veri (D3 testinin deseni).
      side.server.app.db.prepare("UPDATE account_entries SET opening_review = 'candidate' WHERE account_id = ?").run(a);
      const before = liveSha(dbPathOf(side));
      const count = (await must("yedekler", side.api.get("/api/admin/devir/backups"))).backups.length;
      const preview = await previewOf(side.api);
      assert.ok(preview.result.onDenetim.durdurur.some(row => row.kod === "acilis-olabilir"), "ön koşul: ön denetim durduruyor");
      const res = await startApply(side.api, { previewId: preview.id });
      assert.equal(res.status, 409);
      assert.equal(res.data.ileti.kod, "on-denetim");
      clean(res.data.ileti, "ön denetim");
      assert.ok(res.data.ileti.nedenler.some(row => row.kod === "acilis-olabilir"), "ön denetimin kendi iletisi listede");
      assert.equal((await must("yedekler", side.api.get("/api/admin/devir/backups"))).backups.length, count, "yedek alınmadı");
      assert.equal((await must("bakım", side.api.get("/api/admin/maintenance"))).active.length, 0);
      assert.equal(liveSha(dbPathOf(side)), before);
    } finally {
      await side.server.close();
    }
  });

  it("açılışta: devir-calisma/ altındaki yarım klasör (önceki kesinti) silinir — yalnız devir çalışma kimliği biçimindeki klasör; başka klasöre dokunulmaz", async () => {
    assert.ok(hooks, "uygulayıcı yok (eski kod)");
    const first = await boot({ now: NOW });
    const dataDir = first.server.app.config.dataDir;
    await first.server.close();
    const root = path.join(dataDir, "devir-calisma");
    const stale = path.join(root, "devir-2026-deadbeef");
    const foreign = path.join(root, "baska-klasor");
    mkdirSync(stale, { recursive: true });
    mkdirSync(foreign, { recursive: true });
    writeFileSync(path.join(stale, "arsiv.sqlite"), "yarım");
    const second = await boot({ now: NOW, dataDir });
    try {
      assert.equal(existsSync(stale), false, "yarım çalışma klasörü silindi");
      assert.equal(existsSync(foreign), true, "başka klasöre dokunulmadı");
    } finally {
      await second.server.close();
    }
  });
});
