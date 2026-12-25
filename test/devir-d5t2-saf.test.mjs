// 2.5.2 D5 TUR 2 — Devri Yenile ekranının, düzeltme oturumu kipinin ve iki dar kontrol bulgusunun SAF kısmı (client/assets/hof-devir.js D5-SAF-BASLA … D5-SAF-BITIS;
// client/assets/hof-core.js oturum kipi). Tasarım: docs/devir/2.5.2-DEVAM/d5t2-tasarim.md. Kaynak metinden node:vm ile yüklenir (tarayıcısız); sunucunun GERÇEK ileti kurucuları,
// çakışma hesabı (server/lib/devir/renew.mjs renewConflicts) ve iş parçacığının aşama adları (kaynaktan okunur) kullanılır — elle yazılmış ileti / aşama listesi yok.
// ÇALIŞIYOR MU: (1) Devri Yenile'nin her iletisi dört alanla, iç kod gösterilmeden; (2) yenilemenin her aşaması (rota + iş parçacığı) adıyla, genel 'sürüyor' cümlesine düşmeden;
//   (3) çakışma listesi kimliksiz, tutarlar kuruşla, neden cümlesiyle; (4) C1: Denetle durunca İleri / Devri Başlat kapalı ve nedeni görünür; (5) F: Sıfırla'nın kilit cümlesi kilidin SON
//   hâline göre; (6) Türkçe yönelme eki ("31.12.2026'ya", "16:30'a kadar"); (7) oturum kipinde istekler oturuma gider (?hofArchive&yenile), arşivde ve arşivsiz pencerede değişmez.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Eki hep "'e" yazan ya da yalnız son rakama bakan kod: 2026 'ya, 2027 'ye, 2029 'a, 2030 'a (otuz), 2020 'ye (yirmi), 2000 'e (bin), 16:30 'a, 10:00 'a (on), 07:00 'ye (yedi) ayrı beklenir.
//   - Sıfırla cümlesini sunucunun 'unlocked' alanından (eski kilit) kuran kod: devirli dosyada kilit 31.03.2027 → 31.12.2026 iken 'kaldırıldı' derdi; burada 'indirildi' beklenir; kilit tabanda
//     kalınca (önce = sonra) BOŞ beklenir ('kaldı' ya da 'kaldırıldı' yanlış).
//   - C1'i yalnız 'running' için kapatan eski kod: dene "stopped" / "failed" iken İleri açık kalırdı — kapalı + cümle beklenir; dene yoksa ve "done" iken açık.
//   - Çakışma satırında kalem / cari kimliğini yazan kod: kimlik metinde aranır; tutar 'minor' olarak (80000) yazılırsa "800,00" bulunmaz.
//   - Oturum kipinde yenile parametresini her isteğe (ortak yollar dahil) ya da yalnız arşiv yılı uymadığında da ekleyen kod: /api/companies ve hofArchive=2025 ayrı denetlenir.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import { DEVIR_YENILE_KODLARI, devirYenileIletisi } from "../server/lib/devir/iletiler.mjs";
import { renewConflicts } from "../server/lib/devir/renew.mjs";

let SRC = "";
let YUK_HATASI = null;
try {
  SRC = readFileSync(new URL("../client/assets/hof-devir.js", import.meta.url), "utf8");
} catch (error) {
  YUK_HATASI = error;
}
function loadD5() {
  if (YUK_HATASI) return new Proxy({}, { get: () => assert.fail(`hof-devir.js yüklenemedi: ${YUK_HATASI.code || YUK_HATASI.message}`) });
  const start = SRC.indexOf("/* D5-SAF-BASLA */");
  const end = SRC.indexOf("/* D5-SAF-BITIS */");
  assert.ok(start > 0 && end > start, "hof-devir.js saf blok işaretleri bulunamadı");
  const box = { Intl, URLSearchParams, Date };
  vm.runInNewContext(`${SRC.slice(start, end)}\nthis.D5 = D5;`, box);
  return box.D5;
}
const D5 = loadD5();
const plain = value => JSON.parse(JSON.stringify(value));
const text = html => String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const fn = name => {
  assert.equal(typeof D5[name], "function", `hof-devir.js saf kısmında ${name} yok`);
  return D5[name];
};

