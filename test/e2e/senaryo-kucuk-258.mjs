// 2.5.8 EKRAN paketi EKRANDAN: yanlış kişi, uyarı ve yanıltan küçükler (S-258-48, 15, 16, 42). Gerçek tıklama, insan hızında yazım.
//   1. ET-62 Kayda Git: aynı numara iki sekmede / iki sayfada, kaydı taşınmış ve silinmiş kişi; cari kartı, taksit kartı, görev penceresi, zil.
//   2. Yazılar: zilde söz günü, Fatura Sil, İptal Et ipucu, Toplu İptal, KDV mahsubu yapılmış ay (kayıtta ve iptalde), aynı gider iki kez.
//   3. Alışta ciro çeki Düzenle'de işaretli · 4. Banka: borçtan fazla kart ödemesi, kredinin bankası, valör boşaltma · 5. Çek ve cari formu: kapatılmış kart, boş kutu yazısı, kısa telefon, ülke
//   6. Görüşme Notu · 7. Formüllü hücre ve kayıt aramasında telefon · 8. Excel'den cari yükleyince eski arama
// DERS 59 (beklenen ↔ yanlış kod): 1 Can Ak ↔ numaranın ilk satırını açan Lale Uz; adı yarım karşılaştıran kod Can Akın'ı Can Ak sanır. 2 söz günü 12.11 ↔ vade 02.11; taksitte "vade" kalır.
//   3 kalan 949,75 ↔ 1.200 (çek yok) ↔ 849,75 (portföyün öbür çeki de işaretli). 4 borç 40, ödeme 40: yazı yok, 100: 60 alacak (borcu düşmeyen kod 100 der); Garanti ↔ ilk hesap Ziraat.
//   5 Ayşe'nin iki kartı var: listede yalnız SEÇİLİ kapalı kart görünür. 6 iki kişinin notu: her yazı bir kez. 7 başkasının düzeltmesi yine sorulur. 8 aranan ad yeni yüklenenlerde yok.
// Çalıştırma: npm run test:senaryo-kucuk-258
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as XLSX from "../../client/assets/xlsx-DGuHH-KN.js";
import { BUGUN, MODAL, UST, W, ortam } from "./gider-255-ortak.mjs";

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
  const dugme = `${UST} .hof-alert-list li:has-text("${title}") [data-go]`;
  for (let i = 0; i < 12; i += 1) { // görevler sayfa açıldıktan biraz sonra gelir
    await o.kapat();
    await page.click(".top-actions .icon-button");
    await page.waitForSelector(`${UST} .hof-alert-list li`);
    if (await page.$(dugme)) break;
    await page.waitForTimeout(500);
  }
  return git(dugme);
};
const sohbetten = async no => {
  await o.kapat();
  await page.evaluate(() => window.HOF.chat.open("conversation-office"));
  await page.waitForSelector(`#hof-chat [data-case="${no}"]`);
  const soru = await git(`#hof-chat [data-case="${no}"]`);
  await page.evaluate(() => window.HOF.chat.close());
  return soru;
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

    // Tablodaki ad düzeltildi ("Sna Er" → "Sena Er"): bağ eski adı saklar, cari ve kart bugünkü adı taşır; kişi tabloda durduğu için sorulmaz.
    await yukle("Dosyalar", [tablo("Bizim İşler", ["2026/12", "Nil Er"], ["2026/40", "Can Ak"], ["2026/45", "Sna Er"]), tablo("Karşı Taraf", ["2026/41", "Ece Koç"], ["2026/45", "Lale Uz"])]);
    const sena = await bagli("Sena Er", "2026/45", "Sna Er");
    const senaKart = (await must("Sena'nın kartı", api.post(`${W}/plans`, { name: "Daire 5", accountId: sena, total: 300, registeredOn: "2026-09-01", caseKey: "2026/45", caseSource: dosyalar, caseTitle: "Sna Er", items: [{ dueDate: "2026-10-20", amount: 300 }] }))).id;
    await yukle("Dosyalar", [tablo("Bizim İşler", ["2026/12", "Nil Er"], ["2026/40", "Can Ak"], ["2026/45", "Sena Er"]), tablo("Karşı Taraf", ["2026/41", "Ece Koç"], ["2026/45", "Lale Uz"])]);
    await yenile();
    await acar("adı düzeltilen Sena Er: cari kartı", () => cariden(sena), "2026/45 Sena Er Açık");
    await acar("adı düzeltilen Sena Er: taksit kartı", () => karttan(senaKart), "2026/45 Sena Er Açık");
    await acar("adı düzeltilen Sena Er: zil", () => zilden("Daire 5"), "2026/45 Sena Er Açık");

    // S-258-85/4 = A: bağın kişisi yazılmamışsa (sohbet, 2.5.6 ve öncesinin görevi) ve numara iki kişideyse sorulur; aynı sekmedeki iki kişiden bağın kişisi açılır.
    await yukle("Dosyalar", [tablo("Bizim İşler", ["2026/12", "Nil Er"], ["2026/40", "Lale Uz"], ["2026/50", "Ali Kaya"], ["2026/50", "Veli Tok"], ["2026/51", "Eda Su"], ["2026/51", "Eda Su"], ["2026/52", "Su Bal"], ["2026/52", "Ege Can"], ["2026/52", "Ege Can", "Kapalı"]), tablo("Karşı Taraf", ["2026/40", "Can Ak"], ["2026/41", "Ece Koç"])]);
    const [veli, eda, ege] = [await bagli("Veli Tok", "2026/50"), await bagli("Eda Su", "2026/51"), await bagli("Ege Can", "2026/52")];
    await gorev("Eskiden verilen", "2026/40", "Karşı Taraf", { priority: "urgent" });
    await gorev("Eskiden tek kişi", "2026/41", "Karşı Taraf", { priority: "urgent" });
    o.store.run("UPDATE tasks SET case_source = '', case_tab = '' WHERE title LIKE 'Eskiden%'");
    for (const caseKey of ["2026/40", "2026/41"]) await must("ileti", api.post("/api/chat/conversations/conversation-office/messages", { body: "Bunu arar mısın", caseKey }));
    await yenile();
    await acar("aynı sekmede aynı numara: Veli Tok'un cari kartından", () => cariden(veli), "2026/50 Veli Tok Açık");
    await acar("aynı işin birbirinin aynı iki satırı (Eda Su)", () => cariden(eda), "2026/51 Eda Su Açık");
    await acar("aynı işin iki satırı ve aynı numarada başka kişi (Ege Can)", () => cariden(ege), "2026/52 Ege Can Açık");
    for (const [ad, basis] of [["eski görev, zil", () => zilden("Eskiden verilen")], ["sohbet", () => sohbetten("2026/40")]]) {
      await nilSec();
      const soru = await basis();
      ok(soru.includes("Bu numara birden çok kişide var: “2026/40 · Lale Uz”, “2026/40 · Can Ak”. İlki (“Bizim İşler” sekmesi) “2026/40 · Lale Uz”. Açılsın mı?"), `${ad}: ${soru}`);
      esit(await secili(), NIL, `${ad}: soru yanıtlanmadan kayıt açılmaz`);
      await yanit("yes");
      esit(await secili(), "2026/40 Lale Uz Açık", `${ad}: Yine de Aç`);
    }
    await shot("1-iki-kisi");
    await acar("numarası tek kişide olan eski görev, zil", () => zilden("Eskiden tek kişi"), "2026/41 Ece Koç Açık");
    await acar("numarası tek kişide olan sohbet iletisi", () => sohbetten("2026/41"), "2026/41 Ece Koç Açık");
    // Vade Takip ve zil satırında sekme ve kişi yazılıdır: sorulmaz, satırın kişisi açılır (aynı sekmede aynı numara da).
    const bitis = gun => `${String(gun).padStart(2, "0")}.${BUGUN.slice(5, 7)}.${BUGUN.slice(0, 4)}`;
    const [yakin, uzak] = [Number(BUGUN.slice(8)) + 3, "20.06.2027"];
    const vadeli = (name, ...rows) => ({ name, matrix: [["Dosya No", "Müvekkil", "Kasko Bitiş"], ...rows] });
    await yukle("Dosyalar", [vadeli("Bizim İşler", ["2026/12", "Nil Er", uzak], ["2026/40", "Lale Uz", uzak], ["2026/42", "Oya Tan", uzak]), vadeli("Karşı Taraf", ["2026/40", "Can Ak", bitis(yakin)], ["2026/41", "Ece Koç", uzak], ["2026/41", "Cem Ay", bitis(yakin + 1)])]);
    await yenile();
    const vadeden = async kisi => {
      await o.kapat();
      await page.evaluate(() => void window.HOF.overview.openReports("vade"));
      const satir = `${UST} [data-due-row]:has-text("${kisi}"):has-text("Kasko Bitiş")`; // aynı kişinin geciken taksiti de listede
      await page.waitForSelector(satir);
      return git(satir);
    };
    for (const [yer, basis] of [["Vade Takip", vadeden], ["zil", zilden]]) {
      await acar(`${yer}: Can Ak (numara öbür sekmede Lale Uz'da)`, () => basis("Can Ak"), `2026/40 Can Ak ${bitis(yakin)}`);
      await acar(`${yer}: Cem Ay (aynı sekmede Ece Koç'la aynı numara)`, () => basis("Cem Ay"), `2026/41 Cem Ay ${bitis(yakin + 1)}`);
    }
    await yukle("Dosyalar", [tablo("Bizim İşler", ["2026/12", "Nil Er"], ["2026/40", "Can Ak"], ["2026/45", "Sena Er"]), tablo("Karşı Taraf", ["2026/41", "Ece Koç"], ["2026/45", "Lale Uz"])]);

    // İkinci sayfada aynı numara başka kişide: kart kendi sayfasını bilir, açık sayfadaki yabancıyı açmaz.
    await yukle("Rehber", [tablo("Rehber", ["2026/40", "Mehmet Başka"], ["2026/41", "Zeki Uz"], ["2026/77", "Ali Can"])], "session");
    await must("Rehber sayfası", api.post(`${W}/sessions/select`, { key: await sayfa("Rehber") }));
    await yenile();
    await o.kapat();
    const eski = await zilden("Eskiden verilen");
    ok(eski.includes("Bu görevin hangi sayfadaki kayda verildiği yazılmamış. Bu numara şimdi “Rehber” sekmesinde “2026/40 · Mehmet Başka” olarak duruyor. Açılsın mı?"), `iki sayfa varken eski görev: ${eski}`);
    await yanit("no");
    // Sohbette: ileti gönderenin sayfasını bilir, o sayfa açılır; 2.5.8'den önceki iletide sayfa yazılı değildir, sorulur.
    o.store.run("UPDATE audit_events SET payload_json = json_remove(payload_json, '$.caseSource') WHERE type = 'message.created' AND entity_id = (SELECT id FROM chat_messages WHERE case_key = '2026/41')");
    await yenile();
    const ileti = await sohbetten("2026/41");
    ok(ileti.includes("Bu iletideki numaranın hangi sayfadaki kayda ait olduğu yazılmamış. Bu numara şimdi “Rehber” sekmesinde “2026/41 · Zeki Uz” olarak duruyor. Açılsın mı?"), `iki sayfa varken eski ileti: ${ileti}`);
    await shot("1-eski-ileti");
    await yanit("no");
    await o.kapat();
    await page.evaluate(() => window.HOF.chat.open("conversation-office"));
    await page.waitForSelector('#hof-chat [data-case="2026/40"]');
    await page.click('#hof-chat [data-case="2026/40"]');
    await page.waitForFunction(() => window.HOF?.data?.rows?.some(row => Object.values(row).includes("Nil Er")), null, { timeout: 20000 }).catch(() => null);
    await page.waitForTimeout(1500);
    esit(await secili(), "2026/40 Can Ak Açık", "sayfası bilinen ileti: gönderenin sayfası açılır, Mehmet Başka değil");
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

  // Pencerenin iki genişlikteki görüntüsü (ekran yürüyüşü); taşma ölçülür.
  const gor = async (ad, yer = "") => {
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(450);
      if (yer) await page.locator(`${UST} ${yer}`).first().scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => null);
      const tasan = await page.evaluate(sel => { const node = document.querySelector(sel); return node ? Math.round(node.getBoundingClientRect().right - innerWidth) : 0; }, `${UST} .hof-modal`);
      ok(tasan <= 1, `${ad}: ${width} genişlikte pencere ekrandan taşmıyor (${tasan})`);
      await shot(`${ad}-${width}`);
    }
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.waitForTimeout(300);
  };
  const bildirimler = () => page.$$eval(".hof-toast", nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ").trim()).join(" | "));
  const bildirimSil = () => page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(node => node.remove()));
  const belge = async id => {
    await o.kapat();
    await page.evaluate(value => void window.HOF.invoices.openDoc(value), id);
    await page.waitForSelector(`${UST} [data-act="modify"]`);
    await page.waitForTimeout(400);
  };
  const duzenle = async id => {
    await belge(id);
    await page.click(`${UST} [data-act="modify"]`);
    await page.waitForSelector(`${UST} [data-pay]`);
    await page.waitForTimeout(1500);
  };
  const fiyat = async deger => {
    await page.click(`${UST} [data-f="unitPrice"]`);
    await page.keyboard.press("Control+A");
    await o.yaz(deger);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(1500);
  };
  const secenek = name => page.$eval(`${UST} [name="${name}"]`, node => node.options[node.selectedIndex]?.textContent.trim() || "").catch(() => "kutu yok");
  const bos = { cash: [], cheques: [], endorse: [], rest: "open" };
  const alis = (accountId, number, issueDate, unitPrice, ek = {}) =>
    must(number, api.post(`${W}/invoices`, { kind: "purchase", number, accountId, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice, vatRate: 20, expenseCode: "other" }], payment: bos, force: true, ...ek }));

  await adim("2. Yazılar: zil, Fatura Sil, iptal, KDV mahsubu, aynı gider", async () => {
    const [C, T] = [await o.cari("Yazı Müşterisi", "customer"), await o.cari("Elektrik Kurumu", "supplier")];
    await o.hareket(C, { kind: "debt", amount: "300", date: "2026-10-01", dueDate: "2026-11-02", expectedDate: "2026-11-12" });
    const satis = await must("satış", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: "2026-10-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, vatRate: 20 }], payment: bos, force: true }));
    await yenile();
    await page.click(".top-actions .icon-button");
    await page.waitForSelector(`${UST} .hof-alert-list li`);
    const zil = await o.metin(UST);
    ok(/\(Ödeme Sözü\) · söz günü 12\.11\.2026/.test(zil) && !/vade 12\.11\.2026/.test(zil), `zilde sözün günü "söz günü" diye yazar: ${/[^|]{0,60}12\.11\.2026/.exec(zil)?.[0]}`);
    await gor("2-zil");

    await belge(satis.id);
    esit(await page.getAttribute(`${UST} [data-act="cancel"]`, "title"), "Bütün etkileri geri alınır; numara korunur, Ana Defter'e ters kayıt yazılır", "İptal Et ipucu");
    await page.click(`${UST} [data-act="delete"]`);
    await page.waitForTimeout(500);
    const sil = await o.metin(UST);
    ok(/Belgenin numarası kullanılmış sayılır, yeni belgeye verilmez/.test(sil) && !/sayaç geri alınır/.test(sil), `Fatura Sil: ${sil.slice(0, 420)}`);
    await gor("2-sil");
    await o.kapat();
    // S-258-85/5: alışta numara satıcınındır, aynı numara yeniden girilir.
    const Y = await o.cari("Numara Tedarikçisi", "supplier");
    const { id: alisId } = await alis(Y, "ALS-85", "2026-10-12", 50);
    await belge(alisId);
    await page.click(`${UST} [data-act="delete"]`);
    await page.waitForTimeout(500);
    const alisSil = await o.metin(UST);
    ok(/Bütün etkileri birlikte geri alınır/.test(alisSil) && !/numarası kullanılmış sayılır/.test(alisSil), `Alış Sil: ${alisSil.slice(0, 420)}`);
    await o.kapat();
    await must("alış silindi", api.del(`${W}/invoices/${alisId}?reason=deneme`));
    await alis(Y, "ALS-85", "2026-10-12", 50);
    await page.evaluate(() => void window.HOF.invoices.open());
    await page.waitForSelector(`${UST} [data-sel-all]`);
    await page.click(`${UST} [data-sel-all]`);
    await page.click(`${UST} [data-act="bulk-cancel"]`);
    await page.waitForSelector(`${UST} [name="reason"]`);
    ok(/Ana Defter'de belgelerin kaydı kalır, iptal günüyle \(geçen yılın faturasında o yılın 31 Aralık'ıyla\) ters kayıt yazılır/.test(await o.metin(UST)), "Toplu İptal ters kaydı söyler");
    await gor("2-toplu-iptal");

    // KDV mahsubu yapılmış ay: form açılınca yazı yok, tutar değişince var, eski tutara dönünce yok; kayıt durmaz.
    await must("mahsup", api.post(`${W}/tax/vat-offset`, { month: "2026-10" }));
    const uyari = () => o.metin(`${UST} .hof-inv-problems`);
    await duzenle(satis.id);
    ok(!/KDV mahsubu/.test(await uyari()), "dokunmadan açılan faturada KDV mahsubu yazısı yok");
    await fiyat("1500");
    ok(/Ekim 2026 KDV mahsubu yapılmış\. Kaydederseniz o ayın KDV'si değişir/.test(await uyari()), `tutar değişince: ${await uyari()}`);
    await gor("2-kdv-mahsup", ".hof-inv-problems");
    await fiyat("1000");
    ok(!/KDV mahsubu/.test(await uyari()), "eski tutara dönünce yazı kalkar");
    await belge(satis.id);
    await page.click(`${UST} [data-act="cancel"]`);
    await page.waitForTimeout(500);
    const iptal = await o.metin(UST);
    ok(/Ekim 2026 KDV mahsubu yapılmış; iptalin KDV'si Kasım 2026 ayına yazılır, yapılmış mahsup değişmez\./.test(iptal), `İptal penceresi: ${iptal.slice(0, 600)}`);
    await gor("2-iptal");

    await o.hareket(T, { kind: "out", amount: "1.200", date: BUGUN, method: "cash", expense: true, expenseCode: "utilities", cashForce: true });
    const elektrik = await alis(T, "ELK-1", BUGUN, 900);
    await duzenle(elektrik.id);
    ok(!/Gider Ödemesi yazılmış/.test(await uyari()), "başka tutarda gider yazısı yok");
    await fiyat("1000");
    ok(/Bu cariye 05\.11\.2026 tarihinde ₺?1\.200,00( TL)? Gider Ödemesi yazılmış\. Bu fatura aynı giderinse gider iki kez yazılır/.test(await uyari()), `aynı gider: ${await uyari()}`);
    await gor("2-gider", ".hof-inv-problems");
  });

  await adim("3. Alış Düzenle'de belgenin kendi ciro çeki işaretli gelir", async () => {
    const [C, T] = [await o.cari("Çek Veren Müşteri", "customer"), await o.cari("Toptancı Ltd.", "supplier")];
    const cek = (serialNo, amount) => must(serialNo, api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: C, amount, issueDate: "2026-10-05", dueDate: "2026-12-12", serialNo, bank: "Akbank" }));
    const [bir] = [await cek("PRT-1", "250,25"), await cek("PRT-2", "100")];
    const f = await alis(T, "AL-1", "2026-11-03", 1000, { payment: { ...bos, endorse: [bir.id] } });
    await duzenle(f.id);
    const durum = async () => [await page.$$eval(`${UST} [data-endorse]`, nodes => nodes.map(node => `${/PRT-\d/.exec(node.parentElement.innerText)[0]} ${node.checked}`)), /Kalan[^0-9]*949,75/.test(await o.metin(`${UST} [data-pay-rest]`))];
    esit(await durum(), [["PRT-1 true"], true], "çek işaretli, kalan 949,75");
    ok(!/· ·/.test(await o.metin(`${UST} .hof-inv-endorse`)), await o.metin(`${UST} .hof-inv-endorse`));
    await gor("3-ciro", ".hof-inv-endorse");
    // Yanlış tedarikçi seçilmiş: cari değişince çek işaretli kalır, portföy açılır.
    await o.cari("Demirci Ltd.", "supplier");
    const cariSec = async ad => {
      await page.click(`${UST} [data-acc-query]`);
      await page.keyboard.press("Control+A");
      await o.yaz(ad);
      await page.waitForSelector(`${UST} .hof-case-picker-list li[data-id]:has-text("${ad}")`);
      await page.click(`${UST} .hof-case-picker-list li[data-id]:has-text("${ad}")`);
      await page.waitForTimeout(900);
    };
    await cariSec("Demirci");
    esit(await durum(), [["PRT-1 true"], true], "cari değişince de çek işaretli, kalan 949,75");
    await page.click(`${UST} [data-act="pay-endorse"]`);
    await page.waitForTimeout(900);
    esit([await durum(), await page.$$eval(`${UST} [data-act="pay-endorse"]`, nodes => nodes.length)], [[["PRT-1 true", "PRT-2 false"], true], 0], "Portföyden Ciro Et portföyün kalanını ekler");
    ok(!/iterable|undefined/.test(await page.$$eval(".hof-toast", nodes => nodes.map(node => node.innerText).join(" "))), "bildirimde iç ileti yok");
    await page.click(`${UST} [data-endorse]:not(:checked)`);
    await page.waitForTimeout(900);
    await page.click(`${UST} [data-act="issue"]`);
    await page.waitForSelector(`${UST} [data-answer="yes"]`);
    await page.click(`${UST} [data-answer="yes"]`);
    await page.waitForTimeout(2500);
    const yeni = await must("belge", api.get(`${W}/invoices/${f.id}`));
    esit([yeni.accountName, yeni.payment.endorse.length, yeni.open], ["Demirci Ltd.", 2, 849.75], "PRT-2 de işaretlenip kaydedilince");

    // Taslak: ciro için seçilen çek yeniden açılınca işaretlidir; o arada elden çıkmışsa söylenir ve seçimden düşer.
    const [uc, dort] = [await cek("PRT-3", "300"), await cek("PRT-4", "200")];
    const taslakAc = async id => {
      await o.kapat();
      await page.evaluate(ref => void window.HOF.invoices.openDoc(ref), id);
      await page.waitForSelector(`${UST} [data-act="edit"]`);
      await page.click(`${UST} [data-act="edit"]`);
      await page.waitForSelector(`${UST} [data-pay]`);
      await page.waitForTimeout(900);
    };
    const secim = async () => [await page.$$eval(`${UST} [data-endorse]`, nodes => nodes.map(node => `${/PRT-\d/.exec(node.parentElement.innerText)[0]} ${node.checked}`)), /Kalan[^0-9]*([\d.,]+)/.exec(await o.metin(`${UST} [data-pay-rest]`))?.[1]];
    const taslak = await alis(T, "AL-2", "2026-11-03", 1000, { status: "draft", payment: { ...bos, endorse: [uc.id, dort.id] } });
    await taslakAc(taslak.id);
    esit(await secim(), [["PRT-3 true", "PRT-4 true"], "700,00"], "taslakta iki çek işaretli, kalan 700");
    await gor("3-taslak-ciro", ".hof-inv-endorse");
    await must("PRT-4 tahsil", api.post(`${W}/cheques/${dort.id}/actions`, { action: "collect", date: BUGUN, method: "cash" }));
    await taslakAc(taslak.id);
    esit(await secim(), [["PRT-3 true"], "900,00"], "elden çıkan çek seçimden düşer, kalan 900");
    ok(/Taslakta ciro için seçilmiş 1 evrak artık portföyde değil/.test(await page.$$eval(".hof-toast", nodes => nodes.map(node => node.innerText).join(" "))), "bildirim nedenini söyler");
    await page.click(`${UST} [data-act="issue"]`);
    await page.waitForSelector(`${UST} [data-answer="yes"]`);
    await page.click(`${UST} [data-answer="yes"]`);
    await page.waitForTimeout(2500);
    const kayit = await must("belge", api.get(`${W}/invoices/${taslak.id}`));
    esit([kayit.status, kayit.payment.endorse.length, kayit.open], ["issued", 1, 900], "taslak kaydedilince");
  });

  await adim("4. Banka: borçtan fazla kart ödemesi, kredinin bankası, valör", async () => {
    const hesap = async (bankName, name, kind, ek = {}) => (await must(name, api.post(`${W}/bank/accounts`, { bankName, name, kind, currency: "TRY", opening: { date: "2026-09-01", amount: "50000", confirmed: true }, ...ek }))).id;
    const ziraat = await hesap("Ziraat Bankası", "Vadesiz", "demand", { useCard: true });
    const kart = await hesap("Ziraat Bankası", "World", "card", { parentId: ziraat, creditLimit: "10000", opening: { date: "2026-09-01", amount: "40", confirmed: true } });
    const garanti = await hesap("Garanti BBVA", "Ticari", "demand");
    await hesap("Garanti BBVA", "İhtiyaç Kredisi", "loan", { opening: { date: "2026-09-01", amount: "1000", confirmed: true } });
    const transfer = await must("transfer", api.post(`${W}/bank/transfers`, { type: "transfer", accountId: ziraat, toAccountId: garanti, amount: "500", date: "2026-11-02", valueDate: "2026-11-04", feeAmount: "0" }));
    const kartFormu = async () => {
      await o.kapat();
      await page.evaluate(id => void window.HOF.bank.open({ accountId: id }), kart);
      await page.waitForSelector(`${UST} [data-act="v-card"]`);
      await page.click(`${UST} [data-act="v-card"]`);
      await page.waitForSelector(`${UST} [name="amount"]`);
      await page.waitForTimeout(500);
    };
    const yazi = () => o.metin(`${UST} [data-card-over]`);
    await kartFormu();
    await o.doldur("amount", "40");
    esit(await yazi(), "", "borç kadar ödemede yazı yok");
    await o.doldur("amount", "100");
    ok(/ kartının borcu ₺?40,00( TL)?\. Ödeme kaydedilirse ₺?60,00( TL)? kartta alacak olarak kalır\. Karttan yapılan harcamalar girilmemiş olabilir\.$/.test(await yazi()), `100 TL: ${await yazi()}`);
    await gor("4-kart", "[data-card-over]");
    await o.kaydet();
    await o.kapat();
    const kartta = () => api.get(`${W}/bank/accounts/${kart}`).then(({ data }) => data.account?.balanceMinor ?? data.balanceMinor);
    esit(await kartta(), 6000, "soru çıkmadan kaydedilir, kartta 60 alacak");

    await page.evaluate(() => void window.HOF.bank.open({ tab: "movements" }));
    await page.click(`${UST} [data-act="v-other"]`);
    await page.waitForSelector(`${UST} [name="type"]`);
    await page.selectOption(`${UST} [name="type"]`, "loan_repay");
    await page.waitForTimeout(500);
    ok(/^Garanti BBVA/.test(await secenek("accountId")), `kredi taksitini ödeyen: ${await secenek("accountId")}`);
    await gor("4-kredi");
    await page.selectOption(`${UST} [name="accountId"]`, ziraat);
    await page.selectOption(`${UST} [name="type"]`, "loan_draw");
    await page.waitForTimeout(400);
    esit(await o.deger("accountId"), ziraat, "elle seçilen hesap tür değişince durur");

    await o.kapat();
    await page.evaluate(id => void window.HOF.bank.openEvent(id), transfer.id);
    await page.waitForSelector(`${UST} [data-act="ev-correct"]`);
    await page.click(`${UST} [data-act="ev-correct"]`);
    await page.waitForSelector(`${UST} [name="valueDate"]`, { state: "attached" });
    await page.evaluate(sel => (document.querySelector(sel).closest("details") || {}).open = true, `${UST} [name="valueDate"]`);
    await page.waitForTimeout(400);
    esit(await o.deger("valueDate"), "2026-11-04", "kayıtlı valör formda");
    await page.fill(`${UST} [name="valueDate"]`, "");
    const sonuc = await o.kaydet();
    ok(/ters kaydedildi/.test(sonuc), `valör boşaltılınca: ${sonuc}`);
    const son = o.store.get("SELECT date, value_date AS valor FROM fin_events WHERE type = 'transfer' AND status = 'active' ORDER BY rowid DESC LIMIT 1");
    esit({ ...son }, { date: "2026-11-02", valor: "" }, "yeni işlemin valörü işlem günü");
  });

  await adim("5. Çek ve cari formu: kapatılmış kart, boş kutu yazısı, kısa telefon, ülke", async () => {
    const C = await o.cari("Ayşe Demir", "customer");
    const kartAc = async (name, ek = {}) => (await must(name, api.post(`${W}/plans`, { name, accountId: C, total: "900", registeredOn: "2026-10-01", mode: "auto", count: "3", firstDue: "2026-11-20", coversBalance: false, ...ek }))).id;
    const [kapanan, kapaliOteki] = [await kartAc("Kapanan Kart"), await kartAc("Öteki Kapalı")];
    const senet = await must("senet", api.post(`${W}/cheques`, { direction: "in", instrument: "note", accountId: C, planId: kapanan, amount: "300", issueDate: "2026-10-06", dueDate: "2026-12-06", serialNo: "S-1" }));
    for (const id of [kapanan, kapaliOteki]) {
      const kalan = (await must("kart", api.get(`${W}/plans/${id}`))).totals.remaining;
      await must("kapat", api.put(`${W}/plans/${id}`, { status: "closed", closeRemaining: kalan }));
    }
    await o.kapat();
    await page.evaluate(id => void window.HOF.cheques.open({ id }), senet.id);
    await page.waitForSelector(`${UST} [data-cheques] [data-act="edit"]`);
    await page.click(`${UST} [data-cheques] [data-act="edit"]`);
    await page.waitForSelector(`${UST} [name="serialNo"]`);
    await page.waitForTimeout(1500);
    esit([await secenek("planId"), await page.$$eval(`${UST} [name="planId"] option`, nodes => nodes.length)], ["Kapanan Kart · Kapatılmış Kart", 2], "senedin sayıldığı kapatılmış kart seçili; öbür kapalı kart listede yok");
    await gor("5-senet", '[name="planId"]');

    await o.kapat();
    await page.evaluate(() => void window.HOF.accounts.open());
    await page.waitForSelector(`${UST} [data-act="new"]`);
    await page.click(`${UST} [data-act="new"]`);
    await page.waitForSelector(`${UST} form [name="name"]`);
    await page.waitForTimeout(500);
    const hata = () => o.metin(`${UST} .hof-form-error`);
    esit(await o.deger("country"), "Türkiye", "yeni caride ülke Türkiye");
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForTimeout(300);
    const bosYazi = await hata();
    ok(/boş bırakılamaz/.test(bosYazi), `ad boşken: ${bosYazi}`);
    await o.doldur("phone", "2121212");
    esit(await hata(), bosYazi, "başka kutu dolunca yazı durur");
    await o.doldur("name", "Kısa Telefon");
    esit(await hata(), "", "ad yazılınca yazı kalkar");
    await gor("5-cari-form");
    const kisa = await o.kaydet();
    ok(/Telefon 7 haneli, eksik olabilir\. WhatsApp ile yazabilmek için alan koduyla 10 hane gerekir/.test(kisa), `kaydeder ve söyler: ${kisa}`);
    const kayit = (await must("ara", api.get(`${W}/accounts?q=${encodeURIComponent("Kısa Telefon")}`))).accounts[0];
    esit(kayit?.phone.replace(/\D/g, ""), "2121212", "yazılan numara aynen kaydedildi");

    // Ülkesi boş kayıtlı cari: Düzenle'de "Türkiye" kendiliğinden yazılmaz.
    const eski = await o.cari("Ülkesiz Eski", "customer", { country: "" });
    await o.kart(eski);
    await page.click(`${UST} [data-act="edit"]`);
    await page.waitForSelector(`${UST} form [name="country"]`, { state: "attached" });
    esit(await o.deger("country"), "", "ülkesi boş carinin Düzenle'sinde ülke boş");
  });

  await adim("6. Görüşme Notu", async () => {
    await yukle("Not Defteri", [{ name: "Notlar", matrix: [["Dosya No", "Müvekkil", "AÇIKLAMA"], ["2026/21", "Ece Koç", ""], ["2026/22", "Nil Er", ""]] }]);
    const { sector } = await must("sektör", api.post(`${W}/sectors/custom`, { name: "Takip Masası", record: "dosya", modules: { tahsilat: true, haciz: true } }));
    await must("sektör uygula", api.post(`${W}/insight/sector`, { sectorId: sector.id, source: "manual" }));
    await yenile();
    const KUTU = ".note-section textarea";
    const not = no => o.store.get("SELECT note FROM case_notes WHERE case_key = ?", no)?.note ?? null;
    const kaydet = async (metin, bekle = 900) => {
      await page.locator(KUTU).scrollIntoViewIfNeeded();
      await page.click(KUTU);
      await page.keyboard.press("Control+End");
      await o.yaz(metin);
      await page.click(".note-section .save-note");
      await page.waitForTimeout(bekle);
    };
    const kayitAc = async kisi => {
      await page.click(`.dynamic-table tbody tr:has-text("${kisi}") td:nth-child(2)`);
      await page.waitForSelector(KUTU);
      await page.waitForTimeout(500);
    };
    const YOL = /\/api\/workspace\/case-notes\//;
    await kayitAc("Ece Koç");
    // Not yazıldı ama yanıt yolda kayboldu (bağlantı kesildi): kullanıcı aynı kutuda yazmayı sürdürür.
    await page.route(YOL, async route => {
      await route.fetch();
      await route.abort();
    });
    await kaydet("Yarın ara ");
    await page.unroute(YOL);
    esit(not("2026/21"), "Yarın ara", "ön koşul: sonu boşluklu not sunucuda");
    await kaydet("ve sor");
    esit([await o.metin(UST), not("2026/21")], ["", "Yarın ara ve sor"], "aynı kutuda devamı: kimse değiştirmedi, sorulmaz, iki kez yazılmaz");
    await o.kapat();
    const baskasi = note => must("öbür bilgisayar", api.put(`${W}/case-notes/${encodeURIComponent("2026/21")}`, { note }));
    await baskasi("ÖBÜR BİR");
    // Yanıt gelmeden Nil Er'e geçilir; ikinci çakışma da Ece Koç'un adını söylemeli.
    await page.route(YOL, async route => {
      await new Promise(done => setTimeout(done, 1500));
      await route.continue();
    });
    await kaydet(" BENİM", 100);
    await kayitAc("Nil Er");
    await page.waitForSelector(`${UST} [data-answer="yes"]`, { timeout: 8000 });
    const ilk = await o.metin(UST);
    ok(/Ece Koç/.test(ilk) && /ÖBÜR BİR/.test(ilk), `ilk soru: ${ilk}`);
    await page.unroute(YOL);
    await baskasi("ÖBÜR İKİ");
    await page.click(`${UST} [data-answer="yes"]`);
    await page.waitForTimeout(1500);
    const ikinci = await o.metin(UST);
    ok(/Kaydın Notu Değişti/.test(ikinci) && !/Bu Kaydın Notu|Bu kaydın notu/.test(ikinci) && /Ece Koç/.test(ikinci), `ikinci soru: ${ikinci}`);
    await gor("6-not");
    await page.click(`${UST} [data-answer="yes"]`);
    await page.waitForTimeout(1200);
    const son = not("2026/21") || "";
    esit([son.split("ÖBÜR İKİ").length - 1, son.split("BENİM").length - 1, not("2026/22")], [1, 1, null], `birleşen not ${JSON.stringify(son)}`);
  });

  await adim("7. Formüllü hücre ve kayıt aramasında telefon", async () => {
    const satirlar = [["Dosya No", "Müvekkil", "Telefon", "Tutar", "KDV"], ["2026/31", "Can Ak", "0532 111 22 33", "1000", "200"], ["2026/32", "Can Ak", "0533 444 55 66", "2000", "400"]];
    await yukle("Hesap", [{ name: "Hesap", matrix: satirlar, start: { r: 0, c: 0 }, formulas: [[1, 4, "D2*0.2"], [2, 4, "D3*0.2"]] }]);
    await yenile();
    const hucre = async (satir, deger) => {
      await o.kapat();
      await bildirimSil();
      const td = page.locator(`.dynamic-table tbody tr:has-text("${satir}") td`).last();
      await td.hover();
      await page.waitForTimeout(400);
      await page.click('.hof-float[title="Değeri Düzenle"]');
      await page.waitForSelector(`${UST} [name="value"]`);
      const once = [await o.deger("value"), /formülle hesaplanıyor/.test(await o.metin(UST))];
      if (deger.oncesi) await deger.oncesi();
      await o.doldur("value", deger.yaz);
      await page.click(`${UST} form button[type="submit"]`);
      await page.waitForTimeout(1500);
      return [once, await o.metin(UST)];
    };
    // Tutar programda 1.500 yapılınca KDV 300 olur; Excel'deki değer 200 kalır.
    const kaynak = await page.evaluate(() => window.HOF.sourceName());
    await must("tutar", api.post(`${W}/overrides`, { sourceName: kaynak, caseKey: "2026/31", field: "Tutar", value: "1500" }));
    await yenile();
    const [once, soru] = await hucre("0532 111 22 33", { yaz: "250" });
    esit([once, soru], [["300", true], ""], `formüllü hücre (${once[0]}) elle 250 yazılınca "siz bakarken değişti" sorulmaz`);
    const duzeltme = no => o.store.get("SELECT value FROM overrides WHERE case_key = ? AND field = 'KDV'", no)?.value;
    esit(duzeltme("2026/31"), "250", "değer kaydedildi");
    const [, cakisma] = await hucre("0533 444 55 66", { yaz: "450", oncesi: () => must("başkası", api.post(`${W}/overrides`, { sourceName: kaynak, caseKey: "2026/32", field: "KDV", value: "499" })) });
    ok(/siz bakarken değişti/i.test(cakisma) && /499/.test(cakisma), `başkasının düzeltmesi yine sorulur: ${cakisma}`);

    await o.kapat();
    await page.evaluate(() => void window.HOF.accounts.open());
    await page.click(`${UST} [data-act="new"]`);
    await page.waitForSelector(`${UST} [name="caseTitle"]`, { state: "attached" });
    await page.evaluate(sel => { const d = document.querySelector(sel).closest("details"); if (d) d.open = true; }, `${UST} [name="caseTitle"]`);
    await page.click(`${UST} [name="caseTitle"]`);
    await o.yaz("Can Ak");
    await page.waitForTimeout(500);
    const bulunan = await page.$$eval(`${UST} .hof-case-picker-list li small`, nodes => nodes.map(node => node.innerText.trim()));
    esit([bulunan.length, bulunan.map(text => text.replace(/\D/g, "").slice(-10))], [2, ["5321112233", "5334445566"]], `aynı adlı iki kayıt telefonuyla ayrılır: ${bulunan.join(" | ")}`);
    await gor("7-kayit-arama");
  });

  await adim("8. Excel'den cari yükleyince eski arama yeni carileri gizlemez", async () => {
    await o.kapat();
    await page.evaluate(() => void window.HOF.accounts.open());
    await page.waitForSelector(`${UST} [data-filter="q"]`);
    await page.click(`${UST} [data-filter="q"]`);
    await o.yaz("Lale");
    await page.waitForTimeout(1200);
    ok(!/Yeni Yüklenen/.test(await o.metin(UST)), "ön koşul: listede arama açık");
    const dosya = path.join(o.root, "yeni-cariler.xlsx");
    mkdirSync(o.root, { recursive: true });
    const sheet = { "!ref": "A1:B3", A1: { t: "s", v: "Ad Soyad" }, B1: { t: "s", v: "Telefon" }, A2: { t: "s", v: "Yeni Yüklenen Bir" }, B2: { t: "s", v: "0532 000 11 22" }, A3: { t: "s", v: "Yeni Yüklenen İki" }, B3: { t: "s", v: "0532 000 11 33" } };
    writeFileSync(dosya, XLSX.write({ SheetNames: ["Cariler"], Sheets: { Cariler: sheet } }, { type: "buffer", bookType: "xlsx" }));
    await page.click(`${UST} [data-act="import"]`);
    await page.waitForSelector(`${UST} [data-src="excel"]`);
    const [secici] = await Promise.all([page.waitForEvent("filechooser"), page.click(`${UST} [data-src="excel"]`)]);
    await secici.setFiles(dosya);
    await page.waitForSelector(`${UST} form select[name="c0"]`, { timeout: 20000 });
    await page.waitForTimeout(700);
    await bildirimSil();
    await page.click(`${UST} form button[type="submit"]`);
    await page.waitForTimeout(2500);
    ok(/2 cari açıldı/.test(await bildirimler()), await bildirimler());
    esit([await page.inputValue(`${UST} [data-filter="q"]`), /Yeni Yüklenen Bir/.test(await o.metin(UST)), /Yeni Yüklenen İki/.test(await o.metin(UST))], ["", true, true], "yüklenen iki cari listede, arama boş");
    await gor("8-liste");
  });

  // Geçişli zemin Yüksek Karşıtlık'ta kalkar: altında düz renk yoksa pencerenin arkası görünür. Olağan görünümde geçiş durur.
  await adim("9. Windows Yüksek Karşıtlık açıkken pencerelerin zemini dolu (S-258-110)", async () => {
    const PENCERELER = {
      Raporlar: () => void window.HOF.reportCenter.open("cari-bakiye"), "Cari Kartı": id => void window.HOF.accounts.open(id), Faturalar: () => void window.HOF.invoices.open(), Taksitler: () => void window.HOF.plans.open(),
      Banka: () => void window.HOF.bank.open(), Stok: () => void window.HOF.stock.open(), "Çek/Senet": () => void window.HOF.cheques.open(), Teklif: () => void window.HOF.offers.open(), Kasa: () => void window.HOF.workspace.openCash(),
    };
    const zemin = () => page.$eval(UST, el => { const s = getComputedStyle(el.querySelector(".hof-modal")); return [/^rgb\(/.test(s.backgroundColor) ? "dolu" : s.backgroundColor, s.backgroundImage.startsWith("linear-gradient")]; });
    const goren = {};
    for (const [ad, ac] of Object.entries(PENCERELER)) {
      await o.kapat();
      await page.evaluate(ac, lale);
      await page.waitForSelector(MODAL);
      await page.waitForTimeout(600);
      const olagan = await zemin();
      await page.emulateMedia({ forcedColors: "active" });
      goren[ad] = [olagan, (await zemin())[0]];
      if (ad === "Cari Kartı") await shot("09-karsitlik-cari");
      await page.emulateMedia({ forcedColors: "none" });
    }
    await o.kapat();
    esit(goren, Object.fromEntries(Object.keys(PENCERELER).map(ad => [ad, [["dolu", true], "dolu"]])), "dokuz pencere");
  });

  // Ara sıra kırmızı (senaryo-banka-220, 02.01.2027): kutudan çıkışın bekleyen kapatması, yeniden açılan öneri listesini kapatıyordu. Sahte sayfa saati geri sıçrayınca olur;
  // burada o kapatma zorla geciktirilir (ders 20).
  await adim("10. Kutuya hemen dönünce öneri listesi kapanmaz", async () => {
    await page.evaluate(() => {
      const asil = window.setTimeout;
      window.__gecikti = 0;
      window.setTimeout = (is, sure, ...ek) => asil(is, sure === 160 && ++window.__gecikti ? 900 : sure, ...ek);
      window.__saatiGeriAl = () => { window.setTimeout = asil; };
    });
    const dene = async (kutu, baska, metin, satir) => {
      await page.waitForSelector(kutu);
      await page.waitForTimeout(1200);
      await page.focus(kutu);
      const once = await page.evaluate(() => window.__gecikti);
      await page.focus(baska);
      await page.fill(kutu, metin);
      await page.waitForTimeout(1600);
      return [await page.evaluate(n => window.__gecikti > n, once), await page.$$eval(satir, nodes => nodes.filter(node => node.offsetParent).length)];
    };
    await o.kapat();
    await page.evaluate(() => void window.HOF.invoices.open());
    await page.click(`${UST} [data-act="new"]`);
    await page.click(`${UST} [data-scenario]`);
    esit(await dene(`${UST} [data-acc-query]`, `${UST} [data-l="0"][data-f="name"]`, "Oya Tan", `${UST} .hof-acc-picker li[data-id]`), [true, 1], "faturada cari kutusu: kapatma gecikti, liste açık kaldı");
    await gor("10-kutu");
    await o.kapat();
    await page.evaluate(() => void window.HOF.accounts.open());
    await page.click(`${UST} [data-act="new"]`);
    await page.waitForSelector(`${UST} [name="caseTitle"]`, { state: "attached" });
    await page.evaluate(sel => { const d = document.querySelector(sel).closest("details"); if (d) d.open = true; }, `${UST} [name="caseTitle"]`);
    await page.fill(`${UST} [name="caseTitle"]`, "Can Ak"); // bu kutuda liste yazar yazmaz açılır
    esit(await dene(`${UST} [name="caseTitle"]`, `${UST} form [name="name"]`, "Can Ak", `${UST} .hof-case-picker-list li[data-key]`), [true, 2], "cari formunda kayıt kutusu: kapatma gecikti, liste açık kaldı");
    await o.kapat();
    await page.evaluate(() => window.__saatiGeriAl());
  });

  await o.kapat();
} finally {
  await o.bitir();
}
