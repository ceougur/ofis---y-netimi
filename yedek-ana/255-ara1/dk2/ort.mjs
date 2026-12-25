const W = process.env.AGAC || "/home/user/ofis---y-netimi/.claude/worktrees/wf_f713d81c-920-3";
const m = p => import(`${W}/test/${p}`);
export const { previewOf } = await m("fixtures/devir-d4b1-ortak.mjs");
export const { at, readAll, waitJob } = await m("fixtures/devir-d4b2-ortak.mjs");
export const { liveOf } = await m("fixtures/devir-d4c1-ortak.mjs");
export const { acilislar, bitir, oturum, yenileBaslat } = await m("fixtures/d4c2-yenile-ortak.mjs");
export const { dosyaAc, islemler, klasor, kurus, hucre } = await m("fixtures/fatura-255-ortak.mjs");
export const { removeTestDir } = await m("helpers.mjs");
export const yaz = (...a) => console.log(...a.map(x => (typeof x === "string" ? x : JSON.stringify(x))));
export const yan = D => ({ server: { app: D.srv.app }, api: D.api });
export const canli = (D, c) => liveOf(yan(D), c);
export const sirketAc = async (D, name) => {
  D.tik();
  const c = (await D.ok("şirket", D.api.post("/api/companies", { name, select: false }))).company.id;
  return Object.assign(islemler(D.srv.app, D.api, { adres: url => at(url, c) }), { company: c, ad: name });
};
export const kilitDene = async (p, gun, ek = {}) => { p.tik(); const r = await p.api.put(at("/api/admin/period-lock", p.company), { lockedUntil: gun, ...ek }); return { status: r.status, error: r.error ?? r.data?.error, data: r.data }; };
/** Devir; { plan, durdu?, uyarilar } */
export async function devir(D, p, { cutoff = "2026-12-31", option = "borc-alacak" } = {}) {
  const on = await previewOf(D.api, { company: p.company, cutoff, option });
  if (on.state !== "done") return { durdu: "ön izleme", ayrinti: on.error };
  const den = on.result?.onDenetim || {};
  const s = await D.api.post("/api/admin/devir/uygula", { company: p.company, cutoff, option, previewId: on.id });
  if (s.status !== 200) return { durdu: "başlat", status: s.status, ayrinti: den.durdurur?.length ? den.durdurur : (s.error || s.data), uyari: den.uyarilar || den.uyari };
  const is = await waitJob(D.api, s.data.id);
  if (is.state !== "done") return { durdu: "iş", ayrinti: is.nedenler || is.error, uyari: den.uyarilar || den.uyari };
  return { ok: true, uyari: den.uyarilar || den.uyari, plan: on.result?.plan, den };
}
export const kisa = (x, n = 600) => JSON.stringify(x)?.slice(0, n);
/** Hücre çalıştırır, hata olursa yazar ve sürer. */
export async function H(ad, f) { try { yaz(`\n## ${ad}`); await f(); } catch (e) { yaz(`!! ${ad} HATA: ${e.message.slice(0, 900)}`); } }
