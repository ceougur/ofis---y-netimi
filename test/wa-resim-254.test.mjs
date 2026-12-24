// 2.5.4 MI-2 — seçilen resimler ve işaretlenen kart bilgileri TEK görselde WhatsApp'a (iş emri: docs/devir/2.5.4-DEVAM/waresim-girdi.md §5-§6).
// Ekran hücreleri test/e2e/senaryo-wa-resim-254.mjs'te; burada: güvenlik satırı (21), işaretleri saklayan uçlar (15, 17, 20 ve 400'ler), dizgi bloğu ↔ onaylı dosya
// (4.000 tohumlu karışım), değer bloğu ↔ derlenmiş arayüz paketi (14), numara tablosu (19).
// Eski kodda (t254-taban) kırmızı: client/assets/hof-doc-share.js yok, uçlar 404, ana sayfanın güvenlik satırında frame-src yok.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import * as onayli from "./fixtures/wa-resim-dizgi-254.mjs";
import { numaraOku, numaraYazisi, pencereNumaralari } from "./fixtures/numara-okuyucular.mjs";
import { createUser, loginAdmin, startTestServer } from "./helpers.mjs";
import { allowedWhenReadOnly } from "../server/lib/license.mjs";

const ROOT = new URL("../", import.meta.url);
const MODUL = new URL("client/assets/hof-doc-share.js", ROOT);
const FIELDS = "/api/workspace/document-share/fields";
// Modüldeki iki işaret arasındaki saf blok, yalıtılmış ortamda (DOM ve HOF yok) çalıştırılır.
function blok(ad, disari) {
  assert.ok(existsSync(MODUL), "client/assets/hof-doc-share.js yok");
  const kaynakKod = readFileSync(MODUL, "utf8");
  const bas = kaynakKod.indexOf(`/* MI2-${ad}-BASLA */`);
  const son = kaynakKod.indexOf(`/* MI2-${ad}-BITIS */`);
  assert.ok(bas > 0 && son > bas, `MI2-${ad} işaretleri`);
  const ortam = vm.createContext({});
  vm.runInContext(`"use strict";${kaynakKod.slice(bas, son)}\n;globalThis.cikti = { ${disari.join(", ")} };`, ortam);
  return ortam.cikti;
}
const duz = value => JSON.parse(JSON.stringify(value)); // başka ortamın dizi / nesnesi

describe("MI-2 güvenlik satırı", () => {
  let server;
  before(async () => {
    server = await startTestServer();
  });
  after(async () => server?.close());
  it("blob: çerçeve yalnız ana sayfada; admin, mobil ve 404 değişmez; 'self' durur (PDF önizleme, yazdırma)", async () => {
    const csp = async yol => {
      const yanit = await fetch(`${server.base}${yol}`, { headers: { accept: "text/html" } });
      await yanit.arrayBuffer();
      return { durum: yanit.status, satir: yanit.headers.get("content-security-policy") || "" };
    };
    for (const yol of ["/", "/index.html"]) {
      const { durum, satir } = await csp(yol);
      assert.equal(durum, 200);
      assert.match(satir, /; frame-src 'self' blob:$/, yol);
      assert.match(satir, /frame-ancestors 'none'/);
      assert.match(satir, /connect-src 'self';/);
      assert.match(satir, /script-src 'self';/);
    }
    for (const [yol, beklenen] of [["/admin.html", 200], ["/mobil/index.html", 200], ["/olmayan-sayfa", 404]]) {
      const { durum, satir } = await csp(yol);
      assert.equal(durum, beklenen, yol);
      assert.match(satir, /default-src 'self'/, yol);
      assert.doesNotMatch(satir, /frame-src|frame-src[^;]*blob:/, yol);
    }
  });
});

