// 2.5.8 Güncelleme ve yedekte teklif ile sipariş (docs/devir/2.5.8-TEKLIF-PLANI.md kural 3, 13, 14; 2.5.8-GOREVLER/T2-teklif-devir.md 4). Eski dosya o sürümün GERÇEK koduyla üretilir ve onun kendi devriyle
// devredilir: o arşivlerde fatura kaleminin sipariş bağı sütunu yoktur.
// "Nasıl bozulur?": bağ sütunu olmayan arşiv "açılamadı" sayılır, siparişten fatura durur · güncelleme bakiyeyi değiştirir · eski devrin Yenile'si sipariş tablosunu siler · Geri Al, devirden sonra açılan siparişi
// uyarısız götürür · geri yüklenen yedekte kalan, yedekten sonraki faturayı saymayı sürdürür · sıfırlanan devirli şirkette numara eski siparişten sürer.
// DERS 59 — hangi yanlış kod geçerdi? Sütunsuz arşivi okunamadı sayan: "Kalan Hesaplanamıyor". Arşivin bütün faturalarını (bağsız) sayan: 60 eksik kalır. Yedekten dönünce eskiyi sayan: 30 yerine 20.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { ADMIN_PASSWORD, dataDirOf, geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { devret, sorgu } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { siparisIsleri } from "./fixtures/siparis-devir-258.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const taksitli = { cash: [], rest: "installments", installments: { count: 5, firstDue: "2027-01-08", everyMonths: 1 } };
const SUTUN = "SELECT COUNT(*) AS n FROM pragma_table_info('invoice_lines') WHERE name = 'order_line_id'";

