// 2.5.2 D4c TUR 2 — D: D5 TUR 2'nin SUNUCU GİRDİLERİ (d5-rapor §11 'D4c TUR 2'YE' 1–5 + seçici + yedek adı). Her uç devirsiz (takastan ÖNCE) ve devirli (takastan SONRA) okunur:
// devirsizde yanıt AYNEN (yeni alan yok), devirlide yeni alan dolu (ders 59: tabanın kodu bu alanları hiç vermez → kırmızı; alanı boş / yanlış kaynaktan dolduran kod sayılarda düşer).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createUser, removeTestDir } from "./helpers.mjs";
import { NOW, at, boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { onBilgi } from "./fixtures/devir-d4c1-ortak.mjs";
import { YIL, yenileVerisi } from "./fixtures/d4c2-yenile-ortak.mjs";

const roots = [];
const servers = [];
const track = side => {
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of roots) removeTestDir(dir);
});
const SELECTOR = (account, side = "sale") => `/api/workspace/invoices?tab=all&status=issued&pay=open&side=${side}&account=${account}&limit=200`;
/** Yanıtta açık (true) yazma bayrakları: can… (okuma bayrakları hariç) ve editable. */
function openFlags(value, pathName = "", out = []) {
  if (Array.isArray(value)) value.forEach((item, index) => openFlags(item, `${pathName}[${index}]`, out));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (item === true && (key === "editable" || (/^can[A-Z]/.test(key) && !["canReport", "canRefresh"].includes(key)))) out.push(`${pathName}.${key}`);
      else openFlags(item, `${pathName}.${key}`, out);
    }
  }
  return out;
}