describe("D5 TUR 2 saf — Devri Yenile iletileri dört alanla", () => {
  for (const kod of DEVIR_YENILE_KODLARI) {
    it(`yenile:${kod} dört alan, kod gizli`, () => {
      const ileti = devirYenileIletisi(kod, { yil: "2026", sirket: "002 · Deneme", kesim: "2026-12-31", tablolar: [{ tablo: "account_entries", adet: 2 }], cakisma: [], kalemler: [{ tur: "evrak" }], adet: 2, kirmizi: [] });
      const html = D5.iletiHtml(ileti);
      const shown = text(html);
      // 2.5.2 D5 TUR 3 (BİLEREK DEĞİŞTİ): D4c TUR 3'ün iki yeni iletisi (yeniden-baslatma, yeniden-baslatma-bekliyor) uyarı düzeyinde → ikinci alan 'Neden Önemli' (iletiHtml D5 TUR 1).
      const nedenBasligi = ileti.seviye === "uyarir" ? "Neden Önemli" : "Neden Duruyor";
      assert.ok(shown.includes("Ne Oldu") && shown.includes(nedenBasligi) && shown.includes("Ne Yapmalı") && shown.includes("Nereye"), shown);
      assert.ok(!shown.includes(ileti.kod), `iç kod ekranda: ${ileti.kod}`);
      assert.match(html, /data-devir-git="[^"]+"/, "Nereye tıklanabilir olmalı");
    });
  }
});

describe("D5 TUR 2 saf — yenilemenin aşamaları adıyla", () => {
  const worker = readFileSync(new URL("../server/lib/devir/devir-worker.mjs", import.meta.url), "utf8");
  const routes = readFileSync(new URL("../server/routes/devir.mjs", import.meta.url), "utf8");
  const renewPart = routes.slice(routes.indexOf("async function renewSwap"));
  const names = new Set(["basladi", "oturum", "bitir"]);
  for (const match of worker.matchAll(/(?:progress|step)\("([a-z-]+)"\)/g)) names.add(match[1]);
  for (const match of renewPart.slice(0, renewPart.indexOf("companies.updateArchive")).matchAll(/await step\("([a-z-]+)"\)/g)) names.add(`yenile-takas-${match[1]}`);
  it("kaynaktan okunan aşama listesi dolu", () => assert.ok(names.size >= 14, [...names].join(", ")));
  for (const name of names) {
    it(`aşama ${name} genel cümleye düşmez`, () => {
      const ad = fn("asamaAdi")("yenile", name);
      assert.notEqual(ad, "Devri Yenileme Sürüyor", name);
      assert.notEqual(ad, "Sürüyor", name);
      assert.ok(fn("asamaOrani")("yenile", name) > 0, name);
    });
  }
  it("bilinmeyen aşama iç adı göstermez", () => assert.equal(fn("asamaAdi")("yenile", "yenile-takas-bilinmeyen"), "Devri Yenileme Sürüyor"));
  it("yoklama: oturum 15 sn / gizli 60 sn; bitirme sürerken devrin aralığı", () => {
    const f = fn("yenileYoklamaAraligi");
    assert.deepEqual([f("oturum", false), f("oturum", true), f("running", false), f("running", true)], [15000, 60000, 1000, 5000]);
  });
});

describe("D5 TUR 2 saf — Türkçe yönelme eki", () => {
  const cases = [
    [1, "'e"], [2, "'ye"], [3, "'e"], [4, "'e"], [5, "'e"], [6, "'ya"], [7, "'ye"], [8, "'e"], [9, "'a"],
    [10, "'a"], [20, "'ye"], [30, "'a"], [40, "'a"], [50, "'ye"], [60, "'a"], [70, "'e"], [80, "'e"], [90, "'a"],
    [100, "'e"], [2000, "'e"], [2020, "'ye"], [2026, "'ya"], [2027, "'ye"], [2029, "'a"], [2030, "'a"], [0, "'a"],
  ];
  for (const [n, ek] of cases) it(`${n}${ek}`, () => assert.equal(fn("yonelmeEki")(n), ek));
  it("gün eki yılın okunuşuna göre", () => {
    assert.equal(fn("gunEki")("2026-12-31"), "31.12.2026'ya");
    assert.equal(fn("gunEki")("2027-12-31"), "31.12.2027'ye");
    assert.equal(fn("gunEki")(""), "");
  });
  it("saat: dakika 00 değilse dakikanın, 00 ise saatin okunuşu (yerel saat)", () => {
    const local = (h, m) => {
      const d = new Date(2027, 0, 5, h, m, 0);
      return d.toISOString();
    };
    assert.equal(fn("saatKadar")(local(16, 30)), "05.01.2027 16:30'a kadar");
    assert.equal(fn("saatKadar")(local(14, 5)), "05.01.2027 14:05'e kadar");
    assert.equal(fn("saatKadar")(local(10, 0)), "05.01.2027 10:00'a kadar");
    assert.equal(fn("saatKadar")(local(7, 0)), "05.01.2027 07:00'ye kadar");
    assert.equal(fn("saatKadar")(local(12, 46)), "05.01.2027 12:46'ya kadar");
    assert.equal(fn("saatKadar")(""), "");
    assert.equal(fn("saatKadar")("bozuk"), "");
  });
});

