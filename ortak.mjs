// devirwa kabul betiklerinin ortak yardımcıları (2.5.4; S-C5C-9 = A). Uydurma veri; yerel SAHTE Meta (test/whatsapp-sahte-graph) — gerçek Meta'ya istek yok. KOK = program kökü.
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
export const KOK = process.env.KOK;
if (!KOK) throw new Error("KOK (program kökü) verilmedi");
const al = yol => import(pathToFileURL(path.join(KOK, yol)).href);
export const { ADMIN_PASSWORD } = await al("test/helpers.mjs");
export const { startWa, URLS, PNID, WABA, TOKEN } = await al("test/whatsapp-248-ortak.mjs");
export const { basicScenario } = await al("test/fixtures/devir-d4b2-ortak.mjs");
export const { apiOf } = await al("test/banka-210-ortak.mjs");
export const kanca = (await al("server/routes/devir.mjs")).__devirUygulamaTest;
export const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
export const K = "2026-12-31";
export const IL = "sirket-001";
const uyu = ms => new Promise(r => setTimeout(r, ms));

// ---------- hücreler ----------
const satirlar = [];
const bugunTutmaz = new Set();
/** yeni: true → bugünkü programda TUTMAZ (yeni davranış); yoksa DEĞİŞMEZ (bugün de sonra da tutar). */
export async function hucre(no, ad, beklenen, oku, { yeni = false } = {}) {
  if (yeni) bugunTutmaz.add(no);
  const b = JSON.stringify(beklenen);
  let g, sonuc;
  try {
    g = JSON.stringify(await oku());
    sonuc = g === b ? "TUTTU" : "TUTMADI";
  } catch (e) {
    g = `HATA: ${String(e?.message || e).replace(/\s+/g, " ").slice(0, 400)}`;
    sonuc = "HATA";
  }
  satirlar.push([no, sonuc]);
  console.log(`${no} | ${ad} | beklenen ${b} | görülen ${g} | ${sonuc === "HATA" ? "TUTMADI" : sonuc}`);
}
/** Kurulum bir kez koşar; düşerse ona bağlı her hücre HATA olur, öbür kurulumlar sürer. */
export function kurulum(fn) {
  const p = (async () => fn())();
  p.catch(() => {});
  return () => p;
}
export function bitir() {
  const say = x => satirlar.filter(s => s[1] === x).length;
  const [a, b, c] = [say("TUTTU"), say("TUTMADI"), say("HATA")];
  let kod = a === satirlar.length ? 0 : 1;
  if (process.argv.includes("--bugun")) {
    const fark = satirlar.filter(([no, s]) => s === "HATA" || (s === "TUTTU") === bugunTutmaz.has(no));
    for (const [no, s] of fark) console.log(`FARK ${no}: bugün ${bugunTutmaz.has(no) ? "TUTMADI" : "TUTTU"} beklenirdi, görülen ${s}`);
    console.log(`BUGUN_TUTMAZ (${bugunTutmaz.size}): ${[...bugunTutmaz].join(", ")}${fark.length ? "" : " — birebir aynı"}`);
    kod = fark.length ? 1 : 0;
  }
  console.log(`hücre ${satirlar.length} · tuttu ${a} · tutmadı ${b} · hata ${c}`);
  process.exit(kod);
}

