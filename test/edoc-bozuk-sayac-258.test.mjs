// 2.5.8 (KULLANICI KARARI S-258-23 = A, e-Belge yarısı): e-Belge gönderim sayacının dosyası bozulunca program açılır, bozuk dosya saklanır, sayaç şirketlerin izinden yeniden
// kurulur ve yönetici bir kez bilgilendirilir. Beklenen sayı testin gönderdiği belge sayısıdır: birinci şirkette 2, ikinci şirkette 1. Sahte EDM; ağa çıkılmaz (ders 30).
import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { resetEdmCaches } from "../server/lib/einvoice/edm.mjs";
import { OUR_VKN, startMockEdm } from "./einvoice-mock.mjs";
import { createUser, loginAdmin, startTestServer } from "./helpers.mjs";

const FILE = "e-belge-kullanim.sqlite";
const NOTICE = "/api/admin/edoc-usage-notice";
const SELLER = { name: "Deneme Ofis Ltd.", taxNo: OUR_VKN, taxOffice: "Çankaya", address: "Atatürk Blv. 1", district: "Çankaya", city: "Ankara", email: "bilgi@deneme.com.tr" };
const PERSON = { name: "Ayşe Kaya", type: "customer", partyKind: "person", firstName: "Ayşe", familyName: "Kaya", taxNo: "10000000146", taxOffice: "Konak", address: "Kordon 1", district: "Konak", city: "İzmir" };
const quiet = { info() {}, warn() {}, debug() {}, error() {} };

describe("e-Belge gönderim sayacının dosyası bozuksa (S-258-23 = A)", () => {
  const root = mkdtempSync(path.join(tmpdir(), "edoc-bozuk-"));
  const dataDir = path.join(root, "veri");
  const file = path.join(dataDir, FILE);
  let edm;
  let server;
  let api;
  let q;
  const good = async promise => (res => (assert.equal(res.status, 200, JSON.stringify(res.data)), res.data.data))(await promise);
  const open = async () => {
    server = await startTestServer({
      dataDir, backupDir: path.join(root, "yedek"), maxCompanies: 2, edocEnabled: true, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, log: quiet, now: "2026-06-17T10:00:00", testSeriesStart: () => 1,
      fetchImpl: async (input, init) => {
        assert.ok(String(input?.url || input).startsWith("http://127.0.0.1"), "ağa çıkılmaz");
        return globalThis.fetch(input, init);
      },
    });
    api = await loginAdmin(server);
  };
  const close = async () => {
    await server?.close();
    server = null;
  };
  const sent = async query => (await good(api.get(`/api/workspace/invoices-usage${query}`))).months.reduce((sum, row) => sum + row.efatura + row.earsiv, 0);
  async function send(query, count, start) {
    await good(api.put(`/api/workspace/invoices/settings${query}`, { seller: SELLER, efatura: true, earsiv: true, start: { TEA2026: start }, integrator: { env: "test", baseUrl: edm.url, username: "edmkullanici", password: "Gizli-Parola-1", senderAlias: "urn:mail:defaultgb@deneme.com.tr" } }));
    const person = await good(api.post(`/api/workspace/accounts${query}`, PERSON));
    for (let i = 0; i < count; i += 1) {
      const doc = await good(api.post(`/api/workspace/invoices${query}`, { scenario: "service_sale", accountId: person.id, lines: [{ name: "Danışmanlık", qty: 1, unitPrice: 500 + i, vatRate: 20 }], payment: { rest: "open" }, eSend: "now" }));
      assert.ok(["sent", "processing", "accepted"].includes(doc.eStatus), JSON.stringify([doc.eStatus, doc.eMessage]));
    }
  }
  const aside = () => readdirSync(dataDir).filter(name => name.startsWith(`${FILE}.bozuk-`));
  const rows = () => {
    const db = new DatabaseSync(file, { readOnly: true });
    try {
      return db.prepare("SELECT company_code AS code, COUNT(*) AS n FROM usage GROUP BY company_code ORDER BY company_code").all().map(row => [row.code, row.n]);
    } finally {
      db.close();
    }
  };

  before(async () => {
    edm = await startMockEdm();
    resetEdmCaches();
    await open();
    await send("", 2, 1);
    const made = await good(api.post("/api/companies", { name: "Deneme Şirketi", select: false }));
    q = `?hofCompany=${encodeURIComponent((made.company || made).id)}`;
    await send(q, 1, 50);
    assert.deepEqual([await sent(""), await sent(q)], [2, 1], "ön koşul: 2 + 1 gönderim");
    assert.equal((await good(api.get(NOTICE))).show, false, "olağan kurulumda bildirim yok");
    await close();
    copyFileSync(file, `${file}.saglam`);
  });
  after(async () => {
    await close();
    await edm?.close();
    rmSync(root, { recursive: true, force: true });
  });

  const WHOLE = () => writeFileSync(file, Buffer.alloc(8192, 0x41));
  // Yalnız sayaç tablosunun sayfası bozuk: dosya ve şeması açılır, bozukluk ilk okumada çıkardı.
  const PAGE = () => {
    const db = new DatabaseSync(`${file}.saglam`, { readOnly: true });
    const at = db.prepare("SELECT rootpage FROM sqlite_master WHERE type = 'table' AND name = 'usage'").get().rootpage;
    const size = db.prepare("PRAGMA page_size").get().page_size;
    db.close();
    const bytes = readFileSync(file);
    bytes.fill(0x41, (at - 1) * size, at * size);
    writeFileSync(file, bytes);
  };
  for (const [ad, damage] of [["dosya baştan sona bozuk", WHOLE], ["dosyanın yalnız bir sayfası bozuk", PAGE]]) {
    it(`${ad}: program açılır, sayaç iki şirketin kayıtlarından 2 + 1 olur, bozuk dosya saklanır, yönetici bir kez bilgilendirilir`, async () => {
      await close();
      for (const tail of ["-wal", "-shm"]) rmSync(file + tail, { force: true });
      copyFileSync(`${file}.saglam`, file);
      for (const name of aside()) rmSync(path.join(dataDir, name));
      damage();
      const bytes = readFileSync(file);
      await open();
      assert.deepEqual(rows(), [["001", 2], ["002", 1]]);
      assert.deepEqual([await sent(""), await sent(q)], [2, 1]);
      assert.equal(aside().length, 1);
      assert.deepEqual(readFileSync(path.join(dataDir, aside()[0])), bytes, "bozuk dosya aynen saklanır");
      const staff = await createUser(server, api, { username: `personel${damage.name}`.toLowerCase(), role: "personel" });
      assert.equal((await staff.get(NOTICE)).status, 403);
      assert.equal((await staff.del(NOTICE)).status, 403);
      assert.equal((await good(api.get(NOTICE + q))).show, true, "ikinci şirkette çalışan yönetici de görür");
      await close();
      await open();
      assert.equal((await good(api.get(NOTICE))).show, true, "Anladım denmeden kapanan program yeniden gösterir");
      await good(api.del(NOTICE + q));
      assert.equal((await good(api.get(NOTICE))).show, false);
      await close();
      await open();
      assert.equal((await good(api.get(NOTICE))).show, false, "bir kez");
      assert.equal(aside().length, 1, "sağlam dosya kenara alınmaz");
      assert.deepEqual([await sent(""), await sent(q)], [2, 1], "çift sayım yok");
      await close();
    });
  }
});
