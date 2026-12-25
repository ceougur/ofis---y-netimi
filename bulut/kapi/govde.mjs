// KAPICI — istek gövdesini sınırla okur: sınır aşılınca okuma o anda durur (uzunluk bildirilmemiş olsa da), geri kalanı istenmez.
// Yalnız Web standartları (Worker'da ve Node'da aynı).

/** @returns {Promise<Uint8Array|null>} gövde; sınır (bayt) aşılırsa null. */
export async function govdeSinirli(request, azami) {
  if (Number(request.headers.get("content-length") || 0) > azami) return null;
  if (!request.body) return new Uint8Array(0);
  const okur = request.body.getReader();
  const parcalar = [];
  let n = 0;
  for (;;) {
    const { done, value } = await okur.read();
    if (done) break;
    n += value.byteLength;
    if (n > azami) {
      await okur.cancel().catch(() => {});
      return null;
    }
    parcalar.push(value);
  }
  const tam = new Uint8Array(n);
  let konum = 0;
  for (const p of parcalar) {
    tam.set(p, konum);
    konum += p.byteLength;
  }
  return tam;
}
