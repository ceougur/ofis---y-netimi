// 2.5.4 D1 tur 2 (ana oturumun bulgusu, 23.12.2026) — aynı carinin önceki yıldan AÇIK satış faturası ile yeni yılın açık ALIŞ faturası: borç sırası ikisini netleştirir (cari kartı, Vade Takip, Taksitler hep böyle);
// devirli dosyada iki okuyucu devreden kalemi BRÜT gösteriyordu, devirsiz dosyadan ayrışıyordu:
//   C) Alacak Yaşlandırma (yayımlanmış 2.5.2 ve 2.5.3'te de): fatura kendi diliminde brüt kalıyor, fark faturasız borçtan düşüyordu — toplam doğru, dilim ve gün yanlış.
//   D) Cari yetkisi olmayan kullanıcının Nakit Akışı (2.5.3'te de); D1'in ilk turunda ayrıca şüpheliye alınmış pay beklenen tahsilat sayılıyordu (yayımlanmadı).
// KÂHİN (ders 5): devredilmeyen, kilitlenmeyen ikiz; sayılar ayrıca ELLE: alış faturası en eski vadeli açık borcu kapatır, şüpheli pay nakit tahminine girmez. 'Açık Faturalar' BRÜT kalır (S-KTAH-1 = A).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Brüt okuyan: C1, C2, C4, D3; netleştirip şüpheliyi düşmeyen: D1, D2, D5; şüpheliyi yaşlandırmadan da düşen: C3; alışı hep faturadan değil en yeni borçtan düşen: C1, C4;
//   yeni yılın alışını devir gününden sonra yazılınca unutan: C2; Açık Faturalar'ı da netleştiren: "Açık Faturalar".
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { DEVIR, alis, borc, cariler, devret, fatura, kart, okunan, siraliAdimlar, supheli, yuru } from "./fixtures/supheli-devir-254-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ILK = "2027-01-06";
const SONRA = "2027-01-25";
const X = fatura("X", 1000, "2026-09-01", "2026-10-01");
// yas: [vade gecikme günü, vadesi gelmemiş, 1–30, 31–60, 61–90, 90+, faturasız, şüpheli, toplam]; nakit: [tarih, tutar] — TL.
const HUCRELER = {
  C1: { ad: "X 1.000 + Borç Yaz 500 (20.12.2026); devirden önce 300 alış → X'ten", adimlar: [X, borc(500, "2026-12-20"), alis(300, "2027-01-03")], yas: { [ILK]: [97, 0, 500, 0, 0, 700, 500, 0, 1200], [SONRA]: [116, 0, 0, 500, 0, 700, 500, 0, 1200] } },
  C2: { ad: "alış devirden sonra (08.01)", adimlar: [X, borc(500, "2026-12-20"), alis(300, "2027-01-08")], yas: { [ILK]: [97, 0, 500, 0, 0, 1000, 500, 0, 1500], [SONRA]: [116, 0, 0, 500, 0, 700, 500, 0, 1200] } },
  C3: { ad: "C1 + 900'ü şüpheliye: alış önce şüpheliyi kapatır (600 kalır), dilimler aynı", adimlar: [X, borc(500, "2026-12-20"), supheli(900, "2026-12-22"), alis(300, "2027-01-03")], yas: { [ILK]: [97, 0, 500, 0, 0, 700, 500, 600, 1200], [SONRA]: [116, 0, 0, 500, 0, 700, 500, 600, 1200] } },
  C4: {
    ad: "X 200 (07.05) + Borç Yaz 900 (03.09) + kart 2 × 350 (01.10, 01.11); 200 alışın 100'ü X ile Mahsup Et, kalanı da X'ten",
    adimlar: [kart(700, "2026-03-16", "2026-10-01"), fatura("X", 200, "2026-05-07", "2026-05-07"), borc(900, "2026-09-03"), ["2027-01-03", async (p, o) => { const { id } = await p.fatura(o.C, "2027-01-03", 2, { rest: "open" }, { fiyat: 100, kind: "purchase" }); await p.mahsup(o.X.id, "invoice", id, 100, "2027-01-03"); }]],
    yas: { [ILK]: [125, 0, 0, 0, 350, 1250, 900, 0, 1600], [SONRA]: [144, 0, 0, 0, 350, 1250, 900, 0, 1600] },
  },
  D1: { ad: "X'in 600'ü şüpheli: 400 beklenir", adimlar: [X, supheli(600)], nakit: [["2026-10-01", 400]] },
  D2: { ad: "X'in tamamı şüpheli: beklenen tahsilat yok", adimlar: [X, supheli(1000)], nakit: [] },
  D3: { ad: "X + yeni yılda 300 alış: 700 beklenir", adimlar: [X, alis(300, "2027-01-03")], nakit: [["2026-10-01", 700]] },
  D4: { ad: "yalnız X: 1.000 beklenir", adimlar: [X], nakit: [["2026-10-01", 1000]] },
  D5: { ad: "vadesi gelmemiş, 600'ü şüpheli", adimlar: [fatura("X", 1000, "2026-09-01", "2027-02-15"), supheli(600)], nakit: [["2027-02-15", 400]] },
};
const tl = hucre => (/TL/.test(hucre) ? Number(hucre.replace(/ TL|\./g, "").replace(",", ".")) : Number(hucre || 0));

