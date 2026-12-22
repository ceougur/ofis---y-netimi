// 2.5.4 EH-5 — Kasa'sı 31 Aralık'ta EKSİ olan şirkette Yıl Sonu Devri (2.5.3 ve öncesinde devir "hesap tutmuyor" diye duruyordu).
// Kural yeni değil: ön denetimin bilgi satırı "Eksi kasa yeni yıla eksi açılışla geçer" diyor. Devir eksi kasayı çıkış yönünde işaretli açılış satırıyla yazıyor; yevmiye o satırı açılış değil
// gider (770.90) sayıyordu → devrin kendi hesap denetimi tutmuyordu. Doğrusu: B 519 / A 100 (artı kasanın B 100 / A 519 maddesinin tersi).
//
// NASIL BOZARIM (test bu listeden):
//   1. Yalnız ödeme / yalnız kasa çıkışı / çıkıştan küçük tahsilat: kasa eksi → devir durur ya da yeni yılın kasası, gideri, 519'u yanlış olur.
//   2. Artı kasada (karşıt örnek) sayı ya da yön değişir.
//   3. Devirli dosyanın Ocak Kasa'sı devirsiz dosyanınkinden farklı olur (devir satırı döneme gider diye girer; günün ilk satırı olmaz).
//   4. Kasa → Açılış Bakiyesi eksi açılışı görmez: ikinci bir açılış girilir, tutar artı görünür ya da yanlış neden yazılır ("sıfırdan büyük girin").
//   5. Ocak kilitlenince donmuş defter / Mutabakat Testi bozulur.
//   6. Devri Geri Al ve Devri Yenile (eksi → artı, artı → eksi) açılışın yönünü çevirmez.
//   7. Arka arkaya iki yıl eksi devir.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K, at, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { geriAl, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";

