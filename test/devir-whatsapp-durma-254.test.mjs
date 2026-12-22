// 2.5.4 devirwa (S-C5C-9 = A, kullanıcı 27.11.2026) — DEVİR UYGULANINCA TOPLU WHATSAPP GÖNDERİMİ DURUR.
// Beklenenler iş emrinin kabul hücrelerinden (docs/devir/2.5.4-DEVAM/devirwa-girdi.md §5; hücre numaraları test adlarında) ve "KİME KAÇ KEZ" ilkesinden, koddan ÖNCE yazıldı:
//   devir UYGULANINCA o şirketin süren / duraklatılmış işi "Durduruldu (Devir)"; gönderilmemiş kişi ALMAMIŞ sayılır (yeni gönderimle gider), Meta'nın kabul ettiği kişi bir daha almaz; duran /
//   uygulanmayan devirde ve Devri Yenile'de iş AYNEN sürer; Devri Geri Al'dan sonra ad bugünkü "Durduruldu (Geri Yükleme)".
// Düzenek: gerçek program + yerel sahte Meta (aynı el — kâhin DEĞİL, ders 5; gerçek Meta'ya istek yok, ders 30); sahte saat (ders 13); uydurma telefonlar. İşçi elle sürülür (ders 20).
// Sayılar yanıt gövdesinden, sahte Meta'ya giden iletilerden ve şirket dosyasından (ders 3). Hücre 12 (ön denetim cümlesi): test/devir-d3-wa.test.mjs; hücre 21 (ekran): test/e2e/senaryo-devirwa-254.mjs.
import assert from "node:assert/strict";
import path from "node:path";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { PNID, TOKEN, URLS, WABA, startWa } from "./whatsapp-248-ortak.mjs";
import { apiOf } from "./banka-210-ortak.mjs";
import { K, NOW, ROOT, basicScenario, devirYearsOf, readAll, waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { applyDry, previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { bitir001 } from "./fixtures/d4c3-ortak.mjs";

const hooks = (await import("../server/routes/devir.mjs")).__devirUygulamaTest;
const DEVIR_METNI = "Durduruldu (Devir): yıl sonu devri uygulandı; gönderilmemiş kişilere gönderilmedi. Gerekirse yeni gönderim başlatın.";
const DEVIR = ["stopped", "devir", DEVIR_METNI];
const GERI_YUKLEME = ["stopped", "restored", "Durduruldu (Geri Yükleme): yedekten geri yükleme / Şirket Verisini Sıfırla sonrası eski gönderim yeniden başlatılmaz."];
const DAY = 86_400_000;

const roots = [];
after(() => {
  for (const dir of new Set(roots)) removeTestDir(dir);
});

/** Açık program + 002 (bağlantı, onay, takasa uygun veri). root: true → 001'de de takasa uygun veri. */
async function kur({ now = NOW, root = false, ...options } = {}) {
  const ctx = await startWa({ now, maxCompanies: 2, ...options });
  roots.push(ctx.server.root);
  const t = { ctx, phones: new Map(), seq: 0 };
  try {
    t.second = (await ctx.api.post("/api/companies", { name: "WhatsApp Devir", select: false })).data.data.company;
    const s = sirket(t, t.second.id);
    await s.ok("bağlantı", ctx.api.put(s.u(URLS.conn), { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }));
    await s.ok("onay", ctx.api.put(s.u(URLS.ack), { ack: true }));
    await s.ok("ofis", ctx.api.put(s.u("/api/admin/office"), { name: "WhatsApp Devir" }));
    await basicScenario(apiOf(ctx.api), root ? ROOT : t.second.id);
    t.s002 = s;
    t.s001 = sirket(t, ROOT);
    return t;
  } catch (error) {
    await ctx.close();
    throw error;
  }
}
/** Bir şirketin görünümü; ctx yeniden başlatmada değişir (t.ctx). */
function sirket(t, id) {
  const u = url => (id === ROOT ? url : `${url}${url.includes("?") ? "&" : "?"}hofCompany=${encodeURIComponent(id)}`);
  const s = {
    id,
    u,
    async ok(label, pending) {
      const res = await pending;
      assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
      return res.data.data;
    },
    /** Cari + devirden sonraki güne borç (devir sonrası da ekstresi dolu). */
    async kisi(name, date = "2027-01-02") {
      t.seq += 1;
      const phone = `0532 900 ${String(Math.floor(t.seq / 100)).padStart(2, "0")} ${String(t.seq % 100).padStart(2, "0")}`;
      const acc = (await s.ok(`cari ${name}`, t.ctx.api.post(u("/api/workspace/accounts"), { name, phone, type: "customer" }))).id;
      await s.ok(`borç ${name}`, t.ctx.api.post(u(`/api/workspace/accounts/${acc}/entries`), { kind: "debt", amount: "100", date, note: "Ocak satışı" }));
      t.phones.set(acc, `+90${phone.replace(/\D/g, "").slice(1)}`);
      return acc;
    },
    ac: async (ids, extra = {}) => (await s.ok("gönderim", t.ctx.api.post(u(URLS.batches), { kind: "statement", ids, preset: "thisMonth", ...extra }))).batch.id,
    durdur: id2 => s.ok("duraklat", t.ctx.api.post(u(`${URLS.batches}/${id2}/pause`), {})),
    detay: id2 => s.ok("ayrıntı", t.ctx.api.get(u(`${URLS.batches}/${id2}`))),
    /** [durum, kod, neden] (yanıt gövdesi; neden kullanıcının gördüğü metin). */
    async ad(id2) {
      const d = await s.detay(id2);
      return [d.state, d.pauseCode, d.pauseReason];
    },
    /** İşlerin durumları: { durum: adet }. */
    async isler(id2) {
      const out = {};
      for (const job of (await s.detay(id2)).jobs) out[job.state] = (out[job.state] || 0) + 1;
      return out;
    },
    onIzle: async ids => s.ok("ön izleme", t.ctx.api.post(u(URLS.preview), { kind: "statement", ids, preset: "thisMonth" })),
    elenen: async ids => (await s.onIzle(ids)).people.map(person => person.skip || "gönderilecek"),
    sinir: n => s.ok("sınır", t.ctx.api.put(u(URLS.sending), { dailyCap: n })),
    dosya: () => path.join(t.ctx.server.app.companies.dirsOf(t.ctx.server.app.companies.get(id)).dataDir, "destekofis.sqlite"),
    satir: id2 => readAll(s.dosya(), "SELECT state, pause_code, pause_reason FROM wa_batches WHERE id = ?", id2).map(row => Object.values(row))[0],
    ileti: acc => t.ctx.messages().filter(item => item.to === t.phones.get(acc)).length,
  };
  return s;
}
/** Takaslı devir (ön izleme → uygula → bitiş). */
async function devret(t, company, { cutoff = K, durum = "done" } = {}) {
  const api = apiOf(t.ctx.api);
  const preview = await previewOf(api, { company, cutoff });
  assert.equal(preview.state, "done", JSON.stringify(preview.error || {}).slice(0, 400));
  const started = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: preview.id });
  assert.equal(started.status, 200, `devir: ${started.status} ${JSON.stringify(started.data).slice(0, 600)}`);
  const job = await waitJob(api, started.data.id);
  assert.equal(job.state, durum, JSON.stringify(job.nedenler || []).slice(0, 800));
  return job;
}
/** Program kapanır, aynı klasörlerle ve aynı sahte Meta ile yeniden açılır (001'in hazırlığı açılışta uygulanır). */
async function yenidenAc(t) {
  const { dataDir, backupDir } = t.ctx.server;
  const fake = t.ctx.fake;
  const now = { time: t.ctx.clock().toISOString(), fixed: true };
  await t.ctx.server.app.close();
  const next = await startWa({ dataDir, backupDir, fake, connect: false, ack: false, office: null, now, maxCompanies: 2 });
  roots.push(next.server.root);
  t.ctx = Object.assign(next, { close: async () => (await next.server.close(), await fake.close()) });
}
const h131049 = (t, wamid, recipient) => ({ id: wamid, status: "failed", timestamp: String(Math.floor(t.ctx.clock().getTime() / 1000)), recipient_id: recipient, errors: [{ code: 131049, title: "not delivered" }] });
const sina = (name, options, fn) =>
  it(name, async () => {
    const t = await kur(options);
    try {
      await fn(t, t.s002, t.s001);
    } finally {
      Object.assign(hooks, { boz: "", takasKes: "", takasOl: "", izle: null });
      await t.ctx.close();
    }
  });

