const A = process.env.AGAC;
export const { MODAL, UST, W, ortam, KART } = await import(`${A}/test/e2e/gider-255-ortak.mjs`);
export const helpers = await import(`${A}/test/helpers.mjs`);
export const banka = await import(`${A}/test/banka-210-ortak.mjs`);
export const T = `${MODAL} .hof-offers-modal`;
export const F = `${MODAL} .hof-invoices-modal`;
export const satir = (i, a) => `[data-l="${i}"][data-f="${a}"]`;
export const duz = v => String(v || "").replace(/\s+/g, " ").trim();
export async function basla(ad) {
  const o = await ortam(ad);
  const x = { ...o };
  x.post = async (u, b) => o.must(u, o.api.post(`${W}${u}`, b));
  x.get = async u => o.must(u, o.api.get(`${W}${u}`));
  x.bitir = async () => { console.log("sayfa hataları:", JSON.stringify(o.hatalar)); await o.browser?.close(); await o.server.close?.(); console.log("SAYAÇ", JSON.stringify(o.sayac)); process.exit(0); };
  x.o = o;
  return x;
}
