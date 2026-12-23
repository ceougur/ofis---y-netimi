// 2.5.5 kucuk — EKRANDAN: E1, E2, E7, E9–E15, W1–W3. Gerçek program, sahte saat 08.10.2026, yerel sahte Meta. Devir ekranı (E3, E4b, E8) kabul-devir.mjs'te.
import { createRequire } from "node:module";
import { defter, imp } from "./ortak.mjs";
const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
const BUGUN_TUTMAZ = ["E1-E", "E2-1", "E2-2", "E7-E", "E9-1", "E9-2", "E10-1", "E10-2", "E11-1", "E11-2", "E11-3", "E11-4", "E12-E1", "E12-E2", "E13-1", "E14-1", "E15-1", "W1-1", "W2-1", "W2-2", "W3-1"];
const { hucre, bitir } = defter(BUGUN_TUTMAZ);
const { ADMIN_PASSWORD, installPageClock } = await imp("test/helpers.mjs");
const { URLS, bootOH } = await imp("test/odeme-hatirlatma-254-ortak.mjs");
const oh = await bootOH();
const { ctx, must } = oh;
const { api, server, store } = ctx;
const W = "/api/workspace";
const PAROLA = "Prova-Personel-2026!";
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;

// ---------- Veri ----------
const tabloSatir = [["DOSYA NO", "MÜŞTERİ", "DEPOZİTO", "FİYAT", "AÇIKLAMA"], ["2026/11", "Ayşe Kaya", "25000", "4750000", "ilk görüşme yapıldı"], ["2026/12", "Mert Can", "30000", "3900000", "evrak bekleniyor"], ["2026/13", "Zeki Alp", "15000", "2100000", "kapatıldı"]];
// İkinci sayfada Dosya No yok: kaydın kimliği program içi koddur (satir:…).
const portfoy = [["AD SOYAD", "İLÇE", "NOT"], ["Nil Er", "Kadıköy", "deniz gören"], ["Can Su", "Moda", "köşe"]];
const sayfalar = [{ name: "Dosyalar", matrix: tabloSatir }, { name: "Portföy", matrix: portfoy }];
const hazir = await must("yükle", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "dosyalar.xlsx", sheets: sayfalar }));
await must("uygula", api.post(`${W}/dataset/commit`, { stageId: hazir.stageId, mode: "replace" }));
await must("kullanıcı", api.post("/api/admin/users", { username: "derya", name: "Derya Ak", role: "personel", password: PAROLA, mustChangePassword: false }));
await must("kullanıcı", api.post("/api/admin/users", { username: "mert", name: "Mert Ay", role: "avukat", password: PAROLA, mustChangePassword: false }));
const kisiler = await must("kullanıcılar", api.get("/api/admin/users"));
const kim = name => kisiler.find(user => user.username === name).id;
for (const name of ["derya"]) {
  const res = await api.patch(`/api/admin/users/${kim(name)}`, { grants: { add: ["tasks.create"], remove: [] } });
  if (res.status !== 200) throw new Error(`yetki: ${res.status} ${JSON.stringify(res.data)}`);
}
const borclu = await oh.cari("Ayşe Deneme"); // 900 borç, vadesi 20.11.2026 → gecikme yok
await oh.borc(borclu, 900, { vade: "2026-11-20" });
const geciken = await oh.cari("Geciken Deneme"); // 200 + 300 gecikmiş (2 kalem, 500), 400 vadesi gelmemiş → bakiye 900
await oh.borc(geciken, 200, { vade: "2026-09-10" });
await oh.borc(geciken, 300, { vade: "2026-09-20" });
await oh.borc(geciken, 400, { vade: "2026-11-20" });
const sifir = await oh.cari("Sıfır Deneme"); // 150 borç, 150 tahsilat → 0
await oh.borc(sifir, 150, { vade: "2026-09-01" });
await oh.odeme(sifir, 150, "2026-09-05");
const alacakli = await oh.cari("Alacaklı Deneme"); // 120 tahsilat → −120
await oh.odeme(alacakli, 120, "2026-09-05");

