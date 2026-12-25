// 2.5.5 EKRANDAN — Mutabakat Testi hatayı ve çıkış yolunu yazar (kullanıcı 24.12.2026: "Hatayı ve çıkış yolunu program söylüyor mu kullanıcıya"). Yönetim › Sistem › Dönem Kilidi ve Mutabakat.
//   1. Davalık müşterinin geriye tarihli tahsilatı kilitli Ocak'ı değiştirir: SARI uyarı; "Kural Farkı Düzeltme ile alınır" demez, Son Kapalı Gün'ün nasıl geri alınıp yenileneceğini yazar.
//   2. Yazan yol ekrandan tıklanır (31.12 → Kilitle → 31.01 → Kilitle): uyarı kalkar, "N denetim tamam", bakiye değişmez.
//   3. Bozuk Değersiz satırı (eski sürümden gelmiş gibi; program yeniden açılır): KIRMIZI, carinin adı, satırın günü ve tutarı, ne yapmalı; Defter Mutabakatı raporu aynı cümleyi yazar.
// DERS 59 (beklenen ↔ yanlış kod): 1 "31.12.2026 … 31.01.2027" ↔ "Kural Farkı Düzeltme ile ilk açık güne alınır" · 2 uyarısız ↔ kilidi kaldırtan yol (kırmızıya düşer) · 3 ad + satır ↔ yalnız denetimin adı.
// Çalıştırma: npm run test:senaryo-mutabakat-yazisi-255
import "../fixtures/surec-saati-sabah.mjs";
import { moveClock } from "../helpers.mjs";
import { W, ortam } from "./gider-255-ortak.mjs";

const o = await ortam("senaryo-mutabakat-yazisi-255");
const { api, must, ok, esit, adim, shot, store } = o;
const duz = text => String(text || "").replace(/\s+/g, " ").trim();
const gun = iso => moveClock(o.clock, [o.page], `${iso}T12:00:00+03:00`);
const kilit = iso => must(`kilit ${iso}`, api.put("/api/admin/period-lock", { lockedUntil: iso, force: true }));
const satir = (tutar, ek = {}) => [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, vatRate: 0, ...ek }];

const C = await o.cari("Ayşe Yılmaz", "customer");
await o.hareket(C, { kind: "debt", amount: "500", date: "2026-10-01" });
const { id: F } = await must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: "2026-10-02", lines: satir(1000), payment: { rest: "open" } }));
const { lines: [{ id: L }] } = await must("oku", api.get(`${W}/invoices/${F}`));
await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, issueDate: "2026-10-05", originalId: F, lines: satir(400, { originLineId: L }), payment: { rest: "open" } }));
const { record } = await must("şüpheli", api.post(`${W}/accounts/${C}/doubtful`, { amount: "500", date: "2026-10-06", reason: "lawsuit" }));
await gun("2027-01-14"); await o.hareket(C, { kind: "in", amount: "800", date: "2027-01-14", method: "cash", invoiceId: F, similarOk: true });
await gun("2027-01-20"); await kilit("2026-12-31");
await gun("2027-02-05"); await kilit("2027-01-31");
await gun("2027-02-20"); await must("çıkar", api.post(`${W}/accounts/${C}/doubtful/${record.id}/release`, { date: "2027-02-20" }));
await gun("2027-02-22"); await o.hareket(C, { kind: "in", amount: "200", date: "2027-02-10", method: "cash", similarOk: true });

const DURUM = "#adm-integrity-status";
const oku = async kosul => {
  await o.page.waitForFunction(([sel, k]) => new RegExp(k).test(document.querySelector(sel)?.textContent || ""), [DURUM, kosul], { timeout: 30000 });
  const [metin, sinif] = await o.page.$eval(DURUM, node => { node.scrollIntoView({ block: "center" }); return [node.textContent, node.className]; });
  return [duz(metin), /adm-error-text/.test(sinif) ? "kırmızı" : /adm-warn-text/.test(sinif) ? "sarı" : "renksiz"];
};
const sistem = async () => {
  await o.page.goto(`${o.server.base}/admin.html#system`, { waitUntil: "load" });
  await o.page.click('.adm-tabs [data-tab="system"]');
};
const kilitle = async iso => {
  const [y, m, d] = iso.split("-");
  await o.page.focus("#adm-period-date");
  await o.yaz(`${m}${d}${y}`);
  await o.page.keyboard.press("Tab");
  esit(await o.page.inputValue("#adm-period-date"), iso, "Son Kapalı Gün kutusu");
  await o.page.click("#adm-period-save");
  await o.page.waitForFunction(t => (document.querySelector("#adm-period-status")?.textContent || "").startsWith(t), `${d}.${m}.${y} ve öncesi kilitli`, { timeout: 30000 });
};

