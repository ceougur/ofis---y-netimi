// 2.5.3 — S-KS413-1 = A (Uzun Doğrulama #5899, tohum 3 / 4 / 6; KULLANICI KARARI 22.12.2026, AYNEN: "Önerini uygula, kuralı geri al"): kilit yokken yazılan iade taksitli faturanın kartını 2.5.2'deki gibi küçültür; kart, iade anında
// kimin ödediğine göre büyük KALMAZ. Örnek kararın kendi örneği: F 900 (3 × 300; 01.02 / 01.03 / 01.04.2027), 10.12 kart seçilmeden 300, D 1.000 (11.12), kilit yok, 10.01.2027 F'nin tamamı iade.
//   (1) Taksitlendirilebilecek borç bakiyedir: 700'lük Mevcut Borç kartı KABUL, 700,01 RET (2.5.3 son adayı 400 diyordu).
//   (2) Taksiti kapatan para sonradan kalkarsa (tahsilat silinir / çek karşılıksız çıkar) kart geri borçlanmaz: kart Kalan 0, Gecikmiş 1.000 = bakiye; hatırlatmada taksit yok (son aday: Kalan 300, Gecikmiş
//   700, vadesinden sonra 300'lük hatırlatma). 2.5.4 oh (OH-1 = TAM, kullanıcı 22.12.2026: "Hepsinde öneri"): hatırlatma tutarı cari kartındaki Gecikmiş Borç'tur → 700 / 1.000; kart taksit eklemez.
//   (3) Aynı kural iade Dönem Kilidi VARKEN yazılıp kilit sonradan KALKINCA da: kilitliyken kart 900 kalır (S-KS35-2 = A), kilit kalkınca 0'a iner; ödeme sonradan silinince kart borçlanmaz (son aday:
//   Toplam 300, silince Kalan 300). KS42-4 = A'nın kendi örneğiyle aynı yön (kilit kalkınca Toplam 0).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? Kartı büyük bırakıp yalnız 'taksitlendirilebilecek borç'u düzelten kod (1)'i geçer, (2)'de kırmızı; yalnız silmede yeniden küçülten kod çek satırında kırmızı;
// yalnız kilitsiz yazılan iadeyi düzelten kod (3)'te kırmızı.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const okOf = async (label, promise) => {
  const res = await promise;
  assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data?.data ?? res.data;
};
const W = p => `/api/workspace/${p}`;