describe("devirwa — 002'nin devri uygulanınca toplu gönderim 'Durduruldu (Devir)'", () => {
  sina("1, 2, 3, 4, 9: 40 kişilik iş, 15'i gitmiş, 25'i sınırda → devirde durur; pencere açılınca ileti 0; yeni gönderim yalnız 25 kişiye; 001'in işi tamamlanır; Devam Et reddedilir", {}, async (t, s, r) => {
    const ids = [];
    for (let i = 1; i <= 40; i += 1) ids.push(await s.kisi(`Kişi ${i}`));
    await s.sinir(15);
    const is = await s.ac(ids);
    await t.ctx.drain();
    assert.deepEqual(await s.isler(is), { accepted: 15, limited: 25 }, "ön koşul");
    const merkez = await r.kisi("Merkez Kişisi");
    const rIs = await r.ac([merkez]);
    const job = await devret(t, s.id);
    // 1
    assert.deepEqual(await s.ad(is), DEVIR);
    assert.deepEqual(s.satir(is), DEVIR, "şirket dosyasında da");
    assert.deepEqual(await s.isler(is), { accepted: 15, stopped: 25 });
    assert.equal(devirYearsOf(s.dosya())[0].runId, job.runId);
    // 4
    await t.ctx.drain();
    assert.deepEqual([(await r.ad(rIs))[0], r.ileti(merkez)], ["done", 1], "001'in işi biter");
    // 9
    const devam = await t.ctx.api.post(s.u(`${URLS.batches}/${is}/resume`), {});
    assert.equal(devam.status, 409, JSON.stringify(devam.data));
    assert.deepEqual(await s.ad(is), DEVIR, "Devam Et'ten sonra da");
    // 2
    const once = t.ctx.messages().length;
    t.ctx.clock.advance(DAY + 60_000);
    await t.ctx.drain();
    assert.equal(t.ctx.messages().length - once, 0, "24 saatlik pencere açılınca ileti yok");
    // 3
    await s.sinir(100);
    const skip = await s.elenen(ids);
    assert.deepEqual([skip.filter(x => x === "Daha Önce Gönderildi").length, skip.filter(x => x === "gönderilecek").length], [15, 25]);
    const yeni = await s.ac(ids);
    await t.ctx.drain();
    assert.equal((await s.ad(yeni))[0], "done");
    assert.deepEqual([...new Set(ids.map(id => s.ileti(id)))], [1], "40 kişide 1'er ileti");
  });

  sina("5, 8: Sırada, Duraklatıldı ve Meta Bekletti durur, kişileri yeniden gönderilebilir; bitmiş iş ve Sonucu Belirsiz kişi aynen", {}, async (t, s) => {
    const [a, b, c, d, e] = [await s.kisi("Sırada"), await s.kisi("Duraklatılmış"), await s.kisi("Bekletilen"), await s.kisi("Bitmiş"), await s.kisi("Belirsiz")];
    const held = await s.ac([c]);
    const done = await s.ac([d]);
    await t.ctx.drain();
    const wamid = (await s.detay(held)).jobs[0].wamid;
    t.ctx.clock.advance(60_000);
    assert.equal(t.ctx.statuses([h131049(t, wamid, t.phones.get(c).slice(1))], { app: t.ctx.server.app.openCompany(s.id) }).applied, 1, "ön koşul: 131049");
    t.ctx.fake.state.dropAfter = /\/messages$/;
    const uncertain = await s.ac([e]);
    await t.ctx.drain();
    t.ctx.fake.state.dropAfter = null;
    const paused = await s.ac([b]);
    await s.durdur(paused);
    const running = await s.ac([a]);
    assert.deepEqual([await s.isler(held), await s.isler(done), await s.isler(uncertain), await s.isler(paused), await s.isler(running)], [{ held: 1 }, { accepted: 1 }, { uncertain: 1 }, { paused: 1 }, { pending: 1 }], "ön koşul");
    const onceBitmis = [await s.ad(done), await s.ad(uncertain)];
    assert.deepEqual(await s.elenen([c]), ["Zaten Kuyrukta"], "ön koşul: Meta Bekletti beklerken elenir");
    await devret(t, s.id);
    for (const [label, id] of [["Sırada", running], ["Duraklatıldı", paused], ["Meta Bekletti", held]]) {
      assert.deepEqual(await s.ad(id), DEVIR, label);
      assert.deepEqual(await s.isler(id), { stopped: 1 }, label);
    }
    assert.deepEqual([await s.ad(done), await s.ad(uncertain)], onceBitmis, "8: bitmiş işler aynen");
    assert.deepEqual([await s.isler(done), await s.isler(uncertain)], [{ accepted: 1 }, { uncertain: 1 }], "8");
    assert.deepEqual(await s.elenen([a, b, c, d, e]), ["gönderilecek", "gönderilecek", "gönderilecek", "Daha Önce Gönderildi", "Sonucu Belirsiz"]);
    const once = [a, b, c, d, e].map(id => s.ileti(id));
    t.ctx.clock.advance(DAY + 60_000);
    await t.ctx.drain();
    assert.deepEqual([a, b, c, d, e].map(id => s.ileti(id)), once, "eski işler kendiliğinden sürmez (Meta Bekletti'nin 24 saatlik ikinci denemesi de)");
    await s.ac([a, b, c]);
    await t.ctx.drain();
    assert.deepEqual([a, b, c, d, e].map(id => s.ileti(id)), [once[0] + 1, once[1] + 1, once[2] + 1, once[3], once[4]], "yeni gönderim yalnız almayanlara");
  });

  let kabulYazma = false;
  sina("6: 'Gönderiliyor' kişiyi Meta kabul etmiş → Meta Kabul Etti, sıradaki Durduruldu; ikinci ileti yok", { whatsappFault: point => kabulYazma && point === "db-accept" }, async (t, s) => {
    const [a, b] = [await s.kisi("Kabul Edilen"), await s.kisi("Sıradaki")];
    const is = await s.ac([a, b]);
    kabulYazma = true;
    await t.ctx.wa.scheduler.runOnce();
    assert.deepEqual([await s.isler(is), s.ileti(a), s.ileti(b)], [{ sending: 1, pending: 1 }, 1, 0], "ön koşul: kabul deftere yazıldı, şirket dosyasına yazılamadı");
    kabulYazma = false;
    await devret(t, s.id);
    assert.deepEqual(await s.ad(is), DEVIR);
    assert.deepEqual((await s.detay(is)).jobs.map(job => [job.accountId, job.state]).sort((x, y) => (x[0] === a ? -1 : y[0] === a ? 1 : 0)), [[a, "accepted"], [b, "stopped"]]);
    assert.deepEqual(await s.elenen([a, b]), ["Daha Önce Gönderildi", "gönderilecek"]);
    await s.ac([a, b]);
    await t.ctx.drain();
    assert.deepEqual([s.ileti(a), s.ileti(b)], [1, 1]);
  });

  sina("7: 'Gönderiliyor' kişiyi Meta devir bakımındayken reddetmiş → iş durur, kişi yeniden gönderilebilir", { whatsappTimeoutMs: 60_000 }, async (t, s) => {
    const a = await s.kisi("Reddedilen");
    const is = await s.ac([a]);
    let birak;
    t.ctx.fake.state.failQueue.push({ match: /\/messages$/, status: 400, body: { error: { message: "Message undeliverable", type: "OAuthException", code: 131026, error_data: { messaging_product: "whatsapp", details: "undeliverable" } } }, gate: new Promise(resolve => (birak = resolve)) });
    let yanit = "";
    const istek = t.ctx.wa.scheduler.runOnce().then(() => (yanit = "bitti"), error => (yanit = `hata: ${error.message}`));
    for (let i = 0; i < 500 && !t.ctx.messageRequests().length; i += 1) await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(t.ctx.messageRequests().length, 1, "ön koşul: istek Meta'da");
    const an = {};
    hooks.izle = asama => {
      if (!an.birakildi) {
        an.birakildi = [asama, t.ctx.server.app.maintenance.has(s.id)];
        birak();
      }
      if (asama === "takas-kapat") an.kapanista = yanit;
    };
    await devret(t, s.id);
    await istek;
    assert.equal(an.birakildi[1], true, `ön koşul: ret bakım kipinde geldi (${an.birakildi})`);
    assert.notEqual(an.kapanista, "", "ön koşul: yanıt şirket kapanmadan işlendi");
    assert.deepEqual(await s.ad(is), DEVIR);
    assert.deepEqual(await s.isler(is), { stopped: 1 });
    assert.deepEqual(await s.elenen([a]), ["gönderilecek"]);
    await s.ac([a]);
    await t.ctx.drain();
    assert.equal(s.ileti(a), 1);
  });

  sina("10: Denetle, hesap tutarsızlığıyla duran, takasta kesilen ve ön denetimde duran devir → süren iş biter (1 ileti), duraklatılmış iş Duraklatıldı", {}, async (t, s) => {
    const api = apiOf(t.ctx.api);
    const p = await s.kisi("Duraklatılmış");
    const paused = await s.ac([p]);
    await s.durdur(paused);
    const onceP = await s.ad(paused);
    const dene = async (label, fn) => {
      const a = await s.kisi(`Süren ${label}`);
      const is = await s.ac([a]);
      await fn();
      assert.equal((await s.ad(is))[0], "running", `${label}: iş Sürüyor`);
      await t.ctx.drain();
      assert.deepEqual([(await s.ad(is))[0], s.ileti(a)], ["done", 1], `${label}: iş biter`);
      assert.deepEqual(await s.ad(paused), onceP, `${label}: duraklatılmış iş aynen`);
    };
    await dene("Denetle", async () => assert.equal((await applyDry(api, { company: s.id })).job.state, "done"));
    await dene("Tutarsızlık", async () => {
      hooks.boz = "kasa";
      const job = await devret(t, s.id, { durum: "stopped" });
      hooks.boz = "";
      assert.equal(job.nedenler[0].kod, "degismez");
    });
    await dene("Takas Kesintisi", async () => {
      hooks.takasKes = "arsiv";
      const job = await devret(t, s.id, { durum: "stopped" });
      hooks.takasKes = "";
      assert.equal(job.nedenler[0].kod, "takas-kesildi");
    });
    await dene("Ön Denetim", async () => {
      // KDV mahsubu yapılmamış Aralık faturası devri ön denetimde durdurur.
      await s.ok("Aralık faturası", t.ctx.api.post(s.u("/api/workspace/invoices"), { kind: "sale", accountId: p, issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], rest: { mode: "open" } } }));
      const preview = await previewOf(api, { company: s.id });
      assert.equal(preview.result.onDenetim.gecebilir, false, "ön koşul: ön denetim durdurur");
      const started = await api.post("/api/admin/devir/uygula", { company: s.id, cutoff: K, option: "borc-alacak", previewId: preview.id });
      const state = started.status === 200 ? (await waitJob(api, started.data.id)).state : `red ${started.status}`;
      assert.ok(["stopped", "red 409"].includes(state), state);
    });
    // Duraklatılmış iş Devam Et ile sürer.
    await s.ok("devam et", t.ctx.api.post(s.u(`${URLS.batches}/${paused}/resume`), {}));
    await t.ctx.drain();
    assert.deepEqual([(await s.ad(paused))[0], s.ileti(p)], ["done", 1]);
  });

  for (const point of ["canli", "kayit"]) {
    sina(`11: yeni yıl canlıya geçtikten sonra kesinti (${point}; devir tamam) → Durduruldu (Devir), ileti 0`, {}, async (t, s) => {
      const a = await s.kisi("Süren");
      const is = await s.ac([a]);
      hooks.takasKes = point;
      await devret(t, s.id);
      assert.deepEqual(await s.ad(is), DEVIR);
      await t.ctx.drain();
      assert.equal(s.ileti(a), 0);
    });
  }

  sina("11a: takas bitti, bakım kipi kapanmadan 002 okunur → süren ve duraklatılmış iş kip kapanınca Durduruldu (Devir); ileti 0", {}, async (t, s) => {
    const [a, b] = [await s.kisi("Süren"), await s.kisi("Duraklatılmış")];
    const running = await s.ac([a]);
    const paused = await s.ac([b]);
    await s.durdur(paused);
    const m = t.ctx.server.app.maintenance;
    const exit = m.exit;
    let kipteOkundu = null;
    m.exit = async (...args) => {
      await s.detay(running);
      kipteOkundu = [m.has(s.id), Boolean(t.ctx.server.app.openCompany(s.id))];
      return exit.apply(m, args);
    };
    try {
      await devret(t, s.id);
      for (let i = 0; i < 500 && m.has(s.id); i += 1) await new Promise(resolve => setTimeout(resolve, 10));
    } finally {
      m.exit = exit;
    }
    assert.deepEqual(kipteOkundu, [true, true], "ön koşul: örnek kip sürerken açıldı");
    assert.equal(m.has(s.id), false, "kip kapandı");
    assert.deepEqual([await s.ad(running), await s.ad(paused)], [DEVIR, DEVIR]);
    await t.ctx.drain();
    assert.deepEqual([s.ileti(a), s.ileti(b)], [0, 0]);
    assert.equal((await t.ctx.api.post(s.u("/api/workspace/cash"), { kind: "out", amount: "1", date: "2027-01-05", description: "Kipten sonra" })).status, 200, "yazma koruması kalktı");
  });

  sina("madde 7: toparlanması açılışta koşmuş örnek kip çıkışında yeniden toparlanmaz (25 saatlik süren iş duraklatılmaz)", {}, async (t, s) => {
    const is = await s.ac([await s.kisi("Süren")]);
    t.ctx.clock.advance(DAY + 3_600_000);
    const m = t.ctx.server.app.maintenance;
    await m.enter(s.id, { reason: "devir", runId: "deneme" });
    await m.exit(s.id, { runId: "deneme" });
    assert.equal((await s.ad(is))[0], "running");
  });
});

