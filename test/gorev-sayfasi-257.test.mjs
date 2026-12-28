// 2.5.7 1.8 — Görev, verildiği sayfayı ve sekmeyi saklar: aynı Dosya No ofisin iki sayfasında iki ayrı kişinin olabilir. Kayda Git o sayfadaki kaydı açar, sayfa silinmişse
// yanıt bunu söyler; kart geçmişinde başka sayfadaki aynı numaralı kişinin görevi görünmez (S-256-8 = A: yalnız görev). Eski görevde alanlar boştur, kural bugünkü gibi.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createBondStore } from "../server/lib/dataset-bonds.mjs";
import { boot, must } from "./banka-210-ortak.mjs";

const W = "/api/workspace";

describe("2.5.7 1.8 — görevin sayfası ve sekmesi", () => {
  let side;
  let api;
  let ben;
  const yukle = async (name, sheets, mode) => {
    const staged = await must(name, api.post(`${W}/dataset/stage`, { kind: "excel", fileName: `${name}.xlsx`, sheets }));
    await must(`${name} onayı`, api.post(`${W}/dataset/commit`, { stageId: staged.stageId, mode, name, confirm: true }));
  };
  const tablo = (name, ...rows) => ({ name, matrix: [["Dosya No", "Müvekkil", "Durum"], ...rows.map(([no, kisi]) => [no, kisi, "Açık"])] });
  const sayfalar = async () => (await must("sayfalar", api.get(`${W}/sessions`))).sessions;
  const sayfa = async ad => (await sayfalar()).find(item => item.name === ad).key;
  const gec = async ad => must(`${ad} sayfası`, api.post(`${W}/sessions/select`, { key: await sayfa(ad) }));
  const gorev = async (title, caseKey, ek = {}) => (await must(title, api.post(`${W}/tasks`, { title, caseKey, assigneeId: ben, priority: "normal", ...ek }))).id;
  const yer = async id => (await must("görevler", api.get(`${W}/tasks?status=open`))).find(item => item.id === id).place;
  const gecmis = async key => (await must("geçmiş", api.get(`${W}/cases/${encodeURIComponent(key)}/activity`))).items.filter(item => item.type === "task").map(item => item.title);
  let nil;
  let mehmet;
  let ilk;
  before(async () => {
    side = await boot();
    api = side.api;
    ben = (await must("ben", api.get("/api/auth/me"))).id;
    await yukle("Dosyalar", [tablo("Açık İşler", ["2026/12", "Nil Er"], ["2026/40", "Lale Uz"]), tablo("Arşiv", ["2026/40", "Can Ak"], ["2026/41", "Ece Koç"])], "replace");
    ilk = (await sayfalar()).find(item => item.current).key;
    nil = await gorev("Nil'in görevi", "2026/12", { caseTab: "Açık İşler" });
    await yukle("Rehber", [tablo("Rehber", ["2026/12", "Mehmet Başka"])], "session");
    mehmet = await gorev("Mehmet'in görevi", "2026/12", { caseTab: "Rehber" });
  });
  after(() => side.server.close());

  it("görev kendi sayfasını ve sekmesini söyler; hangi sayfa açık olursa olsun aynı", async () => {
    const rehber = await sayfa("Rehber");
    for (const key of [rehber, ilk]) {
      await must("sayfa", api.post(`${W}/sessions/select`, { key }));
      assert.deepEqual([await yer(nil), await yer(mehmet)], [{ session: ilk, tab: "Açık İşler" }, { session: rehber, tab: "Rehber" }]);
    }
  });

  it("kart geçmişinde yalnız o sayfadaki kişinin görevi; sayfası yazılmamış eski görev iki sayfada da durur", async () => {
    const eski = await gorev("Eski görev", "2026/12");
    side.db.prepare("UPDATE tasks SET case_source = '', case_tab = '' WHERE id = ?").run(eski);
    await must("ilk sayfa", api.post(`${W}/sessions/select`, { key: ilk }));
    assert.deepEqual((await gecmis("2026/12")).sort(), ["Eski görev", "Nil'in görevi"]);
    await gec("Rehber");
    assert.deepEqual((await gecmis("2026/12")).sort(), ["Eski görev", "Mehmet'in görevi"]);
    assert.equal(await yer(eski), undefined);
  });

  it("sekmenin adı değişince görünen ad gelir; kayıt başka sekmeye taşınınca tek satırdaysa orası, iki satırdaysa bilinmez; silinince bilinmez", async () => {
    await must("ilk sayfa", api.post(`${W}/sessions/select`, { key: ilk }));
    const lale = await gorev("Lale'nin görevi", "2026/40", { caseTab: "Açık İşler" });
    const sekmesiz = await gorev("Sekmesiz", "2026/40");
    const tasinan = await gorev("Taşınan", "2026/41", { caseTab: "Açık İşler" });
    assert.deepEqual([(await yer(lale)).tab, (await yer(sekmesiz)).missing, (await yer(tasinan)).tab], ["Açık İşler", true, "Arşiv"]);
    await must("sekme adı", api.post(`${W}/tabs/rename`, { tab: "Açık İşler", name: "Süren İşler" }));
    assert.equal((await yer(lale)).tab, "Süren İşler");
    const yeni = await gorev("Yeni adla", "2026/12", { caseTab: "Süren İşler" });
    assert.equal(side.db.prepare("SELECT case_tab AS tab FROM tasks WHERE id = ?").get(yeni).tab, "Açık İşler", "asıl ad saklanır");
    side.db.prepare("INSERT INTO deleted_records (id, source_name, case_key, deleted_by, deleted_at) VALUES ('d-257', ?, '2026/41', 'test', '2026-01-01')").run(ilk);
    assert.deepEqual(await yer(tasinan), { session: ilk, missing: true });
  });

  it("bir sayfada kaydın anahtarı değişince yalnız o sayfanın (ve sayfası yazılmamış eski) görevi taşınır", async () => {
    const { store } = side;
    const oku = () => store.all("SELECT title, case_key AS key FROM tasks WHERE title IN ('Nil''in görevi', 'Mehmet''in görevi', 'Eski görev') ORDER BY title").map(row => row.key);
    const bag = createBondStore({ store, datasetKey: await sayfa("Rehber"), setting: name => name });
    assert.equal(bag.counts(["2026/12"]).get("2026/12").task, 2, "başka sayfanın görevi sayılmaz");
    bag.move([{ from: "2026/12", to: "2026/77" }]);
    assert.deepEqual(oku(), ["2026/77", "2026/77", "2026/12"]);
    bag.move([{ from: "2026/77", to: "2026/12" }]);
  });

  it("silinen sayfanın görevi başka sayfadaki aynı numaraya bağlanmaz: sayfası silinmiş der", async () => {
    const rehber = await sayfa("Rehber");
    await must("Rehber silinir", api.post(`${W}/sessions/delete`, { key: rehber, confirm: true }));
    assert.deepEqual(await yer(mehmet), { session: rehber, deleted: true });
    assert.equal((await gecmis("2026/12")).includes("Mehmet'in görevi"), false);
    assert.deepEqual(await yer(nil), { session: ilk, tab: "Süren İşler" });
  });
});
