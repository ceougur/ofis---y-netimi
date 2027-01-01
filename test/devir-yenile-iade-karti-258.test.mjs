// 2.5.8 — devirden önce yazılmış Ocak iadesi yeni yılda iptal edilince taksit kartı hemen büyür (ET-06); Devri Yenile bunu kullanıcının değişikliği saymaz.
// Eski davranış (ortak ağaç, düzeltmeden önce): elle dokunulmamış kart için "taksitlerini yeni yılda değiştirdiğiniz için … dokunmadı" uyarısı; o kart oturumda düzeltilmişse Devri Yenile "iki yerde değişti" diye dururdu.
// NASIL BOZULUR: kart yeni yılda da elle değişmiş (vade, ad, Sıra No, kapatma) · aynı kart oturumda da düzeltilmiş · iptal 2.5.7'de yapılmış (kart orada büyümemiş) · kartı elle değiştirilmiş eski dosyada eksik kalan 200.
// DERS 59 — hangi yanlış kod geçerdi? Kartı yalnız iptalden ÖNCEKİ hâliyle ölçen: A (uyarı, durak); yalnız iptalden SONRAKİ hâliyle ölçen: B (G3 400'de kalır); her farkı 'tam' sayan: B'nin uyarısı;
//   elle değişen kartı oturumun hâliyle ezen: G3B'nin vadesi (25.02), G15'in durumu.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { elle, iade, kartiKapat, kos, once, taksitliFatura, taksitVadesi } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";

