// 2.5.4 oh (b) — "Yine de Ekle" (S-C5C-7 = A) ve elle izi. Kararlar: S7, S7-a, S17, S-C5C-3, S-C5C-10, S-W21-2 = A; ilke 6.1 (yeniden deneme izi taşır); KVKK / 1 yıl / devir arşivi / geri yükleme (N29–N30).
// DERS 59: H10'da şüpheli 300'ün vadesi 05.08, kalanınki 05.09, bakiye 900 → şüpheliyi yazan 900, vadesini sayan 05.08, bakiyeyi kırpan 600 yazar. H16: izi evet / hayır tutan kod sonradan gelen
// etiketle de gönderir. E4: izi taşımayan kod elenir; bütün etiketleri aşan kod yeni etiketle de gönderir.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADMIN_PASSWORD } from "./helpers.mjs";
import { DAY, SOZ, SUPHELI, TODAY, URLS, bootOH, metaError } from "./odeme-hatirlatma-254-ortak.mjs";
import { PNID, TOKEN, WABA } from "./whatsapp-248-ortak.mjs";

const sec = (c, ...labels) => ({ manual: [{ id: c.id, labels }] });
const kosu = fn => async () => {
  const oh = await bootOH();
  try {
    await fn(oh, oh.ctx);
  } finally {
    await oh.ctx.close();
  }
};
/** 900 borç: 300 (vade 05.08; şüpheliye alınır) + 600 (vade 05.09). */
async function supheliCari(oh, name) {
  const c = await oh.cari(name);
  await oh.borc(c, 300, { vade: "2026-08-05" });
  await oh.borc(c, 600, { vade: "2026-09-05" });
  await oh.supheli(c, 300);
  return c;
}
const sozluCari = async (oh, name, amount = 1000, soz = "2026-10-20") => {
  const c = await oh.cari(name);
  await oh.borc(c, amount, { vade: "2026-09-20", soz });
  return c;
};