const kurus = value => Math.round((Number(value) || 0) * 100);
const kokler = [];
after(() => {
  for (const kok of kokler) rmSync(kok, { recursive: true, force: true });
});
/** Akan sahte saat (yerel 10:00 — her saat diliminde aynı gün). */
function saat(ilk) {
  let gun = ilk;
  let t0 = Date.now();
  return { now: () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0)), gun: yeni => { gun = yeni; t0 = Date.now(); } };
}
/** Kendi kurulumunda bir şirket (002) ve işlemleri. */
async function kur(gun = "2026-12-20") {
  const kok = mkdtempSync(path.join(tmpdir(), "eksi-kasa-"));
  kokler.push(kok);
  const s = saat(gun);
  const side = await boot({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), now: s.now });
  const { api } = side;
  const company = (await must("şirket", api.post("/api/companies", { name: "Eksi Kasa" }))).company.id;
  const w = url => at(`/api/workspace/${url}`, company);
  const p = {
    side, api, company, w, gun: s.gun,
    cari: async (name, type) => (await must("cari", api.post(w("accounts"), { name, type }))).id,
    kayit: (cari, kind, amount, date) => must(`${kind} ${date}`, api.post(w(`accounts/${cari}/entries`), { kind, amount: String(amount), date, note: kind, method: "cash", cashForce: true })),
    kasa: (kind, amount, date, adres = w) => must(`kasa ${kind} ${date}`, api.post(adres("cash"), { kind, amount: String(amount), date, description: `Kasa ${kind} ${amount}`, method: "cash", cashForce: true })),
    donem: (from, to) => must("Kasa", api.get(w(`cash?from=${from}&to=${to}`))),
    bakiye: async () => kurus((await must("Kasa", api.get(w("cash")))).totals.balance),
    mizan: async (from, to) => {
      const { trial } = await must("Ana Defter", api.get(w(`ledger?from=${from}&to=${to}`)));
      return Object.fromEntries(trial.accounts.map(row => [row.code, kurus(row.balance)]).filter(([, net]) => net));
    },
    acilislar: () => read(liveOf(side, company), "SELECT kind, amount, date, devir_run <> '' AS devir FROM cash_entries WHERE is_opening = 1").map(row => `${row.kind} ${kurus(row.amount)} ${row.date}${row.devir ? " devir" : ""}`),
    /** Yıl Sonu Devri (ön izleme → uygula → bitiş). */
    devir: async (cutoff = K) => {
      const preview = await previewOf(api, { company, cutoff });
      assert.equal(preview.state, "done", `ön izleme: ${JSON.stringify(preview.error || {}).slice(0, 400)}`);
      const started = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
      assert.equal(started.status, 200, `devir: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
      const job = await waitJob(api, started.data.id);
      return { preview, job };
    },
    devret: async cutoff => {
      const { job } = await p.devir(cutoff);
      assert.equal(job.state, "done", `devir durdu: ${JSON.stringify((job.nedenler || []).map(n => [n.kod, n.neOldu])).slice(0, 700)}`);
    },
    mutabakat: async label => {
      const res = await must("Mutabakat Testi", api.get(w("ledger/integrity")));
      assert.equal(res.ok, true, `${label}: mutabakat bozuk ${JSON.stringify(res.failures).slice(0, 900)}`);
    },
    kapat: () => side.server.app.close(),
  };
  return p;
}
/** Tedarikçiye kasadan 900,00 ödeme: 31 Aralık'ta Kasa −900,00. */
async function eksiDosya() {
  const p = await kur();
  p.tedarikci = await p.cari("Tedarikçi", "supplier");
  await p.kayit(p.tedarikci, "out", 900, "2026-12-10");
  return p;
}

describe("2.5.4 EH-5: Kasa 31 Aralık'ta eksiyken Yıl Sonu Devri", () => {
  const DUZEN = [
    { ad: "kasadan tedarikçiye 900,00 ödeme", kasa: -90000, satir: `out 90000 2027-01-01 devir`, kur: async p => p.kayit(await p.cari("Tedarikçi", "supplier"), "out", 900, "2026-12-10") },
    {
      ad: "kasa çıkışı 50,00 ve müşteriden 20,00 tahsilat (31 Aralık)", kasa: -3000, satir: `out 3000 2027-01-01 devir`,
      kur: async p => {
        await p.kasa("out", 50, "2026-12-10");
        await p.kayit(await p.cari("Müşteri", "customer"), "in", 20, "2026-12-15");
      },
    },
    {
      ad: "karşıt örnek — artı kasa: 1.000,00 giriş, 900,00 ödeme", kasa: 10000, satir: `in 10000 2027-01-01 devir`,
      kur: async p => {
        await p.kasa("in", 1000, "2026-12-09");
        await p.kayit(await p.cari("Tedarikçi", "supplier"), "out", 900, "2026-12-10");
      },
    },
  ];
  for (const duzen of DUZEN) {
    it(`D — ${duzen.ad}: devir biter; açılış 519 karşılığı yazılır, gider doğmaz`, async () => {
      const p = await kur();
      try {
        await duzen.kur(p);
        assert.equal(await p.bakiye(), duzen.kasa, "ön koşul: 31 Aralık kasası");
        p.gun("2027-01-05");
        const { preview, job } = await p.devir();
        const uyari = preview.result.onDenetim.uyarir.filter(row => row.kod === "eksi-kasa").length;
        assert.equal(uyari, duzen.kasa < 0 ? 1 : 0, "'Eksi Kasa' bilgisi yalnız eksi kasada");
        assert.equal(job.state, "done", `devir durdu: ${JSON.stringify((job.nedenler || []).map(n => [n.kod, n.neOldu])).slice(0, 700)}`);
        assert.equal(await p.bakiye(), duzen.kasa, "yeni yılın kasası arşivin kapanışı");
        assert.deepEqual(p.acilislar(), [duzen.satir]);
        const mizan = await p.mizan("2027-01-01", "2027-01-31");
        assert.equal(mizan[100] || 0, duzen.kasa, `100 Kasa ${JSON.stringify(mizan)}`);
        assert.equal(mizan[519] || 0, 0, "519 kapanır (açılışların toplamı sıfır)");
        assert.deepEqual(Object.keys(mizan).filter(code => /^[67]/.test(code)), [], "yeni yılda gelir / gider doğmaz");
        await p.mutabakat("devirden sonra");
      } finally {
        await p.kapat();
      }
    });
  }

  it("K — devirli = devirsiz: Ocak Kasa'sı, Kasa Hareketleri raporu ve günün ilk satırı", async () => {
    const devirli = await eksiDosya();
    const devirsiz = await eksiDosya();
    try {
      for (const p of [devirli, devirsiz]) {
        p.gun("2027-01-05");
        // Ocak hareketi DEVİRDEN ÖNCE girilir: açılış satırı ondan sonra yazılsa da günün ilk satırı olmalı.
        await p.kasa("in", 250, "2027-01-01");
      }
      await devirli.devret();
      const oku = async p => {
        const kasa = await p.donem("2027-01-01", "2027-01-31");
        const rapor = await must("rapor", p.api.get(p.w("report-center/kasa-hareketleri?from=2027-01-01&to=2027-01-31")));
        return {
          kasa: [kasa.opening, kasa.period.in, kasa.period.out, kasa.totals.balance].map(kurus),
          satirlar: kasa.entries.map(row => [row.date, row.kind, kurus(row.amount), kurus(row.balance)].join(" ")),
          rapor: [rapor.report?.rows ?? rapor.rows, rapor.report?.summary ?? rapor.summary],
        };
      };
      const beklenen = await oku(devirsiz);
      assert.deepEqual(beklenen.kasa, [-90000, 25000, 0, -65000], "ön koşul: devirsiz dosya");
      assert.ok(beklenen.rapor[0]?.length, "rapor satırları okundu");
      assert.deepEqual(await oku(devirli), beklenen);
      const hepsi = (await must("Kasa", devirli.api.get(devirli.w("cash")))).entries;
      assert.deepEqual(hepsi.map(row => [row.date, row.kind, kurus(row.amount), kurus(row.balance), row.opening === true].join(" ")), ["2027-01-01 out 90000 -90000 true", "2027-01-01 in 25000 -65000 false"]);
    } finally {
      await devirli.kapat();
      await devirsiz.kapat();
    }
  });

  it("A — Kasa → Açılış Bakiyesi: eksi tutar görünür, ikinci açılış girilmez, neden açık yazılır; kilit ve Devri Geri Al", async () => {
    const p = await eksiDosya();
    try {
      p.gun("2027-01-05");
      await p.devret();
      const { opening } = await must("açılış", p.api.get(p.w("cash/opening")));
      assert.deepEqual([kurus(opening?.amount), opening?.date], [-90000, "2027-01-01"]);
      const gonder = (amount, date = "2027-01-01") => p.api.post(p.w("cash/opening"), { amount, date, openingId: opening.id, updatedAt: opening.updatedAt || "" });
      for (const [ad, amount, date] of [["artı tutar", "500"], ["aynı sayı artı", "900"], ["boş tutar", ""], ["aynı tutar başka gün", "-900,00", "2027-01-02"], ["arşivdeki gün", "500", "2026-12-30"]]) {
        const res = await gonder(amount, date);
        assert.deepEqual([res.status, res.code], [409, "devir-row"], `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
        assert.match(res.error, /-900,00 TL/, `${ad}: tutar işaretiyle yazılır`);
        assert.match(res.error, /Devri Yenile/, `${ad}: ne yapılacağı yazılır`);
      }
      const ayni = await gonder("-900,00");
      assert.deepEqual([ayni.status, ayni.data.unchanged], [200, true], "değişmeyen form: değişiklik yok");
      // Satırın kendisi de (Kasa'daki ✎ / ×) normal ekrandan değişmez.
      const put = await p.api.put(p.w(`cash/${opening.id}`), { kind: "out", amount: "100", date: "2027-01-01", description: "deneme" });
      const del = await p.api.del(p.w(`cash/${opening.id}`));
      assert.deepEqual([put.status, put.code, del.status, del.code], [409, "devir-row", 409, "devir-row"]);
      assert.deepEqual(p.acilislar(), ["out 90000 2027-01-01 devir"]);
      await p.kasa("in", 1000, "2027-01-05");
      assert.equal(await p.bakiye(), 10000);

      // Ocak kilitlenir (defter donar): sayılar aynı, Mutabakat Testi tamam.
      p.gun("2027-02-03");
      const once = await p.mizan("2027-01-01", "2027-01-31");
      await must("Dönem Kilidi", p.api.put(at("/api/admin/period-lock", p.company), { lockedUntil: "2027-01-31", force: true }));
      assert.deepEqual(await p.mizan("2027-01-01", "2027-01-31"), once);
      assert.equal(once[100], 10000, JSON.stringify(once));
      await p.mutabakat("Ocak kilitli");
      await must("kilit kalkar", p.api.put(at("/api/admin/period-lock", p.company), { lockedUntil: K, force: true }));

      const { job } = await geriAl(p.api, { company: p.company, code: "002" });
      assert.equal(job.state, "done", `geri al: ${JSON.stringify(job.nedenler || job).slice(0, 600)}`);
      assert.deepEqual([await p.bakiye(), p.acilislar()], [-90000, []], "eski dosya aynen döndü");
      await p.mutabakat("geri alındıktan sonra");
    } finally {
      await p.kapat();
    }
  });

  it("Y — Devri Yenile açılışın yönünü çevirir: eksi → artı → eksi", async () => {
    const p = await eksiDosya();
    try {
      p.gun("2027-01-05");
      await p.devret();
      await p.kasa("in", 40, "2027-01-05");
      const yenile = async (kind, amount, beklenen) => {
        const job = await yenileBaslat(p.api, p.company);
        await p.kasa(kind, amount, "2026-12-20", url => oturum(`/api/workspace/${url}`, p.company, job));
        const son = await bitir(p.api, job);
        assert.equal(son.state, "done", `yenile: ${JSON.stringify(son.nedenler || son).slice(0, 700)}`);
        assert.deepEqual(p.acilislar(), [beklenen]);
        await p.mutabakat(`yenilendi (${beklenen})`);
      };
      await yenile("in", 1000, "in 10000 2027-01-01 devir");
      assert.equal(await p.bakiye(), 14000);
      await yenile("out", 300, "out 20000 2027-01-01 devir");
      assert.equal(await p.bakiye(), -16000);
    } finally {
      await p.kapat();
    }
  });

  it("Z — arka arkaya iki yıl: 2027 de eksi kasayla devredilir", async () => {
    const p = await eksiDosya();
    try {
      p.gun("2027-01-05");
      await p.devret();
      await p.kasa("in", 200, "2027-01-05");
      p.gun("2028-01-05");
      await p.devret("2027-12-31");
      assert.deepEqual([await p.bakiye(), p.acilislar()], [-70000, ["out 70000 2028-01-01 devir"]]);
      const mizan = await p.mizan("2028-01-01", "2028-01-31");
      assert.deepEqual([mizan[100], mizan[519] || 0, Object.keys(mizan).filter(code => /^[67]/.test(code))], [-70000, 0, []], JSON.stringify(mizan));
      await p.mutabakat("ikinci devirden sonra");
    } finally {
      await p.kapat();
    }
  });
});