describe("MI-2 işaretli alanlar", () => {
  let server;
  let admin;
  let ikinci;
  const oku = async (client, tab, ek = "") => {
    const yanit = await client.get(`${FIELDS}?tab=${encodeURIComponent(tab)}${ek}`);
    assert.equal(yanit.status, 200, JSON.stringify(yanit.data));
    return yanit.data.data ?? yanit.data;
  };
  const yaz = (client, body, ek = "") => client.put(`${FIELDS}${ek}`, body);
  before(async () => {
    server = await startTestServer();
    admin = await loginAdmin(server);
    ikinci = await createUser(server, admin, { username: "wapersonel", role: "personel" });
  });
  after(async () => server?.close());

  it("kayıt yoksa boş; kişi ve tablo başına ayrı saklanır; yinelenen ad bir kez, verilen sırayla", async () => {
    assert.deepEqual(await oku(admin, "Satılık"), { tab: "Satılık", fields: [] });
    const yanit = await yaz(admin, { tab: "Satılık", fields: ["ODA", "FİYAT", "ODA", "DEPOZİTO"] });
    assert.equal(yanit.status, 200, JSON.stringify(yanit.data));
    assert.deepEqual(yanit.data.data ?? yanit.data, { tab: "Satılık", fields: ["ODA", "FİYAT", "DEPOZİTO"] });
    assert.deepEqual((await oku(admin, "Satılık")).fields, ["ODA", "FİYAT", "DEPOZİTO"]);
    assert.deepEqual((await oku(ikinci, "Satılık")).fields, [], "başka kullanıcı");
    assert.deepEqual((await oku(admin, "Kiralık")).fields, [], "başka tablo");
    assert.equal((await yaz(ikinci, { tab: "Satılık", fields: ["SEMT"] })).status, 200, "belgeyi görebilen herkes (personel)");
    assert.deepEqual((await oku(admin, "Satılık")).fields, ["ODA", "FİYAT", "DEPOZİTO"], "öbür kişinin kaydı ezmez");
    assert.equal((await yaz(admin, { tab: "Satılık", fields: [] })).status, 200);
    assert.deepEqual((await oku(admin, "Satılık")).fields, [], "bütün işaretler kaldırılabilir");
  });

  it("her şirketin kendi kaydı vardır", async () => {
    const acilan = await admin.post("/api/companies", { name: "İkinci Emlak" });
    assert.equal(acilan.status, 200, JSON.stringify(acilan.data));
    const id = (acilan.data.data ?? acilan.data).company.id;
    assert.equal((await yaz(admin, { tab: "Portföy", fields: ["ODA"] })).status, 200);
    assert.deepEqual((await oku(admin, "Portföy", `&hofCompany=${encodeURIComponent(id)}`)).fields, []);
  });

  it("geçersiz gövde 400 ve hiçbir şey yazılmaz; oturumsuz 401; iz yazılmaz", async () => {
    assert.equal((await yaz(admin, { tab: "Sınır", fields: ["İLK"] })).status, 200);
    const uzun = "x".repeat(301);
    for (const govde of [
      { fields: ["A"] }, { tab: "", fields: ["A"] }, { tab: "  ", fields: ["A"] }, { tab: 5, fields: ["A"] },
      { tab: "Sınır" }, { tab: "Sınır", fields: "A" }, { tab: "Sınır", fields: { 0: "A" } }, { tab: "Sınır", fields: ["A", 5] }, { tab: "Sınır", fields: [null] },
      { tab: "Sınır", fields: Array.from({ length: 301 }, (_, i) => `K${i}`) }, { tab: "Sınır", fields: [uzun] },
    ]) assert.equal((await yaz(admin, govde)).status, 400, JSON.stringify(govde).slice(0, 80));
    assert.equal((await admin.get(FIELDS)).status, 400);
    assert.deepEqual((await oku(admin, "Sınır")).fields, ["İLK"]);
    const enCok = Array.from({ length: 300 }, (_, i) => `K${i}`.padEnd(300, "y"));
    assert.equal((await yaz(admin, { tab: "Sınır", fields: enCok })).status, 200, "300 öğe ve 300 harf sınırın içinde");
    assert.equal((await fetch(`${server.base}${FIELDS}?tab=X`)).status, 401);
    const izler = server.app.store.all("SELECT * FROM audit_events").filter(satir => /paylasim|document-share/.test(JSON.stringify(satir)));
    assert.equal(izler.length, 0);
    assert.ok(server.app.store.all("SELECT * FROM audit_events").length > 0, "iz tablosu okunuyor");
  });

  it("salt okunur lisansta yalnız bu tek uç yazabilir", () => {
    assert.equal(allowedWhenReadOnly(FIELDS), true);
    for (const yol of [`${FIELDS}/x`, "/api/workspace/document-share", "/api/workspace/documents/doc-1", "/api/workspace/cases/1/notes"]) assert.equal(allowedWhenReadOnly(yol), false, yol);
  });

  it("salt okunur çalışan sunucuda işaret kaydı 200, not ekleme 403", async () => {
    // Lisansı doğrulanmamış yeni kurulum salt okunur çalışır (lisans servisi yok).
    const kilitli = await startTestServer({ license: { enforce: true, machineId: "0123456789abcdef0123456789abcdef" }, fetchImpl: async () => { throw new Error("ağ yok"); } });
    try {
      const client = await loginAdmin(kilitli);
      const not = await client.post("/api/workspace/cases/2026%2F1/notes", { note: "deneme" });
      assert.equal(not.status, 403, JSON.stringify(not.data));
      const kayit = await yaz(client, { tab: "Satılık", fields: ["ODA"] });
      assert.equal(kayit.status, 200, JSON.stringify(kayit.data));
      assert.deepEqual((await oku(client, "Satılık")).fields, ["ODA"]);
    } finally {
      await kilitli.close();
    }
  });

  it("Tümünü Sıfırla işaretleri siler", async () => {
    assert.equal((await yaz(admin, { tab: "Satılık", fields: ["ODA", "FİYAT"] })).status, 200);
    const sirket = server.app.store.setting("office.name", "") || "";
    const liste = await admin.get("/api/companies");
    const ilk = (liste.data.data ?? liste.data).companies.find(item => item.code === "001");
    const sifir = await admin.post(`/api/companies/${ilk.id}/reset`, { mode: "all", confirm: "001", confirmation: "001", code: "001", password: "Test-Admin-2026!", name: ilk.name });
    assert.equal(sifir.status, 200, `${sirket} ${JSON.stringify(sifir.data)}`);
    assert.deepEqual((await oku(admin, "Satılık")).fields, []);
    assert.equal(server.app.store.all("SELECT key FROM settings WHERE key LIKE 'kart-paylasim.%'").length, 0);
  });
});

