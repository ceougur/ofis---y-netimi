// 2.5.5 son inceleme (ux-255 Y-1) — GÖRÜŞME NOTU: iki kişi aynı kaydın notunu açıkken yazınca ikincisi birincininkini uyarısız siliyordu (2.5.4'te de böyle). İstemci kutunun açılıştaki yazısını
// (base) gönderir; kayıtlı not o değilse sunucu üzerine yazmaz, kayıtlı notu ve yazanı döndürür. Ekran: test/e2e/senaryo-kucuk-255.mjs F5-9.
// DERS 59 — hangi yanlış kod hangi hücrede kırmızı: base'e bakmayan: 1 · boş notu da koruyan (kutuda tablonun metni durur): 3 · aynı yazıyı reddeden: 2 · satır sonu / kenar boşluğunda reddeden: 4 ·
//   base göndermeyen eski istemciyi reddeden: 5.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createUser, loginAdmin, startTestServer } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const KAYIT = "2026/77";

describe("Görüşme Notu: arada değişen not ezilmez", () => {
  let server;
  let veli;
  let ayse;
  const adres = `/api/workspace/case-notes/${encodeURIComponent(KAYIT)}`;
  const not = () => server.app.store.get("SELECT note, version FROM case_notes WHERE case_key = ?", KAYIT);
  const yaz = async (kim, note, base) => {
    const res = await kim.put(adres, { note, ...(base === undefined ? {} : { base }) });
    return { status: res.status, code: res.data?.code, ...(res.status === 409 ? { note: res.data.note, by: res.data.by } : {}) };
  };
  before(async () => {
    server = await startTestServer({ now: { time: "2026-11-03T10:00:00", fixed: false } });
    veli = await loginAdmin(server);
    ayse = await createUser(server, veli, { username: "ayse", role: "personel", name: "Ayşe Uzman" });
  });
  after(() => server?.close());

  it("1) ikisi de boş kutuyu görür; ilk yazan kaydeder, ikincisi 409 alır, ilk not durur; iki not birlikte kaydedilir", async () => {
    assert.deepEqual(await yaz(veli, "Cuma ödeyecek", ""), { status: 200, code: undefined });
    const ret = await yaz(ayse, "Telefonu açmadı", "");
    assert.deepEqual([ret.status, ret.code, ret.note, Boolean(ret.by)], [409, "case-note-stale", "Cuma ödeyecek", true]);
    assert.deepEqual({ ...not() }, { note: "Cuma ödeyecek", version: 1 }, "reddedilen istek hiçbir şey yazmaz");
    assert.equal((await yaz(ayse, "Cuma ödeyecek\nTelefonu açmadı", "Cuma ödeyecek")).status, 200);
    assert.deepEqual({ ...not() }, { note: "Cuma ödeyecek\nTelefonu açmadı", version: 2 });
  });
  it("2) aynı yazıyı ikisi de yazdıysa ret yok", async () => {
    assert.equal((await yaz(veli, "Aynı yazı", "Cuma ödeyecek\nTelefonu açmadı")).status, 200);
    assert.equal((await yaz(ayse, "Aynı yazı", "Cuma ödeyecek\nTelefonu açmadı")).status, 200);
  });
  it("3) kayıtlı not boşsa kutudaki tablo metni ret nedeni değildir", async () => {
    assert.equal((await yaz(veli, "", "Aynı yazı")).status, 200);
    assert.equal((await yaz(ayse, "Yeni not", "Dosyanın son durumu: derdest")).status, 200);
    assert.equal(not().note, "Yeni not");
  });
  it("4) satır sonu biçimi ve kenar boşluğu fark sayılmaz", async () => {
    assert.equal((await yaz(veli, "bir\niki", "Yeni not")).status, 200);
    assert.equal((await yaz(ayse, "bir\niki\nüç", " bir\r\niki ")).status, 200);
  });
  it("5) base göndermeyen istek önceki gibi yazar", async () => {
    assert.equal((await yaz(veli, "eski istemci")).status, 200);
    assert.equal(not().note, "eski istemci");
  });
});
