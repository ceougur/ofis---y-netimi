// son-mm1 (2.5.2; MM-1 — S-MS-1 = A, kullanıcı 11.12.2026 01:39 UTC 5 dk yetkisiyle): Devri Yenile'nin Bitir'i TAKAS BAŞLAMADAN (devrin iş parçacığında) durunca düzeltme oturumu AÇIK kalır,
// oturuma girilen düzeltmeler durur, süre tam süreyle yeniden başlar; TAKAS AŞAMASINDA duran Bitir bugünkü güvenli geri dönüşle kapanır ve iletisi düzeltmelerin aktarılamadığını söyler.
// Tasarım: docs/devir/2.5.2-DEVAM/son-mm1-tasarim.md. Senaryo (MM-1'in yeniden üretimi): devirden sonra Yenile → oturumda 28.12.2026 tarihli alış faturası (500,00 + %20 KDV, yeni tedarikçi)
// → Bitir: Aralık KDV'si mahsuptan sonra değiştiği için ön denetimde durur → (YENİ) oturum açık, fatura oturumda → oturumda Aralık mahsubu Geri Al + yeniden → Bitir → yenilenir.
// KÂHİN (d4c3 deseni; kod kopyalanmaz): AYNI işlemler devirden ÖNCE girilmiş şirketin programın KENDİ devriyle ürettiği yeni yıl açılışları.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Durmada çalışma klasörünü silen kod (m1): oturum adresi 404 / fatura 0 — '1' beklenir; kâhin açılışları tedarikçinin 600,00'ünü ve 100,00 indirilecek KDV'yi içerir (kaybolursa tutmaz).
//   - İşi 'stopped' bırakan kod (m2): state 'oturum' + oturum adresi beklenir.
//   - Süreyi yeniden başlatmayan kod (m3): durmadan sonra süre aşımı 'sure-doldu' beklenir (zamanlayıcı yoksa hiç kapanmaz); kalan süreyle kuran kod durmadan 3,5 sn sonra kapanmış olurdu
//     (oturum 6 sn, Bitir açılıştan 4 sn sonra) — o anda 'oturum' beklenir.
//   - Nedenleri biriktiren kod: üst üste iki ön denetim durmasında nedenler 2 beklenir (4 olurdu).
//   - İş parçacığı çıktılarını (arsiv.sqlite, yeni-yil.sqlite, yenile-yeni-yil.sqlite) durmadan sonra silmeyen kod: ön denetim durması çıktı bırakır — (e)'nin ikinci Bitir'i VACUUM INTO'da
//     düşerdi ('beklenmeyen'; mutant m8 ile görüldü), (a) çıktıların silindiğini ayrıca bekler; (j)'de çakışma durması üst üste dört kez. Silme hatasını yutmayan kod (j)'de iş 'running'de
//     kalır / yakalanmamış hata verir (m7). (K sonrası durması çıktı yazmadan önce olur — onunla bu ayırt edilemez.)
//   - Takas aşamasında da oturumu açık bırakan kod (m6): takas kesilince 'stopped' + oturum adresi 404 + bakım kapalı beklenir.
//   - Düzeltmeyi iki kez uygulayan kod: tedarikçinin açılışı 1.200,00 olurdu (600,00 beklenir; kâhinle birebir).
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, ROOT, boot, dataDigest, devirYearsOf, fileSha, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { YIL, acilislar, read, yenileBaslat, yenileBekle, yenileVerisi } from "./fixtures/d4c2-yenile-ortak.mjs";
import { atq, oturumOf, renewStatus, rootWithDevir } from "./fixtures/d4c3-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";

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
  for (const dir of [...new Set(roots)]) removeTestDir(dir);
});
const KEYS = ["cari", "kasa", "stok", "kdv", "fis", "kdvDetay"];
const TEDARIKCI = "Geç Gelen Tedarikçi";
const BITIR_ADIMI = "Düzeltme oturumunda Bitir'e yeniden basın.";
const ACIK = "Canlı veriniz ve arşiv değişmedi; düzeltme oturumunuz açık, girdiğiniz düzeltmeler duruyor.";
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const url = (u, company, job) => (job ? oturumOf(u, company, job) : atq(u, company));
/** Oturumda (job) ya da devirden önce (kâhin): yeni tedarikçi + 28.12.2026 alış faturası 500,00 + %20 KDV. */
async function gecFatura(api, company, job = null) {
  const ted = await must("tedarikçi", api.post(url("/api/workspace/accounts", company, job), { name: TEDARIKCI, type: "supplier" }));
  await must("geç alış faturası", api.post(url("/api/workspace/invoices", company, job), { kind: "purchase", accountId: ted.id, number: "GEC-1", issueDate: "2026-12-28", lines: [{ name: "Malzeme", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
}
/** Aralık mahsubu Geri Al + yeniden (oturumda ya da kâhinde). ids.mahsup güncellenir. */
async function mahsupYenile(api, company, ids, job = null) {
  await must("Aralık mahsubunu geri al", api.post(url(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`, company, job), {}));
  ids.mahsup = (await must("Aralık mahsubu yeniden", api.post(url("/api/workspace/tax/vat-offset", company, job), { month: "2026-12" }))).offset.id;
}
const gecSayisi = async (api, company, job) => {
  const res = await api.get(oturumOf("/api/workspace/invoices?tab=purchase", company, job));
  return { status: res.status, adet: res.status === 200 ? (res.data?.invoices || []).filter(row => String(row.issueDate || row.issue_date || "").startsWith("2026-12-28")).length : null };
};
const archiveSha = (side, company) => fileSha(archiveFileOf(dataDirOf(side, company), YIL));
const workOf = (side, company) => {
  const dir = path.join(dataDirOf(side, company), "devir-calisma");
  const list = existsSync(dir) ? readdirSync(dir) : [];
  return list.length === 1 ? path.join(dir, list[0]) : list.length ? `ÇOK:${list.join(",")}` : "";
};
async function bitirBekle(api, job) {
  const started = await api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
  assert.equal(started.status, 200, `bitir: ${started.status} ${JSON.stringify(started.data).slice(0, 400)}`);
  return yenileBekle(api, job.id);
}
const yasakli = item => [item.baslik, item.neOldu, item.neden, item.metin, item.guvence, ...(item.neYapmali || [])].join(" | ");
/** Ön denetim durması (MM-1): oturum açık + iki ileti (özet + KDV nedeni) + Yenile cümleleri. */
function durmaDenetle(stopped, label) {
  assert.equal(stopped.state, "oturum", `${label}: oturum açık kalmalı (${stopped.state} ${stopped.asama}) ${JSON.stringify(stopped.nedenler || []).slice(0, 500)}`);
  assert.equal(stopped.asama, "oturum", label);
  assert.ok(stopped.oturum?.adres?.includes(`yenile=${stopped.id}`), `${label}: oturum adresi`);
  const n = stopped.nedenler || [];
  assert.deepEqual(n.map(item => [item.kod, item.ozet === true]), [["on-denetim", true], ["kdv-mahsup-sonrasi-degisti", false]], label);
  assert.match(n[0].neOldu, /^Devri yenileme ön denetimde durdu: düzeltilmiş yılda devri durduran 1 neden var/, label);
  assert.deepEqual(n[0].neYapmali, ["Yıl Sonu Devri'nde Düzeltme Oturumuna Dön ile oturuma girin.", "Aşağıdaki her nedeni oturumda giderin.", BITIR_ADIMI], label);
  assert.equal(n[0].nereye.ekran, "Yönetim › Yıl Sonu Devri › Düzeltme Oturumuna Dön");
  assert.equal(n[1].neYapmali.at(-1), BITIR_ADIMI, `${label}: neden satırının son adımı Yenile'de Bitir`);
  for (const item of n) {
    const all = yasakli(item);
    assert.doesNotMatch(all, /Ön İzleme|devir başlatılmadı|yedek de alınmadı|devri yeniden onaylayın/, `${label}: devrin cümlesi (${item.kod})`);
    assert.notEqual(item.guvence, "Verileriniz değişmedi.", `${label}: tek başına 'Verileriniz değişmedi' (${item.kod})`);
    assert.equal(item.guvence, ACIK, `${label}: açık oturumun güvencesi (${item.kod})`);
    assert.deepEqual(iletiDenetimi(item), [], `${label}: ileti denetimi (${item.kod})`);
  }
}

describe("son-mm1 (a) — 001: Bitir ön denetimde durur, oturum AÇIK; oturumda giderilir → yenilenir; açılışlar kâhinle birebir", () => {
  it("001 akışı", async () => {
    // Kâhin: aynı işlemler devirden ÖNCE (programın kendi devri).
    const ref = await rootWithDevir({ now: NOW, track });
    const kSide = track(await boot({ now: NOW }));
    const kIds = await yenileVerisi(kSide.api, ROOT);
    await gecFatura(kSide.api, ROOT);
    await mahsupYenile(kSide.api, ROOT, kIds);
    const kDone = await takas(kSide.api, { company: ROOT });
    assert.equal(kDone.job.state, "done", JSON.stringify(kDone.job.nedenler || []).slice(0, 600));
    const kLive = track(await restart(kSide, { now: NOW }));
    const kahin = acilislar(kLive.server.app.config.dbPath);
    assert.ok(kahin.cari.some(row => row.cari === TEDARIKCI && row.tutar === 600), `kâhinde tedarikçi açılışı 600,00: ${JSON.stringify(kahin.cari)}`);

    let { side, ids } = ref;
    const live = () => side.server.app.config.dbPath;
    const once = { canli: dataDigest(live()), arsiv: archiveSha(side, ROOT), acilis: acilislar(live()) };
    assert.notDeepEqual(once.acilis.cari, kahin.cari, "ders 59: düzeltmesiz açılış kâhinden farklı");
    assert.notDeepEqual(once.acilis.kdv, kahin.kdv, "ders 59: düzeltmesiz KDV açılışı kâhinden farklı");
    const job = await yenileBaslat(side.api, ROOT);
    await gecFatura(side.api, ROOT, job);
    const work = workOf(side, ROOT);
    const kaynak = path.join(work, "yenile-kaynak.sqlite");
    const kaynakOnce = dataDigest(kaynak);

    const stopped = await bitirBekle(side.api, job);
    durmaDenetle(stopped, "001 ilk Bitir");
    assert.equal(workOf(side, ROOT), work, "çalışma klasörü SİLİNMEDİ");
    assert.deepEqual(readdirSync(work).filter(name => !/^yenile-(taban|kaynak)\.sqlite(-wal|-shm|-journal)?$/.test(name)), [], "yalnız taban ve oturum dosyası kaldı");
    assert.equal(dataDigest(kaynak), kaynakOnce, "oturum dosyası Bitir'de yazılmadı");
    assert.equal(dataDigest(live()), once.canli, "canlı değişmedi");
    assert.equal(archiveSha(side, ROOT), once.arsiv, "arşiv değişmedi");
    assert.deepEqual(await gecSayisi(side.api, ROOT, job), { status: 200, adet: 1 }, "aynı oturum adresi açılır, fatura oturumda");
    const bakim = await must("bakım", side.api.get("/api/admin/maintenance"));
    assert.deepEqual(bakim.active.map(item => [item.companyId, item.runId]), [[ROOT, job.id]], "bakım kipi sürer");
    const durum = await renewStatus(side.api);
    assert.deepEqual([durum.row.yenile.durum, durum.row.yenile.is], ["suruyor", job.id], "arşiv satırı: süren oturum");
    assert.notEqual((await side.api.post("/api/admin/devir/yenile", { company: ROOT, gerekce: "Aralık düzeltmesi", uyari: true })).status, 200, "tek devir işlemi kilidi sürer");

    // Oturumda giderilir (Aralık mahsubu Geri Al + yeniden) → Bitir → done (001: yeniden başlatmada uygulanır).
    await mahsupYenile(side.api, ROOT, ids, job);
    const done = await bitirBekle(side.api, job);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 900));
    assert.equal((done.nedenler || []).length, 0, "önceki durmanın nedenleri yeni koşuya karışmaz");
    side = track(await restart(side, { now: NOW }));
    assert.equal(side.server.app.stagedRestore?.ok, true, side.server.app.stagedRestore?.error);
    const now = acilislar(live());
    for (const key of KEYS) assert.deepEqual(now[key], kahin[key], key);
    assert.equal(read(archiveFileOf(dataDirOf(side, ROOT), YIL), "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-28'")[0].n, 1, "yeni arşivde 28.12 faturası");
    assert.equal(devirYearsOf(live())[0]?.runId, done.yeniCalisma);
  });
});

describe("son-mm1 (b)–(f), (i) — 002: kısa eş, iki durma, Vazgeç, süre aşımı, K sonrası, takas kesintisi, yeniden başlatma", () => {
  let side;
  let company;
  let ids;
  let before;
  const live = () => liveOf(side, company);
  const ayni = label => {
    assert.equal(dataDigest(live()), before.canli, `${label}: canlı Yenile öncesiyle aynı`);
    assert.equal(archiveSha(side, company), before.arsiv, `${label}: arşiv Yenile öncesiyle aynı`);
  };

  it("hazırlık: 002 devri", async () => {
    side = track(await boot({ now: NOW }));
    company = (await must("002", side.api.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
    ids = await yenileVerisi(side.api, company);
    const done = await takas(side.api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
    before = { canli: dataDigest(live()), arsiv: archiveSha(side, company) };
  });

  it("(e) + (c): üst üste iki durma → oturum açık, düzeltme duruyor, nedenler birikmez; sonra Vazgeç → canlı ve arşiv aynı, klasör silinir, bakım kapanır", async () => {
    const job = await yenileBaslat(side.api, company);
    await gecFatura(side.api, company, job);
    const ilk = await bitirBekle(side.api, job);
    durmaDenetle(ilk, "002 ilk durma");
    const ikinci = await bitirBekle(side.api, job);
    durmaDenetle(ikinci, "002 ikinci durma");
    assert.equal(ikinci.nedenler.length, 2, "nedenler birikmez");
    assert.deepEqual(await gecSayisi(side.api, company, job), { status: 200, adet: 1 }, "iki durmadan sonra düzeltme duruyor");
    ayni("iki durma");
    const work = workOf(side, company);
    assert.ok(work && existsSync(work), "çalışma klasörü yerinde");
    const cancel = await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
    assert.equal(cancel.status, 200, JSON.stringify(cancel.data).slice(0, 300));
    assert.equal(cancel.data.state, "stopped");
    assert.deepEqual(cancel.data.nedenler.map(item => item.kod), ["yenile:vazgecildi"], "Vazgeç'in nedeni durma nedenlerinin YERİNE");
    ayni("Vazgeç");
    assert.equal(existsSync(work), false, "çalışma klasörü silindi");
    assert.equal((await must("bakım", side.api.get("/api/admin/maintenance"))).active.length, 0, "bakım kapandı");
    assert.equal((await gecSayisi(side.api, company, job)).status, 404, "kapanan oturum açılmaz");
    assert.equal((await renewStatus(side.api, company)).row.yenile.durum, "hazir");
  });

  it("(d): durmadan sonra süre TAM süreyle yeniden başlar ve dolunca oturum 'sure-doldu' ile kapanır", async () => {
    hooks.yenileSure = 6000;
    try {
      const job = await yenileBaslat(side.api, company);
      await gecFatura(side.api, company, job);
      await sleep(4000);
      const stopped = await bitirBekle(side.api, job);
      assert.equal(stopped.state, "oturum", JSON.stringify(stopped.nedenler || []).slice(0, 300));
      await sleep(3500);
      const hala = (await side.api.get(`/api/admin/devir/yenile/${job.id}`)).data;
      assert.equal(hala.state, "oturum", "süre durmadan sonra yeniden başladı (kalan süreyle değil)");
      const closed = await yenileBekle(side.api, job.id, item => item.state !== "oturum" && item.state !== "running", { limitMs: 30_000 });
      assert.equal(closed.state, "stopped");
      assert.equal(closed.asama, "sure-doldu");
      assert.deepEqual(closed.nedenler.map(item => item.kod), ["yenile:sure-doldu"]);
      ayni("süre aşımı");
      assert.equal((await must("bakım", side.api.get("/api/admin/maintenance"))).active.length, 0);
    } finally {
      hooks.yenileSure = 0;
    }
  });

  it("K sonrası değişiklikte de oturum açık; ileti oturumda yapılacakları söyler", async () => {
    const job = await yenileBaslat(side.api, company);
    await must("Ocak gideri oturumda", side.api.post(oturumOf("/api/workspace/cash", company, job), { kind: "out", amount: "10", date: "2027-01-04", description: "oturumda Ocak" }));
    const stopped = await bitirBekle(side.api, job);
    assert.equal(stopped.state, "oturum", JSON.stringify(stopped.nedenler || []).slice(0, 400));
    assert.equal(stopped.nedenler[0].kod, "yenile:k-sonrasi");
    assert.equal(stopped.nedenler[0].guvence, ACIK);
    assert.ok(stopped.nedenler[0].neYapmali.includes(BITIR_ADIMI));
    assert.deepEqual(iletiDenetimi(stopped.nedenler[0]), []);
    ayni("K sonrası");
    assert.equal((await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {})).status, 200);
  });

  it("(f): takas aşamasında kesilen Bitir → oturum kapanır; ileti düzeltmelerin aktarılamadığını söyler; canlı ve arşiv aynı", async () => {
    const job = await yenileBaslat(side.api, company);
    await gecFatura(side.api, company, job);
    await mahsupYenile(side.api, company, { ...ids }, job);
    hooks.takasKes = "kapat";
    let result;
    try {
      result = await bitirBekle(side.api, job);
    } finally {
      hooks.takasKes = "";
    }
    assert.equal(result.state, "stopped", JSON.stringify(result).slice(0, 400));
    assert.deepEqual(result.nedenler.map(item => item.kod), ["yenile:takas-kesildi"]);
    const neden = result.nedenler[0];
    assert.match(neden.neden, /düzeltme oturumunda girdiğiniz düzeltmeler yeni yıla aktarılamadı ve oturum kapandı/);
    assert.ok(neden.neYapmali.includes("Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin."), JSON.stringify(neden.neYapmali));
    assert.match(neden.guvence, /^Canlı veriniz ve arşiv değişmedi/);
    assert.notEqual(neden.guvence, "Verileriniz değişmedi.");
    assert.deepEqual(iletiDenetimi(neden), []);
    ayni("takas kesintisi");
    assert.equal(workOf(side, company), "", "çalışma klasörü silindi");
    assert.equal((await must("bakım", side.api.get("/api/admin/maintenance"))).active.length, 0);
    assert.equal((await gecSayisi(side.api, company, job)).status, 404);
  });

  it("(i): durmadan sonra oturum açıkken program yeniden başlarsa bugünkü gibi — oturum bulunamaz, bakım kalkar, canlı ve arşiv aynı, Yenile yeniden açılır", async () => {
    const job = await yenileBaslat(side.api, company);
    await gecFatura(side.api, company, job);
    assert.equal((await bitirBekle(side.api, job)).state, "oturum");
    side = track(await restart(side, { now: NOW }));
    assert.equal((await side.api.get(`/api/admin/devir/yenile/${job.id}`)).status, 404);
    assert.equal((await must("bakım", side.api.get("/api/admin/maintenance"))).active.length, 0);
    ayni("yeniden başlatma");
    assert.equal((await renewStatus(side.api, company)).row.yenile.durum, "hazir");
  });

  it("(b): 002 kısa eşi — durma → oturumda giderilir → Bitir → yenilenir; açılışlar kâhinle birebir", async () => {
    const kSide = track(await boot({ now: NOW }));
    const kCompany = (await must("002 kâhin", kSide.api.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
    const kIds = await yenileVerisi(kSide.api, kCompany);
    await gecFatura(kSide.api, kCompany);
    await mahsupYenile(kSide.api, kCompany, kIds);
    assert.equal((await takas(kSide.api, { company: kCompany })).job.state, "done");
    const kahin = acilislar(liveOf(kSide, kCompany));
    assert.notDeepEqual(acilislar(live()).cari, kahin.cari, "ders 59: düzeltmesiz açılış kâhinden farklı");

    const job = await yenileBaslat(side.api, company);
    await gecFatura(side.api, company, job);
    durmaDenetle(await bitirBekle(side.api, job), "002 (b)");
    await mahsupYenile(side.api, company, ids, job);
    const done = await bitirBekle(side.api, job);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 900));
    const now = acilislar(live());
    for (const key of KEYS) assert.deepEqual(now[key], kahin[key], key);
    assert.ok(now.cari.some(row => row.cari === TEDARIKCI && row.tutar === 600), "tedarikçinin açılışı 600,00 (bir kez)");
    assert.equal(read(archiveFileOf(dataDirOf(side, company), YIL), "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-28'")[0].n, 1);
    assert.equal((await must("bakım", side.api.get("/api/admin/maintenance"))).active.length, 0);
  });
});

// (j) Çıktı bırakan durma (S-YEN-1 çakışması: oturumda bağlı tutarın altına inen kalem — d4c2 deseni) üst üste; çıktılar silinemezse (dosya başka programda açık — zorla EPERM)
// iş 'running'de ASILI KALMAZ: oturum açılır (uyarı günlükte); sonraki Bitir silmeyi en başta yeniden dener — yine olmazsa 'beklenmeyen' ile oturum açık; engel kalkınca Bitir olağan sürer.
describe("son-mm1 (j) — çıktı bırakan durma üst üste; çıktılar silinemezse iş asılı kalmaz", () => {
  it("002: çakışma → (silinemez) çakışma, beklenmeyen → (engel kalktı) çakışma, çakışma; canlı / arşiv aynı; Vazgeç", async () => {
    const jSide = track(await boot({ now: NOW }));
    const jCompany = (await must("002 (j)", jSide.api.post("/api/companies", { name: "Çıktı Şirketi" }))).company.id;
    const jIds = await yenileVerisi(jSide.api, jCompany);
    assert.equal((await takas(jSide.api, { company: jCompany })).job.state, "done");
    const kalem = `devir-${YIL}-kalem-inv:${jIds.inv}`;
    await must("Ocak tahsilatı 1.000,00", jSide.api.put(`/api/workspace/accounts/${jIds.c3}/entries/${jIds.pay}?hofCompany=${jCompany}`, { kind: "in", amount: "1000", date: "2027-01-03", note: "Ocak tahsilatı", method: "cash", invoiceId: kalem, cashForce: true }));
    const live = liveOf(jSide, jCompany);
    const once = { canli: dataDigest(live), arsiv: fileSha(archiveFileOf(dataDirOf(jSide, jCompany), YIL)) };
    const job = await yenileBaslat(jSide.api, jCompany);
    await must("Aralık tahsilatı (oturumda)", jSide.api.post(oturumOf(`/api/workspace/accounts/${jIds.c3}/entries`, jCompany, job), { kind: "in", amount: "600", date: "2026-12-20", note: "Unutulan Aralık tahsilatı", method: "cash", cashForce: true, invoiceId: jIds.inv }));
    const cikti = () => readdirSync(workOf(jSide, jCompany)).filter(name => !/^yenile-(taban|kaynak)\.sqlite(-wal|-shm|-journal)?$/.test(name));
    const kodlar = item => item.nedenler.map(neden => neden.kod);
    hooks.kilitli = { islem: "yenile-cikti", kez: 999 };
    try {
      const ilk = await bitirBekle(jSide.api, job);
      assert.equal(ilk.state, "oturum", JSON.stringify(ilk.nedenler || ilk).slice(0, 400));
      assert.deepEqual(kodlar(ilk), ["yenile:cakisma"]);
      assert.ok(cikti().length > 0, `silinemeyen çıktılar yerinde (sınama geçerli): ${JSON.stringify(cikti())}`);
      const ikinci = await bitirBekle(jSide.api, job);
      assert.equal(ikinci.state, "oturum", JSON.stringify(ikinci.nedenler || ikinci).slice(0, 400));
      assert.deepEqual(kodlar(ikinci), ["yenile:beklenmeyen"]);
      assert.equal(ikinci.nedenler[0].guvence, ACIK);
      assert.deepEqual(iletiDenetimi(ikinci.nedenler[0]), []);
    } finally {
      hooks.kilitli = null;
    }
    for (const sira of ["üçüncü", "dördüncü"]) {
      const sonraki = await bitirBekle(jSide.api, job);
      assert.equal(sonraki.state, "oturum", `${sira}: ${JSON.stringify(sonraki.nedenler || sonraki).slice(0, 400)}`);
      assert.deepEqual(kodlar(sonraki), ["yenile:cakisma"], `${sira} Bitir: iş parçacığı yeniden koştu (eski çıktılar silindi)`);
      assert.equal(sonraki.cakisma.length, 1);
    }
    assert.deepEqual(cikti(), [], "olağan durmadan sonra yalnız taban ve oturum dosyası");
    assert.equal(dataDigest(live), once.canli, "canlı aynı");
    assert.equal(fileSha(archiveFileOf(dataDirOf(jSide, jCompany), YIL)), once.arsiv, "arşiv aynı");
    assert.equal((await jSide.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {})).status, 200);
    assert.equal((await must("bakım", jSide.api.get("/api/admin/maintenance"))).active.length, 0);
  });
});
