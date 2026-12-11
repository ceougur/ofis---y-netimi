// 2.5.2 D5 TUR 1 — Yıl Sonu Devri ekranlarının SAF kısmı (client/assets/hof-devir.js, D5-SAF-BASLA … D5-SAF-BITIS) ve arşiv kipinin istek adresi (client/assets/hof-core.js HOF.apiUrl).
// Kaynak metinden node:vm ile yüklenir (tarayıcısız; DOM yok). Sunucunun GERÇEK ileti kurucuları (server/lib/devir/iletiler.mjs, preflight.mjs) çağrılır; elle yazılmış ileti yok.
// ÇALIŞIYOR MU: (1) sunucunun ürettiği her devir iletisi (takas, uygulama, Geri Al, bakım kapısı, ön izleme reddi, KDV) dört alanıyla çizilir, iç kod ekrana çıkmaz, Nereye her hedef için
//   tıklanabilir (DEVIR_TARGETS'in her hedefi eşlenmiş); (2) durduran neden varken İleri / Devri Başlat kapalı ve nedeni görünür cümle; (3) 'bu dönem arşivde' notu yalnız dönemin başı devir
//   tabanına (K) düştüğünde, devirsiz dosyada ve arşiv kipinde hiç; (4) Geri Al düğmesi kod + GERİ AL + parola + gerekçe + (kayıt varsa) ikinci onay olmadan kapalı; (5) arşiv kipinde her şirket
//   isteğine hofArchive eklenir, ortak yollara eklenmez, arşivsiz pencerede adres BAYT BAYT eskisi gibi.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Not için 'from >= K' yerine 'from > K' ya da 'to' ile karşılaştıran kod: from = K (31.12.2026) not VERMELİ, from = 01.01.2027 VERMEMELİ, from = 01.12.2026 / to = 31.01.2027 kısmi
//     cümle — üç veri üç yanlışı ayırır (K dahil / hariç; to'ya bakan kod 01.12–31.01'de 'tamamı' der).
//   - Arşiv yılını her zaman K'nin yılı diye yazan kod: arşivler [2025, 2026] iken from = 01.03.2025 → 2025 beklenir (K yılı 2026 olurdu).
//   - Yoklamayı görünürlükten bağımsız yapan kod: 1000 / 5000 ayrı beklenir.
//   - İleri'yi yalnız 'durdurur' sayısına bakmadan açan kod: önizleme sürerken / hatalıyken / 1 neden varken kapalı, nedeni ayrı cümle.
//   - Geri Al'da ikinci onayı her zaman isteyen ya da hiç istemeyen kod: toplam 0 → açık, toplam 3 → kapalı (cümlede 3).
//   - Kod alanını gösteren ya da Nereye'yi düz metin yazan kod: her iletide kod metinde aranır; hedefli her iletide data-devir-git = hedef.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";
import {
  DEVIR_TARGETS,
  DEVIR_TAKAS_KODLARI,
  DEVIR_GERI_AL_KODLARI,
  DEVIR_UYGULAMA_KODLARI,
  devirTakasIletisi,
  devirGeriAlIletisi,
  devirUygulamaIletisi,
  bakimKapisiIletisi,
  onIzlemeReddiIletisi,
  beklenmeyenHataIletisi,
  onIzlemeBayatIletisi,
} from "../server/lib/devir/iletiler.mjs";
import * as preflightModule from "../server/lib/devir/preflight.mjs";
const { kdvMahsupsuzIletisi } = preflightModule;
import { PERMISSIONS } from "../server/lib/permissions.mjs";

// Dosya okunamazsa (eski kod) her saf test bu nedenle düşer; apiUrl bölümü kendi nedeniyle ayrıca koşar.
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
  const box = { Intl, URLSearchParams };
  vm.runInNewContext(`${SRC.slice(start, end)}\nthis.D5 = D5;`, box);
  return box.D5;
}
const D5 = loadD5();
// vm başka bir "realm": nesne / dizi karşılaştırması JSON üzerinden.
const plain = value => JSON.parse(JSON.stringify(value));
const text = html => String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

