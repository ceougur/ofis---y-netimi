// 2.5.2 D4c TUR 4 — İş 2 (BM-D5T3-1 (3); DEVİR NEDEN DURDU): Devri Yenile'nin takas kesilmesi nedenleri ayrı ayrı doğru başlık + ne yapmalı ile gösterilir. Önceden her takas kesilmesi
// 'Devir Dosyası Kullanımda' + virüs programı önerisiyle gösteriliyordu (routes/devir.mjs runRenew catch takasın kendi kodunu okumuyordu); somut tetik: çöp klasörü yalnız saatle
// adlandığı için DONMUŞ saatte iki ardışık 001 yenilemesinin ikincisi eski arşivi dolu klasöre taşıyamayıp duruyordu.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Her kesilmeyi 'kilitli-dosya' sayan kod (taban): takasKes satırı kırmızı. Her kesilmeyi 'takas-kesildi' sayan kod: kilitli (EPERM) satırı
// ve bekleyen hazırlık satırı kırmızı. Çöp klasörünü yalnız saatle adlayan kod: donmuş saatte iki ardışık 001 yenilemesi kırmızı (ikincisi stopped). Ayırt edemediği: Windows'ta gerçekten
// açık tutulan dosya (Linux'ta açık dosya taşınabilir — EPERM test kancasıyla; Windows CI'de ayrıca).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, ROOT, boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { acilislar, duzeltmeler, yenileBaslat, yenileBekle, yenileVerisi } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001, rootWithDevir } from "./fixtures/d4c3-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const routes = await import("../server/routes/devir.mjs");
const hooks = routes.__devirUygulamaTest;
const roots = [];
const servers = [];
const track = side => {
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of new Set(roots)) removeTestDir(dir);
});

// son-mm1 (S-MS-1 = A; BAŞ MİMAR NETLEŞTİRMESİ (2)): takas aşamasında duran Yenile'de oturum kapanır, düzeltmeler AKTARILAMAZ — ileti bunu dürüstçe söyler (neden sonuna
// '…aktarılamadı ve oturum kapandı', 'Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin', güvence 'düzeltmeleriniz uygulanmadı'); başlık ve Ne Oldu aynen.
const YENILE_GUVENCE = "Canlı veriniz ve arşiv değişmedi (yenilemeden önceki hâlinde); düzeltme oturumu kapandı, düzeltmeleriniz uygulanmadı.";
const AKTARILAMADI = "; düzeltme oturumunda girdiğiniz düzeltmeler yeni yıla aktarılamadı ve oturum kapandı.";
// Beklenen iletiler AYNEN (dört alan + güvence).
const BEKLENEN = {
  "yenile:takas-kesildi": {
    baslik: "Yenileme Yerine Konurken Kesildi",
    neOldu: "Yenilenmiş arşiv ve yeni yıl dosyası yerine konurken beklenmeyen bir dosya sorunu çıktı ve takas tamamlanamadı.",
    neden: `Yarım kalan takas uygulanmaz; şirket ve arşivi yenilemeden önceki hâlinde bırakıldı${AKTARILAMADI}`,
    neYapmali: ["Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin.", "Sorun sürerse Yönetim › Sistem › Mutabakat Testi'ni çalıştırın ve sonucunu destek ekibine iletin."],
    guvence: YENILE_GUVENCE,
  },
  "yenile:kilitli-dosya": {
    baslik: "Devir Dosyası Kullanımda",
    neOldu: "Yenilemenin son adımında şirketin dosyası ya da arşiv klasörü başka bir program tarafından kullanıldığı için taşınamadı.",
    neden: `Dosya kullanımdayken arşiv ve yeni yıl birlikte değiştirilemez${AKTARILAMADI}`,
    neYapmali: ["Şirketin klasörünü açık tutan programları (yedekleme, eşitleme, virüs tarayıcı) kapatın.", "Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin."],
    guvence: YENILE_GUVENCE,
  },
  "yenile:bekleyen-hazirlik": {
    baslik: "Bekleyen Başka Bir İşlem Var",
    neOldu: "İlk şirkette (001) program yeniden başlatılınca uygulanacak başka bir işlem (yedekten geri yükleme, devir ya da devri geri alma) bekliyor.",
    neden: `İlk şirketin dosyası yalnız program yeniden başlarken değiştirilebilir; aynı anda iki değişiklik hazırlanırsa biri öbürünü bozar${AKTARILAMADI}`,
    neYapmali: ["Programı yeniden başlatın; bekleyen işlem uygulanınca Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin.", "Bekleyen işlem bir geri yüklemeyse ve istemiyorsanız Yönetim › Yedekler'den vazgeçebilirsiniz."],
    guvence: YENILE_GUVENCE,
  },
};
const fields = ileti => ({ baslik: ileti.baslik, neOldu: ileti.neOldu, neden: ileti.neden, neYapmali: ileti.neYapmali, guvence: ileti.guvence });

