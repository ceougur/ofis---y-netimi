// 2.5.4 oh (c) — gönderim anı, "Yine de Gönder", yeniden deneme. Kararlar: 5.1–5.6, S7-b, S16, S22, S23, S29, S34, S-C5C-3/5/6/8, S-W21-1, S-W21-3 = A; 4.1 (dönem = gün).
// DERS 59: H13 dört ayrı kişi (ödeme · söz · tedarikçi · şüpheli) — elemeyi yalnız önizlemede yapan kod hepsine 900 yollar. H15 1.000 → 600: donmuş içeriği devralan 1.000 yazar.
// E1 650 / 400 donmuşken elle sayılır → 250 / 200; E10 aynı bekletme, elle sayılmadan ödeme → DONUK kalır ("hep yeniden hazırla" diyen kod E10'da, "hiç hazırlama" diyen E1'de kırmızı).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DAY, SOZ, SUPHELI, bootOH, metaError } from "./odeme-hatirlatma-254-ortak.mjs";

const kosu = fn => async () => {
  const oh = await bootOH();
  try {
    await fn(oh, oh.ctx);
  } finally {
    await oh.ctx.close();
  }
};
const borclu = async (oh, name, amount = 900, extra = {}) => {
  const c = await oh.cari(name);
  await oh.borc(c, amount, { vade: "2026-09-20", ...extra });
  return c;
};