// Sunucunun ürettiği bütün iletiler (ayrıntısız — alanlar yine dolu gelir; eksik değer sunucunun kendi testinde).
function butunIletiler() {
  const list = [];
  for (const kod of DEVIR_TAKAS_KODLARI) list.push(devirTakasIletisi(kod, {}));
  for (const kod of DEVIR_GERI_AL_KODLARI) list.push(devirGeriAlIletisi(kod, {}));
  for (const kod of DEVIR_UYGULAMA_KODLARI) list.push(devirUygulamaIletisi(kod, {}));
  list.push(bakimKapisiIletisi({ label: "001 · Deneme", reason: "devir" }), bakimKapisiIletisi({ label: "001 · Deneme", reason: "devri-geri-al" }, { yenidenBaslatma: true }));
  for (const code of ["DEVIR_K_31_ARALIK", "DEVIR_K_GELECEK", "DEVIR_SECENEK", "bilinmeyen"]) list.push(onIzlemeReddiIletisi(code, { cutoff: "2026-11-30", today: "2027-01-05" }));
  list.push(beklenmeyenHataIletisi(), onIzlemeBayatIletisi({ onIzlemeAni: "2027-01-05T09:00:00.000Z" }));
  list.push(kdvMahsupsuzIletisi([{ ay: "2026-12", fark: 18000, kilitli: false }]));
  // 2.5.2 KTA-2 (b) — S-DKD2-2 = A: mahsuptan sonra değişmiş KDV ayı (durdurur) ve önceki yılın ayı (uyarı) da ekranda dört alanla (yardımcı yoksa — eski kod — atlanmaz, katalog eksik kalır).
  if (preflightModule.kdvMahsupSonrasiIletisi) {
    const row = { ay: "2026-11", eskiHesaplananMinor: 180000, hesaplananMinor: 198000, eskiIndirilecekMinor: 0, indirilecekMinor: 0, kilitli: true, sonrakiMahsuplar: ["2026-12"] };
    list.push(preflightModule.kdvMahsupSonrasiIletisi([row]), preflightModule.kdvMahsupSonrasiIletisi([{ ...row, ay: "2025-11", kilitli: false, sonrakiMahsuplar: [] }], { onceki: true }));
  }
  return list;
}