describe("2.5.4 oh (b) — Yine de Ekle ve elle izi", () => {
  it("H10 — şüpheli: kutusuz elenir; Yine de Ekle ile 600 / 05.09, bakiye 900; yanıtta skip '' + manual, etiketler dolu kalır (kutu işaretli, geri alınabilir)", kosu(async (oh, ctx) => {
    const c = await supheliCari(oh, "H10 Şüpheli");
    const once = await oh.kisi(c);
    assert.deepEqual([once.skip, once.labels, once.manual], [SUPHELI, [SUPHELI], undefined]);
    const sonra = await oh.onizle([c], sec(c, SUPHELI));
    assert.deepEqual([sonra.people[0].skip, sonra.people[0].labels, sonra.people[0].manual, sonra.sendable, sonra.skipped], ["", [SUPHELI], true, 1, {}]);
    assert.equal((await oh.kisi(c)).skip, SUPHELI, "geri alınınca yine elenir");
    const res = await ctx.batch({ kind: "reminder", ids: [c.id] });
    assert.equal(res.status, 400);
    assert.match(res.data.error, /Şüpheli Alacağı Var: 1/);
    assert.match(res.data.error, /"Yine de Ekle"/, "hepsi elendiyse yol söylenir (ilke 4)");
    const opened = await oh.ac([c], sec(c, SUPHELI));
    const job = await oh.is(opened.batch.id, c);
    assert.deepEqual([job.params, job.manual], [[], [SUPHELI]], "hazırlanmamış iş: değişken yok, iz ayrı alanda");
    assert.equal(oh.satir(job.id).params, JSON.stringify([{ elle: [SUPHELI] }]), "iz dizinin sonunda tek nesne");
    await ctx.drain();
    assert.deepEqual(oh.giden(c), [["05.09.2026", "600,00 TL", "900,00 TL (Borçlu)"]]);
    const after = await oh.is(opened.batch.id, c);
    assert.deepEqual([after.params.length, after.params.every(item => typeof item === "string"), after.manual], [5, true, [SUPHELI]], "ekrana iz nesnesi sızmaz");
    assert.deepEqual(JSON.parse(oh.satir(job.id).params).at(-1), { elle: [SUPHELI] }, "hazırlanınca iz değişkenlerin ardında");
    assert.equal(ctx.messages().at(-1).params.length, 5, "Meta'ya yalnız 5 değişken");
  }));

  it("elle eklenen sözlü kişi 1.000 ile gider; kutusu işaretlenmeyen elenir (aynı gönderimde)", kosu(async (oh, ctx) => {
    const a = await sozluCari(oh, "Sözlü Eklenen");
    const b = await sozluCari(oh, "Sözlü Eklenmeyen", 700);
    const opened = await oh.ac([a, b], sec(a, SOZ));
    await ctx.drain();
    assert.deepEqual([oh.giden(a), oh.giden(b)], [[["20.09.2026", "1.000,00 TL", "1.000,00 TL (Borçlu)"]], []]);
    assert.deepEqual([(await oh.is(opened.batch.id, b)).state, (await oh.is(opened.batch.id, b)).reason], ["skipped", SOZ]);
  }));

  it("E6 / S7-a — şüphesiz gecikmişi olmayan şüpheli: Yine de Ekle ile de 'Gecikmiş Borç Yok'", kosu(async oh => {
    const c = await oh.cari("E6 Hepsi Şüpheli");
    await oh.borc(c, 300, { vade: "2026-08-05" });
    await oh.supheli(c, 300);
    assert.equal((await oh.kisi(c)).skip, SUPHELI);
    const row = await oh.kisi(c, sec(c, SUPHELI));
    assert.deepEqual([row.skip, row.labels, row.manual], ["Gecikmiş Borç Yok", [SUPHELI], undefined]);
  }));

  it("E8 — iki etiket: ikisi birden aşılınca gider; yalnız biri yazılıysa neden izde OLMAYAN ilk etiket; tedarikçi ve tanınmayan etiket aşılmaz", kosu(async (oh, ctx) => {
    const c = await oh.cari("E8 Şüpheli ve Sözlü");
    await oh.borc(c, 300, { vade: "2026-08-05" });
    await oh.borc(c, 600, { vade: "2026-09-05", soz: "2026-10-20" });
    await oh.supheli(c, 300);
    assert.deepEqual([(await oh.kisi(c)).skip, (await oh.kisi(c, sec(c, SUPHELI))).skip, (await oh.kisi(c, sec(c, SOZ))).skip, (await oh.kisi(c, sec(c, SUPHELI, SOZ))).skip], [SUPHELI, SOZ, SUPHELI, ""]);
    const t = await oh.cari("Tedarikçi", { type: "supplier" });
    await oh.borc(t, 400, { vade: "2026-09-05", soz: "2026-10-20" });
    const y = await oh.cari("Borcu Yok");
    const p = await oh.onizle([t, y], { manual: [{ id: t.id, labels: [SOZ, SUPHELI, "Tedarikçi"] }, { id: y.id, labels: ["Gecikmiş Borç Yok"] }, null, { id: 5 }] });
    assert.deepEqual(p.people.map(row => row.skip), ["Tedarikçi", "Gecikmiş Borç Yok"]);
    await oh.ac([c], sec(c, SUPHELI, SOZ));
    await ctx.drain();
    assert.deepEqual(oh.giden(c), [["05.09.2026", "600,00 TL", "900,00 TL (Borçlu)"]]);
  }));

  it("Yine de Ekle; Zaten Kuyrukta, Sonucu Belirsiz ve Daha Önce Gönderildi'yi AŞMAZ (ilke 6.4)", kosu(async (oh, ctx) => {
    const [a, b, d] = [await sozluCari(oh, "Kuyrukta"), await sozluCari(oh, "Belirsiz"), await sozluCari(oh, "Bugün Almış")];
    await oh.belirsiz(b, sec(b, SOZ));
    await oh.ac([d], sec(d, SOZ));
    await ctx.drain();
    await oh.ac([a], sec(a, SOZ));
    const p = await oh.onizle([a, b, d], { manual: [a, b, d].map(c => ({ id: c.id, labels: [SOZ] })) });
    assert.deepEqual(p.people.map(row => row.skip), ["Zaten Kuyrukta", "Sonucu Belirsiz", "Daha Önce Gönderildi"]);
  }));

  it("H16 / S-W21-2 — söz için eklenen kişiye kuyruktayken şüpheli kaydı açılır → 'Atlandı — Şüpheli Alacağı Var'; tersi (şüpheli için eklenene söz) → 'Ödeme Sözü Var'; başlatmadan önce gelen etiket de aşılmaz", kosu(async (oh, ctx) => {
    const a = await sozluCari(oh, "Söz Sonra Şüpheli");
    const b = await supheliCari(oh, "Şüpheli Sonra Söz");
    const opened = await oh.ac([a, b], { manual: [{ id: a.id, labels: [SOZ] }, { id: b.id, labels: [SUPHELI] }] });
    await oh.supheli(a, 300);
    await oh.borc(b, 50, { vade: "2026-09-25", soz: "2026-10-20" });
    await ctx.drain();
    assert.deepEqual((await oh.isler(opened.batch.id)).map(job => [job.state, job.reason]), [["skipped", SUPHELI], ["skipped", SOZ]]);
    assert.deepEqual([oh.giden(a), oh.giden(b)], [[], []]);
    assert.equal((await oh.kisi(a, sec(a, SOZ))).skip, SUPHELI, "yeni gönderimde de eski işaret yetmez");
    // Kişi o an etiketsizken gönderilen işaret, sonradan gelecek etiketi önceden aşamaz (iz yalnız o an geçerli etiketler).
    const d = await oh.cari("Önceden İşaretli");
    await oh.borc(d, 500, { vade: "2026-09-20" });
    const erken = await oh.ac([d], sec(d, SUPHELI, SOZ));
    assert.deepEqual((await oh.is(erken.batch.id, d)).manual, []);
    await oh.supheli(d, 100);
    await ctx.drain();
    assert.deepEqual([(await oh.is(erken.batch.id, d)).reason, oh.giden(d)], [SUPHELI, []]);
  }));

  it("E4 — Yine de Ekle ile Başarısız → Başarısızları Yeniden Dene: iz taşınır, gider; arada YENİ etiket geldiyse elenir", kosu(async (oh, ctx) => {
    const a = await sozluCari(oh, "E4 Aynı Etiket");
    const b = await sozluCari(oh, "E4 Yeni Etiket", 900);
    for (const c of [a, b]) ctx.fake.state.recipientErrors[c.to] = metaError(131026);
    const opened = await oh.ac([a, b], { manual: [a, b].map(c => ({ id: c.id, labels: [SOZ] })) });
    await ctx.drain();
    assert.deepEqual((await oh.isler(opened.batch.id)).map(job => job.state), ["failed", "failed"], "ön koşul");
    ctx.fake.state.recipientErrors = {};
    await oh.supheli(b, 300);
    const again = await oh.must("Yeniden Dene", oh.yenidenDene(opened.batch.id));
    const jobs = await oh.isler(again.batch.id);
    assert.deepEqual(jobs.map(job => [job.state, job.reason, job.manual]), [["pending", "", [SOZ]], ["skipped", SUPHELI, []]]);
    await ctx.drain();
    assert.deepEqual([oh.giden(a), oh.giden(b)], [[["20.09.2026", "1.000,00 TL", "1.000,00 TL (Borçlu)"]], []]);
  }));

  it("E4 eki — iz AYNEN taşınır: yeniden denerken etiket kalkmış olsa da iz durur; aynı etiket geri gelirse aşılmış sayılır", kosu(async (oh, ctx) => {
    const c = await supheliCari(oh, "E4 Etiket Gidip Gelen");
    ctx.fake.state.recipientErrors[c.to] = metaError(131026);
    const opened = await oh.ac([c], sec(c, SUPHELI));
    await ctx.drain();
    ctx.fake.state.recipientErrors = {};
    assert.equal((await oh.is(opened.batch.id, c)).state, "failed", "ön koşul");
    await oh.supheliCikar(c);
    const again = await oh.must("Yeniden Dene", oh.yenidenDene(opened.batch.id));
    assert.deepEqual((await oh.is(again.batch.id, c)).manual, [SUPHELI]);
    await oh.supheli(c, 300);
    await ctx.drain();
    assert.deepEqual(oh.giden(c), [["05.09.2026", "600,00 TL", "900,00 TL (Borçlu)"]]);
  }));

  it("Duraklat → Devam Et izi korur (ilke 6.1)", kosu(async (oh, ctx) => {
    const a = await sozluCari(oh, "Duraklatılan");
    const { batch } = await oh.ac([a], sec(a, SOZ));
    await oh.must("duraklat", ctx.api.post(`${URLS.batches}/${batch.id}/pause`, {}));
    await oh.must("devam", ctx.api.post(`${URLS.batches}/${batch.id}/resume`, {}));
    await ctx.drain();
    assert.equal(oh.giden(a).length, 1);
  }));

  it("KVKK silme talebi ve 1 yıl dolumu izi de siler", kosu(async (oh, ctx) => {
    const a = await sozluCari(oh, "KVKK Kişisi");
    const b = await sozluCari(oh, "Bir Yıl Kişisi");
    const { batch } = await oh.ac([a, b], { manual: [a, b].map(c => ({ id: c.id, labels: [SOZ] })) });
    await ctx.drain();
    const [ja, jb] = await oh.isler(batch.id);
    await oh.must("silme talebi", ctx.api.post("/api/workspace/whatsapp/kvkk-erase", { accountId: a.id, confirm: true }));
    const silindi = await oh.is(batch.id, a);
    assert.deepEqual([silindi.params, silindi.manual, Boolean(silindi.contentErased)], [[], [], true]);
    assert.doesNotMatch(oh.satir(ja.id).params, /elle|Söz/);
    assert.match(oh.satir(jb.id).params, /elle/, "ön koşul: öbür işte iz duruyor");
    ctx.clock.advance(367 * DAY);
    await ctx.server.app.context.whatsapp.queue.sweepRetention();
    assert.doesNotMatch(oh.satir(jb.id).params, /elle|Söz/);
  }));

  it("geri yüklenen yedekte iz işle birlikte kalır; iş kendiliğinden sürmez, ALMAMIŞ sayılır; geri yükleme günü almış kişi 'Daha Önce Gönderildi' (E13)", { timeout: 120_000 }, kosu(async (oh, ctx) => {
    const { company } = await oh.must("ikinci şirket", ctx.api.post("/api/companies", { name: "Yedek Şirketi", select: false }));
    const q = `hofCompany=${encodeURIComponent(company.id)}`;
    await oh.must("bağlantı", ctx.api.put(`${URLS.conn}?${q}`, { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }));
    await oh.must("onay", ctx.api.put(`${URLS.ack}?${q}`, { ack: true }));
    await oh.must("ofis", ctx.api.put(`/api/admin/office?${q}`, { name: "Yedek Şirketi" }));
    const ids = {};
    for (const [key, phone, soz] of [["bekleyen", "0500 300 00 01", "2026-10-20"], ["alan", "0500 300 00 02", ""]]) {
      ids[key] = (await oh.must(key, ctx.api.post(`/api/workspace/accounts?${q}`, { name: key, phone, type: "customer", registeredOn: "2026-07-01" }))).id;
      await oh.must("borç", ctx.api.post(`/api/workspace/accounts/${ids[key]}/entries?${q}`, { kind: "debt", amount: "400", date: "2026-08-01", dueDate: "2026-09-20", ...(soz ? { expectedDate: soz } : {}), note: "Satış" }));
    }
    const opened = await oh.must("açık iş", ctx.api.post(`${URLS.batches}?${q}`, { kind: "reminder", ids: [ids.bekleyen], manual: [{ id: ids.bekleyen, labels: [SOZ] }] }));
    const yedek = (await oh.must("yedek", ctx.api.post("/api/admin/backups", { scope: "one", companyId: company.id }))).name;
    await oh.must("alan", ctx.api.post(`${URLS.batches}?${q}`, { kind: "reminder", ids: [ids.alan] }));
    await oh.must("geri yükle", ctx.api.post("/api/admin/backups/restore", { name: yedek, company: company.id, confirm: company.code, password: ADMIN_PASSWORD }));
    await ctx.drain();
    const job = (await oh.must("iş", ctx.api.get(`${URLS.batches}/${opened.batch.id}?${q}`))).jobs[0];
    assert.deepEqual([job.state, job.manual], ["stopped", [SOZ]]);
    assert.equal(ctx.messages().filter(m => m.to === "+905003000001").length, 0);
    const onizle = async () => (await oh.must("önizleme", ctx.api.post(`${URLS.preview}?${q}`, { kind: "reminder", ids: [ids.bekleyen, ids.alan], manual: [{ id: ids.bekleyen, labels: [SOZ] }] }))).people.map(row => row.skip);
    assert.deepEqual(await onizle(), ["", ""], "ikisi de henüz almadı");
    await oh.must("alan yeniden", ctx.api.post(`${URLS.batches}?${q}`, { kind: "reminder", ids: [ids.alan] }));
    await ctx.drain();
    await oh.must("geri yükle 2", ctx.api.post("/api/admin/backups/restore", { name: yedek, company: company.id, confirm: company.code, password: ADMIN_PASSWORD }));
    assert.deepEqual(await onizle(), ["", "Daha Önce Gönderildi"], "makine defteri geri yüklemeden etkilenmez");
  }));
});