/** 002'de devir + Yenile oturumu + düzeltmeler; hook verilirse Bitir o kancayla. Dönüş: işin son hâli. */
async function yenile002(hook) {
  const side = track(await boot({ now: NOW }));
  const company = (await must("002", side.api.post("/api/companies", { name: "Neden Şirketi" }))).company.id;
  const ids = await yenileVerisi(side.api, company);
  const done = await takas(side.api, { company });
  assert.equal(done.job.state, "done");
  const job = await yenileBaslat(side.api, company);
  await duzeltmeler(side.api, company, ids, job);
  Object.assign(hooks, hook);
  try {
    const started = await side.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 300));
    return await yenileBekle(side.api, job.id);
  } finally {
    Object.assign(hooks, { takasKes: "", kilitli: null });
  }
}

describe("D4c TUR 4 — Devri Yenile'nin takas kesilmesi doğru nedenle", () => {
  for (const [ad, hook, kod] of [
    ["takas kesildi (eski arşiv taşınırken; dosya kullanımı DEĞİL)", { takasKes: "eski-arsiv" }, "yenile:takas-kesildi"],
    ["dosya gerçekten kullanımda (EPERM; yeniden denemeden sonra)", { kilitli: { islem: "yenile-eski-arsiv", kez: 99 } }, "yenile:kilitli-dosya"],
  ]) {
    it(`002 — ${ad} → ${kod}`, async () => {
      const result = await yenile002(hook);
      assert.equal(result.state, "stopped", JSON.stringify(result).slice(0, 400));
      assert.equal(result.nedenler.length, 1, JSON.stringify(result.nedenler).slice(0, 600));
      assert.equal(result.nedenler[0].kod, kod, JSON.stringify(result.nedenler).slice(0, 600));
      assert.deepEqual(fields(result.nedenler[0]), BEKLENEN[kod]);
      assert.deepEqual(iletiDenetimi(result.nedenler[0]), []);
      if (kod !== "yenile:kilitli-dosya") assert.doesNotMatch(JSON.stringify(result.nedenler[0]), /virüs|tarayıcı/i, "virüs programı önerisi yalnız kilitli dosyada");
    });
  }

  it("001 — bekleyen başka bir 001 hazırlığı varken → yenile:bekleyen-hazirlik", async () => {
    const { side } = await rootWithDevir({ now: NOW, track });
    const job = await yenileBaslat(side.api, ROOT);
    // Bekleyen 001 hazırlığı: yenileme bakımdayken başka bir hazırlık yazılmış (gerçekte bakım kipi önler; sunucunun son denetimi ZORLA üretilir — ders 20).
    const backups = side.server.app.backups;
    const original = backups.pendingRestore;
    backups.pendingRestore = () => ({ name: "baska-hazirlik.sqlite" });
    let done;
    try {
      done = await bitir001(side.api, job);
    } finally {
      backups.pendingRestore = original;
    }
    assert.equal(done.state, "stopped", JSON.stringify(done).slice(0, 400));
    assert.equal(done.nedenler[0].kod, "yenile:bekleyen-hazirlik", JSON.stringify(done.nedenler).slice(0, 600));
    assert.deepEqual(fields(done.nedenler[0]), BEKLENEN["yenile:bekleyen-hazirlik"]);
  });

  it("001 — DONMUŞ saatte iki ardışık Devri Yenile: ikisi de biter (çöp klasörü benzersiz)", async () => {
    let { side, ids } = await rootWithDevir({ now: NOW, track });
    const u = (p, job) => `${p}?hofArchive=2026&yenile=${job.id}`;
    const tutarlar = [];
    for (const tutar of [900, 1100]) {
      const job = await yenileBaslat(side.api, ROOT);
      await must("mahsup geri", side.api.post(u(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`, job), {}));
      await must("borç", side.api.put(u(`/api/workspace/accounts/${ids.c2}/entries/${ids.debt}`, job), { kind: "debt", amount: String(tutar), date: "2026-12-10", note: "Aralık hizmeti" }));
      const redo = await must("mahsup yeniden", side.api.post(u("/api/workspace/tax/vat-offset", job), { month: "2026-12" }));
      ids.mahsup = redo?.offset?.id || ids.mahsup;
      const done = await bitir001(side.api, job);
      assert.equal(done.state, "done", `${tutar}: ${JSON.stringify(done.nedenler || []).slice(0, 600)}`);
      side = track(await restart(side, { now: NOW }));
      assert.equal(side.server.app.stagedRestore?.ok, true, JSON.stringify(side.server.app.stagedRestore || null).slice(0, 300));
      tutarlar.push(acilislar(side.server.app.config.dbPath).cari.filter(row => row.cari === "Düzeltilecek Cari").map(row => row.tutar));
    }
    assert.deepEqual(tutarlar, [[900], [1100]]);
  });
});
