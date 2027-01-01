// 2.5.8 / 16 test düzeneği: GERÇEK program + yerel kapıcı (test/kapi-yerel.mjs) + süreli belirteç tutan SAHTE Meta. Gerçek Meta'ya, Cloudflare'e, lisans servisine istek yok (ders 30).
// Sahte Meta'nın kısıtları (ders 61) 26.12.2026'daki gerçek denemeden ve orada adı geçen Meta belgesinden (docs/devir/2.5.6-IS-LISTESI.md "İLK İŞ" SONUÇ, F1 tablosu):
//   fb_exchange_token YALNIZ geçerli, bu uygulamanın belirtecini değiştirir; set_token_expires_in_60_days ister; yeni belirteç + expires_in 5.183.999 sn verir; eskisi kendi gününe
//   dek geçerli kalır; debug_token yalnız uygulama kimliği|sır ile yanıt verir. Programın Graph istekleri (startFakeGraph) aynı belirteç defterinden denetlenir: dolmuş belirteç 190.
import { createClock } from "../server/lib/clock.mjs";
import { lisansAnahtari } from "./kapi-ortak.mjs";
import { startKapi } from "./kapi-yerel.mjs";
import { PNID, PROGRAM_TEMPLATES, URLS, WABA, startWa } from "./whatsapp-248-ortak.mjs";
import { startFakeGraph } from "./whatsapp-sahte-graph.mjs";

export const GUN = 86_400_000;
export const SAAT = 3_600_000;
export const APP_ID = "1505264761663625";
export const SIR = "DESTEKOFIS-META-APP-SECRET-0123456789abcdef";
export const SURE_SN = 5_183_999; // 26.12.2026'da Meta'nın verdiği süre
export const IZINLER = ["whatsapp_business_management", "whatsapp_business_messaging"];
export const WA_ENV = { WA_UYGULAMA_KIMLIGI: APP_ID, WA_KURULUM_KIMLIGI: "990011223344556", WA_UYGULAMA_SIRRI: SIR, WA_GRAPH_URL: "https://meta.kapi.test" };
const MACHINE = "0123456789abcdef0123456789abcdef";

/** Belirteç defteri + kapıcının Meta uçları (oauth/access_token, debug_token). now: ms. */
export function sahteMetaOauth({ now }) {
  const belirtecler = new Map();
  let sira = 0;
  const m = {
    istekler: [],
    belirtecler,
    // Düğmeler: hata { status, ileti } (değişim reddi) · ag (bağlantı yok) · yankı (hata metni gizlileri yankılar) · yeniEk (yeni belirtecin defter kaydına ek) · sureYok · kapi (Promise).
    hata: null,
    ag: false,
    yanki: false,
    yeniEk: null,
    sureYok: false,
    kapi: null,
    ver(ek = {}) {
      sira += 1;
      const belirtec = `EAAG-yenileme-258-belirteci-${String(sira).padStart(3, "0")}-abcdefABCDEF`;
      belirtecler.set(belirtec, { appId: APP_ID, bitis: now() + SURE_SN * 1000, izinler: IZINLER, ...ek });
      return belirtec;
    },
    gecerli: belirtec => {
      const kayit = belirtecler.get(belirtec);
      return Boolean(kayit && !kayit.iptal && now() < kayit.bitis);
    },
    degisimler: () => m.istekler.filter(i => i.params.grant_type === "fb_exchange_token"),
  };
  const yanit = (veri, status = 200) => new Response(JSON.stringify(veri), { status, headers: { "content-type": "application/json" } });
  const hata = (message, code, status = 400) => yanit({ error: { message, type: "OAuthException", code, fbtrace_id: "Abc" } }, status);
  m.fetch = async adres => {
    const u = new URL(adres);
    const params = Object.fromEntries(u.searchParams);
    m.istekler.push({ yol: u.pathname, params });
    if (m.kapi) await m.kapi;
    if (m.ag) throw new TypeError("fetch failed");
    if (u.pathname.endsWith("/debug_token")) {
      if (params.access_token !== `${APP_ID}|${SIR}`) return hata("Invalid OAuth access token.", 190);
      const kayit = belirtecler.get(params.input_token);
      if (!kayit) return yanit({ data: { is_valid: false, error: { code: 190, message: "Malformed access token" }, scopes: [] } });
      return yanit({ data: { app_id: kayit.appId, type: "SYSTEM_USER", is_valid: m.gecerli(params.input_token), expires_at: Math.floor(kayit.bitis / 1000), scopes: kayit.izinler, granular_scopes: kayit.izinler.map(scope => ({ scope, target_ids: [WABA] })) } });
    }
    if (!u.pathname.endsWith("/oauth/access_token") || params.client_id !== APP_ID || params.client_secret !== SIR) return hata("Error validating client secret.", 1);
    if (m.hata) return hata(m.yanki ? `${m.hata.ileti} ${params.client_secret} ${params.fb_exchange_token}` : m.hata.ileti, 100, m.hata.status || 400);
    if (params.grant_type === "fb_exchange_token") {
      const eski = belirtecler.get(params.fb_exchange_token);
      if (!eski) return hata("Invalid OAuth access token - Cannot parse access token", 190);
      if (eski.appId !== APP_ID) return hata("The access token does not belong to application", 190);
      if (!m.gecerli(params.fb_exchange_token)) return hata("Error validating access token: Session has expired", 190);
      if (params.set_token_expires_in_60_days !== "true") return hata("(#100) set_token_expires_in_60_days is required", 100);
    } else if (!params.code) return hata("Missing authorization code", 1);
    const yeni = m.ver(m.yeniEk || {});
    return yanit({ access_token: yeni, token_type: "bearer", ...(m.sureYok ? {} : { expires_in: SURE_SN }) });
  };
  return m;
}