async function kos(devirli) {
  const s = saat("2026-01-02");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Net Kalan" })).data.company.id;
    const p = islemler(side.api, company);
    // Finans Raporları'nı gören, carileri göremeyen kullanıcı (yönetici kendi rolünü açar).
    const rol = await p.ok("rol", side.api.post("/api/admin/roles", { name: "Finans Okuyucu", permissions: ["overview.view"] }));
    const kisi = await p.ok("kullanıcı", side.api.post("/api/admin/users", { username: "okuyucu", name: "Okuyucu", role: rol.id ?? rol.role.id, password: "Okuyucu-2026!", mustChangePassword: false }));
    await p.ok("şirket izni", side.api.put(`/api/companies/access/${kisi.id ?? kisi.user.id}`, { companies: [company] }));
    const O = await cariler(p, HUCRELER, devirli);
    const isler = siraliAdimlar(HUCRELER);
    const hata = {};
    const oku = async gun => {
      s.gun(gun);
      const okuyucu = side.server.client();
      assert.equal((await okuyucu.login("okuyucu", "Okuyucu-2026!")).status, 200, "okuyucu girişi");
      assert.equal((await okuyucu.get(p.w("accounts"))).status, 403, "ön koşul: kullanıcı carileri göremez");
      const nakit = async istek => {
        const yanit = await p.ok("Nakit Akışı", istek(p.w("overview/nakit-akisi?preset=next90&overdue=1")));
        const { rows, overdue } = yanit.data ?? yanit;
        return no => [...overdue, ...rows].filter(row => row.party === `Cari ${no}`).map(row => [row.date, row.amount, row.direction]);
      };
      const [kisitli, yonetici] = [await nakit(okuyucu.get), await nakit(side.api.get)];
      const yas = (await p.rapor("alacak-yaslandirma")).rows;
      const sonuc = {};
      for (const no in HUCRELER) sonuc[no] = { yas: (yas.find(row => row[0] === `Cari ${no}`) || []).slice(1).map(tl), kisitli: kisitli(no), yonetici: yonetici(no), acik: (await okunan(p, no, O[no])).tutarlar };
      await p.mutabakat(`${devirli ? "devirli" : "devirsiz"} ${gun}`);
      return sonuc;
    };
    await yuru(p, s, isler.filter(is => is.gun < DEVIR), O, hata);
    s.gun(DEVIR);
    if (devirli) await devret(side.api, company, "2026-12-31");
    const ilk = await oku(ILK);
    await yuru(p, s, isler.filter(is => is.gun > ILK), O, hata);
    assert.deepEqual(hata, {}, "ön koşul: bütün adımlar yapıldı");
    return { [ILK]: ilk, [SONRA]: await oku(SONRA) };
  } finally {
    await side.server.close();
  }
}

describe("2.5.4 D1 tur 2 — devreden açık fatura yeni yılın alışıyla netleşir: Alacak Yaşlandırma ve Nakit Akışı devirli = devirsiz", () => {
  let devirsiz;
  let devirli;
  before(async () => {
    [devirsiz, devirli] = [await kos(false), await kos(true)];
  }, { timeout: 600_000 });
  for (const [no, { ad, yas, nakit }] of Object.entries(HUCRELER)) {
    it(`(${no}) ${ad}`, () => {
      const dosyalar = Object.entries({ devirsiz, devirli });
      for (const [gun, beklenen] of Object.entries(yas || {})) {
        const [geciken, gelmemis, ...oteki] = beklenen;
        const [toplam, sup, faturasiz] = [oteki.pop(), oteki.pop(), oteki.pop()];
        for (const [dosya, r] of dosyalar) assert.deepEqual(r[gun][no].yas, [geciken, gelmemis, ...oteki, faturasiz, sup, toplam - gelmemis, toplam], `${dosya} ${gun} ↔ elle`);
      }
      if (nakit) for (const [dosya, r] of dosyalar) assert.deepEqual(r[ILK][no].kisitli.map(([gun, tutar]) => [gun, tutar]), nakit, `${dosya} Nakit Akışı (cari yetkisiz) ↔ elle`);
      for (const gun of [ILK, SONRA]) {
        assert.deepEqual(devirli[gun][no], devirsiz[gun][no], `devirli = devirsiz ${gun}`);
        assert.deepEqual(devirli[gun][no].kisitli, devirli[gun][no].yonetici, `yönetici ile aynı tahmin ${gun}`);
      }
    });
  }
  it("(Açık Faturalar) alış burada netleşmez: C1'in X'i 1.000 açık görünür (S-KTAH-1 = A)", () => {
    for (const r of [devirsiz, devirli]) assert.deepEqual(r[ILK].C1.acik, [100000]);
  });
});
