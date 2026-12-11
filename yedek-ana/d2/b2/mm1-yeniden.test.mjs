// MM-1 yeniden üretimi (ana oturum, 11.12.2026 — MS/UX son aday raporunun ORTA bulgusu; ders 16). t252-b2 (04fa11d18) kopyasında koşulur, depoya girmez.
// Akış: 001'de d4c2/d4c3 ortak verisi (Aralık KDV'li satış + Aralık mahsubu) + takaslı devir + yeniden başlatma -> Devri Yenile oturumu -> oturumda mahsup GERİ ALINMADAN
// geç Aralık alış faturası (28.12.2026, 500 + %20 KDV, açık) -> Bitir. Gözlenen her şey çıktıya yazılır. İddialar MS/UX raporunun söyledikleri (bulgu VARSA geçer).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { NOW, ROOT, must } from "./fixtures/devir-d4b2-ortak.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001, oturumOf, renewStatus, rootWithDevir } from "./fixtures/d4c3-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const roots = [];
const servers = [];
const track = side => {
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of [...new Set(roots)]) removeTestDir(dir);
});
const yaz = (ad, deger) => console.log(`# MM1 ${ad}: ${typeof deger === "string" ? deger : JSON.stringify(deger)}`);
const gecFaturalar = list => (list?.invoices || []).filter(row => String(row.issueDate || row.issue_date || "").startsWith("2026-12-28"));

describe("MM-1 yeniden üretimi", () => {
  it("Bitir ön denetimde durunca oturuma girilen düzeltme", async () => {
    const { side } = await rootWithDevir({ now: NOW, track });
    const api = side.api;
    const job = await yenileBaslat(api, ROOT);
    yaz("oturum", { id: job.id, state: job.state });
    const ted = await must("tedarikçi", api.post(oturumOf("/api/workspace/accounts", ROOT, job), { name: "Geç Gelen Tedarikçi", type: "supplier" }));
    const fat = await must("geç alış faturası", api.post(oturumOf("/api/workspace/invoices", ROOT, job), { kind: "purchase", accountId: ted.id, number: "GEC-1", issueDate: "2026-12-28", lines: [{ name: "Malzeme", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
    yaz("fatura", { id: fat.id, number: fat.number || fat.invoice?.number || "" });
    const oturumda = await must("oturumdaki alış faturaları", api.get(oturumOf("/api/workspace/invoices?tab=purchase", ROOT, job)));
    yaz("oturumda 28.12 faturası", gecFaturalar(oturumda).length);
    assert.equal(gecFaturalar(oturumda).length, 1, `fatura oturuma girildi: ${JSON.stringify(oturumda).slice(0, 600)}`);
    const bitti = await bitir001(api, job);
    yaz("bitir state", bitti.state);
    yaz("nedenler", (bitti.nedenler || []).map(n => ({ baslik: n.baslik, neOldu: n.neOldu, guvence: n.guvence, neYapmali: n.neYapmali })));
    const durum = await renewStatus(api);
    yaz("arşiv satırı", durum);
    const sonra = await api.get(oturumOf("/api/workspace/invoices?tab=purchase", ROOT, job));
    yaz("kapanan oturum adresi", { status: sonra.status, hata: sonra.data?.error || "", kod: sonra.data?.code || "" });
    const arsiv = await api.get("/api/workspace/invoices?tab=purchase&hofArchive=2026");
    yaz("arşivde 28.12 faturası", { status: arsiv.status, adet: gecFaturalar(arsiv.data).length, hata: arsiv.data?.error || "" });
    const job2 = await yenileBaslat(api, ROOT);
    const yeni = await must("yeni oturumdaki alış faturaları", api.get(oturumOf("/api/workspace/invoices?tab=purchase", ROOT, job2)));
    yaz("yeni oturumda 28.12 faturası", gecFaturalar(yeni).length);
    // MS/UX raporunun iddiaları:
    assert.equal(bitti.state, "stopped");
    const basliklar = (bitti.nedenler || []).map(n => n.baslik);
    assert.ok(basliklar.includes("Ön Denetim Devri Durdurdu"), basliklar.join(" | "));
    assert.ok(basliklar.includes("Mahsuptan Sonra Değişen KDV Ayı Var"), basliklar.join(" | "));
    assert.ok((bitti.nedenler || []).some(n => n.guvence === "Verileriniz değişmedi"), "ileti 'Verileriniz değişmedi' der");
    assert.equal(gecFaturalar(yeni).length, 0, "yeni oturumda fatura yok (düzeltme kayboldu)");
  });
});
