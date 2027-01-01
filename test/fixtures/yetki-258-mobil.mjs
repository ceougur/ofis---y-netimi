// Yerel kapıcıya bağlı ofis ve eşli telefon: ofis kapalıyken açılan son özet (kurulum test/mobil-ozet-247 ile aynı). (Bu dosya test değildir.)
import assert from "node:assert/strict";
import { createClock } from "../../server/lib/clock.mjs";
import { apiOf } from "../banka-210-ortak.mjs";
import { loginAdmin, startTestServer } from "../helpers.mjs";
import { lisansAnahtari } from "../kapi-ortak.mjs";
import { startKapi } from "../kapi-yerel.mjs";
import { createPhone } from "../mobil-uzak-ortak.mjs";

const MACHINE = "0123456789abcdef0123456789abcdef";

export async function mobilOfis(time = "2026-11-10T10:00:00+03:00") {
  const clock = createClock({ time, fixed: true });
  const lisans = lisansAnahtari();
  const belirtec = async () => ({ status: 200, json: async () => ({ ok: true, token: lisans.belirtec({ at: clock.ms(), machine: MACHINE, licenseId: "LIS-YETKI-258" }) }) });
  const kapi = await startKapi({ now: () => clock.ms(), trustedKeys: lisans.trusted, lisansFetch: belirtec });
  const server = await startTestServer({
    now: clock, remoteNow: clock, mobileKapiUrl: kapi.base,
    license: { enforce: true, trustedKeys: lisans.trusted, services: ["https://lisans.yetki.test/api/lisans"], fetchImpl: belirtec, machineId: MACHINE, now: () => clock.ms(), firstCheckDelayMs: 3_600_000, autoTrial: false },
  });
  await server.app.license.activateKey("DO-ABCDE-FGHJK-MNPQR-STVWX");
  const sync = server.app.mobileSync;
  const ofis = await sync.ofis();
  await sync.kayitGonder();
  const remote = await server.app.listenRemote(0, "127.0.0.1");
  kapi.tunel(ofis.id, `http://127.0.0.1:${remote.port}`);
  const api = apiOf(await loginAdmin(server));
  return {
    server, api, sync, db: server.app.db,
    saat: yeni => clock.set(yeni),
    async esle(username, password) {
      const id = (await api.get("/api/admin/users")).data.find(user => user.username === username).id;
      assert.equal((await api.put(`/api/admin/mobile/access/${id}`, { remote: true })).status, 200);
      await sync.idle();
      const code = await api.post("/api/admin/mobile/codes", { userId: id });
      const phone = createPhone(kapi.base, { host: kapi.ofisHost(ofis.id) });
      assert.equal((await phone.pair(code.data.code)).status, 200);
      await sync.idle();
      assert.equal((await phone.login(username, password)).status, 200);
      return phone;
    },
    ozet: phone => phone.readSummary({ now: clock.ms() }),
    close: async () => { await server.close().catch(() => {}); await kapi.close(); },
  };
}