/**
 * Program + kapıcı + sahte Meta, tek saat. kapiYaniti(yol, gercek): program → kapıcı isteğine araya girer (uçsuz kapıcı, yolda kaybolan yanıt).
 * onceki: { fake, meta, dataDir, backupDir } — aynı veriyle yeniden açılır. bagla: "WhatsApp'ı Bağla" kaydı (rotanın çağırdığı işlevle).
 */
export async function startYenileme({ t0 = Date.parse("2026-12-18T12:00:00+03:00"), bagla = true, onceki = null, ...secenek } = {}) {
  const clock = onceki?.clock || createClock({ time: new Date(t0).toISOString(), fixed: true });
  const now = () => clock.ms();
  const lisans = onceki?.lisans || lisansAnahtari();
  const lisansDurumu = { status: "active", kapi: true };
  const belirtec = () => lisans.belirtec({ at: now(), machine: MACHINE, licenseId: "LIS-W258", status: lisansDurumu.status });
  const meta = onceki?.meta || sahteMetaOauth({ now });
  const fake = onceki?.fake || (await startFakeGraph({ token: "kullanilmaz", phoneNumberId: PNID, wabaId: WABA }));
  if (!onceki) fake.state.templates.push(...PROGRAM_TEMPLATES());
  fake.state.accept = meta.gecerli;
  const kapi = onceki?.kapi || (await startKapi({ now, trustedKeys: lisans.trusted, lisansFetch: async () => ({ json: async () => (lisansDurumu.kapi ? { ok: true, token: belirtec() } : { ok: false }) }), ekEnv: WA_ENV, waFetch: meta.fetch }));
  const gunluk = [];
  const yaz = tur => (...a) => gunluk.push(`${tur} ${a.map(x => (x instanceof Error ? `${x.message} ${x.stack}` : typeof x === "string" ? x : JSON.stringify(x))).join(" ")}`);
  const araya = { yenile: null };
  const ctx = await startWa({
    fake,
    connect: false,
    now: clock,
    remoteNow: clock,
    mobileKapiUrl: kapi.base,
    mobileKapiFetch: async (adres, init) => (araya.yenile && String(adres).endsWith("/wa/yenile") ? araya.yenile(adres, init) : globalThis.fetch(adres, init)),
    log: { debug: yaz("debug"), info: yaz("info"), warn: yaz("warn"), error: yaz("error"), child: () => ({ debug: yaz("debug"), info: yaz("info"), warn: yaz("warn"), error: yaz("error") }) },
    license: { enforce: true, trustedKeys: lisans.trusted, services: ["https://lisans.w258.test/api/lisans"], fetchImpl: async () => ({ status: 200, json: async () => ({ ok: true, token: belirtec() }) }), machineId: MACHINE, now, firstCheckDelayMs: 3_600_000, autoTrial: false },
    ...(onceki ? { ack: false, office: null } : { ack: false }),
    ...secenek,
  });
  if (!onceki) {
    await ctx.server.app.license.activateKey("DO-ABCDE-FGHJK-MNPQR-STVWX");
    const onay = await ctx.api.put(URLS.ack, { ack: true });
    if (onay.status !== 200) throw new Error(`onay yazılamadı: ${JSON.stringify(onay.data)}`);
  }
  const baglantiOf = app => app.context.whatsapp.connection;
  Object.assign(ctx, {
    clock,
    meta,
    kapi,
    lisans,
    lisansDurumu,
    gunluk,
    araya,
    URLS,
    /** WhatsApp'ı Bağla kaydı (rotanın çağırdığı işlev): Meta'nın verdiği süreli belirteçle. */
    bagla(app = ctx.server.app, ek = {}) {
      const belirtec = meta.ver(ek.belirtec || {});
      baglantiOf(app).saveEmbedded(ctx.store.get("SELECT * FROM users WHERE username = 'admin'"), { token: belirtec, wabaId: WABA, phoneNumberId: PNID, olay: "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING", appId: APP_ID, expiresIn: SURE_SN, ...ek.girdi });
      return belirtec;
    },
    gun: n => clock.set(t0 + n * GUN),
    /** Programın olağan lisans denetimi (gerçekte gün içinde kendiliğinden): saat günlerce ileri alınınca lisans "doğrulanamadı"ya düşmesin. */
    tazele: () => ctx.server.app.license.check(),
    async bakim() {
      await ctx.tazele();
      return ctx.wa.scheduler.maintain();
    },
    async kart(sorgu = "") {
      const r = await ctx.api.get(`${URLS.conn}${sorgu}`);
      if (r.status !== 200) throw new Error(`kart ${r.status}: ${JSON.stringify(r.data)}`);
      return r.data.data;
    },
    satir: (store = ctx.store) => JSON.parse(store.setting("whatsapp.meta", "null")),
    /** Programın Meta'ya son isteğinde kullandığı belirteç. */
    sonBelirtec: () => (fake.requests.at(-1)?.auth || "").replace(/^Bearer /, ""),
    async kapat() {
      await ctx.server.close();
      await kapi.close();
      await fake.close();
    },
  });
  if (bagla && !onceki) ctx.ilk = ctx.bagla();
  return ctx;
}
export { PNID, URLS, WABA };