// ---------- program ----------
export async function ok(ad, istek) {
  const r = await istek;
  if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)}`);
  return r.data.data;
}
/** Şirket sarmalayıcısı: kimlik 001 ise sorgusuz. ctx yeniden açılınca s.ctx değiştirilir. */
export function sirket(ctx, sirketBilgi) {
  const s = {
    ctx, id: sirketBilgi.id, code: sirketBilgi.code,
    u: url => (s.id === IL ? url : `${url}${url.includes("?") ? "&" : "?"}hofCompany=${encodeURIComponent(s.id)}`),
    get: url => s.ctx.api.get(s.u(url)), post: (url, body) => s.ctx.api.post(s.u(url), body), put: (url, body) => s.ctx.api.put(s.u(url), body),
    dosya: () => path.join(s.ctx.server.app.companies.dirsOf(s.ctx.server.app.companies.get(s.id)).dataDir, "destekofis.sqlite"),
    // Cari + Ocak borcu (devirden SONRAKİ yılın hareketi: devirli dosyada da ekstre dolu).
    async cari(ad, telefon) {
      const c = await ok(`cari ${ad}`, s.post("/api/workspace/accounts", { name: ad, phone: telefon, type: "customer" }));
      await ok(`borç ${ad}`, s.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "debt", amount: "100", date: "2027-01-02", note: "Ocak satışı" }));
      return { id: c.id, ad, tel: `+90${telefon.replace(/\D/g, "").slice(1)}` };
    },
    govde: kisiler => ({ kind: "statement", ids: kisiler.map(k => k.id), preset: "thisMonth" }),
    async gonder(kisiler, ek = {}) {
      return (await ok("toplu iş", s.post(URLS.batches, { ...s.govde(kisiler), ...ek }))).batch.id;
    },
    is: async id => ok("toplu iş ayrıntısı", s.get(`${URLS.batches}/${id}`)),
    /** Kullanıcının gördüğü hâl: [durum adı, neden cümlesinin başı]. */
    async hal(id) {
      const b = await s.is(id);
      return [b.stateLabel, /^Durduruldu \([^)]*\)/.exec(b.pauseReason || "")?.[0] || ""];
    },
    async sayim(id) {
      const n = {};
      for (const j of (await s.is(id)).jobs) n[j.stateLabel] = (n[j.stateLabel] || 0) + 1;
      return Object.fromEntries(Object.entries(n).sort());
    },
    isler: async id => (await s.is(id)).jobs.map(j => j.stateLabel),
    async onizleme(kisiler) {
      const d = await ok("gönderim ön izlemesi", s.post(URLS.preview, s.govde(kisiler)));
      const bul = new Map((d.people || []).map(p => [p.id, p.skip || "gönderilecek"]));
      return kisiler.map(k => bul.get(k.id) ?? "satır yok");
    },
  };
  return s;
}
export async function yeniSirket(ctx, ad) {
  const r = await ok("şirket", ctx.api.post("/api/companies", { name: ad, select: false }));
  const s = sirket(ctx, r.company || r);
  await ok("bağlantı", s.put(URLS.conn, { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }));
  await ok("onay", s.put(URLS.ack, { ack: true }));
  await ok("ofis adı", s.put("/api/admin/office", { name: ad }));
  return s;
}
export const ilk = ctx => sirket(ctx, { id: IL, code: "001" });
export const temel = s => basicScenario(apiOf(s.ctx.api), s.id);
export const giden = (ctx, kisi) => ctx.messages().filter(m => m.to === kisi.tel).length;
export const grup = dizi => Object.fromEntries(Object.entries(dizi.reduce((n, x) => ((n[x] = (n[x] || 0) + 1), n), {})).sort());

async function yokla(ad, oku, bitti, ms = 60_000) {
  const son = Date.now() + ms;
  let v;
  while (Date.now() < son) {
    v = await oku();
    if (bitti(v)) return v;
    await uyu(25);
  }
  throw new Error(`${ad}: süre doldu ${JSON.stringify(v).slice(0, 300)}`);
}
export const bekle = yokla;
export async function onDenetim(s, cutoff = K) {
  const r = await ok("ön denetim", s.ctx.api.post("/api/admin/devir/preview", { company: s.id, cutoff, option: "borc-alacak" }));
  return yokla("ön denetim", async () => ok("ön denetim", s.ctx.api.get(`/api/admin/devir/preview/${r.id}`)), j => j.state !== "running");
}
/** uc: "uygula" (devir) | "uygula-dene" (Denetle). Dönüş: { red } ya da işin son hâli. */
export async function devir(s, { uc = "uygula", cutoff = K } = {}) {
  const p = await onDenetim(s, cutoff);
  const r = await s.ctx.api.post(`/api/admin/devir/${uc}`, { company: s.id, cutoff, option: "borc-alacak", previewId: p.id });
  if (r.status !== 200) return { red: r.status, govde: r.data, onizleme: p };
  return yokla("devir", async () => ok("devir", s.ctx.api.get(`/api/admin/devir/${uc}/${r.data.data.id}`)), j => j.state !== "running");
}
export async function devirOldu(s, secenek) {
  const j = await devir(s, secenek);
  if (j.state !== "done") throw new Error(`ön koşul: devir uygulanmadı ${JSON.stringify(j.nedenler || j.govde || j).slice(0, 500)}`);
  // YALNIZ betiğin kendi sınaması (TAKLIT=1): beklenen durdurma, programın BUGÜNKÜ 'geri yükleme' durdurmasıyla taklit edilir → ad dışındaki hücrelerin yeşil yolu görülür. Kabulde kullanılmaz.
  if (process.env.TAKLIT) s.ctx.wa.ledger.stopCompany(s.id, "restored", s.ctx.clock().toISOString());
  return j;
}
export async function geriAl(s) {
  const bilgi = await ok("ön bilgi", s.ctx.api.get(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(s.id)}`));
  const r = await ok("geri al", s.ctx.api.post("/api/admin/devir/geri-al", { company: s.id, confirm: s.code, onay: "GERİ AL", password: ADMIN_PASSWORD, gerekce: "Aralık faturası eksik girilmişti", kayitSayisi: bilgi.sonrakiKayit?.toplam ?? 0 }));
  const j = await yokla("geri al", async () => ok("geri al", s.ctx.api.get(`/api/admin/devir/geri-al/${r.id}`)), x => x.state !== "running");
  if (j.state !== "done") throw new Error(`ön koşul: geri alınmadı ${JSON.stringify(j.nedenler || j).slice(0, 500)}`);
  return j;
}
/** Devri Yenile (düzeltmesiz): oturum aç + bitir. */
export async function yenile(s) {
  const r = await ok("yenile", s.ctx.api.post("/api/admin/devir/yenile", { company: s.id, gerekce: "Aralık düzeltmesi", uyari: true }));
  const oku = async () => ok("yenile", s.ctx.api.get(`/api/admin/devir/yenile/${r.id}`));
  const o = await yokla("yenile oturumu", oku, j => j.state !== "running");
  if (o.state !== "oturum") throw new Error(`ön koşul: düzeltme oturumu açılmadı ${JSON.stringify(o.nedenler || o).slice(0, 400)}`);
  await ok("bitir", s.ctx.api.post(`/api/admin/devir/yenile/${r.id}/bitir`, {}));
  const j = await yokla("yenile bitişi", oku, x => !["running", "oturum"].includes(x.state));
  if (j.state !== "done") throw new Error(`ön koşul: yenilenmedi ${JSON.stringify(j.nedenler || j).slice(0, 400)}`);
  return j;
}
/** 001: program kapanır, aynı klasörlerle yeniden açılır (sahte Meta aynı kalır). */
export async function yenidenAc(ctx, { kapaliyken = null } = {}) {
  const { dataDir, backupDir } = ctx.server;
  await ctx.server.app.close();
  if (kapaliyken) await kapaliyken(dataDir);
  const yeni = await startWa({ fake: ctx.fake, now: { time: ctx.clock().toISOString(), fixed: true }, maxCompanies: 3, connect: false, ack: false, office: null, dataDir, backupDir });
  return yeni;
}
export const satir = (dosya, sql, ...p) => {
  const db = new DatabaseSync(dosya, { readOnly: true });
  try {
    return db.prepare(sql).all(...p).map(r => ({ ...r }));
  } finally {
    db.close();
  }
};
export const kancaTemizle = () => Object.assign(kanca, { kes: "", boz: "", takasKes: "" });