describe("D4c TUR 2 — D: D5 TUR 2'nin sunucu girdileri", () => {
  let side;
  let company;
  let ids;
  let cheque;
  const devirsiz = {};
  before(async () => {
    side = track(await boot({ now: NOW }));
    company = (await must("002", side.api.post("/api/companies", { name: "Girdi Şirketi" }))).company.id;
    ids = await yenileVerisi(side.api, company);
    const api = side.api;
    const post = (label, url, body) => must(label, api.post(at(url, company), body));
    await api.post(at("/api/workspace/bank/setup/dismiss", company), {});
    const bank = (await post("banka", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } })).id;
    cheque = (await post("alınan çek", "/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.c3, amount: "300", issueDate: "2026-11-10", dueDate: "2027-01-25", serialNo: "GRD-1", bank: "Ziraat" })).id;
    await post("Aralık'ta bankaya tahsile", `/api/workspace/cheques/${cheque}/actions`, { action: "bank-deposit", date: "2026-12-10", bankAccountId: bank, method: "cash", cashForce: true });
    // Devirsiz (takastan önce) yanıtlar.
    devirsiz.cheque = await must("çek (devirsiz)", api.get(at(`/api/workspace/cheques/${cheque}`, company)));
    devirsiz.selector = await must("seçici (devirsiz)", api.get(at(SELECTOR(ids.c3), company)));
    devirsiz.invoice = await must("fatura (devirsiz)", api.get(at(`/api/workspace/invoices/${ids.inv}`, company)));
    const done = await takas(api, { company });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
  });

  it("(1) yönetici olmayan kullanıcı arşiv bilgisini okur (yalnız görebildiği şirketler, dosya yolu yok); yönetici ucu ona kapalı", async () => {
    const user = await createUser(side.server, side.api, { username: "girdi-muhasebe", role: "muhasebe", password: "Muhasebe-2026!" });
    const res = await user.get("/api/admin/devir/arsiv-bilgi");
    assert.equal(res.status, 200, JSON.stringify(res.data).slice(0, 300));
    const rows = res.data.data?.archives;
    assert.ok(Array.isArray(rows), JSON.stringify(res.data).slice(0, 300));
    // Kullanıcıya 002 yetkisi verilmedi: 002'nin arşivi listede YOK (yönetici görüyor — aşağıda); hepsini veren kod burada düşer.
    assert.deepEqual(rows.filter(row => row.companyId === company), []);
    for (const row of rows) {
      assert.deepEqual(Object.keys(row).sort(), ["companyId", "companyLabel", "createdAt", "cutoff", "readOnly", "renewedAt", "year"]);
      assert.equal(row.readOnly, true);
    }
    const admin = await must("arşiv bilgisi (yönetici)", side.api.get("/api/admin/devir/arsiv-bilgi"));
    assert.deepEqual(admin.archives.filter(row => row.companyId === company).map(row => ({ year: row.year, cutoff: row.cutoff })), [{ year: YIL, cutoff: "2026-12-31" }]);
    const closed = await user.get("/api/admin/devir/archives");
    assert.equal(closed.status, 403);
  });

  it("(2) çek yanıtında arşiv künyesi: devirli dosyada collection.archive (Arşiv 2026 + tahsil fişinin no'su + asıl gün); devirsizde alan YOK", async () => {
    assert.ok(devirsiz.cheque.collection, "ön koşul: devirsizde de tahsilde");
    assert.equal("archive" in devirsiz.cheque.collection, false);
    const live = await must("çek (devirli)", side.api.get(at(`/api/workspace/cheques/${cheque}`, company)));
    const archive = live.collection.archive;
    assert.equal(archive.yil, YIL);
    assert.equal(archive.label, `Arşiv ${YIL}`);
    assert.equal(archive.tarih, "2026-12-10");
    assert.equal(archive.fisNo, devirsiz.cheque.collection.eventNo, "arşivdeki tahsil fişinin numarası (devirsizdeki fiş)");
    assert.notEqual(live.collection.eventNo, archive.fisNo, "yeni yılın devir fişi ayrı");
    // Liste aynı künyeyi tek sorguyla verir (satır başına okuma yok); devirsiz listede alan yok.
    const list = await must("çek listesi (devirli)", side.api.get(at("/api/workspace/cheques?limit=200", company)));
    const row = (list.cheques || list.items || list.rows || []).find(item => item.id === cheque);
    assert.ok(row, `liste satırı: ${JSON.stringify(list).slice(0, 300)}`);
    assert.deepEqual(row.collection?.archive, archive);
  });

  it("(3) uygulanmış devrin Devir Raporu ucu (ekran / PDF / Excel) — program yeniden açılınca da; son Geri Al bilgisi", async () => {
    const report = await must("rapor", side.api.get(`/api/admin/devir/rapor?company=${company}`));
    assert.equal(report.yil, YIL);
    assert.match(report.runId, /^devir-2026-/);
    assert.ok(report.rapor && typeof report.rapor === "object");
    assert.equal(report.sonGeriAl, null);
    const pdf = await side.api.raw?.("GET", `/api/admin/devir/rapor.pdf?company=${company}`);
    if (pdf) assert.equal(pdf.status, 200);
    side = track(await restart(side));
    const again = await must("rapor (yeniden açılış)", side.api.get(`/api/admin/devir/rapor?company=${company}`));
    assert.equal(again.runId, report.runId);
    assert.deepEqual(again.rapor, report.rapor);
    const info = await must("ön bilgi", onBilgi(side.api, company));
    assert.equal(info.sonGeriAl, null);
    const none = await side.api.get(`/api/admin/devir/rapor?company=sirket-001`);
    assert.equal(none.status, 404);
    assert.match(none.data.error, /devri uygulanmamış/);
  });

  it("(5) arşiv örneğinde yazma bayrakları KAPALI (sunucu); aynı uç canlıda açık bayrak verir; arşive yazma 403", async () => {
    assert.ok(openFlags(devirsiz.invoice).length > 0, "ön koşul: canlıda faturanın yazma bayrağı açık");
    const archived = await must("fatura (arşiv)", side.api.get(`${at(`/api/workspace/invoices/${ids.inv}`, company)}&hofArchive=${YIL}`));
    assert.deepEqual(openFlags(archived), []);
    const accountView = await must("cari (arşiv)", side.api.get(`${at(`/api/workspace/accounts/${ids.c2}`, company)}&hofArchive=${YIL}`));
    assert.deepEqual(openFlags(accountView), []);
    const write = await side.api.post(`${at("/api/workspace/cash", company)}&hofArchive=${YIL}`, { kind: "in", amount: "1", date: "2026-12-30", description: "x", cashForce: true });
    assert.equal(write.status, 403);
  });

  it("(6) Kapatılacak Fatura seçicisi: devirli dosyada devir kalemi (eski no, tarih, kalan); devirsizde alan YOK", async () => {
    assert.equal("devirKalemleri" in devirsiz.selector, false);
    const invoiceNo = devirsiz.invoice.invoice?.number || devirsiz.invoice.number;
    const res = await must("seçici (devirli)", side.api.get(at(SELECTOR(ids.c3), company)));
    assert.deepEqual(res.devirKalemleri.map(row => ({ id: row.id, number: row.number, issueDate: row.issueDate, total: row.total, remaining: row.remaining })), [
      // Kalem: fatura 1.200,00 − devirden önce alınan bağsız çek 300,00 (tek borç sırası en eski açık kaleme) = 900,00; kalan = 900,00 − kaleme bağlı Ocak tahsilatı 400,00 = 500,00.
      { id: `devir-${YIL}-kalem-inv:${ids.inv}`, number: invoiceNo, issueDate: "2026-12-12", total: 900, remaining: 500 },
    ]);
    const purchase = await must("seçici (alış)", side.api.get(at(SELECTOR(ids.c3, "purchase"), company)));
    assert.equal("devirKalemleri" in purchase, false);
  });

  it("(7) devir yedeğinin satırı: ham klasör adı yerine iş adı · yıl · gün saat · alan", async () => {
    const list = await must("devir yedekleri", side.api.get("/api/admin/devir/backups"));
    const mine = list.backups.filter(item => item.company?.id === company || item.companyId === company);
    assert.ok(mine.length >= 1);
    assert.match(mine[0].title, /^Devir Öncesi Yedek · 2026 · \d{2}\.\d{2}\.\d{4} \d{2}:\d{2}( · .+)?$/);
    const info = await must("ön bilgi", onBilgi(side.api, company));
    assert.equal(info.yedek.baslik, mine.find(item => item.name === info.yedek.ad)?.title);
  });
});
