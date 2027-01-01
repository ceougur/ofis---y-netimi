// 2.5.8 (S-258-68 = A) — bir kaydın yazıldığı andaki defter. asOf çalışırken carinin satırlarını, kartlarını, kart tahsilatlarını ve faturalarını okuyan yerler (lib/account-lines.mjs,
// lib/obligation-input.mjs, routes/plans.mjs) o andan sonra yazılmış olanı görmez. Yalnız veri tabanı işleminin içinde ve eşzamanlı: saklanan sonuçlar orada ne okunur ne yazılır.
const views = new WeakMap();

/**
 * @param {{ until?: string, ref?: string, own?: boolean, without?: Set<string> }} view until: yazım anı; ref: kaydın kimliği; own: false → kaydın kendi satırları da görünmez (yazılmadan hemen öncesi).
 * without: an yerine belge kümesi — bugünkü defter, yalnız bu belgeler hiç yazılmamış gibi.
 */
export function asOf(store, view, read) {
  if (!store.inTransaction) throw new Error("asOf yalnız veri tabanı işleminin içinde çalışır.");
  const outer = views.get(store);
  views.set(store, view);
  try {
    return read();
  } finally {
    if (outer) views.set(store, outer);
    else views.delete(store);
  }
}

export const viewingPast = store => views.has(store);

/** Satır o anda yazılmış mıydı? at: satırın yazım anı; ref: satırı yazan belge. */
export function writtenBy(store, at, ref = "") {
  const view = views.get(store);
  if (!view) return true;
  if (view.without) return !view.without.has(ref);
  return view.ref && ref === view.ref ? view.own !== false : String(at || "") <= view.until;
}
