// devirwa kabul 1/4 — 002: devir uygulanınca bitmemiş toplu gönderimin her durumu + devirden sonra yeniden gönderim. Beklenen: S-C5C-9 = A ve 'KİME KAÇ KEZ' ilkesi (1)–(5).
import { NOW, URLS, PNID, bitir, bekle, devirOldu, giden, grup, hucre, ilk, kanca, kurulum, ok, startWa, temel, yeniSirket } from "./ortak.mjs";
const D = ["Durduruldu", "Durduruldu (Devir)"];
const tel = n => `0500 100 ${String(Math.floor(n / 100)).padStart(2, "0")} ${String(n % 100).padStart(2, "0")}`;

// ---------- A: 40 kişilik iş, 15'i gitmiş, 25'i Sınır Nedeniyle Bekliyor; 001'in işi açık ----------
const A = kurulum(async () => {
  const ctx = await startWa({ now: NOW, maxCompanies: 3 });
  const s = await yeniSirket(ctx, "Kırk Kişilik Şirket");
  await temel(s);
  const k = [];
  for (let i = 1; i <= 40; i += 1) k.push(await s.cari(`Kişi ${String(i).padStart(2, "0")}`, tel(i)));
  await ok("günlük sınır 15", s.put(URLS.sending, { dailyCap: 15 }));
  const is = await s.gonder(k);
  await ctx.drain();
  const once = await s.sayim(is);
  if (once["Meta Kabul Etti"] !== 15 || once["Sınır Nedeniyle Bekliyor"] !== 25) throw new Error(`ön koşul: 15 gitti + 25 sınırda olmalı: ${JSON.stringify(once)}`);
  const m = ilk(ctx);
  const mk = await m.cari("Merkez Kişisi", tel(90));
  const mIs = await m.gonder([mk]);
  const rapor = await devirOldu(s);
  const hal = await s.hal(is), sayim = await s.sayim(is);
  await ctx.drain();
  ctx.clock.advance(25 * 3_600_000); // Meta penceresi açılır: durmamış iş 25 kişiye daha gönderirdi
  await ctx.drain();
  const ertesi = k.map(x => giden(ctx, x));
  const merkez = [(await m.hal(mIs))[0], giden(ctx, mk)];
  await ok("günlük sınır yok", s.put(URLS.sending, { dailyCap: null }));
  const on = await s.onizleme(k);
  const yeni = await s.post(URLS.batches, s.govde(k));
  await ctx.drain();
  const son = k.map(x => giden(ctx, x));
  await ctx.close();
  return { rapor, hal, sayim, ertesi, merkez, on, yeniDurum: yeni.status, son };
});
await hucre("A1", "002: sınırda bekleyen iş devirden sonra", D, async () => (await A()).hal, { yeni: true });
await hucre("A2", "002: 15 giden aynen, 25 kişi Durduruldu", { Durduruldu: 25, "Meta Kabul Etti": 15 }, async () => (await A()).sayim, { yeni: true });
await hucre("A3", "sınır penceresi açılınca durmuş iş kendiliğinden sürmez (kişi başına ileti)", { 0: 25, 1: 15 }, async () => grup((await A()).ertesi), { yeni: true });
await hucre("A4", "yeni gönderimin ön izlemesi: alan elenir, almayan gider", { "Daha Önce Gönderildi": 15, gönderilecek: 25 }, async () => grup((await A()).on), { yeni: true });
await hucre("A5", "yeni gönderimden sonra 40 kişinin her birinde TEK ileti", [200, { 1: 40 }], async () => [(await A()).yeniDurum, grup((await A()).son)], { yeni: true });
await hucre("A6", "öbür şirketin (001) işi durmaz: biter, kişi iletisini alır", ["Tamamlandı", 1], async () => (await A()).merkez);

