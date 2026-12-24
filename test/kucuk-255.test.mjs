// 2.5.5 kucuk-e (docs/devir/2.5.5-DEVAM/kucuk-e-girdi.md §5): sunucu ve okuyucu hücreleri. Ekran hücreleri test/e2e/senaryo-kucuk-255.mjs'te.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { ADMIN_PASSWORD, loginAdmin, startTestServer } from "./helpers.mjs";

const NOW = "2026-12-24T09:00:00Z";
const PAROLA = "Kucuk-Paket-2026!";
const govde = yanit => (yanit.data && typeof yanit.data === "object" && "ok" in yanit.data && yanit.data.ok ? yanit.data.data : yanit.data);
const must = async (ad, istek) => {
  const yanit = await istek;
  assert.equal(yanit.status, 200, `${ad}: ${yanit.status} ${JSON.stringify(yanit.data)}`);
  return govde(yanit);
};
async function kisi(server, admin, username, name, role = "personel", grants = { add: [], remove: [] }) {
  const user = await must(`${name} açılır`, admin.post("/api/admin/users", { username, name, role, password: PAROLA, mustChangePassword: false, grants }));
  const client = server.client();
  assert.equal((await client.login(username, PAROLA)).status, 200, `${name} girer`);
  const me = await must(`${name} oturumu`, client.get("/api/auth/me"));
  return { client, id: me.id, user };
}

describe("E12: yetkili olduğu tek şirket silinen kullanıcı başka şirkete düşmez", () => {
  let server;
  let admin;
  let ikinci;
  let tek; // yalnız 002
  let cift; // 001 + 002
  let kayitsiz; // yetki kaydı yok
  let bos; // bütün kutuları elle boşaltılmış
  const cariler = async client => (await client.get("/api/workspace/accounts")).data;
  const grants = { add: ["accounts.view", "accounts.manage"], remove: [] };
  const yeniSirket = async ad => (await must(`${ad} açılır`, admin.post("/api/companies", { name: ad }))).company;
  const sirketSil = async company => must("şirket silinir", admin.raw("DELETE", `/api/companies/${company.id}`, { body: JSON.stringify({ confirm: company.code, password: ADMIN_PASSWORD }), headers: { "content-type": "application/json" } }));
  const yetki = (person, companies) => must("şirket yetkisi", admin.put(`/api/companies/access/${person.id}`, { companies }));

  before(async () => {
    server = await startTestServer({ now: NOW });
    admin = await loginAdmin(server);
    for (const name of ["Birinci Bir", "Birinci İki"]) await must(name, admin.post("/api/workspace/accounts", { name, type: "customer" }));
    ikinci = await yeniSirket("İkinci Ofis");
    tek = await kisi(server, admin, "tek002", "Tek İki", "personel", grants);
    cift = await kisi(server, admin, "cift", "Çift Yetkili", "personel", grants);
    kayitsiz = await kisi(server, admin, "kayitsiz", "Kayıtsız Kişi", "personel", grants);
    bos = await kisi(server, admin, "bos", "Boş Kutulu", "personel", grants);
    await yetki(tek, [ikinci.id]);
    await yetki(cift, ["sirket-001", ikinci.id]);
    await yetki(bos, []);
    assert.equal((await must("Tek İki 002'de", tek.client.get("/api/workspace/accounts"))).accounts.length, 0);
    await must("Çift 002'yi seçer", cift.client.post("/api/companies/select", { id: ikinci.id }));
    await sirketSil(ikinci);
  });
  after(() => server.close());

  test("E12-1…3 şirketi silinen kullanıcı 001'in carilerini görmez, 001'e cari yazamaz", async () => {
    const liste = await tek.client.get("/api/workspace/accounts");
    assert.equal(liste.status, 403, `cari listesi: ${liste.status} ${JSON.stringify(liste.data).slice(0, 200)}`);
    assert.deepEqual([liste.data.code, liste.data.error], ["company-none", "Yetkili olduğunuz şirket yok; yöneticinize başvurun."]);
    const yaz = await tek.client.post("/api/workspace/accounts", { name: "Sızan Cari", type: "customer" });
    assert.deepEqual([yaz.status, yaz.data.code], [403, "company-none"]);
    const adlar = (await must("001'in carileri", admin.get("/api/workspace/accounts?hofCompany=sirket-001"))).accounts.map(item => item.name).sort();
    assert.deepEqual(adlar, ["Birinci Bir", "Birinci İki"]);
  });

  test("E12-4 oturum bilgisi 200, şirketi boş; yetki tablosunda kutusu boş; mobil özet boş; canlı bağlantı 403", async () => {
    const me = await must("oturum", tek.client.get("/api/auth/me"));
    assert.deepEqual([me.company, me.companies], [null, []]);
    const tablo = await must("yetki tablosu", admin.get("/api/companies/access"));
    assert.deepEqual(tablo.users.find(user => user.id === tek.id).companies, []);
    const mobil = await must("mobil oturum", tek.client.get("/api/mobil/session"));
    assert.deepEqual([mobil.company, mobil.companies], ["", []]);
    const mobilCari = await tek.client.get("/api/mobil/accounts?limit=50&company=");
    assert.deepEqual([mobilCari.status, mobilCari.data.code], [403, "company-none"]);
    const canli = await tek.client.get("/api/events");
    assert.deepEqual([canli.status, canli.data.code], [403, "company-none"]);
  });

  test("E12 şirket kodlu istek bugünkü yanıtını alır: 001 → 403 company-forbidden, silinmiş 002 → 409 company-missing", async () => {
    const bir = await tek.client.get("/api/workspace/accounts?hofCompany=sirket-001");
    assert.deepEqual([bir.status, bir.data.code], [403, "company-forbidden"]);
    const iki = await tek.client.get(`/api/workspace/accounts?hofCompany=${encodeURIComponent(ikinci.id)}`);
    assert.deepEqual([iki.status, iki.data.code], [409, "company-missing"]);
  });

  test("E12-8 değişmeyenler: 001 + 002'ye yetkili, yetki kaydı olmayan, kutuları elle boşaltılan ve yönetici 001'i görür", async () => {
    for (const [ad, client] of [["çift", cift.client], ["kayıtsız", kayitsiz.client], ["boş", bos.client], ["yönetici", admin]]) {
      const liste = await client.get("/api/workspace/accounts");
      assert.equal(liste.status, 200, `${ad}: ${liste.status}`);
      assert.equal(govde(liste).accounts.length, 2, ad);
      assert.equal((await must(ad, client.get("/api/auth/me"))).company.code, "001", ad);
    }
    assert.equal((await cariler(server.client())).ok, false, "oturumsuz istek 401 kalır");
    assert.equal((await server.client().get("/api/workspace/accounts")).status, 401);
  });

  test("E12-6, 7 yeni 002 açılınca kendiliğinden yetki gelmez; 001 işaretlenince 200", async () => {
    const yeni = await yeniSirket("Yeni İkinci");
    assert.equal(yeni.code, "002");
    assert.equal((await tek.client.get("/api/workspace/accounts")).status, 403);
    await yetki(tek, ["sirket-001"]);
    assert.equal((await must("artık 001", tek.client.get("/api/workspace/accounts"))).accounts.length, 2);
    assert.equal((await must("oturum", tek.client.get("/api/auth/me"))).company.code, "001");
  });
});
