// 2.5.5 kucuk-e (docs/devir/2.5.5-DEVAM/kucuk-e-girdi.md §5): sunucu ve okuyucu hücreleri. Ekran hücreleri test/e2e/senaryo-kucuk-255.mjs'te.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import vm from "node:vm";
import { periodLockedIletisi } from "../server/lib/period.mjs";
import { kartNumaralari, kutuNumarasi, pencereNumaralari, sunucuNumarasi } from "./fixtures/numara-okuyucular.mjs";
import { ADMIN_PASSWORD, loginAdmin, startTestServer } from "./helpers.mjs";

const NOW = "2026-12-24T09:00:00Z";
const PAROLA = "Kucuk-Paket-2026!";
const kaynak = yol => readFileSync(new URL(`../${yol}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
// Devir ekranının saf kısmı, kaynaktan (test/devir-d5-saf.test.mjs ile aynı düzen).
const D5 = (() => {
  const metin = kaynak("client/assets/hof-devir.js");
  const kutu = { Intl, URLSearchParams };
  vm.runInNewContext(`${metin.slice(metin.indexOf("/* D5-SAF-BASLA */"), metin.indexOf("/* D5-SAF-BITIS */"))}\nthis.D5 = D5;`, kutu);
  return kutu.D5;
})();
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

  test("E12-8 değişmeyenler: 001 + 002'ye yetkili, yetki kaydı olmayan ve yönetici 001'i görür; kutuları elle boşaltılan hiçbir şirketi görmez (S-258-20 = A)", async () => {
    const kutusuz = await bos.client.get("/api/workspace/accounts");
    assert.deepEqual([kutusuz.status, kutusuz.data.code], [403, "company-none"]);
    for (const [ad, client] of [["çift", cift.client], ["kayıtsız", kayitsiz.client], ["yönetici", admin]]) {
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
    // F6: İtalya'da (39) 0 numaranın parçası; ülke kodu 39 ile başlayan ama 39 olmayan ya da içinde 39 geçen numara etkilenmez
    ["+39 (0)6 1234 5678", "390612345678", true], ["0039 (0)6 1234 5678", "390612345678", false], ["+(39) (0) 6 1234 5678", "390612345678", true], ["+39(0)612345678", "390612345678", true], ["+43 (0) 39 1234567", "43391234567", true],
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

// İddia sınaması (oteki B-1): yanıt ilk 25 üründü ve ada göre sıralıydı; adında "conta" geçen 26 ürün varken "Conta" hiç gelmiyor, Stoktan Satış'ta satır stoksuz kaydediliyordu.
describe("Faturanın ürün araması: tam adı yazılan ürün kalabalıkta kaybolmaz", () => {
  test("sıra: Stok Kodu tutan, sonra tam adı tutanlar (Türkçe büyük / küçük harf), sonra adında geçenler; en çok 25", async () => {
    const server = await startTestServer({ now: NOW });
    try {
      const admin = await loginAdmin(server);
      const urun = (name, ek = {}) => must(name, admin.post("/api/workspace/stock", { name, unit: "Adet", unitPrice: "10", ...ek }));
      for (let i = 1; i <= 26; i += 1) await urun(`Alçı Conta ${String(i).padStart(2, "0")}`);
      await urun("Conta");
      await urun("CONTA", { unit: "Kg" });
      await urun("Zımba", { code: "conta" });
      await urun("Isı Yalıtım Işığı");
      await urun("IŞIK");
      const ara = async q => (await must(q, admin.get(`/api/workspace/invoices/items?q=${encodeURIComponent(q)}`))).items.map(item => `${item.name}${item.unit === "Kg" ? " (Kg)" : ""}${item.exact ? " *" : ""}`);
      const conta = await ara("conta");
      assert.deepEqual([conta.length, conta[0], conta.slice(1, 3).sort(), conta[3], conta.at(-1)], [25, "Zımba *", ["CONTA (Kg)", "Conta"], "Alçı Conta 01", "Alçı Conta 22"]);
      assert.deepEqual(await ara("ışık"), ["IŞIK"]);
      assert.deepEqual((await ara("alçı conta 26")), ["Alçı Conta 26"]);
      assert.deepEqual((await ara("")).slice(0, 2), ["Alçı Conta 01", "Alçı Conta 02"], "boş aramada ad sırası aynen");
    } finally {
      await server.close();
    }
  });
});

describe("E4, E16, E17: devir düzeltme oturumunun cümleleri", () => {
  const BITIR = "Düzeltmeyi yapın ve Bitir'e basın; Bitir, kilidi oturumdan önceki gününe kendisi geri alır.";
  test("E4-1, 2 kilit 31.12'deyken de oturumda 25.12'ye çekilmişken de aynı son adım; o anki kilit günü adımlarda geçmez", () => {
    for (const lock of ["2026-12-31", "2026-12-25"]) {
      const ileti = periodLockedIletisi({ date: "2026-12-20", lock, oturum: true });
      assert.equal(ileti.neYapmali.length, 2);
      assert.match(ileti.neYapmali[0], /Son Kapalı Gün \(Dahil\) alanına 19\.12\.2026 yazıp Kilitle'ye basın/);
      assert.equal(ileti.neYapmali[1], BITIR);
      assert.doesNotMatch(ileti.neYapmali.join(" "), /25\.12\.2026|31\.12\.2026/);
    }
    // Oturum dışında kilidi kullanıcı geri alır: adım aynen.
    assert.match(periodLockedIletisi({ date: "2026-12-20", lock: "2026-12-31" }).neYapmali[1], /kilidi yeniden 31\.12\.2026 gününe almalı/);
  });
  test("E16 kullanıcının kendi Vazgeç'i 'Neden Duruyor' diye yazılmaz; öbür kartların başlığı aynen", () => {
    const { iletiHtml } = D5;
    const ileti = { baslik: "Düzeltmeden Vazgeçildi", neOldu: "Oturum kapatıldı", neden: "Vazgeçildi", seviye: "durdurur" };
    assert.match(iletiHtml(ileti, { nedenAdi: "Açıklama" }), /<dt>Açıklama<\/dt><dd>Vazgeçildi<\/dd>/);
    assert.doesNotMatch(iletiHtml(ileti, { nedenAdi: "Açıklama" }), /Neden Duruyor/);
    assert.match(iletiHtml(ileti), /<dt>Neden Duruyor<\/dt>/);
    assert.match(iletiHtml({ ...ileti, seviye: "uyarir" }), /<dt>Neden Önemli<\/dt>/);
  });
  test("E17 durduran neden yokken bölüm 'is-bos'; bir neden ya da özet varken değil", () => {
    const durdurur = html => /<section class="([^"]*)" data-devir-nedenler="durdurur"/.exec(html)[1];
    assert.equal(durdurur(D5.nedenlerHtml([], [])), "hof-devir-nedenler is-durdurur is-bos");
    assert.equal(durdurur(D5.nedenlerHtml([{ baslik: "Neden", metin: "x" }], [])), "hof-devir-nedenler is-durdurur");
    assert.equal(durdurur(D5.nedenlerHtml([{ kod: "on-denetim", metin: "özet" }], [])), "hof-devir-nedenler is-durdurur");
  });
});

describe("W1, W2, W4: elle gönderilen hazır WhatsApp metinleri bakiyeye uyar", () => {
  const { TEMPLATES, VARIABLES, render } = (() => {
    const metin = kaynak("client/assets/hof-whatsapp.js");
    const lira = value => `₺${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2 }).format(value)}`;
    const HOF = { formatMoney: lira, formatDate: iso => iso.split("-").reverse().join(".") };
    return vm.runInNewContext(`(() => { ${metin.slice(metin.indexOf("  const money = "), metin.indexOf("  const waUrl = "))}\nreturn { TEMPLATES, VARIABLES, render }; })()`, { HOF });
  })();
  const yaz = (id, person) => render(TEMPLATES.find(item => item.id === id).text, { name: "Nil Er", ...person }, "Çınar Ofis");

  test("W1 Gecikmiş Borç: gecikmesi olmayana gecikme cümlesi yazılmaz; olana kalem ve tutarla yazılır", () => {
    assert.equal(yaz("overdue", { balance: 900 }), "Sayın Nil Er, güncel borcunuz ₺900,00. Bilginize sunarız. Çınar Ofis");
    assert.equal(yaz("overdue", { balance: 0 }), "Sayın Nil Er, güncel bakiyeniz ₺0,00. Bilginize sunarız. Çınar Ofis");
    assert.equal(yaz("overdue", { balance: -120 }), "Sayın Nil Er, güncel alacağınız ₺120,00. Bilginize sunarız. Çınar Ofis");
    assert.equal(yaz("thanks", { balance: 900 }), "Sayın Nil Er, ödemeniz için teşekkür ederiz. Güncel borcunuz ₺900,00. Çınar Ofis", "yeni cümle: büyük kalır");
    assert.equal(yaz("overdue", { balance: 900, overdue: { count: 2, amount: 500 } }), "Sayın Nil Er, 2 kalem (₺500,00) vadesi geçmiş ödemeniz bulunmaktadır. Güncel borcunuz ₺900,00. Bilginize sunarız. Çınar Ofis");
    assert.equal(render("{Vadesi Geçen}", { name: "x", balance: 0 }, ""), "yok", "{Vadesi Geçen} değişkeni aynen");
  });
  test("W2 bakiyesi sıfır ve alacaklı cari", () => {
    assert.equal(render("Güncel {Borç Durumu} {Bakiye}.", { name: "x", balance: 0 }, ""), "Güncel bakiyeniz ₺0,00.");
    assert.equal(render("Güncel {Borç Durumu} {Bakiye}.", { name: "x", balance: -120 }, ""), "Güncel alacağınız ₺120,00.");
  });
  test("W4 Ödeme Hatırlatma: teşekkür yalnız borçluya; sıradaki taksit cümlesi aynen", () => {
    const next = { dueDate: "2027-01-15", amount: 300 };
    assert.equal(yaz("reminder", { balance: 900, next }), "Sayın Nil Er, Çınar Ofis hesabınızda güncel borcunuz ₺900,00. Sıradaki taksit: 15.01.2027 · ₺300,00. Ödemeniz için teşekkür ederiz.");
    assert.equal(yaz("reminder", { balance: 900 }), "Sayın Nil Er, Çınar Ofis hesabınızda güncel borcunuz ₺900,00. Ödemeniz için teşekkür ederiz.");
    assert.equal(yaz("reminder", { balance: -1250 }), "Sayın Nil Er, Çınar Ofis hesabınızda güncel alacağınız ₺1.250,00. Bilginize sunarız.");
    assert.equal(yaz("reminder", { balance: 0 }), "Sayın Nil Er, Çınar Ofis hesabınızda güncel bakiyeniz ₺0,00. Bilginize sunarız.");
  });
  test("hazır metnin iç yer tutucuları kullanıcının değişken düğmelerine eklenmez", () => {
    assert.deepEqual([...VARIABLES], ["{Ad}", "{Bakiye}", "{Borç Durumu}", "{Sıradaki Taksit}", "{Vadesi Geçen}", "{Son Ödeme}", "{Firma}"]);
  });
});

// ---------- kucuk-e2 (iş emri docs/devir/2.5.5-DEVAM/kucuk-e2-girdi.md §5) ----------
describe("F1: 'POS Geçişini Onaylama' yetkisi ekranda görünür, kapısı ve kayıtlı değerler aynı", () => {
  const ONAY = "/api/workspace/bank/pos/items/confirm";
  let server;
  let admin;
  before(async () => {
    server = await startTestServer({ now: NOW });
    admin = await loginAdmin(server);
  });
  after(() => server.close());
  const etkin = async id => (await must("kullanıcılar", admin.get("/api/admin/users"))).find(user => user.id === id);

  test("katalog: adı ve açıklaması; ekstre yetkisi gizli kalır", async () => {
    const roller = await must("roller", admin.get("/api/admin/roles"));
    const banka = roller.groups.find(group => group.id === "bank").items;
    const satir = banka.find(item => item.key === "bank.reconcile");
    assert.deepEqual([satir?.label, satir?.help], ["POS Geçişini Onaylama", "Bankaya Geçiş ayarı “Elle Onay” olan POS'ta valörü gelen tutarı onaylar."]);
    assert.ok(!roller.groups.some(group => group.items.some(item => item.key === "bank.statement")), "bank.statement görünmez");
  });
  test("eski ekranın çıkardığı iki yetki: onay ucu 403; yalnız ekstre çıkarılmışken ve yeni kullanıcıda yetki kapısı geçilir", async () => {
    const eski = await kisi(server, admin, "eski-muh", "Eski Muhasebe", "muhasebe", { add: [], remove: ["bank.statement", "bank.reconcile"] });
    const yeni = await kisi(server, admin, "yeni-muh", "Yeni Muhasebe", "muhasebe");
    assert.equal((await eski.client.post(ONAY, {})).status, 403);
    assert.notEqual((await yeni.client.post(ONAY, {})).status, 403);
    await must("kutu işaretlenir", admin.patch(`/api/admin/users/${eski.id}`, { grants: { add: [], remove: ["bank.statement"] } }));
    const son = await eski.client.post(ONAY, {});
    assert.ok(![401, 403].includes(son.status), `kapı: ${son.status} ${JSON.stringify(son.data)}`);
    const kayit = await etkin(eski.id);
    assert.deepEqual(kayit.grants, { add: [], remove: ["bank.statement"] });
    assert.ok(kayit.permissions.includes("bank.reconcile") && !kayit.permissions.includes("bank.statement"));
  });
});
