// 2.5.4 `ekran` (S-OM-BILGI = A): firma bilgisi ilk açılışta da sorulur — sunucu tarafı (iş emri hücre 23 ve 24).
// Soru yalnız denemede, yalnız yöneticiye, bilgi verilmemişken ve deneme bitmemişken; 3 gün susma tarayıcıdadır (senaryo-ekran-254).
import { processClock } from "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { createReferenceLicenseService } from "../tools/lib/license-service.mjs";
import { createUser, loginAdmin, startTestServer } from "./helpers.mjs";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const keys = generateKeyPairSync("ed25519");
const TRUSTED = { "ekran-254": keys.publicKey.export({ format: "der", type: "spki" }).toString("base64") };
const T0 = processClock.now() + HOUR;
const clock = { now: T0 };

describe("firma bilgisi ilk açılışta da sorulur (2.5.4)", () => {
  let service;
  const servers = [];
  /** geri: bilgisayarın saati lisans servisinden kaç ms geride. */
  const start = async (machineId, { trial = true, geri = 0 } = {}) => {
    clock.now = T0;
    const server = await startTestServer({ license: { enforce: true, trustedKeys: TRUSTED, services: ["https://lisans.test/api/lisans"], fetchImpl: service.fetch, machineId, now: () => clock.now - geri, firstCheckDelayMs: HOUR } });
    servers.push(server);
    const admin = await loginAdmin(server);
    if (trial) assert.equal((await admin.post("/api/license/trial", {})).status, 200);
    const state = async (client = admin) => {
      const answer = await client.get("/api/license");
      assert.equal(answer.status, 200, JSON.stringify(answer.data));
      return answer.data.data;
    };
    return { server, admin, state };
  };
  before(() => {
    service = createReferenceLicenseService({ privateKeyPem: keys.privateKey.export({ format: "pem", type: "pkcs8" }), keyId: "ekran-254", now: () => clock.now });
  });
  after(async () => {
    for (const server of servers) await server.close().catch(() => {});
  });

  it("hücre 23: deneme başlar başlamaz yöneticiye sorulur; bilgi verilmedikçe deneme boyunca sorulmaya devam eder", async () => {
    const { admin, state } = await start("a0a1a2a3a4a5a6a7a8a9aaabacadaeaf", { trial: false });
    assert.equal((await state()).askContact, false, "deneme başlamadan sorulmaz");
    assert.equal((await admin.post("/api/license/trial", {})).status, 200);
    let now = await state();
    assert.deepEqual([now.state, now.askContact], ["trial", true], "denemenin ilk anı");
    for (const [passed, why] of [[HOUR, "ilk günün devamı"], [DAY + HOUR, "2. gün"], [2 * DAY + 23 * HOUR, "2 gün 23 saat"], [3 * DAY + HOUR, "3 gün 1 saat"], [29 * DAY, "son gün"]]) {
      clock.now = T0 + passed;
      // Gerçek program 12 saatte bir servisle doğrular (7 gün internetsiz kalınca deneme durur); zaman atladığı için burada elle.
      assert.equal((await admin.post("/api/license/check")).status, 200);
      now = await state();
      assert.deepEqual([now.state, now.askContact], ["trial", true], why);
    }
  });

  it("bilgisayarın saati lisans servisinden geriyse de ilk açılışta sorulur (2 sn, 30 sn, 5 dk, 1 saat)", async () => {
    for (const [index, geri] of [2_000, 30_000, 300_000, HOUR].entries()) {
      const { state } = await start(`e${index}e1e2e3e4e5e6e7e8e9eaebecedeeef`, { geri });
      const now = await state();
      assert.deepEqual([now.state, now.askContact], ["trial", true], `${geri / 1000} sn geri`);
    }
  });

  it("hücre 24: bilgi verilince, personele, deneme bitince ve lisanslıda sorulmaz", async () => {
    const given = await start("b0b1b2b3b4b5b6b7b8b9babbbcbdbebf");
    const staff = await createUser(given.server, given.admin, { username: "personel254", role: "personel" });
    assert.equal((await given.state(staff)).askContact, undefined, "personele sorulmaz");
    assert.equal((await given.admin.post("/api/license/contact", { companyName: "Örnek Ltd.", phone: "0555 000 00 00" })).status, 200);
    const after = await given.state();
    assert.deepEqual([after.state, after.contactGiven, after.askContact], ["trial", true, false], "bilgi verildi");

    const over = await start("c0c1c2c3c4c5c6c7c8c9cacbcccdcecf");
    assert.equal((await over.state()).askContact, true, "ön koşul: deneme sürerken sorulur");
    clock.now = T0 + 31 * DAY;
    const ended = await over.state();
    assert.deepEqual([ended.state, ended.askContact], ["expired", false], "deneme bitti");

    const licensed = await start("d0d1d2d3d4d5d6d7d8d9dadbdcdddedf");
    assert.equal((await licensed.state()).askContact, true, "ön koşul: deneme sürerken sorulur");
    const { key } = service.admin.createLicense({ customer: "Örnek Ltd.", expiresAt: null });
    const activated = await licensed.admin.post("/api/license/activate", { key });
    assert.equal(activated.status, 200, JSON.stringify(activated.data));
    const owner = await licensed.state();
    assert.deepEqual([owner.state, owner.askContact], ["licensed", false], "lisanslı");
  });
});