describe("D5 TUR 2 saf — C1: Denetle durunca İleri / Devri Başlat kapalı", () => {
  const preview = { state: "done", result: { onDenetim: { durdurur: [], uyarir: [] } } };
  for (const dene of ["stopped", "failed"]) {
    it(`dene ${dene}: 4. ve 5. adımda kapalı, nedeni görünür`, () => {
      const r4 = plain(D5.ileriDurumu(4, { preview, dene }));
      const r5 = plain(D5.ileriDurumu(5, { preview, dene, yazilanKod: "002", kod: "002" }));
      assert.equal(r4.acik, false);
      assert.equal(r5.acik, false);
      assert.match(r4.neden, /Denetle durdu/);
      assert.equal(r5.neden, r4.neden);
    });
  }
  it("Denetle hiç yapılmadıysa ya da tamamsa açık (Denetle isteğe bağlı)", () => {
    assert.equal(D5.ileriDurumu(4, { preview }).acik, true);
    assert.equal(D5.ileriDurumu(4, { preview, dene: "done" }).acik, true);
    assert.equal(D5.ileriDurumu(5, { preview, dene: "done", yazilanKod: "002", kod: "002" }).acik, true);
  });
  it("Denetle sürerken eski cümle", () => assert.match(D5.ileriDurumu(4, { preview, dene: "running" }).neden, /Denetim sürüyor/));
});

describe("D5 TUR 2 saf — F: Şirket Verisini Sıfırla'nın kilit cümlesi kilidin SON hâlini söyler", () => {
  const f = (once, sonra, devirBase) => fn("sifirlaKilitCumlesi")({ once, sonra, devirBase });
  it("devirli: kilit devir tabanına indi", () => assert.equal(f("2027-03-31", "2026-12-31", "2026-12-31"), "Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi."));
  it("devirli: kilit zaten tabandaydı → hiçbir şey", () => assert.equal(f("2026-12-31", "2026-12-31", "2026-12-31"), ""));
  it("devirsiz: kilit kalktı → kaldırıldı (eski cümle)", () => assert.equal(f("2027-03-31", "", ""), "Dönem kilidi (31.03.2027) kaldırıldı."));
  it("kilit yoktu, yok → hiçbir şey", () => assert.equal(f("", "", ""), ""));
});

describe("D5 TUR 2 saf — Devri Yenile başlatma düğmesi", () => {
  const f = (form, ikinciGerekli = false) => plain(fn("yenileDurumu")(form, { ikinciGerekli }));
  it("gerekçe kısa → kapalı", () => assert.equal(f({ gerekce: "ab", uyari: true }).acik, false));
  it("uyarı onaysız → kapalı", () => assert.match(f({ gerekce: "Aralık faturası", uyari: false }).neden, /onay kutusu/));
  it("ikinci onay gerekirken yok → kapalı", () => assert.match(f({ gerekce: "Aralık faturası", uyari: true }, true).neden, /ikinci onay/));
  it("hepsi tamam → açık", () => {
    assert.equal(f({ gerekce: "Aralık faturası", uyari: true }).acik, true);
    assert.equal(f({ gerekce: "Aralık faturası", uyari: true, ikinciOnay: true }, true).acik, true);
  });
});