async function kur(odeme, kilit = "") {
  const saat = { gun: "2026-12-01", dk: 0 };
  const server = await startTestServer({ now: () => new Date(`${saat.gun}T10:${String((saat.dk += 1) % 60).padStart(2, "0")}:00+03:00`) });
  const api = await loginAdmin(server);
  const C = (await okOf("cari", api.post(W("accounts"), { name: "KS413", type: "customer" }))).id;
  const F = (await okOf("F", api.post(W("invoices"), { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } } }))).id;
  saat.gun = "2026-12-10";
  let cek = "";
  if (odeme === "nakit") await okOf("300", api.post(W(`accounts/${C}/entries`), { kind: "in", amount: "300", method: "cash", date: "2026-12-10", note: "bağsız", cashForce: true }));
  else cek = (await okOf("çek", api.post(W("cheques"), { direction: "in", instrument: "cheque", amount: "300", accountId: C, issueDate: "2026-12-10", dueDate: "2026-12-20", serialNo: "KS413-1", bank: "Akbank", drawer: "KS413" }))).id;
  saat.gun = "2026-12-11";
  await okOf("D", api.post(W(`accounts/${C}/entries`), { kind: "debt", amount: "1000", date: "2026-12-11", note: "D" }));
  saat.gun = "2027-01-10";
  if (kilit) await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: kilit, force: true }));
  const kalem = (await okOf("F oku", api.get(W(`invoices/${F}`)))).lines[0].id;
  await okOf("iade", api.post(W("invoices"), { kind: "sale_return", accountId: C, issueDate: "2027-01-10", originalId: F, lines: [{ originLineId: kalem, name: "Mal", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { rest: "open" } }));
  const oku = async () => {
    const cari = await okOf("cari oku", api.get(W(`accounts/${C}`)));
    const kart = await okOf("kart oku", api.get(W(`plans/${cari.plans[0].id}`)));
    const alici = (await okOf("alıcılar", api.post(W("whatsapp/targets"), { kind: "message", all: true, status: "all" }))).recipients.find(x => x.id === C);
    return { bakiye: cari.totals.balance, gecikmis: cari.totals.overdueDebt, kartToplam: kart.totals.total, kartKalan: kart.totals.remaining, kartGeciken: kart.totals.overdue, hatirlatma: alici?.overdue?.amount ?? 0 };
  };
  return { server, api, saat, C, F, cek, oku };
}

describe("2.5.3 S-KS413-1 — iade taksitli faturanın kartını küçültür; ödemenin sonraki hâli karta borç yazmaz", () => {
  it("(1) iadeden sonra kalan borcun TAMAMI taksitlendirilir: 700 kabul, 700,01 ret", async () => {
    const x = await kur("nakit");
    try {
      assert.deepEqual(await x.oku(), { bakiye: 700, gecikmis: 700, kartToplam: 0, kartKalan: 0, kartGeciken: 0, hatirlatma: 700 });
      x.saat.gun = "2027-01-12";
      const fazla = await x.api.post(W("plans"), { accountId: x.C, name: "Kalan borç", total: "700,01", count: 2, firstDue: "2027-03-01", registeredOn: "2027-01-12", coversBalance: true });
      assert.equal(fazla.status, 400, "bakiyeden fazlası taksitlendirilemez");
      await okOf("Mevcut Borç kartı 700", x.api.post(W("plans"), { accountId: x.C, name: "Kalan borç", total: "700", count: 2, firstDue: "2027-03-01", registeredOn: "2027-01-12", coversBalance: true }));
    } finally {
      await x.server.close();
    }
  });
  for (const [ad, odeme] of [["bağsız tahsilat silinir", "nakit"], ["çek karşılıksız çıkar", "çek"]])
    it(`(2) taksiti kapatan para sonradan kalkarsa (${ad}) kart borçlanmaz: Kalan 0, Gecikmiş 1.000 = bakiye; 05.04'te hatırlatma da 1.000 (taksit eklenmez)`, async () => {
      const x = await kur(odeme);
      try {
        x.saat.gun = "2027-01-15";
        if (odeme === "nakit") {
          const satir = (await okOf("cari", x.api.get(W(`accounts/${x.C}`)))).ledger.find(l => (l.note || "").includes("bağsız"));
          await okOf("sil", x.api.del(W(`accounts/${x.C}/entries/${satir.entryId || satir.id}?cashForce=1`)));
        } else await okOf("karşılıksız", x.api.post(W(`cheques/${x.cek}/actions`), { action: "bounce", date: "2027-01-15" }));
        const beklenen = { bakiye: 1000, gecikmis: 1000, kartToplam: 0, kartKalan: 0, kartGeciken: 0, hatirlatma: 1000 };
        assert.deepEqual(await x.oku(), beklenen);
        x.saat.gun = "2027-04-05";
        assert.deepEqual(await x.oku(), beklenen);
      } finally {
        await x.server.close();
      }
    });
  it("(3) iade kilit VARKEN yazılıp kilit sonradan kalkarsa da kart 0'a iner; ödeme silinince borçlanmaz", async () => {
    const x = await kur("nakit", "2026-12-31");
    try {
      assert.deepEqual(await x.oku(), { bakiye: 700, gecikmis: 700, kartToplam: 900, kartKalan: 0, kartGeciken: 0, hatirlatma: 700 }, "kilitliyken kart küçülmez");
      x.saat.gun = "2027-01-15";
      await okOf("kilit kalkar", x.api.put("/api/admin/period-lock", { lockedUntil: "", force: true }));
      assert.deepEqual(await x.oku(), { bakiye: 700, gecikmis: 700, kartToplam: 0, kartKalan: 0, kartGeciken: 0, hatirlatma: 700 }, "kilit kalkınca");
      const satir = (await okOf("cari", x.api.get(W(`accounts/${x.C}`)))).ledger.find(l => (l.note || "").includes("bağsız"));
      await okOf("sil", x.api.del(W(`accounts/${x.C}/entries/${satir.entryId || satir.id}?cashForce=1`)));
      x.saat.gun = "2027-04-05";
      assert.deepEqual(await x.oku(), { bakiye: 1000, gecikmis: 1000, kartToplam: 0, kartKalan: 0, kartGeciken: 0, hatirlatma: 1000 }, "ödeme silinince");
    } finally {
      await x.server.close();
    }
  });
});