describe("D5 saf — sunucunun ileti kataloğu ekranda dört alanla", () => {
  const all = butunIletiler();
  it("katalog boş değil (gerçek kurucular)", () => {
    assert.ok(all.length >= 20, `ileti sayısı ${all.length}`);
  });
  for (const ileti of all) {
    it(`${ileti.baslik || ileti.kod}: dört alan, iç kod yok, Nereye bağlantı`, () => {
      const html = D5.iletiHtml(ileti);
      const plain = text(html);
      assert.ok(plain.includes(ileti.baslik), "başlık yok");
      assert.ok(plain.includes("Ne Oldu") && plain.includes(ileti.neOldu.slice(0, 30)), "Ne Oldu yok");
      assert.ok(plain.includes(ileti.seviye === "uyarir" ? "Neden Önemli" : "Neden Duruyor"), "Neden başlığı yok");
      assert.ok(plain.includes("Ne Yapmalı"), "Ne Yapmalı yok");
      for (const step of ileti.neYapmali) assert.ok(plain.includes(D5.esc(step).slice(0, 25)) || plain.includes(step.slice(0, 25)), `adım yok: ${step}`);
      // İç kod: tireli / iki noktalı makine adı ekranda hiç geçmez (tek sözcüklü kod, ör. "beklenmeyen", cümlenin olağan sözcüğü olabilir — o durumda kod alanı ayrıca aranır).
      if (/[-:]/.test(ileti.kod)) assert.ok(!html.includes(ileti.kod), `iç kod ekranda: ${ileti.kod}`);
      assert.ok(!/data-kod|>\s*kod\s*</i.test(html), "kod alanı çizilmiş");
      if (ileti.nereye?.hedef) {
        assert.ok(D5.hedefOf(ileti.nereye.hedef), `eşlenmemiş hedef ${ileti.nereye.hedef}`);
        assert.match(html, new RegExp(`data-devir-git="${ileti.nereye.hedef.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`), "Nereye tıklanabilir değil");
        assert.ok(plain.includes(ileti.nereye.ekran.replace(/&/g, "&amp;")) || plain.includes(D5.esc(ileti.nereye.ekran)), "ekran adı yok");
      }
    });
  }
  it("DEVIR_TARGETS'in her hedefi istemcide eşlenmiş (bağlantısız Nereye kalmaz)", () => {
    const eksik = Object.values(DEVIR_TARGETS).map(t => t.hedef).filter(h => !D5.hedefOf(h));
    assert.deepEqual(eksik, []);
  });
  it("ana ekran hedefinin adresi /?devirGit, yönetim hedefi /admin.html#sekme, sihirbaz adressiz", () => {
    assert.equal(D5.hedefAdresi("tax:vat-offset"), "/?devirGit=tax%3Avat-offset");
    assert.equal(D5.hedefAdresi("accounts", { kimlik: "acc-1" }), "/?devirGit=accounts&devirKayit=acc-1");
    assert.equal(D5.hedefAdresi("admin:period-lock"), "/admin.html#system");
    assert.equal(D5.hedefAdresi("admin:backups:devir"), "/admin.html#backups");
    assert.equal(D5.hedefAdresi("devir:wizard"), "");
    assert.equal(D5.hedefAdresi("yok:boyle"), "");
  });
  it("bilinmeyen hedef bağlantısız ekran adı; dört alansız ileti sunucunun cümlesi; boşsa Türkçe genel cümle", () => {
    assert.match(D5.iletiHtml({ baslik: "X", neOldu: "Bir şey oldu.", nereye: { ekran: "Bir Yer", hedef: "yok:boyle" } }), /data-devir-yer>Bir Yer</);
    assert.match(text(D5.iletiHtml({ metin: "Sunucunun cümlesi." })), /Sunucunun cümlesi\./);
    assert.match(text(D5.iletiHtml({})), /Nedeni sunucudan okunamadı/);
  });
  it("nedenler ve uyarılar iki ayrı başlık, sayılarıyla; hepsi birlikte", () => {
    const stop = [devirTakasIletisi(DEVIR_TAKAS_KODLARI[0], {}), devirUygulamaIletisi(DEVIR_UYGULAMA_KODLARI[0], {})];
    const warn = [{ ...beklenmeyenHataIletisi(), seviye: "uyarir", baslik: "Bir Uyarı" }];
    const html = D5.nedenlerHtml(stop, warn);
    assert.equal((html.match(/data-devir-neden="durdurur"/g) || []).length, 2);
    assert.equal((html.match(/data-devir-neden="uyarir"/g) || []).length, 1);
    assert.match(text(html), /Devri Durduran Nedenler 2 .*Uyarılar 1/);
    assert.match(text(D5.nedenlerHtml([], [])), /Devri durduran neden yok\. .*Uyarı yok\./);
  });
  it("hata yanıtından nedenler: ileti.nedenler > nedenler > tek ileti > ileti metni", () => {
    const a = devirGeriAlIletisi(DEVIR_GERI_AL_KODLARI[0], {});
    assert.equal(D5.hataNedenleri({ data: { ileti: { nedenler: [a, a] } } }).length, 2);
    assert.equal(D5.hataNedenleri({ data: { nedenler: [a] } }).length, 1);
    assert.equal(D5.hataNedenleri({ data: { ileti: a } })[0], a);
    assert.equal(D5.hataNedenleri({ message: "Olmadı." })[0].metin, "Olmadı.");
  });
});

