// 2.5.8 EKRAN paketi EKRANDAN: yanlış kişi, uyarı ve yanıltan küçükler (S-258-48, 15, 16, 42). Gerçek tıklama, insan hızında yazım.
//   1. ET-62 Kayda Git: aynı numara iki sekmede / iki sayfada, kaydı taşınmış ve silinmiş kişi; cari kartı, taksit kartı, görev penceresi, zil.
// DERS 59 (beklenen ↔ yanlış kod): 1 Can Ak ↔ numaranın ilk satırını açan Lale Uz; adı yarım karşılaştıran kod Can Akın'ı Can Ak sanır.
// Çalıştırma: npm run test:senaryo-kucuk-258
import { MODAL, UST, W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-kucuk-258");
const { api, must, ok, esit, shot } = o;
const YALNIZ = (process.env.YALNIZ || "").split(",").filter(Boolean);
const adim = (title, fn) => (YALNIZ.length && !YALNIZ.includes(title.split(".")[0]) ? null : o.adim(title, fn));
let page;

// ---------- 1. Kayda Git ----------
const ben = (await must("ben", api.get("/api/auth/me"))).id;
const tablo = (name, ...rows) => ({ name, matrix: [["Dosya No", "Müvekkil", "Durum"], ...rows.map(([no, kisi, durum = "Açık"]) => [no, kisi, durum])] });
const yukle = async (name, sheets, mode = "replace") => {
  const { stageId } = await must(name, api.post(`${W}/dataset/stage`, { kind: "excel", fileName: `${name}.xlsx`, sheets }));
  await must(`${name} onayı`, api.post(`${W}/dataset/commit`, { stageId, mode, name, confirm: true }));
};
const sayfa = async ad => (await must("sayfalar", api.get(`${W}/sessions`))).sessions.find(item => item.name === ad).key;
const KARSI = [["2026/39", "Can Akın"], ["2026/40", "Can Ak"], ["2026/41", "Ece Koç", "2026/42 ile bağlı"], ["2026/43", "Can Ak"], ["2026/44", "Can Ak"]];
await yukle("Dosyalar", [tablo("Bizim İşler", ["2026/12", "Nil Er"], ["2026/39", "Can Ak"], ["2026/40", "Lale Uz"], ["2026/42", "Oya Tan"], ["2026/44", "Lale Uz"]), tablo("Karşı Taraf", ...KARSI)]);
const dosyalar = (await must("sayfalar", api.get(`${W}/sessions`))).sessions.find(item => item.current).key;
const bagli = (name, no, title = `${no} · ${name}`) => o.cari(name, "customer", { caseKey: no, caseSource: dosyalar, caseTitle: title });
const can = await bagli("Can Ak", "2026/40", "Can Ak"); // Excel'den gelen bağda yalnız kişinin adı saklıdır
const canIki = (await must("ikinci Can Ak", api.post(`${W}/accounts`, { name: "Can Ak", type: "customer", registeredOn: "2026-09-01", caseKey: "2026/43", caseSource: dosyalar, caseTitle: "2026/43 · Can Ak", force: true, allowDuplicate: true }))).id;
const canAkin = await bagli("Can Akın", "2026/39");
const lale = await bagli("Lale Uz", "2026/44"); // 2026/40 Can Ak'ın cari kartına bağlı; bir kayda iki cari bağlanmaz
const oya = await bagli("Oya Tan", "2026/42");
const kart = async (name, no, total) => (await must(`${name} kartı`, api.post(`${W}/plans`, { name, total, registeredOn: "2026-09-01", caseKey: no, caseSource: dosyalar, caseTitle: `${no} · ${name}`, items: [{ dueDate: "2026-11-01", amount: total }] }))).id;
const canKart = await kart("Can Ak", "2026/40", 400);
const gorev = (title, caseKey, caseTab, ek = {}) => must(title, api.post(`${W}/tasks`, { title, caseKey, caseTab, assigneeId: ben, priority: "normal", ...ek }));
await gorev("Can'ı ara", "2026/40", "Karşı Taraf", { priority: "urgent" });
await gorev("Lale'yi ara", "2026/40", "Bizim İşler", { dueDate: "2026-11-06" });

const secili = () => page.evaluate(() => (document.querySelector(".dynamic-table tr.selected")?.innerText || "").replace(/\s+/g, " ").trim());
const NIL = "2026/12 Nil Er Açık";
/** Her denemeden önce ilk sekmede başka bir kayıt seçilir: açılmayan kayıt "Nil Er" olarak görünür. */
const nilSec = async () => {
  await o.kapat();
  await page.evaluate(() => void window.HOF.selectTab("Bizim İşler"));
  await page.waitForTimeout(400);
  await page.click('.dynamic-table tbody tr:has-text("Nil Er") td:nth-child(2)');
  await page.waitForTimeout(200);
};
/** Düğmeye basar; dönüş: çıkan soru ("" yoksa). Soru varsa yanıt verilmeden döner. */
const git = async secici => {
  await page.click(secici);
  await page.waitForTimeout(1300);
  return o.metin(UST);
};
const yanit = async cevap => {
  await page.click(`${UST} [data-answer="${cevap}"]`);
  await page.waitForTimeout(1300);
};
const cariden = async id => {
  await o.kart(id);
  return git(`${UST} [data-act="reveal"]`);
};
const karttan = async id => {
  await o.kapat();
  await page.evaluate(value => void window.HOF.plans.open(value), id);
  await page.waitForSelector(`${UST} [data-act="reveal"]`);
  return git(`${UST} [data-act="reveal"]`);
};
const gorevden = async title => {
  await o.kapat();
  await page.evaluate(() => void window.HOF.workspace.openTasks("mine"));
  await page.waitForSelector(`${UST} .hof-list-item`);
  return git(`${UST} .hof-list-item:has-text("${title}") [data-go]`);
};
const zilden = async title => {
  await o.kapat();
  await page.click(".top-actions .icon-button");
  await page.waitForSelector(`${UST} .hof-alert-list li`);
  return git(`${UST} .hof-alert-list li:has-text("${title}") [data-go]`);
};
const yenile = async () => {
  await page.reload();
  await page.waitForFunction(() => window.HOF?.data?.rows?.length && window.HOF?.accounts?.open && window.HOF?.workspace?.openTasks, null, { timeout: 30000 });
  await page.waitForTimeout(900);
};

try {
  page = await o.giris();
  await page.waitForFunction(() => window.HOF?.data?.rows?.length, null, { timeout: 20000 });

  await adim("1. Kayda Git doğru kişiyi açar", async () => {
    const acar = async (ad, basis, beklenen) => {
      await nilSec();
      const soru = await basis();
      esit([soru, await secili()], ["", beklenen], ad);
    };
    await acar("Can Ak'ın cari kartından (numara iki sekmede)", () => cariden(can), "2026/40 Can Ak Açık");
    await shot("1-can-ak");
    await acar("Lale Uz'un cari kartından", () => cariden(lale), "2026/44 Lale Uz Açık");
    await acar("aynı adlı ikinci Can Ak'tan", () => cariden(canIki), "2026/43 Can Ak Açık");
    await acar("Can Akın'dan (aynı numarada adı benzeyen Can Ak var)", () => cariden(canAkin), "2026/39 Can Akın Açık");
    await acar("Can Ak'ın taksit kartından", () => karttan(canKart), "2026/40 Can Ak Açık");
    await acar("Can Ak'ın görevinden", () => gorevden("Can'ı ara"), "2026/40 Can Ak Açık");
    await acar("Lale'nin görevinden", () => gorevden("Lale'yi ara"), "2026/40 Lale Uz Açık");
    await acar("zilde Can Ak'ın acil görevinden", () => zilden("Can'ı ara"), "2026/40 Can Ak Açık");
    await acar("zilde Can Ak'ın geciken taksitinden", () => zilden("Can Ak"), "2026/40 Can Ak Açık");

    // Lale'nin satırı Excel'den çıktı; Oya'nın numarası da yok, ama başka kaydın hücresinde geçiyor.
    await yukle("Dosyalar", [tablo("Bizim İşler", ["2026/12", "Nil Er"], ["2026/39", "Can Ak"]), tablo("Karşı Taraf", ...KARSI)]);
    await yenile();
    const sorar = async (ad, basis, parca, no = "2026/40") => {
      await nilSec();
      const soru = await basis();
      ok(soru.includes(parca) && soru.includes(`Bu numara şimdi “Karşı Taraf” sekmesinde “${no} · Can Ak” olarak duruyor. Açılsın mı?`), `${ad}: ${soru}`);
      await shot(`1-soru-${ad.slice(0, 4).trim()}`);
      esit(await secili(), NIL, `${ad}: soru yanıtlanmadan kayıt açılmaz`);
      await yanit("no");
      esit(await secili(), NIL, `${ad}: Vazgeç'te açılmaz`);
      await basis();
      await yanit("yes");
      esit(await secili(), `${no} Can Ak Açık`, `${ad}: Yine de Aç`);
    };
    await sorar("cari kartı", () => cariden(lale), "Bu kart “2026/44 · Lale Uz” kaydına bağlanmıştı; tabloda bu adla yok.", "2026/44");
    await sorar("görev", () => gorevden("Lale'yi ara"), "Bu görev “Bizim İşler” sekmesindeki 2026/40 kaydına verilmişti; o sekmede artık yok.");
    await sorar("zil", () => zilden("Lale'yi ara"), "Bu görev “Bizim İşler” sekmesindeki 2026/40 kaydına verilmişti; o sekmede artık yok.");
    await nilSec();
    await page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(node => node.remove()));
    esit([await cariden(oya), await secili()], ["", NIL], "numarası kalmamış kişide, numaranın hücresinde geçtiği başka kayıt açılmaz");
    ok(/Kayıt tabloda bulunamadı/.test(await o.metin(".hof-toast")), "nedeni yazar");

    // Can Ak'ın kaydı öbür sekmeye taşındı: kişi adından bulunur, görevde kişi adı saklı olmadığı için sorulur.
    await yukle("Dosyalar", [tablo("Bizim İşler", ["2026/12", "Nil Er"], ["2026/40", "Can Ak"]), tablo("Karşı Taraf", ["2026/41", "Ece Koç"])]);
    await yenile();
    await acar("taşınan Can Ak: cari kartı", () => cariden(can), "2026/40 Can Ak Açık");
    await acar("taşınan Can Ak: taksit kartı", () => karttan(canKart), "2026/40 Can Ak Açık");
    ok((await gorevden("Can'ı ara")).includes("Bu görev “Karşı Taraf” sekmesindeki 2026/40 kaydına verilmişti"), "taşınan kaydın görevinde sorar");

    // İkinci sayfada aynı numara başka kişide: kart kendi sayfasını bilir, açık sayfadaki yabancıyı açmaz.
    await yukle("Rehber", [tablo("Rehber", ["2026/40", "Mehmet Başka"], ["2026/77", "Ali Can"])], "session");
    await must("Rehber sayfası", api.post(`${W}/sessions/select`, { key: await sayfa("Rehber") }));
    await yenile();
    await o.kart(can);
    esit(await page.$$eval(`${UST} [data-act="reveal"]`, nodes => nodes.length), 0, "başka sayfadayken cari kartında Kayda Git yok");
    for (const [ad, basis] of [["zildeki taksit", () => zilden("Can Ak")], ["görev", () => gorevden("Can'ı ara")]]) {
      await must("Rehber sayfası", api.post(`${W}/sessions/select`, { key: await sayfa("Rehber") }));
      await yenile();
      await basis();
      await page.waitForFunction(() => window.HOF?.data?.rows?.some(row => Object.values(row).includes("Nil Er")), null, { timeout: 20000 }).catch(() => null);
      await page.waitForTimeout(1500);
      if (ad === "görev") {
        ok((await o.metin(UST)).includes("“Karşı Taraf” sekmesindeki 2026/40"), "öbür sayfadan gelen görevde de sorar");
        await yanit("yes");
      }
      esit(await secili(), "2026/40 Can Ak Açık", `öbür sayfadayken ${ad}: kişinin sayfası açılır, Mehmet Başka değil`);
    }
  });

  await o.kapat();
} finally {
  await o.bitir();
}
