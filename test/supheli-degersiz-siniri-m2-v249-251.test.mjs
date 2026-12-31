// 2.5.1 M2 — ders 53 (b): yeni Değersiz sınırı ↔ v2.4.9'un GERÇEK kodu, sınıf sınıf (KALICI). Eski sürümün sonuçları test/fixtures/m2-degersiz-v249/v249.json (üretici aynı klasörde
// uret.mjs.txt: v2.4.9 kopyasında aynı senaryo dosyasını — test/fixtures/m2-degersiz-senaryo.mjs — programın API'siyle koşar). v2.4.9 ile AYNI olması gerekenler (tam tutar, kısmi zincir,
// sonradan bağsız → 2.000, aynı günün altı yazım sırası, bağlı tahsilatın Değersiz'den sonra silinmesi / değişmesi, geri yükleme, iki kayıt) birebir; karar numarasıyla açıklanmış
// BEKLENEN FARKLAR aşağıda — listede olmayan her fark bu testi kırar, listede olup artık farklı olmayan da (liste güncel tutulur).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { M2_NOW, runM2Classes } from "./fixtures/m2-degersiz-senaryo.mjs";

const V249 = JSON.parse(readFileSync(new URL("./fixtures/m2-degersiz-v249/v249.json", import.meta.url), "utf8"));
// Beklenen farklar: anahtar (adım kimliği | "bakiye:<cari>" | "kayit:<kayıt>") → karar.
// 2.5.8 S-258-59 = A: aynı gün şüpheliye almadan ÖNCE yazılmış bağlı tahsilat kayıttan düşmez — v2.4.9 gibi. Önceden bu yüzden farklı olan A6, A7, A10, A20, A21, A25 ve A26 artık birebir aynı.
const S_M2_1 = "S-M2-1 = B (sonraki tarihle yazılan Değersiz önceki günlerin bağlı payı düşülmüş kalan kadar)";
const S270 = "S270 = A (ii) (Değersiz yazımı cariyi eksi bakiyeye düşürmez) + 2.5.0 S25 (c) / S181 (bağlı tahsilatın 120 payı aşarsa ret — v2.4.9'da kurulum tahsilatı reddediliyordu)";
// 2.5.8: şüpheliye almadan ÖNCE yazılmış aynı günkü bağsız 50 şüpheliden düşmez → 2.950'den sonra kalan 50 de Değersiz yazılır (3.000; bakiye 423,55 − 50 = 373,55). N'nin S'den önce geldiği üç sıra: A12, A15, A16; A19'da kalan 2.850 yerine 2.900.
const S258_11 = "S-258-11 = A (aynı gün önce ödenen faturasız para şüpheliden düşmez; v2.4.9'da düşüyordu)";
const EXPECTED_DIFF = {
  a28d1: S_M2_1, "bakiye:A28": S_M2_1, "kayit:A28-S": S_M2_1,
  "t:A5-T": S270, a5d1: S270, a5d3: S270, "bakiye:A5": S270, "kayit:A5-S": S270,
  "kayit:A19-S": S258_11,
  ...Object.fromEntries(["A12", "A15", "A16"].flatMap(ad => [[`${ad.toLowerCase()}d2`, S258_11], [`bakiye:${ad}`, S258_11], [`kayit:${ad}-S`, S258_11]])),
};

describe("M2 — Değersiz sınırı ↔ v2.4.9'un gerçek kodu (sınıf sınıf; ders 53 (b))", () => {
  let server;
  let now;
  before(async () => {
    server = await startTestServer({ now: M2_NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    now = await runM2Classes(await loginAdmin(server));
  });
  after(() => server.close());

  it("üreticinin sürümü ve saati", () => {
    assert.equal(V249.kod, "v2.4.9");
    assert.equal(V249.now, M2_NOW);
    assert.equal(V249.mutabakat, true);
  });
  it("aynı olması gerekenler birebir, farklar yalnız beklenen farklar listesinde (karar numarasıyla)", () => {
    const actual = new Map();
    for (const [id, item] of Object.entries(now.steps)) actual.set(id, JSON.stringify([item.status, item.code]));
    for (const [name, value] of Object.entries(now.balances)) actual.set(`bakiye:${name}`, JSON.stringify(value));
    for (const [name, value] of Object.entries(now.records)) actual.set(`kayit:${name}`, JSON.stringify(value));
    const old = new Map();
    for (const [id, item] of Object.entries(V249.steps)) old.set(id, JSON.stringify(item));
    for (const [name, value] of Object.entries(V249.balances)) old.set(`bakiye:${name}`, JSON.stringify(value));
    for (const [name, value] of Object.entries(V249.records)) old.set(`kayit:${name}`, JSON.stringify(value));
    const unexpected = [];
    const stale = [];
    const keys = new Set([...actual.keys(), ...old.keys()]);
    for (const key of keys) {
      const same = actual.get(key) === old.get(key);
      if (!same && !EXPECTED_DIFF[key]) unexpected.push(`${key}: yeni ${actual.get(key)} · v2.4.9 ${old.get(key)}`);
      if (same && EXPECTED_DIFF[key]) stale.push(`${key}: artık farklı değil (${EXPECTED_DIFF[key]})`);
    }
    assert.deepEqual(unexpected, [], "açıklanmamış fark (karar numarası yok) birleşmez");
    assert.deepEqual(stale, [], "beklenen fark listesi güncel değil");
  });
  it("v2.4.9 ile AYNI sınıflar: tam tutar (A1), kısmi zincir (A2, A3), bağlı = şüpheli (A4), sonradan bağsız → 2.000 (A9), şüpheliye alma bağsız ödemeden önceyken yazım sırası (A11, A13, A14, A17, A18), m.10, m.11", () => {
    for (const id of ["a1d2", "a2d2", "a3d3", "a4d1", "a9d1", "a9d3", "a11d1", "a11d2", "a13d2", "a14d2", "a17d2", "a18d2", "m10ex", "m11by", "m11bd3"]) assert.deepEqual([now.steps[id].status, now.steps[id].code], V249.steps[id], id);
    for (const name of ["A1", "A2", "A3", "A4", "A9", "A11", "A13", "A14", "A17", "A18", "M10E", "M11B", "M11C"]) assert.equal(now.balances[name], V249.balances[name], name);
  });
});