describe("D5 saf — adımlar ve İleri düğmesi", () => {
  const done = n => ({ state: "done", result: { onDenetim: { durdurur: Array.from({ length: n }, () => ({})) } } });
  it("Başlangıç: yıl seçilmeden kapalı", () => {
    assert.deepEqual(plain(D5.ileriDurumu(1, {})), { acik: false, neden: "Devredilecek bir yıl seçin." });
    assert.equal(D5.ileriDurumu(1, { cutoff: "2026-12-31" }).acik, true);
  });
  it("Ön Denetim: sürerken / hatalıyken / 1 neden varken kapalı, nedeni ayrı cümle; neden yoksa açık", () => {
    assert.match(D5.ileriDurumu(2, { preview: { state: "running" } }).neden, /sürüyor/);
    assert.match(D5.ileriDurumu(2, { preview: { state: "failed" } }).neden, /tamamlanamadı/);
    assert.equal(D5.ileriDurumu(2, { preview: done(1) }).neden, "Devri durduran 1 neden var. Hepsini giderip Yeniden Denetle'ye basın; ondan sonra devam edebilirsiniz.");
    assert.equal(D5.ileriDurumu(2, { preview: done(0) }).acik, true);
  });
  it("Seçenekler: Cari Bakiye Tipi seçilmeden kapalı; Ön İzleme: Denetle sürerken kapalı", () => {
    assert.equal(D5.ileriDurumu(3, {}).acik, false);
    assert.equal(D5.ileriDurumu(3, { option: "netBalance" }).acik, true);
    assert.match(D5.ileriDurumu(4, { preview: done(0), dene: "running" }).neden, /Denetim sürüyor/);
  });
  it("Onay: kutudaki kod şirket koduyla aynı değilse kapalı; aynıysa ön denetim koşulu yine geçerli", () => {
    assert.match(D5.ileriDurumu(5, { kod: "001", yazilanKod: "002", preview: done(0) }).neden, /şirket kodu \(001\)/);
    assert.equal(D5.ileriDurumu(5, { kod: "001", yazilanKod: " 001 ", preview: done(0) }).acik, true);
    assert.equal(D5.ileriDurumu(5, { kod: "001", yazilanKod: "001", preview: done(2) }).acik, false);
  });
  it("devredilecek yıllar: son arşivden sonraki geçmiş yıl sonları, en çok üç, en yenisi önce", () => {
    assert.deepEqual(plain(D5.devirYillari("2027-01-05", [])), ["2026-12-31", "2025-12-31", "2024-12-31"]);
    assert.deepEqual(plain(D5.devirYillari("2027-01-05", [2026])), []);
    assert.deepEqual(plain(D5.devirYillari("2028-02-01", ["2026"])), ["2027-12-31"]);
    assert.deepEqual(plain(D5.devirYillari("", [])), []);
  });
  it("adım adları yazım düzeninde ve beş adım", () => {
    assert.deepEqual(plain(D5.ADIMLAR), ["Başlangıç", "Ön Denetim", "Seçenekler", "Ön İzleme", "Onay"]);
  });
  it("aşama adları: bilinen aşama Türkçe, bilinmeyen genel cümle (iç ad ekrana çıkmaz); oran artan", () => {
    assert.equal(D5.asamaAdi("devir", "takas-canli"), "Yeni Yıl Devreye Alınıyor");
    assert.equal(D5.asamaAdi("devir", "boyle-bir-asama"), "Devir Sürüyor");
    assert.equal(D5.asamaAdi("geriAl", "geri-yukle"), "Devir Öncesi Yedeğe Dönülüyor");
    const oranlar = D5.ASAMALAR.devir.map(([kod]) => D5.asamaOrani("devir", kod));
    assert.ok(oranlar.every((value, index) => index === 0 || value > oranlar[index - 1]) && oranlar.at(-1) < 100);
  });
  it("yoklama: görünür sekmede 1 sn, gizli sekmede 5 sn", () => {
    assert.equal(D5.yoklamaAraligi(false), 1000);
    assert.equal(D5.yoklamaAraligi(true), 5000);
  });
});

describe("D5 saf — 'bu dönem arşivde' notu (K = 31.12.2026)", () => {
  const K = "2026-12-31";
  it("devirsiz dosyada ve arşiv kipinde hiç not yok", () => {
    assert.equal(D5.arsivNotu({ devirBase: "", from: "2026-01-01", to: "2026-12-31" }), null);
    assert.equal(D5.arsivNotu({ devirBase: K, from: "2026-01-01", to: "2026-12-31", arsivKipi: true }), null);
  });
  it("dönemin başı K'den sonra → not yok; K'nin kendisi → not var (K dahil)", () => {
    assert.equal(D5.arsivNotu({ devirBase: K, from: "2027-01-01", to: "2027-01-31" }), null);
    assert.ok(D5.arsivNotu({ devirBase: K, from: K, to: "2027-01-31" }));
  });
  it("dönemin tamamı K ve öncesi → 'hareketleri arşivde' cümlesi", () => {
    assert.deepEqual(plain(D5.arsivNotu({ devirBase: K, from: "2026-01-01", to: "2026-12-31", arsivYillari: [2026] })), {
      yil: "2026",
      metin: "Bu dönemin hareketleri 2026 arşivinde: 2026 yılı 31.12.2026 tarihinde devredildi.",
    });
  });
  it("K'yi aşan dönem → kısmi cümle (yalnız devir açılışı görünür)", () => {
    assert.equal(
      D5.arsivNotu({ devirBase: K, from: "2026-12-01", to: "2027-01-31" }).metin,
      "Bu dönemin 31.12.2026 ve öncesine düşen hareketleri 2026 arşivinde: 2026 yılı 31.12.2026 tarihinde devredildi; burada o günlerden yalnız devir açılışı görünür.",
    );
    assert.match(D5.arsivNotu({ devirBase: K, from: "", to: "" }).metin, /yalnız devir açılışı/);
  });
  it("iki arşiv varken dönemin yılının arşivi (2025 dönemi → 2025 arşivi), Tümü → son arşiv", () => {
    assert.equal(D5.arsivNotu({ devirBase: K, from: "2025-03-01", to: "2025-03-31", arsivYillari: [2026, 2025] }).yil, "2025");
    assert.equal(D5.arsivNotu({ devirBase: K, from: "2026-03-01", to: "2026-03-31", arsivYillari: [2025, 2026] }).yil, "2026");
    assert.equal(D5.arsivNotu({ devirBase: K, from: "", to: "", arsivYillari: [2025, 2026] }).yil, "2026");
  });
});