describe("2.5.4 oh (c) — gönderim anı ve Yine de Gönder", () => {
  it("H13 — kuyruktayken: 250 öder → 650; söz verir / Tedarikçi olur / şüpheli açılır / hepsini öder → Atlandı + o neden", kosu(async (oh, ctx) => {
    const c = {};
    for (const key of ["odeme", "soz", "tedarikci", "supheli", "bitti"]) c[key] = await borclu(oh, `H13 ${key}`);
    const { batch } = await oh.ac(Object.values(c));
    await oh.odeme(c.odeme, 250);
    await oh.borc(c.soz, 10, { vade: "2026-12-01", soz: "2026-10-20" });
    await oh.tur(c.tedarikci, "supplier");
    await oh.supheli(c.supheli, 300);
    await oh.odeme(c.bitti, 900);
    await ctx.drain();
    assert.deepEqual(oh.giden(c.odeme), [["20.09.2026", "650,00 TL", "650,00 TL (Borçlu)"]]);
    const neden = {};
    for (const key of ["soz", "tedarikci", "supheli", "bitti"]) {
      const job = await oh.is(batch.id, c[key]);
      neden[key] = [job.state, job.reason, oh.giden(c[key]).length];
    }
    assert.deepEqual(neden, { soz: ["skipped", SOZ, 0], tedarikci: ["skipped", "Tedarikçi", 0], supheli: ["skipped", SUPHELI, 0], bitti: ["skipped", "Gecikmiş Borç Yok", 0] });
    // Atlanan kişi ALMAMIŞ sayılır (4.3): şüpheliden çıkınca aynı gün gider.
    await oh.supheliCikar(c.supheli);
    assert.equal((await oh.kisi(c.supheli)).skip, "");
  }));

  it("H14 / E12 — sabah 900 gitti, öğlen 400 daha gecikti: aynı gün 'Daha Önce Gönderildi' (saat geri alınsa da), ertesi gün 1.300 / 15.09", kosu(async (oh, ctx) => {
    const c = await borclu(oh, "H14");
    await oh.ac([c]);
    await ctx.drain();
    ctx.clock.advance(3 * 3_600_000);
    await oh.borc(c, 400, { vade: "2026-09-15" });
    assert.equal((await oh.kisi(c)).skip, "Daha Önce Gönderildi");
    ctx.clock.advance(-2 * 3_600_000);
    assert.equal((await oh.kisi(c)).skip, "Daha Önce Gönderildi", "saat geri alındı, gün aynı");
    ctx.clock.advance(DAY);
    assert.equal((await oh.kisi(c)).skip, "");
    ctx.clock.advance(-DAY);
    assert.equal((await oh.kisi(c)).skip, "Daha Önce Gönderildi", "gün geri alındı: o günün iletisi var");
    ctx.clock.advance(DAY);
    await oh.ac([c]);
    await ctx.drain();
    assert.deepEqual(oh.giden(c), [["20.09.2026", "900,00 TL", "900,00 TL (Borçlu)"], ["15.09.2026", "1.300,00 TL", "1.300,00 TL (Borçlu)"]]);
  }));

  it("dar kontrol dk-oh B1 (ilke 2.5) — 'N kişiye bu dönem daha önce gönderildi' sorusunun sayısına başka nedenle elenen kişi girmez; numarası silinen girer (06.11.2026 kararı)", kosu(async (oh, ctx) => {
    const adlar = ["Sayı Söz", "Sayı Şüpheli", "Sayı Tedarikçi", "Sayı Ödedi", "Sayı Mesaj İstemiyor", "Sayı Telefonsuz", "Sayı Normal"];
    const [soz, sup, ted, odedi, istemiyor, telsiz, normal] = await Promise.all(adlar.map(ad => oh.cari(ad)));
    const hepsi = [soz, sup, ted, odedi, istemiyor, telsiz, normal];
    for (const c of hepsi) await oh.borc(c, 1000, { vade: "2026-09-15" });
    await oh.ac(hepsi);
    await ctx.drain();
    for (const c of hepsi) assert.equal(oh.giden(c).length, 1, `ön koşul: ${c.name} sabah aldı`);
    await oh.borc(soz, 10, { date: "2026-10-01", vade: "2026-10-02", soz: "2026-10-20" });
    await oh.supheli(sup, 400);
    await oh.tur(ted, "supplier");
    await oh.odeme(odedi, 1000);
    const duzenle = async (c, ek) => {
      const card = await oh.kart(c);
      await oh.must(`${c.name} düzenle`, ctx.api.put(`/api/workspace/accounts/${c.id}`, { name: card.name, phone: card.phone, type: card.type, registeredOn: card.registeredOn, ...ek }));
    };
    await duzenle(istemiyor, { waOptOut: true });
    await duzenle(telsiz, { phone: "" });
    const sayi = async (liste, ek = {}) => {
      const pv = await oh.onizle(liste, ek);
      return { sayi: pv.alreadySent.count, giden: pv.alreadySent.included, nedenler: Object.fromEntries(pv.people.map(p => [p.name.replace("Sayı ", ""), p.skip])), satir: pv.people.filter(p => p.sentBefore).map(p => p.name.replace("Sayı ", "")) };
    };
    const nedenler = { "Söz": SOZ, "Şüpheli": SUPHELI, "Tedarikçi": "Tedarikçi", "Ödedi": "Gecikmiş Borç Yok", "Mesaj İstemiyor": "WhatsApp Mesajı İstemiyor", "Telefonsuz": "Telefon yok" };
    assert.deepEqual(await sayi(hepsi), { sayi: 2, giden: 0, nedenler: { ...nedenler, Normal: "Daha Önce Gönderildi" }, satir: ["Telefonsuz", "Normal"] });
    assert.deepEqual(await sayi(hepsi, { sendAgain: true }), { sayi: 2, giden: 1, nedenler: { ...nedenler, Normal: "" }, satir: ["Telefonsuz", "Normal"] }, "Yine de Gönder: yalnız Normal'e gider");
    const elenen = Object.fromEntries(Object.entries(nedenler).filter(([ad]) => ad !== "Telefonsuz"));
    assert.deepEqual(await sayi([soz, sup, ted, odedi, istemiyor]), { sayi: 0, giden: 0, nedenler: elenen, satir: [] }, "seçilenlerin hepsi başka nedenle elendi: soru hiç çıkmaz");
    // "Yine de Ekle" ile elle eklenen kişi artık elenmez → sayıya girer (cevap ona da uygulanır).
    assert.deepEqual(await sayi([soz], { manual: [{ id: soz.id, labels: [SOZ] }] }), { sayi: 1, giden: 0, nedenler: { "Söz": "Daha Önce Gönderildi" }, satir: ["Söz"] });
  }));
  it("H15 / S-C5C-8 — 1.000 Sonucu Belirsiz, 400 ödendi, Yine de Gönder → 600; onaysız istek 409: etiketler ve gidecek tutar", kosu(async (oh, ctx) => {
    const c = await borclu(oh, "H15", 1000);
    const job = await oh.belirsiz(c);
    await oh.odeme(c, 400);
    assert.equal((await oh.kisi(c)).skip, "Sonucu Belirsiz", "yeni gönderim eler (ilke 2)");
    const soru = await oh.yineDe(job, {});
    assert.deepEqual([soru.status, soru.data.code, soru.data.labels, soru.data.overdue], [409, "whatsapp-confirm-required", [], { amount: 600, dueDate: "2026-09-20" }]);
    await oh.must("Yine de Gönder", oh.yineDe(job));
    await ctx.drain();
    assert.deepEqual(oh.giden(c).map(row => row[1]), ["1.000,00 TL", "600,00 TL"]);
  }));

  it("E9 / S-W21-1 ve S16 — sözü süren ve şüpheli kaydı açılmış belirsiz kişiye Yine de Gönder gider; 409 yanıtında etiketleri; iz yazılır", kosu(async (oh, ctx) => {
    const a = await borclu(oh, "E9 Sözlü", 1000);
    const b = await borclu(oh, "S16 Şüpheli", 900);
    const [ja, jb] = [await oh.belirsiz(a), await oh.belirsiz(b)];
    await oh.borc(a, 50, { vade: "2026-12-01", soz: "2026-10-20" });
    await oh.supheli(b, 300);
    const [sa, sb] = [await oh.yineDe(ja, {}), await oh.yineDe(jb, {})];
    assert.deepEqual([sa.data.labels, sa.data.overdue.amount, sb.data.labels, sb.data.overdue.amount], [[SOZ], 1000, [SUPHELI], 600]);
    const oa = await oh.must("a", oh.yineDe(ja));
    const obb = await oh.must("b", oh.yineDe(jb));
    assert.deepEqual([(await oh.is(oa.batch.id, a)).manual, (await oh.is(obb.batch.id, b)).manual], [[SOZ], [SUPHELI]]);
    await ctx.drain();
    assert.deepEqual([oh.giden(a).at(-1), oh.giden(b).at(-1)], [["20.09.2026", "1.000,00 TL", "1.050,00 TL (Borçlu)"], ["20.09.2026", "600,00 TL", "900,00 TL (Borçlu)"]]);
  }));

  it("E3 / S7-a, S29, S34 — basıldığında şüphesiz tutar yok: iş AÇILIR; gönderime kadar 120 doğarsa gider, doğmazsa 'Atlandı — Gecikmiş Borç Yok'", kosu(async (oh, ctx) => {
    const a = await borclu(oh, "E3 Doğan", 300);
    const b = await borclu(oh, "E3 Doğmayan", 300);
    const [ja, jb] = [await oh.belirsiz(a), await oh.belirsiz(b)];
    for (const c of [a, b]) await oh.supheli(c, 300);
    const soru = await oh.yineDe(ja, {});
    assert.deepEqual([soru.data.labels, soru.data.overdue, soru.data.skip], [[SUPHELI], null, "Gecikmiş Borç Yok"]);
    await oh.must("a", oh.yineDe(ja));
    const { batch } = await oh.must("b", oh.yineDe(jb));
    await oh.borc(a, 120, { vade: "2026-10-01" });
    await ctx.drain();
    assert.deepEqual(oh.giden(a).at(-1), ["01.10.2026", "120,00 TL", "420,00 TL (Borçlu)"]);
    const job = await oh.is(batch.id, b);
    assert.deepEqual([job.state, job.reason, oh.giden(b).length], ["skipped", "Gecikmiş Borç Yok", 1]);
  }));

  it("H8 / S-C5C-3 — tedarikçiye Yine de Gönder ile de gitmez", kosu(async (oh, ctx) => {
    const c = await borclu(oh, "Sonradan Tedarikçi");
    const job = await oh.belirsiz(c);
    await oh.tur(c, "supplier");
    const soru = await oh.yineDe(job, {});
    assert.deepEqual([soru.data.labels, soru.data.overdue, soru.data.skip], [[], null, "Tedarikçi"]);
    const res = await oh.yineDe(job);
    assert.equal(res.status, 400);
    assert.match(res.data.error, /Tedarikçi: 1/);
    await ctx.drain();
    assert.equal(oh.giden(c).length, 1, "yalnız ilk (belirsiz) istek");
  }));

  it("E2 / S23 ve S22 — bekleyen Yine de Gönder işi varken şüpheli açılır: yeniden basılırsa AYNI iş, tek ileti 600; basılmazsa Atlandı; etiket çıkmadıysa bugünkü 'Zaten Kuyrukta'", kosu(async (oh, ctx) => {
    const a = await borclu(oh, "S23 Yeniden Basılan");
    const b = await borclu(oh, "S22 Basılmayan");
    const [ja, jb] = [await oh.belirsiz(a), await oh.belirsiz(b)];
    const oa = await oh.must("a", oh.yineDe(ja));
    const obb = await oh.must("b", oh.yineDe(jb));
    const etiketsiz = await oh.yineDe(ja);
    assert.deepEqual([etiketsiz.status, /Zaten Kuyrukta: 1/.test(etiketsiz.data.error)], [400, true]);
    for (const c of [a, b]) await oh.supheli(c, 300);
    const tekrar = await oh.must("a yeniden", oh.yineDe(ja));
    assert.deepEqual([tekrar.reused, tekrar.batch.id, oh.hareket(a)], [true, oa.batch.id, 2], "yeni iş yok");
    assert.deepEqual((await oh.is(oa.batch.id, a)).manual, [SUPHELI]);
    const ucuncu = await oh.yineDe(ja);
    assert.deepEqual([ucuncu.status, /Zaten Kuyrukta: 1/.test(ucuncu.data.error)], [400, true], "etiketi izde olan işte yeni etiket çıkmadı → bugünkü davranış");
    await ctx.drain();
    assert.deepEqual(oh.giden(a).map(row => row[1]), ["900,00 TL", "600,00 TL"]);
    const job = await oh.is(obb.batch.id, b);
    assert.deepEqual([job.state, job.reason, oh.giden(b).length], ["skipped", SUPHELI, 1]);
  }));

  it("E1 / S-W21-3 — Meta'nın beklettiği donmuş iş SONRADAN elle sayılır → 250 / 200 (650 / 400 değil); E10 / T 5.2 — elle sayılmayan bekletilmiş iş ödemeye rağmen DONUK", kosu(async (oh, ctx) => {
    // 650 borç: 400 (05.09) + 250 (20.09); 400'ü şüpheliye alınınca kalan 250 / 20.09. İkincisi 400: 200 (05.09) + 200 (20.09) → 200 / 20.09.
    const kur = async (name, x, y) => {
      const c = await oh.cari(name);
      await oh.borc(c, x, { vade: "2026-09-05" });
      await oh.borc(c, y, { vade: "2026-09-20" });
      return c;
    };
    const kisiler = [[await kur("E1 Birinci", 400, 250), 400], [await kur("E1 İkinci", 200, 200), 200]];
    const donuk = await borclu(oh, "E10 Donuk", 900);
    const isler = [];
    for (const [c] of [...kisiler, [donuk]]) {
      const job = await oh.belirsiz(c);
      ctx.fake.state.recipientErrors[c.to] = metaError(131049);
      const opened = await oh.must("Yine de Gönder", oh.yineDe(job));
      await ctx.drain();
      const held = await oh.is(opened.batch.id, c);
      assert.deepEqual([held.state, held.params.length], ["held", 5], "ön koşul: Meta Bekletti, içerik donmuş");
      isler.push([job, opened.batch.id]);
    }
    ctx.fake.state.recipientErrors = {};
    for (const [i, [c, tutar]] of kisiler.entries()) {
      await oh.supheli(c, tutar);
      assert.equal((await oh.must("yeniden basıldı", oh.yineDe(isler[i][0]))).reused, true);
      const job = await oh.is(isler[i][1], c);
      assert.deepEqual([job.state, job.params, job.manual], ["held", [], [SUPHELI]], "hazır içerik geçersiz");
    }
    await oh.odeme(donuk, 350);
    ctx.clock.advance(DAY + 60_000);
    await ctx.drain();
    assert.deepEqual(kisiler.map(([c]) => oh.giden(c).at(-1)), [["20.09.2026", "250,00 TL", "650,00 TL (Borçlu)"], ["20.09.2026", "200,00 TL", "400,00 TL (Borçlu)"]]);
    assert.deepEqual(oh.giden(donuk).map(row => row[1]), ["900,00 TL", "900,00 TL"], "bekletilen iletinin 2. denemesi aynı içerikle");
  }));

  it("Meta Bekletti'nin 2. denemesinden önce söz / şüpheli geldi, elle sayılmadı → Atlandı (S-C5C-5, S7-b)", kosu(async (oh, ctx) => {
    const c = await borclu(oh, "Bekletilen");
    ctx.fake.state.recipientErrors[c.to] = metaError(131049);
    const { batch } = await oh.ac([c]);
    await ctx.drain();
    ctx.fake.state.recipientErrors = {};
    await oh.borc(c, 10, { vade: "2026-12-01", soz: "2026-10-20" });
    ctx.clock.advance(DAY + 60_000);
    await ctx.drain();
    const job = await oh.is(batch.id, c);
    assert.deepEqual([job.state, job.reason, oh.giden(c)], ["skipped", SOZ, []]);
  }));

  it("elle gönderilmiş Yine de Gönder işi Başarısız olursa Yeniden Dene izi ve zinciri taşır", kosu(async (oh, ctx) => {
    const c = await borclu(oh, "Zincir", 1000);
    const job = await oh.belirsiz(c);
    await oh.borc(c, 50, { vade: "2026-12-01", soz: "2026-10-20" });
    ctx.fake.state.recipientErrors[c.to] = metaError(131026);
    const opened = await oh.must("Yine de Gönder", oh.yineDe(job));
    await ctx.drain();
    ctx.fake.state.recipientErrors = {};
    const failed = await oh.is(opened.batch.id, c);
    assert.equal(failed.state, "failed", "ön koşul");
    // Belirsiz kaynak yeni gönderimi eler; yol işteki Yine de Gönder (bugünkü kural, ilke 2).
    const res = await oh.yenidenDene(opened.batch.id);
    assert.deepEqual([res.status, /Sonucu Belirsiz: 1/.test(res.data.error)], [400, true]);
    await oh.must("yeniden Yine de Gönder", oh.yineDe(job));
    await ctx.drain();
    assert.deepEqual(oh.giden(c).map(row => row[1]), ["1.000,00 TL", "1.000,00 TL"]);
  }));

  it("taksit kartlı kişiler (önceki sürüm hepsine 600 yolluyordu): sözlü, şüpheli, tedarikçi elenir — sonra Yine de Gönder güncel tutarla", kosu(async (oh, ctx) => {
    const c = {};
    for (const key of ["soz", "supheli", "tedarikci", "olagan"]) {
      c[key] = await oh.cari(`Kartlı ${key}`);
      await oh.fatura(c[key], 600, { taksit: { count: 2, firstDue: "2026-09-05" } });
    }
    await oh.borc(c.soz, 50, { vade: "2026-12-01", soz: "2026-10-20" });
    await oh.supheli(c.supheli, 300);
    await oh.tur(c.tedarikci, "supplier");
    await oh.ac(Object.values(c));
    await ctx.drain();
    assert.deepEqual(Object.fromEntries(Object.entries(c).map(([key, item]) => [key, oh.giden(item).map(row => row[1])])), { soz: [], supheli: [], tedarikci: [], olagan: ["600,00 TL"] });
    const k = await oh.cari("Kartlı Belirsiz");
    await oh.fatura(k, 600, { taksit: { count: 2, firstDue: "2026-09-05" } });
    const job = await oh.belirsiz(k);
    await oh.odeme(k, 400);
    await oh.must("Yine de Gönder", oh.yineDe(job));
    await ctx.drain();
    assert.deepEqual(oh.giden(k), [["05.09.2026", "600,00 TL", "600,00 TL (Borçlu)"], ["05.10.2026", "200,00 TL", "200,00 TL (Borçlu)"]]);
  }));
});