describe("D5 TUR 2 saf — çakışma listesi (sunucunun renewConflicts çıktısı)", () => {
  const bonds = new Map([
    ["devir-2026-kalem-inv:F1", { minor: 40000, satirlar: [{ tablo: "account_entries", satir: "e1", alan: "invoice_id", tarih: "2027-01-10", minor: 40000, tur: "in" }] }],
    ["devir-2026-kalem-debt:D1", { minor: 15000, satirlar: [{ tablo: "invoice_offsets", satir: "o1", alan: "entry_id", tarih: "2027-01-12", minor: 15000, tur: "" }] }],
  ]);
  const oldItems = new Map([
    ["devir-2026-kalem-inv:F1", { cari: "cari-uuid-1", minor: 80000 }],
    ["devir-2026-kalem-debt:D1", { cari: "cari-uuid-2", minor: 20000 }],
  ]);
  const newItems = new Map([["devir-2026-kalem-inv:F1", { cari: "cari-uuid-1", minor: 30000 }]]);
  const list = renewConflicts({ bonds, oldItems, newItems });
  const html = fn("cakismaHtml")(list);
  const shown = text(html);
  it("iki çakışma (tutar düştü, kalem kalmadı)", () => assert.equal(list.length, 2));
  it("kimlik ekrana çıkmaz", () => {
    for (const id of ["devir-2026-kalem", "cari-uuid", "inv:F1", "debt:D1", "e1", "o1"]) assert.ok(!shown.includes(id), `${id} ekranda: ${shown}`);
  });
  it("tutarlar, türler, tarihler ve nedenler", () => {
    for (const part of ["10.01.2027 · Tahsilat", "12.01.2027 · Mahsup", "400,00", "800,00", "300,00", "150,00", "200,00", "Kalmadı", "Kalemin tutarı bağlı tutarın altına indi", "Düzeltmede bu kalem kalmadı"]) assert.ok(shown.includes(part), `${part} yok: ${shown}`);
  });
  it("boş liste → hiçbir şey", () => assert.equal(fn("cakismaHtml")([]), ""));
});

// 2.5.4 D1b tur 2: çakışma KULLANICININ düzeltmesindendir. unchangedItems = düzeltilmemiş tabandan bugünkü kodla çıkan kalemler; kalem yalnız sürüm farkıyla azaldıysa / kalktıysa bağ bozulmuş sayılmaz.
describe("D5 TUR 2 saf — çakışma yalnız düzeltmeden (sürüm farkı çakışma değildir)", () => {
  const K = "devir-2026-kalem-inv:F";
  const map = minor => new Map(minor === null ? [] : [[K, { cari: "c1", minor }]]);
  /** bag: kullanıcının kaleme bağladığı; eski: yeni yıldaki kalem; taban: aynı veriden bugünkü kod; yeni: düzeltmeden sonra. null = kalem yok. */
  const neden = ({ bag, eski, taban, yeni, cari = "c1" }) => {
    const newItems = map(yeni);
    if (newItems.has(K)) newItems.get(K).cari = cari;
    return renewConflicts({ bonds: new Map([[K, { minor: bag, satirlar: [] }]]), oldItems: map(eski), newItems, unchangedItems: map(taban) }).map(row => row.neden);
  };
  it("düzeltme yok, kalem sürüm farkıyla azaldı → çakışma yok", () => assert.deepEqual(neden({ bag: 100000, eski: 100000, taban: 70000, yeni: 70000 }), []));
  it("düzeltme yok, kalem sürüm farkıyla kalktı → çakışma yok", () => assert.deepEqual(neden({ bag: 30000, eski: 30000, taban: null, yeni: null }), []));
  it("sürüm farkının üstüne düzeltme de azalttı → tutar düştü", () => assert.deepEqual(neden({ bag: 60000, eski: 100000, taban: 70000, yeni: 50000 }), ["tutar-dustu"]));
  it("sürüm farkıyla azalan kalemi düzeltme kaldırdı → kalem yok", () => assert.deepEqual(neden({ bag: 60000, eski: 100000, taban: 70000, yeni: null }), ["kalem-yok"]));
  it("sürüm farkı yok, düzeltme azalttı → tutar düştü; bağ sığıyorsa çakışma yok", () => {
    assert.deepEqual(neden({ bag: 60000, eski: 100000, taban: 100000, yeni: 50000 }), ["tutar-dustu"]);
    assert.deepEqual(neden({ bag: 50000, eski: 100000, taban: 100000, yeni: 50000 }), []);
  });
  it("düzeltme kalemi başka cariye taşıdı → cari değişti", () => assert.deepEqual(neden({ bag: 10000, eski: 100000, taban: 100000, yeni: 100000, cari: "c2" }), ["cari-degisti"]));
  it("bağ, yeni yılda hiç yazılmamış kaleme gidiyorsa → kalem yok (eskisi gibi)", () => assert.deepEqual(neden({ bag: 10000, eski: null, taban: null, yeni: null }), ["kalem-yok"]));
});