describe("devirwa — adlar: neden defterdeki devrin çalışma kimliğiyle ayrılır (Devam Et ve işçi yolu)", () => {
  sina("Devam Et ve işçi: dosyanın devri → Devir; dosyada olmayan devir → Geri Yükleme", {}, async (t, s) => {
    const { runId } = await devret(t, s.id);
    const [a, b, c, d] = [await s.kisi("Bir"), await s.kisi("İki"), await s.kisi("Üç"), await s.kisi("Dört")];
    const ledger = t.ctx.wa.ledger;
    const at = () => t.ctx.clock().toISOString();
    const resume = id => t.ctx.api.post(s.u(`${URLS.batches}/${id}/resume`), {});
    for (const [neden, kisiler, ad, ileti] of [
      [`devir:${runId}`, [a, b], DEVIR, "Bu toplu gönderim yıl sonu devrinde durduruldu; sürdürülemez. Gerekirse yeni gönderim başlatın."],
      ["devir:20200101-000000-yok", [c, d], GERI_YUKLEME, "Bu toplu gönderim geri yüklenen ya da taşınan veriye ait; sürdürülemez. Gerekirse yeni gönderim başlatın."],
    ]) {
      const running = await s.ac([kisiler[0]]);
      const paused = await s.ac([kisiler[1]]);
      await s.durdur(paused);
      assert.equal(ledger.stopCompany(s.id, neden, at()).length, 2);
      const res = await resume(paused);
      assert.deepEqual([res.status, res.data.code, res.data.error], [409, "whatsapp-batch-moved", ileti]);
      assert.deepEqual((await s.ad(paused)).slice(0, 2), ad.slice(0, 2));
      if (ad === DEVIR) assert.deepEqual(await s.ad(paused), DEVIR);
      await t.ctx.drain();
      assert.deepEqual(await s.ad(running), ad, neden);
      assert.deepEqual(kisiler.map(id => s.ileti(id)), [0, 0]);
    }
  });
});