describe("D5 saf — Devri Geri Al düğmesi", () => {
  const onBilgi = toplam => ({ onay: { kod: "001", sozcuk: "GERİ AL" }, sonrakiKayit: { toplam } });
  const tam = { kod: "001", sozcuk: "geri al", parola: "x", gerekce: "Yanlış yıl" };
  it("nedenler varken kapalı", () => {
    assert.equal(D5.geriAlDurumu(tam, { ...onBilgi(0), nedenler: [{}] }).acik, false);
  });
  it("kod, GERİ AL (Türkçe büyük harf), parola, gerekçe sırayla istenir", () => {
    assert.match(D5.geriAlDurumu({ ...tam, kod: "002" }, onBilgi(0)).neden, /Şirket kodu \(001\)/);
    assert.match(D5.geriAlDurumu({ ...tam, sozcuk: "GERI AL" }, onBilgi(0)).neden, /GERİ AL yazın/);
    assert.equal(D5.geriAlDurumu({ ...tam, parola: "" }, onBilgi(0)).neden, "Parolanızı yazın.");
    assert.equal(D5.geriAlDurumu({ ...tam, gerekce: "ab" }, onBilgi(0)).neden, "Gerekçe en az 3 harf olmalı.");
    assert.equal(D5.geriAlDurumu(tam, onBilgi(0)).acik, true);
  });
  it("devirden sonra kayıt varsa ikinci onay (sayısıyla); yoksa istenmez", () => {
    assert.equal(D5.geriAlDurumu(tam, onBilgi(3)).neden, "Devirden sonra girilen 3 kaydın kaybolmasını kabul ettiğinizi işaretleyin.");
    assert.equal(D5.geriAlDurumu({ ...tam, ikinciOnay: true }, onBilgi(3)).acik, true);
  });
});

describe("D5 saf — Devir Raporu tablosu (ekran = PDF = Excel satırları)", () => {
  const rapor = {
    title: "Devir Raporu",
    headers: ["Bölüm", "Kod", "Ad", "Arşiv", "Yeni Yıl", "Fark"],
    types: ["text", "text", "text", "money", "money", "money"],
    rows: [
      ["Cari", "C1", "Ayşe", "1.200,00", "1.200,00", "0,00"],
      ["Nedenler", "Uzun Liste", "x".repeat(400), "", "", ""],
      ["", "TOPLAM", "", "1.200,00", "1.200,00", "0,00"],
    ],
  };
  it("her satır ve hücre ekranda, sıra aynı; uzun hücre kendi kaydırılabilir kutusunda; TOPLAM satırı işaretli", () => {
    const html = D5.raporHtml(rapor);
    assert.equal((html.match(/<tr/g) || []).length, 1 + rapor.rows.length);
    assert.equal((html.match(/class="hof-devir-uzun" tabindex="0"/g) || []).length, 1);
    assert.match(html, /<tr class="hof-rc-total">/);
    assert.ok(text(html).includes("x".repeat(400)), "uzun hücre kısaltılmış");
    assert.match(text(html), /3 satır\./);
  });
  it("rapor yoksa Türkçe cümle", () => {
    assert.match(D5.raporHtml(null), /Devir Raporu hazır değil/);
  });
});