const browser = await chromium.launch();
const hatalar = [];
async function giris(username, password, { bekle = "#hof-sidecard", viewport = { width: 1440, height: 1000 } } = {}) {
  const context = await browser.newContext({ viewport, locale: "tr-TR" });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-toasts,#hof-license-bar,.hof-intro-card{pointer-events:none!important}" }))));
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  page.on("pageerror", error => hatalar.push(`${username}: ${error.message}`));
  await installPageClock(page, server.clock);
  await page.goto(`${server.base}/`);
  await page.fill("#hof-auth input[name=username]", username);
  await page.fill("#hof-auth input[name=password]", password);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  if (bekle) await page.waitForSelector(bekle, { timeout: 30000 });
  return page;
}
const metin = async (page, sel) => (await page.locator(sel).first().innerText()).replace(/\s+/g, " ").trim();
const kapat = async page => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
  }
};
const basliklar = page => page.$$eval(".dynamic-table thead th", nodes => nodes.map(node => node.textContent.replace(/\s+/g, " ").trim()));
const satirSec = async (page, sekme, no) => {
  await kapat(page);
  await page.evaluate(name => window.HOF.selectTab(name), sekme);
  await page.waitForFunction(name => window.HOF.activeTab() === name, sekme);
  const key = await page.evaluate(value => window.HOF.data.rows.find(row => Object.values(row).includes(value))?.__hofKey || "", no);
  await page.locator(`.dynamic-table tbody tr[data-hof-key="${key}"] td`).first().click();
  await page.waitForFunction(value => document.querySelector(".detail-panel")?.dataset.hofKey === value, key);
  return key;
};
try {
  const page = await giris("admin", ADMIN_PASSWORD);
  await page.waitForFunction(() => (window.HOF?.data?.rows || []).length >= 5 && document.querySelector(".dynamic-table tbody tr"));
  const derya = await giris("derya", PAROLA);
  await derya.waitForFunction(() => document.querySelector(".dynamic-table tbody tr"));

  await hucre("E7-E", "tabloda DEPOZİTO ve FİYAT hücresi", ["25.000,00", "4.750.000,00"], async () => {
    const ad = await basliklar(page);
    const hucreler = await page.$$eval(".dynamic-table tbody tr:first-child td", nodes => nodes.map(node => node.innerText.trim()));
    return ["DEPOZİTO", "FİYAT"].map(baslik => hucreler[ad.findIndex(text => text.toLocaleUpperCase("tr-TR").startsWith(baslik))]);
  });

  // ---------- E2: başka kullanıcının açık ekranı (sayfa yenilenmeden) ----------
  const sutunVar = (ad, var_) => derya.waitForFunction(([name, want]) => [...document.querySelectorAll(".dynamic-table thead th")].some(node => node.textContent.includes(name)) === want, [ad, var_], { timeout: 6000 }).then(() => var_, () => !var_);
  await must("sütun ekle", api.post(`${W}/columns/add`, { tab: "Dosyalar", after: "FİYAT", name: "Not 2" }));
  await hucre("E2-1", "'Not 2' eklendi: öbür kullanıcının ekranında 6 sn içinde", true, () => sutunVar("Not 2", true));
  await derya.reload();
  await derya.waitForFunction(() => document.querySelector(".dynamic-table tbody tr"));
  await must("sütun sil", api.post(`${W}/columns/hide`, { tab: "Dosyalar", column: "Not 2" }));
  await hucre("E2-2", "'Not 2' silindi: öbür ekrandan kalkar", false, () => sutunVar("Not 2", false));
  await must("sıra", api.post(`${W}/columns/order`, { tab: "Dosyalar", order: ["DOSYA NO", "FİYAT", "MÜŞTERİ", "DEPOZİTO", "AÇIKLAMA"], expected: null }).then(res => (res.status === 200 ? res : api.post(`${W}/columns/order`, { tab: "Dosyalar", order: ["DOSYA NO", "FİYAT", "MÜŞTERİ", "DEPOZİTO", "AÇIKLAMA"] }))));
  await hucre("E2-3", "DEĞİŞMEZ sütun sırası öbür ekrana gelir (2. sütun FİYAT)", true, () => derya.waitForFunction(() => /FİYAT/i.test(document.querySelectorAll(".dynamic-table thead th")[1]?.textContent || ""), null, { timeout: 6000 }).then(() => true, () => false));

  // ---------- E9: Kasa düğmeleri 1366 × 768 ----------
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.click('#hof-sidecard [data-action="cash"]');
  await page.waitForSelector(`${TOP} [data-add="in"]`);
  const satirSayisi = sel => page.$eval(`${TOP} ${sel}`, node => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return new Set([...range.getClientRects()].filter(r => r.width > 1).map(r => Math.round(r.top))).size;
  });
  await hucre("E9-1", "Kasa 1366: '+ Tahsilat' ve '− Ödeme' tek satır, yükseklikleri komşusuyla aynı, taşma yok", [1, 1, 1, 0], async () => {
    const boy = await page.$$eval(`${TOP} .hof-cash-add button`, nodes => new Set(nodes.map(node => Math.round(node.getBoundingClientRect().height))).size);
    const tasma = await page.$eval(`${TOP} .hof-modal`, node => Math.max(0, node.scrollWidth - node.clientWidth));
    return [await satirSayisi('[data-add="in"]'), await satirSayisi('[data-add="out"]'), boy, tasma];
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await hucre("E9-2", "Kasa 390 px: düğmeler alta iner, pencere yatay taşmaz", 0, () => page.$eval(`${TOP} .hof-modal`, node => Math.max(0, node.scrollWidth - node.clientWidth)));
  await page.setViewportSize({ width: 1440, height: 1000 });

  // ---------- W1, W2: elle gönderimin hazır metni ----------
  // Her pencere temiz sayfada açılır (yazılmış kutunun 'çıkılsın mı' sorusu sonraki hücreye karışmaz).
  const temiz = async () => {
    await page.goto("about:blank");
    await page.goto(`${server.base}/`);
    await page.waitForFunction(() => window.HOF?.isReady && window.HOF.whatsapp && document.querySelector("#hof-sidecard"));
  };
  const balon = async (kisi, sablon) => {
    await temiz();
    await page.evaluate(id => { window.HOF.whatsapp.open({ kind: "message", selection: { ids: [id] } }); }, kisi.id);
    await page.click(`${TOP} [data-wa-path="manual"]`);
    await page.selectOption(`${TOP} [data-template]`, { label: sablon });
    await page.waitForSelector(`${TOP} .hof-wa-bubble`);
    return metin(page, `${TOP} .hof-wa-bubble`);
  };
  const GB = "Bilginize sunarız. Örnek Ticaret";
  await hucre("W1-1", "gecikmesi yok, 900 borç: 'yok vadesi' cümlesi çıkmaz", `Sayın Ayşe Deneme, Güncel borcunuz ₺900,00. ${GB}`, () => balon(borclu, "Gecikmiş Borç"));
  await hucre("W1-2", "DEĞİŞMEZ 2 kalem gecikmiş (200 + 300 = 500)", `Sayın Geciken Deneme, 2 kalem (₺500,00) vadesi geçmiş ödemeniz bulunmaktadır. Güncel borcunuz ₺900,00. ${GB}`, () => balon(geciken, "Gecikmiş Borç"));
  await hucre("W1-3", "DEĞİŞMEZ {Vadesi Geçen}'i elle yazan bugünkü sözcüğü görür", "Gecikmeniz: yok", async () => {
    await balon(borclu, "Boş");
    await page.fill(`${TOP} [data-body]`, "Gecikmeniz: {Vadesi Geçen}");
    await page.waitForFunction(sel => /Gecikmeniz: \S/.test(document.querySelector(`${sel} .hof-wa-bubble`)?.textContent || ""), TOP);
    return metin(page, `${TOP} .hof-wa-bubble`);
  });
  await hucre("W2-1", "bakiyesi 0, Teşekkür", "Sayın Sıfır Deneme, ödemeniz için teşekkür ederiz. Güncel bakiyeniz ₺0,00. Örnek Ticaret", () => balon(sifir, "Teşekkür"));
  await hucre("W2-2", "bakiyesi 0, Gecikmiş Borç (W1 ile birlikte)", `Sayın Sıfır Deneme, Güncel bakiyeniz ₺0,00. ${GB}`, () => balon(sifir, "Gecikmiş Borç"));
  await hucre("W2-3", "DEĞİŞMEZ alacaklı kişi (−120)", "Sayın Alacaklı Deneme, ödemeniz için teşekkür ederiz. Güncel alacağınız ₺120,00. Örnek Ticaret", () => balon(alacakli, "Teşekkür"));

  // ---------- W3: durmuş gönderim. Neden cümlesi sunucununkiyle AYNEN (queue.mjs ledgerStopText); devrin kendisi kabul-devir'in ve devir-whatsapp-durma-254'ün işi. ----------
  await must("bağlantı", api.post(`${URLS.conn}/test`, {}));
  const durmus = async neden => {
    const batch = (await must("gönderim", api.post(URLS.batches, { kind: "statement", ids: [geciken.id], preset: "thisMonth" }))).batch;
    store.run("UPDATE wa_batches SET state = 'stopped', pause_code = 'devir', pause_reason = ?, finished_at = ? WHERE id = ?", neden, new Date(server.clock.ms()).toISOString(), batch.id);
    store.run("UPDATE wa_jobs SET state = 'stopped', skip_reason = ? WHERE batch_id = ?", neden, batch.id);
    await temiz();
    await page.evaluate(id => { window.HOF.whatsapp.open({ kind: "statement", selection: { ids: [id] } }); }, geciken.id);
    await page.click(`${TOP} [data-wa-path="api"]`);
    await page.locator(`${TOP} [data-wa-api-list]`).first().click();
    await page.click(`${TOP} tr[data-wa-api-open="${batch.id}"]`);
    await page.waitForSelector(`${TOP} [data-wa-batch="${batch.id}"] .hof-wa-api-wait`);
    return metin(page, `${TOP} [data-wa-batch="${batch.id}"] .hof-wa-api-wait`);
  };
  const DEVIR = "Durduruldu (Devir): yıl sonu devri uygulandı; gönderilmemiş kişilere gönderilmedi. Gerekirse yeni gönderim başlatın.";
  await hucre("W3-1", "devirde duran gönderim: 'Durduruldu' bir kez", DEVIR, () => durmus(DEVIR));
  await hucre("W3-2", "DEĞİŞMEZ başka nedende kalın ön ek durur", "Durduruldu: Bu cari silindi.", () => durmus("Bu cari silindi."));
  await kapat(page);

  // ---------- E1 (ekran) ve E13: görevler ----------
  const key = await page.evaluate(() => window.HOF.data.rows.find(row => row["AD SOYAD"] === "Nil Er").__hofKey);
  if (!key.startsWith("satir:")) throw new Error(`ön koşul: iç kimlik bekleniyordu (${key})`);
  const deryaApi = server.client();
  await deryaApi.login("derya", PAROLA);
  await must("görev", deryaApi.post(`${W}/tasks`, { title: "Portföy fotoğrafı çek", assigneeId: kim("admin"), caseKey: key, priority: "normal" }));
  await must("görev", deryaApi.post(`${W}/tasks`, { title: "Dosyayı hazırla", assigneeId: kim("derya"), caseKey: "2026/12", priority: "normal" }));
  const gorevler = async (hedef, dugme) => {
    await kapat(hedef);
    await hedef.evaluate(() => { window.HOF.workspace.openTasks("mine"); });
    await hedef.click(`${TOP} [data-view="${dugme}"]`);
    await hedef.waitForFunction(sel => !/Yükleniyor/.test(document.querySelector(`${sel} [data-list]`)?.textContent || "Yükleniyor"), TOP);
    return hedef.$$eval(`${TOP} [data-list] article`, nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ").trim()));
  };
  await hucre("E13-1", "görevin kaydı: iç kod yazılmaz, kaydın adı (Nil Er) yazılır", [false, true], async () => {
    const satir = (await gorevler(derya, "given")).find(text => text.includes("Portföy fotoğrafı"));
    return [/satir:/.test(satir), /Nil Er/.test(satir)];
  });
  await hucre("E13-2", "DEĞİŞMEZ numaralı kayıt numarasıyla", true, async () => (await gorevler(derya, "mine")).some(text => text.includes("Dosyayı hazırla") && text.includes("2026/12")));
  for (let i = 0; i < 501; i += 1) await must("acil", api.post(`${W}/tasks`, { title: `Acil ${i}`, assigneeId: kim("admin"), priority: "urgent" }));
  await hucre("E1-E", "501 acil görev varken 'Verdiğim Görevler' (Derya'nın 2 görevi)", 2, async () => (await gorevler(derya, "given")).length);

  // ---------- E14: Kaydı Sil onayı kaydın adını söyler ----------
  await must("kayıt adı", api.post(`${W}/overrides`, { sourceName: await page.evaluate(() => window.HOF.sourceName()), caseKey: "2026/11", field: "Kayıt Adı", value: "Lale Apartmanı 5" }));
  await page.reload();
  await page.waitForFunction(() => window.HOF?.data?.rows?.some(row => Object.values(row).includes("Lale Apartmanı 5")) && document.querySelector(".dynamic-table tbody tr"));
  const silOnayi = async no => {
    await satirSec(page, "Dosyalar", no);
    await page.mouse.move(5, 5);
    await page.locator('.dynamic-table tbody tr.selected td, .dynamic-table tbody tr[aria-selected="true"] td').first().hover();
    await page.click(".hof-float-delete.is-visible");
    await page.waitForSelector(`${TOP} [data-answer]`);
    const yazi = await metin(page, TOP);
    await kapat(page);
    return yazi;
  };
  await hucre("E14-1", "Kayıt Adı yazılmış kayıtta onay o adı söyler", true, async () => /"Lale Apartmanı 5[^"]*" kaydı/.test(await silOnayi("2026/11")));
  await hucre("E14-2", "DEĞİŞMEZ adı olmayan kayıtta onay bir ad söyler, iç kod yazmaz", true, async () => /"[^"]+" kaydı/.test(await silOnayi("2026/12")) && !/satir:/.test(await silOnayi("2026/12")));

  // ---------- E15: reddedilen belgenin adı ----------
  await hucre("E15-1", "iki dosyadan içeriği bozuk olanın adı bildirimde", true, async () => {
    await satirSec(page, "Dosyalar", "2026/12");
    await page.evaluate(() => {
      const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), c => c.charCodeAt(0));
      window.HOF.documents.upload([new File([png], "saglam.png", { type: "image/png" }), new File(["bu bir resim degil"], "bozuk-tapu.jpg", { type: "image/jpeg" })]);
    });
    await page.waitForFunction(() => /gibi görünmüyor/.test(document.body.innerText));
    return page.evaluate(() => [...document.querySelectorAll("#hof-toasts *")].some(node => /bozuk-tapu\.jpg/.test(node.textContent) && /gibi görünmüyor/.test(node.textContent)));
  });

  // ---------- E10: karttaki not kutusu (haciz takipli sektör) ----------
  const sektor = (await must("sektör", api.post(`${W}/sectors/custom`, { name: "Takip Masası", record: "dosya", modules: { tahsilat: true, haciz: true } }))).sector;
  await must("sektörü uygula", api.post(`${W}/insight/sector`, { sectorId: sektor.id, source: "manual" }));
  await must("not", api.put(`${W}/case-notes/${encodeURIComponent("2026/12")}`, { note: "Evraklar kasada" }));
  await page.reload();
  await page.waitForFunction(() => document.querySelector(".dynamic-table tbody tr"));
  const NOT = ".note-section textarea";
  const notKaydet = async (no, yaz = null) => {
    await satirSec(page, "Dosyalar", no);
    await page.locator(NOT).scrollIntoViewIfNeeded();
    if (yaz !== null) await page.fill(NOT, yaz);
    await page.click(".note-section .save-note");
    await page.waitForTimeout(700); // yazma varsa sunucuya ulaşsın (yokluğu denetleniyor, olay beklenemez)
  };
  const notu = no => store.get("SELECT note FROM case_notes WHERE case_key = ?", no)?.note ?? null;
  await hucre("E10-1", "dokunmadan 'Notu Kaydet': not yazılmaz", [null, "kapatıldı"], async () => {
    await notKaydet("2026/13");
    return [notu("2026/13"), await page.inputValue(NOT)];
  });
  await hucre("E10-2", "tablodaki açıklama sonradan değişince kutu yenisini gösterir", "yeniden açıldı", async () => {
    await must("açıklama", api.post(`${W}/overrides`, { sourceName: await page.evaluate(() => window.HOF.sourceName()), caseKey: "2026/13", field: "AÇIKLAMA", value: "yeniden açıldı" }));
    await page.reload();
    await page.waitForFunction(() => document.querySelector(".dynamic-table tbody tr"));
    await satirSec(page, "Dosyalar", "2026/13");
    return page.inputValue(NOT);
  });
  await hucre("E10-3", "DEĞİŞMEZ kutuya yazılan not kaydedilir", "Salı aranacak", async () => {
    await notKaydet("2026/11", "Salı aranacak");
    return notu("2026/11");
  });
  await hucre("E10-4", "DEĞİŞMEZ kayıtlı not dokunmadan kaydedilince aynı kalır; silinince boş kalır", ["Evraklar kasada", ""], async () => {
    await notKaydet("2026/12");
    const ilk = notu("2026/12");
    await notKaydet("2026/12", "");
    return [ilk, notu("2026/12")];
  });

  // ---------- E11: Yönetim › Sistem, değerler geç gelirken ----------
  const AG = { mode: "manual", address: "vekil.firma.local:8080", username: "derya", password: "Gizli-Vekil:2026@", bypass: "10.0.0.0/8" };
  const kur = async () => {
    await must("ofis", api.put("/api/admin/office", { name: "Çetin & Ortakları" }));
    await must("eksi", api.put("/api/admin/negative-policy", { cash: "block" }));
    await must("ağ", api.put("/api/admin/network", AG));
  };
  await kur();
  const okunan = async () => [store.setting("office.name", ""), (await must("eksi", api.get("/api/admin/negative-policy"))).cash, (await must("ağ", api.get("/api/admin/network"))).manual.bypass];
  const DOLU = ["Çetin & Ortakları", "block", "10.0.0.0/8"];
  const DUGME = ["#adm-office-save", "#adm-negative-save", "#adm-network-save"];
  const uclar = /\/api\/admin\/(system|negative-policy|network)(\?|$)/;
  let birak = null;
  let tut = new Promise(resolve => (birak = resolve));
  const sistem = async () => {
    await page.goto("about:blank");
    await page.goto(`${server.base}/admin.html#system`);
    await page.waitForSelector('.adm-panel[data-panel="system"]:not([hidden])');
  };
  await page.route(uclar, async route => {
    if (route.request().method() === "GET") await tut;
    await route.continue();
  });
  await sistem();
  await hucre("E11-1", "değerler gelmeden üç 'Kaydet' de kapalı", [true, true, true], () => Promise.all(DUGME.map(sel => page.isDisabled(sel))));
  await hucre("E11-2", "değerler gelmeden basmak hiçbir ayarı değiştirmez", DOLU, async () => {
    for (const sel of DUGME) await page.locator(sel).click({ force: true, timeout: 2000 }).catch(() => null);
    await page.waitForTimeout(500);
    return okunan();
  });
  await kur();
  birak();
  await hucre("E11-5", "DEĞİŞMEZ değerler gelince düğmeler açık, dokunmadan kaydet hiçbir şeyi değiştirmez", [[false, false, false], DOLU], async () => {
    await sistem();
    await page.waitForFunction(() => document.querySelector("#adm-office-name").value && document.querySelector("#adm-network-bypass").value);
    const kapali = await Promise.all(DUGME.map(sel => page.isDisabled(sel)));
    for (const sel of DUGME) {
      await page.click(sel);
      await page.waitForFunction(s => !document.querySelector(s).disabled, sel);
    }
    await page.waitForTimeout(400);
    return [kapali, await okunan()];
  });
  await page.unroute(uclar);
  await page.route(uclar, route => (route.request().method() === "GET" ? route.fulfill({ status: 500, contentType: "application/json", body: '{"ok":false,"error":"Deneme hatası"}' }) : route.continue()));
  await sistem();
  await page.waitForTimeout(800);
  await hucre("E11-3", "değer okunamazsa düğmeler kapalı kalır", [true, true, true], () => Promise.all(DUGME.map(sel => page.isDisabled(sel))));
  await hucre("E11-4", "ve nedeni her formda görünür yazı", [true, true, true], () => Promise.all(["#adm-office", "#adm-negative", "#adm-network"].map(sel => page.locator(sel).getByText("Kayıtlı değer okunamadı; sayfayı yenileyin.").first().isVisible())));
  await page.unroute(uclar);

  // ---------- E12 (ekran): yetkili olduğu şirket kalmayan kullanıcı ----------
  const iki = (await must("002", api.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
  await must("yetki", api.put(`/api/companies/access/${kim("mert")}`, { companies: [iki] }));
  const mert = await giris("mert", PAROLA, { bekle: "#hof-start, #hof-sidecard" });
  await must("002 sil", api.raw("DELETE", `/api/companies/${iki}`, { headers: { "content-type": "application/json" }, body: JSON.stringify({ confirm: "002", password: ADMIN_PASSWORD }) }));
  await mert.reload();
  await mert.waitForTimeout(1500);
  await hucre("E12-E1", "sayfa yenilenince cümle görünür; 001'in tablosu yok; 'Sunucuya bağlanılamadı' demez", [true, false, false], async () => {
    await mert.waitForFunction(() => /Yetkili olduğunuz şirket yok|2026\/11|bağlanılamadı/.test(document.body.innerText));
    const yazi = await mert.evaluate(() => document.body.innerText);
    return [yazi.includes("Yetkili olduğunuz şirket yok; yöneticinize başvurun."), /2026\/1[123]/.test(yazi), /bağlanılamadı/.test(yazi)];
  });
  await hucre("E12-E2", "Çıkış Yap ile giriş ekranına dönülür (çıkmaz yok)", true, async () => {
    const cikis = mert.locator(".hof-auth").getByRole("button", { name: "Çıkış Yap" });
    if (!(await cikis.count())) return false;
    await cikis.click();
    await mert.waitForSelector("#hof-auth input[name=password]");
    return mert.isVisible("#hof-auth input[name=username]");
  });
  await hucre("SON", "DEĞİŞMEZ sayfa hatası yok", [], async () => hatalar);
} finally {
  await browser.close();
  await ctx.close();
}
process.exit(bitir());
