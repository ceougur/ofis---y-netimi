// 2.5.8 ET-52 (S-258-20 = A) — Şirket kutuları.
//   (a) Bütün şirket kutuları kaldırılan kişi hiçbir şirketi göremez; kutusuna hiç dokunulmamış kişi 001'i görmeye devam eder; yönetici hep hepsini görür.
//   (b) Birleşik Rapor düğmesi: Finans Raporları yetkisi olan ve birden çok şirket gören kişide şirket kutusunun altında.
//   (c) Devredilmiş dosyada "arşivde" notunu Avukat da görür (dönem kilidi ona kapalı kalır).
// Nasıl bozulur?: yöneticinin kutusu boşaltılır (kimse giremez) · yetki açık pencerede kaldırılır · kutusu boş kişinin eski bağlantısı şirketi açar · bozuk istek kişiyi
// sessizce dışarıda bırakır · telefonun son özeti eski şirketi göstermeye devam eder · düğme raporu alamayan kişide çıkar · not devri geri alınan yılda ya da öbür şirkette kalır.
// Hangi yanlış kod geçerdi?: yalnız cari listesine bakan sınama, boş kutuyu yalnız o uçta kapatan kodu geçirirdi; burada yönlendiricideki BÜTÜN GET uçları, şirket adresli
// ve adressiz, 001'in cari adıyla taranır. Yalnız "boş → 403" diyen sınama, hiç dokunulmamış kişiyi de dışarıda bırakan kodu geçirirdi; ikisi aynı tabloda.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { createLogger } from "../server/lib/logger.mjs";
import { boot, must, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { saat } from "./fixtures/para-254-ortak.mjs";
import { mobilOfis } from "./fixtures/yetki-258-mobil.mjs";
import { W, getRoutes, kisi, metin } from "./fixtures/yetki-258-ortak.mjs";

const BIR = "sirket-001";
const YOK = [403, "company-none", "Yetkili olduğunuz şirket yok; yöneticinize başvurun."];
const kaynak = ad => readFileSync(new URL(`../client/assets/${ad}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const kesit = (metni, bas, son) => {
  const a = metni.indexOf(bas);
  const b = metni.indexOf(son, a);
  assert.ok(a >= 0 && b > a, `${bas} … ${son}`);
  return metni.slice(a, b);
};
const yanit = r => [r.status, r.code, r.error];
const kutu = (api, id, companies) => must("şirket kutusu", api.put(`/api/companies/access/${id}`, { companies }));

/** Şirket kutusunun gerçek kodu (hof-companies.js), sahte belgeyle: son çizilen html, canlı olay işleyicileri, sayfa yenileme sayısı ve ekrana bırakılan bildirim. */
async function sirketKutusu(api, { arsiv = "", sayfa = "" } = {}) {
  const me = await must("oturum", api.get("/api/auth/me"));
  const olay = {};
  const durum = { html: "", yenileme: 0, bildirim: null };
  const dugum = { classList: { contains: () => false, add() {}, remove() {} }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], setAttribute() {}, remove() {}, after() {} };
  const HOF = {
    user: me, companyId: sayfa || me.company?.id || "", archiveYear: arsiv, esc: String, api: url => must(url, api.get(url)), emit() {}, el: () => dugum,
    can: ad => me.permissions.includes(ad), swap: (_, html) => { durum.html = html; }, on: (ad, is) => { olay[ad] = is; }, whenReady() {}, onDom() {}, toastError(error) { throw error; },
  };
  const saf = { HOF, window: { HOF, addEventListener() {}, location: {} }, document: { addEventListener() {}, querySelector: () => null }, sessionStorage: { setItem: (_, value) => { durum.bildirim = value; } }, location: { reload: () => { durum.yenileme += 1; } } };
  vm.runInNewContext(kesit(kaynak("hof-core.js"), "  const OUT_ICONS = {", "  // Rol adları ve kayıtlara verilen ad"), saf);
  vm.runInNewContext(kaynak("hof-companies.js"), saf);
  await HOF.companies.load();
  durum.rapor = [...durum.html.matchAll(/<a href="([^"]+)"[^>]*aria-label="(Birleşik Rapor - [^"]+)"/g)].map(match => [match[2], match[1]]);
  durum.canli = async () => { olay["live:workspace.changed"]({ kind: "companies" }); for (let i = 0; i < 100 && !durum.yenileme; i += 1) await new Promise(resolve => setTimeout(resolve, 10)); };
  return durum;
}

/** "Arşivde" notunun gerçek kodu (hof-devir.js): ekrana yazılan cümle ya da null. */
async function arsivNotu(api, sirket) {
  const me = await must("oturum", api.get("/api/auth/me"));
  const metni = kaynak("hof-devir.js");
  const olay = {};
  const istek = [];
  const HOF = { user: me, companyId: sirket, archiveYear: "", on: (ad, is) => { olay[ad] = is; }, el: () => ({}), api: url => { istek.push(url); return api.get(`${url}?hofCompany=${sirket}`).then(r => { if (r.status !== 200) throw new Error(String(r.status)); return r.data; }); } };
  const saf = { HOF, Intl, URLSearchParams };
  vm.runInNewContext(`${kesit(metni, "/* D5-SAF-BASLA */", "/* D5-SAF-BITIS */")}
const { esc, gun, sayi } = D5; const arsiviAc = null;
${kesit(metni, "  const yetkiliMi = ", "  // ---------- Arşivi aç")}
${kesit(metni, "  let baseOnce = null;", "  // Arşiv kipi: şerit + yazma reddi.")}`, saf);
  const oku = async () => {
    let yazilan = null;
    const dugme = {};
    const yer = { isConnected: true, previousElementSibling: null, before(node) { yazilan = node.innerHTML; } };
    HOF.el = () => ({ innerHTML: "", querySelector: () => dugme });
    await HOF.devirArsiv.not(yer, {});
    return yazilan && yazilan.replace(/<[^>]+>/g, "|");
  };
  return { oku, istek, tazele: () => olay["live:resync"]() };
}

describe("ET-52 şirket kutuları", { concurrency: false }, () => {
  let side;
  let api;
  let iki;
  const kisiler = {};
  const ROLLER = ["muhasebe", "avukat", "personel"];
  const gorulen = async client => (await must("oturum", client.get("/api/auth/me"))).companies.map(item => item.code);
  const cariler = client => client.get(`${W}/accounts`);

  before(async () => {
    side = await boot({ log: createLogger("silent") });
    api = side.api;
    await must("001 carisi", api.post(`${W}/accounts`, { name: "BİRİNCİNİN CARİSİ", type: "customer" }));
    iki = (await must("002", api.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
    await must("002 carisi", api.post(`${W}/accounts?hofCompany=${iki}`, { name: "İKİNCİNİN CARİSİ", type: "customer" }));
    for (const role of ROLLER) {
      for (const [ad, kutular] of [["dokunulmamis", null], ["bos", []], ["bir", [BIR]], ["iki", [iki]], ["ikisi", [BIR, iki]]]) {
        const k = await kisi(side.server, api, `${role}-${ad}`, role);
        if (kutular) await kutu(api, k.id, kutular);
        kisiler[`${role}-${ad}`] = k;
      }
    }
  });
  after(() => side.server.close());

  it("her rol × kutu: boşaltılan hiçbir şirketi, dokunulmamış 001'i, öbürleri işaretli olanı görür; yazma da kapalı", async () => {
    for (const role of ROLLER) {
      for (const [ad, kodlar] of [["dokunulmamis", ["001"]], ["bos", []], ["bir", ["001"]], ["iki", ["002"]], ["ikisi", ["001", "002"]]]) {
        const { client } = kisiler[`${role}-${ad}`];
        assert.deepEqual(await gorulen(client), kodlar, `${role} ${ad}`);
        const liste = await cariler(client);
        if (kodlar.length) assert.deepEqual([liste.status, liste.data.accounts.map(row => row.name)], [200, [kodlar[0] === "001" ? "BİRİNCİNİN CARİSİ" : "İKİNCİNİN CARİSİ"]], `${role} ${ad}`);
        else assert.deepEqual(yanit(liste), YOK, `${role} ${ad}`);
      }
      const yaz = await kisiler[`${role}-bos`].client.post(`${W}/accounts`, { name: "Sızan Cari", type: "customer" });
      assert.deepEqual(yanit(yaz), YOK, `${role} yazamaz`);
    }
    assert.deepEqual((await must("001", api.get(`${W}/accounts?hofCompany=${BIR}`))).accounts.map(row => row.name), ["BİRİNCİNİN CARİSİ"]);
    // Yönetim ekranının kutuları kişinin gördüğüyle aynı.
    const tablo = Object.fromEntries((await must("kutular", api.get("/api/companies/access"))).users.map(user => [user.username, user.companies]));
    assert.deepEqual([tablo["personel-bos"], tablo["personel-dokunulmamis"], tablo["personel-ikisi"], tablo.admin], [[], [BIR], [BIR, iki], "*"]);
  });

  it("eski bağlantı: kutusu boş kişiye, yetkisi her şeye açık olsa da, hiçbir GET ucu (şirket adresli ya da adressiz) şirketin verisini vermez", async () => {
    const { client, id } = kisiler["muhasebe-bos"];
    const yetki = await api.client.patch(`/api/admin/users/${id}`, { grants: { add: ["reports.view", "audit.view", "records.delete"], remove: [] } });
    assert.equal(yetki.status, 200, JSON.stringify(yetki.data));
    const oku = async (kim, adres) => { const r = await kim.raw("GET", adres); return { kod: r.data?.code, yazi: metin(r) }; };
    assert.match((await oku(api, `${W}/accounts?hofCompany=${BIR}`)).yazi, /BİRİNCİNİN CARİSİ/, "taramanın aradığı ad yöneticinin yanıtında var");
    let kapali = 0;
    for (const route of getRoutes().filter(item => !item.includes(":") && item !== "/api/events")) {
      for (const sirket of ["", BIR, iki]) {
        const adres = `${route}${sirket ? `?hofCompany=${sirket}` : ""}`;
        const { kod, yazi } = await oku(client, adres);
        assert.doesNotMatch(yazi, /BİRİNCİNİN|İKİNCİNİN|İkinci Şirket/, adres);
        if (["company-none", "company-forbidden"].includes(kod)) kapali += 1;
      }
    }
    assert.ok(kapali > 200, `şirket yok / görme yetkisi yok diyen yanıt: ${kapali}`);
  });

  it("yönetici: kutusu boşaltılamaz; kutusu boşken yönetici yapılan kişi de bütün şirketleri görür; son yönetici indirilemez", async () => {
    const { client, id } = await kisi(side.server, api, "yeni-yonetici", "personel");
    await kutu(api, id, []);
    assert.deepEqual(await gorulen(client), []);
    assert.equal((await api.client.patch(`/api/admin/users/${id}`, { role: "admin" })).status, 200);
    assert.deepEqual(await gorulen(client), ["001", "002"]);
    for (const user of (await must("kullanıcılar", api.get("/api/admin/users"))).filter(item => item.role === "admin")) assert.equal((await api.put(`/api/companies/access/${user.id}`, { companies: [] })).status, 409, user.username);
    assert.deepEqual(await gorulen(api), ["001", "002"]);
    // Yeniden personel olunca kutuları boş kalır; tek kalan yönetici indirilemez.
    assert.equal((await api.client.patch(`/api/admin/users/${id}`, { role: "personel" })).status, 200);
    assert.deepEqual(await gorulen(client), []);
    const ben = (await must("oturum", api.get("/api/auth/me"))).id;
    assert.ok((await api.client.patch(`/api/admin/users/${ben}`, { role: "personel" })).status >= 400);
    assert.deepEqual(await gorulen(api), ["001", "002"]);
  });

  it("listesiz istek kutuları boşaltmaz (400); okunamayan kayıt dokunulmamış sayılır", async () => {
    const { client, id } = kisiler["avukat-ikisi"];
    for (const body of [{}, { companies: null }, { companies: BIR }]) {
      const r = await api.put(`/api/companies/access/${id}`, body);
      assert.deepEqual([r.status, r.error], [400, "Şirket listesi okunamadı; sayfayı yenileyip yeniden deneyin."], JSON.stringify(body));
    }
    assert.deepEqual(await gorulen(client), ["001", "002"]);
    const k = await kisi(side.server, api, "bozuk-kayit", "personel");
    side.app.store.setSetting(`company.access.${k.id}`, "[bozuk", "");
    assert.deepEqual(await gorulen(k.client), ["001"]);
  });

  it("açık pencerede kutusu boşaltılan kişi: canlı bağlantı kapanır, pencere yenilenir ('ilk şirkete geçildi' denmez), istekler kapanır; kutu işaretlenince açılır", { timeout: 30_000 }, async () => {
    const { client, id } = await kisi(side.server, api, "acik-pencere", "personel");
    const pencere = await sirketKutusu(client);
    assert.match(pencere.html, /001 · /);
    const iptal = new AbortController();
    const akis = await fetch(`${side.server.base}/api/events?hofCompany=${BIR}`, { headers: { cookie: client.client.cookie }, signal: iptal.signal });
    assert.equal(akis.status, 200);
    await kutu(api, id, []);
    const sure = setTimeout(() => iptal.abort(), 5000);
    let gelen = "";
    for await (const parca of akis.body) gelen += Buffer.from(parca).toString("utf8");
    clearTimeout(sure);
    assert.match(gelen, /"kind":"companies"/, "pencereye haber gider");
    await pencere.canli();
    assert.deepEqual([pencere.yenileme, pencere.bildirim], [1, null]);
    assert.deepEqual(yanit(await cariler(client)), YOK);
    assert.deepEqual([(await client.get(`${W}/accounts?hofCompany=${BIR}`)).code, (await client.get("/api/events")).code], ["company-forbidden", "company-none"]);
    await kutu(api, id, [iki]);
    assert.deepEqual((await must("002", cariler(client))).accounts.map(row => row.name), ["İKİNCİNİN CARİSİ"], "aynı oturumla");
    // Şirketi değişen (kalmayan değil) kişiye bugünkü bildirim.
    const degisen = await sirketKutusu(client);
    await kutu(api, id, [BIR]);
    await degisen.canli();
    assert.deepEqual([degisen.yenileme, degisen.bildirim], [1, "Çalıştığınız şirket yönetici tarafından kaldırıldı ya da yetkiniz değişti; ilk şirkete geçildi."]);
  });

  it("Birleşik Rapor düğmesi: Finans Raporları yetkisi olan ve birden çok şirket görende; bağlantı iki şirketi de verir; arşivde ve öbürlerinde yok", async () => {
    const PDF = ["Birleşik Rapor - PDF", "/api/companies/report.pdf?inline=1"];
    const EXCEL = ["Birleşik Rapor - Excel", "/api/companies/report.xlsx"];
    const { client: finansli } = await kisi(side.server, api, "finansli-avukat", "avukat", { add: ["overview.view"] });
    const { client: finanssiz, id: finanssizId } = await kisi(side.server, api, "finanssiz-muhasebe", "muhasebe", { remove: ["overview.view"] });
    for (const user of (await must("kullanıcılar", api.get("/api/admin/users"))).filter(item => item.username === "finansli-avukat")) await kutu(api, user.id, [BIR, iki]);
    await kutu(api, finanssizId, [BIR, iki]);
    for (const [ad, client, var_] of [["yönetici", api, true], ["muhasebe", kisiler["muhasebe-ikisi"].client, true], ["finanslı avukat", finansli, true], ["finanssız muhasebe", finanssiz, false], ["avukat", kisiler["avukat-ikisi"].client, false], ["personel", kisiler["personel-ikisi"].client, false], ["tek şirketli muhasebe", kisiler["muhasebe-bir"].client, false], ["dokunulmamış muhasebe", kisiler["muhasebe-dokunulmamis"].client, false]]) {
      const cizim = await sirketKutusu(client);
      assert.match(cizim.html, /hof-session-list/, ad);
      assert.deepEqual(cizim.rapor, var_ ? [PDF, EXCEL] : [], ad);
      assert.equal(cizim.html.includes("Birleşik Rapor"), var_, ad);
      assert.equal((await client.get(PDF[1])).status, var_ || !/avukat|personel|finanssız/.test(ad) ? 200 : 403, `${ad}: sunucu yetkiyi kendisi denetler`);
    }
    assert.deepEqual((await sirketKutusu(kisiler["muhasebe-ikisi"].client, { arsiv: "2025" })).rapor, []);
    // Kutu 002'yi gösterirken de rapor iki şirketi verir.
    const client = kisiler["muhasebe-ikisi"].client;
    await must("002'ye geç", client.post("/api/companies/select", { id: iki }));
    const pdf = pdfText((await client.raw("GET", PDF[1])).buffer);
    assert.match(pdf.replace(/\s+/g, " "), /001 · .*002 · İkinci Şirket/);
    const excel = xlsxSheets((await client.raw("GET", EXCEL[1])).buffer);
    assert.match(JSON.stringify(excel), /001 · [\s\S]*002 · İkinci Şirket[\s\S]*TOPLAM/);
  });
});

describe("'arşivde' notu", { concurrency: false }, () => {
  it("devirden sonra Avukat ve Personel, muhasebenin gördüğü cümleyi görür; devredilmemiş şirkette, devirden önce ve devir geri alınınca yok; dönem kilidi kapalı kalır", { timeout: 300_000 }, async () => {
    const s = saat("2026-11-01");
    const side = await boot({ log: createLogger("silent"), now: s.now });
    try {
      const { api } = side;
      const sirket = (await must("002", api.post("/api/companies", { name: "Devreden" }))).company;
      const cari = (await must("cari", api.post(`${W}/accounts?hofCompany=${sirket.id}`, { name: "Müşteri", type: "customer" }))).id;
      await must("borç", api.post(`${W}/accounts/${cari}/entries?hofCompany=${sirket.id}`, { kind: "debt", amount: 100, date: "2026-11-01" }));
      const roller = {};
      for (const role of ["muhasebe", "avukat", "personel"]) {
        const k = await kisi(side.server, api, role, role);
        await kutu(api, k.id, [BIR, sirket.id]);
        roller[role] = { client: k.client, not: await arsivNotu(k.client, sirket.id), bir: await arsivNotu(k.client, BIR) };
        assert.equal(await roller[role].not.oku(), null, `${role} devirden önce`);
      }
      s.gun("2027-01-05");
      await devret(api, sirket.id, "2026-12-31");
      const cumle = "|Bu dönemin 31.12.2026 ve öncesine düşen hareketleri 2026 arşivinde: 2026 yılı 31.12.2026 tarihinde devredildi; burada o günlerden yalnız devir açılışı görünür.||Arşivi Aç|";
      for (const [role, { client, not, bir }] of Object.entries(roller)) {
        not.tazele(); // açık pencere: devirden sonra canlı bağlantı yenilenir
        assert.equal(await not.oku(), cumle, role);
        assert.equal(await (await arsivNotu(client, sirket.id)).oku(), cumle, `${role} yeni pencere`);
        assert.equal(await bir.oku(), null, `${role} devredilmemiş 001`);
        assert.equal((await client.get(`${W}/ledger/lock?hofCompany=${sirket.id}`)).status, role === "muhasebe" ? 200 : 403, `${role} dönem kilidi`);
        assert.equal(not.istek.includes("/api/workspace/ledger/lock"), role === "muhasebe", `${role} yetkisi olmayan adrese istek atmaz`);
      }
      await geriAl(api, { company: sirket.id, code: sirket.code });
      for (const [role, { not }] of Object.entries(roller)) {
        not.tazele();
        assert.equal(await not.oku(), null, `${role} geri alınınca`);
      }
    } finally {
      await side.server.close();
    }
  });
});

describe("telefon", { concurrency: false }, () => {
  it("kutusu boşaltılınca son özet hemen yenilenir ve şirketsiz olur; telefon oturumu da şirketsizdir; ekran ne olduğunu yazar", { timeout: 120_000 }, async () => {
    const ofis = await mobilOfis();
    try {
      await must("cari", ofis.api.post(`${W}/accounts`, { name: "BİRİNCİNİN CARİSİ", type: "customer" }));
      const { client, id } = await kisi(ofis.server, ofis.api, "saha", "personel");
      const telefon = await ofis.esle("saha", "Personel-2026!");
      assert.equal((await ofis.sync.uploadNow()).ok, true);
      const oku = async () => { const r = await ofis.ozet(telefon); assert.equal(r.status, 200, r.text); return r.veri; };
      assert.deepEqual(Object.keys((await oku()).sirketler), [BIR], "dokunulmamış kişi 001'i görür");
      await kutu(ofis.api, id, []);
      await ofis.sync.idle();
      const son = await oku();
      assert.deepEqual([son.sirketler, son.oturum?.companies ?? []], [{}, []]);
      assert.doesNotMatch(JSON.stringify(son), /BİRİNCİNİN/);
      const oturum = await must("mobil oturum", client.get("/api/mobil/session"));
      assert.deepEqual([oturum.company, oturum.companies], ["", []]);
      assert.deepEqual(yanit(await client.get("/api/mobil/accounts?limit=50&company=")), YOK);
      const ekran = readFileSync(new URL("../client/mobil/app.js", import.meta.url), "utf8");
      assert.match(ekran, /if\(!state\.companies\.length\)\{[^}]*data-no-company>Yetkili olduğunuz şirket yok; yöneticinize başvurun\./);
      assert.match(kaynak("hof-boot.js"), /if \(Array\.isArray\(me\.companies\) && !me\.companies\.length\) \{\s*html\.classList\.remove\("hof-booting"\);\s*return showNoCompany\(\);/);
    } finally {
      await ofis.close();
    }
  });
});