describe("D5 — arşiv kipinin istek adresi (hof-core.js HOF.apiUrl)", () => {
  const core = readFileSync(new URL("../client/assets/hof-core.js", import.meta.url), "utf8");
  function load(search, pathname = "/", { companyId = "", datasetKey = "" } = {}) {
    const start = core.indexOf("  HOF.datasetKey = HOF.datasetKey");
    const endMark = core.indexOf("return changed ?", start);
    const end = core.indexOf("};", endMark) + 2;
    assert.ok(start > 0 && endMark > start, "apiUrl kaynağı bulunamadı");
    const HOF = { companyId, datasetKey };
    const window = { location: { search, pathname, origin: "http://x", href: `http://x${pathname}${search}` } };
    vm.runInNewContext(core.slice(start, end), { HOF, window, URL, URLSearchParams });
    return HOF;
  }
  it("arşivsiz pencerede adres eskisi gibi (şirket parametresi yoksa dokunulmaz)", () => {
    const HOF = load("");
    assert.equal(HOF.archiveYear, "");
    assert.equal(HOF.apiUrl("/api/accounts?q=a"), "/api/accounts?q=a");
    const withCompany = load("", "/", { companyId: "002" });
    assert.equal(withCompany.apiUrl("/api/accounts"), "/api/accounts?hofCompany=002");
  });
  it("/?arsiv=2026 → her şirket isteğine hofArchive=2026; ortak yollara değil; yetki okuma listesine iner", () => {
    const HOF = load("?arsiv=2026");
    assert.equal(HOF.archiveYear, "2026");
    assert.equal(HOF.apiUrl("/api/accounts?q=a"), "/api/accounts?q=a&hofArchive=2026");
    assert.equal(HOF.apiUrl("/api/companies"), "/api/companies");
    assert.equal(HOF.apiUrl("/api/auth/me"), "/api/auth/me");
    assert.equal(HOF.apiUrl("/api/x?hofArchive=2025"), "/api/x?hofArchive=2025");
    assert.deepEqual(plain(HOF.archivePermissions(["accounts.view", "accounts.manage", "system.manage", "overview.view"])), ["accounts.view", "overview.view"]);
  });
  it("geçersiz yıl ya da Yönetim sayfası → arşiv kipi yok", () => {
    assert.equal(load("?arsiv=26").archiveYear, "");
    assert.equal(load("?arsiv=2026", "/admin.html").archiveYear, "");
    const HOF = load("?arsiv=abcd");
    assert.deepEqual(plain(HOF.archivePermissions(["accounts.manage"])), ["accounts.manage"]);
  });
  it("arşivde arşive giden yanıtların yazma bayrakları false (okuma bayrağı ve ortak yol yanıtı aynen); arşivsiz pencerede yanıt hiç değişmez", () => {
    const HOF = load("?arsiv=2026");
    const card = HOF.archiveReadOnly("/api/workspace/accounts/a1", { canManage: true, canCollect: true, canReport: true, rows: [{ canDelete: true, name: "x" }], nested: { meta: { canPlans: true } } });
    assert.deepEqual(plain(card), { canManage: false, canCollect: false, canReport: true, rows: [{ canDelete: false, name: "x" }], nested: { meta: { canPlans: false } } });
    assert.deepEqual(plain(HOF.archiveReadOnly("/api/license", { canStartTrial: true, canManage: true })), { canStartTrial: true, canManage: true });
    const plainHof = load("");
    const same = { canManage: true };
    assert.equal(plainHof.archiveReadOnly("/api/workspace/accounts/a1", same), same);
    assert.equal(same.canManage, true);
  });
  it("arşivin okuma yetkileri sunucunun yetki listesinde var ve hiçbiri yazma yetkisi değil", () => {
    const HOF = load("?arsiv=2026");
    for (const permission of HOF.ARCHIVE_READ_PERMISSIONS) {
      assert.ok(Object.hasOwn(PERMISSIONS, permission), `sunucuda yok: ${permission}`);
      assert.doesNotMatch(permission, /\.(manage|create|move|sell|collect|write|upload|send|cancel|transfer|settings|complete|doubtful|pos|commission|reconcile|accounts)$/);
    }
  });
});