describe("MI-2 dizgi", () => {
  // Tohumlu üreteç (mulberry32): koşu tekrarlanabilir.
  const uretec = tohum => () => {
    tohum = (tohum + 0x6d2b79f5) | 0;
    let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  it("programdaki blok onaylı dosyayla 4.000 karışımda birebir aynı", () => {
    const { yerlestir, kaynak } = blok("YERLESIM", ["yerlestir", "kaynak"]);
    const r = uretec(254);
    const say = {};
    let fark = 0;
    for (let tur = 0; tur < 4000; tur += 1) {
      const n = tur % 40 === 0 ? 7 + Math.floor(r() * 4) : 1 + Math.floor(r() * 6); // büyük düzenler (arama pahalı) seyrek
      say[n] = (say[n] || 0) + 1;
      const resimler = Array.from({ length: n }, () => (r() < 0.5 ? { w: 1600 + Math.floor(r() * 2400), h: 900 + Math.floor(r() * 1500) } : { w: 700 + Math.floor(r() * 1500), h: 1000 + Math.floor(r() * 3500) }));
      const pay = r() * 1.6;
      const secenek = { uzun: r() < 0.7 ? 3200 : 1200 + Math.floor(r() * 2000), ekran: r() < 0.5 ? 1.9 : Math.max(0.9, 2.05 - pay), kirp: r() < 0.5 ? 0.2 : 0 };
      const a = duz(yerlestir(resimler, secenek));
      const b = duz(onayli.yerlestir(resimler, secenek));
      const ka = duz(a.kutu.map((q, i) => kaynak(resimler[i].w, resimler[i].h, q)));
      const kb = duz(b.kutu.map((q, i) => onayli.kaynak(resimler[i].w, resimler[i].h, q)));
      if (JSON.stringify([a, ka]) !== JSON.stringify([b, kb])) fark += 1;
    }
    assert.equal(fark, 0);
    assert.ok([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every(n => say[n] > 0), JSON.stringify(say));
  });
  it("iki yatay resim: 'Ekranı Doldur' açıkken iki yandan tam %10, kapalıyken 0; tek resim kırpılmaz", () => {
    const { yerlestir, kaynak } = blok("YERLESIM", ["yerlestir", "kaynak"]);
    const oran = (w, h, q) => {
      const [sx, sy, sw, sh] = kaynak(w, h, q);
      return [sx / w, (w - sx - sw) / w, sy / h, (h - sy - sh) / h].map(v => Number(v.toFixed(3)));
    };
    const iki = [{ w: 1600, h: 900 }, { w: 1600, h: 900 }];
    for (const q of yerlestir(iki, { kirp: 0.2 }).kutu) assert.deepEqual(oran(1600, 900, q), [0.1, 0.1, 0, 0]);
    for (const q of yerlestir(iki, { kirp: 0 }).kutu) assert.ok(oran(1600, 900, q).every(v => v <= 0.001));
    const [tek] = yerlestir([{ w: 1600, h: 900 }], { kirp: 0 }).kutu;
    assert.ok(oran(1600, 900, tek).every(v => v <= 0.001));
  });
});

describe("MI-2 tablodaki yazı", () => {
  const paketAdi = readdirSync(new URL("client/assets/", ROOT)).find(name => /^app-[0-9a-f]{10}\.js$/.test(name));
  const paket = readFileSync(new URL(`client/assets/${paketAdi}`, ROOT), "utf8");
  const islev = ad => {
    const bas = paket.indexOf(`function ${ad}(`);
    assert.ok(bas >= 0, `pakette ${ad} yok`);
    let derinlik = 0;
    for (let i = paket.indexOf("{", bas); i < paket.length; i += 1) {
      if (paket[i] === "{") derinlik += 1;
      else if (paket[i] === "}" && --derinlik === 0) return paket.slice(bas, i + 1);
    }
    throw new Error(`${ad} kapanmıyor`);
  };
  it("sütun türü ve hücre yazısı derlenmiş paketle aynı (başlık × değer çaprazı)", () => {
    const bizim = blok("DEGER", ["cT", "hfCell"]);
    const ortam = vm.createContext({});
    const kimlik = paket.match(/const hofIdHeader=.*?;(?=function cT\()/)[0];
    vm.runInContext(`${kimlik}${["od", "T0", "sT", "oT", "cT", "hf", "hfCell"].map(islev).join("\n")};globalThis.cikti={cT,hfCell}`, ortam);
    const paketinki = ortam.cikti;
    const basliklar = ["FİYAT", "DEPOZİTO", "ODA", "TELEFON", "Borçlu Telefon", "Ev Sahibi", "İLAN TARİHİ", "Kira Bedeli", "AİDAT", "M²", "KAT", "Ödeme No", "AÇIKLAMA", "IBAN", "Vade", "maaş"];
    const degerler = ["4750000", "4.750.000", "4750000,5", "25000.00", "-300", "25000", "3+1", "5001112233", "0500 111 22 33", "22.12.2026", "15 Mart 2027", "12.500 TL", "₺1.250", "Satılık  Daire\n Merkez", "", "12345678950", "Depozito 2 kira", "145 / 125"];
    let adet = 0;
    const turler = new Set();
    for (const ad of basliklar)
      for (const deger of degerler)
        for (const sutun of [[deger].filter(Boolean), degerler.slice(0, 6), [deger, deger, "metin"].filter(Boolean), []]) {
          const tur = bizim.cT(ad, sutun);
          turler.add(tur);
          assert.equal(tur, paketinki.cT(ad, sutun), `${ad} türü`);
          assert.equal(bizim.hfCell(deger, tur), paketinki.hfCell(deger, tur), `${ad} = ${deger}`);
          adet += 1;
        }
    assert.equal(adet, basliklar.length * degerler.length * 4);
    assert.deepEqual([...turler].sort(), ["date", "money", "number", "text"]);
    assert.equal(bizim.hfCell("4750000", bizim.cT("FİYAT", ["4750000", "3200000"])), "4.750.000,00");
    assert.equal(bizim.hfCell("25000", bizim.cT("DEPOZİTO", ["25000", "18000"])), "25.000,00", "2.5.5 E7");
    assert.equal(bizim.hfCell("2500000", bizim.cT("SATIŞ", ["2500000", "1800000"])), "2500000", "SATIŞ biçimlenmez");
  });
});

describe("MI-2 numaralar", () => {
  const TR = "905001112233";
  const tablo = [
    ["0500 111 22 33 - 0500 444 55 66", [TR, "905004445566"]],
    ["0500 111 22 33  0500 444 55 66", [TR, "905004445566"]],
    ["0500 111 22 33\n0500 444 55 66", [TR, "905004445566"]],
    ["1. 0500 111 22 33", [TR]],
    ["+90 0500 111 22 33", [TR]],
    ["0500 111 22 33 dahili 5", [TR]],
    ["Örnek Kişi (eşi 0500 777 88 99)", ["905007778899"]],
    ["+49 1512 3456789", ["4915123456789"]],
    // '00' ile başlayan yazıdan pencere numara önermez (karar BM-254-YURTDISI: kartta yalnız '+' ülke kodudur); 'Kime?' kutusu tanır (aşağıda).
    ["0049 1512 3456789", []],
    ["+1 (505) 123-4567", ["15051234567"]],
    ["+47 912 34 567", ["4791234567"]],
    ["+500 111 22 33", [TR]],
    ["+5001112233", [TR]],
    ["00500 111 22 33", []],
    ["+53 5001 1122", ["5350011122"]],
    ["+0500 111 22 33", [TR]],
    ["Randevu 09:00 0500 111 22 33", [TR]],
    ["1.250,00 0500 111 22 33", [TR]],
    ["+49 1512 3456789 - 0500 111 22 33", ["4915123456789", TR]],
    ["10500111223", []],
    ["15001112233", []],
    ["0500 111 22 333", []],
    ["0212 555 44 33", []],
    // Tablonun dışındaki yazılışlar (aynı kuraldan).
    ["905001112233", [TR]],
    ["0090 500 111 22 33", [TR]],
    ["(0500) 111 22 33", [TR]],
    ["5001112233", [TR]],
    ["0500 111 22 33 / +90 500 111 22 33", [TR]],
    ["0500 111 22 33 - +49 1512 3456789", [TR, "4915123456789"]],
    ["+49 1512 3456789 0500 111 22 33", ["4915123456789", TR]],
    ["+49 1512 3456789 0212 555 44 33", ["4915123456789"]],
    ["3+1 0500 111 22 33", [TR]],
    ["+1234567", []],
    ["+1234567890123456", []],
    ["", []],
  ];
  it("karttaki yazılardan bulunan numaralar (iş emri 3.10 tablosu)", () => {
    for (const [yazi, beklenen] of tablo) assert.deepEqual(pencereNumaralari(yazi), beklenen, JSON.stringify(yazi));
    assert.deepEqual(pencereNumaralari(null), []);
    assert.equal(numaraYazisi(TR), "0500 111 22 33");
    assert.equal(numaraYazisi("4915123456789"), "+4915123456789");
  });
  it("'Kime?' kutusu: geçen numara ya da görünür neden", () => {
    for (const yazi of ["0500 111 22 33", "5001112233", "+90 500 111 22 33", "905001112233", "0090 500 111 22 33", "+90 0500 111 22 33", "+0500 111 22 33", "+500 111 22 33", "00500 111 22 33"]) assert.deepEqual(duz(numaraOku(yazi)), { no: TR }, yazi);
    assert.deepEqual(duz(numaraOku("+4915123456789")), { no: "4915123456789" });
    assert.deepEqual(duz(numaraOku("0049 1512 3456789")), { no: "4915123456789" });
    assert.deepEqual(duz(numaraOku("+53 5001 1122")), { no: "5350011122" });
    const neden = {
      "": "Kime? kutusuna cep telefonu yazın.",
      "   ": "Kime? kutusuna cep telefonu yazın.",
      "0212 555 44 33": "Sabit hat; WhatsApp cep numarası ister.",
      "+90 212 555 44 33": "Sabit hat; WhatsApp cep numarası ister.",
      "49 1512 3456789": "Yurt dışı numarasının başına + ve ülke kodunu yazın.",
      "0500 111 22 3": "Numara eksik ya da fazla haneli.",
      "0500 111 22 333": "Numara eksik ya da fazla haneli.",
      "+49 151": "Numara eksik ya da fazla haneli.",
      "+1234567890123456": "Numara eksik ya da fazla haneli.",
      "abc": "Numara eksik ya da fazla haneli.",
    };
    for (const [yazi, hata] of Object.entries(neden)) assert.deepEqual(duz(numaraOku(yazi)), { hata }, JSON.stringify(yazi));
    // Düğmenin kutuya yazdığı her zaman geri okunur.
    for (const no of [TR, "4915123456789", "15051234567", "5350011122", "4791234567"]) assert.deepEqual(duz(numaraOku(numaraYazisi(no))), { no });
  });
});