// 600 = 2 × 300 (10.01, 10.02); 03.01'de 200 iade (kart 400 = 100 + 300), 05.01 devir, 08.01'de iade iptal.
const bas = (gun, ...ek) => ({ adim: [taksitliFatura(gun, 600, 2, "10.01"), once(iade("03.01", 0, 200)), elle("08.01", (p, o) => p.iptal(o.i[0].id ?? o.i[0])), ...ek] });
const yaz = alanlar => elle("09.01", async (p, o) => {
  const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
  await p.ok("kart düzelt", p.api.put(p.w(`plans/${o.k[0]}`), { name: k.name, note: k.note || "", groupId: k.groupId || "", ...alanlar }));
});
const HUCRELER = {
  G3: bas("01.12"),
  G3B: bas("02.12", taksitVadesi("09.01", 0, 2, "25.02")),
  G13: bas("03.12", yaz({ name: "Ocak Adı", note: "ocak notu" })),
  G14: bas("04.12", yaz({ refNo: "OCAK-14" })),
  G15: bas("05.12", kartiKapat("09.01", 0)),
};
const kartlar = async (p, O) => {
  const out = {};
  for (const no in O) {
    const k = await p.ok("kart", p.api.get(p.w(`plans/${O[no].k[0]}`)));
    out[no] = `${k.totals.total} · ${k.items.map(row => [row.amount, row.planDueDate || row.dueDate]).map(([tutar, vade]) => `${tutar} ${vade.slice(8)}.${vade.slice(5, 7)}`).join(", ")}${k.status === "closed" ? " · kapalı" : ""} · ${k.name}${k.note ? ` / ${k.note}` : ""}`;
  }
  return out;
};
const yenile = async (api, company, isler = null) => {
  const job = await yenileBaslat(api, company);
  if (isler) {
    const o = islemler(api, company, url => oturum(url, company, job));
    await o.ok("oturumun kilidi", api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-10-31", force: true }));
    await isler(o);
  }
  const son = await bitir(api, job);
  const uyarilar = (son.uyarilar || []).filter(row => row.kod === "yenile:kart-yeni-yilda-kaldi");
  if (son.state !== "done") await api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
  return { sonuc: son.state === "done" ? "done" : (son.nedenler || []).filter(row => !row.ozet).map(row => row.kod).join(), uyari: uyarilar.map(row => row.neOldu), yol: String(uyarilar[0]?.neYapmali || "") };
};
const adVer = (O, no, name) => o => o.ok("oturumda kart adı", o.api.put(o.w(`plans/${O[no].k[0]}`), { name }));

describe("2.5.8 — iptal edilen Ocak iadesinin kartı ve Devri Yenile", () => {
  it("(A) kart iptalle hemen 600 olur; elle değişenler durur, yersiz uyarı ve durak yok; iki yerde değişen kart durdurur", { timeout: 200_000 }, async () => {
    const { ek } = await kos({
      devirli: true, hucreler: HUCRELER, raporlu: false, okumalar: ["2027-01-20"],
      sonra: async ({ p, O, side, company }) => {
        const okunan = { once: await kartlar(p, O) };
        okunan.cakisan = await yenile(side.api, company, adVer(O, "G3B", "Oturumda Ad"));
        okunan.oturumda = await yenile(side.api, company, adVer(O, "G3", "Ayşe Kartı"));
        okunan.sonra = await kartlar(p, O);
        await p.mutabakat("yenilemeden sonra");
        return okunan;
      },
    });
    const [ilkAd, ...adlar] = ["G3", "G3B", "G15"].map(no => ek.once[no].split(" · ").at(-1));
    const bekle = {
      G3: `600 · 300 10.01, 300 10.02 · ${ilkAd}`, G3B: `600 · 300 10.01, 300 25.02 · ${adlar[0]}`, G13: "600 · 300 10.01, 300 10.02 · Ocak Adı / ocak notu",
      G14: ek.once.G14, G15: `600 · 300 10.01, 300 10.02 · kapalı · ${adlar[1]}`,
    };
    assert.match(ek.once.G14, /^600 · 300 10\.01, 300 10\.02 · /);
    assert.deepEqual(ek.once, bekle, "Devri Yenile'den önce");
    assert.deepEqual([ek.cakisan.sonuc, ek.cakisan.uyari], ["yenile:iki-yerde", []], "aynı kart iki yerde");
    assert.deepEqual([ek.oturumda.sonuc, ek.oturumda.uyari], ["done", []], "dokunulmamış kart oturumda düzeltilir");
    assert.deepEqual(ek.sonra, { ...bekle, G3: `600 · 300 10.01, 300 10.02 · Ayşe Kartı / ${ilkAd.split(" / ")[1]}` }, "Devri Yenile'den sonra");
  });

  const ESKI = "v2.5.7";
  it(`(B) iptal ${ESKI}'de yapıldıysa kart Devri Yenile'de 600'e döner; elle değiştirilen kart kalır ve adıyla söylenir, eksik 200 yeni karta alınır`, { timeout: 200_000, skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "iade-karti-eski-"));
    after(() => removeTestDir(kok));
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    const { ek: { O, company, once: eskide } } = await kos({
      devirli: true, hucreler: HUCRELER, raporlu: false, okumalar: ["2027-01-20"],
      bootIle: async ayar => {
        const eski = await bootVersion(ESKI, { ...ayar, ...dizin, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
        return { api: await eski.login(), server: eski };
      },
      sonra: async ({ p, O, company }) => ({ O, company, once: await kartlar(p, O) }),
    });
    for (const no of ["G3", "G13", "G14"]) assert.match(eskide[no], /^400 · 100 10\.01, 300 10\.02 · /, `ön koşul ${no}: kart ${ESKI}'de büyümedi`);
    const side = await boot({ ...dizin, now: saat("2027-03-15").now });
    try {
      const p = islemler(side.api, company);
      assert.deepEqual(await kartlar(p, O), eskide, "güncelleme kartı kendiliğinden değiştirmez");
      const son = await yenile(side.api, company);
      assert.equal(son.sonuc, "done");
      assert.equal(son.uyari.length, 1);
      assert.match(son.uyari[0], /^“[^”]+” \(Cari G3B\): taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı; “[^”]+” \(Cari G15\): kartı yeni yılda kapattığınız için Devri Yenile karta dokunmadı\.$/);
      const ad = no => eskide[no].split(" · ").at(-1);
      assert.deepEqual(await kartlar(p, O), {
        G3: `600 · 300 10.01, 300 10.02 · ${ad("G3")}`, G3B: `400 · 100 10.01, 300 25.02 · ${ad("G3B")}`, G13: "600 · 300 10.01, 300 10.02 · Ocak Adı / ocak notu",
        G14: `600 · 300 10.01, 300 10.02 · ${ad("G14")}`, G15: `400 · 100 10.01, 300 10.02 · kapalı · ${ad("G15")}`,
      });
      // Cümlenin gösterdiği yol denenir: eksik 200 cari hesabında açık durur, Mevcut Borcu'ndan yeni karta alınır.
      assert.match(son.yol, /Kartın toplamı faturanın tutarından azsa fark cari hesabında açık borç olarak durur; onu da taksitlendirmek isterseniz cari kartında \+ Taksit Planı → Carinin Mevcut Borcu ile yeni kart açın/);
      const eksik = await side.api.post(p.w("plans"), { name: "Eksik Kısım", registeredOn: "2027-03-15", total: "200", accountId: O.G3B.C, mode: "auto", count: "1", firstDue: "2027-04-10", coversBalance: true });
      const yeniKart = await p.ok("yeni kart", side.api.get(p.w(`plans/${eksik.data?.id || eksik.data?.plan?.id}`)));
      assert.deepEqual([eksik.status, yeniKart.totals.total, yeniKart.totals.remaining], [200, 200, 200]);
      await p.mutabakat("yenilemeden sonra");
    } finally {
      await side.server.close();
    }
  });
});