describe("devirwa — Devri Yenile ve Devri Geri Al (002)", () => {
  sina("13, 14: devrin durdurduğu iş Yenile'den sonra da 'Devir'; devirden sonra açılan iş Yenile'de sürer ve biter", {}, async (t, s) => {
    const [a, b, c] = [await s.kisi("Devirden Önce"), await s.kisi("Devirden Sonra"), await s.kisi("Sonra Duraklatılmış")];
    const eski = await s.ac([a]);
    const ilk = await devret(t, s.id);
    assert.deepEqual(await s.ad(eski), DEVIR);
    const yeni = await s.ac([b]);
    const duran = await s.ac([c]);
    await s.durdur(duran);
    const api = apiOf(t.ctx.api);
    const done = await bitir(api, await yenileBaslat(api, s.id));
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 600));
    assert.notEqual(devirYearsOf(s.dosya())[0].runId, ilk.runId, "ön koşul: yenilenen dosya yeni çalışma kimliğinde");
    assert.deepEqual(await s.ad(eski), DEVIR, "14");
    assert.deepEqual([(await s.ad(yeni))[0], (await s.ad(duran))[0]], ["running", "paused"], "13");
    await t.ctx.drain();
    assert.deepEqual([(await s.ad(yeni))[0], s.ileti(a), s.ileti(b), s.ileti(c)], ["done", 0, 1, 0]);
  });

  sina("15: Devir → Geri Al: 'Durduruldu (Geri Yükleme)', ileti 0; yeni gönderimle 1 ileti", {}, async (t, s) => {
    const a = await s.kisi("Süren");
    const is = await s.ac([a]);
    await devret(t, s.id);
    assert.equal((await geriAl(apiOf(t.ctx.api), { company: s.id, code: t.second.code })).job.state, "done");
    assert.deepEqual(devirYearsOf(s.dosya()), []);
    assert.deepEqual(await s.ad(is), GERI_YUKLEME);
    await t.ctx.drain();
    assert.equal(s.ileti(a), 0);
    await s.ac([a]);
    await t.ctx.drain();
    assert.equal(s.ileti(a), 1);
  });

  sina("16: iki yıl üst üste devir, sonra son devri Geri Al: ilk devrin işi (Devir), ikincininki (Geri Yükleme)", {}, async (t, s) => {
    const [a, b] = [await s.kisi("İlk Yıl"), await s.kisi("İkinci Yıl")];
    const ilk = await s.ac([a]);
    const d1 = await devret(t, s.id);
    assert.deepEqual(await s.ad(ilk), DEVIR);
    t.ctx.clock.set("2028-01-05T10:00:00+03:00");
    t.ctx.api = await (await import("./helpers.mjs")).loginAdmin(t.ctx.server);
    const ikinci = await s.ac([b]);
    const d2 = await devret(t, s.id, { cutoff: "2027-12-31" });
    assert.deepEqual([await s.ad(ilk), await s.ad(ikinci)], [DEVIR, DEVIR]);
    assert.deepEqual(devirYearsOf(s.dosya()).map(item => item.runId), [d1.runId, d2.runId]);
    // Dosyanın SON devri olmayan devrin nedeni de "Devir"dir (yalnız son çalışma kimliğine bakan kod burada düşer).
    const onceki = await s.ac([await s.kisi("Önceki Devrin Nedeni", "2028-01-02")]);
    t.ctx.wa.ledger.stopCompany(s.id, `devir:${d1.runId}`, t.ctx.clock().toISOString());
    await t.ctx.drain();
    assert.deepEqual(await s.ad(onceki), DEVIR);
    assert.equal((await geriAl(apiOf(t.ctx.api), { company: s.id, code: t.second.code })).job.state, "done");
    assert.deepEqual(devirYearsOf(s.dosya()).map(item => item.runId), [d1.runId]);
    assert.deepEqual([await s.ad(ilk), await s.ad(ikinci)], [DEVIR, GERI_YUKLEME]);
    await t.ctx.drain();
    assert.deepEqual([s.ileti(a), s.ileti(b)], [0, 0]);
  });
});