try {
  await o.giris();
  await adim("1. Sarı uyarı çalışan yolu yazar", async () => {
    await sistem();
    const [metin, renk] = await oku("Kural Değişikliği Farkı");
    esit(renk, "sarı", "renk");
    ok(metin.endsWith("bu fark düzeltme fişiyle kapanmaz. Ne yapmalı: Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün'e 31.12.2026 yazıp Kilitle'ye basın, sonra yeniden 31.01.2027 yazıp Kilitle'ye basın."), `ne yapılacağı yazılı: ${metin.slice(-230)}`);
    ok(!/Kural Farkı Düzeltme/.test(metin), "çalışmayan yol (Kural Farkı Düzeltme) yazmıyor");
    await shot("1-sari-uyari");
  });
  await adim("2. Yazan yol ekrandan izlenir: uyarı kalkar", async () => {
    const once = await o.bakiye(C);
    await kilitle("2026-12-31");
    await kilitle("2027-01-31");
    const [metin, renk] = await oku("denetim tamam — [^.]*tutarlı\\.\\s*$");
    esit([renk, /Uyarı|sapma/.test(metin)], ["renksiz", false], "renk ve uyarı");
    esit([await o.bakiye(C), once], [100, 100], "müşterinin borcu (önce, sonra)");
    await shot("2-uyari-kalkti");
  });
  await adim("3. Kırmızı uyarı: hangi müşteri, hangi satır, ne yapmalı; rapor aynı cümleyi yazar", async () => {
    const B = await o.cari("Berk Kaya", "customer");
    await o.hareket(B, { kind: "debt", amount: "500", date: "2027-02-01" });
    const did = (await must("şüpheli", api.post(`${W}/accounts/${B}/doubtful`, { amount: "500", date: "2027-02-05", reason: "lawsuit" }))).record.id;
    await o.hareket(B, { kind: "in", amount: "400", date: "2027-02-20", method: "cash", similarOk: true });
    await must("değersiz", api.post(`${W}/accounts/${B}/doubtful/${did}/write-off`, { amount: "50", date: "2027-02-18" }));
    const { id } = store.get("SELECT id FROM account_entries WHERE account_id = ? AND source = 'doubtful'", B);
    o.server.app.db.prepare("UPDATE account_entries SET amount = 200 WHERE id = ?").run(id);
    o.server.app.db.prepare("UPDATE fin_events SET try_minor = 20000 WHERE type = 'doubtful_writeoff' AND src_id = ?").run(id);
    await sistem();
    const [metin, renk] = await oku("sapma var");
    esit(renk, "kırmızı", "renk");
    const cumle = "Berk Kaya: 18.02.2027 tarihli 200,00 TL Değersiz Alacak satırı, o gün kayıtta kalan şüpheli tutarı (100,00 TL) aşıyor";
    ok(metin.includes(cumle), `müşteri ve satır: ${metin.slice(0, 330)}`);
    ok(metin.includes("Ne yapmalı: önce bu satırı silin (cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi)."), "ne yapmalı yazılı");
    ok(!/[a-z]+-[0-9a-f]{8}-/.test(metin), "iç kimlik yazmıyor");
    await shot("3-kirmizi-uyari");
    const { subtitle } = await must("Defter Mutabakatı", api.get(`${W}/report-center/defter-mutabakati`));
    ok(subtitle.includes(cumle), "Defter Mutabakatı raporu aynı cümleyi yazar");
  });
} catch (error) {
  ok(false, `beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await o.bitir();
}