// ---------- B: Sırada / Duraklatılmış / Gönderiliyor (kabul) / Meta Bekletti / bitmiş iş ----------
const HATA_131049 = { code: 131049, title: "This message was not delivered to maintain healthy ecosystem engagement." };
const B = kurulum(async () => {
  const ctx = await startWa({ now: NOW, maxCompanies: 3, whatsappTimeoutMs: 60_000 });
  const kuyruk = new Map(), sch = ctx.wa.scheduler, reg = sch.register.bind(sch);
  sch.register = (a, q) => (kuyruk.set(String(a), q), reg(a, q));
  const s = await yeniSirket(ctx, "Beş Durumlu Şirket");
  await temel(s);
  const [h, x, p1, p2, g1, g2, q1, q2, b1] = await (async () => { const l = []; for (const [i, ad] of ["Bekletilen", "Bitmiş", "Duraklı 1", "Duraklı 2", "Giden 1", "Giden 2", "Sırada 1", "Sırada 2", "Belirsiz"].entries()) l.push(await s.cari(ad, tel(100 + i))); return l; })();
  const bildirim = async (is, kisi) => {
    const wamid = (await s.is(is)).jobs[0].wamid || kisi.wamid;
    const r = kuyruk.get(s.id).applyStatuses([{ id: wamid, status: "failed", timestamp: String(Math.floor(ctx.clock().getTime() / 1000)), recipient_id: kisi.tel.slice(1), errors: [HATA_131049] }], { phoneNumberId: PNID });
    if (r.applied !== 1) throw new Error(`ön koşul: 131049 bildirimi uygulanmadı ${JSON.stringify(r)}`);
  };
  const wamidOf = kisi => ctx.messages().find(m => m.to === kisi.tel)?.wamid || ctx.messages().find(m => m.to === kisi.tel)?.id;
  const H = await s.gonder([h]), X = await s.gonder([x]);
  await ctx.drain();
  h.wamid = wamidOf(h); x.wamid = wamidOf(x);
  ctx.clock.advance(60_000);
  await bildirim(H, h);
  if ((await s.isler(H))[0] !== "Meta Bekletti (24 Saat Sonra Yeniden)") throw new Error("ön koşul: Meta Bekletti olmadı");
  ctx.fake.state.dropAfter = /\/messages$/;
  const U = await s.gonder([b1]);
  await ctx.drain();
  ctx.fake.state.dropAfter = null;
  if ((await s.isler(U))[0] !== "Sonucu Belirsiz") throw new Error("ön koşul: Sonucu Belirsiz olmadı");
  const P = await s.gonder([p1, p2]);
  await ok("duraklat", s.post(`${URLS.batches}/${P}/pause`, {}));
  const G = await s.gonder([g1, g2]);
  let birak;
  ctx.fake.state.hold = { match: /^POST \/\d+\/messages$/, promise: new Promise(r => (birak = r)) };
  const tur = ctx.wa.scheduler.runOnce().catch(() => {});
  await bekle("istek Meta'da", async () => ctx.fake.state.held, n => n === 1, 15_000);
  const Q = await s.gonder([q1, q2]);
  const once = [await s.isler(G), await s.isler(Q), await s.isler(P)];
  if (JSON.stringify(once) !== JSON.stringify([["Gönderiliyor", "Bekliyor"], ["Bekliyor", "Bekliyor"], ["Duraklatıldı", "Duraklatıldı"]])) throw new Error(`ön koşul: durumlar ${JSON.stringify(once)}`);
  try {
    await devirOldu(s);
  } finally {
    ctx.fake.state.hold = null;
    birak();
    await tur;
  }
  const o = {};
  for (const [ad, is] of Object.entries({ H, X, P, G, Q, U })) o[ad] = { hal: await s.hal(is), isler: await s.isler(is) };
  await ctx.drain();
  const hepsi = [h, x, p1, p2, g1, g2, q1, q2, b1];
  o.ileti = hepsi.map(k => giden(ctx, k));
  o.on = await s.onizleme(hepsi);
  const devam = await s.post(`${URLS.batches}/${P}/resume`, {});
  o.devam = [devam.status === 200, (await s.hal(P))[0]];
  const y = await s.post(URLS.batches, s.govde(hepsi));
  o.yeni = y.status;
  await ctx.drain();
  o.son = hepsi.map(k => giden(ctx, k));
  // W10: devirden ÖNCE bitmiş iş, devirden SONRA gelen 131049 bildirimi (bugünkü kural: 24 saat sonra bir kez).
  await bildirim(X, x);
  o.x1 = [(await s.hal(X))[0], (await s.isler(X))[0]];
  ctx.clock.advance(25 * 3_600_000);
  await ctx.drain();
  o.x2 = [(await s.isler(X))[0], giden(ctx, x)];
  await ctx.close();
  return o;
});
const b = ad => async () => (await B())[ad];
await hucre("B1", "Sırada bekleyen iş durur", { hal: D, isler: ["Durduruldu", "Durduruldu"] }, b("Q"), { yeni: true });
await hucre("B2", "Duraklatılmış iş durur", { hal: D, isler: ["Durduruldu", "Durduruldu"] }, b("P"), { yeni: true });
await hucre("B3", "Gönderiliyor: Meta'nın kabul ettiği kişi kabul kalır, işin kalanı durur", { hal: D, isler: ["Meta Kabul Etti", "Durduruldu"] }, b("G"), { yeni: true });
await hucre("B4", "Meta Bekletti'deki kişinin işi durur", { hal: D, isler: ["Durduruldu"] }, b("H"), { yeni: true });
await hucre("B5", "bitmiş iş ve Sonucu Belirsiz kişi değişmez", [["Tamamlandı", "Meta Kabul Etti"], ["Tamamlandı", "Sonucu Belirsiz"]], async () => { const o = await B(); return ["X", "U"].map(k => [o[k].hal[0], o[k].isler[0]]); });
await hucre("B6", "devirden sonra durmuş işlerden kimseye ileti gitmez", [1, 1, 0, 0, 1, 0, 0, 0, 1], b("ileti"), { yeni: true });
await hucre("B7", "yeni gönderimin ön izlemesi (Bekletilen, Bitmiş, Duraklı ×2, Giden 1, Giden 2, Sırada ×2, Belirsiz)", ["gönderilecek", "Daha Önce Gönderildi", "gönderilecek", "gönderilecek", "Daha Önce Gönderildi", "gönderilecek", "gönderilecek", "gönderilecek", "Sonucu Belirsiz"], b("on"), { yeni: true });
await hucre("B8", "durmuş iş Devam Et ile sürdürülemez", [false, "Durduruldu"], b("devam"), { yeni: true });
await hucre("B9", "yeni gönderimden sonra kişi başına ileti", [200, [2, 1, 1, 1, 1, 1, 1, 1, 1]], async () => [(await B()).yeni, (await B()).son], { yeni: true });
await hucre("B10", "devirden önce bitmiş işe sonra gelen Meta Bekletti bildirimi bugünkü gibi işler", [["Sürüyor", "Meta Bekletti (24 Saat Sonra Yeniden)"], ["Meta Kabul Etti", 2]], async () => [(await B()).x1, (await B()).x2]);