describe("devirwa — 001 (yeniden başlatmada uygulanır)", () => {
  sina("17, 19, 20: hazırlıkta satırlar değişmez; açılışta Durduruldu (Devir); 002'nin işi biter; Geri Al → Durduruldu (Geri Yükleme)", { root: true }, async (t, s, r) => {
    const [a, b] = [await r.kisi("Süren"), await r.kisi("Duraklatılmış")];
    const running = await r.ac([a]);
    const paused = await r.ac([b]);
    await r.durdur(paused);
    const c = await s.kisi("İkinci Şirket Kişisi");
    const diger = await s.ac([c]);
    const satirlar = () => JSON.stringify(readAll(r.dosya(), "SELECT * FROM wa_batches ORDER BY id")) + JSON.stringify(readAll(r.dosya(), "SELECT * FROM wa_jobs ORDER BY id"));
    const once = satirlar();
    await devret(t, ROOT);
    assert.equal(satirlar(), once, "17: yeniden açılıştan önce iş satırları aynen");
    assert.deepEqual([t.ctx.wa.ledger.batchState(running).live, t.ctx.wa.ledger.batchState(paused).live], [true, true], "17: hazırlıkta defter de durmaz");
    await yenidenAc(t);
    assert.equal(t.ctx.server.app.stagedRestore?.ok, true, t.ctx.server.app.stagedRestore?.error);
    assert.deepEqual([await r.ad(running), await r.ad(paused)], [DEVIR, DEVIR], "17");
    await t.ctx.drain();
    assert.deepEqual([r.ileti(a), r.ileti(b)], [0, 0], "17");
    await s.detay(diger); // 002 açılır
    await t.ctx.drain();
    assert.deepEqual([(await s.ad(diger))[0], s.ileti(c)], ["done", 1], "19");
    assert.equal((await geriAl(apiOf(t.ctx.api), { company: ROOT, code: "001" })).job.state, "done");
    await yenidenAc(t);
    assert.equal(t.ctx.server.app.stagedRestore?.ok, true, t.ctx.server.app.stagedRestore?.error);
    assert.deepEqual(devirYearsOf(r.dosya()), []);
    assert.deepEqual([await r.ad(running), await r.ad(paused)], [GERI_YUKLEME, GERI_YUKLEME], "20");
    await t.ctx.drain();
    assert.deepEqual([r.ileti(a), r.ileti(b)], [0, 0], "20");
  });

  sina("18: hazırlık açılışta uygulanamadı → iş sürer, 1 ileti", { root: true }, async (t, s, r) => {
    const a = await r.kisi("Süren");
    const is = await r.ac([a]);
    const api = apiOf(t.ctx.api);
    hooks.takasOl = "hazirlik"; // hazırlık yazıldı, kayıt yok (süreç ölümü) → açılış hazırlığı reddeder
    const preview = await previewOf(api, { company: ROOT });
    const started = await api.post("/api/admin/devir/uygula", { company: ROOT, cutoff: K, option: "borc-alacak", previewId: preview.id });
    assert.equal(started.status, 200, JSON.stringify(started.data).slice(0, 400));
    await waitJob(api, started.data.id, item => item.asama === "takas-hazirlik" || item.state !== "running");
    hooks.takasOl = "";
    await yenidenAc(t);
    assert.deepEqual([t.ctx.server.app.stagedRestore?.ok, Boolean(t.ctx.server.app.stagedRestore?.devir)], [false, true], "ön koşul: devir hazırlığı uygulanamadı");
    assert.equal((await r.ad(is))[0], "running");
    await t.ctx.drain();
    assert.deepEqual([(await r.ad(is))[0], r.ileti(a)], ["done", 1]);
  });

  sina("13 (001): devirden sonra açılan iş sürerken Yenile → iş sürer, biter, 1 ileti; devrin durdurduğu iş 'Devir' kalır", { root: true }, async (t, s, r) => {
    const [a, b] = [await r.kisi("Devirden Önce"), await r.kisi("Devirden Sonra")];
    const eski = await r.ac([a]);
    await devret(t, ROOT);
    await yenidenAc(t);
    assert.deepEqual(await r.ad(eski), DEVIR);
    const yeni = await r.ac([b]);
    const api = apiOf(t.ctx.api);
    const done = await bitir001(api, await yenileBaslat(api, ROOT));
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 600));
    await yenidenAc(t);
    assert.deepEqual([t.ctx.server.app.stagedRestore?.ok, Boolean(t.ctx.server.app.stagedRestore?.devir?.yenile)], [true, true], "ön koşul: Yenile açılışta uygulandı");
    assert.equal((await r.ad(yeni))[0], "running");
    await t.ctx.drain();
    assert.deepEqual([(await r.ad(yeni))[0], r.ileti(a), r.ileti(b)], ["done", 0, 1]);
    assert.deepEqual(await r.ad(eski), DEVIR);
  });
});
