// 2.5.5 go — KARŞILIĞI GİRİLMEMİŞ ÖDEME hatırlatmaya ve iletiye sayılmaz (S-255-6, S-255-14); cari kartındaki Gecikmiş Borç DEĞİŞMEZ. go-sunucu-girdi.md §5 hücre 27, 27b, 27c, 28;
// go-sozlesme.md §7, §8. DERS 59: Borç 2.000 (01.10) + avans 9.000 (16.10) — istisnasız 11.000; kartı da değiştiren 2.000; vadeyi karttan alan yine 01.10 olduğundan 27'nin eşi (avans daha eski)
// vadeyi ayırır. Eski kodda (t255-zemin) kırmızı: 11.000 hatırlatılır, iletide 2 kalem.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { bootOH } from "./odeme-hatirlatma-254-ortak.mjs";
import { AVANS, NOW, esit } from "./gider-odemesi-255-ortak.mjs";

const YOK = "Gecikmiş Borç Yok";

describe("2.5.5 go — hatırlatma ve ekstre iletisi", () => {
  let oh;
  const c = {};
  before(async () => {
    oh = await bootOH({ now: NOW });
    const cik = (cari, amount, date, extra = {}) => oh.entry(cari, { kind: "out", amount, date, method: "cash", ...extra });
    c.karma = await oh.cari("H27 Karma", { type: "other" });
    await oh.borc(c.karma, 2000, { date: "2026-10-01" });
    await cik(c.karma, 9000, "2026-10-16");
    c.eskiAvans = await oh.cari("H27 Eski Avans", { type: "other" });
    await cik(c.eskiAvans, 9000, "2026-09-16");
    await oh.borc(c.eskiAvans, 2000, { date: "2026-10-01" });
    c.avans = await oh.cari("H27c Yalnız Avans", { type: "other" });
    await cik(c.avans, 9000, "2026-10-16");
    c.cek = await oh.cari("H28 Çek", { type: "other" });
    await oh.must("çek", oh.ctx.api.post("/api/workspace/cheques", { direction: "out", instrument: "cheque", serialNo: "H28", bank: "Akbank", amount: "9000", issueDate: "2026-10-16", dueDate: "2026-12-30", accountId: c.cek.id }));
    c.musteri = await oh.cari("Müşteri Ödemesi", { type: "customer" });
    await cik(c.musteri, 700, "2026-10-16");
    c.cift = await oh.cari("Karşılığı Yazılmış", { type: "other" });
    await cik(c.cift, 9000, "2026-10-16", { expense: true, expenseCode: "rent" });
    c.tedarikci = await oh.cari("Tedarikçi Avansı", { type: "supplier" });
    await cik(c.tedarikci, 1000, "2026-10-16");
  });
  after(() => oh?.ctx.close());

  it("27 / 28 — hatırlatma 2.000 (vade 01.10); kartta 11.000; yalnız avansı olan elenir; müşteri ödemesi bugünkü gibi", async () => {
    const p = await oh.onizle(Object.values(c));
    const skip = Object.fromEntries(Object.entries(c).map(([key, item]) => [key, p.people.find(row => row.id === item.id).skip]));
    esit(skip, { karma: "", eskiAvans: "", avans: YOK, cek: YOK, musteri: "", cift: YOK, tedarikci: "Tedarikçi" });
    await oh.ac(Object.values(c));
    await oh.ctx.drain();
    esit(oh.giden(c.karma), [["01.10.2026", "2.000,00 TL", "11.000,00 TL (Borçlu)"]]);
    esit(oh.giden(c.eskiAvans), [["01.10.2026", "2.000,00 TL", "11.000,00 TL (Borçlu)"]]);
    esit(oh.giden(c.musteri), [["16.10.2026", "700,00 TL", "700,00 TL (Borçlu)"]]);
    esit([oh.giden(c.avans), oh.giden(c.cek), oh.giden(c.cift)], [[], [], []]);
  });

  it("kart: Gecikmiş Borç AYNEN, hatırlatma alanları ayrı; waFacts = kart", async () => {
    const beklenen = { karma: [11000, 2, "2026-10-01", 2000, 1, "2026-10-01"], eskiAvans: [11000, 2, "2026-09-16", 2000, 1, "2026-10-01"], avans: [9000, 1, "2026-10-16", 0, 0, ""], cek: [9000, 1, "2026-10-16", 0, 0, ""], musteri: [700, 1, "2026-10-16", 700, 1, "2026-10-16"], cift: [0, 0, "", 0, 0, ""] };
    const alanlar = t => [t.overdueDebt, t.overdueDebtCount, t.overdueSince, t.reminderDebt, t.reminderDebtCount, t.reminderSince];
    const admin = { id: "", role: "admin", permissions: [] };
    for (const [key, sayilar] of Object.entries(beklenen)) {
      esit(alanlar((await oh.kart(c[key])).totals), sayilar, key);
      esit(alanlar(oh.ctx.server.app.context.accounts.waFacts(c[key].id, admin).totals), sayilar, `${key} waFacts`);
    }
    const vade = await oh.must("Vade Takip", oh.ctx.api.get("/api/workspace/overview/vade-takip?preset=open"));
    esit(vade.rows.filter(row => row.ref?.id === c.cek.id).map(row => [row.label, row.avans, row.amount]), [[AVANS, true, 9000]]);
    esit(vade.rows.filter(row => row.ref?.id === c.musteri.id).map(row => [row.label, row.avans]), [["Tahsil Edilecek Borç", undefined]]);
    // Yalnız avanslar süzgeci (ekran, PDF, Excel) ve takvim / zil kalemi.
    const avans = await oh.must("avans süzgeci", oh.ctx.api.get("/api/workspace/overview/vade-takip?preset=open&direction=avans"));
    esit([avans.direction, avans.rows.length, avans.rows.every(row => row.avans === true), avans.dormant, avans.doubtful.amount, avans.totals.in.total.amount], ["avans", 5, true, [], 0, 37000]);
    for (const uzanti of ["pdf", "xlsx"]) esit((await oh.ctx.api.get(`/api/workspace/overview/vade-takip.${uzanti}?preset=open&direction=avans`)).status, 200);
    const zil = await oh.must("takvim", oh.ctx.api.get("/api/workspace/dues"));
    const kalem = (zil.items || zil.dues || []).find(item => item.accountId === c.avans.id);
    assert.ok(kalem, `takvimde avans kalemi yok: ${Object.keys(zil)}`);
    esit([kalem.label, kalem.avans, Boolean(kalem.entryId)], [AVANS, true, true]);
  });

  it("27b / 27c — toplu Cari Ekstresi iletisi: 'Vadesi geçen: 1 kalem, 2.000,00 TL'; yalnız avansı olanda satır YOK; Güncel bakiye değişmez", async () => {
    const res = await oh.must("alıcılar", oh.ctx.api.post("/api/workspace/whatsapp/targets", { kind: "statement", ids: Object.values(c).map(row => row.id), preset: "thisMonth" }));
    const kisi = key => res.recipients.find(row => row.id === c[key].id);
    esit(kisi("karma").overdue, { count: 1, amount: 2000 });
    assert.match(kisi("karma").statement, /Vadesi geçen: 1 kalem, 2\.000,00 TL/);
    assert.match(kisi("karma").statement, /Güncel bakiye: 11\.000,00 TL/);
    esit(kisi("avans").overdue, { count: 0, amount: 0 });
    assert.doesNotMatch(kisi("avans").statement, /Vadesi geçen/);
    assert.match(kisi("avans").statement, /Güncel bakiye: 9\.000,00 TL/);
    esit(kisi("tedarikci").overdue, { count: 0, amount: 0 });
    esit(kisi("musteri").overdue, { count: 1, amount: 700 });
  });
});
