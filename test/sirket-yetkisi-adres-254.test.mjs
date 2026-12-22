// 2.5.4 — şirket yetkisi: yalnız ikinci şirkete (002) yetkili kullanıcı, adres nasıl yazılırsa yazılsın birinci şirketin (001) verisini okuyamaz, 001'e
// yazamaz. İstek dağıtıcısı yolu, isteği işleyen katmanla aynı yöntemle okur (server/app.mjs dispatchApp). Birleşik Rapor Finans Raporları yetkisi ister.
import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import { createUser, loginAdmin, startTestServer } from "./helpers.mjs";

const ACCOUNTS = "/api/workspace/accounts";
// fetch adresi kendisi düzeltir; bu yüzden yol sunucuya olduğu gibi gönderilir.
function raw(port, method, path, { cookie, body } = {}) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const headers = { ...(cookie ? { cookie } : {}), ...(data ? { "content-type": "application/json", "content-length": data.length } : {}) };
    const request = http.request({ host: "127.0.0.1", port, method, path, headers, agent: false }, response => {
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode, text: Buffer.concat(chunks).toString("utf8") }));
    });
    request.on("error", reject);
    if (data) request.write(data);
    request.end();
  });
}
// Aynı uca götüren yazılışlar (ilk eleman olağan yol).
const spellings = path => [
  path,
  `//x${path}`,
  `/x/..${path}`,
  `/x/%2e%2e${path}`,
  `/.${path}`,
  `http://x${path}`,
  path.replace("/api/", "/api/auth/../"),
  path.replace("/api/", "/api/health/%2e%2e/"),
  path.replace("/api/", "/api/companies/x/../../"),
];

describe("2.5.4 — şirket yetkisi adresin yazılışından bağımsızdır", () => {
  let server;
  let admin;
  let port;
  let first;
  let second;
  let cookie;
  before(async () => {
    server = await startTestServer();
    port = Number(new URL(server.base).port);
    admin = await loginAdmin(server);
    assert.equal((await admin.post("/api/companies", { name: "İkinci" })).status, 200);
    const list = (await admin.get("/api/companies")).data.data.companies;
    [first, second] = ["001", "002"].map(code => list.find(item => item.code === code).id);
    for (const [company, name, amount] of [[first, "BİRİNCİNİN CARİSİ", 13_579], [second, "İKİNCİNİN CARİSİ", 24_680]]) {
      assert.equal((await admin.post(`${ACCOUNTS}?hofCompany=${company}`, { name, type: "customer" })).status, 200);
      assert.equal((await admin.post(`/api/workspace/cash?hofCompany=${company}`, { kind: "in", amount, date: new Date().toLocaleDateString("sv-SE"), description: name })).status, 200);
    }
    const user = await createUser(server, admin, { username: "yalniz-ikinci", role: "muhasebe" });
    const users = (await admin.get("/api/admin/users")).data.data;
    const id = (users.users || users).find(item => item.username === "yalniz-ikinci").id;
    assert.equal((await admin.put(`/api/companies/access/${id}`, { companies: [second] })).status, 200);
    cookie = user.cookie;
  });
  after(() => server.close());

  it("okuma: hiçbir yazılışta 001'in carisi ya da kasası görünmez; kullanıcı kendi şirketini (002) görür", async () => {
    for (const [path, own, other] of [[ACCOUNTS, "İKİNCİNİN CARİSİ", "BİRİNCİNİN CARİSİ"], ["/api/workspace/cash", "24680", "13579"]]) {
      for (const address of spellings(path)) {
        const answer = await raw(port, "GET", address, { cookie });
        assert.ok(!answer.text.includes(other), `${address}: 001'in verisi göründü (${answer.status})`);
        assert.equal(answer.status, 200, `${address}: ${answer.text.slice(0, 160)}`);
        assert.ok(answer.text.includes(own), `${address}: kullanıcının kendi şirketi gelmedi`);
      }
    }
  });

  it("001 açıkça istenirse her yazılışta 403; yönetici aynı yazılışlarla 001'i görür", async () => {
    const boss = admin.cookie;
    for (const address of spellings(ACCOUNTS)) {
      const denied = await raw(port, "GET", `${address}?hofCompany=${first}`, { cookie });
      assert.equal(denied.status, 403, `${address}: ${denied.text.slice(0, 160)}`);
      assert.ok(!denied.text.includes("BİRİNCİNİN CARİSİ"), address);
      const allowed = await raw(port, "GET", `${address}?hofCompany=${first}`, { cookie: boss });
      assert.ok(allowed.status === 200 && allowed.text.includes("BİRİNCİNİN CARİSİ"), `yönetici ${address}: ${allowed.status}`);
    }
  });

  it("yazma: hiçbir yazılışta 001'e kayıt girmez", async () => {
    const names = async company => (await admin.get(`${ACCOUNTS}?hofCompany=${company}`)).data.data.accounts.map(item => item.name);
    let index = 0;
    for (const address of spellings(ACCOUNTS)) {
      const name = `YENİ CARİ ${(index += 1)}`;
      const answer = await raw(port, "POST", address, { cookie, body: { name, type: "customer" } });
      assert.ok(!(await names(first)).includes(name), `${address}: kayıt 001'e girdi (${answer.status})`);
      assert.equal((await names(second)).includes(name), answer.status === 200, `${address}: yanıt ${answer.status}`);
      const forced = await raw(port, "POST", `${address}?hofCompany=${first}`, { cookie, body: { name: `${name} B`, type: "customer" } });
      assert.equal(forced.status, 403, `${address}: ${forced.text.slice(0, 160)}`);
    }
    assert.deepEqual(await names(first), ["BİRİNCİNİN CARİSİ"]);
  });

  it("oturumsuz istek her yazılışta 401; okunamayan adres 400", async () => {
    for (const address of spellings(ACCOUNTS)) assert.equal((await raw(port, "GET", address)).status, 401, address);
    assert.equal((await raw(port, "GET", "//", { cookie })).status, 400);
  });

  it("Birleşik Rapor (ekran, PDF, Excel) Finans Raporları yetkisi ister: Yönetici ve Muhasebe görür; Avukat, Personel ve yetkisiz rol 403", async () => {
    const role = (await admin.post("/api/admin/roles", { name: "Yetkisiz", permissions: [] })).data.data;
    const reports = ["/api/companies/report", "/api/companies/report.pdf", "/api/companies/report.xlsx"];
    for (const [username, roleId] of [["rapor-avukat", "avukat"], ["rapor-personel", "personel"], ["rapor-yetkisiz", role.role?.id || role.id]]) {
      const user = await createUser(server, admin, { username, role: roleId });
      for (const report of reports) assert.equal((await user.raw("GET", report)).status, 403, `${username} ${report}`);
    }
    for (const report of reports) assert.equal((await admin.raw("GET", report)).status, 200, `yönetici ${report}`);
    // Muhasebe yalnız görebildiği şirketin satırını alır.
    const own = JSON.parse((await raw(port, "GET", "/api/companies/report", { cookie })).text).data;
    assert.deepEqual(own.rows.map(row => row.code), ["002"]);
    assert.equal((await raw(port, "GET", `/api/companies/report?ids=${first}`, { cookie })).status, 400);
  });
});