describe("D5 TUR 2 saf — Nereye: Şüpheli Alacaklar cari kartının bölümüne iner", () => {
  it("accounts:doubtful", () => assert.deepEqual(plain(D5.hedefOf("accounts:doubtful")), { yer: "ana", ac: "cari", bolum: "supheli" }));
  it("reports:vade (2.5.5, 'Karşılığı Girilmemiş Ödeme'): Raporlar penceresinin Vade Takip sekmesi", () => assert.deepEqual(plain(D5.hedefOf("reports:vade")), { yer: "ana", ac: "vade-takip" }));
});

describe("D5 TUR 2 — düzeltme oturumu kipi (hof-core.js)", () => {
  const core = readFileSync(new URL("../client/assets/hof-core.js", import.meta.url), "utf8");
  function load(search, pathname = "/", { companyId = "" } = {}) {
    const start = core.indexOf("  HOF.datasetKey = HOF.datasetKey");
    const endMark = core.indexOf("return changed ?", start);
    const end = core.indexOf("};", endMark) + 2;
    assert.ok(start > 0 && endMark > start, "apiUrl kaynağı bulunamadı");
    const HOF = { companyId, datasetKey: "" };
    const window = { location: { search, pathname, origin: "http://x", href: `http://x${pathname}${search}` } };
    vm.runInNewContext(core.slice(start, end), { HOF, window, URL, URLSearchParams });
    return HOF;
  }
  const OTURUM = "?hofCompany=sirket-002&hofArchive=2026&yenile=yenile-2026-a411c124";
  it("oturum adresi tanınır; yıl ve şirket adresten", () => {
    const HOF = load(OTURUM, "/", { companyId: "sirket-002" });
    assert.deepEqual(plain(HOF.renewSession), { id: "yenile-2026-a411c124", year: "2026", company: "sirket-002" });
    assert.equal(HOF.archiveYear, "2026");
    assert.equal(HOF.archiveCompany, "sirket-002");
  });
  it("istekler oturuma gider; ortak yollar ve başka arşiv yılı değişmez", () => {
    const HOF = load(OTURUM, "/", { companyId: "sirket-002" });
    assert.equal(HOF.apiUrl("/api/accounts?q=a"), "/api/accounts?q=a&hofCompany=sirket-002&hofArchive=2026&yenile=yenile-2026-a411c124");
    assert.equal(HOF.apiUrl("/api/companies"), "/api/companies");
    assert.equal(HOF.apiUrl("/api/x?hofArchive=2025"), "/api/x?hofArchive=2025&hofCompany=sirket-002");
  });
  it("oturumda yazma yetkileri kalır (sunucu yine süzer); yazma bayrakları düşürülmez", () => {
    const HOF = load(OTURUM, "/", { companyId: "sirket-002" });
    assert.deepEqual(plain(HOF.archivePermissions(["accounts.view", "accounts.manage", "system.manage", "invoices.send"])), ["accounts.view", "accounts.manage"]);
    const value = { rows: [{ canManage: true }] };
    assert.equal(HOF.archiveReadOnly("/api/accounts", value), value);
    assert.equal(value.rows[0].canManage, true);
  });
  it("salt okunur arşivde yazma yetkisi yok, yenile parametresi yok; şirket adresten (&sirket=)", () => {
    const HOF = load("?arsiv=2026&sirket=sirket-002", "/", { companyId: "sirket-002" });
    assert.equal(HOF.renewSession, null);
    assert.equal(HOF.archiveCompany, "sirket-002");
    assert.deepEqual(plain(HOF.archivePermissions(["accounts.view", "accounts.manage"])), ["accounts.view"]);
    assert.ok(!HOF.apiUrl("/api/accounts").includes("yenile="));
  });
  it("geçersiz oturum kimliği, eksik şirket ya da Yönetim sayfası → oturum yok", () => {
    assert.equal(load("?hofCompany=sirket-002&hofArchive=2026&yenile=../x").renewSession, null);
    assert.equal(load("?hofArchive=2026&yenile=yenile-2026-a411c124").renewSession, null);
    assert.equal(load(OTURUM, "/admin.html").renewSession, null);
  });
  it("arşivsiz pencerede adres BAYT BAYT eskisi gibi", () => {
    const HOF = load("", "/", { companyId: "sirket-002" });
    assert.equal(HOF.renewSession, null);
    assert.equal(HOF.archiveCompany, "");
    assert.equal(HOF.apiUrl("/api/accounts?q=a"), "/api/accounts?q=a&hofCompany=sirket-002");
  });
});