describe("güncelleme: eski sürümün dosyasında teklif ve sipariş", () => {
  for (const surum of ["v2.5.5", "v2.5.6", "v2.5.7"])
    it(`${surum}: bakiyeler aynı, sipariş açılır, parça parça faturalanır; ${surum} ile devredilmiş dosyada Devri Yenile, Geri Al ve yeni devir`, { timeout: 300_000, skip: tagsAvailable([surum]) ? false : `${surum} etiketi yok` }, async () => {
      const kok = mkdtempSync(path.join(tmpdir(), "siparis-eski-"));
      after(() => removeTestDir(kok));
      const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
      const s = saat("2026-11-02");
      // 001 devredilmez, 002 o sürümün kendi devriyle devredilir; işler aynı.
      const eski = await bootVersion(surum, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
      const sirketler = {};
      const okunan = {};
      let iki;
      try {
        const api = await eski.login();
        iki = (await api.post("/api/companies", { name: "Devredilmiş" })).data.company;
        for (const id of ["sirket-001", iki.id]) {
          const p = islemler(api, id);
          s.gun("2026-11-02");
          const C = await p.cari("Eski Müşteri");
          s.gun("2026-12-10");
          const acik = await p.fatura(C, "2026-12-10", 60, { rest: "open" }, { fiyat: 30 });
          s.gun("2026-12-20");
          await p.fatura(C, "2026-12-20", 10, taksitli, { fiyat: 100 });
          await p.kayit(C, "in", 500, "2026-12-20");
          s.gun("2027-01-05");
          if (id === iki.id) await devret(api, id);
          s.gun("2027-01-10");
          await p.karttan(C, 200, "2027-01-10");
          sirketler[id] = { C, acik };
          okunan[id] = await p.oku(C);
          assert.equal(okunan[id].bakiye, 210000, "1.800 + 1.000 − 500 − 200");
        }
      } finally {
        await eski.close();
      }
      s.gun("2027-01-20");
      const side = await boot({ ...dizin, now: s.now });
      try {
        const arsiv = archiveFileOf(dataDirOf(side, iki.id), "2026");
        assert.equal(sorgu(arsiv, SUTUN)[0].n, 0, "ön koşul: eski arşivde bağ sütunu yok");
        const acilan = {};
        for (const id of ["sirket-001", iki.id]) {
          const p = islemler(side.api, id);
          const i = siparisIsleri(p);
          const { C } = sirketler[id];
          assert.deepEqual({ ...(await p.oku(C)), gecikmis: "" }, { ...okunan[id], gecikmis: "" }, "güncelleme bakiyeyi ve kartı değiştirmez");
          assert.equal((await p.ok("liste", side.api.get(p.w("offers?kind=order")))).items.length, 0);
          const bir = await i.siparis(C, "2027-01-20", [["Sandalye", 100, 30]]);
          assert.equal(bir.number, "SIP2027000001");
          await i.fatura(bir, [60], "2027-01-20");
          await i.fatura(bir, [10], "2027-01-20");
          assert.equal(await i.ozet(bir.id), "Kısmen Faturalandı | 70/0/30");
          assert.equal((await p.oku(C)).bakiye, 420000, "2.100 + 70 × 30");
          await p.mutabakat(`${id} güncellemeden sonra`);
          acilan[id] = bir;
        }
        // Eski sürümün devri yenilenir: Aralık faturası (bağsız) iptal edilir, sipariş aynen kalır.
        const p = islemler(side.api, iki.id);
        const i = siparisIsleri(p);
        const job = await yenileBaslat(side.api, iki.id);
        const q = islemler(side.api, iki.id, url => oturum(url, iki.id, job));
        assert.equal((await q.ok("oturumda liste", side.api.get(q.w("offers?kind=order")))).items.length, 0);
        await q.ok("oturumun kilidi", side.api.put(oturum("/api/admin/period-lock", iki.id, job), { lockedUntil: "2026-10-31", force: true }));
        await q.iptal(sirketler[iki.id].acik.id);
        const son = await bitir(side.api, job);
        assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
        assert.deepEqual([await i.ozet(acilan[iki.id].id), (await p.oku(sirketler[iki.id].C)).bakiye], ["Kısmen Faturalandı | 70/0/30", 240000], "4.200 − 1.800");
        // Geri Al: o günkü dosyada sipariş yoktu; gidecek belge sayısıyla söylenir. Sonra bu sürümle yeniden devredilir.
        const { info, job: geri } = await geriAl(side.api, { company: iki.id, code: iki.code });
        assert.equal(geri.state, "done", JSON.stringify(geri).slice(0, 600));
        assert.equal(info.sonrakiKayit.tablolar.find(row => row.tablo === "trade_docs")?.eklenen, 1);
        assert.equal((await p.ok("liste", side.api.get(p.w("offers?kind=order")))).items.length, 0);
        const yeni = await i.siparis(sirketler[iki.id].C, "2026-12-28", [["Sandalye", 100, 30]]);
        await i.fatura(yeni, [25], "2026-12-28");
        await devret(side.api, iki.id);
        assert.deepEqual([yeni.number, await i.ozet(yeni.id)], ["SIP2026000001", "Kısmen Faturalandı | 25/0/75"]);
        assert.equal(sorgu(arsiv, SUTUN)[0].n, 1, "bu sürümün arşivinde bağ var");
        await p.mutabakat("yeniden devirden sonra");
      } finally {
        await side.server.close();
      }
    });
});

describe("yedek tatbikatı ve sıfırlama (devredilmiş şirket)", () => {
  it("yedek → çalış → geri yükle → aynı kalan → yeniden çalış; Şirket Verisini Sıfırla'dan sonra iki tablo boş, numara 1'den", { timeout: 120_000 }, async () => {
    const s = saat("2026-12-01");
    const side = await boot({ now: s.now });
    try {
      const { company } = (await side.api.post("/api/companies", { name: "Yedekli" })).data;
      const p = islemler(side.api, company.id);
      const i = siparisIsleri(p);
      const C = await p.cari("Yedek Ltd");
      const bir = await i.siparis(C, "2026-12-01", [["Sandalye", 100, 30]]);
      s.gun("2026-12-20");
      await i.fatura(bir, [60], "2026-12-20");
      s.gun("2027-01-05");
      await devret(side.api, company.id);
      await i.fatura(bir, [10], "2027-01-05");
      const yedek = (await p.ok("yedek", side.api.post("/api/admin/backups", { scope: "one", companyId: company.id }))).backups[0].name;
      const geriYukle = async () => p.ok("geri yükle", side.api.post("/api/admin/backups/restore", { name: yedek, company: company.id, confirm: company.code, password: ADMIN_PASSWORD }));
      await i.fatura(bir, [10], "2027-01-05");
      await i.durum(bir.id, "close");
      await i.siparis(C, "2027-01-05", [["Masa", 1, 30]]);
      await geriYukle();
      assert.equal(await i.ozet(bir.id), "Kısmen Faturalandı | 70/0/30");
      assert.equal((await p.ok("liste", side.api.get(p.w("offers?kind=order")))).items.length, 1);
      const son = await i.fatura(bir, [30], "2027-01-05");
      assert.equal(await i.ozet(bir.id), "Tamamlandı | 100/0/0");
      await p.iptal(son.id);
      assert.deepEqual([await i.ozet(bir.id), (await p.oku(C)).bakiye], ["Kısmen Faturalandı | 70/0/30", 210000]);
      await p.mutabakat("geri yüklemeden sonra");
      await p.ok("sıfırla", side.api.post(`/api/companies/${company.id}/reset`, { mode: "all", confirm: company.code, password: ADMIN_PASSWORD }));
      assert.equal((await p.ok("liste", side.api.get(p.w("offers?kind=order")))).items.length, 0);
      const D = await p.cari("Yeni Başlayan Ltd");
      const ilk = await i.siparis(D, "2027-01-05", [["Sandalye", 100, 30]]);
      const eskiGun = await i.siparis(D, "2026-12-30", [["Sandalye", 100, 30]]);
      await i.fatura(ilk, [60], "2027-01-05");
      assert.deepEqual([ilk.number, eskiGun.number, await i.ozet(ilk.id)], ["SIP2027000001", "SIP2026000001", "Kısmen Faturalandı | 60/0/40"]);
    } finally {
      await side.server.close();
    }
  });
});