// ---------- C: Gönderiliyor işini Meta, devir SÜRERKEN (şirket bakımdayken) reddeder (131056): kişi kesin almamış; iş durmuş toplu işin içinde 'Bekliyor'da asılı kalmaz ----------
const C = kurulum(async () => {
  const ctx = await startWa({ now: NOW, maxCompanies: 3, whatsappTimeoutMs: 60_000 });
  const s = await yeniSirket(ctx, "Ret Şirketi");
  await temel(s);
  const k = await s.cari("Reddedilen", tel(200));
  ctx.fake.state.recipientErrors[k.tel] = { status: 400, body: { error: { message: "(#131056) pair rate limit", type: "OAuthException", code: 131056 } } };
  const is = await s.gonder([k]);
  let birak;
  ctx.fake.state.hold = { match: /^POST \/\d+\/messages$/, promise: new Promise(r => (birak = r)) };
  const tur = ctx.wa.scheduler.runOnce().catch(() => {});
  await bekle("istek Meta'da", async () => ctx.fake.state.held, n => n === 1, 15_000);
  let red = false;
  const birakVeBekle = async () => {
    ctx.fake.state.hold = null;
    birak();
    await tur;
  };
  kanca.izle = ad => {
    if (ad !== "kip" || red) return;
    red = true; // bakım açıldı, kopya henüz alınmadı: Meta'nın reddi şimdi gelir
    birakVeBekle();
  };
  try {
    await devirOldu(s);
  } finally {
    kanca.izle = null;
    await birakVeBekle();
  }
  if (!red) throw new Error("ön koşul: ret devir sürerken gelmeli");
  delete ctx.fake.state.recipientErrors[k.tel];
  const o = { hal: await s.hal(is), isler: await s.isler(is), on: await s.onizleme([k]) };
  await ctx.close();
  return o;
});
await hucre("C1", "Gönderiliyor'daki kişiyi Meta reddettiyse iş Durduruldu, kişi yeniden gönderilebilir", { hal: D, isler: ["Durduruldu"], on: ["gönderilecek"] }, async () => C(), { yeni: true });
bitir();
