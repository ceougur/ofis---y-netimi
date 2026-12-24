// 2.5.5 kucuk-e (docs/devir/2.5.5-DEVAM/kucuk-e-girdi.md §5): sunucu ve okuyucu hücreleri. Ekran hücreleri test/e2e/senaryo-kucuk-255.mjs'te.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { kartNumaralari, kutuNumarasi, pencereNumaralari, sunucuNumarasi } from "./fixtures/numara-okuyucular.mjs";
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

describe("E1: görev listesinde 500 sınırı kişinin kendi görevlerini gizlemez", () => {
  let server;
  let admin;
  let derya;
  let mehmet;
  const acil = [];
  const gorev = (client, title, assigneeId, extra = {}) => must(title, client.post("/api/workspace/tasks", { title, assigneeId, priority: "normal", ...extra }));
  const liste = async (client, sorgu) => must(sorgu, client.get(`/api/workspace/tasks?${sorgu}`));
  const adlar = rows => rows.map(row => row.title);

  before(async () => {
    server = await startTestServer({ now: NOW });
    admin = await loginAdmin(server);
    derya = await kisi(server, admin, "derya", "Derya Dal", "personel", { add: ["tasks.create", "tasks.complete"], remove: [] });
    mehmet = await kisi(server, admin, "mehmet", "Mehmet Er");
    // Derya'nın verdiği 2 (biri kendine), ona atanan 3.
    await gorev(derya.client, "Verdiğim 1", mehmet.id);
    await gorev(derya.client, "Verdiğim ve Benim", derya.id);
    await gorev(admin, "Benim 1", derya.id);
    await gorev(admin, "Benim 2", derya.id);
    const biten = await gorev(admin, "Tamamladığım", derya.id);
    await must("tamamlanır", derya.client.post(`/api/workspace/tasks/${biten.id}/complete`));
    for (let i = 0; i < 501; i += 1) acil.push((await gorev(admin, `Acil ${i}`, mehmet.id, { priority: "urgent", dueDate: "2026-12-24" })).id);
  });
  after(() => server.close());

  test("E1-1…3 Verdiğim 2, Açık Görevlerim 3 (biri ikisinde de); mine ile given birlikte gelirse mine geçer", async () => {
    assert.deepEqual(adlar(await liste(derya.client, "status=open&given=1")).sort(), ["Verdiğim 1", "Verdiğim ve Benim"]);
    assert.deepEqual(adlar(await liste(derya.client, "status=open&mine=1")).sort(), ["Benim 1", "Benim 2", "Verdiğim ve Benim"]);
    assert.equal((await liste(derya.client, "status=open&mine=1&given=1")).length, 3);
    assert.equal((await liste(derya.client, "status=open")).length, 4, "yetkisi olmayan: verdiği ya da ona atanan");
    assert.equal((await liste(admin, "status=open&given=1")).length, 500, "kişisel liste de en çok 500 satır");
  });

  test("E1-5 yönetici, Tüm Açık Görevler: 500 satır, hepsi acil; satır alanları aynı", async () => {
    const rows = await liste(admin, "status=open");
    assert.equal(rows.length, 500);
    assert.ok(rows.every(row => row.priority === "urgent"));
    assert.deepEqual(Object.keys(rows[0]).sort(), ["actorId", "actorName", "assignee", "assigneeId", "caseKey", "completedAt", "completedByName", "createdAt", "dueDate", "id", "priority", "status", "title"]);
  });

  test("E1-4 501 acil görev tamamlanınca Tamamladıklarım'da kendi 1 görevi", async () => {
    for (const id of acil) await must("acil tamamlanır", admin.post(`/api/workspace/tasks/${id}/complete`));
    assert.deepEqual(adlar(await liste(derya.client, "status=completed")), ["Tamamladığım"]);
    assert.equal((await liste(admin, "status=completed")).length, 500);
  });
});

describe("E2: sütun ekleme, silme ve geri alma açık ekranların tablosunu yeniler", () => {
  let server;
  let admin;
  const olaylar = [];
  before(async () => {
    server = await startTestServer({ now: NOW });
    admin = await loginAdmin(server);
    const staged = await must("yükleme", admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "t.xlsx", sheets: [{ name: "Aktif", matrix: [["Dosya No", "Müvekkil"], ["2026/12", "Nil Er"]] }] }));
    await must("yükleme onayı", admin.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace", confirm: true }));
    server.app.events.tap((event, detail) => event === "workspace.changed" && olaylar.push(detail));
  });
  after(() => server.close());
  const olay = async (ad, istek) => {
    olaylar.length = 0;
    await must(ad, istek);
    return olaylar.filter(item => ["records", "source"].includes(item.kind)).map(item => [item.kind, item.column ?? "", Boolean(item.datasetKey)]);
  };

  test("E2-1…4 dört yolun olayı 'records' (tabloyu yenileyen tür); sekme uçları 'source' kalır", async () => {
    assert.deepEqual(await olay("ekle", admin.post("/api/workspace/columns/add", { tab: "Aktif", after: "Müvekkil", name: "Not 2" })), [["records", "Not 2", true]]);
    assert.deepEqual(await olay("sil", admin.post("/api/workspace/columns/hide", { tab: "Aktif", column: "Not 2" })), [["records", "Not 2", true]]);
    assert.deepEqual(await olay("geri al", admin.post("/api/workspace/columns/unhide", { tab: "Aktif", column: "Not 2" })), [["records", "Not 2", true]]);
    await must("yeniden sil", admin.post("/api/workspace/columns/hide", { tab: "Aktif", column: "Not 2" }));
    const cop = await must("silinenler", admin.get("/api/admin/trash"));
    const sutun = cop.find(item => item.kind === "column" && item.title === "Not 2");
    assert.ok(sutun, JSON.stringify(cop).slice(0, 300));
    assert.deepEqual(await olay("Silinenler'den geri", admin.post("/api/admin/trash/restore", { id: sutun.id })), [["records", "", true]]);
    assert.deepEqual((await olay("sekme adı", admin.post("/api/workspace/tabs/rename", { tab: "Aktif", name: "Aktif Dosyalar" }))).map(item => item[0]), ["source"]);
  });
});

describe("E5: ülke kodundan sonraki '(0)' numaraya girmez", () => {
  // [yazı, beklenen, kartta okunur mu ("00" ile yazılan yurt dışı numara kartta tanınmaz)]
  const HUCRELER = [
    ["+49 (0) 1512 3456789", "4915123456789", true], ["+44 (0)7500 123456", "447500123456", true], ["+90 (0) 500 111 22 33", "905001112233", true], ["0049 (0) 1512 3456789", "4915123456789", false],
    // değişmeyenler
    ["+39 (06) 1234 5678", "390612345678", true], ["+39 06 1234 5678", "390612345678", true], ["0 (500) 111 22 33", "905001112233", true], ["+1 (505) 123-4567", "15051234567", true],
  ];
  test("E5-1…8 kart, seçilen resimler penceresi, 'Kime?' kutusu ve sunucu aynı numarayı okur", () => {
    for (const [yazi, beklenen, kartta] of HUCRELER) {
      assert.equal(sunucuNumarasi(yazi), beklenen, `sunucu: ${yazi}`);
      assert.equal(kutuNumarasi(yazi), beklenen, `kutu: ${yazi}`);
      if (!kartta) continue;
      assert.deepEqual(kartNumaralari(yazi), [beklenen], `kart: ${yazi}`);
      assert.deepEqual(pencereNumaralari(yazi), [beklenen], `pencere: ${yazi}`);
    }
  });
});
